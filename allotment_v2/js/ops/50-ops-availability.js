/* ══════════════════════════════════════════════════════════════════════════
   §opsAvail (2026-10-05) · seat numbers from the server
   ──────────────────────────────────────────────────────────────────────────
   GET /v1/availability?from=&to=              every route, ≤62 days per call
   GET /operations/allotment?route_id=&service_date=&exclude_booking_id=
                                               one route-day while a booking is
                                               being edited (its own seats don't
                                               count against it)

   getAllotment() is what ~27 screens read (booking form, calendar, By-trip,
   Boat Op, action board). It keeps computing locally; when the server's
   numbers for that route-day are in hand, the seat fields are replaced by
   the server's: booked, locked and available seats. The server sees every
   booking, including other users' and ones outside the loaded window; the
   local count only sees what this browser loaded.

   Missing numbers are fetched in the background and the screen is redrawn
   when they land (not while someone is typing). Every accepted write
   empties the cache, so the next read fetches fresh numbers.

   §opsUnlimited (2026-10-08) · two kinds of day sell with no seat check on
   the server, as legacy's hasAllotment:false does: a land route (City tour
   etc. · unlimited, available_seats null) and a marine day no boat is
   deployed on yet (available_seats 0 · unplaced_pax waits for a boat).
   Neither is ever full. getAllotment.__orig is the local count.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var AV = {};            // 'route|date' → capacity numbers
  var AL = {};            // 'route|date|opsBookingId' → capacity numbers with that booking excluded
  var windows = {};       // window start → 'loading' | time loaded
  var allotBusy = {};
  var SPAN = 62;

  function put(route, date, cap){ if(route && date && cap) AV[route + '|' + date] = { d: cap, at: Date.now() }; }
  function clear(){ AV = {}; AL = {}; windows = {}; pending = {}; }

  var redrawT = null;
  function redraw(){
    clearTimeout(redrawT);
    redrawT = setTimeout(function(){
      if(O.busy()) return;
      var v = O.activeView();
      try{
        if(v === 'booking' && typeof window.bookingV2RedrawForData === 'function') window.bookingV2RedrawForData();   // §btOneDraw: with the day's other answers, once
        else if(v === 'booking' && typeof bookingV2RenderKeep === 'function') bookingV2RenderKeep();
        else if(v === 'calendar' && typeof renderCal === 'function') renderCal();
        else if(v === 'operation' && typeof renderOp === 'function') renderOp();
        else if(v === 'dashboard' && typeof renderDash === 'function') renderDash();
        else if(v === 'actionboard' && typeof abRender === 'function') abRender();
        // Fleet Deployment's 'จองเข้ามาแล้ว N ที่นั่ง' sums getSeatsConsumed over its days: drawn before a window landed it read the
        // few local bookings (15 where legacy has 1,074) and was never drawn again · parity G11
        else if(v === 'fl-deployment' && typeof flRenderDeployment === 'function') flRenderDeployment();
      }catch(_){}
    }, 120);
  }

  function windowStart(date){ return date.slice(0, 8) + '01'; }
  /* Returns null when the window is already loaded, else its in-flight promise (resolves true when
     the numbers landed, false when the request failed) — callers that must wait for the numbers
     (reports) await it; everyone else ignores it and gets the redraw. */
  var pending = {};
  function ensure(date){
    var w = windowStart(date);
    if(windows[w] === 'loading' && pending[w]) return pending[w];
    if(windows[w]) return null;
    windows[w] = 'loading';
    var to = O.shift(w, SPAN - 1);
    var p = pending[w] = O.get('/v1/availability', { from: w, to: to }).then(function(j){
      ((j && j.days) || []).forEach(function(d){ put(d.route_id, d.service_date, d); });
      windows[w] = Date.now();
      redraw();
      return true;
    }).catch(function(e){
      // leave the window un-marked after a short pause, so it is retried · local numbers meanwhile
      setTimeout(function(){ if(windows[w] === 'loading') delete windows[w]; }, 30000);
      try{ console.warn('[ops] availability ' + w + ' · ' + e.message); }catch(_){}
      return false;
    }).then(function(ok){ if(pending[w] === p) delete pending[w]; return ok; });
    return p;
  }
  function cached(route, date){ var s = AV[route + '|' + date]; return s ? s.d : null; }
  function ensureAllot(route, date, opsId){
    var k = route + '|' + date + '|' + opsId;
    if(AL[k] || allotBusy[k]) return;
    allotBusy[k] = 1;
    O.get('/operations/allotment', { route_id: route, service_date: date, exclude_booking_id: opsId }).then(function(j){
      AL[k] = { d: j, at: Date.now() }; redraw();
    }).catch(function(e){ try{ console.warn('[ops] allotment ' + k + ' · ' + e.message); }catch(_){} })
      .then(function(){ allotBusy[k] = 0; });
  }

  function noBoat(s){ return Array.isArray(s.deployments) ? !s.deployments.length : !(+s.deployed_capacity > 0); }
  /* legacy's "no limit" shape · the counts stay, for screens that show them.
     parity F4 (2026-11-26): a marine day with no boat is legacy getAllotment's untouched result (it returns before
     getSeatsConsumed), so its seatsConsumed is 0 there: Boat Operation's week cell and its "pax" total read it, and
     legacy shows "·" for Nyaung Oo Phee 28 Nov (20 B2C seats sold Open, no boat), not "⚠ 20 pax no boat".
     The server's count stays in serverBooked for whoever wants it; a land route (unlimited) keeps its counts. */
  function noLimit(r, s){
    r.hasAllotment = false; r.isFull = false; r.state = 'no-allotment';
    r.totalCapacity = 0; r.availableCapacity = 0; r.seatsAvailable = 0; r.fillPct = 0;
    if(s){
      var boatless = !s.unlimited;
      r.serverBooked = +s.booked_pax || 0;
      r.seatsConsumed = boatless ? 0 : (+s.booked_pax || 0); r.lockedSeats = boatless ? 0 : (+s.locked_pax || 0); r.charterPax = +s.charter_pax || 0;
      r.unplacedPax = +s.unplaced_pax || 0; r.unlimited = !!s.unlimited; r.serverAvailable = s.available_seats; r.fromServer = true;
    }
    return r;
  }
  function apply(r, s){
    if(s.unlimited || noBoat(s)) return noLimit(r, s);
    r.seatsConsumed = +s.booked_pax || 0;
    r.lockedSeats = +s.locked_pax || 0;
    /* §capSrv (2026-12-02) · owner "ทำไมขึ้นไม่ตรง" · Whale Shark Maiton 2 Dec showed "48/55 · ว่าง 6"
       the browser's boat cap (55) was the bar's divisor, the server's free seats came from its deployed capacity (54)
       divisor = the server's own seat pool = available + booked + locked (deployed_capacity also counts chartered
       boats, so it is not the pool) · the bar and "ว่าง" now read the same pool (48/54 · ว่าง 6) */
    if(s.available_seats != null){ var _pool = (+s.available_seats || 0) + r.seatsConsumed + r.lockedSeats; if(_pool > 0) r.availableCapacity = _pool; }
    r.seatsAvailable = Math.max(0, +s.available_seats || 0);
    r.serverAvailable = +s.available_seats || 0;        // can be negative on an oversold day · kept for whoever wants to show it
    r.charterPax = +s.charter_pax || 0;
    // §opsLicFree (2026-10-08) · the registered seats still free · the booking form's over-cap vs over-licence split
    if(s.licensed_free != null) r.licenseAvailable = +s.licensed_free;
    r.fillPct = r.availableCapacity > 0 ? Math.round((r.seatsConsumed + r.lockedSeats) / r.availableCapacity * 100) : 0;
    r.isFull = r.seatsAvailable <= 0;
    if(r.state !== 'all-chartered' && r.hasAllotment) r.state = r.isFull ? 'full' : (r.fillPct >= 80 ? 'tight' : 'open');
    r.fromServer = true;
    return r;
  }

  (function(){
    var orig = window.getAllotment;
    if(typeof orig !== 'function' || orig.__ops) return;
    var w = function(routeId, dateStr, excludeBkId){
      var r = orig.apply(this, arguments);
      try{
        if(!O.enabled() || !O.state.loaded || !r || !routeId || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) return r;
        // a land route has no seat pool on the server · legacy's dailyCap quota no longer limits it
        if(typeof laIsLandRoute === 'function' && laIsLandRoute(routeId)){
          var ls = AV[routeId + '|' + dateStr];
          if(!ls) ensure(dateStr);
          return noLimit(r, ls ? ls.d : null);
        }
        if(excludeBkId){
          var bk = (typeof SB_BOOKINGS !== 'undefined' ? SB_BOOKINGS : []).find(function(b){ return b && b.id === excludeBkId; });
          if(!bk || !bk.opsId) return r;                   // a booking the server never saw · nothing to exclude there
          var a = AL[routeId + '|' + dateStr + '|' + bk.opsId];
          if(!a){ ensureAllot(routeId, dateStr, bk.opsId); return r; }
          return apply(r, a.d);
        }
        var s = AV[routeId + '|' + dateStr];
        if(!s){ ensure(dateStr); return r; }
        return apply(r, s.d);
      }catch(_){ return r; }
    };
    w.__ops = true; w.__orig = orig; window.getAllotment = w;
  })();

  /* ══ §opsCalAvail (2026-10-14) · the Calendar's per-boat rows from the server ════════════
     _calTripsFor(ds, pier) (04-data-core.js) is what the Calendar month grid, its day panel,
     the route matrix and the Dashboard's 7-day table read. It never went through getAllotment:
     it counted seats itself from SB_BOOKINGS (getSeatsConsumed, charter boats from charter
     bookings, bookingV2LockedTotal), and on operation-backend SB_BOOKINGS holds only the date
     ranges another screen loaded. Measured on the 13 Oct snapshot: October showed 7,832 seats
     free where /v1/availability says 4,474; 31% of route-days matched.
     Now, for a route-day the server has answered, the rows are the server's deployments
     (boat, capacity, chartered) and the seats are the server's booked / locked / available,
     spread over the boats in deployment order the way legacy spreads them (non-charter boats
     fill one after another; locks come out of what is left; a chartered boat sells 0).
     Routes the server has not answered yet keep the legacy rows and the window is fetched
     (the calendar redraws when it lands). Land routes (unlimited) keep the legacy rows. */
  function calRowsFor(ds, pier, legacy){
    var byRoute = {}, order = [], out = [], done = {};
    legacy.forEach(function(x){
      var rid = x && x.r && x.r.id; if(!rid) return;
      if(!byRoute[rid]){ byRoute[rid] = []; order.push(rid); }
      byRoute[rid].push(x);
    });
    var missing = false;
    function serverRows(rid, s){
      var r = (typeof getRoute === 'function') ? getRoute(rid) : null;
      if(!r) return [];
      var old = {}; (byRoute[rid] || []).forEach(function(x){ if(x.b) old[x.b.id] = x; });
      var wx = (typeof bookingV2IsWeatherClosed === 'function') && !!bookingV2IsWeatherClosed(rid, ds);
      var deps = Array.isArray(s.deployments) ? s.deployments : [];
      var rows = deps.map(function(d){
        var b = (typeof getBoat === 'function' ? getBoat(d.boat_id) : null) || { id: d.boat_id, name: d.boat_id, cap: +d.capacity || 0 };
        var lx = old[d.boat_id], st = '';
        try{ st = (typeof getCurStatus === 'function') ? ((getCurStatus(b, ds) || {}).s || '') : ''; }catch(_){}
        var down = lx ? !!lx.boatDown : (!!st && st !== 'available');
        return { r: r, b: b, op: lx ? lx.op : { route: rid, type: d.trip_type || 'normal', booked: 0 },
                 free: 0, cap: Math.max(0, Math.round(+d.capacity || 0)), booked: 0, locked: 0, isCharter: !!d.chartered,
                 routeClosed: false, weatherClosed: wx, boatDown: down, boatDownSt: lx ? (lx.boatDownSt || '') : (down ? st : ''),
                 boatName: b.name || b.id, fromServer: true };
      });
      var bk = Math.max(0, +s.booked_pax || 0), lk = Math.max(0, +s.locked_pax || 0), ch = Math.max(0, +s.charter_pax || 0);
      var seat = rows.filter(function(x){ return !x.isCharter; }), chart = rows.filter(function(x){ return x.isCharter; });
      seat.forEach(function(x){ var t = Math.min(x.cap, bk); x.booked = t; bk -= t; x.free = x.cap - t; });
      if(bk > 0 && seat.length) seat[seat.length - 1].booked += bk;           // oversold · the count stays visible
      seat.forEach(function(x){ var t = Math.min(x.free, lk); x.locked = t; x.free -= t; lk -= t; });
      // never show more free seats than the server sells (its own rules may hold some back)
      var over = seat.reduce(function(a, x){ return a + x.free; }, 0) - Math.max(0, +s.available_seats || 0);
      for(var i = seat.length - 1; i >= 0 && over > 0; i--){ var cut = Math.min(seat[i].free, over); seat[i].free -= cut; over -= cut; }
      chart.forEach(function(x, i){ var t = (i === chart.length - 1) ? ch : Math.min(x.cap, ch); x.booked = t; ch -= t; });
      return rows;
    }
    function routeRows(rid){
      if(done[rid]) return [];
      done[rid] = 1;
      var s = cached(rid, ds);
      if(!s){ missing = true; return byRoute[rid] || []; }
      if(s.unlimited) return byRoute[rid] || [];
      if(s.open === false) return [];
      return serverRows(rid, s);
    }
    order.forEach(function(rid){ routeRows(rid).forEach(function(x){ out.push(x); }); });
    // deployments the browser's TRIPS does not hold (outside its window, or placed by someone else)
    (typeof ROUTES !== 'undefined' && Array.isArray(ROUTES) ? ROUTES : []).forEach(function(r){
      if(!r || done[r.id] || (pier && r.pier !== pier)) return;
      var s = cached(r.id, ds);
      if(!s){ missing = true; return; }
      if(s.unlimited || s.open === false || !(s.deployments || []).length) return;
      try{ var ds2 = (typeof getDayStatus === 'function') ? getDayStatus(r, ds) : null; if(ds2 && ds2.type === 'closed') return; }catch(_){}
      routeRows(r.id).forEach(function(x){ out.push(x); });
    });
    if(missing) ensure(ds);
    return out;
  }
  (function(){
    var orig = window._calTripsFor;
    if(typeof orig !== 'function' || orig.__ops) return;
    var w = function(ds, pier){
      var rows = orig.apply(this, arguments);
      try{
        if(!O.enabled() || !O.state.loaded || !/^\d{4}-\d{2}-\d{2}$/.test(ds || '') || !Array.isArray(rows)) return rows;
        return calRowsFor(ds, pier, rows);
      }catch(_){ return rows; }
    };
    w.__ops = true; w.__orig = orig; window._calTripsFor = w;
  })();

  var refreshT = null;
  // A remote change is handled by onChange below (only the windows it touches); only this tab's own write empties the cache.
  /* §saveFreeze (2026-11-28) · owner: "it still jump/freeze when i save". Every save of this tab emptied all seat numbers and
     redrew the whole booking screen 300 ms later, which re-read availability for every day shown, even a save that moves no
     seat: a doc-check tick, a reconfirm, a payment, a pier sheet. Those kinds leave the numbers alone now; any other kind
     (a booking, a lock, a deployment, a route, a capacity change…) empties them as before. A change that does move seats
     also comes back on the change feed (onChange below), which re-reads the days it names. */
  var NO_SEATS = /^(doc-check|booking-reconfirm|penalty-files|trip-checkin|trip-actual|trip-pl|van-arrival|van-bill|invoice|deposit|refund|pfm|pier|park|fleet|costing|agents|sales|market|daily-report|meal-venue|pos-sales|ts-|addon-types)/;
  O.onWrite(function(kind){
    if(typeof kind === 'string' && kind.indexOf('remote:') === 0) return;
    if(NO_SEATS.test(String(kind || ''))) return;
    clear();
    clearTimeout(refreshT);
    refreshT = setTimeout(redraw, 300);       // the redraw asks again for what it shows
  });
  /* other users' writes · the change feed names the route-days a change touched; refetch only the loaded
     windows that hold one of them (no timer: an idle tab asks for nothing), redraw only if a number moved */
  /* §avDays (2026-12-31) · owner: "User แจ้งว่าระบบช้า". Another desk's change re-read the WHOLE 62-day window that holds the
     changed day, every route, in every open window (GET /v1/availability was the server's top path by total time: 52 a minute
     on 31 Dec 08:00, the server's cache emptied by every save). The change feed already names the days (route_days), and the
     server answers any range: ask only from the first to the last day named, inside the window. A change that names no days
     (a route, a boat, config) still asks for the whole window, as before; so does a window with a whole read already waiting.
     §avOvn (2026-12-31) · owner: "ต้องให้เห็นตามความจริงไหม ไม่งั้นจะงง". An overnight charter holds its boat until the day it
     comes back, but the feed names only the day it leaves, so the nights after kept their old numbers. A charter always shows on
     the day it leaves (charter_pax, before or after the change): a booking change on a route-day with a charter, or a charter
     that came or went on any day just read, reads the whole window after all.
     §avDaysTail (2026-12-31) · a part read also covers TAIL more days past the last day named, past the window's end too: a return
     in the next window, and a charter saved with no passengers (charter_pax 0), show true for that week. */
  var TAIL = 7;
  var pendingStarts = {}, changeT = null;      // window start -> true (whole window) | { from, to, keys } (only these days)
  var OVN_KINDS = { booking:1, weather_closure:1 };   // what can add, move or free an overnight charter
  function hasCharter(d){ return !!d && +d.charter_pax > 0; }
  var SEAT_KINDS = { booking:1, seat_lock:1, deployment:1, route:1, weather_closure:1, boat:1, config:1 };
  function refreshWindows(asks){
    Object.keys(asks).forEach(function(w){
      var a = asks[w], end = O.shift(w, SPAN - 1), part = a && a !== true && a.from && a.to;
      O.get('/v1/availability', part ? { from: a.from, to: O.shift(a.to, TAIL) } : { from: w, to: end }).then(function(j){
        var moved = false, charter = false;
        ((j && j.days) || []).forEach(function(d){
          var k = d.route_id + '|' + d.service_date, old = AV[k], was = hasCharter(old && old.d), is = hasCharter(d);
          if(part && ((old && was !== is) || (a.keys[k] && (was || is || !old)))) charter = true;   // §avOvn (a tail day never loaded here is no news)
          if(!old || old.d.available_seats !== d.available_seats || old.d.booked_pax !== d.booked_pax || old.d.locked_pax !== d.locked_pax || old.d.open !== d.open) moved = true;   // §vue1open2: a day opened/closed is a move too
          put(d.route_id, d.service_date, d);
        });
        if(typeof windows[w] === 'number') windows[w] = Date.now();   // not a window this tab's own write emptied meanwhile (or one loading again)
        // §clickRefresh (2026-11-28) · on the booking screen another desk's change waits for the "โหลดเลย" card (30-ops-locks.js);
        // the new seats are cached here and show on that redraw. Other screens redraw as before.
        if(moved && O.activeView() !== 'booking') redraw();
        if(charter && typeof windows[w] === 'number'){ var again = {}; again[w] = true; refreshWindows(again); }   // §avOvn: its other nights
      }).catch(function(){});
    });
  }
  function isDay(x){ return typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x); }
  O.onChange(function(change){
    if(!change || !SEAT_KINDS[change.kind]) return;
    var loaded = Object.keys(windows).filter(function(w){ return typeof windows[w] === 'number'; });
    var days = Array.isArray(change.route_days) && change.route_days.length ? change.route_days : null;
    var named = days && days.every(function(d){ return d && isDay(d.service_date); });   // every day readable, else the whole window
    var hit = false;
    loaded.forEach(function(w){
      var end = O.shift(w, SPAN - 1), from = '', to = '', keys = {};
      if(days){
        days.forEach(function(d){
          var x = d && d.service_date; if(!(x >= w && x <= end)) return;
          if(!from || x < from) from = x; if(!to || x > to) to = x;
          if(OVN_KINDS[change.kind]) keys[d.route_id + '|' + x] = 1;
        });
        if(!from) return;                       // none of its days in this window
      }
      hit = true;
      var cur = pendingStarts[w];
      if(!named || cur === true){ pendingStarts[w] = true; return; }
      if(cur) Object.keys(cur.keys).forEach(function(k){ keys[k] = 1; });
      pendingStarts[w] = { from: cur && cur.from < from ? cur.from : from, to: cur && cur.to > to ? cur.to : to, keys: keys };
    });
    if(!hit) return;
    AL = {};
    // a burst of changes (an import, a bulk lock) asks for each window once, a moment after the last one
    clearTimeout(changeT);
    changeT = setTimeout(function(){ var asks = pendingStarts; pendingStarts = {}; refreshWindows(asks); }, 1500);
  });

  /* §vue1open2 (2026-11-30) · does a route run that day? The server's answer when this browser holds it.
     GET /v1/availability already says `open` for every route-day it returns (operation-backend src/domain/calendar.ts
     routeCalendar.isOpen: override, else the season holding the day, else closed when the route has any open season,
     else open), the same rule as legacy getDayStatus + bookingV2IsRouteOpenOn, but on the server's current calendar,
     so a day another desk opened or closed after this page loaded counts. A day not in hand keeps the browser's
     answer and asks for nothing: ~20 callers run this in loops over many days (next open date, lock rounds,
     calendars), so it must never fetch. */
  (function(){
    var orig = window.bookingV2IsRouteOpenOn;
    if(typeof orig !== 'function' || orig.__ops) return;
    var w = function(routeId, dateStr){
      if(O.enabled && O.enabled()){
        var s = cached(routeId, dateStr);
        if(s && typeof s.open === 'boolean') return s.open;
      }
      return orig.apply(this, arguments);
    };
    w.__ops = true; w.__orig = orig; window.bookingV2IsRouteOpenOn = w;
  })();

  O.availability = { ensure: ensure, get: cached, calRows: calRowsFor, put: put, clear: clear, preload: function(){ var t = O.today(); ensure(t); ensure(O.shift(windowStart(t), SPAN)); } };
})();
