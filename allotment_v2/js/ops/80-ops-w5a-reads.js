/* ══════════════════════════════════════════════════════════════════════════
   §opsW5aReads (w5-a, 2026-10-18) · small legacy rules that the server already decides, read from its answers
   ──────────────────────────────────────────────────────────────────────────
   One wrapper per legacy function (idiom of the other ops files: legacy runs outside ops mode, and until the server's answer
   for that screen has arrived; then the server's answer drives what is drawn). Nothing here sends anything except plain reads.

   _dashBkDay          the day a booking "entered the system" is the BANGKOK day (the server filters the live feed by +07:00
                       day bounds: GET /v1/bookings/recent created_from / created_to), not the browser's local day.
   (getRouteStatusNow  not wrapped: legacy reads the server's seasons only, no override; see below)
   getSeatsConsumed    seats sold on a route-day = GET /v1/availability booked_pax (a no-show keeps its seat: decision Q52);
                       the three direct callers (Dashboard, Boat Operation, booking form) read it.
   getAllotment        the seat POOL, the chartered seats and the sold share (fillPct, state) from the server's deployments
   (after ops/50)      list for the day, so the heat map, the sold-% tiers and "full" follow the server's capacity (licence clamp).
   getBoatShopLocation the place of the boat's started job = GET /v1/boats at_shop.
   fcLoadMap, fcCell   Fleet Calendar: passengers per boat-day = GET /v1/fleet/daily-log pax_booked; the boat's status, pier and
                       charter flag of a day = the Boat Operation scope of ops/71 (GET /v1/fleet/availability, /boat-operation).
   bkPendHoldsSeat     does a booking waiting for approval hold seats = the server's allocated_pax (bk.srvAllocatedPax).
   agentTrend          the Sales Board trend (new / gone / up / down / flat) = the board row's trend.category (GET /v1/sales-board).
   flBoardScan         the job board header counts = GET /v1/fleet/dashboard board (boats down, money tied up, silent, no owner, parked).
   getBookingsForRouteDate  the bookings listed in the "charter this boat" confirm = GET /v1/manifest.
   Classic script · after ops/77-*, before ops/90-ops-boot.js.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  function enabled(){ return !!(O.enabled && O.enabled() && O.state && O.state.loaded); }
  function wrap(name, fn){
    var orig = window[name];
    if(typeof orig !== 'function' || orig.__opsW5a) return;
    var w = function(){
      if(!enabled()) return orig.apply(this, arguments);
      return fn.apply(this, [orig, this].concat([].slice.call(arguments)));
    };
    w.__opsW5a = true; w.__orig = orig; window[name] = w;
  }
  var YMD = /^\d{4}-\d{2}-\d{2}$/;
  function boatOf(id){ return (typeof BOATS !== 'undefined' && Array.isArray(BOATS)) ? (BOATS.find(function(b){ return b && b.id === id; }) || null) : null; }

  /* ── _dashBkDay · the Bangkok day of the entry time ── */
  wrap('_dashBkDay', function(orig, self, bk){
    var t = (typeof window._dashBkTs === 'function') ? window._dashBkTs(bk) : 0;
    if(!t) return orig.call(self, bk);
    return new Date(t + 7 * 3600 * 1000).toISOString().slice(0, 10);
  });

  /* ── getRouteStatusNow · NOT wrapped (parity 2026-11-26, C2) ──
     Legacy's getRouteStatusNow (04-data-core.js:11746) reads the route's SEASONS only: a day override or "outside every
     season" belongs to getDayStatus, not to it. Its callers (Settings "Open today / Closed today", the pickup-setup Time
     Matrix "N of 61 routes", "Hide closed-season") count seasons. r.seasons are the server's seasons (ops/10 replaces the
     local ones with GET /v1/routes), so legacy's own function already gives the server's season answer. The earlier wrapper
     returned the day's override and counted 4 routes closed today that legacy counts open. */

  /* ── getSeatsConsumed · the server's sold seats ── */
  wrap('getSeatsConsumed', function(orig, self, routeId, dateStr, excludeBkId){
    if(excludeBkId || !routeId || !YMD.test(dateStr || '') || !O.availability) return orig.apply(self, [].slice.call(arguments, 2));
    var s = O.availability.get(routeId, dateStr);
    if(s) return Math.max(0, +s.booked_pax || 0);
    O.availability.ensure(dateStr);                                   // the screen redraws when it lands
    return orig.apply(self, [].slice.call(arguments, 2));
  });

  /* ── getAllotment · pool and sold share from the server's deployments (ops/50 has put the seat counts in) ── */
  wrap('getAllotment', function(orig, self, routeId, dateStr, excludeBkId){
    var r = orig.apply(self, [].slice.call(arguments, 2));
    try{
      if(!r || excludeBkId || r.isLand || r.unlimited || !r.fromServer || !O.availability || !YMD.test(dateStr || '')) return r;
      var s = O.availability.get(routeId, dateStr);
      if(!s || s.unlimited || !Array.isArray(s.deployments) || !s.deployments.length) return r;
      var pool = 0, ch = 0;
      s.deployments.forEach(function(d){ var c = Math.max(0, Math.round(+d.capacity || 0)); if(d.chartered) ch += c; else pool += c; });
      /* §capAddUp (2026-12-09) · owner "ดูการนับตัวเลขหน่อย สับสน" · By trip 11 Dec: Surin "57/105 · ว่าง 8", Early Exclusive "46/65 + 🔒17 · ว่าง 3"
         the divisor came from the deployments list (boat caps) while "ว่าง" is the server's available_seats, so booked + locked + free
         did not add up to the divisor (a boat carrying a charter not flagged chartered, a day cap change).
         When the server's free seats are known and not oversold, the pool = booked + locked + free (as ops/50 §capSrv), so every row adds up. */
      var _sa = r.serverAvailable;
      /* §capAddUp2 (2026-12-10) · owner "ยอดที่โชว์ จำนวน เหมือนมันยังขึ้นผิดไหม" · Surin 11 Dec showed "69/105 · เต็ม": the server says
         available -1 (sold one seat over), and an oversold day skipped the rule above, so the divisor went back to the boat list.
         The server's own pool (booked + locked + free, free may be negative) is used on an oversold day too: 69/68 · เต็ม. */
      if(_sa != null && _sa !== '' && isFinite(+_sa)){
        var _p2 = (+r.seatsConsumed || 0) + (+r.lockedSeats || 0) + (+_sa);
        if(_p2 > 0){ if(pool > _p2) ch += pool - _p2; pool = _p2; }
      }
      r.availableCapacity = pool; r.charterCapacity = ch; r.totalCapacity = pool + ch;
      r.fillPct = pool > 0 ? Math.round(((+r.seatsConsumed || 0) + (+r.lockedSeats || 0)) / pool * 100) : 0;
      r.isFull = (+r.seatsAvailable || 0) <= 0;
      r.state = (pool <= 0 && ch > 0) ? 'all-chartered' : r.isFull ? 'full' : r.fillPct >= 80 ? 'tight' : 'open';
    }catch(_){}
    return r;
  });

  /* ── getBoatShopLocation · where the boat's started job keeps it ── */
  wrap('getBoatShopLocation', function(orig, self, b){
    if(b && b.atShop !== undefined) return String(b.atShop || '').trim();   // null = the server holds no started job for it
    return orig.call(self, b);
  });

  /* ── Fleet Calendar ── */
  function fcRedraw(){
    var el = document.getElementById('view-fleetcal');
    if(O.busy && O.busy()) return;
    if(typeof window.renderFleetCal === 'function' && el && el.classList.contains('active')) { try{ window.renderFleetCal(); }catch(_){} }
  }
  wrap('fcLoadMap', function(orig, self, dates){
    var out = orig.apply(self, [].slice.call(arguments, 2));
    if(!O.fleetViews || !Array.isArray(dates) || !dates.length) return out;
    var ds = dates.slice().sort(), from = ds[0], to = ds[ds.length - 1];
    if(O.shift(from, 399) < to) return out;                          // the server reads at most 400 days (operation-backend fix/daily-log-range)
    var j = O.fleetViews.read('/v1/fleet/daily-log', { from: from, to: to }, fcRedraw);
    if(!j || !Array.isArray(j.days)) return out;
    var res = {}; dates.forEach(function(d){ res[d] = {}; });
    j.days.forEach(function(day){
      if(!res[day.date]) return;
      (day.boats || []).forEach(function(b){ var n = +b.pax_booked || 0; if(n) res[day.date][b.boat_id] = n; });
    });
    return res;
  });
  wrap('fcCell', function(orig, self, b, ds, load, memo){
    var BO = O.boatOperation;
    if(!BO || !YMD.test(ds || '')) return orig.apply(self, [].slice.call(arguments, 2));
    BO.ensure([ds], fcRedraw);
    var c = BO.run(orig, self, [].slice.call(arguments, 2));        // status and pier of the day = the server's, once its answer is in
    try{
      /* parity P1 (2026-11-27) · legacy fcCell: c.chr = op.charterBookingId || op.type === 'charter' || baCharterBoatMapMemo(ds).get(b.id).
         Boat Operation's is_charter is the cell (bop2FleetStatus); the last part, a charter that takes the boat through a split or
         dispatch (Tri Star 01/07 on 27 Nov, โชคสมบูรณ์99), is the deployment's charter_taken_by (kept on the TRIPS cell by ops/20). */
      var day = BO.day(ds), a = day && (day.assigned || []).find(function(x){ return x.boat_id === b.id; });
      var tk = (typeof TRIPS !== 'undefined' && TRIPS[ds] && TRIPS[ds][b.id]) ? TRIPS[ds][b.id].charterTakenBy : null;
      var want = a ? (!!a.is_charter || !!tk) : null;
      if(a && c && c.k === 'run' && !!c.chr !== want){ c.chr = want; if(!c.chr) delete c.ag; }
    }catch(_){}
    /* parity R2 (2026-11-26) · legacy prints "⚓ Charter · <agent>" from SB_BOOKINGS, which here holds a window only: the agent of the
       charter booking comes with the deployment (GET /operations/deployments charter_agent, kept on the TRIPS cell by ops/20) */
    try{
      var cell = (typeof TRIPS !== 'undefined' && TRIPS[ds]) ? TRIPS[ds][b.id] : null;
      if(c && c.chr && !c.ag && cell && cell.charterAgent) c.ag = cell.charterAgent;
    }catch(_){}
    return c;
  });

  /* ── bkPendHoldsSeat · the server's allocated_pax ── */
  wrap('bkPendHoldsSeat', function(orig, self, bk){
    if(bk && bk.status === 'pending_approval' && bk.srvAllocatedPax !== undefined){
      var pax = 0;
      (bk.trips || []).forEach(function(t){ pax += (typeof window.bookingV2PaxAllTot === 'function') ? window.bookingV2PaxAllTot(t.pax || {}) : 0; });
      return bk.srvAllocatedPax > 0 || pax === 0;
    }
    return orig.call(self, bk);
  });

  /* ── agentTrend · the board row's category (w5-a: 08-app.js passes the agent id and month as 3rd and 4th argument) ── */
  wrap('agentTrend', function(orig, self, p, pp, aid, ym){
    var board = (aid && ym && O.salesBoardFor) ? O.salesBoardFor(ym) : null;
    var a = board && (board.agents || []).find(function(x){ return x.agent_id === aid; });
    if(!a || !a.trend || +a.pax !== +p || +a.previous_pax !== +pp) return orig.call(self, p, pp);
    var t = a.trend, f = (typeof window.fmtNum === 'function') ? window.fmtNum : function(n){ return String(Math.round(n || 0)); };
    var before = 'เดือนก่อน ' + f(pp) + ' คน';
    if(t.category === 'new') return { cat: 'new', pct: null, badge: 'ใหม่', note: 'เพิ่งเริ่มเดือนนี้' };
    if(t.category === 'gone') return { cat: 'gone', pct: null, badge: '-' + f(pp), note: before + ' → เดือนนี้ 0' };
    if(t.pct == null){ var d = +t.change || 0; return { cat: 'flat', pct: null, badge: (d > 0 ? '+' : '') + f(d), note: before }; }
    var pct = +t.pct;
    if(t.category === 'up') return { cat: 'up', pct: pct, badge: '+' + pct + '%', note: before };
    if(t.category === 'down') return { cat: 'down', pct: pct, badge: pct + '%', note: before };
    return { cat: 'flat', pct: pct, badge: (pct > 0 ? '+' : '') + pct + '%', note: before };
  });

  /* ── flBoardScan · the job board's header counts ── */
  function boardRedraw(){
    if(O.busy && O.busy()) return;
    try{
      if(document.getElementById('fl-board') && typeof window.flBoardRefresh === 'function') window.flBoardRefresh();
      if(typeof window.flwViewActive === 'function' && window.flwViewActive()) window.flRenderWork();
    }catch(_){}
  }
  wrap('flBoardScan', function(orig, self){
    var local = orig.apply(self, [].slice.call(arguments, 2));
    if(!O.fleetViews) return local;
    var d = O.fleetViews.read('/v1/fleet/dashboard', { date: O.today() }, boardRedraw), bd = d && d.board;
    if(!bd) return local;
    return { jobs: +bd.open || 0, down: +bd.boats_down || 0, fleet: +bd.company_boats || 0, money: Math.round(+bd.money_tied || 0),
             silent: +bd.silent_over_60 || 0, noOwner: +bd.no_owner || 0, parked: +bd.parked || 0 };
  });

  /* ── getBookingsForRouteDate · the manifest ── */
  var mf = {};
  O.onWrite(function(kind){ if(O.ownWrite(kind)) mf = {}; });
  O.onChange(function(change){
    var days = change && change.route_days;
    if(!Array.isArray(days) || !days.length || days.some(function(d){ return !d || !d.service_date; })){ mf = {}; return; }
    Object.keys(mf).forEach(function(k){
      var c = mf[k];
      if(days.some(function(d){ return d.service_date === c.date && (!d.route_id || d.route_id === c.route); })) delete mf[k];
    });
  });
  function localBooking(ob){ return (typeof SB_BOOKINGS !== 'undefined' ? SB_BOOKINGS : []).find(function(b){ return b && (b.opsId === ob.id || b.id === (ob.external_id || ob.id)); }); }
  function rowsFrom(m, routeId, dateStr){
    return (m.bookings || []).map(function(ob){
      var lb = localBooking(ob), pax = 0;
      (ob.trips || []).forEach(function(t){ if((t.route_id || t.routeId) === routeId && (t.service_date || t.date) === dateStr && (t.booking_mode || t.bookingMode || 'seat') !== 'charter') pax += +t.pax_total || 0; });
      var aid = ob.agent_id || ob.agentId, ag = aid && typeof window.sbGetAgent === 'function' ? window.sbGetAgent(aid) : null;
      return { bookingId: lb ? lb.id : ob.id, customerName: ob.lead_pax || ob.leadPax || '—', pax: pax, voucherRef: ob.voucher_ref || ob.voucherRef || '',
               status: ob.status, agentName: aid ? ((ag && ag.name) || aid) : '—' };
    }).filter(function(r){ return r.pax > 0; });
  }
  wrap('getBookingsForRouteDate', function(orig, self, routeId, dateStr){
    if(!routeId || !YMD.test(dateStr || '')) return orig.apply(self, [].slice.call(arguments, 2));
    var k = routeId + '|' + dateStr, c = mf[k];
    if(c && c.rows) return c.rows;
    if(!c){
      var entry = mf[k] = { route: routeId, date: dateStr };
      O.get('/v1/manifest', { date: dateStr, route_id: routeId }).then(function(m){
        if(mf[k] !== entry) return;
        entry.rows = rowsFrom(m || {}, routeId, dateStr);
        var cc = null; try{ cc = (typeof _bkV2CharterConfirm !== 'undefined') ? _bkV2CharterConfirm : null; }catch(_){}
        if(cc && cc.routeId === routeId && cc.date === dateStr){
          cc.affectedBookings = mf[k].rows;
          if(typeof window.bookingV2Render === 'function' && !(O.busy && O.busy())) window.bookingV2Render();
        }
      }, function(e){ if(mf[k] === entry) delete mf[k]; try{ console.warn('[ops] manifest ' + k + ' · ' + (e && e.message)); }catch(_){} });
    }
    return orig.apply(self, [].slice.call(arguments, 2));             // legacy's list until the manifest is in
  });
})();
