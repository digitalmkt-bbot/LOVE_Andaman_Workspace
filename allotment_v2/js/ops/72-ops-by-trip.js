/* ══════════════════════════════════════════════════════════════════════════
   §opsByTrip (2026-10-18) · By-trip counts ⇄ GET /operations/by-trip?date=[&land=true]   (Q47)
   ──────────────────────────────────────────────────────────────────────────
   bookingV2RenderTab2 (js/booking/bookingV2RenderTab2.js) counted the day's pax, the prep chips
   (languages, veg, vegan, halal, allergy, longtail join / charter) and the "ยังจัดไม่ครบ" Boat and
   Van figures from whatever bookings the browser held. The server counts them now.

   window.laOpsByTripFor(date, land) -> the server's answer for that day and page, or null.
     · a miss asks once; the page is drawn again when the answer arrives (only if it changed)
     · a write (booking, lock, van, boat …) marks the answer stale; the old figures stay on screen
       until the new ones arrive, so the numbers never flicker back to the browser's own count
     · a failed ask is remembered for 15 s and the page keeps legacy's own count meanwhile
   The page reads it in six places (each marked §opsByTrip in bookingV2RenderTab2.js).

   NOT served by the server, so they stay on legacy: the trip-level bundle / longtailManual flags, the
   return-van / re-confirm / mixed-van chips, the boats-running card and the seat figures (allotment).
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var FAIL_MS = 15000;
  var cache = {};                       // 'date|land' -> { ok, at, stale, res, json, busy }
  var onLoad = [];                      // other screens that draw from an answer (the dashboard's Programmes card): fn(date) when a day's figures changed
  window.laOpsByTripOnLoad = function(fn){ if(typeof fn === 'function') onLoad.push(fn); };

  function enabled(){ return !!(O.enabled && O.enabled()); }
  function key(date, land){ return date + '|' + (land ? 'land' : 'marine'); }

  /* §btLoadJump · an answer is drawn through bookingV2RedrawAfterLoad: answers landing together draw once, not while the person
     is scrolling, and the scroll stays where it is (before: bookingV2Render() at once, the table went back to the top) */
  function showing(date){
    if(O.activeView() && O.activeView() !== 'booking') return false;
    var st = window._bkV2;
    if(!st || st.tab !== 'bytrip' || st.newBooking || st.detailId) return false;
    if(typeof window.bookingV2Tab2ActiveDate === 'function' && window.bookingV2Tab2ActiveDate() !== date) return false;
    var a = document.activeElement;
    if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.id !== 'bt-q') return false;     // not under somebody typing
    return true;
  }
  function redraw(date){
    try{
      if(!showing(date)) return;
      if(typeof window.bookingV2RedrawAfterLoad === 'function') window.bookingV2RedrawAfterLoad(function(){ return showing(date); });
      else if(typeof window.bookingV2Render === 'function') window.bookingV2Render();
    }catch(e){ console.warn('[ops] By-trip redraw failed', e); }
  }

  /* §ntFast (2026-12-10) · owner on the NOTICE card: "อันนี้ แอบดีเลย์". A save made while a read was already on its way marked the
     entry stale, then that read's answer (counted before the save) came back and set stale back to false: the card kept the old
     figure until some other save. Track changes during the read on its own day, including both land and marine. */
  var ownSeq = 0;
  /* §lateCalm (2026-12-27) · "asked again at once" counted every desk's save. On a busy day somebody saves every 2-4 s; once the
     server takes that long to answer, every answer is late and every open window asks again without a pause, which keeps the
     server slow. At once is kept for this window's own save (what §ntFast was for). After another desk's save the window waits
     before it asks again: 0.4 s at least (§calmFast, was 3 s), twice the time the last answer took when the server is slow, 30 s at most. */
  function lateWait(took){ return Math.min(30000, Math.max(400, 2 * (took || 0))); }
  window.laOpsLateWait = lateWait;
  function loadLater(date, land, k, took){
    var e = cache[k]; if(!e || e.waiting) return;
    e.waiting = true;
    setTimeout(function(){ var x = cache[k]; if(!x) return; x.waiting = false; if(x.stale && !x.busy) load(date, land, k); }, lateWait(took));
  }
  function load(date, land, k){
    var e = cache[k] = cache[k] || {};
    if(e.busy) return;
    e.busy = true;
    e.invalidated = false;
    var own0 = ownSeq, t0 = Date.now();
    O.get('/operations/by-trip', { date: date, land: land ? 'true' : '' }).then(function(res){
      var json = JSON.stringify(res), changed = !e.ok || e.json !== json, late = e.invalidated;
      /* §boatNow · read before this window's own save: the page already shows the save on top of the answer it holds, so drawing
         this older one would put the figures back for a moment. The held answer stays and the newer one is asked for. */
      if(e.ok && ownSeq !== own0){ e.busy = false; e.stale = true; load(date, land, k); return; }
      cache[k] = { ok: true, at: Date.now(), stale: late, res: res, json: json, busy: false, waiting: e.waiting };
      if(changed){ redraw(date); onLoad.forEach(function(fn){ try{ fn(date); }catch(_){} }); }
      if(late){ if(ownSeq !== own0) load(date, land, k); else loadLater(date, land, k, Date.now() - t0); }   // §lateCalm
    }, function(err){
      var old = cache[k] || {};
      cache[k] = { ok: !!old.res, res: old.res, json: old.json, at: Date.now(), stale: e.invalidated, failedAt: Date.now(), busy: false, waiting: old.waiting };
      try{ console.warn('[ops] By-trip counts: the server did not answer, the page keeps its own count · ' + ((err && err.message) || err)); }catch(_){}
    });
  }

  window.laOpsByTripFor = function(date, land){
    if(!enabled() || !date) return null;
    var k = key(date, land), e = cache[k];
    if(!e || (e.stale && !e.busy && !e.waiting && !(e.failedAt && Date.now() - e.failedAt < FAIL_MS)) || (!e.ok && !e.busy && !(e.failedAt && Date.now() - e.failedAt < FAIL_MS))) load(date, land, k);
    e = cache[k];
    return e && e.ok && e.res ? pierCut(e) : null;
  };

  /* §pierNotice (2026-12-02) · owner "เป็น user ranong … ควรให้เห็นเฉพาะระนอง เช่นตรง Notice"
     The server answers for the whole day, every pier. A login tied to one pier (laMyPier, lim-pier-*) gets a copy cut to its
     own routes: routes / ovn_holds of its pier only, the boat and van warnings and the cancelled-trip line summed from those
     routes. Marked __pier, so the page keeps its own (already pier-filtered) count for the day header, the pending-approval
     tally and the re-confirm chip, which the answer has only for the whole day. Display only: the server still sends it all. */
  function pierCut(e){
    var my = (typeof window.laMyPier === 'function') ? window.laMyPier() : '';
    if(!my || typeof window.laRouteIdOk !== 'function') return e.res;
    if(e.cut && e.cutFor === my + '|' + e.json) return e.cut;
    var out = cutTo(e.res, function(rid){ return window.laRouteIdOk(rid); }, my);
    e.cut = out; e.cutFor = my + '|' + e.json;
    return out;
  }
  function cutTo(src, ok, tag){
    var routes = (src.routes || []).filter(function(r){ return r && ok(r.route_id); });
    var boat = { bookings: 0, pax: 0, by_route: [] }, van = { bookings: 0, pax: 0, by_route: [] };
    var cx = { bookings: 0, pax: 0, pending: 0, by_route: [] };
    routes.forEach(function(r){
      var u = r.unassigned || {}, ub = u.boat || {}, uv = u.van || {}, c = r.cancelled_trip || {};
      if(+ub.bookings){ boat.bookings += +ub.bookings; boat.pax += +ub.pax || 0; boat.by_route.push({ route_id: r.route_id, pax: +ub.pax || 0 }); }
      if(+uv.bookings){ van.bookings += +uv.bookings; van.pax += +uv.pax || 0; van.by_route.push({ route_id: r.route_id, pax: +uv.pax || 0 }); }
      if(+c.bookings){ var cp = (c.pax && +c.pax.total) || 0; cx.bookings += +c.bookings; cx.pax += cp; cx.pending += +c.pending || 0; cx.by_route.push({ route_id: r.route_id, pax: cp }); }
    });
    var w = Object.assign({}, src.warnings || {}, { boat: boat, van: van });
    delete w.reconfirm;   // whole-day only on the server: the page's own pier-filtered count stands
    var out = Object.assign({}, src, { __pier: tag, routes: routes, warnings: w,
      ovn_holds: Array.isArray(src.ovn_holds) ? src.ovn_holds.filter(function(x){ return x && ok(x.route_id); }) : src.ovn_holds });
    if(src.cancelled_trip && typeof src.cancelled_trip === 'object') out.cancelled_trip = cx;
    return out;
  }
  /* §pierNotice2 (2026-12-03) · owner (admin, By trip filtered to Ranong): "เราเป็น admin มันยังขึ้น" · the page's pier filter cuts the
     answer the same way (Notice, Van / Boat / Re-confirm). Remembered per answer and pier, so the page gets the same object back. */
  var cutMemo = { src: null, pier: '', out: null };
  window.laOpsByTripCut = function(srv, pier){
    if(!srv || !pier || pier === 'all' || (srv.__pier && String(srv.__pier).indexOf('pg:') !== 0)) return srv;   /* §lavoyaPage: a page cut (pg:…) can still be cut to a pier */
    if(cutMemo.src === srv && cutMemo.pier === pier) return cutMemo.out;
    var pierOf = function(rid){ var r = (typeof window.getRoute === 'function') ? window.getRoute(rid) : null; return r ? (r.pier || '') : ''; };
    var out = cutTo(srv, pier === 'phuket' ? function(rid){ var pp = pierOf(rid); return !!pp && pp !== 'ranong'; } : function(rid){ return pierOf(rid) === pier; }, pier);   /* §noticePhuket: 'phuket' = every pier but Ranong */
    cutMemo = { src: srv, pier: pier, out: out };
    return out;
  };

  /* §lavoyaPage (2026-12-25) · the server answers marine / land only, so its marine day holds the Lavoya (pier Rawai) routes too.
     The Lavoya page gets the answer cut to the Rawai routes, the Booking page the answer without them: Notice, Van / Boat
     figures and the cancelled-trip line are summed from the routes left, and the day header is the page's own rows (as for a
     pier login, __pier). mode: 'rawai' | 'norawai'. Remembered per answer and mode. */
  var pageMemo = { src: null, mode: '', out: null };
  window.laOpsByTripPage = function(srv, mode){
    if(!srv || !mode) return srv;
    if(pageMemo.src === srv && pageMemo.mode === mode) return pageMemo.out;
    var isRw = function(rid){ var r = (typeof window.getRoute === 'function') ? window.getRoute(rid) : null; return !!(r && r.pier === 'rawai'); };
    var out = cutTo(srv, mode === 'rawai' ? isRw : function(rid){ return !isRw(rid); }, srv.__pier || ('pg:' + mode));
    pageMemo = { src: srv, mode: mode, out: out };
    return out;
  };

  /* any write may move a count · the figures stay until the new ones are in */
  // A day can also show an overnight hold or another line of the same order on a different date.
  function linkedDay(res, days){
    if(!res) return false;
    if((res.ovn_holds || []).some(function(h){ return days.indexOf(h.from) >= 0 || days.indexOf(h.to) >= 0; })) return true;
    return (res.routes || []).some(function(route){
      return (route.rows || []).some(function(row){
        return (row.other_trips || []).some(function(t){ return days.indexOf(t.service_date) >= 0; });
      });
    });
  }
  O.onWrite(function(kind){
    if(/^remote:(invoice|commission_payout|pier_cash|deposit|refund|van_bill)$/.test(kind)) return;
    var own = O.ownWrite(kind), days = O.writeDays(kind);
    if(own) ownSeq++;
    Object.keys(cache).forEach(function(k){
      var e = cache[k];
      var date = k.split('|')[0];
      if(days && days.indexOf(date) < 0){
        if(kind !== 'remote:booking') return;
        var spans = days.some(function(d){ return d < date; }) && days.some(function(d){ return d > date; });
        if(!spans && !linkedDay(e.res, days)) return;
      }
      e.stale = e.invalidated = true;
      if(own) e.waiting = false;
    });
  }, { reconfirm: 1 });   // warnings.reconfirm is one of the counts

  /* §opsCxlTrip (2026-10-29) · a trip closed from the Cancellations tab (lk-inbox §btCxlTrip): the server leaves its bookings out of every
     count above and says so per route (routes[].cancelled, routes[].cancelled_trip) and for the Notice line (cancelled_trip).
     An answer from a server without these fields gives null, so the page keeps legacy's own test (bookingV2IsWeatherClosed). */
  function knowsCxl(srv){ return !!(srv && Array.isArray(srv.routes) && srv.cancelled_trip && typeof srv.cancelled_trip === 'object'); }
  /* null = no answer · false = the trip runs · { reason, note, bookings, pax, bd, pending } = cancelled */
  window.laOpsByTripCxlRoute = function(srv, routeId){
    if(!knowsCxl(srv)) return null;
    var r = srv.routes.filter(function(x){ return x && x.route_id === routeId; })[0];
    if(!r || !r.cancelled) return false;
    var c = r.cancelled_trip || {}, p = c.pax || {};
    return { reason: r.cancelled.reason || 'weather', note: r.cancelled.note || '', bookings: +c.bookings || 0, pending: +c.pending || 0,
             pax: +p.total || 0, bd: { ad: +p.ad || 0, chd: +p.chd || 0, inf: +p.inf || 0, foc: +p.foc || 0 } };
  };
  /* the Notice line: { bookings, pax, pending, by_route[{route_id, pax}] }, or null */
  window.laOpsByTripCxlDay = function(srv){
    if(!knowsCxl(srv)) return null;
    var c = srv.cancelled_trip;
    return { bookings: +c.bookings || 0, pax: +c.pax || 0, pending: +c.pending || 0,
             by_route: (Array.isArray(c.by_route) ? c.by_route : []).map(function(x){ return { route_id: x.route_id, pax: +x.pax || 0 }; }) };
  };

  /* §btLost3 (2026-10-29) · lk-inbox's red "CXL n" on a programme variant: the heads marked No-show / on-site CXL at check-in.
     The server counts it per route (routes[].checkin_lost: each live booking capped at its own pax, pending approval in, cancelled
     bookings and closed trips out). An answer without the field gives null, so the page keeps legacy's ckLostByType count.
     -> null · or { total, booked, bookings, bd:{ad,chd,inf,foc} } (zeros for a route the answer does not list) */
  function knowsLost(srv){ return !!(srv && Array.isArray(srv.routes) && srv.routes.some(function(x){ return x && x.checkin_lost && typeof x.checkin_lost === 'object'; })); }
  window.laOpsByTripLost = function(srv, routeId){
    if(!knowsLost(srv)) return null;
    var r = srv.routes.filter(function(x){ return x && x.route_id === routeId; })[0];
    var c = (r && r.checkin_lost) || {};
    return { total: +c.total || 0, booked: +c.booked || 0, bookings: +c.bookings || 0,
             bd: { ad: +c.ad || 0, chd: +c.chd || 0, inf: +c.inf || 0, foc: +c.foc || 0 } };
  };

  window.laOpsByTrip = { _cache: cache };
})();
