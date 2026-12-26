/* ══════════════════════════════════════════════════════════════════════════
   §opsPfm · Daily PFM ⇄ operation-backend
   ──────────────────────────────────────────────────────────────────────────
   Daily PFM loads its rows and totals from GET /v1/pfm?from=&to= and uses
   versioned booking commands for travel extension and hold, plus the bulk
   reminder command. Invoice creation, payment recording, payment corrections,
   and invoice voiding go through the M1 adapter (30-ops-money.js). No write
   to bk.ops.pfm or bk.paymentSlips[] is performed in operations mode.

   GET  /v1/pfm?from=YYYY-MM-DD&to=YYYY-MM-DD
   POST /v1/bookings/:id/pfm/approve-travel  { approver|extended_by|extendedBy }
   POST /v1/bookings/:id/pfm/hold            {}
   POST /v1/pfm/remind                       { from, to }
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var state = {
    cache: {},
    stale: {},     // §pfmKeep · keys whose rows are kept on screen but must be read again
    loading: {},
    byClientId: {},
    byServerId: {},
    lastKey: ''
  };
  var originals = {};

  function enabled(){ return !!(O.enabled && O.enabled()); }
  function enc(v){ return encodeURIComponent(v == null ? '' : String(v)); }
  function text(v){ return v == null ? '' : String(v).trim(); }
  function num(v){ var n = Number(v); return Number.isFinite(n) ? n : 0; }

  function listBookings(){ return typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS) ? SB_BOOKINGS : []; }

  function findBooking(id){
    var s = text(id);
    if(!s) return null;
    return listBookings().find(function(b){ return b && (b.id === s || b.opsId === s); }) || null;
  }
  function toServerBookingId(id){
    var s = text(id);
    if(!s) return '';
    var row = state.byClientId[s] || state.byServerId[s];
    if(row && row.booking_id) return row.booking_id;
    var bk = findBooking(s);
    return (bk && bk.opsId) ? bk.opsId : s;
  }
  function toClientBookingId(id){
    var s = text(id);
    if(!s) return '';
    var bk = findBooking(s);
    return (bk && bk.id) ? bk.id : s;
  }

  function bookingVersionRef(bkId){
    var bk = findBooking(bkId);
    var row = state.byClientId[bkId] || state.byServerId[bkId];
    if(bk){
      if(row && row.version != null && bk.opsVersion == null) bk.opsVersion = +row.version;
      if(row && row.booking_id && !bk.opsId) bk.opsId = row.booking_id;
      return bk;
    }
    if(row){
      return { id: toClientBookingId(row.booking_id), opsId: row.booking_id, opsVersion: row.version != null ? +row.version : null };
    }
    return { id: bkId, opsId: bkId, opsVersion: null };
  }

  function mapRow(r){
    r = r || {};
    var cid = toClientBookingId(r.booking_id);
    var d = r.decision ? {
      decision: r.decision.decision,
      approver: r.decision.approver || null,
      extendedBy: r.decision.approver || r.decision.by || null,
      by: r.decision.by || null,
      at: r.decision.at || ''
    } : null;
    var mapped = {
      booking_id: r.booking_id,
      clientId: cid,
      version: r.version != null ? +r.version : null,
      voucher_ref: r.voucher_ref || null,
      code: r.code || null,            // §pfmCode · the booking's own code (BK-…), shown when there is no voucher
      agent_id: r.agent_id || null,
      agent_name: r.agent_name || null,
      sales_name: r.sales_name || null,
      kind: r.kind || 'proforma',
      travel_date: r.travel_date || '',
      route_id: r.route_id || '',
      pax: num(r.pax),
      cutoff_at: r.cutoff_at || '',
      past_cutoff: !!r.past_cutoff,
      total: num(r.total),
      paid: num(r.paid),
      received: num(r.received),      // Q24 · what was actually received on the invoice (payments less returns)
      balance: num(r.balance),
      invoice: r.invoice ? { id: r.invoice.id, number: r.invoice.number, status: r.invoice.status } : null,
      status: r.status || 'no_invoice',
      decision: d,
      reminded_at: r.reminded_at || null,
      cot_deduct: num(r.cot_deduct),
      slip_count: r.slip_count == null ? null : num(r.slip_count)   // §pfmSlipCount · the slip chip's count, the server's (legacy laPaySlips(b).length)
    };
    state.byClientId[cid] = mapped;
    state.byServerId[r.booking_id] = mapped;
    var bk = findBooking(cid);
    if(bk && mapped.version != null) bk.opsVersion = mapped.version;
    return mapped;
  }

  function applyGridResponse(key, data){
    data = data || {};
    var rows = (Array.isArray(data.rows) ? data.rows : []).map(mapRow);
    var entry = {
      from: data.from || '',
      to: data.to || '',
      rows: rows,
      totals: data.totals || { count: rows.length, total: 0, paid: 0, unpaid: 0, collected_pct: 0, alert: 0, by_status: {} }
    };
    state.cache[key] = entry;
    delete state.stale[key];
    state.lastKey = key;
    return entry;
  }

  function currentRange(){
    var date = typeof _pfmDate !== 'undefined' && _pfmDate ? _pfmDate : O.today();
    var mode = typeof _pfmMode !== 'undefined' && _pfmMode ? _pfmMode : 'month';
    if(typeof window.pfmPeriodRange === 'function') return window.pfmPeriodRange(date, mode);
    return { from: date, to: date };
  }

  function loadRange(from, to, force){
    if(!enabled()) return Promise.resolve(null);
    var key = String(from) + '..' + String(to);
    if(!force && state.cache[key]) return Promise.resolve(state.cache[key]);
    if(state.loading[key]) return state.loading[key];
    var mLoad = (O.money && typeof O.money.ensureLoaded === 'function') ? O.money.ensureLoaded().catch(function(){}) : Promise.resolve();
    var p = mLoad.then(function(){
      return O.get('/v1/pfm', { from: from, to: to });
    }).then(function(res){
      return applyGridResponse(key, res);
    }).finally(function(){
      delete state.loading[key];
    });
    state.loading[key] = p;
    return p;
  }

  function refreshCurrent(){
    var r = currentRange();
    return loadRange(r.from, r.to, true).then(function(entry){
      if(typeof window.renderDailyPFM === 'function' && document.getElementById('dailypfm-host')){
        window.renderDailyPFM();
      }
      return entry;
    });
  }

  function toApproveBody(approver){
    return { approver: text(approver) };
  }
  function toRemindBody(from, to){
    return { from: text(from), to: text(to) };
  }

  function approveTravelServer(bkId, approver){
    var sid = toServerBookingId(bkId);
    var bkRef = bookingVersionRef(bkId);
    var body = toApproveBody(approver);
    return O.queue(function(){
      return O.bookingWrite('POST', '/v1/bookings/' + enc(sid) + '/pfm/approve-travel', bkRef, body);
    }).then(function(row){
      if(row && row.booking_id) mapRow(row);
      O.wrote('pfm-approve-travel');
      return refreshCurrent();
    }, function(e){
      O.fail('Could not approve travel', e);
      throw e;
    });
  }

  function holdServer(bkId){
    var sid = toServerBookingId(bkId);
    var bkRef = bookingVersionRef(bkId);
    return O.queue(function(){
      return O.bookingWrite('POST', '/v1/bookings/' + enc(sid) + '/pfm/hold', bkRef, {});
    }).then(function(row){
      if(row && row.booking_id) mapRow(row);
      O.wrote('pfm-hold');
      return refreshCurrent();
    }, function(e){
      O.fail('Could not put booking on hold', e);
      throw e;
    });
  }

  function remindServer(from, to){
    var body = toRemindBody(from, to);
    return O.queue(function(){
      return O.post('/v1/pfm/remind', body);
    }).then(function(res){
      O.wrote('pfm-remind');
      return refreshCurrent().then(function(){ return res; });
    }, function(e){
      O.fail('Could not send PFM reminders', e);
      throw e;
    });
  }

  function syntheticBookingForRow(r){
    var bk = findBooking(r.clientId || r.booking_id);
    // the slip chip counts bk.paymentSlips, which was only rebuilt when the slip viewer opened (so it said 0): build it from the invoice payments and the booking's slips now
    try{ if(bk && window.laOpsAttachments && window.laOpsAttachments.syncSlipView) window.laOpsAttachments.syncSlipView(bk.id); }catch(_){}
    var base = bk ? Object.assign({}, bk) : {
      id: r.clientId || r.booking_id,
      opsId: r.booking_id,
      opsVersion: r.version,
      // a booking with no voucher shows its booking code, as legacy does; an imported booking's server id is its legacy code behind "lg_"
      voucherRef: r.voucher_ref || r.code || String(r.booking_id || '').replace(/^lg_/, ''),
      code: r.voucher_ref || r.code || String(r.booking_id || '').replace(/^lg_/, ''),
      agentId: r.agent_id,
      status: 'confirmed',
      total: r.total,
      trips: [{ routeId: r.route_id, date: r.travel_date, pax: { ad: r.pax } }]
    };
    /* §pfmSlipCount (2026-11-26) · the chip (`🧾 สลิป N` / `🧾 + สลิป`) counts the server's slip_count: a booking outside the loaded
       SB_BOOKINGS window had no slips here, so every such row read "+ สลิป". The row is a copy, so the real booking's list (the slip
       viewer's) is left as syncSlipView built it. */
    if(r.slip_count != null){
      base.paymentSlips = [];
      for(var si = 0; si < r.slip_count; si++) base.paymentSlips.push({ id: 'pfm-slip-' + si, kind: 'upload' });
    }
    /* §pfmCode (2026-12-04) · a booking with no voucher showed its raw server id (booking_447a…): show its code (BK-…) instead */
    if(!String(base.voucherRef || '').trim() && r.code){ base.code = r.code; if(!base.voucherRef) base.voucherRef = ''; }
    base.ops = Object.assign({}, base.ops || {});
    if(r.decision){
      base.ops.pfm = {
        decision: r.decision.decision,
        extendedBy: r.decision.approver || r.decision.by || '',
        by: r.decision.by || '',
        at: r.decision.at || ''
      };
    } else if(r.reminded_at){
      base.ops.pfm = { remindedAt: r.reminded_at };
    } else {
      delete base.ops.pfm;
    }
    return base;
  }

  function wrap(name, fn){
    var orig = window[name];
    originals[name] = orig;
    var w = function(){
      if(!enabled()) return typeof orig === 'function' ? orig.apply(this, arguments) : undefined;
      return fn.apply(this, [orig].concat([].slice.call(arguments)));
    };
    w.__opsPfm = true;
    window[name] = w;
  }

  wrap('pfmBookingsForPeriod', function(orig, date, mode){
    var r = typeof window.pfmPeriodRange === 'function' ? window.pfmPeriodRange(date, mode || 'daily') : { from: date, to: date };
    var key = String(r.from) + '..' + String(r.to);
    var entry = state.cache[key];
    if(entry && Array.isArray(entry.rows)){
      return entry.rows.map(syntheticBookingForRow);
    }
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  /* Q24 · the header cards ('Total PFM value', 'Paid', 'Collected', progress) sum the amount actually received: the server's totals.total
     and totals.received for the period on screen (the sum of the rows' total / received when an older answer has no totals).
     null = not loaded: renderDailyPFM keeps the sums it worked out from the rows. */
  /* w5-e · the server's row of one booking in the periods loaded (total, paid, received, balance, invoice): the printed report reads it (ops/84) */
  window.pfmServerRow = function(bk){
    if(!enabled() || !bk) return null;
    return state.byClientId[bk.id] || state.byServerId[bk.opsId || bk.id] || null;
  };
  window.pfmServerTotals = function(date, mode){
    if(!enabled()) return null;
    var r = typeof window.pfmPeriodRange === 'function' ? window.pfmPeriodRange(date, mode || 'daily') : { from: date, to: date };
    var entry = state.cache[String(r.from) + '..' + String(r.to)];
    if(!entry || !Array.isArray(entry.rows)) return null;
    var t = entry.totals || {};
    var sum = function(k){ return entry.rows.reduce(function(a, x){ return a + num(x[k]); }, 0); };
    /* §pfmUnpaidCard (2026-11-25) · the "Unpaid" card is the server's too: totals.unpaid_due / unpaid_bookings (legacy's rule, a proforma
       row still owing, over every row of the period), not a sum over the invoices this browser happened to load. null: an older answer. */
    /* §pfmLegacyAmounts (2026-11-26, parity) · the "Paid" / "Collected" cards are legacy's paidAmt: the rows' paid (total - balance), the
       server's totals.paid. They were totals.received (Q24), which read ฿3,552,585 where legacy reads ฿3,539,340 (Nov 2026). */
    return { total: t.total != null ? num(t.total) : sum('total'), received: t.paid != null ? num(t.paid) : sum('paid'),
      unpaid: t.unpaid_due != null ? num(t.unpaid_due) : null, nUnpaid: t.unpaid_bookings != null ? num(t.unpaid_bookings) : null };
  };

  wrap('pfmIsProforma', function(orig, bk){
    var row = bk && (state.byClientId[bk.id] || state.byServerId[bk.opsId || bk.id]);
    if(row) return row.kind === 'proforma';
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  /* a credit agent's booking paid ahead on its own prepay invoice: the row's kind, else the invoice's kind (server's) */
  wrap('pfmIsCreditPrepaid', function(orig, bk){
    var row = bk && (state.byClientId[bk.id] || state.byServerId[bk.opsId || bk.id]);
    if(row) return row.kind === 'prepay';
    return orig.apply(this, [].slice.call(arguments, 1));
  });
  wrap('pfmIsPrepayInv', function(orig, inv){
    if(inv && inv._fromOpsBackend && inv.kind) return inv.status !== 'void' && inv.kind === 'prepay';
    return orig.apply(this, [].slice.call(arguments, 1));
  });
  /* 18:00 Asia/Bangkok the day before the first trip: the server's cutoff_at on a row with that travel date */
  wrap('pfmCutoff', function(orig, date){
    var keys = Object.keys(state.byClientId);
    for(var i = 0; i < keys.length; i++){
      var r = state.byClientId[keys[i]];
      if(r && r.travel_date === date && r.cutoff_at){ var d = new Date(r.cutoff_at); if(!isNaN(d.getTime())) return d; }
    }
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('pfmSalesName', function(orig, bk){
    var row = bk && (state.byClientId[bk.id] || state.byServerId[bk.opsId || bk.id]);
    if(row && row.sales_name) return row.sales_name;
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('pfmCotWarn', function(orig, bk){
    var row = bk && (state.byClientId[bk.id] || state.byServerId[bk.opsId || bk.id]);
    if(row){
      return row.cot_deduct > 0 ? { deduct: row.cot_deduct } : null;
    }
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('acctBookingTotal', function(orig, bk){
    var row = bk && (state.byClientId[bk.id] || state.byServerId[bk.opsId || bk.id]);
    if(row && typeof row.total === 'number') return row.total;
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('renderDailyPFM', function(orig){
    var self = this, args = [].slice.call(arguments, 1);
    var r = currentRange();
    var key = String(r.from) + '..' + String(r.to);
    if(!state.cache[key]){
      var host = document.getElementById('dailypfm-host');
      if(host && !state.loading[key]){
        host.innerHTML = O.loadingHtml('Loading Daily PFM…');
      }
      return loadRange(r.from, r.to, false).then(function(){
        return orig.apply(self, args);
      }, function(e){
        O.fail('Daily PFM did not load', e);
        if(host) host.innerHTML = '<div style="padding:32px;text-align:center;color:#A32D2D">Daily PFM did not load from operation-backend.</div>';
      });
    }
    /* §pfmKeep (2026-11-30) · owner: "Issue PFM … ต้องรีโหลดทุกครั้งที่กด". A write (Issue PFM, Record, …) or anyone's booking /
       invoice change used to empty the cache, so the redraw that followed blanked the page to "Loading Daily PFM…" and threw it to
       the top. Now the rows stay on screen, are read again in the background, and the page draws once more when they land. */
    var ret = orig.apply(self, args);
    if(state.stale[key] && !state.loading[key]){
      loadRange(r.from, r.to, true).then(function(){
        var now = currentRange();
        if(String(now.from) + '..' + String(now.to) === key && document.getElementById('dailypfm-host') && (!O.activeView || O.activeView() === 'dailypfm')) orig.apply(self, args);
      }, function(e){ try{ console.warn('[ops] Daily PFM refresh failed · ' + (e && e.message)); }catch(_){} });
    }
    return ret;
  });

  wrap('pfmApproveTravel', function(orig, bkId){
    var row = state.byClientId[bkId] || state.byServerId[bkId];
    var bk = findBooking(bkId);
    var def = (row && row.sales_name) || (bk && typeof window.pfmSalesName === 'function' ? window.pfmSalesName(bk) : '—');
    var who = prompt('EXTEND travel for an UNPAID proforma booking (past 18:00 cutoff).\nWho is approving this? (salesperson)', def !== '—' ? def : '');
    if(who === null) return null;
    var by = text(who) || (def !== '—' ? def : '');
    return approveTravelServer(bkId, by).catch(function(){ return null; });
  });

  wrap('pfmHold', function(orig, bkId){
    if(!confirm('Mark this booking ON HOLD (do not travel until paid)?')) return null;
    return holdServer(bkId).catch(function(){ return null; });
  });

  wrap('pfmRemindAll', function(){
    var r = currentRange();
    return remindServer(r.from, r.to).then(function(res){
      var n = (res && Array.isArray(res.reminded)) ? res.reminded.length : 0;
      if(!n) alert('No unpaid bookings to remind.');
      else alert('Logged a payment reminder on ' + n + ' unpaid booking(s).');
      return res;
    }).catch(function(){ return null; });
  });

  wrap('pfmIssueInvoice', function(orig, bkId){
    var row = state.byClientId[bkId] || state.byServerId[bkId];
    var bk = findBooking(bkId);
    var agentId = (row && row.agent_id) || (bk && bk.agentId);
    if(!agentId) return null;
    if(typeof window.acctBookingInvoice === 'function' && window.acctBookingInvoice(bkId)){
      alert('Invoice already exists for this booking');
      return null;
    }
    if(O.money && typeof O.money.createInvoice === 'function'){
      return O.money.createInvoice(agentId, [bkId], { kind: 'booking' }).then(function(inv){
        return refreshCurrent().then(function(){ return inv; });
      }).catch(function(){ return null; });
    }
    return null;
  });

  wrap('pfmIssueAll', function(){
    var r = currentRange();
    var key = String(r.from) + '..' + String(r.to);
    var entry = state.cache[key];
    var rows = (entry && entry.rows) || [];
    var todo = rows.filter(function(x){ return x.kind === 'proforma' && !x.invoice && !(typeof window.acctBookingInvoice === 'function' && window.acctBookingInvoice(x.clientId)); });
    if(!todo.length){ alert('All bookings already have a PFM invoice.'); return null; }
    if(!confirm('Issue PFM invoices for ' + todo.length + ' booking(s)?')) return null;
    var ops = todo.map(function(x){
      return function(){
        return O.money.createInvoice(x.agent_id, [x.clientId], { kind: 'booking' });
      };
    });
    return ops.reduce(function(p, fn){ return p.then(fn); }, Promise.resolve()).then(function(){
      return refreshCurrent();
    }).catch(function(){ return refreshCurrent(); });
  });

  /* The chart under the list (pfmChartBuckets): legacy sums the bookings this browser has loaded, so it could
     disagree with the list. Each bucket's total / paid / unpaid is the server's totals for its dates
     (GET /v1/pfm?from=&to=, the same rows as the list). The legacy sum shows until the answer is in; a changed
     bucket redraws the page once. Buckets are cached for 30 s and cleared when invoices or bookings change.
     2026-11-25: all the buckets missing from the cache are read in ONE call, GET /v1/pfm/totals?ranges=from..to,…
     (each answer equals GET /v1/pfm's totals for that period); it was one /v1/pfm call per bucket (8). */
  var chartCache = {};
  O.onWrite(function(kind){ if(kind && /^invoice|^deposit|^refund|^booking|^pfm/.test(kind)) chartCache = {}; });
  O.onChange(function(change){ if(change && ['booking', 'invoice', 'payment', 'pfm'].indexOf(change.entity_type) >= 0) chartCache = {}; });
  wrap('pfmChartBuckets', function(orig){
    var out = orig.apply(this, [].slice.call(arguments, 1));
    var miss = [];
    (out || []).forEach(function(b){
      var k = b.from + '..' + b.to, c = chartCache[k];
      if(c && c.totals){ b.tot = num(c.totals.total); b.paid = num(c.totals.paid); b.unpaid = num(c.totals.unpaid); }
      if(c && (c.loading || Date.now() - c.at < 30000)) return;
      chartCache[k] = { totals: c && c.totals, at: c ? c.at : 0, loading: true };
      miss.push(k);
    });
    if(!miss.length) return out;
    var cells = miss.map(function(k){ return chartCache[k]; });
    O.get('/v1/pfm/totals', { ranges: miss.join(',') }).then(function(j){
      var got = {};
      ((j && j.ranges) || []).forEach(function(r){ got[r.from + '..' + r.to] = r.totals || {}; });
      var changed = false;
      miss.forEach(function(k, i){
        var t = got[k], was = cells[i].totals;
        if(!t){ chartCache[k] = { totals: was, at: Date.now(), loading: false }; return; }
        if(!was || num(was.total) !== num(t.total) || num(was.paid) !== num(t.paid) || num(was.unpaid) !== num(t.unpaid)) changed = true;
        chartCache[k] = { totals: t, at: Date.now(), loading: false };
      });
      if(changed && typeof window.renderDailyPFM === 'function' && document.getElementById('dailypfm-host') && !(O.busy && O.busy())) window.renderDailyPFM();
    }, function(e){
      miss.forEach(function(k, i){ chartCache[k] = { totals: cells[i].totals, at: Date.now(), loading: false }; });
      try{ console.warn('[ops] PFM chart did not load · ' + (e && e.message)); }catch(_){}
    });
    return out;
  });

  /* §pfmSlipCount (2026-11-26) · legacy pfmRecSubmit keeps the payment's slips on the booking too ("keep slip refs on the booking too",
     bk.paymentSlips), and the chip counts that list. Here the list is the booking's slips (POST /v1/bookings/:id/slips): each slip sent
     with the payment is linked to the booking as well, so the server's slip_count goes up as legacy's chip does. The slip viewer lists a
     file once (38-ops-attachments.js syncSlipView). A refused link is only a console warning: the payment itself is recorded. */
  function mirrorSlips(bkId, slips){
    var ids = (slips || []).map(function(s){ return typeof s === 'string' ? s : (s && (s.id || s.attachmentId)); }).filter(Boolean);
    var sid = toServerBookingId(bkId);
    if(!ids.length || !sid) return Promise.resolve();
    var bk = findBooking(bkId);
    return ids.reduce(function(pr, id){
      return pr.then(function(){
        return O.post('/v1/bookings/' + enc(sid) + '/slips', { attachment_id: id }).then(function(row){
          if(bk && row && row.id){
            bk.slips = (bk.slips || []).filter(function(x){ return x && x.id !== row.id && x.attachmentId !== id; })
              .concat([{ id: row.id, attachmentId: row.attachment_id || id, addedAt: row.added_at || '', addedBy: row.added_by || '' }]);
          }
        }, function(e){ try{ console.warn('[ops] PFM slip not linked to the booking · ' + (e && e.message)); }catch(_){} });
      });
    }, Promise.resolve());
  }

  wrap('pfmRecSubmit', function(){
    var r = typeof _pfmRec !== 'undefined' ? _pfmRec : null;
    if(!r) return null;
    var amt = Math.max(0, num(r.amount));
    if(amt <= 0){ alert('ใส่จำนวนเงินก่อน'); return null; }
    var method = r.method || 'transfer';
    var slips = Array.isArray(r.slips) ? r.slips : [];
    var opt = { ref: r.ref, slips: slips };
    var p;
    if(r.prepay && !r.invId){
      var bk = findBooking(r.bkId);
      var row = state.byClientId[r.bkId] || state.byServerId[r.bkId];
      var agentId = (bk && bk.agentId) || (row && row.agent_id);
      if(!agentId){ _pfmRec = null; return null; }
      p = O.money.createInvoice(agentId, [r.bkId], { kind: 'prepay', note: 'prepay' }).then(function(inv){
        return O.money.recordPayment(inv.id, amt, method, opt);
      });
    } else {
      p = O.money.recordPayment(r.invId, amt, method, opt);
    }
    return p.then(function(){
      // Do NOT write bk.paymentSlips[] or call acctPersistBookings() in ops mode.
      _pfmRec = null;
      /* §pfmGroup · a payment of a combined invoice is every booking's on it: the slip shows on each row */
      var inv = (typeof SB_INVOICES !== 'undefined' ? SB_INVOICES : []).find(function(i){ return i && i.id === r.invId; });
      var ids = inv && (inv.bookingIds || []).length > 1 ? inv.bookingIds : [r.bkId];
      return ids.reduce(function(q, id){ return q.then(function(){ return mirrorSlips(id, slips); }); }, Promise.resolve());
    }).then(function(){
      return refreshCurrent();
    }).catch(function(){ return null; });
  });

  /* §pfmKeep · mark the loaded periods stale (kept on screen, read again on the next draw) instead of dropping them */
  function markStale(){ Object.keys(state.cache).forEach(function(k){ state.stale[k] = 1; }); }
  O.onWrite(function(kind){
    if(kind && /^invoice|^deposit|^refund/.test(kind)) markStale();
  });
  O.onChange(function(change){
    if(!change) return;
    if(['booking', 'invoice', 'payment', 'pfm'].indexOf(change.entity_type) >= 0) markStale();
  });

  var api = {
    load: function(from, to){ return loadRange(from, to, true); },
    refresh: refreshCurrent,
    approveTravel: approveTravelServer,
    hold: holdServer,
    remind: remindServer,
    clear: function(){ state.cache = {}; state.stale = {}; state.byClientId = {}; state.byServerId = {}; }
  };

  O.pfm = api;
  window.laOpsPfm = api;
  window.__laOpsPfmCompat = {
    mapRow: mapRow,
    toApproveBody: toApproveBody,
    toRemindBody: toRemindBody
  };
})();
