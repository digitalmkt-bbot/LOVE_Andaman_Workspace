/* ══════════════════════════════════════════════════════════════════════════
   §opsDeploy (2026-10-05) · Boat Operation ⇄ /operations/deployments
   ──────────────────────────────────────────────────────────────────────────
   A deployment = one boat on one route on one date, with that day's seats.
   Client side that is TRIPS[date][boatId].route + boatCapFor(boatId, date).

   GET    /operations/deployments?from=&to=        → TRIPS + BOAT_CAP_OVR
   POST   /operations/deployments                  ← assign / move / change cap
   DELETE /operations/deployments/{date}/{boatId}  ← unassign

   Twelve functions write TRIPS (assign, unassign, copy week, templates,
   swaps, ranges…) and they all end in save('operations'); per-day seat
   changes end in boatCapPersist(). Both are wrapped: after they run, the
   new TRIPS is diffed against what the server last confirmed, and only the
   difference is sent. If the server refuses, the calls already made are
   undone and TRIPS / BOAT_CAP_OVR go back to the last confirmed state.

   Charter cells (type charter + charterBookingId) come with the read since
   parity R2 (2026-11-26): the server names the charter booking that takes
   the boat (charter_booking_id, charter_agent) and keeps the Boat Operation
   "Charter" pick (charter, sent only when it changes). boatLockId cells are
   still rebuilt from the locks after load; markCharters still runs after
   bookings load. The deployment itself (boat on route) is still sent for
   them, since a charter needs its boat deployed.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var BACK = 30, AHEAD = 180;
  var ready = false;              // never diff against a TRIPS the server didn't fill · seeds would be pushed as real
  var synced = {};                // 'date::boat' → {route, capacity}
  var snapTrips = null, snapCap = null;

  function key(d, b){ return d + '::' + b; }
  /* §opsSwap (sync 11-10, lk-inbox §bopSwap) · a mid-trip boat swap rides on two deployment rows: mid_trip_swap on the
     boat that broke (legacy TRIPS[d][boat].swap) and rescue_for / rescue_prev on the boat sent for the guests (legacy
     {type:'rescue', rescueFor, prev}). The server owns them: PUT / DELETE /operations/deployments/{d}/{boat}/mid-trip-swap. */
  function cellOf(r){
    var c = { route: r.route_id, type: (r.trip_type === 'early' || r.trip_type === 'normal') ? r.trip_type : 'normal', booked: 0 };
    /* parity R2 (2026-11-26) · legacy's charter cell (type 'charter' + charterBookingId) comes from the server: the booking that takes
       the boat that day (charter_booking_id, worked out from every booking, not only the ones this browser loaded), or the
       Charter pick on Boat Operation (charter, stored). charter_agent is what the fleet calendar prints after "⚓ Charter ·". */
    if(r.charter_booking_id){ c.type = 'charter'; c.charterBookingId = r.charter_booking_id; }
    else if(r.charter) c.type = 'charter';
    if(r.charter_agent) c.charterAgent = r.charter_agent;
    /* parity P1 (2026-11-27) · the charter booking that takes the boat that day however it takes it (charter_taken_by, legacy
       baCharterBoatMap: a split or dispatch boat too), which the fleet calendar's fcCell marks ⚓ on top of the cell (ops/80) */
    if(r.charter_taken_by) c.charterTakenBy = r.charter_taken_by;
    if(r.rescue_for){
      c.type = 'rescue'; c.rescueFor = r.rescue_for;
      c.prev = r.rescue_prev ? { route: r.rescue_prev.route_id, type: r.rescue_prev.trip_type, booked: 0 } : null;
    }
    if(r.mid_trip_swap) c.swap = O.clone(r.mid_trip_swap);
    return c;
  }
  var swapBusy = {};              // 'date::boat' → true while a swap write is out: the diff leaves those cells to it
  /* the deployment's NORMAL seats, never the day override (js/ops/49 owns that on the server):
     what the server holds if known, else the boat's own cap */
  function capFor(boatId, date){
    var had = synced[key(date, boatId)];
    if(had && had.capacity > 0) return Math.round(had.capacity);
    /* §capRange (2026-11-29) · a new row copies the seat range that covers the day (boats[].capHist, js/ops/23), not the boat's
       own cap: Aluminous2 moved onto another route on 2026-12-06 was created at its normal 44 while its range said 50 */
    try{ if(typeof boatCapBase === 'function'){ var base = Math.round(+boatCapBase(boatId, date) || 0); if(base > 0) return base; } }catch(_){}
    var b = (typeof getBoat === 'function') ? getBoat(boatId) : null;
    return b ? Math.round(+b.cap || 0) : 0;
  }
  function trips(){ return (typeof TRIPS !== 'undefined') ? TRIPS : null; }
  function capOvr(){ return (typeof BOAT_CAP_OVR !== 'undefined') ? BOAT_CAP_OVR : null; }

  function desired(){
    var out = {}, T = trips(); if(!T) return out;
    Object.keys(T).forEach(function(d){
      if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return;
      Object.keys(T[d] || {}).forEach(function(b){
        var cell = T[d][b]; if(!cell || !cell.route) return;
        var cap = capFor(b, d); if(!(cap > 0)) return;           // server wants a positive capacity
        out[key(d, b)] = { route: cell.route, capacity: cap, date: d, boat: b,
          type: (cell.type === 'early' || cell.type === 'normal') ? cell.type : null,     // the Early / Normal pick (a client fact); a charter cell is not one
          /* the Charter pick (a client fact). A charter booking's or a hold's cell is type 'charter' because of the booking, so it says
             nothing about the pick: keep the server's mark (§qsKeepCharter, scenario check 4, 2026-11-27: every sync after a booking
             Confirm posted charter:false for such cells and wiped 9 Charter picks; legacy's commit touches no boat cell of a seat booking) */
          charter: (cell.charterBookingId || cell.boatLockId) ? !!(synced[key(d, b)] && synced[key(d, b)].charter) : cell.type === 'charter' };
      });
    });
    return out;
  }

  function snapshot(){ snapTrips = O.clone(trips() || {}); snapCap = O.clone(capOvr() || {}); }
  function rollback(){
    if(trips() && snapTrips) O.restoreInPlace(trips(), snapTrips);
    if(capOvr() && snapCap) O.restoreInPlace(capOvr(), snapCap);
    rerender();
  }
  function rerender(){
    if(O.busy()) return;
    var v = O.activeView();
    try{
      if(v === 'operation' && typeof renderOp === 'function') renderOp();
      else if(v === 'booking' && typeof bookingV2Render === 'function') bookingV2Render();
      else if(v === 'boatassign' && typeof renderBoatAssign === 'function') renderBoatAssign();
    }catch(_){}
  }

  /* §opsAnyway · the server refuses 409 and the person decides: a boat with bookings on it is pulled,
     moved or shrunk (legacy's confirm in boatSetRoute / boatRemove), or a boat that is not ready that day
     is deployed. OK resends with the flag; Cancel ends the sync and the screen rolls back. */
  function pulled(e){ return e.message.replace(/\. Send remove_anyway.*$/, '') + '\n\nเปลี่ยน/ถอดเรือลำนี้? — booking เหล่านั้นจะถูกติดธง ⚠ ให้จัดเรือใหม่ (หน้าจัดเรือ + Daily Fleet Log)'; }
  var DEP_RULES = {
    seats_sold: { flag: 'remove_anyway', ask: pulled },
    boat_not_ready: { flag: 'deploy_anyway', ask: function(e){ return e.message.replace(/\. Send deploy_anyway.*$/, '') + '\n\nใส่เรือลำนี้ลงเส้นทางต่อไหม?'; } }
  };
  function postDep(x){
    var b = (typeof getBoat === 'function') ? getBoat(x.boat) : null;
    var body = { boat_id: x.boat, route_id: x.route, service_date: x.date, capacity: x.capacity };
    if(x.sendType) body.trip_type = x.sendType;      // only when the person picked it: otherwise the server keeps the stored type or takes the route name's default
    if(x.sendCharter === true || x.sendCharter === false) body.charter = x.sendCharter;   // only when it changed: otherwise the server keeps its mark
    if(b && +b.totalcap > 0) body.registered_persons = +b.totalcap;
    return O.anyway(function(f){ return O.post('/operations/deployments', Object.assign({}, body, f)); }, DEP_RULES);
  }
  function delDep(d, b){
    return O.anyway(function(f){
      return O.del('/operations/deployments/' + encodeURIComponent(d) + '/' + encodeURIComponent(b) + (f.remove_anyway ? '?remove_anyway=true' : ''));
    }, { seats_sold: DEP_RULES.seats_sold });
  }

  /* un-queued · callers already hold the queue */
  /* §opsBoatMove · calls that must run after this sync deploys a boat and before it removes one
     (Boat Operation "replace boat" moves the bookings A → B: B must be deployed first, and A then
     leaves with no bookings on it). Each entry: {ops: [{label, run, undo}], onFail(err)}. */
  var between = [];
  function addBetween(entry){
    if(!ready){ try{ entry.onFail && entry.onFail(new Error('Boat Operation has not loaded from operation-backend')); }catch(_){} return; }
    between.push(entry); schedule();
  }

  /* 409 route_closed (a land route, or a day the programme is closed; no override, as legacy): the server judges each day on its own, so
     in a bulk form (copy week, templates, ranges, swaps) that repeats the write the closed days are left out and the rest goes through,
     as the server's own range form does. The closed cell goes back to what the server holds, and the server's message is shown. */
  function isClosed(e){ return !!(e && e.status === 409 && e.code === 'route_closed'); }
  function leaveCell(k, d, b){
    var T = trips(), had = synced[k];
    if(!T || !T[d]) return;
    if(had && T[d][b]) T[d][b].route = had.route; else delete T[d][b];
  }

  function syncNow(){
    if(!ready || !O.enabled()) return Promise.resolve(false);
    var want = desired(), ops = [], removes = [], skipped = {}, skippedMsg = [];
    var mid = between.splice(0);
    Object.keys(want).forEach(function(k){
      if(swapBusy[k]) return;
      var w = want[k], had = synced[k];
      // trip_type goes when the person changed it from what the server holds (or picked Early for a new deployment)
      w.sendType = w.type && ((had && had.type && had.type !== w.type) || (!had && w.type === 'early')) ? w.type : null;
      // the Charter pick goes when it differs from the server's mark (or is set on a new deployment)
      w.sendCharter = (had ? !!had.charter !== w.charter : w.charter) ? w.charter : null;
      if(had && had.route === w.route && had.capacity === w.capacity && !w.sendType && w.sendCharter === null) return;
      ops.push({ label: 'deploy ' + w.boat + ' → ' + w.route + ' on ' + w.date,
        run: function(){
          return postDep(w).catch(function(e){
            if(!isClosed(e)) throw e;
            skipped[k] = true; skippedMsg.push(e.message); leaveCell(k, w.date, w.boat);
            return null;
          });
        },
        undo: function(){ if(skipped[k]) return null; return had ? postDep({ boat: w.boat, date: w.date, route: had.route, capacity: had.capacity, sendType: w.sendType ? had.type : null, sendCharter: w.sendCharter === null ? null : !!had.charter }) : delDep(w.date, w.boat); } });
    });
    Object.keys(synced).forEach(function(k){
      if(want[k] || swapBusy[k]) return;
      var had = synced[k], p = k.split('::');
      removes.push({ label: 'remove ' + p[1] + ' on ' + p[0],
        run: function(){ return delDep(p[0], p[1]).catch(function(e){ if(e.status === 404) return null; throw e; }); },
        undo: function(){ return postDep({ boat: p[1], date: p[0], route: had.route, capacity: had.capacity }); } });
    });
    mid.forEach(function(m){ ops = ops.concat(m.ops || []); });
    var deployN = ops.length;
    ops = ops.concat(removes);
    if(!ops.length) return Promise.resolve(false);
    return O.runBatch(ops).then(function(){
      var before = synced;
      synced = {}; Object.keys(before).forEach(function(k){ if(swapBusy[k]) synced[k] = before[k]; });
      Object.keys(want).forEach(function(k){
        if(swapBusy[k]) return;
        if(skipped[k]){ if(before[k]) synced[k] = before[k]; return; }
        synced[k] = { route: want[k].route, capacity: want[k].capacity, type: want[k].type || (before[k] && before[k].type) || null,
          charter: want[k].sendCharter !== null && want[k].sendCharter !== undefined ? want[k].sendCharter : !!(before[k] && before[k].charter) };
      });
      snapshot();
      O.wrote('deployments');
      lastResult = { deployed: deployN - Object.keys(skipped).length, skipped: Object.keys(skipped).length };   // §copyWeekCount
      if(skippedMsg.length){
        O.toast({ kind: 'error', title: 'Boat Operation: ' + skippedMsg.length + ' day' + (skippedMsg.length === 1 ? '' : 's') + ' not saved', status: 'HTTP 409', sub: skippedMsg.join(' · '), dur: 12000 });
        rerender();
      }
      return true;
    }, function(err){
      mid.forEach(function(m){ try{ m.onFail && m.onFail(err); }catch(_){} });   // bookings back first, so rollback's redraw shows them
      rollback();
      throw err;
    });
  }
  var lastResult = null;   // §copyWeekCount · what the last sync that wrote anything did: {deployed (saved on the server), skipped (days the server left out)}
  function sync(){ return O.queue(syncNow).catch(function(e){ O.fail('Boat Operation not saved', e); return false; }); }

  var timer = null;
  function schedule(){ if(!ready) return; clearTimeout(timer); timer = setTimeout(sync, 250); }

  function canEdit(){ return typeof window.laCanEditArea !== 'function' || window.laCanEditArea('operations'); }
  function wrap(name, when){
    var orig = window[name];
    if(typeof orig !== 'function' || orig.__ops) return;
    var w = function(){
      var ret = orig.apply(this, arguments);
      try{ if(O.enabled() && canEdit() && when(arguments)) schedule(); }catch(_){}
      return ret;
    };
    w.__ops = true; window[name] = w;
  }
  wrap('save', function(a){ return a[0] === 'operations'; });          // save() bare = seed/migration/load · not a user change
  wrap('boatCapPersist', function(){ return true; });
  /* legacy getCellType: a cell is charter, early or normal. Here the Early / Normal answer is the deployment's
     stored trip_type (GET /operations/deployments, set with POST /operations/deployments {trip_type}); the server
     takes the route name's "Early" as the default for a new deployment. Charter still comes from the booking. */
  (function(){
    var orig = window.getCellType;
    if(typeof orig !== 'function' || orig.__ops) return;
    var w = function(op, route){
      if(O.enabled() && op && !op.charterBookingId && (op.type === 'early' || op.type === 'normal')) return op.type;
      return orig.apply(this, arguments);
    };
    w.__ops = true; window.getCellType = w;
  })();

  /* §opsPastDay · Q49 (decided) · server rule (POST/DELETE /operations/deployments): a date before today (Asia/Bangkok)
     is 409 past_date for everyone except an admin correcting history. So in ops mode an admin passes the legacy
     past-day guard (the screen is editable, the server still judges); everyone else stays blocked, with the server's text. */
  (function(){
    var isPast = window.bop2IsPast, guard = window.bop2GuardPast;
    if(typeof isPast !== 'function' || isPast.__ops) return;
    function admin(){ return O.enabled() && typeof window.laIsAdmin === 'function' && window.laIsAdmin(); }
    var wi = function(ds){ return admin() ? false : isPast.apply(this, arguments); };
    wi.__ops = true; window.bop2IsPast = wi;
    if(typeof guard === 'function'){
      var wg = function(ds, silent){
        if(O.enabled() && !admin() && isPast.call(this, ds)){
          if(!silent) alert(ds + ' is in the past: a deployment can\'t change. Past days are closed and reported; ask an admin to correct it');
          return true;
        }
        return guard.apply(this, arguments);
      };
      wg.__ops = true; window.bop2GuardPast = wg;
    }
    /* §opsPastOvf (2026-11-26, parity G3) · the admin pass above is for editing only. Legacy's "ที่นั่งไม่พอ" and
       "ยังไม่มีเรือ" lists (bop2OvfSkip, used by bop2Overflow and bop2NbPax) never count a past day, admin or not:
       with the pass, an admin saw every oversold past day flagged (`ที่นั่งไม่พอ · ดูเฉพาะ 12`). */
    var skip = window.bop2OvfSkip;
    if(typeof skip === 'function' && !skip.__ops){
      var ws = function(r, d){ return (r && isPast.call(this, d)) ? true : skip.apply(this, arguments); };
      ws.__ops = true; window.bop2OvfSkip = ws;
    }
    /* §opsNoBoatPax (2026-11-26, parity G3) · legacy getAllotment answers seatsConsumed 0 on a day with no boat, so a
       boatless day enters "ยังไม่มีเรือ" only through bop2NbPax, which skips Ranong (its trips are sold Open and boats
       are placed close to the day) and past / closed / weather days. Here getAllotment keeps the server's sold count on
       such a day (ops/50 noLimit), which put Ranong's boatless days in the list. Same rule as legacy: a no-boat entry
       stays only while bop2NbPax counts heads, and shows that count. */
    var needs = window.bop2RouteDaysNeedingBoats;
    if(typeof needs === 'function' && !needs.__ops){
      var wn = function(routes){
        var out = needs.apply(this, arguments);
        if(!O.enabled() || typeof window.bop2NbPax !== 'function') return out;
        var byId = {}; (routes || []).forEach(function(r){ if(r) byId[r.id] = r; });
        return out.filter(function(x){
          if(x.reason !== 'no_boat') return true;
          var n = +window.bop2NbPax(byId[x.routeId], x.dateStr) || 0;
          if(n > 0) x.paxCount = n;
          return n > 0;
        });
      };
      wn.__ops = true; window.bop2RouteDaysNeedingBoats = wn;
    }
  })();

  function load(){
    var from = O.shift(O.today(), -BACK), to = O.shift(O.today(), AHEAD);
    return O.get('/operations/deployments', { from: from, to: to }).then(function(j){
      var rows = (j && j.deployments) || [];
      var T = trips(), C = capOvr();
      if(T) Object.keys(T).forEach(function(k){ delete T[k]; });       // seeds / demo cells are not deployments
      if(C) Object.keys(C).forEach(function(k){ delete C[k]; });
      synced = {};
      rows.forEach(function(r){
        if(!T) return;
        (T[r.service_date] = T[r.service_date] || {})[r.boat_id] = cellOf(r);
        var b = (typeof getBoat === 'function') ? getBoat(r.boat_id) : null;
        if(C && b && +b.cap !== +r.capacity) C[r.service_date + '::' + r.boat_id] = { cap: r.capacity, reason: 'operation-backend', by: '', at: '' };
        synced[key(r.service_date, r.boat_id)] = { route: r.route_id, capacity: +r.capacity, type: r.trip_type || null, charter: !!r.charter };
      });
      ready = true;
      snapshot();
      try{ console.log('[ops] deployments · ' + rows.length + ' for ' + from + ' → ' + to); }catch(_){}
    });
  }

  /* after bookings load · charter cells point at their booking again (the server's deployment
     has no notion of "chartered"; it derives it from the charter booking, so does this) */
  function markCharters(bookings){
    var T = trips(); if(!T) return;
    (bookings || []).forEach(function(bk){
      if(!bk || ['cancelled', 'cancelled_weather', 'rejected'].indexOf(bk.status) >= 0) return;
      (bk.trips || []).forEach(function(t){
        if(t.bookingMode !== 'charter' || !t.charterBoatId) return;
        var days = [t.date];
        try{ if(typeof bkOvnSpanDates === 'function') days = bkOvnSpanDates(t); }catch(_){}
        days.forEach(function(d){
          var cell = T[d] && T[d][t.charterBoatId]; if(!cell) return;
          cell.type = 'charter'; cell.charterBookingId = bk.id;
        });
      });
    });
    snapshot();
  }

  /* §copyWeekCount (Q27, 2026-10-17) · Boat Operation "Copy view -> next week/month" told the person "Copied N assignments" with the
     browser's own count, before anything was sent. A closed day is refused by the server and left out (isClosed), so N could be too high.
     In ops mode the alert now waits for the sync and reports the server-saved count: N less the days the server left out. If the sync
     failed, the red toast already says so and the success alert is not shown. Legacy mode: untouched. */
  (function(){
    var orig = window.bop2CopyWeekToNext;
    if(typeof orig !== 'function' || orig.__opsCopy) return;
    var w = function(){
      if(!O.enabled() || !ready) return orig.apply(this, arguments);
      var realAlert = window.alert, msg = null;
      window.alert = function(m){ msg = String(m); };
      var ret;
      try{ ret = orig.apply(this, arguments); } finally { window.alert = realAlert; }
      if(msg === null) return ret;                       // cancelled at the confirm
      var m = /^Copied (d+) assignments/.exec(msg), copied = m ? +m[1] : 0;
      clearTimeout(timer); lastResult = null;
      sync().then(function(){
        var r = lastResult;
        if(!r){ if(copied === 0) realAlert.call(window, msg); return; }   // nothing sent: a failed sync already toasted
        var saved = Math.max(0, copied - r.skipped);
        realAlert.call(window, r.skipped
          ? msg.replace(/^Copied d+ assignments/, 'Copied ' + saved + ' assignments') + ' Not saved ' + r.skipped + ' (closed day).'
          : msg);
      });
      return ret;
    };
    w.__opsCopy = true; window.bop2CopyWeekToNext = w;
  })();

  /* §opsAdopt (w5-a) · the server wrote these deployments itself (POST /operations/deployments/swap, POST /operations/boat-replacements):
     take its answer into TRIPS and into what is "confirmed", so the next sync diffs against it and sends nothing for them.
     changes: [{date, boat, remove: true} | {date, boat, route, capacity, type}] */
  function adopt(changes){
    var T = trips(); if(!T) return;
    (changes || []).forEach(function(c){
      var k = key(c.date, c.boat);
      if(c.remove){
        if(T[c.date]){ delete T[c.date][c.boat]; if(!Object.keys(T[c.date]).length) delete T[c.date]; }
        delete synced[k];
      } else {
        (T[c.date] = T[c.date] || {})[c.boat] = { route: c.route, type: (c.type === 'early' || c.type === 'normal') ? c.type : 'normal', booked: 0 };
        synced[k] = { route: c.route, capacity: +c.capacity || capFor(c.boat, c.date), type: c.type || null };
      }
    });
    snapshot();
  }

  /* ── days outside the loaded window (-30/+180): read when a screen shows them, added to TRIPS beside what is there ──
     Boat Operation, job sheets and park tickets looked empty past the window. One read per month asked for, never twice;
     the screen is drawn again when it lands. A cell already in TRIPS (a local edit not yet sent) is kept. */
  var farDone = {}, farBusy = {};
  function monthOf(d){ return String(d || '').slice(0, 7); }
  function inWindow(d){ return d >= O.shift(O.today(), -BACK) && d <= O.shift(O.today(), AHEAD); }
  function ensureDays(dates){
    if(!ready || !O.enabled()) return null;
    var months = {};
    (dates || []).forEach(function(d){ if(/^\d{4}-\d{2}-\d{2}$/.test(d || '') && !inWindow(d) && !farDone[monthOf(d)] && !farBusy[monthOf(d)]) months[monthOf(d)] = 1; });
    var list = Object.keys(months);
    if(!list.length) return null;
    return Promise.all(list.map(function(m){
      farBusy[m] = 1;
      var from = m + '-01', to = m + '-' + String(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate()).padStart(2, '0');
      return O.get('/operations/deployments', { from: from, to: to }).then(function(j){
        var T = trips();
        ((j && j.deployments) || []).forEach(function(r){
          if(!T) return;
          if(T[r.service_date] && T[r.service_date][r.boat_id]) return;
          (T[r.service_date] = T[r.service_date] || {})[r.boat_id] = cellOf(r);
          synced[key(r.service_date, r.boat_id)] = { route: r.route_id, capacity: +r.capacity, type: r.trip_type || null, charter: !!r.charter };
        });
        farDone[m] = 1;
      }).catch(function(e){ try{ console.warn('[ops] deployments ' + m + ' · ' + (e && e.message)); }catch(_){} })
        .then(function(){ delete farBusy[m]; });
    })).then(function(){ snapshot(); rerender(); });
  }
  // Boat Operation shows a week or a month and a selected day: ask for those; the other screens call laOps.deployments.ensureDays(...)
  [['bop2GetDates', function(out){ return out; }]].forEach(function(p){
    var orig = window[p[0]]; if(typeof orig !== 'function' || orig.__opsFar) return;
    var w = function(){ var out = orig.apply(this, arguments); try{ if(Array.isArray(out) && out.length) ensureDays([out[0], out[out.length - 1]]); }catch(_){} return out; };
    w.__opsFar = true; window[p[0]] = w;
  });
  ['bop2SelectCell', 'bop2SelectDate'].forEach(function(n){
    var orig = window[n]; if(typeof orig !== 'function' || orig.__opsFar) return;
    var w = function(a, b){ try{ ensureDays([n === 'bop2SelectCell' ? b : a]); }catch(_){} return orig.apply(this, arguments); };
    w.__opsFar = true; window[n] = w;
  });

  // the pier screens that show one day (park tickets, job cards, check-in) keep it in _poDate
  ['renderPierPark', 'renderPierJob', 'renderPierCheckin'].forEach(function(n){
    var orig = window[n]; if(typeof orig !== 'function' || orig.__opsFar) return;
    var w = function(){ try{ if(typeof _poDate === 'string') ensureDays([_poDate]); }catch(_){} return orig.apply(this, arguments); };
    w.__opsFar = true; window[n] = w;
  });

  /* ── §opsSwap · record / undo a mid-trip swap on the server ──────────────────────────────────────────────────────
     Legacy's form runs as it is (it validates, builds the record, writes the two cells, renders). Then the two cells go
     to the server in one call, never through the diff (which would post the rescue boat as a plain deployment that sells
     its seats). The server answers both rows and they become what is confirmed. If it refuses, the two cells go back to
     what the server holds and the server's text is shown. The broken boat's "fixing from tomorrow" status line (the form's
     checkbox bop2sw-st) is the server's write too (sync 11-12: legacy's save('config') reached no server, and the status-log
     API can't take an open-ended row with no place): the checkbox goes as fixing_from_next_day, the server answers the row
     and names it on the record (logId), and the boat is read again so its log is the server's. The undo removes the row on
     the server the same way. */
  function swapPath(d, b){ return '/operations/deployments/' + encodeURIComponent(d) + '/' + encodeURIComponent(b) + '/mid-trip-swap'; }
  function adoptRows(d, rows, removed){
    var T = trips(); if(!T) return;
    (rows || []).forEach(function(r){
      if(!r || !r.boat_id) return;
      (T[r.service_date] = T[r.service_date] || {})[r.boat_id] = cellOf(r);
      synced[key(r.service_date, r.boat_id)] = { route: r.route_id, capacity: +r.capacity || capFor(r.boat_id, r.service_date), type: r.trip_type || null, charter: !!r.charter };
    });
    (removed || []).forEach(function(b){
      if(T[d]){ delete T[d][b]; if(!Object.keys(T[d]).length) delete T[d]; }
      delete synced[key(d, b)];
    });
    snapshot();
  }
  function backToServer(d, boats){
    var T = trips(); if(!T || !snapTrips) return;
    boats.forEach(function(b){
      var was = snapTrips[d] && snapTrips[d][b];
      if(was) (T[d] = T[d] || {})[b] = O.clone(was); else if(T[d]) delete T[d][b];
    });
  }
  /* the broken boat's log as the server holds it (its "fixing from tomorrow" row is the server's; legacy's local copy goes) */
  function boatAgain(boatId){
    try{ if(O.fleetBoats && typeof O.fleetBoats.refetchBoat === 'function') return O.fleetBoats.refetchBoat(boatId).catch(function(){ return null; }); }catch(_){}
    return null;
  }
  function swapWrite(d, boats, send, done, after){
    boats.forEach(function(b){ swapBusy[key(d, b)] = true; });
    function free(){ boats.forEach(function(b){ delete swapBusy[key(d, b)]; }); }
    return O.queue(send).then(function(j){
      free(); done(j); O.wrote('deployments'); rerender();
      if(after) after();
    }, function(e){
      free(); backToServer(d, boats); rerender();
      try{ if(typeof bop2SwClose === 'function') bop2SwClose(); }catch(_){}
      if(after) after();
      O.fail('Mid-trip swap not saved', e);
    });
  }
  (function(){
    var save = window.bop2SwapSave, undo = window.bop2SwapUndo;
    if(typeof save === 'function' && !save.__opsSwap){
      var ws = function(){
        var S = window._bop2Sw;
        if(!O.enabled() || !ready || !S || !S.d || !S.from) return save.apply(this, arguments);
        var d = S.d, from = S.from, T = trips();
        var had = T && T[d] && T[d][from] && T[d][from].swap;
        var stEl = document.getElementById('bop2sw-st'), fix = !!(stEl && stEl.checked);   // read before legacy's form closes
        var ret = save.apply(this, arguments);
        var cell = T && T[d] && T[d][from], ev = cell && cell.swap;
        if(!ev || !ev.to || ev === had) return ret;                              // legacy refused it (alert): nothing written
        swapWrite(d, [from, ev.to], function(){ return O.call('PUT', swapPath(d, from), { to_boat_id: ev.to, record: O.clone(ev), fixing_from_next_day: fix }); },
          function(j){ adoptRows(d, j && j.deployments, []); }, function(){ boatAgain(from); });
        return ret;
      };
      ws.__opsSwap = true; window.bop2SwapSave = ws;
    }
    if(typeof undo === 'function' && !undo.__opsSwap){
      var wu = function(d, fromId){
        var T = trips(), cell = T && T[d] && T[d][fromId], ev = cell && cell.swap;
        if(!O.enabled() || !ready || !ev) return undo.apply(this, arguments);
        var to = ev.to;
        var ret = undo.apply(this, arguments);
        if(T[d] && T[d][fromId] && T[d][fromId].swap) return ret;                // cancelled at the confirm
        swapWrite(d, [fromId, to], function(){
          return O.del(swapPath(d, fromId)).catch(function(e){
            if(e && e.status === 404) return { notOnServer: true };              // a record the server never had: the two cells go as plain ones
            throw e;
          });
        }, function(j){
          if(j && j.notOnServer){ schedule(); return; }
          adoptRows(d, j && j.deployments, j && j.removed);
        }, function(){ boatAgain(fromId); });
        return ret;
      };
      wu.__opsSwap = true; window.bop2SwapUndo = wu;
    }
  })();

  O.deployments = { adopt: adopt, load: load, sync: sync, syncNow: syncNow, markCharters: markCharters, addBetween: addBetween, ensureDays: ensureDays, isReady: function(){ return ready; } };
  /* §opsBopDnd (2026-11-24) · Boat Operation's drag board (lk-inbox §bopDnd) ⇄ POST /operations/deployments/plan
     Legacy keeps the drops as a draft and on "บันทึก" writes TRIPS and moves the bookings in the browser (bop2RpMoveBookings),
     which reached no server here: the bookings never moved. Now each drop legacy accepted is recorded as a move, and Save
     sends them all with the board the server last confirmed (synced). The server replays them with legacy's rules, writes
     all or nothing, and moves the bookings; this then takes the server's deployments and re-reads those days' bookings.
     Legacy's dialogs and messages stay: its confirm before saving, its over-seat confirm (409 over_capacity → capacity_anyway),
     its "someone changed it meanwhile" alert (409 plan_stale), its toast and its list of guaranteed bookings left in place. */
  var dndMoves = [];
  function dndTarget(t){ return t.kind === 'chip' ? { boat_id: t.bid } : t.kind === 'route' ? { route_id: t.route } : { free: true }; }
  function dndSeen(days){
    var out = {};
    days.forEach(function(d){
      out[d] = Object.keys(synced).filter(function(k){ return k.slice(0, 10) === d; })
        .map(function(k){ return { boat_id: k.slice(12), route_id: synced[k].route }; });
    });
    return out;
  }
  var PLAN_RULES = {
    over_capacity: { flag: 'capacity_anyway', ask: function(e){ return e.message.replace(/ · send capacity_anyway.*$/, '') + '\n\nยังจะจัดแบบนี้ไหม?'; } },
    boat_not_ready: DEP_RULES.boat_not_ready
  };
  (function(){
    var drop = window.bopDDrop, reset = window.bopDReset, saveD = window.bopDSave;
    if(typeof saveD !== 'function' || saveD.__ops) return;
    if(typeof drop === 'function'){
      var wd = function(ev){
        var g = window._bopDDrag, src = g ? { d: g.d, bid: g.bid } : null;
        var t = (src && typeof window.bopDTgt === 'function') ? window.bopDTgt(ev && ev.target) : null;
        var D = window._bopD, n = D && D.log ? D.log.length : 0;
        var ret = drop.apply(this, arguments);
        try{ if(src && t && D && D.log && D.log.length > n) dndMoves.push({ service_date: src.d, boat_id: src.bid, to: dndTarget(t) }); }catch(_){}
        return ret;
      };
      wd.__ops = true; window.bopDDrop = wd;
    }
    if(typeof reset === 'function'){
      var wr = function(){ dndMoves = []; return reset.apply(this, arguments); };
      wr.__ops = true; window.bopDReset = wr;
    }
    var ws = function(){
      if(!O.enabled() || !ready) return saveD.apply(this, arguments);
      if(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('operations')) return;
      var D = window._bopD || { log: [] };
      if(!dndMoves.length){ window.bopDReset(); return; }
      var days = dndMoves.map(function(m){ return m.service_date; }).filter(function(d, i, a){ return a.indexOf(d) === i; }).sort();
      var past = days.filter(function(d){ return typeof window.bop2IsPast === 'function' && window.bop2IsPast(d); });
      if(past.length){ alert('วันที่ผ่านมาแล้วแก้ไม่ได้: ' + past.join(', ')); return; }
      if(!window.__bopDSaveOk && !confirm('บันทึกการจัดเรือ ' + D.log.length + ' รายการ?\n\n' + D.log.join('\n'))) return;   /* §bopDeck17 · asked on the in-app sheet (bopDSaveAsk, 04-data-core.js) */
      var body = { moves: dndMoves.slice(), seen: dndSeen(days) }, n = D.log.length;
      return O.queue(function(){
        return O.anyway(function(f){ return O.post('/operations/deployments/plan', Object.assign({}, body, f)); }, PLAN_RULES);
      }).then(function(j){
        return O.get('/operations/deployments', { from: days[0], to: days[days.length - 1] }).then(function(r){
          var rows = (r && r.deployments) || [];
          days.forEach(function(d){
            var mine = rows.filter(function(x){ return x.service_date === d; });
            var gone = Object.keys(synced).filter(function(k){ return k.slice(0, 10) === d; }).map(function(k){ return k.slice(12); })
              .filter(function(b){ return !mine.some(function(x){ return x.boat_id === b; }); });
            adoptRows(d, mine, gone);
          });
          window.bopDReset(true);
          try{ window._bopDPaxMemo = {}; }catch(_){}
          days.forEach(function(d){ try{ if(O.bookings && typeof O.bookings.refreshDay === 'function') O.bookings.refreshDay(d); }catch(_){} });
          O.wrote('deployments'); rerender();
          var nb = ((j && j.days) || []).reduce(function(s, x){ return s + (+x.bookings_moved || 0); }, 0);
          if(typeof flShowToast === 'function') flShowToast('บันทึกการจัดเรือ ' + n + ' รายการ' + (nb ? (' · ย้ายบุคกิ้ง ' + nb + ' ใบ') : ''));
          var kept = ((j && j.kept) || []).map(function(k){ return k.ref + ' ' + k.service_date; });
          if(kept.length) alert('ไม่ได้ย้าย ' + kept.length + ' บุคกิ้งที่สัญญาเรือไว้กับลูกค้า: ' + kept.join(', ') + '\nจัดเรือให้เองทีละใบ แล้วแจ้งลูกค้า');
          return j;
        });
      }, function(e){
        if(e && e.declined) return;
        // legacy's own refusal texts: plan_stale ("มีคนแก้การจัดเรือ…"), past_day, boat_has_passengers, boat_fixed
        if(e && e.status === 409 && e.message){ alert(e.message); return; }
        O.fail('Boat plan not saved', e);
      });
    };
    ws.__ops = true; window.bopDSave = ws;
  })();
  O.dnd = { moves: function(){ return dndMoves.slice(); }, seen: dndSeen, target: dndTarget };

  /* §bopLive (2026-11-29) · owner, on Boat Operation's drag board: "User update เรือใส่ไปแล้ว หน้าของเรายังไม่อัพเดท เราไปอัพเดทเรือ
     กลายเป็นอัพเดทซ้ำ … เราอยากเห็นการอัพเดทเฉยๆ". Nothing read the deployments again when ANOTHER desk placed, moved or removed
     a boat: TRIPS kept the board of the moment the page loaded, until a reload. Now a `deployment` change from someone else reads
     the days it names (its entity_id is `date:boat`) and takes the server's rows for them (adoptRows, as the drag board's own save
     does), then draws Boat Operation / Boat Assign again if one of them is open.
       · a drag-board draft that is not saved yet is never touched: the read waits until it is saved or discarded (the server
         still refuses a stale plan with 409 plan_stale), and a note says someone changed the board
       · a local cell not sent yet (the 250 ms sync) waits too
     The booking screen holds changes for its "โหลดเลย" card (70-ops-changes.js §holdOnBooking), so this runs there on the click. */
  var liveDays = {}, liveT = null, liveNoted = false, liveWait = 0;
  function draftOpen(){ try{ return typeof window.bopDPending === 'function' && window.bopDPending(); }catch(_){ return false; } }
  function unsent(){
    var want = desired(), dirty = false;
    Object.keys(want).forEach(function(k){ var w = want[k], had = synced[k]; if(!had || had.route !== w.route || had.capacity !== w.capacity) dirty = true; });
    Object.keys(synced).forEach(function(k){ if(!want[k]) dirty = true; });
    return dirty;
  }
  function liveDraw(){
    try{ window._bopDPaxMemo = {}; }catch(_){}
    var v = O.activeView();
    if(v === 'operation') O.redrawLater('renderOp', 'operation');
    else if(v === 'boatassign') O.redrawLater('renderBoatAssign', 'boatassign');
  }
  function liveRead(){
    liveT = null;
    if(!ready || !O.enabled()) return null;
    var days = Object.keys(liveDays).sort();
    if(!days.length) return null;
    // a chip is in the air: drawing now would drop it
    try{ if(window._bopDDrag){ liveT = setTimeout(liveRead, 1000); return null; } }catch(_){}
    if(draftOpen()){
      if(!liveNoted){ liveNoted = true; O.toast({ kind: 'neutral', title: 'มีคนแก้การจัดเรือ', status: 'INFO', sub: 'บันทึกหรือยกเลิกการลากที่ค้างไว้ แล้วหน้าจอจะอัปเดตตาม', dur: 8000 }); }
      liveT = setTimeout(liveRead, 3000);
      return null;
    }
    // a local cell on its way to the server: wait for the sync (a few tries; a cell the sync never sends must not block the read for good)
    if(unsent() && liveWait < 5){ liveWait++; liveT = setTimeout(liveRead, 1000); return null; }
    liveDays = {}; liveNoted = false; liveWait = 0;
    return O.get('/operations/deployments', { from: days[0], to: days[days.length - 1] }).then(function(r){
      if(draftOpen()){ days.forEach(function(d){ liveDays[d] = 1; }); if(!liveT) liveT = setTimeout(liveRead, 1500); return; }
      var rows = (r && r.deployments) || [];
      days.forEach(function(d){
        var mine = rows.filter(function(x){ return x.service_date === d; });
        var gone = Object.keys(synced).filter(function(k){ return k.slice(0, 10) === d; }).map(function(k){ return k.slice(12); })
          .filter(function(b){ return !mine.some(function(x){ return x.boat_id === b; }); });
        adoptRows(d, mine, gone);
      });
      try{ markCharters(typeof SB_BOOKINGS !== 'undefined' ? SB_BOOKINGS : []); }catch(_){}
      try{ if(O.locks && typeof O.locks.markHolds === 'function') O.locks.markHolds(); }catch(_){}
      liveDraw();
    }, function(e){ try{ console.warn('[ops] deployments live read · ' + (e && e.message)); }catch(_){} });
  }
  function liveDayOf(change){
    var out = [];
    (Array.isArray(change.route_days) ? change.route_days : []).forEach(function(x){ if(x && /^\d{4}-\d{2}-\d{2}$/.test(x.service_date || '')) out.push(x.service_date); });
    var m = /^(\d{4}-\d{2}-\d{2}):/.exec(String(change.entity_id || ''));
    if(m) out.push(m[1]);
    return out;
  }
  /* §chBoatOff3 (2026-12-18) · owner "ปกติมันต้องอัพเดทไหม ทำไมต้องรีเฟรชใหม่": Tadeo stayed ⚓ on Boat Operation after its charter
     booking's boat was taken off By trip. The cell's charter mark (type 'charter' + charterBookingId) comes from the deployment read,
     and a booking write is no 'deployment' change, so nothing read the day again. A charter booking's change reads its days again. */
  function liveDaysAdd(ds){
    (ds || []).forEach(function(d){ if(/^\d{4}-\d{2}-\d{2}$/.test(d || '')) liveDays[d] = 1; });
    if(Object.keys(liveDays).length && !liveT) liveT = setTimeout(liveRead, 300);
  }
  function charterBooking(opsId){
    var list = (typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS)) ? SB_BOOKINGS : [];
    var b = list.find(function(x){ return x && (x.opsId === opsId || x.id === opsId); });
    return !!(b && (b.trips || []).some(function(t){ return t && t.bookingMode === 'charter'; }));
  }
  if(O.onChange) O.onChange(function(change){
    if(change && change.kind === 'booking' && charterBooking(change.entity_id)){ liveDaysAdd(liveDayOf(change)); return; }
    if(!change || change.kind !== 'deployment') return;
    var me = window.LA_ME && window.LA_ME.username;
    if(me && change.changed_by && String(change.changed_by) === String(me)) return;
    var days = liveDayOf(change);
    if(!days.length) return;
    days.forEach(function(d){ liveDays[d] = 1; });
    if(!liveT) liveT = setTimeout(liveRead, 300);
  });
  O.deployments.live = { read: liveRead, days: liveDaysAdd, pending: function(){ return Object.keys(liveDays); } };

})();
