/* ════════════════════════════════════════════════════════════════════════
   §opsVehicles (2026-10-13) · Transfer Fleet (renderVehicles) writes on operation-backend
   ────────────────────────────────────────────────────────────────────────
   Reads are 35-ops-van-jobs.js (GET /operations/van-days → SB_VEHICLES). This file writes:

   vehFormSave (new / edit) · vehAdd (opens the form) → POST /operations/vans · PATCH /operations/vans/{id}
   vehSetField / vehSetColor / vehSetColorLive          → PATCH  /operations/vans/{id}
   vehDelete                                            → DELETE /operations/vans/{id}   (409 van_in_use: set it inactive)
   vehDaySetRoute / vehDayToggleRoute / vehDayClearRoutes / vehDaySetZone / vehDaySetStatus / vehStatusCycleDay
                                                        → PUT    /operations/van-days/{date}/{van}
   vehStatusAdd / vehStatusSet / vehStatusDel           → POST|PATCH|DELETE /operations/vans/{id}/status-ranges[/{range}]
   vehZoneAdd / vehZoneSet / vehZoneDel                 → POST|PATCH|DELETE /operations/vans/{id}/zone-ranges[/{range}]
   renderVehicles                                       → loads the vans for the screen's dates first

   Server first: nothing changes on screen until the server has answered; a refusal is a red toast
   and the screen is redrawn from the unchanged local state. The van id is the server's (vehNN).
   Not on the server (still local): a van's per-day cost (vanCostSet). The history list `log` is the
   server's (GET /operations/vans/{id}/log, read when a van is opened; vehLog pushes nothing locally).
   Legacy mode (!O.enabled()): every wrapped function delegates to the original.
   Classic script · loads right after 35-ops-van-jobs.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var V = O.vanJobs; if(!V) return;

  var DEBOUNCE_MS = 700;
  var originals = {};
  var WRAPPED = ['renderVehicles', 'vehAdd', 'vehFormSave', 'vehSetField', 'vehDelete', 'vehSetColor', 'vehSetColorLive',
    'vehDaySetZone', 'vehDaySetRoute', 'vehDaySetRoutes', 'vehDayToggleRoute', 'vehDayClearRoutes', 'vehDaySetStatus', 'vehStatusCycleDay',
    'vehStatusAdd', 'vehStatusSet', 'vehStatusDel', 'vehZoneAdd', 'vehZoneSet', 'vehZoneDel', 'vehLog', 'vehSelect'];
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
  function guard(){ return typeof window.laGuardEdit !== 'function' || !!window.laGuardEdit('operations'); }
  function fn(name){ return typeof window[name] === 'function' ? window[name] : null; }
  function call(name){ var f = fn(name); return f ? f.apply(window, Array.prototype.slice.call(arguments, 1)) : undefined; }
  function list(){ try{ return typeof SB_VEHICLES !== 'undefined' ? SB_VEHICLES : null; }catch(_){ return null; } }
  function formState(){ try{ return typeof _vehForm !== 'undefined' ? _vehForm : null; }catch(_){ return null; } }
  function vehOf(id){ var l = list(); if(!l) return null; for(var i = 0; i < l.length; i++){ if(l[i] && l[i].id === id) return l[i]; } return null; }
  function elById(id){ return typeof document !== 'undefined' && document.getElementById ? document.getElementById(id) : null; }
  function rerender(){ if(fn('renderVehicles') && elById('vehicles-host')) call('renderVehicles'); }
  function redrawLists(){
    if(fn('renderVanJobs') && elById('vanjobs-host')) call('renderVanJobs');
    rerender();
  }

  var timers = {};
  function later(key, f){
    if(timers[key]) clearTimeout(timers[key]);
    timers[key] = setTimeout(function(){ delete timers[key]; f(); }, DEBOUNCE_MS);
  }
  function send(method, path, body){
    return O.queue(function(){ return O.call(method, path, body); });
  }

  /* ════ A van → SB_VEHICLES, in place (the list is never re-bound) ════ */
  var KEEP = ['dayRoute', 'dayStatus', 'dayZone', 'statusRanges', 'zoneOverrides'];
  function applyVan(van){
    var l = list(); if(!l || !van) return null;
    var old = vehOf(van.id);
    var fresh = V.vehicleOf(van, old);
    if(!old){ l.push(fresh); return fresh; }
    KEEP.forEach(function(k){ fresh[k] = old[k]; });
    if(old.costPerDay !== undefined && fresh.costPerDay === undefined) fresh.costPerDay = old.costPerDay;   // w6-d · the server's cost_per_day wins when it sends one
    Object.keys(old).forEach(function(k){ delete old[k]; });
    Object.keys(fresh).forEach(function(k){ old[k] = fresh[k]; });
    return old;
  }
  function removeVan(id){
    var l = list(); if(!l) return;
    for(var i = l.length - 1; i >= 0; i--){ if(l[i] && l[i].id === id) l.splice(i, 1); }
    V.dropVan(id);
  }

  /* ════ Load the vans behind the screen ════ */
  var MODALS = ['veh-form-modal', 'veh-status-modal', 'veh-zone-modal', 'veh-day-modal', 'veh-color-pop'];
  function screenDates(){
    var out = [];
    function add(d){ if(d && /^\d{4}-\d{2}-\d{2}$/.test(d) && out.indexOf(d) < 0) out.push(d); }
    try{ if(typeof _vehDate !== 'undefined') add(_vehDate); }catch(_){}
    try{ if(typeof _vehMonth !== 'undefined') add(_vehMonth + '-15'); }catch(_){}
    try{ if(typeof _vehCalMonth !== 'undefined') add(_vehCalMonth + '-15'); }catch(_){}
    if(!out.length) add(O.today());
    return out;
  }
  wrap('renderVehicles', function(){
    /* until the server's vans land, legacy's 6 demo vans (08-app.js seed) must not be drawn: show a loading line instead */
    var r;
    if(O.enabled() && V.vansLoaded && !V.vansLoaded()){
      var seed = list(); if(seed) seed.length = 0;      // the 6 demo vans are not the fleet: nothing else may read them either
      var host = elById('vehicles-host');
      if(host) host.innerHTML = O.loadingHtml('Loading vans…');
    } else r = originals.renderVehicles ? originals.renderVehicles.apply(this, arguments) : undefined;
    liveSoon(LIVE_MS);                                   // §vehLive · days changed while another page was open
    var dates = screenDates();
    var loaded = false, wasLoaded = !!(V.vansLoaded && V.vansLoaded());
    dates.reduce(function(p, d){
      return p.then(function(){ return V.loadVans(d); }).then(function(j){ if(j) loaded = true; });
    }, Promise.resolve()).then(function(){
      if(!(loaded || (!wasLoaded && V.vansLoaded && V.vansLoaded()))) return;
      var paint = function(){
        for(var i = 0; i < MODALS.length; i++){ if(elById(MODALS[i])) return; }
        if(O.activeView && O.activeView() && O.activeView() !== 'vehicles') return;
        if(originals.renderVehicles) originals.renderVehicles();
        var sel = null; try{ sel = typeof _vehSel !== 'undefined' ? _vehSel : null; }catch(_){}
        if(sel) loadLog(sel);
      };
      if(O.whenFree) O.whenFree(paint); else if(!(O.busy && O.busy())) paint();   // §busyVisible · kept, never dropped
    }).catch(function(e){ console.warn('[ops] vans did not load · ' + (e && e.message)); });
    return r;
  });

  /* ════ The history list: the server writes it (GET /operations/vans/{id}/log, newest first) ════ */
  wrap('vehLog', function(){ /* the server logs each change it accepts; nothing is pushed locally */ });
  var logAt = {};
  function loadLog(id){
    var v = vehOf(id); if(!v || logAt[id]) return;
    logAt[id] = true;
    O.call('GET', '/operations/vans/' + enc(id) + '/log').then(function(j){
      var mine = vehOf(id); if(!mine) return;
      mine.log = ((j && j.log) || []).map(function(x){ return { at: x.at, kind: x.kind || 'edit', text: x.text }; }).reverse();
      if(originals.renderVehicles && elById('vehicles-host')) originals.renderVehicles();
    }, function(e){ console.warn('[ops] van log did not load · ' + (e && e.message)); })
      .then(function(){ setTimeout(function(){ delete logAt[id]; }, 1500); });
  }
  wrap('vehSelect', function(id){
    var r = originals.vehSelect ? originals.vehSelect.apply(this, arguments) : undefined;
    var sel = null; try{ sel = typeof _vehSel !== 'undefined' ? _vehSel : null; }catch(_){}
    if(sel) loadLog(sel);
    return r;
  });

  /* ════ The catalogue: add, edit, delete ════ */
  function vanBody(d){
    var body = {
      name: String(d.name || '').trim(), plate: d.plate || null, type: d.type || 'van', capacity: Math.max(1, parseInt(d.capacity, 10) || 1),
      ownership: d.ownership || 'own', partner_name: d.ownership === 'own' ? null : (d.partnerName || null),
      zone_base: d.zoneBase || null, driver: d.driver || null, driver_phone: d.driverPhone || null,
      active: d.active !== false
    };
    /* legacy vehFormOpen does not copy the van's colour into the form, so d.color is undefined unless the
       user picked one (vehFormSetColor sets '' for auto). Sending null here would wipe the stored colour. */
    if(d.color !== undefined) body.color = d.color || null;
    return body;
  }
  var saving = false;
  wrap('vehAdd', function(){
    /* the server needs a name: legacy's blank row is the form here */
    if(!guard()) return;
    call('vehFormOpen', null);
  });
  wrap('vehFormSave', function(){
    var d = formState(); if(!d) return;
    if(!(d.name || '').trim()){ alert('Please enter a vehicle name'); return; }
    if(!guard() || saving) return;
    saving = true;
    var id = d.id, body = vanBody(d);
    send(id ? 'PATCH' : 'POST', id ? '/operations/vans/' + enc(id) : '/operations/vans', body).then(function(van){
      saving = false;
      applyVan(van);
      call('vehFormClose');
      rerender();
    }, function(e){
      saving = false;
      O.fail('Vehicle not saved · ' + failCode(e), e);
    });
  });

  var FIELDS = { name: 'name', plate: 'plate', type: 'type', capacity: 'capacity', ownership: 'ownership', partnerName: 'partner_name',
    zoneBase: 'zone_base', driver: 'driver', driverPhone: 'driver_phone', active: 'active', note: 'note', color: 'color' };
  var REDRAW_FIELDS = { ownership: 1, active: 1, zoneBase: 1 };
  wrap('vehSetField', function(id, field, val){
    if(!guard()){ rerender(); return; }
    var v = vehOf(id); if(!v) return;
    var key = FIELDS[field];
    if(!key){ O.toast({ kind: 'error', title: 'Vehicle not saved', status: 'REFUSED', sub: 'Unknown field ' + field, dur: 7000 }); rerender(); return; }
    var value = val;
    if(field === 'active') value = !!val;
    else if(field === 'capacity') value = Math.max(1, parseInt(val, 10) || 1);
    else if(typeof val === 'string') value = val.trim() || null;
    var go = function(){
      send('PATCH', '/operations/vans/' + enc(id), (function(b){ b[key] = value; return b; })({})).then(function(van){
        applyVan(van);
        if(REDRAW_FIELDS[field]) rerender();
      }, function(e){ O.fail('Vehicle not saved · ' + failCode(e), e); rerender(); });
    };
    if(field === 'active' || field === 'capacity' || field === 'ownership' || field === 'zoneBase' || field === 'type') go();
    else later('veh|' + id + '|' + field, go);
  });
  wrap('vehDelete', function(id){
    if(!guard()) return;
    var v = vehOf(id); if(!v) return;
    if(!confirm('Delete vehicle "' + (v.name || id) + '"?')) return;
    send('DELETE', '/operations/vans/' + enc(id)).then(function(){
      removeVan(id);
      rerender();
    }, function(e){ O.fail('Vehicle not deleted · ' + failCode(e), e); });
  });
  function putColor(vid, hex, close){
    send('PATCH', '/operations/vans/' + enc(vid), { color: hex || null }).then(function(van){
      applyVan(van);
      if(close) call('vehColorClose');
      redrawLists();
    }, function(e){ O.fail('Vehicle colour not saved · ' + failCode(e), e); if(close) call('vehColorClose'); });
  }
  wrap('vehSetColor', function(vid, hex){
    if(!vehOf(vid)) return;
    if(timers['color|' + vid]){ clearTimeout(timers['color|' + vid]); delete timers['color|' + vid]; }
    putColor(vid, hex, true);
  });
  wrap('vehSetColorLive', function(vid, hex){
    if(!vehOf(vid) || !/^#[0-9a-fA-F]{6}$/.test(hex || '')) return;
    later('color|' + vid, function(){ putColor(vid, String(hex).toLowerCase(), false); });
  });

  /* ════ A van's day: routes, status, zone ════ */
  function applyCell(v, c){
    if(!v || !c) return;
    var date = c.service_date;
    v.dayRoute = v.dayRoute || {}; v.dayStatus = v.dayStatus || {}; v.dayZone = v.dayZone || {};
    if(c.route_ids && c.route_ids.length) v.dayRoute[date] = c.route_ids.slice(); else delete v.dayRoute[date];
    if(c.status) v.dayStatus[date] = c.status; else delete v.dayStatus[date];
    if(c.zone) v.dayZone[date] = c.zone; else delete v.dayZone[date];
    V.putCell(c);
  }
  function putDay(id, date, body, title, after){
    if(!guard()) return;
    var v = vehOf(id); if(!v || !date) return;
    ownStart(date, id);
    send('PUT', '/operations/van-days/' + enc(date) + '/' + enc(id), body).then(function(c){
      ownEnd(date, id);
      applyCell(vehOf(id), c);
      if(after) after();
      else { call('_vehDayRefresh', id, date); }
    }, function(e){ ownEnd(date, id); O.fail(title + ' · ' + failCode(e), e); call('_vehDayRefresh', id, date); });
  }
  /* §vehLive (2026-12-27) · owner: another desk's change of a van's programme must show here. The van-days window is held 60 s
     (loadVans) and no change made it old, so the month table kept the old programme for a minute, and after that until something
     drew the page. Now the change feed's van_day row names its cell ('date:van'): that DAY alone is read, and only the named vans
     are put on the page. Rows of one moment share a read. Another page is open: the days wait, and are read when Transfer Fleet is
     drawn. A cell this window is saving is not overwritten: it is read again once the save has its answer. */
  var ownBusy = {}, ownSeq = {}, stale = {}, liveTimer = null, liveReading = false, LIVE_MS = 250, LIVE_RETRY_MS = 5000;
  function ownStart(date, id){ var k = date + ':' + id; ownBusy[k] = (ownBusy[k] || 0) + 1; ownSeq[k] = (ownSeq[k] || 0) + 1; }
  function ownEnd(date, id){ var k = date + ':' + id; ownBusy[k]--; ownSeq[k]++; if(stale[date] && stale[date][id]) liveSoon(LIVE_MS); }
  function markStale(date, id){ (stale[date] = stale[date] || {})[id] = true; }
  function onFleet(){ return !O.activeView || O.activeView() === 'vehicles'; }
  function liveSoon(ms){ if(!liveTimer && !liveReading && Object.keys(stale).length) liveTimer = setTimeout(function(){ liveTimer = null; readStale(); }, ms); }
  function readStale(){
    if(liveReading || !O.enabled() || !onFleet() || !V.vansLoaded()) return;
    var date = Object.keys(stale).filter(function(d){ return Object.keys(stale[d]).some(function(id){ return !ownBusy[d + ':' + id]; }); })[0];
    if(!date) return;
    var ids = Object.keys(stale[date]).filter(function(id){ return !ownBusy[date + ':' + id]; }), seq = {};
    ids.forEach(function(id){ seq[id] = ownSeq[date + ':' + id] || 0; delete stale[date][id]; });
    if(!Object.keys(stale[date]).length) delete stale[date];
    liveReading = true;
    O.get('/operations/van-days', { from: date, to: date }).then(function(j){
      liveReading = false;
      var put = [];
      ((j && j.days) || []).forEach(function(c){
        if(c.service_date !== date || ids.indexOf(c.van_id) < 0) return;
        if((ownSeq[date + ':' + c.van_id] || 0) !== seq[c.van_id]){ markStale(date, c.van_id); return; }   // saved here meanwhile: this answer may be older
        if(vehOf(c.van_id)){ applyCell(vehOf(c.van_id), c); put.push(c.van_id); }
      });
      if(put.length) drawCells(date, put);
      liveSoon(LIVE_MS);
    }, function(e){
      liveReading = false;
      ids.forEach(function(id){ markStale(date, id); });
      console.warn('[ops] van day ' + date + ' did not load · ' + (e && e.message));
      liveSoon(LIVE_RETRY_MS);
    });
  }
  /* an open window (a day being ticked, a form) is left alone: the cells behind it are drawn when it closes */
  function drawCells(date, ids){
    if(!onFleet()) return;
    if(MODALS.some(elById)){ setTimeout(function(){ drawCells(date, ids); }, 1000); return; }
    ids.forEach(function(id){ call('_vehDayRefresh', id, date); });
    call('_vehSumRefresh');
  }
  O.onChange(function(change){
    if(!change || change.kind !== 'van_day') return;
    var m = /^(\d{4}-\d{2}-\d{2}):(.+)$/.exec(String(change.entity_id || '')); if(!m) return;
    markStale(m[1], m[2]);
    liveSoon(LIVE_MS);
  });
  function routesAfter(id, date){ return function(){ call('_vehDayRefresh', id, date); call('_vehSumRefresh'); }; }
  wrap('vehDaySetZone', function(id, date, z){ putDay(id, date, { zone: z || null }, 'Van zone not saved'); });
  wrap('vehDaySetRoute', function(id, date, rid){ putDay(id, date, { route_ids: rid ? [rid] : [] }, 'Van route not saved', routesAfter(id, date)); });
  wrap('vehDayToggleRoute', function(id, date, rid){
    var v = vehOf(id); if(!v || !rid) return;
    var arr = (fn('_vehDayRoutes') ? call('_vehDayRoutes', v, date) : []).slice();
    var i = arr.indexOf(rid);
    if(i >= 0) arr.splice(i, 1); else arr.push(rid);
    putDay(id, date, { route_ids: arr }, 'Van route not saved', routesAfter(id, date));
  });
  /* §vehPopConfirm · the day popup now ticks a draft and saves the whole set once on "ยืนยัน" */
  wrap('vehDaySetRoutes', function(id, date, arr){
    if(!vehOf(id)) return;
    putDay(id, date, { route_ids: (arr || []).filter(Boolean) }, 'Van route not saved', routesAfter(id, date));
  });
  wrap('vehDayClearRoutes', function(id, date){ putDay(id, date, { route_ids: [] }, 'Van route not saved', routesAfter(id, date)); });
  wrap('vehDaySetStatus', function(id, date, s){ putDay(id, date, { status: s || null }, 'Van status not saved'); });
  wrap('vehStatusCycleDay', function(id, date){
    var v = vehOf(id); if(!v) return;
    var order = ['', 'available', 'maintenance', 'off'];
    var cur = (v.dayStatus && v.dayStatus[date]) || '';
    var nx = order[(order.indexOf(cur) + 1) % order.length];
    putDay(id, date, { status: nx || null }, 'Van status not saved', function(){ call('renderVehicles'); });
  });

  /* ════ Date ranges: status (พร้อม/ซ่อม/หยุด) and temporary zone ════ */
  var KINDS = {
    status: {
      path: 'status-ranges', mine: 'statusRanges', open: 'vehStatusOpen', title: 'Van status range',
      toLocal: function(r){ return { id: r.id, s: r.status, from: r.from_date, to: r.to_date || '', note: r.note || '' }; },
      cols: { s: 'status', from: 'from_date', to: 'to_date', note: 'note' }
    },
    zone: {
      path: 'zone-ranges', mine: 'zoneOverrides', open: 'vehZoneOpen', title: 'Van zone range',
      toLocal: function(r){ return { id: r.id, zone: r.zone, from: r.from_date || '', to: r.to_date || '' }; },
      cols: { zone: 'zone', from: 'from_date', to: 'to_date' }
    }
  };
  function addRange(kind, id, body){
    if(!guard()) return;
    var v = vehOf(id), K = KINDS[kind]; if(!v) return;
    send('POST', '/operations/vans/' + enc(id) + '/' + K.path, body).then(function(r){
      var mine = vehOf(id); if(!mine) return;
      (mine[K.mine] = mine[K.mine] || []).push(K.toLocal(r));
      V.putRange(kind, r);
      call(K.open, id);
    }, function(e){ O.fail(K.title + ' not added · ' + failCode(e), e); call(K.open, id); });
  }
  var rangeQ = {};
  function setRange(kind, id, i, field, val){
    if(!guard()) return;
    var v = vehOf(id), K = KINDS[kind]; if(!v) return;
    var cur = (v[K.mine] || [])[i], col = K.cols[field];
    if(!cur || !col) return;
    if(!cur.id){ O.toast({ kind: 'error', title: K.title + ' not saved', status: 'REFUSED', sub: 'This range is not on the server · reload the page', dur: 7000 }); return; }
    var body = {}; body[col] = (typeof val === 'string' && val.trim() === '') ? null : val;
    /* legacy keeps whatever dates are typed; the server refuses a range that ends before it starts. A start moved past the end (a new range is
       today..today) takes the end with it, and an end moved before the start takes the start: one request, so the van is never off from today */
    if(field === 'from' && body[col] && cur.to && String(val) > String(cur.to)) body[K.cols.to] = val;
    if(field === 'to' && body[col] && cur.from && String(val) < String(cur.from)) body[K.cols.from] = val;
    /* from and to edited one after the other (or a status and its dates) leave the server a state it refuses part-way
       (a range that ends before it starts, or one that stays open from today): the fields of one range edited in the
       same moment go out in ONE request */
    var rk = kind + '|' + id + '|' + cur.id;
    if(field !== 'note'){
      var q = rangeQ[rk];
      if(q){ Object.assign(q.body, body); return; }          // another field of the same range in the same tick: it rides the pending request
      q = rangeQ[rk] = { body: body };
      Promise.resolve().then(function(){ delete rangeQ[rk]; flush(q.body); });
      return;
    }
    var go = function(){ flush(body); };
    function flush(body){
      send('PATCH', '/operations/vans/' + enc(id) + '/' + K.path + '/' + enc(cur.id), body).then(function(r){
        var mine = vehOf(id); if(!mine) return;
        var row = (mine[K.mine] || []).filter(function(x){ return x.id === r.id; })[0];
        if(row) Object.assign(row, K.toLocal(r));
        V.putRange(kind, r);
      }, function(e){ O.fail(K.title + ' not saved · ' + failCode(e), e); call(K.open, id); });
    }
    later(kind + '|' + id + '|' + cur.id + '|' + field, go);
  }
  function delRange(kind, id, i){
    if(!guard()) return;
    var v = vehOf(id), K = KINDS[kind]; if(!v) return;
    var cur = (v[K.mine] || [])[i]; if(!cur) return;
    if(!cur.id){ v[K.mine].splice(i, 1); call(K.open, id); return; }
    send('DELETE', '/operations/vans/' + enc(id) + '/' + K.path + '/' + enc(cur.id)).then(function(){
      var mine = vehOf(id);
      if(mine) mine[K.mine] = (mine[K.mine] || []).filter(function(x){ return x.id !== cur.id; });
      V.dropRange(kind, cur.id);
      call(K.open, id);
    }, function(e){ O.fail(K.title + ' not deleted · ' + failCode(e), e); call(K.open, id); });
  }
  wrap('vehStatusAdd', function(id){
    var t = fn('bookingV2LocalYMD') ? call('bookingV2LocalYMD', new Date()) : O.today();
    addRange('status', id, { status: 'maintenance', from_date: t, to_date: t, note: null });
  });
  wrap('vehStatusSet', function(id, i, f, val){ setRange('status', id, i, f, val); });
  wrap('vehStatusDel', function(id, i){ delRange('status', id, i); });
  wrap('vehZoneAdd', function(id){
    var v = vehOf(id); if(!v) return;
    addRange('zone', id, { zone: v.zoneBase === 'PK' ? 'KL' : 'PK', from_date: null, to_date: null });
  });
  wrap('vehZoneSet', function(id, i, f, val){ setRange('zone', id, i, f, val); });
  wrap('vehZoneDel', function(id, i){ delRange('zone', id, i); });

  O.vehicles = { applyVan: applyVan, applyCell: applyCell };
})();
