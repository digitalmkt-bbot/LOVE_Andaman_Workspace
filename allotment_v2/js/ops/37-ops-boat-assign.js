/* ════════════════════════════════════════════════════════════════════════
   §opsBoatAssign (2026-10-12) · which boat a booking goes on ⇄ operation-backend
   ────────────────────────────────────────────────────────────────────────
   PATCH /operations/trip-ops/{trip_id}
     {boat_id}                                 one boat · null clears
     {boat_splits: [{boat_id, ad, chd, inf, foc}, …]}   two boats or more · per-type pax must add up
     raise_capacity: {reason}                  the emergency "raise this boat's capacity for the day"

   The server owns every rule (domain/dispatch.ts): boat not deployed on the route that day (409
   boat_not_deployed), chartered that day (409 boat_chartered), over capacity + 2 (409 boat_full),
   over the licence (409 over_licence, no way past), raising without act-capunlock (403). So the
   browser sends and shows the answer; it does not re-check.

   Server first: local ops change from the server's trip.operations, never before · except §boatNow below (one booking, ticked rows).
     bookingV2AssignBoat           one booking (by-trip boat mode, Boat Assign page)
     bookingV2BoatSplitApply       the split popup
     bookingV2BoatUnsplit          back to one boat
     bookingV2BoatAssignSelected   ticked rows to one boat · a refused row is skipped and listed
     bookingV2BoatClearTrip        "remove boat from this trip" · a refused row stays and is listed;
                                   409 guaranteed_boat rows are kept, listed the way legacy lists them
   Snapshot → original → send → restore if refused (they validate their own forms first):
     pckMoveSave                   pier "move boat" (ย้ายลำหน้าท่า)
     bop2RpMoveBookings            Boat Operation "replace boat": runs inside the deployment sync,
                                   after the new boat is deployed and before the old one is removed
   Refused in ops mode: baAutoAssign (the server does not pick boats).

   Legacy mode (!O.enabled()): every wrapped function delegates to the original.
   Classic script · loads after 20-ops-deployments.js and 40-ops-bookings.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var PAX = ['ad', 'chd', 'inf', 'foc'];
  var originals = {};
  var WRAPPED = ['bookingV2AssignBoat', 'bookingV2BoatSplitApply', 'bookingV2BoatUnsplit', 'bookingV2BoatAssignSelected',
    'bookingV2BoatClearTrip', 'pckMoveSave', 'bop2RpMoveBookings', 'baAutoAssign'];
  WRAPPED.forEach(function(n){ if(typeof window[n] === 'function') originals[n] = window[n]; });
  function wrap(name, opsFn){
    var orig = originals[name];
    window[name] = function(){
      if(!O.enabled()) return orig ? orig.apply(this, arguments) : undefined;
      return opsFn.apply(this, arguments);
    };
  }

  function enc(x){ return encodeURIComponent(x == null ? '' : String(x)); }
  function failCode(e){ return (e && (e.code || e.status)) || 'error'; }
  function refuse(title, sub){ O.toast({ kind: 'error', title: title, status: 'REFUSED', sub: sub || '', dur: 7000 }); return null; }
  function allBookings(){ return (typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS)) ? SB_BOOKINGS : []; }
  function byClientId(id){ return allBookings().find(function(b){ return b && b.id === id; }) || null; }
  function dateOf(b, date){ return (typeof bkOpsDate === 'function') ? bkOpsDate(b, date) : (date || ((b.trips || [])[0] || {}).date || ''); }
  function opsRead(b, d){ return ((typeof bkOpsRead === 'function') ? bkOpsRead(b, d) : b.ops) || {}; }
  function opsFor(b, d){ return (typeof bkOpsFor === 'function') ? bkOpsFor(b, d) : (b.ops = b.ops || {}); }
  function tripOn(b, d, routeId){
    return (b.trips || []).find(function(t){ return t && (t.date || '') === d && (!routeId || t.routeId === routeId); }) || null;
  }
  function boatName(id){
    if(typeof pckBoatName === 'function'){ try{ return pckBoatName(id); }catch(_){} }
    var bo = (typeof BOATS !== 'undefined' ? BOATS : []).find(function(x){ return x && x.id === id; });
    return (bo && bo.name) || id;
  }
  function paxOf(s){
    var p = (typeof bkSplitPax === 'function') ? bkSplitPax(s) : s;
    var o = {}; PAX.forEach(function(k){ o[k] = Math.max(0, +(p && p[k]) || 0); }); return o;
  }
  function splitBody(parts){
    return parts.map(function(p){ var q = paxOf(p); return { boat_id: p.boatId, ad: q.ad, chd: q.chd, inf: q.inf, foc: q.foc }; });
  }
  function rerender(){
    try{
      if(typeof _bkV2 !== 'undefined' && _bkV2 && _bkV2.boatAssignMode && typeof bookingV2Render === 'function') bookingV2Render();
      else if(O.activeView && O.activeView() === 'boatassign' && typeof renderBoatAssign === 'function') renderBoatAssign();
      else if(typeof bookingV2Render === 'function') bookingV2Render();
    }catch(_){}
    if(typeof renderCheckinAll === 'function'){ try{ renderCheckinAll(); }catch(_){} }
  }

  /* the server's trip.operations → the booking's local ops for that day
     (a split keeps ops.boatId = its first boat: old readers still look there) */
  function applyOps(b, d, ops){
    if(!ops) return;
    var o = opsFor(b, d);
    var splits = Array.isArray(ops.boat_splits) ? ops.boat_splits : [];
    if(splits.length){
      o.boatSplits = splits.map(function(s){
        var q = { boatId: s.boat_id }; PAX.forEach(function(k){ q[k] = +s[k] || 0; });
        q.pax = PAX.reduce(function(n, k){ return n + q[k]; }, 0);
        return q;
      });
      o.boatId = splits[0].boat_id;
    } else {
      delete o.boatSplits;
      o.boatId = ops.boat_id || null;
    }
    o.boatPulled = !!ops.boat_pulled;
    /* §chBoatOff · a charter's boat is its charter boat: the server changed or took it off with the dispatch boat (trip-ops PATCH),
       so the trip follows, or the charter heal would put the old boat back on ops.boatId */
    var ct = tripOn(b, d);
    if(ct && ct.bookingMode === 'charter' && !splits.length){
      var was = ct.charterBoatId || null;
      ct.charterBoatId = ops.boat_id || null;
      /* §chBoatOff3 · Boat Operation's ⚓ on the old / new boat comes from the day's deployments: read that day again */
      if(was !== ct.charterBoatId){ try{ if(O.deployments && O.deployments.live && O.deployments.live.days) O.deployments.live.days([d]); }catch(_){} }
    }
    /* §upgPromise · a promise broken with a reason followed the booking, or went back to seat-fill */
    var t = tripOn(b, d);
    if(t && t.upg && ops.upgrade){
      t.upg.kind = ops.upgrade.kind || 'fill';
      if(ops.upgrade.promised_boat_id) t.upg.boatId = ops.upgrade.promised_boat_id; else delete t.upg.boatId;
      if(ops.upgrade.broken && ops.upgrade.broken.length) t.upg.broken = ops.upgrade.broken;
    }
  }
  /* §upgPromise · legacy bkUpgPromiseGuard's words · null when staff cancel or give no reason */
  function promiseReason(b, d, boatId){
    var t = tripOn(b, d), promised = (t && t.upg && t.upg.boatId) || '';
    var why = window.prompt('GUARANTEED UPGRADE\nThe customer was promised boat ' + boatName(promised) + ' on ' + d + '.\nMoving this booking' + (boatId ? (' to ' + boatName(boatId)) : ' off the boat')
      + ' breaks that promise.\n\nType the reason to move it anyway (recorded in the booking history):', '');
    return why && String(why).trim() ? String(why).trim() : null;
  }

  /* §boatNow (2026-12-26) · owner "Assign เรือ แล้วดีเลย์ เกิดจากอะไร" → "แก้หน้าจอก่อน". A pick showed nothing on its row until the
     server had answered (0.25 s mostly, 1 time in 11 over 1 s, up to 5.8 s on 26 Dec) and the whole page was drawn after it, and picks
     made in a row waited for each other. Now the row shows the boat at the click, dimmed (.bsv) while the save is on its way, and one
     draw follows a run of picks. The server still decides:
       · refused / no answer → the last boat the server confirmed comes back, with the same red toast as before;
       · a second pick on the same row before the first answered: the first answer does not flip the row back, it only becomes the
         boat to go back to;
       · a booking read that lands meanwhile does not overwrite the row (O.bookings.hold / free, as for this booking's other writes).
     Not shown ahead (they wait for the answer, as before): charters, a booking promised to another boat, a boat the page already
     counts as too full, a booking the server does not hold yet. */
  var early = {};                               // booking id|day → { n: saves on their way, base: last confirmed boat }
  function earlyKey(id, d){ return id + '|' + (d || ''); }
  window.laOpsBoatSaving = function(id, d){ return !!early[earlyKey(id, d)]; };
  function boatOf(b, d){ var o = opsRead(b, d); return { boatId: o.boatId || null, boatPulled: o.boatPulled, boatSplits: Array.isArray(o.boatSplits) ? O.clone(o.boatSplits) : null }; }
  function putBoat(b, d, s){
    var o = opsFor(b, d); o.boatId = s.boatId;
    if(s.boatPulled === undefined) delete o.boatPulled; else o.boatPulled = s.boatPulled;
    if(s.boatSplits) o.boatSplits = O.clone(s.boatSplits); else delete o.boatSplits;
  }
  function mayShowEarly(b, d, boatId, routeId){
    var t = tripOn(b, d, routeId);
    if(!b.opsId || !t || !t.opsTripId || t.bookingMode === 'charter' || t.charterBoatId) return false;
    if(t.upg && t.upg.kind === 'promise' && t.upg.boatId && t.upg.boatId !== boatId) return false;
    if(boatId && opsRead(b, d).boatId !== boatId && typeof baAssignedPax === 'function' && typeof boatCapFor === 'function' && typeof bookingV2PaxAllTot === 'function'){
      try{
        var cap = +boatCapFor(boatId, d) || 0, tol = (typeof BA_CAP_TOL !== 'undefined') ? BA_CAP_TOL : 2;
        var mine = (b.trips || []).filter(function(x){ return x && (x.date || '') === d; }).reduce(function(n, x){ return n + (bookingV2PaxAllTot(x.pax || {}) || 0); }, 0);
        if(cap > 0 && baAssignedPax(d, boatId) + mine > cap + tol) return false;
      }catch(_){}
    }
    return true;
  }
  /* the row's boat button, painted in place: the full draw (0.3-0.6 s on a busy day) comes after the run of picks */
  function buttonsOf(id){
    try{
      return Array.prototype.filter.call(document.querySelectorAll('#bkv2-host .t2-bpk, #bkv2-host .bac-pk'), function(el){
        return String(el.getAttribute('onclick') || '').indexOf("bookingV2BoatPicker(this,'" + id + "'") >= 0;
      });
    }catch(_){ return []; }
  }
  function text(v){ return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function paint(id, d, boatId){
    if(typeof window.bookingV2Tab2ActiveDate === 'function' && window.bookingV2Tab2ActiveDate() !== d) return;
    buttonsOf(id).forEach(function(el){
      var bac = el.classList.contains('bac-pk'), nm = boatId ? boatName(boatId) : '';
      el.classList.add('bsv'); el.classList.toggle('add', !boatId); el.classList.remove('pl');
      if(!boatId){ el.innerHTML = bac ? '<span class="nm">+ ' + text(typeof laT === 'function' ? laT('เลือกเรือ') : 'เลือกเรือ') + '</span>' : '+'; return; }
      var col = (typeof bookingV2BoatAvatarColor === 'function') ? bookingV2BoatAvatarColor(boatId) : '#185FA5';
      var ini = text((typeof bookingV2BoatInitials === 'function') ? bookingV2BoatInitials(nm) : nm.slice(0, 2));
      el.innerHTML = bac
        ? '<span class="av" style="background:' + col + '">' + ini + '</span><span class="nm">' + text(nm) + '</span>'
        : '<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%"><span style="width:22px;height:22px;border-radius:50%;background:' + col
          + ';color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:\'DM Mono\',monospace;flex:none">' + ini
          + '</span><span style="font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis">' + text(nm) + '</span></span>';
    });
  }
  function onBooking(){ try{ return !!(O.activeView && O.activeView() === 'booking') && typeof bookingV2Render === 'function'; }catch(_){ return false; } }
  function draw(){ if(onBooking() && typeof bookingV2RenderKeep === 'function') bookingV2RenderKeep(); else rerender(); }
  var drawT = null, drawSince = 0, DRAW_WAIT = 250, DRAW_MAX = 1000;
  function drawSoon(){
    if(!onBooking()){ rerender(); return; }
    var now = Date.now(); if(!drawSince) drawSince = now;
    if(drawT) clearTimeout(drawT);
    drawT = setTimeout(function(){ drawT = null; drawSince = 0; draw(); }, Math.max(0, Math.min(DRAW_WAIT, drawSince + DRAW_MAX - now)));
  }
  /* §boatFresh (2026-12-29) · owner: "บางที่มันใส่เรือไม่ติด". The save was on the server, the screen dropped it: a boat save
     leaves the booking's version and updated_at alone (day-of writes keep their own tables), so no guard can tell a booking copy
     read BEFORE the save from one read after it. By trip reads the day's manifests again on a draw (40-ops-bookings.js
     refreshDay, when a route's copy is old or another desk changed it), and since §boatNow the row is drawn at the click: that
     read starts before the save is in, answers after it, and put "no boat" back until the next read (a minute later, or a
     refresh). Same cure as §ckFresh for check-ins: the boat this window saved is kept for FRESH_MS and put back over any booking
     copy merged in that time (mergeInto and _opsBookingMerge call boatFreshReapply); a read that starts later carries the boat
     itself. A boat on its way (shown early) is kept the same way. Nothing is asked of the server for it. */
  var FRESH_MS = 20000, fresh = {};
  function freshMark(b, d){
    if(!b) return;
    var e = { at: Date.now(), d: d, s: boatOf(b, d) };
    [b.opsId, b.id].forEach(function(id){ if(id){ (fresh[id] = fresh[id] || {})[d] = e; } });
  }
  O.boatFreshReapply = function(bk){
    if(!bk) return false;
    var done = false, now = Date.now();
    try{
      var m = fresh[bk.opsId] || fresh[bk.id];
      if(m) Object.keys(m).forEach(function(d){
        var e = m[d];
        if(now - e.at > FRESH_MS){ delete m[d]; return; }
        putBoat(bk, d, e.s); done = true;
      });
      Object.keys(early).forEach(function(k){
        var e = early[k]; if(!e.shown || k.slice(0, k.lastIndexOf('|')) !== String(bk.id)) return;
        putBoat(bk, k.slice(k.lastIndexOf('|') + 1), e.shown); done = true;
      });
    }catch(_){}
    return done;
  };
  function holdRow(id){ if(O.bookings && O.bookings.hold) O.bookings.hold(id); }
  function freeRow(id){ if(O.bookings && O.bookings.free) O.bookings.free(id); }
  /* shows the boat now; answers what the save calls when it is over: done(trip) / undo() */
  function showEarly(b, d, boatId){
    var id = b.id, k = earlyKey(id, d), e = early[k];
    if(!e) e = early[k] = { n: 0, base: boatOf(b, d) };
    e.n++; holdRow(id);
    e.shown = { boatId: boatId || null, boatPulled: false, boatSplits: null };
    putBoat(b, d, e.shown);
    paint(id, d, boatId || null);
    function over(){ e.n--; if(!e.n){ delete early[k]; buttonsOf(id).forEach(function(el){ el.classList.remove('bsv'); }); } freeRow(id); }
    function now(){ return byClientId(id) || b; }     // a reload may have put a fresh object in the list
    return {
      done: function(trip){
        var c = now(), shown = boatOf(c, d);
        if(trip) applyOps(c, d, trip.operations);
        e.base = boatOf(c, d);
        if(e.n > 1) putBoat(c, d, shown);
        over();
      },
      undo: function(){ if(e.n === 1) putBoat(now(), d, e.base); over(); }
    };
  }
  /* the save went through and the row already shows it: the figures are read again now, and drawn once with what they answer */
  function settled(d){
    if(!onBooking()){ rerender(); return; }
    try{ if(typeof window.laOpsByTripFor === 'function') window.laOpsByTripFor(d, !!(typeof _bkV2CityTourOnly !== 'undefined' && _bkV2CityTourOnly)); }catch(_){}
    if(typeof bookingV2RedrawForData === 'function') bookingV2RedrawForData(); else draw();
    if(typeof renderCheckinAll === 'function'){ try{ renderCheckinAll(); }catch(_){} }
  }
  /* no answer at all (time limit, line lost): the server may have saved it, so its copy is read again */
  function askAgain(id, err){ if(err && (err.code === 'timeout' || !err.status) && err.code !== 'not_synced' && O.bookings && O.bookings.reload) O.bookings.reload(id); }

  /* un-queued: one PATCH; resolves with the server's trip */
  function patchNow(tripId, body){
    return O.call('PATCH', '/operations/trip-ops/' + enc(tripId), body).then(function(res){ return (res && res.trip) || null; });
  }
  function canRaise(){ try{ return typeof boatCapMayRaise !== 'function' || boatCapMayRaise(); }catch(_){ return false; } }

  /* one booking's boat for one day · {boat_id} or {boat_splits} · asks for a raise on boat_full
     when allowed and opts.ask is not false · resolves with the trip, or rejects with the error */
  function setBoat(b, d, body, opts){
    opts = opts || {};
    var t = tripOn(b, d, opts.routeId);
    if(!b.opsId || !t || !t.opsTripId){
      var e = new Error('This booking is not saved to operation-backend yet'); e.code = 'not_synced';
      return Promise.reject(e);
    }
    return O.queue(function(){ return patchNow(t.opsTripId, body); }).catch(function(err){
      if(!(err && err.code === 'guaranteed_boat') || opts.ask === false) throw err;
      var why = promiseReason(b, d, body.boat_id || (body.boat_splits && body.boat_splits[0] && body.boat_splits[0].boat_id) || '');
      if(!why) throw err;
      body = Object.assign({}, body, { promise_reason: why });
      return O.queue(function(){ return patchNow(t.opsTripId, body); });
    }).catch(function(err){
      if(!(err && err.code === 'boat_full') || opts.ask === false || !canRaise()) throw err;
      var reason = window.prompt(err.message + '\n\nEMERGENCY ONLY: raise this boat\'s capacity for the day?\nType the reason (your name is recorded), or Cancel to leave it.', '');
      if(!reason || !String(reason).trim()) throw err;
      var again = Object.assign({}, body, { raise_capacity: { reason: String(reason).trim() } });
      return O.queue(function(){ return patchNow(t.opsTripId, again); });
    }).then(function(trip){
      if(opts.early) opts.early.done(trip);
      else if(trip) applyOps(b, d, trip.operations);
      freshMark(byClientId(b.id) || b, d);
      if(!opts.quiet) O.wrote('trip-boat');
      return trip;
    }, function(err){
      if(opts.early) opts.early.undo();
      throw err;
    });
  }

  /* ── one booking ── */
  wrap('bookingV2AssignBoat', function(bkId, boatId, date){
    var b = byClientId(bkId); if(!b) return null;
    var d = dateOf(b, date);
    var cur = opsRead(b, d);
    if(Array.isArray(cur.boatSplits) && cur.boatSplits.length
       && !window.confirm('บุคกิ้งนี้แยกลง ' + cur.boatSplits.length + ' ลำอยู่\nเลือกลำเดียวจะยกเลิกการแยกทั้งหมด — ยืนยันไหม')) return null;
    var ey = mayShowEarly(b, d, boatId || null) ? showEarly(b, d, boatId || null) : null;
    if(ey) drawSoon();
    return setBoat(b, d, { boat_id: boatId || null }, { early: ey }).then(function(){ if(ey) settled(d); else rerender(); }, function(e){
      O.fail('Boat not assigned · ' + failCode(e), e); if(ey) draw(); else rerender(); askAgain(b.id, e);
    });
  });

  /* ── the split popup ── */
  wrap('bookingV2BoatSplitApply', function(){
    var m = (typeof _bkBoatM !== 'undefined') ? _bkBoatM : null; if(!m) return null;
    var b = byClientId(m.bkId); if(!b) return null;
    var sum = function(p){ return PAX.reduce(function(n, k){ return n + Math.max(0, +(p && p[k]) || 0); }, 0); };
    var parts = (m.parts || []).filter(function(p){ return sum(p) > 0; });
    if(!parts.length) return null;
    if(parts.reduce(function(n, p){ return n + sum(p); }, 0) !== sum(m.pool)) return null;
    if(parts.some(function(p){ return !p.boatId; })){ window.alert('ยังมีก้อนที่ไม่ได้เลือกเรือ'); return null; }
    var ids = parts.map(function(p){ return p.boatId; });
    if(ids.some(function(x, i){ return ids.indexOf(x) !== i; })){ window.alert('เลือกเรือซ้ำลำ — รวมให้เป็นก้อนเดียว หรือเปลี่ยนลำ'); return null; }
    var body = parts.length === 1 ? { boat_id: parts[0].boatId } : { boat_splits: splitBody(parts) };
    return setBoat(b, m.date, body).then(function(){
      if(typeof bookingV2BoatSplitClose === 'function') bookingV2BoatSplitClose();
      rerender();
      O.toast({ kind: 'success', title: parts.length > 1 ? 'แยกลงเรือแล้ว' : 'จัดลงลำเดียว',
        sub: parts.map(function(p){ return boatName(p.boatId) + ' ' + sum(p); }).join(' · ') });
    }, function(e){ O.fail('Boats not split · ' + failCode(e), e); });
  });

  /* ── back to one boat ── */
  wrap('bookingV2BoatUnsplit', function(bkId, date){
    var b = byClientId(bkId); if(!b) return null;
    var d = dateOf(b, date);
    var splits = opsRead(b, d).boatSplits;
    if(!Array.isArray(splits) || !splits.length) return null;
    var first = splits[0] || {};
    var tot = splits.reduce(function(n, s){ var q = paxOf(s); return n + q.ad + q.chd + q.inf + q.foc; }, 0);
    if(!window.confirm('รวมกลับเป็นลำเดียว — คนทั้ง ' + tot + ' คนจะไปอยู่ ' + boatName(first.boatId) + ' ลำเดียว\nถ้าเกินความจุจะขึ้นเตือนที่หน้าจัดเรือ · ยืนยันไหม')) return null;
    return setBoat(b, d, { boat_id: first.boatId || null }).then(rerender, function(e){
      O.fail('Boats not merged · ' + failCode(e), e);
    });
  });

  /* ── ticked rows to one boat · one PATCH each, in order; a refused row is skipped and listed ── */
  wrap('bookingV2BoatAssignSelected', function(date, routeId, boatId){
    if(!boatId) return null;
    var sel = window._bkV2BoatSel || {};
    var ids = Object.keys(sel).filter(function(k){ return sel[k]; });
    if(!ids.length){ window.alert('Tick at least one row first.'); return null; }
    var done = 0, skipped = [];
    var chain = Promise.resolve();
    /* §boatNow · every ticked row shows the boat at once; each is still its own save, in order. The page is told once, at the end */
    var jobs = [];
    ids.forEach(function(id){
      var b = byClientId(id); if(!b || !tripOn(b, date, routeId)) return;
      jobs.push({ id: id, b: b, early: mayShowEarly(b, date, boatId, routeId) ? showEarly(b, date, boatId) : null });
    });
    if(jobs.some(function(j){ return j.early; })) drawSoon();
    jobs.forEach(function(j){
      chain = chain.then(function(){
        return setBoat(j.b, date, { boat_id: boatId }, { routeId: routeId, ask: false, early: j.early, quiet: true }).then(function(){
          delete sel[j.id]; done++;
        }, function(e){ skipped.push((j.b.leadPax || j.b.customerName || j.id) + ' (' + failCode(e) + ')'); askAgain(j.b.id, e); });
      });
    });
    return chain.then(function(){
      if(done) O.wrote('trip-boat');
      if(skipped.length) draw();                       // the refused rows are back on their boat before the list of them opens
      if(skipped.length) window.alert('Assigned ' + done + ' booking(s) to ' + boatName(boatId) + '.\nSkipped ' + skipped.length + ': ' + skipped.join(', ')
        + '\n\nboat_full: assign a skipped row on its own to raise this boat\'s capacity for the day (reason required).'
        + '\nguaranteed_boat: the customer was promised another boat. Move that row on its own if you really must.');
      rerender();
    });
  });

  /* ── one boat off the whole trip · one PATCH each, in order; a refused row stays and is listed ──
     legacy cleared ops.boatId in the browser and called acctPersistBookings, a no-op in ops mode,
     so the boats looked removed and came back on reload. The legacy confirm is kept word for word */
  wrap('bookingV2BoatClearTrip', function(boatId, date, rid){
    var S = bookingV2BoatClearScan(boatId, date, rid);
    var nm = boatName(boatId);
    var ref = function(b){ return b.voucherRef || b.code || b.id; };
    var sk = S.split.length ? ('\n\n' + S.split.length + ' booking(s) split across several boats are not changed - open each one to change its split:\n  ' + S.split.map(ref).join(', ')) : '';
    if(!S.one.length){ if(S.split.length) window.alert('Nothing to remove from ' + nm + ' except split bookings.' + sk); return null; }
    if(!window.confirm('Remove boat ' + nm + ' from ' + S.one.length + ' booking(s) (' + S.pax + ' pax) on this trip?\n' + date + '\n\nThey go back to "not assigned".' + sk)) return null;
    var done = 0, kept = [], refused = [];
    var chain = Promise.resolve();
    S.one.forEach(function(b){
      chain = chain.then(function(){
        return setBoat(b, dateOf(b, date), { boat_id: null }, { routeId: rid, ask: false }).then(function(){
          done++;
        }, function(e){
          if(e && e.code === 'guaranteed_boat') kept.push(ref(b));
          else refused.push(ref(b) + ' (' + failCode(e) + ')');
        });
      });
    });
    return chain.then(function(){
      var msgs = [];
      if(kept.length) msgs.push('Kept ' + kept.length + ' GUARANTEED booking(s) on ' + nm + ': ' + kept.join(', ') + '\nThe customer was promised this boat. Move them one by one if you really must.');
      if(refused.length) msgs.push('Removed ' + done + ' booking(s) from ' + nm + '.\nNot removed ' + refused.length + ': ' + refused.join(', '));
      if(msgs.length) window.alert(msgs.join('\n\n'));
      if(typeof bookingV2RenderKeep === 'function') bookingV2RenderKeep(); else rerender();   // the scroll stays put, as in legacy
    });
  });

  /* ── snapshot / restore for the two that run their own form first ── */
  function snapBoats(b){
    var out = {};
    (b.trips || []).forEach(function(t){
      if(!t || !t.date || out[t.date]) return;
      var o = opsRead(b, t.date);
      out[t.date] = { boatId: o.boatId || null, boatSplits: Array.isArray(o.boatSplits) ? O.clone(o.boatSplits) : null };
    });
    return out;
  }
  function restoreBoats(b, snap){
    Object.keys(snap).forEach(function(d){
      var o = opsFor(b, d), s = snap[d];
      o.boatId = s.boatId;
      if(s.boatSplits) o.boatSplits = s.boatSplits; else delete o.boatSplits;
    });
  }
  /* the days whose boat changed, each as the body that says the new boat */
  function changedBodies(b, before){
    var after = snapBoats(b), out = [];
    Object.keys(after).forEach(function(d){
      var a = after[d], s = before[d] || {};
      if(JSON.stringify(a) === JSON.stringify(s)) return;
      out.push({ date: d, body: (a.boatSplits && a.boatSplits.length > 1) ? { boat_splits: splitBody(a.boatSplits) } : { boat_id: a.boatId || null } });
    });
    return out;
  }

  /* pier "move boat" · its form decides the boat and the reason; the server decides if it may */
  wrap('pckMoveSave', function(bkId){
    var b = byClientId(bkId);
    var before = b ? snapBoats(b) : null;
    var hist = b && Array.isArray(b.history) ? b.history.length : -1;
    var ok = originals.pckMoveSave ? originals.pckMoveSave.apply(this, arguments) : false;
    if(!ok || !b) return ok;
    var changes = changedBodies(b, before);
    restoreBoats(b, before);                        // server first: the move shows once the server took it
    changes.reduce(function(p, c){
      return p.then(function(){ return setBoat(b, c.date, c.body, { ask: false }); });
    }, Promise.resolve()).then(rerender, function(e){
      restoreBoats(b, before);
      if(hist >= 0 && Array.isArray(b.history) && b.history.length > hist) b.history.length = hist;
      O.fail('Boat not moved · ' + failCode(e), e);
      rerender();
    });
    return ok;
  });

  /* Boat Operation "replace boat" · the bookings move inside the deployment sync */
  wrap('bop2RpMoveBookings', function(d, fromId, toId){
    var snaps = allBookings().filter(function(b){ return b && tripOn(b, d); }).map(function(b){ return { b: b, before: snapBoats(b) }; });
    var n = originals.bop2RpMoveBookings ? originals.bop2RpMoveBookings.apply(this, arguments) : 0;
    var moves = [];
    snaps.forEach(function(s){
      changedBodies(s.b, s.before).forEach(function(c){
        var undoBody = (s.before[c.date] && s.before[c.date].boatSplits && s.before[c.date].boatSplits.length > 1)
          ? { boat_splits: splitBody(s.before[c.date].boatSplits) } : { boat_id: (s.before[c.date] || {}).boatId || null };
        moves.push({ b: s.b, date: c.date, body: c.body, undo: undoBody, before: s.before });
      });
    });
    if(!moves.length) return n;
    var ops = moves.map(function(mv){
      var t = tripOn(mv.b, mv.date);
      return {
        label: 'move ' + (mv.b.leadPax || mv.b.id) + ' ' + fromId + ' → ' + toId + ' on ' + mv.date,
        run: function(){
          if(!mv.b.opsId || !t || !t.opsTripId){ var e = new Error('Booking ' + mv.b.id + ' is not saved to operation-backend yet'); e.code = 'not_synced'; return Promise.reject(e); }
          return patchNow(t.opsTripId, mv.body).then(function(trip){ if(trip) applyOps(mv.b, mv.date, trip.operations); });
        },
        undo: function(){ return (t && t.opsTripId) ? patchNow(t.opsTripId, mv.undo) : Promise.resolve(null); }
      };
    });
    if(O.deployments && O.deployments.addBetween){
      O.deployments.addBetween({ ops: ops, onFail: function(){
        moves.forEach(function(mv){ restoreBoats(mv.b, mv.before); });
        rerender();
      } });
    } else {
      moves.forEach(function(mv){ restoreBoats(mv.b, mv.before); });
      refuse('Bookings not moved', 'Boat Operation is not on operation-backend');
    }
    return n;
  });

  wrap('baAutoAssign', function(){
    O.toast({ kind: 'pending', title: 'Auto-assign is not on operation-backend', status: 'NOT YET', sub: 'Assign boats by hand. Nothing was changed.', dur: 6000 });
    return null;
  });

  O.boats = { setBoat: setBoat, applyOps: applyOps, promiseReason: promiseReason };
})();
