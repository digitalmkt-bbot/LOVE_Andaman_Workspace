/* ══════════════════════════════════════════════════════════════════════════
   §opsCatalogue (2026-10-05) · routes · route calendar · boats · markets ·
   sales · agents  ←  operation-backend
   ──────────────────────────────────────────────────────────────────────────
   GET /v1/routes?from=&to=   → ROUTES (merged by id) + OPS_ROUTE_DAYS calendar
   GET /v1/boats              → BOATS  (capacity→cap, license_pax→licensePax)
   GET /v1/markets            → SB_MARKETS
   GET /v1/sales              → SB_SALES (full_name→fullName)
   GET /v1/agents?active=all  → SB_AGENTS (summary fields)
   GET /v1/agents/{id}        → on opening an agent: company/signatory/channel/programs
   GET /v1/agents/{id}/activity → that agent's Activity tab

   Merge, don't replace: the server returns fewer fields than the screens use
   (route colours/kind/dailyCap, boat registry and status log, agent rate
   seasons…). A record the server has keeps the local extras for the same id;
   a local record the server doesn't have is dropped, because the server is
   the system of record and ids elsewhere (bookings, deployments) refer to it.

   Agents are read-only on the server (user's call, 2026-10-05): the entry
   points that create/edit/delete/import agents say so instead of making a
   change that would vanish on reload.

   Route calendar: getDayStatus() answers from the server's resolved
   calendar for the dates it covers. Season/override edits in Config go to
   the server first (§opsCalendar, 2026-10-08):
     POST   /v1/routes/{id}/seasons            saveNewSeason
     DELETE /v1/routes/{id}/seasons/{sid}      delSeason
     PUT    /v1/routes/{id}/days/{date}        toggleDayOverride (set)
     DELETE /v1/routes/{id}/days/{date}        toggleDayOverride (clear)
   409 bookings_on_closed_day → legacy's impact modal, and its "Close
   anyway" resends with close_anyway.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var CAL_BACK = 30, CAL_AHEAD = 365;           // server caps a calendar sweep at 400 days
  window.OPS_ROUTE_DAYS = {};                   // routeId → { date: {open, source} }

  function put(target, key, v){ if(v !== undefined && v !== null) target[key] = v; }

  /* replace an array's records with the server's, keeping local extras for matching ids ·
     only for CONFIG seeds (DEFAULT_ROUTES/DEFAULT_BOATS are real: colours, times, registry) */
  function mergeInto(arr, serverRows, map){
    if(!Array.isArray(arr)) return;
    var byId = {}; arr.forEach(function(x){ if(x && x.id != null) byId[x.id] = x; });
    var next = serverRows.map(function(s){ return Object.assign({}, byId[s.id] || {}, map(s, byId[s.id] || null)); });
    arr.length = 0; Array.prototype.push.apply(arr, next);
  }
  /* business data (agents/markets/sales): the local seed is DEMO data · never blend it into a real
     record · start from empty defaults so screens that expect the containers still work */
  function replaceWith(arr, serverRows, map, defaults){
    if(!Array.isArray(arr)) return;
    var next = serverRows.map(function(s){ return Object.assign(defaults ? defaults() : {}, map(s, null)); });
    arr.length = 0; Array.prototype.push.apply(arr, next);
  }
  function agentDefaults(){
    return { activity: [], programs: [], programPeriods: [], companyInfo: {}, agentSignatory: {}, bookingChannel: {},
             contractHistory: [], addonServices: [], rateSeasons: [], creditBalance: 0 };
  }

  function mapRoute(s, local){
    var o = { id: s.id, name: s.name };
    put(o, 'kind', s.kind);                       // §opsCalendar (2026-10-08) · laRouteKind prefers it over the pier guess
    // no pier (the server leaves the key out) = legacy's '' (43 routes): the pickup-setup pier chip then reads "— · 43", not "undefined · 43"
    o.pier = s.pier == null ? '' : s.pier;
    put(o, 'color', s.color);
    // legacy's extId (a B2C-catalogue route, 43 of 61): the rate-type dialog leaves it out of "Routes covered" (§b2cNoRateType),
    // bookingV2Routes shows it with no rate (§b2cNoRateVisible), the van sheet reads TR-OTHER (UI parity 2026-11-26, H16)
    put(o, 'extId', s.ext_id || null);
    if(s.zone !== undefined) o.zone = s.zone;      // w6-d · 'PK' | 'KL' | null, the server's reading of the pier (_vehRouteZone)
    // the server's null family = "no family" (hidden from the booking calendar). '' tells bookingV2RouteFamily not to guess one from the name
    o.familyId = s.family_id == null ? '' : s.family_id;
    put(o, 'islands', s.islands); put(o, 'sort', s.sort);
    if(Array.isArray(s.times)) o.times = s.times.slice();
    // §opsCalendar · the calendar is edited on the server only · its seasons/overrides replace the local ones
    if(Array.isArray(s.seasons)) o.seasons = s.seasons.map(seasonIn);
    if(Array.isArray(s.overrides)) o.overrides = overridesIn(s.overrides);
    if(!local){ if(!o.seasons) o.seasons = []; if(!o.overrides) o.overrides = {}; if(!o.times) o.times = []; if(!o.color) o.color = '#1683C7'; }
    return o;
  }
  function seasonIn(x){ return { id: x.id, type: x.kind, from: x.from_date, to: x.to_date }; }
  function overridesIn(list){ var o = {}; list.forEach(function(x){ if(x && x.service_date) o[x.service_date] = x.kind; }); return o; }
  function mapBoat(s, local){
    var o = { id: s.id, name: s.name, cap: s.capacity };
    put(o, 'type', s.type); put(o, 'pier', s.pier); put(o, 'crew', s.crew);
    // null = no licence on file · keep it absent rather than 0 (a missing licence is not zero seats)
    if(s.license_pax != null) o.licensePax = s.license_pax; else if(local) delete local.licensePax;
    o.charterCeiling = s.charter_ceiling;
    /* §svcCat (2026-12-22) · owner "ทำไม Dinghy มาโผล่ได้ไง": this read fills BOATS on every page load, and a boat seen for the
       first time (no local copy) came in without serviceBoat until a Fleet page re-read it (22-ops-fleet-boats.js), so the
       Visit Panwa dinghy was offered in Boat Operation's "+ ADD AVAILABLE" and every other passenger picker that day */
    if(s.service_boat != null) o.serviceBoat = !!s.service_boat;
    // §pjOffSheet (2026-12-23) · same gap for a retired boat (Juliet): the flag only arrived once a Fleet page was opened
    if(s.retired != null){ o.retired = !!s.retired; o.retiredOn = s.retired_on || null; }
    if(!local){ o.log = [{ s: 'available', from: O.today(), to: null }]; o.docs = []; }
    return o;
  }
  function mapMarket(s){ var o = { id: s.id, name: s.name, subs: (s.subs || []).slice() }; put(o, 'color', s.color); put(o, 'sort', s.sort); return o; }
  function mapSales(s){
    var o = { id: s.id, name: s.name, active: s.active !== false };
    put(o, 'code', s.code); put(o, 'fullName', s.full_name); put(o, 'designation', s.designation);
    put(o, 'email', s.email); put(o, 'tel', s.tel); put(o, 'color', s.color);
    return o;
  }
  // legacy's edit form wrote 'bank'; the import maps it to 'bt' · the screens still say bank
  function payTypeIn(v){ return v === 'bt' ? 'bank' : v; }
  function mapAgentSummary(s){
    var o = { id: s.id, name: s.name, active: s.active !== false, house: !!s.house,
              vatMode: s.vat_mode || '', incomplete: (s.incomplete || []).slice() };
    put(o, 'code', s.code); put(o, 'market', s.market_id); put(o, 'sub', s.sub_market); put(o, 'sales', s.sales_id);
    put(o, 'color', s.color); put(o, 'payType', payTypeIn(s.pay_type)); put(o, 'creditLimit', s.credit_limit);
    put(o, 'rateTypeId', s.rate_type_id); put(o, 'contractStatus', s.contract_status); put(o, 'contractEnd', s.contract_end);
    // the agent Table's "เครดิต (วัน)" and "Contract Tmpl" columns for every row (UI parity 2026-11-26, H17): the list carries them now
    if(Array.isArray(s.former_names)) o.formerNames = s.former_names.map(function(f){ return { name: f.name, until: f.until }; });   // §agFormer · 08-app.js sbGetAgentFor
    if('credit_days' in s) o.creditDays = s.credit_days;
    if('contract_template_id' in s) o.contractTemplateId = s.contract_template_id || '';
    if(Array.isArray(s.program_route_ids)){
      o.programs = s.program_route_ids.slice();
      /* §qsAgentRow (scenario check 4, 2026-11-27) · legacy's booking form reads every agent's programPeriods (bkV2BookableRoutes: the
         contract's programmes decide the route list, "N in rate type" and the ⚠ note) and contractVersion (bkV2RenderPaymentSection,
         "no contract" when empty) without opening the agent. The list row carries the routes and the version; the booking periods
         (bookFrom/bookTo, read only by the agent and contract screens, which fetch the full record first) stay the detail's. */
      o.programPeriods = s.program_route_ids.map(function(r){ return { routeId: r, bookFrom: '', bookTo: '', note: '', vatMode: (s.program_vat && s.program_vat[r]) || '' }; });   // §progVat · '' = as the agent
    }
    if('contract_version' in s) o.contractVersion = s.contract_version || '';
    if('contract_days_left' in s){ o.contractDaysLeft = s.contract_days_left; o.contractExpiring = !!s.contract_expiring; o.contractExpired = !!s.contract_expired; }   // F4: the server's contract clock
    if(Array.isArray(s.alerts)) o.serverAlerts = s.alerts;      // the server's pricing alerts (16-ops-agents.js: agAlerts, agHdIssues)
    if(Array.isArray(s.gaps)) o.gaps = s.gaps.slice();          // w6-d: the list chips programs / rate / vat / docs (94-ops-agents-w6.js)
    /* the list carries each agent's whole season table (triage #35), so the rate-expiry scans (rtExpScan, agHdIssues, agAlerts)
       judge every agent, not only the ones opened. Legacy's spelling: {rt, from, to:''} */
    if(Array.isArray(s.rate_seasons)) o.rateSeasons = s.rate_seasons.map(function(x){ return { rt: x.rate_type_id, from: x.from, to: x.to || '' }; });
    return o;
  }
  function mapAgentDetail(s, local){
    var o = mapAgentSummary(s);
    o.opsDetail = true;   // the full record (18-ops-contracts hasDetail)
    put(o, 'creditDays', s.credit_days); put(o, 'contact', s.contact); put(o, 'email', s.email); put(o, 'phone', s.phone);
    put(o, 'note', s.note); put(o, 'contractTemplateId', s.contract_template_id); put(o, 'contractVersion', s.contract_version);
    put(o, 'contractStart', s.contract_start);
    var c = s.company || {}, sg = s.signatory || {}, bc = s.booking_channel || {};
    o.companyInfo = Object.assign({}, (local && local.companyInfo) || {}, { legalName: c.legal_name || '', taxId: c.tax_id || '', tatLicense: c.tat_license || '',
      address: c.address || '', tel: c.tel || '', hotline: c.hotline || '', fax: c.fax || '', website: c.website || '' });
    o.agentSignatory = Object.assign({}, (local && local.agentSignatory) || {}, { name: sg.name || '', designation: sg.designation || '', tel: sg.tel || '', signedDate: sg.signed_date || '' });
    o.bookingChannel = Object.assign({}, (local && local.bookingChannel) || {}, { method: bc.method || '', cutoff: bc.cutoff || '', cancelPolicy: bc.cancel_policy || '', email: bc.email || '', phone: bc.phone || '' });
    if(Array.isArray(s.programs)){
      var prev = (local && local.programPeriods) || [];
      // travel dates come from the rate type, which the server doesn't serve yet · keep the local ones
      o.programPeriods = s.programs.map(function(p){
        var old = prev.find(function(x){ return x && x.routeId === p.route_id; }) || {};
        return Object.assign({}, old, { routeId: p.route_id, bookFrom: p.book_from || '', bookTo: p.book_to || '', note: p.note || '', vatMode: p.vat_mode || '' });
      });
      o.programs = s.programs.map(function(p){ return p.route_id; });
    }
    return o;
  }

  /* ── getDayStatus · server calendar first ── */
  function wrapDayStatus(){
    if(typeof window.getDayStatus !== 'function' || window.getDayStatus.__ops) return;
    var orig = window.getDayStatus;
    var w = function(r, dateStr){
      try{
        var days = r && window.OPS_ROUTE_DAYS[r.id];
        var d = days && days[dateStr];
        if(d) return { type: d.open ? 'open' : 'closed', source: d.source === 'no-seasons' ? 'season' : d.source };
      }catch(_){}
      return orig.apply(this, arguments);
    };
    w.__ops = true; window.getDayStatus = w;
  }

  /* ── agents are read-only on the server ── */
  var RO_AGENT_FNS = ['agNew', 'agCreateSubmit', 'agEditOpen', 'agEditSave', 'agDelete', 'agImportPick', 'agImportApply'];
  function lockAgentEdits(){
    RO_AGENT_FNS.forEach(function(name){
      var orig = window[name];
      if(typeof orig !== 'function' || orig.__ops) return;
      var w = function(){
        if(!O.enabled()) return orig.apply(this, arguments);
        O.toast({ kind: 'neutral', title: 'Agents are read-only', status: 'OPERATION-BACKEND',
          sub: 'Agent create/edit is not on operation-backend yet · changes here would vanish on reload', dur: 6000 });
      };
      w.__ops = true; window[name] = w;
    });
  }

  /* ── agent detail · fetch the full record + activity when one is opened ── */
  var agentFetched = {};
  function wrapAgentDetail(){
    if(typeof window.agRenderDetail !== 'function' || window.agRenderDetail.__ops) return;
    var orig = window.agRenderDetail;
    var w = function(aId){
      var ret = orig.apply(this, arguments);
      if(O.enabled() && aId && (!agentFetched[aId] || Date.now() - agentFetched[aId] > 60000)){
        agentFetched[aId] = Date.now();
        Promise.all([ O.get('/v1/agents/' + encodeURIComponent(aId)), O.get('/v1/agents/' + encodeURIComponent(aId) + '/activity', { limit: 200 }) ])
          .then(function(res){
            var list = (typeof SB_AGENTS !== 'undefined') ? SB_AGENTS : null; if(!list) return;
            var a = list.find(function(x){ return x && x.id === aId; }); if(!a) return;
            Object.assign(a, mapAgentDetail(res[0], a));
            a.activity = ((res[1] && res[1].activity) || []).slice().reverse();   // server: newest first · client keeps oldest first
            var sel = null; try{ sel = _agSelected; }catch(_){}
            if(sel === aId && !O.busy()) orig.call(this, aId);
          }.bind(this))
          .catch(function(e){ agentFetched[aId] = 0; O.fail('Could not load agent ' + aId, e); });
      }
      return ret;
    };
    w.__ops = true; window.agRenderDetail = w;
  }

  /* §agNames (2026-11-30) · act-agview sales login: names of every agent for By trip (server: GET /v1/agents?names=all,
     id/code/name/color/market_id only). Not awaited, never blocks boot. An older server ignores names=all and answers the
     scoped list, which only refills names already known. Redraws By trip once when it lands. */
  function loadAgentNames(){
    try{
      if(window.__laEmbedToken || typeof laSeeOtherAgents !== 'function' || !laSeeOtherAgents()) return;
      if(typeof laSalesScoped === 'function' && !laSalesScoped()) return;
      O.get('/v1/agents', { active: 'all', names: 'all' }).then(function(r){
        var map = {}; ((r && r.agents) || []).forEach(function(a){ if(a && a.id) map[a.id] = { name: a.name || a.code || a.id, color: a.color || null, formerNames: Array.isArray(a.former_names) ? a.former_names : [] };   /* §agFormer */ });
        window.LA_AGENT_NAMES = map;
        try{ console.log('[ops] agent names · ' + Object.keys(map).length); }catch(_){}
        var v = document.getElementById('view-booking');
        if(v && v.offsetParent !== null && typeof bookingV2Render === 'function') bookingV2Render();
      }, function(e){ try{ console.warn('[ops] agent names failed', e && e.message); }catch(_){} });
    }catch(_){}
  }

  function load(){
    var from = O.shift(O.today(), -CAL_BACK), to = O.shift(O.today(), CAL_AHEAD);
    return Promise.all([
      O.get('/v1/routes', { from: from, to: to }),
      O.get('/v1/boats'),
      window.__laEmbedToken ? Promise.resolve(null) : O.get('/v1/markets'),   // w5-a: CS's embed token reads the calendar and By-trip pages only (no markets, no sales)
      window.__laEmbedToken ? Promise.resolve(null) : O.get('/v1/sales'),
      O.get('/v1/agents', { active: 'all' })
    ]).then(function(r){
      var routes = (r[0] && r[0].routes) || [];
      window.OPS_ROUTE_DAYS = {};
      routes.forEach(function(x){ if(x.days) window.OPS_ROUTE_DAYS[x.id] = x.days; });
      if(routes.length && typeof ROUTES !== 'undefined') mergeInto(ROUTES, routes, mapRoute);
      var boats = (r[1] && r[1].boats) || [];
      /* parity I1 (2026-11-26) · legacy's BOATS is its boats table read ORDER BY id (server.js §stableOrder; code-point order on
         every legacy boat id): Company Asset's type counts ("2 Catamaran · 13 Speedboat"), the first boat it opens, and every list
         that walks BOATS follow it. The server answers by name. */
      boats = boats.slice().sort(function(a, b){ var x = String(a.id), y = String(b.id); return x < y ? -1 : x > y ? 1 : 0; });
      if(boats.length && typeof BOATS !== 'undefined') mergeInto(BOATS, boats, mapBoat);
      if(typeof SB_MARKETS !== 'undefined' && !window.__laEmbedToken) replaceWith(SB_MARKETS, (r[2] && r[2].markets) || [], mapMarket);
      if(typeof SB_SALES !== 'undefined' && !window.__laEmbedToken) replaceWith(SB_SALES, (r[3] && r[3].sales) || [], mapSales);
      if(typeof SB_AGENTS !== 'undefined') replaceWith(SB_AGENTS, (r[4] && r[4].agents) || [], mapAgentSummary, agentDefaults);
      if(O.contractClock && r[4]) O.contractClock.put(r[4].expiring_count);   // F4: the nav badge number
      O.agentGapCounts = (r[4] && r[4].gap_counts) ? Object.assign({}, r[4].gap_counts) : null;   // w6-d: the server's chip counts (94-ops-agents-w6.js); dropped by a write to an agent
      loadAgentNames();
      try{ console.log('[ops] catalogue · ' + routes.length + ' routes · ' + boats.length + ' boats · ' + ((r[4] && r[4].agents) || []).length + ' agents'); }catch(_){}
    });
  }

  /* ── §opsCalendar (2026-10-08) · Settings → Programs writes the calendar on the server ──
     The calendar lives on operation-backend only (sync:routes no longer copies it), and save('config')
     goes nowhere, so a local-only edit vanished on reload. Server first: the local seasons/overrides
     change only once the server took the write. The screens and dialogs stay legacy's. */
  var armed = null;     // { key, resend? } · an impact modal is up · its "Close anyway" means close_anyway
  function take(key){ if(armed && armed.key === key){ armed = null; return true; } return false; }
  function RT(rid){ return '/v1/routes/' + encodeURIComponent(rid); }
  function routeOf(rid){ return (typeof ROUTES !== 'undefined' ? ROUTES : []).find(function(x){ return x && x.id === rid; }); }
  function redrawSettings(){ try{ if(typeof renderSettings === 'function') renderSettings(); }catch(_){} }
  /* a write makes that route's resolved days stale · drop them, so getDayStatus answers from the
     seasons/overrides just written (legacy's rules are the server's), then take the server's answer */
  function refreshCalendar(rid){
    delete window.OPS_ROUTE_DAYS[rid];
    O.wrote('calendar');
    return O.get('/v1/routes', { from: O.shift(O.today(), -CAL_BACK), to: O.shift(O.today(), CAL_AHEAD) }).then(function(j){
      var s = ((j && j.routes) || []).find(function(x){ return x && x.id === rid; }); if(!s) return;
      if(s.days) window.OPS_ROUTE_DAYS[rid] = s.days;
      var r = routeOf(rid); if(r) Object.assign(r, mapRoute(s, r));
      if(!O.busy()) redrawSettings();
      O.wrote('calendar');
    }).catch(function(e){ try{ console.warn('[ops] calendar ' + rid + ' · ' + e.message); }catch(_){} });
  }
  /* 409 bookings_on_closed_day · ask the way legacy asks: its impact modal when the change closes a
     known range and this browser can list what is on it, else the server's own list in a confirm.
     ask: { key, rid, from?, to?, day?, resend } */
  function askCloseAnyway(e, ask){
    /* w6-a: the server's list (409 details: every booking and boat the change strands, whatever this browser has loaded) fills the impact modal;
       progCountBookingImpact (the browser's own scan) is only the fallback for an answer without details */
    var det = e && e.body && e.body.details, imp = null;
    if(det && Array.isArray(det.bookings)){
      imp = { bookings: det.bookings.map(function(b){ return { bookingId: b.booking_id, ref: b.ref, date: b.service_date, pax: +b.pax || 0, leadName: b.lead_name || '—' }; }),
              totalPax: det.bookings.reduce(function(n, b){ return n + (+b.pax || 0); }, 0),
              trips: (det.boats || []).map(function(x){
                var b = (typeof BOATS !== 'undefined' ? BOATS : []).find(function(y){ return y.id === x.boat_id; }), op = (typeof TRIPS !== 'undefined' && TRIPS[x.service_date] || {})[x.boat_id];
                return { date: x.service_date, boatId: x.boat_id, boatName: (b && b.name) || x.boat_id, isCharter: !!(op && op.charterBookingId) }; }) };
    } else imp = (ask.from && typeof progCountBookingImpact === 'function') ? progCountBookingImpact(ask.rid, ask.from, ask.to) : null;
    var r = routeOf(ask.rid), name = (r && r.name) || ask.rid;
    if(imp && (imp.bookings.length || imp.trips.length)){
      if(ask.day && typeof progShowImpactModalForDay === 'function'){ progShowImpactModalForDay(ask.rid, ask.from, name, imp); armed = { key: ask.key, resend: ask.resend }; return; }
      if(!ask.day && typeof progShowImpactModal === 'function'){ progShowImpactModal(ask.rid, ask.from, ask.to, name, imp); armed = { key: ask.key, resend: ask.resend }; return; }
    }
    if(confirm(e.message + '\n\nClose anyway?')) ask.resend();
  }
  function calWrap(name, fn){
    var orig = window[name];
    if(typeof orig !== 'function' || orig.__ops) return;
    var w = function(){
      if(!O.enabled()) return orig.apply(this, arguments);
      return fn.apply(this, [orig].concat([].slice.call(arguments)));
    };
    w.__ops = true; window[name] = w;
  }
  /* §closeRelease (lk-inbox 2026-11-05) · closing a day or a season takes the route's boats off its closed days from today on. The server
     does it in the same write and answers released_boats; the screen takes them out of TRIPS and says so in legacy's words. Legacy's own
     sweep (progReleaseBoats) would run on the browser's copy before the server has answered, so it does nothing here. */
  function adoptReleased(j, r){
    var list = (j && j.released_boats) || [];
    if(!list.length) return;
    if(O.deployments && typeof O.deployments.adopt === 'function') O.deployments.adopt(list.map(function(x){ return { date: x.service_date, boat: x.boat_id, remove: true }; }));
    var names = [];
    list.forEach(function(x){ var b = (typeof getBoat === 'function') ? getBoat(x.boat_id) : null, n = (b && b.name) || x.boat_id; if(names.indexOf(n) < 0) names.push(n); });
    var msg = 'ถอดเรือออกจาก ' + ((r && r.name) || '') + ' ในวันที่ปิด ' + list.length + ' รายการ · ' + names.join(', ');
    if(typeof window.flShowToast === 'function') window.flShowToast(msg);
    else O.toast({ kind: 'neutral', title: 'Boats released', status: 'INFO', sub: msg, dur: 8000 });
  }
  function wrapCalendarWrites(){
    calWrap('progReleaseBoats', function(){ return []; });
    // a fresh click starts a fresh question · legacy's own guard then arms the modal it shows
    ['saveNewSeasonGuarded', 'toggleDayOverrideGuarded'].forEach(function(n){
      calWrap(n, function(orig){ armed = null; return orig.apply(this, [].slice.call(arguments, 1)); });
    });
    calWrap('progShowImpactModal', function(orig, rid){ armed = { key: 'season|' + rid }; return orig.apply(this, [].slice.call(arguments, 1)); });
    calWrap('progShowImpactModalForDay', function(orig, rid, dateStr){ armed = { key: 'day|' + rid + '|' + dateStr }; return orig.apply(this, [].slice.call(arguments, 1)); });
    // the season modal's "Close anyway" · re-runs the add, or the delete that the server refused
    calWrap('progConfirmCloseAnyway', function(orig){
      if(armed && armed.resend){
        var a = armed; armed = null;
        var m = document.getElementById('prog-impact-modal'); if(m) m.remove();
        return a.resend();
      }
      return orig.apply(this, [].slice.call(arguments, 1));
    });

    calWrap('saveNewSeason', function(orig, rid){
      var from = (document.getElementById('new-season-from') || {}).value, to = (document.getElementById('new-season-to') || {}).value;
      if(!from || !to) return orig.call(this, rid);                // legacy's own "กรุณาระบุวันที่"
      var r = routeOf(rid); if(!r) return;
      var kind = addSeasonType === 'closed' ? 'closed' : 'open';
      function send(force){
        var body = { kind: kind, from_date: from, to_date: to }; if(force) body.close_anyway = true;
        return O.queue(function(){ return O.post(RT(rid) + '/seasons', body); }).then(function(j){
          var s = (j && j.season) || j;
          if(!r.seasons) r.seasons = [];
          r.seasons.push(seasonIn(s || { kind: kind, from_date: from, to_date: to }));
          r.seasons.sort(function(a, b){ return String(a.from).localeCompare(String(b.from)); });
          showSeasonForm = false;
          adoptReleased(j, r);
          redrawSettings(); refreshCalendar(rid);
        }, function(e){
          // an open season on a route with none closes every date outside it · no single range to list
          if(e.code === 'bookings_on_closed_day' && !force) return askCloseAnyway(e, { key: 'season|' + rid, rid: rid,
            from: kind === 'closed' ? from : null, to: to, resend: function(){ return send(true); } });
          O.fail('Season not saved', e);
        });
      }
      return send(take('season|' + rid));
    });

    calWrap('delSeason', function(orig, rid, sid){
      armed = null;
      var r = routeOf(rid); if(!r) return;
      var s = (r.seasons || []).find(function(x){ return x.id === sid; }); if(!s) return;
      var fmtD = function(d){ return d ? new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: '2-digit' }) : '—'; };
      var typeLabel = s.type === 'open' ? 'Open' : 'Closed';
      if(!confirm('ลบ Season นี้?\n\n' + typeLabel + ' · ' + fmtD(s.from) + ' → ' + fmtD(s.to) + '\nโปรแกรม: ' + r.name + '\n\nการลบนี้ไม่สามารถยกเลิกได้')) return;
      function send(force){
        return O.queue(function(){ return O.del(RT(rid) + '/seasons/' + encodeURIComponent(sid) + (force ? '?close_anyway=true' : '')); }).then(function(j){
          r.seasons = (r.seasons || []).filter(function(x){ return x.id !== sid; });
          adoptReleased(j, r);
          redrawSettings(); refreshCalendar(rid);
        }, function(e){
          // deleting an open season closes its dates (unless another season covers them)
          if(e.code === 'bookings_on_closed_day' && !force) return askCloseAnyway(e, { key: 'del|' + rid + '|' + sid, rid: rid,
            from: s.type === 'open' ? s.from : null, to: s.to, resend: function(){ return send(true); } });
          O.fail('Season not deleted', e);
          if(e.status === 404) refreshCalendar(rid);               // gone on the server already · show what it has
        });
      }
      return send(false);
    });

    // legacy's cycle: an override is cleared · else set to the opposite of the day's status (open if none)
    calWrap('toggleDayOverride', function(orig, rid, dateStr){
      var r = routeOf(rid); if(!r) return;
      var has = !!(r.overrides && r.overrides[dateStr]);
      var st = has ? null : getDayStatus(r, dateStr);
      var kind = st ? (st.type === 'open' ? 'closed' : 'open') : 'open';
      var key = 'day|' + rid + '|' + dateStr, path = RT(rid) + '/days/' + encodeURIComponent(dateStr);
      function send(force){
        return O.queue(function(){
          if(has) return O.del(path + (force ? '?close_anyway=true' : ''));
          var body = { kind: kind }; if(force) body.close_anyway = true;
          return O.call('PUT', path, body);
        }).then(function(j){
          if(!r.overrides) r.overrides = {};
          if(has) delete r.overrides[dateStr]; else r.overrides[dateStr] = kind;
          adoptReleased(j, r);
          redrawSettings(); refreshCalendar(rid);
        }, function(e){
          if(e.code === 'bookings_on_closed_day' && !force) return askCloseAnyway(e, { key: key, day: true, rid: rid, from: dateStr, to: dateStr,
            resend: function(){ return send(true); } });
          O.fail('Day not changed', e);
        });
      }
      return send(take(key));
    });
  }

  /* ── route delete and route order ── legacy changed ROUTES and called save('config') (browser only).
     Server first: DELETE /v1/routes/{id} (409 route_in_use is shown as the server says it), and
     POST /v1/routes/order {pier, route_ids}. The screen is changed once the server has taken the write. */
  function routeIndex(rid){
    var list = (typeof ROUTES !== 'undefined' ? ROUTES : []);
    for(var i = 0; i < list.length; i++){ if(list[i] && list[i].id === rid) return i; }
    return -1;
  }

  calWrap('delRoute', function(orig, rid){
    var r = routeOf(rid); if(!r) return;
    var seasonCount = (r.seasons || []).length;
    var msg = 'ลบโปรแกรมนี้?\n\n' + r.name + '\n' + (r.islands || '')
      + (seasonCount ? '\n\n⚠️ มี ' + seasonCount + ' season ที่จะถูกลบไปด้วย' : '')
      + '\n\nการลบนี้ไม่สามารถยกเลิกได้';
    if(!confirm(msg)) return;
    return O.queue(function(){ return O.del(RT(rid)); }).then(function(){
      var i = routeIndex(rid); if(i >= 0) ROUTES.splice(i, 1);
      if(typeof selProgId !== 'undefined' && selProgId === rid) selProgId = null;
      O.wrote('route');
      redrawSettings();
    }, function(e){
      O.fail('Program not deleted', e);
      redrawSettings();
    });
  });

  /* legacy saveRoute: the Programs form. Legacy changed ROUTES and called save('config') (browser only), so a new
     or edited route vanished on reload. Server first: POST /v1/routes for a new one, PATCH /v1/routes/{id} for an
     edit (editRouteId). The form's facts go as typed (name, islands, times, pier, kind, family; "no group" is
     family_id null). The id, the colour and the place in the list of a new route are the server's. The modal
     closes only when the server has said yes; its refusal (ext_id, family, pier) is shown as it says it.
     The daily quota (daily_cap) is not kept by the server (decided 2026-10-09), so it is not sent.
     §routeCode (lk-inbox 11-13): the form's short code (fm-route-code) goes through legacy's laRouteCodeSave once the route
     is saved (its id is the server's for a new one); that writes ctWrite('route_codes'), which ops/61 sends to
     PUT /v1/config/route_codes. A clash is legacy's own alert, and the route stays saved, as legacy does. */
  calWrap('saveRoute', function(orig){
    var name = (document.getElementById('fm-route-name').value || '').trim(); if(!name) return;
    var islands = (document.getElementById('fm-route-islands').value || '').trim();
    var times = (typeof timeRows !== 'undefined' ? timeRows : []).filter(function(t){ return t; });
    var famId = (document.getElementById('fm-route-family') || {}).value || '';
    var isLand = selKind === KIND_LAND;
    var body = { name: name, islands: islands || null, times: times, kind: isLand ? KIND_LAND : KIND_MARINE,
                 pier: isLand ? null : selLoc, family_id: famId || null };
    var rid = editRouteId || null;
    var codeEl = document.getElementById('fm-route-code'), codeVal = codeEl ? codeEl.value : null;
    var savedId = rid;
    return O.queue(function(){ return rid ? O.patch(RT(rid), body) : O.post('/v1/routes', body); }).then(function(res){
      var r = res && (res.route || res); if(!savedId && r && r.id) savedId = r.id;
      return load().catch(function(){});
    }).then(function(){
      if(codeVal !== null && savedId && typeof window.laRouteCodeSave === 'function'){
        try{ var cw = window.laRouteCodeSave(savedId, codeVal); if(cw) alert(cw); }catch(_){}
      }
      O.wrote('route');
      if(typeof closeModal === 'function') closeModal('route-modal');
      redrawSettings();
    }, function(e){
      O.fail('Program not saved', e);
    });
  });

  /* openRouteModal (04-data-core.js) shows the daily-quota row for a land route (pickLoc). The server does not keep
     daily_cap, so in operation mode the row is hidden after the modal opens and the quota is not asked for. */
  calWrap('openRouteModal', function(orig){
    var out = orig.apply(this, [].slice.call(arguments, 1));
    var cr = document.getElementById('fm-route-cap-row'); if(cr) cr.style.display = 'none';
    return out;
  });

  /* pickLoc (04-data-core.js) shows the same row again when a land option is picked: hide it after every pick too. */
  calWrap('pickLoc', function(orig){
    var out = orig.apply(this, [].slice.call(arguments, 1));
    var cr = document.getElementById('fm-route-cap-row'); if(cr) cr.style.display = 'none';
    return out;
  });

  calWrap('stApplyRouteOrder', function(orig, ids, pier){
    if(!Array.isArray(ids) || !ids.length || !pier) return;
    var list = (typeof ROUTES !== 'undefined' ? ROUTES : []);
    var byId = {}; list.forEach(function(r){ byId[r.id] = r; });
    var ordered = ids.map(function(id){ return byId[id]; }).filter(function(r){ return r && r.pier === pier; });
    var inPier = list.filter(function(r){ return r.pier === pier; });
    if(ordered.length !== inPier.length) return;     // legacy's safety: bail rather than lose a route
    return O.queue(function(){
      return O.post('/v1/routes/order', { pier: pier, route_ids: ids });
    }).then(function(res){
      // the server renumbers sort; the order is then laid in ROUTES as legacy did it
      var sorts = {};
      ((res && res.routes) || []).forEach(function(x){ sorts[x.id] = x.sort; });
      var k = 0;
      var next = list.map(function(r){ return r.pier === pier ? ordered[k++] : r; });
      list.length = 0; next.forEach(function(r){ list.push(r); });
      list.forEach(function(r, i){ r.sort = sorts[r.id] != null ? sorts[r.id] : i; });
      O.wrote('route-order');
      redrawSettings();
      var pn = pier === 'panwa' ? 'VISIT PANWA' : pier === 'tublamu' ? 'TUB LAMU' : String(pier).toUpperCase();
      O.toast({ kind: 'success', title: 'บันทึกลำดับ Program แล้ว', status: pn, sub: ordered.length + ' โปรแกรม', dur: 2600 });
    }, function(e){
      O.fail('Program order not saved', e);
      redrawSettings();
    });
  });

  /* ── programme colour on the pier job page (pjProgColor) ── legacy wrote ROUTES[].color and laBlobSave()
     (this browser only), so the colour came back on reload. A login with the config area now saves it with
     PATCH /v1/routes/{id} {color}; the swatch changes once the server took it. Pier staff without config
     keep legacy's local write: the server refuses PATCH /v1/routes for them (decision in the report). */
  calWrap('pjProgColor', function(orig, rid, hex){
    var okCfg = (typeof laCanEditArea === 'function') ? laCanEditArea('config') : true;
    if(!okCfg) return orig.apply(this, [].slice.call(arguments, 1));
    var r = routeOf(rid); if(!r) return;
    if(window.event) window.event.stopPropagation();
    return O.queue(function(){ return O.patch(RT(rid), { color: hex }); }).then(function(s){
      r.color = (s && s.color) || hex;
      O.wrote('route');
      if(typeof renderPierJob === 'function') renderPierJob();
    }, function(e){
      O.fail('Colour not saved', e);
      if(typeof renderPierJob === 'function') renderPierJob();
    });
  });

  wrapDayStatus();
  lockAgentEdits();
  wrapAgentDetail();
  wrapCalendarWrites();
  /* §agMissing (2026-12-12) · owner screenshot: Re-confirm showed a booking of "Sea You Khaolak Tour" (agent made at 18:54, booked
     19:03) as the raw id "amxkcwx98335j" under B2C, because SB_AGENTS is read once at boot (load above) and that window was older
     than the agent. sbGetAgent (08-app.js) now reports an id it cannot find; the agent is read from GET /v1/agents/:id, added to
     SB_AGENTS (only when it is in this login's scope, laAgentInScope) and the open screen redraws once. Each id is asked at most
     once every 5 minutes; a refusal (another sales' agent) or an unknown id is left alone. */
  var missAt = {}, missQ = [], missTimer = null;
  function agentMissing(id){
    if(!id || id === 'a_b2c' || window.__laEmbedToken || !O.enabled || !O.enabled()) return;
    if(typeof SB_AGENTS === 'undefined' || !SB_AGENTS.length) return;   // boot not done: load() brings everyone
    if(missAt[id] && Date.now() - missAt[id] < 300000) return;
    missAt[id] = Date.now(); missQ.push(id);
    if(!missTimer) missTimer = setTimeout(fetchMissing, 80);
  }
  function fetchMissing(){
    missTimer = null; var ids = missQ; missQ = [];
    Promise.all(ids.map(function(id){
      return O.get('/v1/agents/' + encodeURIComponent(id)).then(function(s){
        if(!s || s.id !== id || SB_AGENTS.some(function(x){ return x && x.id === id; })) return false;
        var a = Object.assign(agentDefaults(), mapAgentSummary(s));
        if(typeof laAgentInScope === 'function' && !laAgentInScope(a)) return false;
        SB_AGENTS.push(a);
        try{ console.log('[ops] agent added after boot · ' + id + ' · ' + a.name); }catch(_){}
        return true;
      }, function(){ return false; });
    })).then(function(r){
      if(r.some(Boolean) && typeof window._laRerender === 'function' && !(O.busy && O.busy())) window._laRerender();
    });
  }
  window.laAgentMissing = agentMissing;

  O.catalogue = { load: load, mapAgentDetail: mapAgentDetail };
})();
