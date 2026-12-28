/* ════════════════════════════════════════════════════════════════════════
   §opsParkSets · Pier Park "Ticket Management" sets (legacy §pkSets) on operation-backend
   ────────────────────────────────────────────────────────────────────────
   GET    /v1/pier-office/{pier}/days/{date}/park-sets             → { types, sets, pool }
   POST   …/park-sets/draw      {boat_id, counts, picks, skip, set_id}   → picks (writes nothing)
   POST   …/park-sets           {boat_id, counts, picks, name}           → a new set
   PATCH  …/park-sets/{id}      {name, counts, picks}                    → edit an open set
   DELETE …/park-sets/{id}
   PATCH  …/park-sets/{id}      {lot}                                    → move a set to another lot (§pkLot, also when bought)
   POST   …/park-sets/{id}/bought | /unbought                            (no body)

   Legacy kept the sets in PIER_CFG.parkSets (a blob on one device), drew the people at random in the
   browser and decided the amount from the typed price card. In ops mode:
     · the server draws (pkSetCnt / pkSetQuick / pkSetTog / pkSetShuffle ask POST …/draw and put the answer's
       `picks` in the draft) and enforces "one person in one set", the bought lock and the amount
     · pkSets(date) answers from the server's sets (converted to legacy's shape); pkSetsWrite is a no-op
     · pkSetFill is a no-op (the renderer calls it on every redraw and cannot wait for a request)
     · pkSetAmt reads the server's amount (the route's cost plan), not the typed price card
   Client alerts of pkSetSave (no tickets / not enough people) are kept so the screen answers at once.
   A refused write is shown with alert(message), as legacy's pkSetSave does, and the sets are re-read.
   Legacy mode: every wrapper delegates to the captured original when !enabled().
   Classic script · loads after 32-ops-park.js and 42-ops-pier-core.js, before 90-ops-boot.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var enc = encodeURIComponent;
  var L = {};
  ['pkSets','pkSetsWrite','pkSetFill','pkSetCnt','pkSetQuick','pkSetTog','pkSetShuffle','pkSetSave','pkSetDel','pkSetLot','pkLotAuto','pkLotAutoRun','pkSetBought','pkSetAmt','renderPierPark','pkSetXls','pkTkExcel']
    .forEach(function(n){ L[n] = window[n]; });
  function enabled(){ return !!(O.enabled && O.enabled()); }

  var st = { data: {}, pending: {}, failed: {}, seq: {}, last: {} };    // keyed by pier|date
  function curKey(){ return (window._poPier || '') + '|' + (window._poDate || ''); }
  function base(pier, date){ return '/v1/pier-office/' + enc(pier) + '/days/' + enc(date) + '/park-sets'; }
  function nat3(n){ try{ return typeof window.pckNat3 === 'function' ? window.pckNat3(n) : (n || ''); }catch(_){ return n || ''; } }
  function redraw(){ if(typeof window.renderPierPark === 'function') window.renderPierPark(); }

  /* one server set -> legacy's PIER_CFG.parkSets[date][i] shape; the server's own numbers ride along (_srv) */
  function convSet(s){
    var o = {
      id: s.id, name: s.name || '', bid: s.boat_id, rid: s.route_id, lot: s.lot || 1, pier: s.pier || '', cnt: s.counts || {},
      people: (s.people || []).map(function(p){
        /* §pkFrNat · same rule as ops/32 convPerson: a foreign seat (key …|ph|…) that borrowed a Thai lead's nationality reads "ตปท" */
        var unk = /\|ph\|/.test(String(p.key || '')) && /FR$/.test(String(p.cat || '')) && String(p.nationality || '').toUpperCase() === 'TH';
        var q = { k: p.key, full: p.full || '', nat3: unk ? 'ตปท' : nat3(p.nationality), cat: p.cat, bkId: p.booking_id, vc: p.voucher || '', ph: !!p.waiting };
        if(p.from_boat_id) q.from = p.from_boat_id;
        return q;
      }),
      by: s.created_by || '', at: s.created_at || '', bought: !!s.bought
    };
    if(s.edited_by) o.editBy = s.edited_by;
    if(s.edited_at) o.editAt = s.edited_at;
    if(s.bought){ o.boughtAt = s.bought_at || ''; o.boughtBy = s.bought_by || ''; }
    o._srv = { amount: s.amount, miss: s.miss || [], missing_count: s.missing_count || 0 };
    return o;
  }

  /* ── reads ──────────────────────────────────────────────────────────── */
  function load(pier, date){
    pier = pier || window._poPier; date = date || window._poDate;
    if(!pier || !date) return Promise.resolve(null);
    var key = pier + '|' + date, my = (st.seq[key] = (st.seq[key] || 0) + 1);
    st.pending[key] = true;
    return st.last[key] = O.get(base(pier, date)).then(function(j){
      if(my !== st.seq[key]) return st.last[key];     // a later read won: done when that one is
      st.pending[key] = false; st.failed[key] = false;
      /* UI parity pok-ranong (2026-11-28) · legacy's pkSets(date) is keyed by the date alone (PIER_CFG.parkSets[date]), so a pier's
         page also counts and lists the sets the other piers made that day; the server sends those as other_pier_sets */
      st.data[key] = { sets: ((j && j.sets) || []).concat((j && j.other_pier_sets) || []).map(convSet), pool: (j && j.pool) || [] };
      return j;
    }, function(e){
      if(my === st.seq[key]){ st.pending[key] = false; st.failed[key] = true; }
      O.fail('Park ticket sets did not load', e);
      return null;
    });
  }
  function ensure(){
    var key = curKey();
    if(!window._poPier || !window._poDate || st.data[key] || st.pending[key] || st.failed[key]) return;
    load().then(function(j){ if(j) redraw(); });
  }
  window.renderPierPark = function(){
    var r = L.renderPierPark.apply(this, arguments);
    if(enabled()) ensure();
    return r;
  };

  window.pkSets = function(date){
    if(!enabled()) return L.pkSets.apply(this, arguments);
    var d = st.data[(window._poPier || '') + '|' + date];
    return d ? d.sets : [];
  };
  window.pkSetsWrite = function(){
    if(!enabled()) return L.pkSetsWrite.apply(this, arguments);
    /* the server keeps the sets; PIER_CFG.parkSets is never written in ops mode */
  };
  window.pkSetFill = function(D){
    if(!enabled()) return L.pkSetFill.apply(this, arguments);
    return D;
  };
  window.pkSetAmt = function(S){
    if(!enabled() || !S || !S._srv) return L.pkSetAmt.apply(this, arguments);
    var by = {}, miss = (S._srv.miss || []).slice();
    (S.people || []).forEach(function(q){ by[q.cat] = (by[q.cat] || 0) + 1; });
    if(S._srv.amount === null || S._srv.amount === undefined){ miss = Object.keys(by); return { amt: 0, by: by, miss: miss }; }   // no price on the route
    return { amt: +S._srv.amount || 0, by: by, miss: miss };
  };

  /* ── the draw ───────────────────────────────────────────────────────── */
  var drawSeq = 0;
  function counts(D){
    var c = {}; Object.keys(D.cnt || {}).forEach(function(k){ var n = parseInt(D.cnt[k], 10) || 0; c[k] = Math.max(0, Math.min(999, n)); });
    return c;
  }
  function drawBody(D, picks, skip){
    var b = { boat_id: D.bid, counts: counts(D), picks: picks, skip: skip };
    if(D.id) b.set_id = D.id;
    return b;
  }
  // ask the server for the picks; the answer replaces D.picks (D.fresh marks the people newly drawn)
  var drawing = 0, drawLast = Promise.resolve();   // §pkCntStayOps · Save waits for a draw still on its way
  function draw(D, picks, skip){
    drawing++;
    var p = draw0(D, picks, skip);
    drawLast = p.then(function(){ drawing--; }, function(){ drawing--; });
    return p;
  }
  /* §pkDrawFresh (2026-12-28) · owner "เด็กมันมี 24 คน ไม่ใช่เหรอ": the server draws from the bookings as they are now, the page
     still held the day as it was opened. A person of a booking keyed in between was drawn but unknown here: shown as "หายจากใบจอง",
     not counted, and Save said "Not enough people left (need 5, have 4)". Now the day is read again when the draft holds someone
     the page does not know. */
  function unknown(picks){
    var D = open(); if(!D) return false;
    var P = window.pkSetPool(window.pk3Flat(), D).P;
    return (picks || []).some(function(k){ return !P[k]; });
  }
  function readDay(){
    if(!O.park || !O.park.load) return Promise.resolve();
    var key = curKey();
    return O.park.load(undefined, undefined, undefined, true).then(function(){
      if(curKey() === key && window._pk3Args) window._pk3Args[0] = window.pk3Flat();   // the names list alone (pkListPaint) reads these boats
    });
  }
  function draw0(D, picks, skip){
    var my = ++drawSeq;
    var before = (D.picks || []).slice();
    /* §pkListFast (2026-12-15) · the draw writes nothing, so it no longer waits in the one-at-a-time write queue behind other saves
       (and no "Saving..." badge); a later draw still wins over an earlier answer (drawSeq) */
    return O.post(base(window._poPier, window._poDate) + '/draw', drawBody(D, picks, skip)).then(function(a){
      if(my !== drawSeq) return;                                       // a later draw won
      if(open() === D && unknown(a && a.picks)) return readDay().then(function(){ return a; });
      return a;
    }).then(function(a){
      if(my !== drawSeq) return;                                       // also while the day was read
      D.picks = ((a && a.picks) || []).slice();
      D.fresh = D.fresh || {};
      D.picks.forEach(function(k){ if(before.indexOf(k) < 0) D.fresh[k] = 1; });
    }, function(e){
      if(my === drawSeq) alert((e && e.message) || 'The draw was refused');
    });
  }
  function skipKeys(D){ return Object.keys(D.skip || {}).filter(function(k){ return D.skip[k]; }); }
  function open(){
    var D = typeof window.pkSetDraft === 'function' ? window.pkSetDraft() : null;
    return (D && !D.locked) ? D : null;
  }

  window.pkSetCnt = function(cat, v, el){
    if(!enabled()) return L.pkSetCnt.apply(this, arguments);
    var D = open(); if(!D) return;
    v = Math.max(0, parseInt(v, 10) || 0); D.cnt[cat] = v;
    /* §pkCntStayOps (2026-12-14) · owner "ตรงนี้ที่เด้ง" (ช่องจำนวนในแถวเรือ, Ticket management)
       §pkCntStay fixed only the legacy path; here the answer of the draw redrew the whole page and put the cursor back
       in the box just changed, while the person was already typing in the next one. Now: the row's figures change at once
       (pkCntRow); after the draw the page is redrawn only once the cursor has left the count boxes and the mouse is up
       (pkCntFlush, as legacy); Enter (pkCntKey) still redraws at once and stays in its box. */
    if(el && typeof window.pkCntRow === 'function' && typeof window.pkCntFlush === 'function'){
      window.pkCntRow(el);
      var now = !!window._pkCntNow; window._pkCntNow = false;
      return draw(D, D.picks || [], skipKeys(D)).then(function(){ window._pkCntDirty = true; window.pkCntFlush(now); });
    }
    return draw(D, D.picks || [], skipKeys(D)).then(function(){
      redraw();
      try{ var el = document.querySelector('#pk-host-' + window._poPier + ' .pk3-in[data-cat="' + cat + '"]'); if(el){ el.focus(); el.select(); } }catch(_){}
    });
  };
  window.pkSetQuick = function(mode){
    if(!enabled()) return L.pkSetQuick.apply(this, arguments);
    var D = open(); if(!D) return;
    var flat = window.pk3Flat(), x = window.pkSetBoatX(flat, D.bid); if(!x) return;
    var used = window.pkSetUsed(window._poDate, D.id), av = window.pkSetAvail(x.B, used), by = {};
    av.forEach(function(p){ if(mode === 'named' && p.ph && !p.typed) return; if(mode === 'fr' && !/FR$/.test(p.cat)) return; by[p.cat] = (by[p.cat] || 0) + 1; });
    D.cnt = {}; Object.keys(by).forEach(function(c){ D.cnt[c] = (mode === 'half') ? Math.ceil(by[c] / 2) : by[c]; });
    D.picks = []; D.skip = {}; D.fresh = {};
    return draw(D, [], []).then(redraw);
  };
  window.pkSetTog = function(k){
    if(!enabled()) return L.pkSetTog.apply(this, arguments);
    var D = open(); if(!D) return;
    if((D.picks || []).indexOf(k) < 0) return L.pkSetTog.apply(this, arguments);   // ticking back in: legacy's own "type is full" check, no call
    D.picks.splice(D.picks.indexOf(k), 1); D.skip = D.skip || {}; D.skip[k] = 1;
    return draw(D, D.picks, skipKeys(D)).then(redraw);
  };
  window.pkSetShuffle = function(){
    if(!enabled()) return L.pkSetShuffle.apply(this, arguments);
    var D = open(); if(!D) return;
    D.picks = []; D.skip = {}; D.fresh = {};
    return draw(D, [], []).then(redraw);
  };

  /* ── writes ─────────────────────────────────────────────────────────── */
  function write(fn){
    return O.queue(fn).then(function(r){
      O.wrote('park');
      return load().then(function(){ return r; });
    }, function(e){
      alert((e && e.message) || 'Not saved');
      return load().then(function(){ return null; });
    });
  }

  var saveRead = false;
  window.pkSetSave = function(){
    if(!enabled()) return L.pkSetSave.apply(this, arguments);
    if(saveRead) return;                                               // a second click while the day is read
    /* §pkCntStayOps · a count typed just before the click is still being drawn: save once its picks are in */
    if(drawing > 0) return drawLast.then(function(){ return window.pkSetSave(); });
    if(typeof window.poGuard === 'function' && !window.poGuard()) return;
    var D = open(); if(!D) return;
    /* §pkDrawFresh · someone in the set the page does not know: read the day once, then check with what the bookings say now */
    if(unknown(D.picks)){
      saveRead = true;
      return readDay().then(function(){ saveRead = false; if(open() === D) return save(D); }, function(){ saveRead = false; });
    }
    return save(D);
  };
  function save(D){
    var PL = window.pkSetPool(window.pk3Flat(), D), x = PL.x; if(!x){ alert('Boat not found on this date.'); return; }
    var P = {}; Object.keys(PL.P).forEach(function(k){ P[k] = PL.P[k].p; });
    var tot = 0; Object.keys(D.cnt).forEach(function(c){ tot += (+D.cnt[c] || 0); });
    if(!tot){ alert('Enter how many tickets go in this set first.'); return; }
    var by = {}; D.picks.forEach(function(k){ var p = P[k]; if(p) by[p.cat] = (by[p.cat] || 0) + 1; });
    var short = Object.keys(D.cnt).filter(function(c){ return (+D.cnt[c] || 0) > (by[c] || 0); });
    if(short.length){ redraw(); alert('Not enough people left on this route for: ' + short.map(function(c){ return c + (window.pkTkCat(c).code ? ('/' + window.pkTkCat(c).code) : '') + ' (need ' + D.cnt[c] + ', have ' + (by[c] || 0) + ')'; }).join(', ')); return; }
    var cnt = {}; Object.keys(D.cnt).forEach(function(c){ if(+D.cnt[c]) cnt[c] = +D.cnt[c]; });
    var picks = D.picks.slice(), lot = typeof window.pkLotCur === 'function' ? window.pkLotCur() : 1, name = D.name || '', id = D.id, bid = D.bid, path = base(window._poPier, window._poDate);
    return write(function(){
      if(id) return O.patch(path + '/' + enc(id), { name: name, counts: cnt, picks: picks });
      var body = { boat_id: bid, counts: cnt, picks: picks };
      if(name) body.name = name;
      if(lot > 1) body.lot = lot;                                      // §pkLot · no lot = lot 1
      return O.post(path, body);
    }).then(function(r){
      if(r){ window._pkSetD = null; }
      redraw();
    });
  }

  window.pkSetDel = function(id){
    if(!enabled()) return L.pkSetDel.apply(this, arguments);
    if(typeof window.poGuard === 'function' && !window.poGuard()) return;
    var S = window.pkSetById(id); if(!S) return;
    if(!confirm('Delete this set? (' + (S.people || []).length + ' tickets, id ' + String(S.id).slice(-4).toUpperCase() + ')')) return;
    var path = base(window._poPier, window._poDate) + '/' + enc(id);
    return write(function(){ return O.del(path); }).then(function(){
      if(window._pkSetD && window._pkSetD.id === id) window._pkSetD = null;
      redraw();
    });
  };

  /* §pkLot · the lot alone: the people and the counts are not sent, so a set edited on another desk keeps them */
  window.pkSetLot = function(id, n){
    if(!enabled()) return L.pkSetLot.apply(this, arguments);
    if(typeof window.poGuard === 'function' && !window.poGuard()) return redraw();
    var path = base(window._poPier, window._poDate) + '/' + enc(id);
    return write(function(){ return O.patch(path, { lot: parseInt(n, 10) || 1 }); }).then(redraw);
  };

  /* §pkLotAuto (2026-12-28) · owner "Auto จัดลงเรือลำที่เหลือ … ตัวที่ไม่มีใน Lot1": one set per boat for the people in no set yet,
     all into the next lot. The day and the sets are read again before the list is shown; the sets are made one after another
     (the server checks each: a person taken meanwhile refuses that set, the ones before it stay). */
  var autoBusy = false;
  window.pkLotAuto = function(){
    var self = this;
    if(!enabled() || !O.park) return L.pkLotAuto.apply(self, arguments);
    if(autoBusy) return;
    if(typeof window.poGuard === 'function' && !window.poGuard()) return;
    autoBusy = true;
    var key = curKey();
    return (O.queueRead || O.queue)(function(){ return Promise.all([O.park.load(undefined, undefined, undefined, true), load()]); })
      .then(null, function(){ return null; }).then(function(){
        autoBusy = false;
        if(curKey() === key) return L.pkLotAuto.call(self);
      });
  };
  window.pkLotAutoRun = function(PN){
    if(!enabled()) return L.pkLotAutoRun.apply(this, arguments);
    if(typeof window.poGuard === 'function' && !window.poGuard()) return;
    if(!PN || !PN.items || !PN.items.length || autoBusy) return;
    autoBusy = true;
    var path = base(window._poPier, window._poDate), done = 0, n = PN.items.length;
    return write(function(){
      return PN.items.reduce(function(p, it){
        return p.then(function(){
          var body = { boat_id: it.bid, counts: it.cnt, picks: it.keys };
          if(PN.lot > 1) body.lot = PN.lot;
          return O.post(path, body).then(function(){ done++; });
        });
      }, Promise.resolve()).then(function(){ return true; }, function(e){
        throw new Error('สร้างได้ ' + done + ' จาก ' + n + ' ชุด · ' + ((e && e.message) || 'Not saved'));
      });
    }).then(function(r){
      autoBusy = false;
      if(r && window._pkSetD && !window._pkSetD.id) window._pkSetD = null;
      redraw();
    });
  };

  window.pkSetBought = function(id, on){
    if(!enabled()) return L.pkSetBought.apply(this, arguments);
    if(typeof window.poGuard === 'function' && !window.poGuard()) return;
    var path = base(window._poPier, window._poDate) + '/' + enc(id) + (on ? '/bought' : '/unbought');
    /* 409 set_bought / not_bought: legacy re-stamped silently, so just re-read and redraw, no message */
    return O.queue(function(){ return O.post(path, undefined); }).then(function(){ O.wrote('park'); }, function(e){
      if(!(e && e.status === 409 && (e.code === 'set_bought' || e.code === 'not_bought'))) alert((e && e.message) || 'Not saved');
    }).then(function(){ return load(); }).then(function(){
      var S = window.pkSetById(id);
      if(window._pkSetD && window._pkSetD.id === id) window._pkSetD.locked = !!(S && S.bought);
      redraw();
    });
  };

  /* ── Excel (§pkXlsFresh, 2026-12-27) ────────────────────────────────── */
  // the sets of the day on screen, read again if they were read before (ops/32 calls it after a name, nationality or type is saved)
  function reread(){ var k = curKey(); return (st.data[k] || st.pending[k]) ? load() : null; }
  /* Both Excel buttons read the day and its sets again first, after the saves still waiting, so a name typed a moment ago (here
     or on another desk) is in the file. If that read fails the person decides whether what is on screen is good enough. */
  var reading = false;
  function freshThen(name){
    window[name] = function(){
      var self = this, args = arguments;
      if(!enabled() || !O.park) return L[name].apply(self, args);
      if(reading) return;
      reading = true;
      var key = curKey();
      return (O.queueRead || O.queue)(function(){ return Promise.all([O.park.load(), load()]); }).then(function(r){
        return !!(r[0] && r[1]);
      }, function(){ return false; }).then(function(ok){
        reading = false;
        if(curKey() !== key) return;                     // another day or pier was opened meanwhile
        if(!ok && !confirm('โหลดรายชื่อล่าสุดไม่สำเร็จ ชื่อที่เพิ่งพิมพ์อาจไม่อยู่ในไฟล์\n\nดาวน์โหลด Excel จากข้อมูลบนหน้าจอเลยไหม')) return;
        return L[name].apply(self, args);
      });
    };
  }
  freshThen('pkSetXls');
  freshThen('pkTkExcel');

  O.parkSets = { load: load, reread: reread, state: st };
})();
