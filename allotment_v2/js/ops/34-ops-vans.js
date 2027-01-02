/* ════════════════════════════════════════════════════════════════════════
   §opsVans (2026-10-12) · van groups on operation-backend
   ────────────────────────────────────────────────────────────────────────
   GET    /operations/van-groups?service_date=&route_id=  → O.vans.load(date, routeId)
          replaces the day's van fields on the route's local bookings (matched by opsId);
          a booking the server does not list is cleared. Writes only after the server answered.
   POST   /operations/van-groups                          ← a group from ticked rows, or a van
                                                            for one booking with no group yet
   POST   /operations/van-groups/{id}/members             ← ticked rows join an existing group
   PATCH  /operations/van-groups/{id}  {van_id|pickup_time} ← assign / clear a van · pickup time
   DELETE /operations/van-groups/{id}                     ← disband (204)

   Server first: every write goes through O.queue, and local bookings change only from the
   group the server answered with. A refused write (409/400) shows its code and changes nothing.
   Warnings on an answer (van_in_other_group) are an info toast, not a failure.

   Split van rows (Q40, 2026-10-18): the server's van_parts are the truth. 40-ops-bookings.js builds legacy's ops.vanSplits from
   them (each split carries opsIdx, the server's part idx). A ticked `bkId@i` row joins a group as {trip_id, idx: opsIdx}.
   The Split dialog is legacy's; its Apply sends POST /operations/trip-ops/{trip_id}/van-split {ad,chd,inf,foc}, and
   bookingV2VanUnsplit sends POST .../van-unsplit. The browser no longer builds or heals splits in ops mode
   (bookingV2SyncAltPickupSplits, bookingV2HealAltSplits, bookingV2HealSplitPax, bookingV2HealOvnLegs do nothing): the server does it on every booking write.
   Pickup order, return van, auto-assign, clear route and the group drag order are wired below. Return vans on a
   split trip are saved per part through `/operations/trip-ops/:trip_id`.
   Legacy mode (!O.enabled()): every wrapped function delegates to the original.

   Group identity: date | routeId | number. Server group ids are kept in memory per that key.
   Client booking ids stay as they are; opsId is used only on the wire.
   Classic script · loads after 08-app.js and js/booking/*.js, before 90-ops-boot.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var BASE = '/operations/van-groups';
  var CLOSED = ['cancelled', 'cancelled_weather', 'rejected'];
  var serverIds = {};     // 'date|routeId|number' -> server group id
  var groupMembers = {};  // server group id -> members as the server lists them (pickup order)
  var groupOrderMap = {}; // 'date::routeId::zone' -> group numbers in the order staff dragged them (display_order)
  var orderVersions = {}; // 'date::routeId::zone' -> the server's order_versions[zone] last read (§targetedWrites: sent back by PUT …/order)
  var groupInfo = {};     // server group id -> {date, routeId, number, vanId} · read by 35-ops-van-jobs.js
  var originals = {};
  var WRAPPED = ['bookingV2VanGroupSetVan', 'bookingV2AssignVan', 'bookingV2VanGroupSetTime', 'bookingV2VanGroupDisband',
    'bookingV2VanGroupSelected', 'bookingV2VanGroupSave', 'bookingV2VanGroupClearSeq', 'bookingV2VanGroupSetReturn',
    'bookingV2AssignVanReturn', 'bookingV2AssignVanReturnSplit', 'bookingV2SetSplitPickTime', 'bookingV2SetReturnSameVan', 'bookingV2VanSplit',
    'bookingV2VanUnsplit', 'bookingV2VanClearRoute', 'bookingV2VanAutoAssign', 'bookingV2VanGroupHeal',
    'bookingV2GrpOrderAll', 'bookingV2GrpOrderGet', 'bookingV2GrpOrderSet',
    'bookingV2SplitApply', 'bookingV2SyncAltPickupSplits', 'bookingV2HealAltSplits', 'bookingV2HealSplitPax', 'bookingV2HealOvnLegs',
    'bookingV2UpgVanApply', 'bookingV2VanUpgUndo', 'bkUpgVanMoveStops', 'bkVanAuditScan'];
  WRAPPED.forEach(function(n){ if(typeof window[n] === 'function') originals[n] = window[n]; });

  function wrap(name, opsFn){
    var orig = originals[name];
    window[name] = function(){
      if(!O.enabled()) return orig ? orig.apply(this, arguments) : undefined;
      return opsFn.apply(this, arguments);
    };
  }

  function keyOf(date, routeId, num){ return date + '|' + routeId + '|' + num; }
  function serverIdOf(date, routeId, num){ return num ? (serverIds[keyOf(date, routeId, num)] || null) : null; }
  function enc(x){ return encodeURIComponent(x); }
  function failCode(e){ return (e && (e.code || e.status)) || 'error'; }
  /* w6: not while another screen is on show - bookingV2RenderTab2 runs bkOvnHealSpans, which re-created a nightly charter cell just removed in Boat Operation before its DELETE was sent */
  function redraw(){ var v = ''; try{ v = O.activeView ? O.activeView() : ''; }catch(_){} if(v && v !== 'booking') return; if(typeof bookingV2RenderKeep === 'function') bookingV2RenderKeep(); }

  function refuse(title, sub){
    O.toast({ kind: 'error', title: title, status: 'REFUSED', sub: sub || '', dur: 7000 });
    return null;
  }
  function warn(g){
    ((g && g.warnings) || []).forEach(function(w){
      O.toast({ kind: 'neutral', title: 'Van is on another round', status: 'INFO', sub: (w && (w.message || w.code)) || '', dur: 8000 });
    });
  }

  /* ── local booking helpers ── */
  function allBookings(){ return (typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS)) ? SB_BOOKINGS : []; }
  function byOpsId(opsId){ return allBookings().find(function(b){ return b && b.opsId === opsId; }) || null; }
  function byClientId(id){ return allBookings().find(function(b){ return b && b.id === id; }) || null; }
  function isClosed(b){ return CLOSED.indexOf(b.status) >= 0; }
  function zoneOf(b, t){
    if(t.bookingMode === 'charter') return '__CHARTER__';
    return (typeof bookingV2EffZone === 'function') ? (bookingV2EffZone(b, t) || '') : (t.zone || b.pickupZone || '');
  }
  function tripOn(b, date, routeId, zone){
    return (b.trips || []).find(function(t){
      return t && (t.date || '') === date && (t.routeId || '') === routeId && zoneOf(b, t) === zone;
    }) || null;
  }
  function routeOn(b, date, routeId){
    return (b.trips || []).some(function(t){ return t && (t.date || '') === date && (t.routeId || '') === routeId; });
  }
  function clearVan(o, keepTime){
    o.vanGroup = 0; o.vanId = null; o.vanReturnId = null; delete o.vanSeq;
    if(!keepTime) o.pickupTimeFinal = '';
  }

  /* split parts · ops.vanSplits is built from the server's van_parts (40-ops-bookings.js); a part's server idx is opsIdx,
     which may differ from its array position (a part with no opsIdx is a local one: its position is the best guess) */
  function splitsOf(b, date){
    var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, date) : b.ops) || {};
    return Array.isArray(o.vanSplits) && o.vanSplits.length ? o.vanSplits : null;
  }
  function idxOfSplit(sp, pos){ return sp && sp.opsIdx != null ? +sp.opsIdx : +pos || 0; }
  function splitByIdx(list, idx){
    for(var i = 0; i < list.length; i++) if(list[i] && idxOfSplit(list[i], i) === +idx) return list[i];
    return null;
  }

  /* the bookings in one group on this route, day and zone · a booking with split parts in the group comes with those parts */
  function groupRows(date, routeId, zone, num){
    var rows = [];
    allBookings().forEach(function(b){
      if(!b || !tripOn(b, date, routeId, zone)) return;
      var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, date) : b.ops) || {};
      var sps = splitsOf(b, date), parts = [];
      if(sps) sps.forEach(function(s, i){ if(s && +s.vanGroup === num) parts.push(idxOfSplit(s, i)); });
      if(parts.length) rows.push({ b: b, split: true, idxs: parts });
      else if(!sps && +o.vanGroup === num) rows.push({ b: b, split: false });
    });
    return rows;
  }

  /* one booking (or one split part of it, by server idx) as a server member · {member} or {error} */
  function memberOf(b, date, routeId, zone, idx){
    if(isClosed(b)) return { error: 'Cancelled bookings cannot be grouped' };
    if(b.pickupSelf === true) return { error: 'Self-arrive bookings cannot be grouped on operation-backend' };
    if(!zone || zone === 'NoTransfer' || zone === 'NT') return { error: 'NoTransfer bookings cannot be grouped on operation-backend' };
    var t = tripOn(b, date, routeId, zone);
    if(!t || !b.opsId) return { error: 'Booking is not saved to operation-backend yet' };
    if(!t.opsTripId) return { error: 'Trip is not saved to operation-backend yet' };
    return { member: { trip_id: t.opsTripId, idx: +idx || 0 } };
  }

  /* members for a group's rows · cancelled rows take no part · {members, bks} or {error} */
  function planMembers(rows, date, routeId, zone){
    var members = [], bks = [];
    for(var i = 0; i < rows.length; i++){
      if(isClosed(rows[i].b)) continue;
      var idxs = rows[i].split ? rows[i].idxs : [0];
      for(var k = 0; k < idxs.length; k++){
        var m = memberOf(rows[i].b, date, routeId, zone, idxs[k]);
        if(m.error) return { error: m.error };
        members.push(m.member); bks.push(rows[i].b);
      }
    }
    return { members: members, bks: bks };
  }

  /* put the server's group onto the local bookings of that route and day */
  function applyGroup(date, routeId, g){
    if(!g || g.number == null) return;
    var num = +g.number;
    serverIds[keyOf(date, routeId, num)] = g.id;
    groupInfo[g.id] = { date: date, routeId: routeId, number: num, vanId: g.van_id || null, stopSeats: +g.stop_seats || 0, stopSeatsRet: g.stop_seats_return != null ? (+g.stop_seats_return || 0) : null };   // w5c: stop_seats = the guides riding along (outbound), the server's count
    var listed = {};
    (g.members || []).forEach(function(m){ if(m) listed[m.booking_id + '#' + (+m.idx || 0)] = true; });
    allBookings().forEach(function(b){
      if(!b || !b.opsId || !routeOn(b, date, routeId)) return;
      var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, date) : b.ops) || {};
      if(+o.vanGroup === num && !listed[b.opsId + '#0']) clearVan(o, true);
      var sps = splitsOf(b, date);
      if(sps) sps.forEach(function(s, i){ if(s && +s.vanGroup === num && !listed[b.opsId + '#' + idxOfSplit(s, i)]) clearVan(s, true); });
    });
    (g.members || []).forEach(function(m){
      if(!m) return;
      var idx = +m.idx || 0;
      var b = byOpsId(m.booking_id);
      if(!b || !routeOn(b, date, routeId)) return;
      var sps = splitsOf(b, date), sp = sps ? splitByIdx(sps, idx) : null;
      if(sp){
        sp.vanGroup = num; sp.vanId = g.van_id || null; sp.vanSeq = +m.sequence || 0;
        sp.vanReturnId = m.return_van_id || g.return_van_id || null;
      }
      if(idx !== 0) return;
      var o = bkOpsFor(b, date);
      o.vanGroup = num;
      o.vanId = g.van_id || null;
      o.vanSeq = +m.sequence || 0;
      o.vanReturnId = m.return_van_id || g.return_van_id || null;   // the part's own return van, else the group's (PATCH van-groups return_van_id sets the group's)
      o.pickupTimeFinal = memberPickup(o.pickupTimeFinal, m, g);
    });
  }
  /* §vanPickFinal (2026-11-24) · the final pickup is the booking's own (its read carries pickup_time_final, Naiyang Beach
     Hotel 05:00). Only a time the dispatcher set for the whole van (the group's pickup_time, which the server also writes as
     every member's final) replaces it; a window or "at pier" text that starts with that time is kept whole. Taking the
     group's empty time used to wipe the booking's own final, and the check-in pages fell back to the area window
     (04:40-04:50); a member's pickup_time is not used, since with no final it is the trip's start (07:15 for 07:15-07:30). */
  function memberPickup(cur, m, g){
    // §pickupWindowWhole (migration 606): the group's window as legacy's text, '07:15-07:30' or 'Before 08:30 at pier'
    var t = g ? (O.pickupText ? O.pickupText(g.pickup_time, g.pickup_time_end, g.pickup_at_pier) : (g.pickup_time || '')) : '';
    cur = String(cur || '');
    if(!t) return cur;
    return cur.indexOf(t) === 0 ? cur : t;
  }

  /* GET the day's groups and replace the route's van fields with them · no write */
  function fetchDay(date, routeId){
    return O.get(BASE, { service_date: date, route_id: routeId }).then(function(j){ return applyRouteGroups(date, routeId, (j && j.groups) || [], j && j.order_versions); });
  }
  /* the route's groups as the server answered them (per route, or one route of the day read below) onto the local bookings */
  function applyRouteGroups(date, routeId, groups, versions){
      var prefix = date + '|' + routeId + '|';
      Object.keys(serverIds).forEach(function(k){ if(k.indexOf(prefix) === 0) delete serverIds[k]; });
      allBookings().forEach(function(b){
        if(!b || !routeOn(b, date, routeId)) return;
        clearVan(bkOpsRead(b, date) || {}, true);    // §vanPickFinal · the final pickup is the booking's (its read carries it), not the group's: a booking in no group keeps it
        var sps = splitsOf(b, date);   // the parts: group, van and order come back with the groups; a part's own return van stays as the booking read gave it
        if(sps) sps.forEach(function(s){ if(s){ var rv = s.vanReturnId; clearVan(s, true); s.vanReturnId = rv || null; } });
      });
      groups.forEach(function(g){ applyGroup(date, routeId, g); groupMembers[g.id] = g.members || []; });
      /* display_order: the zone's dragged groups, in order; the rest follow by number (client side, as legacy) */
      Object.keys(groupOrderMap).forEach(function(k){ if(k.indexOf(date + '::' + routeId + '::') === 0) delete groupOrderMap[k]; });
      Object.keys(orderVersions).forEach(function(k){ if(k.indexOf(date + '::' + routeId + '::') === 0) delete orderVersions[k]; });
      Object.keys(versions || {}).forEach(function(z){ orderVersions[date + '::' + routeId + '::' + z] = +versions[z]; });
      groups.filter(function(g){ return g.display_order != null; })
        .sort(function(a, b){ return a.display_order - b.display_order; })
        .forEach(function(g){ var k = date + '::' + routeId + '::' + g.zone; (groupOrderMap[k] = groupOrderMap[k] || []).push(+g.number); });

      return groups;
  }

  /* loader · queued behind any write still in flight, so it reads what was just saved */
  function load(date, routeId){
    if(!O.enabled()) return Promise.resolve(null);
    return (O.queueRead || O.queue)(function(){ return fetchDay(date, routeId); }).catch(function(e){
      try{ console.warn('[ops] van groups did not load · local van fields kept · ' + (e && e.message)); }catch(_){}
      return null;
    });
  }

  /* one van write for a group: PATCH when the server has the group, else POST it with its members */
  function saveVan(date, routeId, zone, num, members, van){
    var sid = serverIdOf(date, routeId, num);
    var body = null;
    if(!sid){
      body = { service_date: date, route_id: routeId, zone: zone, members: members };
      if(van) body.van_id = van;
    }
    return O.queue(function(){
      return sid ? O.patch(BASE + '/' + enc(sid), { van_id: van || null }) : O.post(BASE, body);
    }).then(function(g){
      applyGroup(date, routeId, g); warn(g); redraw();
      return g;
    }, function(e){
      O.fail('Van not assigned · ' + failCode(e), e);
      return null;
    });
  }

  /* §vanKeep (2026-10-14) · the booking API carries no van fields: they come from the groups above
     (applyGroup). A booking refresh rebuilds bk.ops and each trip's ops from the booking API, so a
     refresh that landed after the groups blanked the day's vans (Van Jobs showed 0 jobs on a day the
     server had 6). take() reads them off a booking before the merge, put() writes them back after,
     onto the same service day only, and never over a value the fresh copy does carry. */
  var VAN_KEYS = ['vanGroup', 'vanId', 'vanSeq', 'vanReturnId'];
  function vanFields(o){
    if(!o || !(+o.vanGroup > 0 || o.vanId)) return null;
    var out = {};
    VAN_KEYS.forEach(function(k){ if(o[k] !== undefined) out[k] = o[k]; });
    return out;
  }
  function firstDate(b){
    var ds = (b.trips || []).map(function(t){ return t && t.date; }).filter(Boolean).sort();
    return ds[0] || '';
  }
  function take(b){
    if(!b) return null;
    var kept = { first: firstDate(b), ops: vanFields(b.ops), trips: {} }, any = !!kept.ops;
    (b.trips || []).forEach(function(t){
      var f = t && t.date !== kept.first ? vanFields(t.ops) : null;
      if(f){ kept.trips[t.date] = f; any = true; }
    });
    return any ? kept : null;
  }
  function putFields(o, f){ Object.keys(f).forEach(function(k){ if(o[k] === undefined) o[k] = f[k]; }); }
  function put(b, kept){
    if(!b || !kept) return;
    if(kept.ops && firstDate(b) === kept.first) putFields(b.ops = b.ops || {}, kept.ops);
    (b.trips || []).forEach(function(t){
      if(t && t.date !== kept.first && kept.trips[t.date]) putFields(t.ops = t.ops || {}, kept.trips[t.date]);
    });
  }

  /* ── loader ── */
  O.vans = { load: load, serverIdOf: serverIdOf, groupInfo: function(id){ return groupInfo[id] || null; }, take: take, put: put };

  /* ── writes ── */
  wrap('bookingV2VanGroupSetVan', function(date, routeId, zone, gid, vanId){
    var num = +gid;
    if(!num) return refuse('Van not assigned', 'No group selected');
    var rows = groupRows(date, routeId, zone, num);
    var plan = planMembers(rows, date, routeId, zone);
    if(plan.error) return refuse('Van not assigned', plan.error);
    if(!plan.members.length && !serverIdOf(date, routeId, num)) return null;
    return saveVan(date, routeId, zone, num, plan.members, vanId || null);
  });

  // a booking with a group → its group's van (the server holds the van per group) · no group → a group of its own
  wrap('bookingV2AssignVan', function(bkId, vanId, date, part){   // part = position of a split part (§btoSplit); none = the main part
    var b = byClientId(bkId); if(!b) return null;
    var d = date || ((b.trips || [])[0] || {}).date || '';
    var t = (b.trips || []).find(function(x){ return x && (x.date || '') === d; });
    if(!t) return refuse('Van not assigned', 'Booking has no trip on ' + d);
    var routeId = t.routeId, zone = zoneOf(b, t);
    var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, d) : b.ops) || {};
    var sps = splitsOf(b, d);
    var pi = +part || 0;
    if(pi && !(sps && sps[pi])) return refuse('Van not assigned', 'This split part no longer exists · reload the day');
    var num = sps ? (+(sps[pi] || {}).vanGroup || 0) : (+o.vanGroup || 0);   // a split booking: that part's group
    if(num){
      var plan = planMembers(groupRows(d, routeId, zone, num), d, routeId, zone);
      if(plan.error) return refuse('Van not assigned', plan.error);
      return saveVan(d, routeId, zone, num, plan.members, vanId || null);
    }
    var m = memberOf(b, d, routeId, zone, sps ? idxOfSplit(sps[pi], pi) : 0);
    if(m.error) return refuse('Van not assigned', m.error);
    if(!vanId) return null;
    return saveVan(d, routeId, zone, 0, [m.member], vanId);
  });

  /* §pickupTyped (2026-11-24) · the van's and a split part's time boxes are legacy text inputs wired to oninput, so this
     runs on every keystroke. Only a whole pickup is written: a time ('7:30', '08.00 a.m.' → HH:MM), a window
     ('07:15-07:30') or a pier deadline ('Before 08:30 at pier'), kept whole as legacy keeps the text (§pickupWindowWhole,
     operation-backend migration 606). A half-typed '07:', '07:15-0' or 'Before 08' is not sent (null). */
  function typedWindow(val){
    var w = O.pickupWindow ? O.pickupWindow(val) : null;
    if(!w) return null;
    return { start: w.pickupTime || null, end: w.pickupTimeEnd || null, pier: !!w.pickupAtPier };
  }
  /* The typed text as the server's three fields, named for the endpoint (pickup_time… on a group, pick_time… on a part). */
  function windowBody(w, prefix){
    var b = {}; b[prefix] = w.start; b[prefix + '_end'] = w.end; b[prefix === 'pick_time' ? 'pick_at_pier' : 'pickup_at_pier'] = w.pier;
    return b;
  }
  wrap('bookingV2VanGroupSetTime', function(date, routeId, zone, gid, val){
    var num = +gid;
    var sid = serverIdOf(date, routeId, num);
    if(!sid) return refuse('Pickup time not saved', 'The van group is not on operation-backend yet · reload the day');
    var w = typedWindow(val);
    if(w === null) return null;
    return O.queue(function(){ return O.patch(BASE + '/' + enc(sid), windowBody(w, 'pickup_time')); }).then(function(g){
      applyGroup(date, routeId, g); warn(g);
      return g;
    }, function(e){
      O.fail('Pickup time not saved · ' + failCode(e), e);
      return null;
    });
  });

  /* §upgVan · whole-van upgrade. POST /operations/van-groups/{id}/upgrade and .../upgrade/undo: the server moves the
     group's bookings and stops together (bkUpgVanMoveStops does nothing in ops). go !== true is legacy's form check + confirm view. */
  wrap('bookingV2UpgVanApply', function(go){
    if(go !== true) return originals.bookingV2UpgVanApply.apply(this, arguments);
    var U = window._bkUpgVan; if(!U) return null;
    var sid = serverIdOf(U.date, U.from, U.gid);
    if(!sid) return O.fail('Upgrade refused', new Error('van group has no server id'));
    var pick = String(U.pick || '').trim(), pickChanged = (pick !== String(U.pick0 || '').trim());
    var body = { to_route_id: U.to, reason: String(U.reason || '').trim(),
      charge: Math.max(0, Math.round((parseFloat(String(U.charge).replace(/[^0-9.]/g, '')) || 0) * 100) / 100) };
    // a typed '7:30' / '08.00 a.m.' goes as HH:MM; anything else goes as typed, and the server's refusal says why
    // a typed time, window or pier deadline goes as the three fields; anything else goes as typed, and the server's refusal says why
    if(pickChanged){ var pk = typedWindow(pick); if(pk === null) body.pickup_time = pick; else { var wb = windowBody(pk, 'pickup_time'); Object.keys(wb).forEach(function(k){ body[k] = wb[k]; }); } }
    return O.queue(function(){ return O.post(BASE + '/' + enc(sid) + '/upgrade', body); }).then(function(){
      if(typeof bookingV2UpgVanClose === 'function') bookingV2UpgVanClose();
      return refreshUpgDay(U.date, U.from, U.to);
    }, function(e){ O.fail('Upgrade refused · ' + failCode(e), e); return null; });
  });
  /* §upgUndoUi (sync 11-19) · legacy's app dialogs (bkUpgUndoBlocked, bkUpgSheet), not the browser's; the server's
     409 route_closed / not_enough_seats ({needed, free}) opens the same blocked dialog */
  wrap('bookingV2VanUpgUndo', function(date, rid, zone, gid, _ok){
    if(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('operations')) return null;
    var U = (typeof bkUpgVanOf === 'function') ? bkUpgVanOf(date, rid, gid) : null;
    if(!U){ alert('This van group did not come from a whole-van upgrade.'); return null; }
    var sid = serverIdOf(date, rid, +gid);
    if(!sid) return O.fail('Undo refused', new Error('van group has no server id'));
    var m = bkUpgVanMembers(date, rid, gid), pax = m.reduce(function(s, x){ return s + x.pax; }, 0), uncol = 0, col = 0;
    var from = U.from, fromNm = bkUpgRouteName(from), toNm = bkUpgRouteName(rid);
    var blocked = function(al, n){
      if(typeof bkUpgUndoBlocked === 'function') bkUpgUndoBlocked({ al: al, fromNm: fromNm, toNm: toNm, toRid: rid, fromRid: from, pax: n != null ? n : pax, n: m.length, date: date });
      else alert('Cannot undo: ' + fromNm + (al ? ' has not enough free seats' : ' is not running') + ' on ' + date + '.');
      return null;
    };
    if(typeof bookingV2IsRouteOpenOn === 'function' && !bookingV2IsRouteOpenOn(from, date)) return blocked(null);
    var al = (typeof getAllotment === 'function') ? getAllotment(from, date, null) : null;
    if(al && al.hasAllotment && pax > al.seatsAvailable) return blocked(al);
    m.forEach(function(x){ var u = x.t.upg; var it = (u && u.upgId && Array.isArray(x.b.upgrades)) ? x.b.upgrades.find(function(y){ return y.id === u.upgId; }) : null;
      if(it){ if(it.collected) col += (+it.sellPrice || 0); else uncol += (+it.sellPrice || 0); } });
    if(!_ok && typeof bkUpgSheet === 'function'){
      var _T = function(x){ return (typeof laT === 'function') ? laT(x) : x; }, rw = [];
      if(uncol) rw.push([_T('ค่า Upgrade'), '<span style="color:#7A4A00">&#3647;' + uncol.toLocaleString() + '</span> ' + _T('ยังไม่เก็บ · จะถูกลบออก')]);
      if(col) rw.push([_T('เก็บแล้ว'), '&#3647;' + col.toLocaleString() + ' ' + _T('คงไว้ในบุคกิ้ง')]);
      bkUpgSheet({ mode: 'ask', title: _T('ย้ายทั้งคันกลับโปรแกรมเดิม?'), toNm: toNm, fromNm: fromNm, toRid: rid, fromRid: from, whoSub: m.length + ' booking · ' + pax + ' pax', pax: pax, date: date, rows: rw,
        tip: _T('ย้ายกลับแล้วเรือที่จัดไว้จะถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมเดิม'), okLabel: _T('ยืนยันยกเลิกทั้งคัน'),
        onYes: function(){ window.bookingV2VanUpgUndo(date, rid, zone, gid, true); } });
      return null;
    }
    return O.queue(function(){ return O.post(BASE + '/' + enc(sid) + '/upgrade/undo', {}); }).then(function(){
      return refreshUpgDay(date, from, rid);
    }, function(e){
      var bd = (e && e.body) || {};
      if(e && e.status === 409 && e.code === 'route_closed') return blocked(null);
      if(e && e.status === 409 && e.code === 'not_enough_seats') return blocked({ hasAllotment: true, seatsAvailable: Math.max(0, +bd.free || 0) }, +bd.needed || pax);
      O.fail('Undo refused · ' + failCode(e), e); return null;
    });
  });
  wrap('bkUpgVanMoveStops', function(){ return 0; });
  function refreshUpgDay(date, from, to){
    var re = (O.bookings && typeof O.bookings.refreshDay === 'function') ? O.bookings.refreshDay(date) : null;
    return Promise.resolve(re).then(function(){ return load(date, from); }).then(function(){ return load(date, to); }).then(function(){ redraw(); return true; });
  }

  wrap('bookingV2VanGroupDisband', function(date, routeId, zone, gid){
    var num = +gid;
    var sid = serverIdOf(date, routeId, num);
    if(!sid) return refuse('Disband not done', 'The van group is not on operation-backend yet · reload the day');
    var rows = groupRows(date, routeId, zone, num);
    return O.queue(function(){ return O.del(BASE + '/' + enc(sid)); }).then(function(){
      delete serverIds[keyOf(date, routeId, num)];
      rows.forEach(function(r){
        if(!r.split){ clearVan(bkOpsRead(r.b, date) || {}, true); return; }
        (splitsOf(r.b, date) || []).forEach(function(s){ if(s && +s.vanGroup === num) clearVan(s, true); });
        var o = bkOpsRead(r.b, date) || {}; if(+o.vanGroup === num) clearVan(o, true);
      });
      redraw();
      return true;
    }, function(e){
      O.fail('Disband not done · ' + failCode(e), e);
      return null;
    });
  });

  // ticked rows → one group (or into an existing group of the server) · members only, in tick order
  wrap('bookingV2VanGroupSelected', function(date, routeId, zone, groupId, selfArrive){
    var sel = window._bkV2VanSel || {};
    var keys = Object.keys(sel).filter(function(k){ return sel[k]; });
    if(!keys.length) return null;
    /* §selfAsk (sync 11-19) · a booking ticked "ลูกค้ามาเอง" asks first, in legacy's words (bookingV2VanGroupSelected):
       this van takes them back only, or untick so the van picks them up. The server needs the answer
       (409 self_arrive_ticked otherwise): self_arrive "return_only" or "clear" (it writes legacy's history line).
       Cancel sends nothing. */
    if(!selfArrive && typeof laAskSheet === 'function'){
      var sf = [];
      keys.forEach(function(k){ var b = byClientId(String(k).split('@')[0]); if(b && b.pickupSelf && sf.indexOf(b) < 0 && tripOn(b, date, routeId, zone)) sf.push(b); });
      if(sf.length){
        var nm = sf.map(function(b){ var h = (b.hotelName || '').trim(); return '• ' + (b.leadPax || '-') + ' (' + (b.voucherRef || b.id) + ')' + (h ? (' · ' + h) : ''); }).join('\n');
        laAskSheet({ title: 'มีลูกค้าติ๊ก "มาเอง" ' + sf.length + ' ราย',
          body: nm + '\n\nขาไปลูกค้ามาเองที่ท่าเรือ รถจะไม่ไปรับ และไม่ขึ้นในใบงานรถขาไป\nจับเข้ากรุ๊ปนี้ = ใช้รถคันนี้ส่งกลับอย่างเดียว\n\nถ้าต้องให้รถไปรับที่โรงแรมด้วย เลือก "เอาติ๊กออก"',
          okLabel: 'ส่งกลับอย่างเดียว', color: '#5B289A', noLabel: 'เอาติ๊กออก · ให้รถไปรับ', cancelLabel: 'ยกเลิก ไม่จับกรุ๊ป',
          onYes: function(){ window.bookingV2VanGroupSelected(date, routeId, zone, groupId, 'return_only'); },
          onNo: function(){ window.bookingV2VanGroupSelected(date, routeId, zone, groupId, 'clear'); } });
        return null;
      }
    }
    var selfBody = (selfArrive === 'return_only' || selfArrive === 'clear') ? { self_arrive: selfArrive } : {};
    var ordered = keys.slice().sort(function(a, b){ return (sel[a] || 0) - (sel[b] || 0); });
    var members = [];
    for(var i = 0; i < ordered.length; i++){
      var kp = String(ordered[i]).split('@');   // 'bkId' or 'bkId@i' (i = position of the split part)
      var b = byClientId(kp[0]);
      if(!b || !tripOn(b, date, routeId, zone)) return refuse('Group not created', 'Tick rows of one zone and one route, then group them');
      var idx = 0;
      if(kp.length > 1){
        var sps = splitsOf(b, date), sp = sps ? sps[+kp[1]] : null;
        if(!sp) return refuse('Group not created', 'This split part no longer exists · reload the day');
        idx = idxOfSplit(sp, +kp[1]);
      }
      var m = memberOf(b, date, routeId, zone, idx);
      if(m.error) return refuse('Group not created', m.error);
      members.push(m.member);
    }
    var num = (groupId === 'new') ? 0 : +groupId;
    var sid = serverIdOf(date, routeId, num);
    return O.queue(function(){
      var p = sid
        ? O.post(BASE + '/' + enc(sid) + '/members', Object.assign({ members: members }, selfBody))
        : O.post(BASE, Object.assign({ service_date: date, route_id: routeId, zone: zone, members: members }, selfBody));
      return p.then(function(g){
        /* "clear" unticked them on the server, which wrote the history: the screen follows */
        if(selfBody.self_arrive === 'clear') keys.forEach(function(k){ var b = byClientId(String(k).split('@')[0]); if(b) b.pickupSelf = false; });
        applyGroup(date, routeId, g); warn(g);
        // members may have moved out of other groups on the server · re-read the day
        return fetchDay(date, routeId).catch(function(e){
          try{ console.warn('[ops] van groups re-read failed · ' + (e && e.message)); }catch(_){}
        }).then(function(){ return g; });
      });
    }).then(function(g){
      ordered.forEach(function(k){ delete window._bkV2VanSel[k]; });
      redraw();
      return g;
    }, function(e){
      O.fail('Group not created · ' + failCode(e), e);
      return null;
    });
  });

  /* ── commands on a whole group or route-day · each asks the server, then reads the day again ── */
  function dayCmd(title, date, routeId, send){
    return O.queue(function(){ return send().then(function(){ return fetchDay(date, routeId); }); }).then(function(){
      redraw();
    }, function(e){
      O.fail(title + ' · ' + failCode(e), e);
      redraw();
      return null;
    });
  }
  function groupSid(title, date, routeId, gid){
    var sid = serverIdOf(date, routeId, +gid);
    if(!sid) refuse(title, 'This group is not on operation-backend yet');
    return sid;
  }
  wrap('bookingV2VanAutoAssign', function(date, routeId){
    return dayCmd('Auto-assign not done', date, routeId, function(){
      return O.post('/operations/van-days/' + enc(date) + '/auto-assign', { route_id: routeId }).then(function(r){
        /* §autoAssignToast (Q34b) · the server answers {assigned:[{group_id, number, van_id, pax, second_round, over_capacity}], groups:[the day's groups]}
           and has no "unassigned" list. Groups left without a van are counted from its own groups: a transfer group
           (not self-arrive, not charter) with riders and no van_id. */
        var list = (r && Array.isArray(r.assigned)) ? r.assigned : [];
        var n = list.length;
        var over = list.filter(function(x){ return x && x.over_capacity; }).length;
        var second = list.filter(function(x){ return x && x.second_round; }).length;
        var un = ((r && Array.isArray(r.groups)) ? r.groups : []).filter(function(g){
          return g && !g.van_id && g.zone !== 'NoTransfer' && g.zone !== 'NT' && g.zone !== '__CHARTER__' && (+g.pax || 0) > 0;
        }).length;
        var sub = [];
        if(un) sub.push(un + ' still without a van');
        if(over) sub.push(over + ' over the seats of the van');
        if(second) sub.push(second + ' on a van that runs another group (second round)');
        O.toast({ kind: (un || over) ? 'error' : 'neutral', title: 'Auto-assign: ' + n + ' group(s) got a van', status: un ? 'PARTIAL' : over ? 'CHECK' : 'DONE', sub: sub.join(' · '), dur: 6000 });
      });
    });
  });
  wrap('bookingV2VanClearRoute', function(date, routeId){
    var rows = (typeof baSeatBookingsForRoute === 'function') ? baSeatBookingsForRoute(date, routeId).filter(function(r){
      var o = bkOpsRead(r.b, date) || {}; return o.vanId; }) : [];
    if(!rows.length) return null;
    if(!confirm('Clear van assignments for this program on ' + date + '? (' + rows.length + ' booking(s))')) return null;
    return dayCmd('Vans not cleared', date, routeId, function(){ return O.post(BASE + '/clear', { service_date: date, route_id: routeId }); });
  });
  wrap('bookingV2VanGroupSetReturn', function(date, routeId, zone, gid, vanId){
    var sid = groupSid('Return van not set', date, routeId, gid); if(!sid) return null;
    return dayCmd('Return van not set', date, routeId, function(){ return O.patch(BASE + '/' + enc(sid), { return_van_id: vanId || null }); });
  });
  wrap('bookingV2VanGroupClearSeq', function(date, routeId, zone, gid){
    var sid = groupSid('Pickup order not cleared', date, routeId, gid); if(!sid) return null;
    return dayCmd('Pickup order not cleared', date, routeId, function(){ return O.call('PUT', BASE + '/' + enc(sid) + '/order', { clear: true }); });
  });
  /* the rows ticked in the group, in tick order, take places 1..k; the group's other members follow in the order they had */
  wrap('bookingV2VanGroupSave', function(date){
    var sel = window._bkV2VanSel || {};
    var keys = Object.keys(sel).filter(function(k){ return sel[k]; });
    if(!keys.length) return null;   // nothing ticked: legacy only persisted, and ops mode persists nothing locally
    keys.sort(function(a, b){ return (sel[a] || 0) - (sel[b] || 0); });
    var perGroup = {}, routeOf = {}, bad = null;
    keys.forEach(function(key){
      var p = String(key).split('@'), b = byClientId(p[0]);
      if(!b) return;
      var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, date) : b.ops) || {};
      var t = tripOpsOf(b, date);
      var num = +o.vanGroup || 0, idx = 0;
      if(p.length > 1){
        var sps = splitsOf(b, date), sp = sps ? sps[+p[1]] : null;
        if(!sp){ bad = 'This split part no longer exists · reload the day'; return; }
        num = +sp.vanGroup || 0; idx = idxOfSplit(sp, +p[1]);
      }
      if(!num || !t){ bad = 'Pick the rows of a van group that is saved to operation-backend'; return; }
      (perGroup[num] = perGroup[num] || []).push({ trip_id: t.opsTripId, idx: idx });
      routeOf[num] = t.routeId;
    });
    if(bad) return refuse('Pickup order not saved', bad);
    var jobs = Object.keys(perGroup).map(function(n){
      var sid = serverIdOf(date, routeOf[n], +n);
      if(!sid) return null;
      var seen = {};
      perGroup[n].forEach(function(r){ seen[r.trip_id + '#' + r.idx] = true; });
      var rest = (groupMembers[sid] || []).filter(function(m){ return !seen[m.trip_id + '#' + m.idx]; }).map(function(m){ return { trip_id: m.trip_id, idx: +m.idx }; });
      return { routeId: routeOf[n], sid: sid, members: perGroup[n].concat(rest) };
    });
    if(jobs.some(function(j){ return !j; })) return refuse('Pickup order not saved', 'A group here is not on operation-backend yet');
    window._bkV2VanSel = {};
    return O.queue(function(){
      return jobs.reduce(function(p, j){ return p.then(function(){ return O.call('PUT', BASE + '/' + enc(j.sid) + '/order', { members: j.members }); }); }, Promise.resolve())
        .then(function(){ return Promise.all(jobs.map(function(j){ return fetchDay(date, j.routeId); })); });
    }).then(function(){ redraw(); }, function(e){ O.fail('Pickup order not saved · ' + failCode(e), e); redraw(); });
  });

  /* ── group drag order · bookingV2GrpOrderGet/Set/All read and write the groups' display_order ──
     PUT /operations/van-groups/order {service_date, route_id, zone, group_ids | clear:true}. The screen redraws at
     once from the cache; a refused save puts the old order back. */
  function ordKey(date, routeId, zone){ return String(date || '') + '::' + String(routeId || '') + '::' + String(zone || ''); }
  wrap('bookingV2GrpOrderAll', function(){ return groupOrderMap; });
  wrap('bookingV2GrpOrderGet', function(date, routeId, zone){
    var a = groupOrderMap[ordKey(date, routeId, zone)];
    return Array.isArray(a) ? a.slice() : [];
  });
  wrap('bookingV2GrpOrderSet', function(date, routeId, zone, arr){
    if(typeof window.laCanEditArea === 'function' && !window.laCanEditArea('operations')) return false;
    var list = (arr || []).map(Number).filter(function(n){ return n > 0; });
    var ids = list.map(function(n){ return serverIdOf(date, routeId, n); });
    if(ids.some(function(x){ return !x; })){ refuse('Group order not saved', 'A group here is not on operation-backend yet'); return true; }
    var k = ordKey(date, routeId, zone), before = groupOrderMap[k];
    if(list.length) groupOrderMap[k] = list; else delete groupOrderMap[k];
    var body = { service_date: date, route_id: routeId, zone: zone };
    if(list.length) body.group_ids = ids; else body.clear = true;
    if(orderVersions[k] != null) body.version = orderVersions[k];      // §targetedWrites · the zone's order as this screen read it
    O.queue(function(){ return O.call('PUT', BASE + '/order', body); }).then(function(j){
      var v = j && j.order_versions; if(v && v[zone] != null) orderVersions[k] = +v[zone]; else delete orderVersions[k];
    }, function(e){
      if(before) groupOrderMap[k] = before; else delete groupOrderMap[k];
      /* another screen changed this zone's groups or their order since this one read them: read the day again so the saved order shows */
      if(e && e.code === 'stale_version') return fetchDay(date, routeId).catch(function(){}).then(function(){
        O.fail('Group order not saved: it was changed by someone else, the saved order is shown', e); redraw();
      });
      O.fail('Group order not saved · ' + failCode(e), e);
      redraw();
    });
    return true;
  });

  /* ── refused in ops mode: not on operation-backend yet ── */
  /* ── return vans (per booking, legacy design) ──
     A booking's return van is its trip part's return_van_id: PATCH /operations/trip-ops/{trip_id} with van_parts.
     The part keeps its passengers, group and order, which the server reads back from the booking first.
     A split trip (more than one part) is refused here. */
  function tripOpsOf(b, date){
    var t = (b.trips || []).find(function(x){ return x && (x.date || '') === date && x.opsTripId; });
    return t || null;
  }
  function tripPatch(b, date, body, onDone, title){
    title = title || 'Return van not set';
    var t = tripOpsOf(b, date);
    if(!b.opsId || !t) return refuse(title, 'This booking has no operation-backend trip for ' + date);
    var tid = t.opsTripId;
    return O.queue(function(){
      if(body.van_parts === undefined) return O.call('PATCH', '/operations/trip-ops/' + enc(tid), body);
      var changes = {};
      var picks = {};
      body.van_parts.forEach(function(x){
        if(Object.prototype.hasOwnProperty.call(x, 'pick_time')) picks[+x.idx] = { pick_time: x.pick_time, pick_time_end: x.pick_time_end == null ? null : x.pick_time_end, pick_at_pier: !!x.pick_at_pier, pick_text: x.pick_text == null ? null : x.pick_text };
        else changes[+x.idx] = x.return_van_id || null;
      });
      return O.get('/v1/bookings/' + enc(b.opsId)).then(function(bk){
        var trip = ((bk && bk.trips) || []).find(function(x){ return x && x.id === tid; });
        var parts = (trip && trip.operations && trip.operations.van_parts) || [];
        var seen = {};
        var full = parts.map(function(p){
          var idx = +p.idx; seen[idx] = true;
          var row = { idx: idx, ad: p.ad, chd: p.chd, inf: p.inf, foc: p.foc,
            group_id: p.group ? p.group.id : null, sequence: p.sequence == null ? null : p.sequence,
            return_van_id: Object.prototype.hasOwnProperty.call(changes, idx) ? changes[idx] : (p.return_van_id || null) };
          if(Object.prototype.hasOwnProperty.call(picks, idx)){ row.pick_time = picks[idx].pick_time; row.pick_time_end = picks[idx].pick_time_end; row.pick_at_pier = picks[idx].pick_at_pier; row.pick_text = picks[idx].pick_text; }   // only the part being timed; the server refuses a part with no pickup of its own
          return row;
        });
        if(Object.keys(changes).concat(Object.keys(picks)).some(function(idx){ return !seen[idx]; })){ var e = new Error('The selected split part no longer exists'); e.code = 'part_missing'; throw e; }
        /* §targetedWrites · the list replaces the trip's parts whole: it goes with the version of the parts it was built from */
        var body2 = { van_parts: full };
        if(trip && trip.operations && trip.operations.van_parts_version != null) body2.van_parts_version = trip.operations.van_parts_version;
        /* §retSepVan (2026-11-30) · owner: "ไม่สามารถจัดรถขากลับแยกได้" · a trip marked "กลับคันเดิม ✓" (return_same_van) refused every
           return van with 400 "Send return_same_van or a return_van_id, not both": the server checks the van against the trip's saved flag.
           Picking a return van replaces "กลับคันเดิม" (legacy bookingV2AssignVanReturn did the same locally), so the flag goes off in the same write. */
        if(Object.keys(changes).some(function(idx){ return !!changes[idx]; })) body2.return_same_van = false;
        return O.call('PATCH', '/operations/trip-ops/' + enc(tid), body2);
      });
    }).then(function(j){ onDone(j); redraw(); return j; }, function(e){
      if(e && e.code === 'part_missing') return refuse(title, e.message);
      /* the parts changed between the read and the write (another screen): read the booking and the day again, then say so */
      if(e && e.code === 'stale_version'){
        var re = (O.bookings && typeof O.bookings.reload === 'function') ? O.bookings.reload(b.id) : Promise.resolve(null);
        return Promise.resolve(re).then(function(){ var t2 = tripOpsOf(b, date); return t2 ? fetchDay(date, t2.routeId) : null; }).catch(function(){}).then(function(){
          O.fail(title + ': the van parts were changed by someone else, the saved ones are shown', e); redraw(); return null;
        });
      }
      O.fail(title + ' · ' + failCode(e), e);
      return null;
    });
  }
  wrap('bookingV2AssignVanReturn', function(bkId, vanId, date){
    var b = byClientId(bkId); if(!b) return null;
    if(isClosed(b)) return refuse('Return van not set', 'This booking is ' + b.status);
    var d = date || (b.trips && b.trips[0] && b.trips[0].date) || '';
    return tripPatch(b, d, { van_parts: [{ idx: 0, return_van_id: vanId || null }] }, function(j){
      var o = bkOpsFor(b, d);
      var p = j && j.trip && j.trip.operations && j.trip.operations.van_parts && j.trip.operations.van_parts[0];
      o.vanReturnId = p ? (p.return_van_id || null) : (vanId || null);
      if(vanId) o.returnSameVan = false;
    });
  });
  wrap('bookingV2AssignVanReturnSplit', function(bkId, ai, vanId, date){
    var b = byClientId(bkId); if(!b) return null;
    if(isClosed(b)) return refuse('Return van not set', 'This booking is ' + b.status);
    var d = date || (b.trips && b.trips[0] && b.trips[0].date) || '';
    var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, d) : b.ops) || {};
    if(!Array.isArray(o.vanSplits) || !o.vanSplits[ai]) return refuse('Return van not set', 'This split part no longer exists');
    var pidx = idxOfSplit(o.vanSplits[ai], ai);
    return tripPatch(b, d, { van_parts: [{ idx: pidx, return_van_id: vanId || null }] }, function(j){
      var parts = j && j.trip && j.trip.operations && j.trip.operations.van_parts || [];
      var p = parts.find(function(x){ return +x.idx === pidx; });
      if(!p) return;
      o.vanSplits[ai].vanReturnId = p.return_van_id || null;
      if(vanId) o.returnSameVan = false;
    });
  });
  // bookingV2SetSplitPickTime (booking/bookingV2SetSplitPickTime.js): the pickup time of a part picked up somewhere of its own.
  // Saved as that part's pick_time through trip-ops van_parts; a part with no pickup of its own takes the trip's final time (legacy).
  wrap('bookingV2SetSplitPickTime', function(bkId, idx, val, date){
    var b = byClientId(bkId); if(!b) return null;
    var d = date || (b.trips && b.trips[0] && b.trips[0].date) || '';
    var o = (typeof bkOpsRead === 'function' ? bkOpsRead(b, d) : b.ops) || {};
    var sp = Array.isArray(o.vanSplits) ? o.vanSplits[+idx] : null;
    if(typeof bkSplitOwnPick === 'function' && !bkSplitOwnPick(sp)) return window.bookingV2SetPickupFinal(bkId, val, date);
    if(isClosed(b)) return refuse('Pickup time not saved', 'This booking is ' + b.status);
    var w = typedWindow(val);          // §pickupTyped: oninput, so only a whole pickup is written, a window kept whole
    if(w === null) return null;
    var pidx = idxOfSplit(sp, idx);
    var row = windowBody(w, 'pick_time'); row.idx = pidx;
    /* §pickupTyped3 (2026-11-25) · the text as typed goes too (pick_text, operation-backend migration 615): legacy prints 08.00 a.m. as typed */
    row.pick_text = String(val == null ? '' : val).trim() || null;
    return tripPatch(b, d, { van_parts: [row] }, function(j){
      var parts = j && j.trip && j.trip.operations && j.trip.operations.van_parts || [];
      var p = parts.find(function(x){ return +x.idx === pidx; });
      var a = p && p.alt;
      if(sp) sp.pickTime = a ? (a.pick_text || O.pickupText(a.pick_time, a.pick_time_end, a.pick_at_pier)) : (row.pick_text || O.pickupText(w.start, w.end, w.pier));
    }, 'Pickup time not saved');
  });
  wrap('bookingV2SetReturnSameVan', function(bkId, val, date){
    var b = byClientId(bkId); if(!b) return null;
    if(isClosed(b)) return refuse('Same van not set', 'This booking is ' + b.status);
    var d = date || (b.trips && b.trips[0] && b.trips[0].date) || '';
    return tripPatch(b, d, { return_same_van: !!val }, function(j){
      var o = bkOpsFor(b, d);
      o.returnSameVan = !!val;
      if(val) o.vanReturnId = null;   // the server drops every part's own return van when the group comes back on its van
    });
  });
  /* ── split van rows (Q40) · the server judges and builds the parts; the screen only asks ──
     The Split dialog (bookingV2VanSplit -> bookingV2SplitRender) is legacy's and only reads the local parts, so it opens as it is.
     Apply sends the heads to move off the main part. Both commands answer {trip, warnings}; then the booking and the day's
     groups are read again, so the parts, their idx and their groups are the server's. A refusal (part_too_small, bad_split_size,
     alt_pickup_split, cancelled) shows the server's own text and changes nothing. */
  function afterParts(b, date, routeId){
    var re = (O.bookings && typeof O.bookings.reload === 'function') ? O.bookings.reload(b.id) : Promise.resolve(null);
    return Promise.resolve(re).then(function(){ return routeId ? fetchDay(date, routeId) : null; }).catch(function(e){
      try{ console.warn('[ops] split re-read failed · ' + (e && e.message)); }catch(_){}
    }).then(function(){ redraw(); });
  }
  function partsCommand(b, date, path, body, title, okToast){
    var t = tripOpsOf(b, date);
    if(!b.opsId || !t) return refuse(title, 'This booking has no operation-backend trip for ' + date);
    return O.queue(function(){ return O.post('/operations/trip-ops/' + enc(t.opsTripId) + path, body); }).then(function(j){
      ((j && j.warnings) || []).forEach(function(w){
        var code = (w && (w.code || w.message)) || w;
        if(code === 'child_without_adult') return;   // legacy's amber note is already in the dialog
        O.toast({ kind: 'neutral', title: title, status: 'INFO', sub: String((w && w.message) || code), dur: 8000 });
      });
      return afterParts(b, date, t.routeId).then(function(){ if(okToast) okToast(j); return j; });
    }, function(e){
      O.fail(title + ' · ' + failCode(e), e);
      return null;
    });
  }
  wrap('bookingV2VanSplit', function(bkId, date){
    var b = byClientId(bkId); if(!b) return null;
    if(isClosed(b)) return refuse('Split not done', 'This booking is ' + b.status);
    if(typeof originals.bookingV2VanSplit === 'function') return originals.bookingV2VanSplit.call(this, bkId, date);   // legacy's dialog
    return null;
  });
  wrap('bookingV2SplitApply', function(){
    var m = (typeof _bkSplitM !== 'undefined') ? _bkSplitM : null; if(!m) return null;
    var b = byClientId(m.bkId); if(!b) return null;
    var mv = {}, n = 0, tot = 0;
    ['ad', 'chd', 'inf', 'foc'].forEach(function(k){ mv[k] = +m[k] || 0; n += mv[k]; tot += +(m.pool && m.pool[k]) || 0; });
    if(n < 1 || n >= tot) return null;   // the dialog's own courtesy check; the server decides
    return partsCommand(b, m.date, '/van-split', mv, 'Split not done', function(){
      if(typeof laSaveToast === 'function') laSaveToast({ kind: 'success', title: 'แยกคนแล้ว', msg: n + ' คนไปอีกคัน · เหลือ ' + (tot - n) + ' คนคันเดิม' });
    }).then(function(j){ if(j && typeof bookingV2SplitClose === 'function') bookingV2SplitClose(); return j; });
  });
  wrap('bookingV2VanUnsplit', function(bkId, date){
    var b = byClientId(bkId); if(!b) return null;
    var d = date || ((b.trips || [])[0] || {}).date || '';
    if(!splitsOf(b, d)) return null;   // nothing to merge (legacy: nothing happens)
    return partsCommand(b, d, '/van-unsplit', {}, 'Merge not done', null);
  });
  /* the server builds, rebalances and heals the parts on every booking write: the browser's copies of those rules do nothing here */
  ['bookingV2SyncAltPickupSplits', 'bookingV2HealAltSplits', 'bookingV2HealSplitPax', 'bookingV2HealOvnLegs'].forEach(function(n){
    wrap(n, function(){ return false; });
  });
  // The heal keeps a group's vanId in step with local data. In ops mode the server's groups are the truth
  // (the loader applies them), so the heal does nothing rather than write local-only van fields.
  wrap('bookingV2VanGroupHeal', function(){ return null; });
  // §vanLog / §vanGuard: legacy compared each booking's vans at every blob save, wrote the history line and asked for a reason.
  // Here every van change is a server command: the server writes the line and refuses without the reason (00-ops-core.js asks).
  // The browser's scan would ask a second time and revert only its own copy, so it does nothing.
  wrap('bkVanAuditScan', function(){ return 0; });
  // Auto-assign picks vans by itself, which the rules forbid; no screen calls it, but refuse if it is ever wired.

  /* Render hook · the by-trip screen calls this in Van mode. Loads every route's groups for the day once per
     5 seconds (a render inside the window does not re-fetch), then redraws once. Answers the load's promise
     (the same one inside the window), so the van job screens can wait for the groups. */
  var dayLoadedAt = {}, dayLoading = {}, daySeen = {};
  function loadDay(date){
    if(!O.enabled() || !date) return Promise.resolve(null);
    var now = Date.now();
    if(dayLoadedAt[date] && now - dayLoadedAt[date] < 5000) return dayLoading[date];
    dayLoadedAt[date] = now;
    /* §vanDayRead (2026-11-26) · ONE read for the day, GET /operations/van-groups/day?service_date= (every route's groups, each exactly the
       per-route answer), instead of one GET per route (61 reads on every redraw: 1,281 calls, 65 s of server time in the 2026-11-25 parity
       run). A route of ROUTES the answer does not list is applied with no groups, as its own empty read would be. Queued behind any write. */
    var routes = (typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)) ? ROUTES : [];
    var same = false;   // §boatPick2
    dayLoading[date] = (O.queueRead || O.queue)(function(){
      return O.get(BASE + '/day', { service_date: date }).then(function(j){
        /* §boatPick2 (2026-12-03) · a By trip draw calls this hook, and its answer drew the page again: after a boat pick that was
           one more whole-page draw (~0.6 s on a 230-row day) for an answer identical to the last one. The same answer as last
           time for this day changes nothing on screen: applied as always, not drawn again. */
        var sig = ''; try{ sig = JSON.stringify((j && j.routes) || []); }catch(_){ sig = ''; }
        same = !!sig && daySeen[date] === sig; if(sig) daySeen[date] = sig;
        var byRoute = {}, versions = {};
        ((j && j.routes) || []).forEach(function(x){ if(x && x.route_id){ byRoute[x.route_id] = x.groups || []; versions[x.route_id] = x.order_versions; } });
        routes.forEach(function(r){ if(r && r.id && !byRoute[r.id]) byRoute[r.id] = []; });
        Object.keys(byRoute).forEach(function(rid){ applyRouteGroups(date, rid, byRoute[rid], versions[rid]); });
      });
    }).catch(function(e){
      try{ console.warn('[ops] van groups did not load · local van fields kept · ' + (e && e.message)); }catch(_){}
      return null;
    }).then(function(){   // §boatOneDraw · on Booking, with the page's other answers in one redraw
      if(same) return;    // §boatPick2
      if(typeof window.bookingV2RedrawForData === 'function'){ var v = ''; try{ v = O.activeView ? O.activeView() : ''; }catch(_){} if(v === 'booking'){ window.bookingV2RedrawForData(); return; } }
      redraw();
    });
    return dayLoading[date];
  }
  /* ════════════════════════════════════════════════════════════════════════
     §vanAutoGroup (2026-12-09) · Auto จัดกรุ๊ปรถตู้ · the server proposes, staff confirm
     ────────────────────────────────────────────────────────────────────────
     GET /operations/van-days/{date}/auto-group?route_id=  → groups for the passengers who are in no group yet
     (road lines + what the team did over the last 60 days, decided on the server), each with a van.
     Nothing is written by the read. The popup lets staff move a booking to another van, change the van,
     drag a booking onto a group already made (the read's `existing`, joined with POST /operations/van-groups/{id}/members),
     or leave a booking out; "ยืนยัน" creates each group with POST /operations/van-groups (members in the
     order shown, van_id), then reads the day again. Groups made by hand are never touched. Cancel sends nothing.
     ════════════════════════════════════════════════════════════════════════ */
  var AG = null;   // the open proposal: {date, routeId, groups:[{zone, van_id, seats, members}], existing:[{id, number, zone, van, members, added}], out, unplaced, vans, days, busy}
  function agEsc(x){ return String(x == null ? '' : x).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function agZone(z){ return z === 'KL' ? 'เขาหลัก' : z === 'PK' ? 'ภูเก็ต' : z; }
  function agPax(list){ return list.reduce(function(s, m){ return s + (+m.pax || 0); }, 0); }
  function agVan(id){ return (AG.vans || []).find(function(v){ return v.id === id; }) || null; }
  function agSeats(g){ var v = g.van_id ? agVan(g.van_id) : null; return v ? +v.capacity || 0 : +g.seats || 0; }
  function agAreas(list){ var seen = []; list.forEach(function(m){ var a = m.area || ''; if(a && seen.indexOf(a) < 0) seen.push(a); }); return seen; }
  /* §vaZoneHint (2027-01-02) · the server's `area_hint` {area, times, of}: this hotel is always picked up in another area than the booking
     says, or the booking has none. Auto can only go by the booking's area, so the popup names these before anyone confirms. */
  function agHints(){
    var all = (AG.unplaced || []).concat(AG.out);
    AG.groups.forEach(function(g){ all = all.concat(g.members); });
    AG.existing.forEach(function(g){ all = all.concat(g.added); });
    return all.filter(function(m){ return m.area_hint || !m.area_id; });
  }
  function agHintBox(){
    var list = agHints(); if(!list.length) return '';
    return '<div class="lva-chk"><div class="lva-ckh">ตรวจโซนก่อนยืนยัน ' + list.length + ' booking<span>Auto จัดตามโซนในบุคกิ้ง · ถ้าโซนผิด กดยกเลิก แก้โซนในบุคกิ้ง แล้วกด Auto ใหม่</span></div>'
      + list.map(function(m){
        var h = m.area_hint;
        return '<div class="lva-ckr"><b>' + agEsc(m.voucher || '-') + '</b><span class="h">' + agEsc(m.hotel || '(ไม่ระบุโรงแรม)') + ' · ' + (+m.pax || 0) + ' คน</span>'
          + '<span class="z' + (m.area_id ? '' : ' none') + '">' + (m.area_id ? 'ตอนนี้ ' + agEsc(m.area || m.area_id) : 'ไม่มีโซน') + '</span>'
          + (h ? '<i>&rarr;</i><span class="z ok">ปกติรับที่ ' + agEsc(h.area || h.area_id) + '</span><em>' + (+h.times || 0) + ' จาก ' + (+h.of || 0) + ' ครั้งที่ผ่านมา</em>' : '<em>ยังไม่เคยมีประวัติพอ ต้องใส่โซนเอง</em>') + '</div>';
      }).join('') + '</div>';
  }
  function agLive(){ return AG.groups.filter(function(g){ return g.members.length; }); }
  function agAdded(){ return AG.existing.reduce(function(s, g){ return s + g.added.length; }, 0); }
  /* '2026-12-11' → the date bar's parts (day number, weekday, month and year), as the By trip page shows the day */
  function agDate(iso){
    var p = String(iso || '').split('-'), d = new Date(Date.UTC(+p[0], (+p[1] || 1) - 1, +p[2] || 1));
    if(p.length !== 3 || isNaN(d.getTime())) return { day: iso || '', week: '', month: '' };
    return { day: String(+p[2]), week: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getUTCDay()],
      month: ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'][d.getUTCMonth()] + ' ' + p[0] };
  }
  function agClose(){ var el = document.getElementById('la-vanauto'); if(el) el.remove(); AG = null; }
  /* where a booking sits in the popup · 'g3' a proposed van, 'e1' what was added to a group already made, 'out' left out */
  function agList(key){
    if(key === 'out') return AG.out;
    var i = +String(key).slice(1);
    if(String(key).charAt(0) === 'g') return AG.groups[i] ? AG.groups[i].members : null;
    if(String(key).charAt(0) === 'e') return AG.existing[i] ? AG.existing[i].added : null;
    return null;
  }
  function agZoneOf(key){
    var i = +String(key).slice(1);
    if(String(key).charAt(0) === 'g') return AG.groups[i] ? AG.groups[i].zone : null;
    if(String(key).charAt(0) === 'e') return AG.existing[i] ? AG.existing[i].zone : null;
    return null;   // 'out' and 'new' take either zone
  }

  /* a booking that can still be moved: drag it onto another van, or up and down inside its van to set the pickup order
     (the order shown is the order saved) · `no` is its place in the van */
  function agMemberRow(m, src, mi, no){
    return '<div class="lva-m' + (src.charAt(0) === 'e' ? ' add' : '') + '" draggable="' + (AG.busy ? 'false' : 'true') + '" data-src="' + src + '" data-mi="' + mi + '" title="' + agEsc(agTip(m)) + '">'
      + '<span class="lva-no2" title="ลำดับรับ · ลากเพื่อเปลี่ยนลำดับหรือย้ายคัน">' + (no || mi + 1) + '</span>' + agBooking(m, src.charAt(0) === 'e') + '</div>';
  }
  /* one booking as the transfer team reads it, left to right: pickup time, agent (short code in the agent's colour, full name on
     hover), heads, hotel, zone, send-back place (— = same as the pickup) · voucher and lead passenger are on the row's tooltip */
  function agAgentHue(name){ var h = 0, t = String(name || ''); for(var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 360; return h; }
  function agAgentChip(m){
    if(!m.agent && !m.agent_code) return '<span class="lva-ag none" title="ไม่มี Agent">-</span>';
    var full = m.agent || m.agent_code, code = m.agent_code || String(full).replace(/[^A-Za-z0-9฀-๿]/g, '').slice(0, 4).toUpperCase() || '?';
    var col = /^#[0-9a-fA-F]{6}$/.test(m.agent_color || '') ? m.agent_color : null, style;
    if(col){ var r = parseInt(col.substr(1, 2), 16), g = parseInt(col.substr(3, 2), 16), bl = parseInt(col.substr(5, 2), 16); style = 'background:' + col + ';color:' + ((r * 299 + g * 587 + bl * 114) / 1000 > 150 ? '#000F4C' : '#fff'); }
    else { var h = agAgentHue(full); style = 'background:hsl(' + h + ',60%,42%);color:#fff'; }
    return '<span class="lva-ag" style="' + style + '" title="' + agEsc(full) + '">' + agEsc(code) + '</span>';
  }
  function agTip(m){ return [m.voucher, m.lead_pax, m.agent].filter(Boolean).join(' · '); }
  function agBooking(m, isNew){
    return '<span class="lva-t">' + agEsc(m.pickup_text || '--:--') + '</span>' + agAgentChip(m)
      + '<span class="lva-p">' + (+m.pax || 0) + '</span>'
      + '<span class="lva-ht" title="' + agEsc(m.hotel || '') + '">' + agEsc(m.hotel || '(ไม่ระบุโรงแรม)') + (isNew ? '<em class="lva-new">เพิ่มใหม่</em>' : '') + '</span>'
      + '<span class="lva-zn' + (m.area_hint ? ' odd' : '') + '" title="' + agEsc(m.area_hint ? 'โรงแรมนี้ปกติรับที่ ' + (m.area_hint.area || m.area_hint.area_id) : m.area || '') + '">' + agEsc(m.area || '-') + '</span>'
      + '<span class="lva-sb2' + (m.send_back ? '' : ' same') + '" title="' + agEsc(m.send_back ? 'ส่งกลับ: ' + m.send_back : 'ส่งกลับที่เดิม') + '">' + (m.send_back ? '&#8617; ' + agEsc(m.send_back) : '&mdash;') + '</span>';
  }
  var AG_HEAD = '<div class="lva-m head"><span>#</span><span>เวลา</span><span>Agent</span><span>Pax</span><span>โรงแรม</span><span>โซน</span><span>ส่งกลับ</span></div>';
  function agLockRow(m, i){
    return '<div class="lva-m lock" title="' + agEsc(agTip(m)) + '"><span class="lva-no2">' + ((+i || 0) + 1) + '</span>' + agBooking(m, false) + '</div>';
  }
  function agRender(){
    if(!AG) return;
    var el = document.getElementById('la-vanauto');
    if(!el){ el = document.createElement('div'); el.id = 'la-vanauto'; document.body.appendChild(el); agDragWire(el); }
    var route = (typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)) ? ROUTES.find(function(r){ return r && r.id === AG.routeId; }) : null;
    var dd = agDate(AG.date);
    var live = agLive(), taken = {};
    live.forEach(function(g){ if(g.van_id) taken[g.van_id] = (taken[g.van_id] || 0) + 1; });
    AG.existing.forEach(function(g){ if(g.van_id) taken[g.van_id] = (taken[g.van_id] || 0) + 1; });
    var n = 0, bk = 0, px = 0;
    var cards = AG.groups.map(function(g, gi){
      if(!g.members.length) return '';
      n++; var pax = agPax(g.members), seats = agSeats(g), over = seats > 0 && pax > seats, dup = g.van_id && taken[g.van_id] > 1;
      bk += g.members.length; px += pax;
      var vopts = '<option value="">ยังไม่เลือกรถ</option>' + (AG.vans || []).map(function(v){
        return '<option value="' + agEsc(v.id) + '"' + (v.id === g.van_id ? ' selected' : '') + '>' + agEsc(v.name) + ' · ' + (+v.capacity || 0) + ' ที่' + (v.busy ? ' · มีกรุ๊ปแล้ว' : '') + '</option>'; }).join('');
      return '<div class="lva-c' + (over ? ' over' : '') + '" data-drop="g' + gi + '">'
        + '<div class="lva-ch"><span class="lva-no">คันที่ ' + n + '</span><span class="lva-z z' + agEsc(g.zone) + '">' + agEsc(agZone(g.zone)) + '</span>'
        + '<span class="lva-seat"><b>' + pax + '</b>/' + (seats || '-') + ' pax</span></div>'
        + '<div class="lva-bar"><i style="width:' + Math.min(100, seats ? Math.round(pax * 100 / seats) : 0) + '%"></i></div>'
        + '<div class="lva-ar">' + agEsc(agAreas(g.members).join(' · ')) + '</div>'
        + '<select class="lva-van' + (dup ? ' dup' : '') + '" onchange="laVanAuto.van(' + gi + ',this.value)"' + (AG.busy ? ' disabled' : '') + '>' + vopts + '</select>'
        + (over ? '<div class="lva-w">เกินที่นั่ง ' + (pax - seats) + ' คน</div>' : '') + (dup ? '<div class="lva-w">รถคันนี้มีกรุ๊ปอื่นใช้อยู่แล้ว</div>' : '')
        + '<div class="lva-ms">' + AG_HEAD + g.members.map(function(m, mi){ return agMemberRow(m, 'g' + gi, mi); }).join('') + '</div></div>';
    }).join('') + '<div class="lva-newcar" data-drop="new">ลาก booking มาวางที่นี่<br>เพื่อเปิดคันใหม่</div>';
    var made = AG.existing.map(function(g, ei){
      var all = g.members.concat(g.added), pax = agPax(all), seats = g.van ? +g.van.capacity || 0 : 0, over = seats > 0 && pax > seats;
      return '<div class="lva-c made' + (over ? ' over' : '') + '" data-drop="e' + ei + '">'
        + '<div class="lva-ch"><span class="lva-no">กรุ๊ป ' + (+g.number || '') + '</span><span class="lva-made">จัดไว้แล้ว</span><span class="lva-z z' + agEsc(g.zone) + '">' + agEsc(agZone(g.zone)) + '</span>'
        + '<span class="lva-seat"><b>' + pax + '</b>/' + (seats || '-') + ' pax</span></div>'
        + '<div class="lva-bar"><i style="width:' + Math.min(100, seats ? Math.round(pax * 100 / seats) : 0) + '%"></i></div>'
        + '<div class="lva-ar">' + agEsc(agAreas(all).join(' · ')) + '</div>'
        + '<div class="lva-vanro">' + (g.van ? agEsc(g.van.name) + ' · ' + seats + ' ที่' : 'ยังไม่มีรถ') + '</div>'
        + (over ? '<div class="lva-w">เกินที่นั่ง ' + (pax - seats) + ' คน</div>' : '')
        + '<div class="lva-ms">' + AG_HEAD + g.members.map(agLockRow).join('') + g.added.map(function(m, mi){ return agMemberRow(m, 'e' + ei, mi, g.members.length + mi + 1); }).join('') + '</div></div>';
    }).join('');
    var out = '<div class="lva-out" data-drop="out"><div class="lva-oh">ไม่จัดตอนนี้ ' + AG.out.length + ' booking · ' + agPax(AG.out) + ' pax <span>ลากมาวางที่นี่ถ้ายังไม่อยากจัด · จัดเองภายหลังในหน้าปกติได้</span></div>'
      + AG.out.map(function(m, mi){ return agMemberRow(m, 'out', mi); }).join('') + '</div>';
    var unp = (AG.unplaced || []).length ? '<div class="lva-out"><div class="lva-oh">ไม่มีโซนรับ ' + AG.unplaced.length + ' booking <span>Auto จัดให้ไม่ได้ ต้องจัดเอง</span></div>'
      + AG.unplaced.map(agLockRow).join('') + '</div>' : '';
    var add = agAdded();
    var okLabel = AG.busy ? 'กำลังบันทึก…' : (n ? 'ยืนยัน ' + n + ' กรุ๊ปใหม่' : 'ยืนยัน') + (add ? (n ? ' + ' : ' ') + 'เพิ่มเข้ากรุ๊ปเดิม ' + add : '');
    el.innerHTML = '<style>'

      + '#la-vanauto{position:fixed;inset:0;z-index:99990;background:rgba(0,15,76,.45);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Inter,"IBM Plex Sans Thai",system-ui,sans-serif}'
      + '#la-vanauto .lva-box{background:#F6F8FB;border-radius:18px;width:min(1440px,100%);max-height:100%;display:flex;flex-direction:column;box-shadow:0 24px 70px rgba(0,15,76,.35);overflow:hidden;color:#000F4C}'
      + '#la-vanauto .lva-hd{display:flex;align-items:center;gap:16px;padding:18px 24px 14px;background:#fff;border-bottom:1px solid #E3E8F0}'
      + '#la-vanauto .lva-date{display:flex;align-items:center;gap:10px;padding-right:18px;border-right:1px solid #E3E8F0;flex:none}'
      + '#la-vanauto .lva-date b{font-size:44px;font-weight:800;line-height:1;letter-spacing:-.02em}'
      + '#la-vanauto .lva-date span{display:flex;flex-direction:column;font-size:10.5px;font-weight:700;letter-spacing:.12em;color:#5B6785}'
      + '#la-vanauto .lva-date span i{font-style:normal;font-size:17px;font-weight:800;letter-spacing:0;color:#000F4C}'
      + '#la-vanauto .lva-prog{min-width:0}'
      + '#la-vanauto .lva-tt{font-size:11px;font-weight:800;letter-spacing:.14em;color:#00A3C4}'
      + '#la-vanauto .lva-tt em{font-style:normal;font-weight:500;letter-spacing:0;color:#8A94AC;margin-left:10px}'
      + '#la-vanauto .lva-pn{font-size:24px;font-weight:800;line-height:1.2;margin-top:2px}'
      + '#la-vanauto .lva-chips{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}'
      + '#la-vanauto .lva-chip{background:#F6F8FB;border:1px solid #E3E8F0;border-radius:999px;padding:5px 12px;font-size:12px;font-weight:600;white-space:nowrap}'
      + '#la-vanauto .lva-chip b{color:#00A3C4;font-size:14px}'
      + '#la-vanauto .lva-note{margin:12px 24px 0;background:#E8F9FC;border:1px solid #B7ECF6;color:#005E73;border-radius:10px;padding:8px 12px;font-size:12px}'
      + '#la-vanauto .lva-chk{background:#FFF7E6;border:1.5px solid #F2C879;border-radius:14px;padding:11px 14px;margin-bottom:12px;display:flex;flex-direction:column;gap:6px}'
      + '#la-vanauto .lva-ckh{font-size:14px;font-weight:800;color:#7A4B00}#la-vanauto .lva-ckh span{font-size:11.5px;font-weight:500;color:#8A6A33;margin-left:10px}'
      + '#la-vanauto .lva-ckr{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#fff;border:1px solid #F5DDAE;border-radius:9px;padding:6px 10px;font-size:12.5px}'
      + '#la-vanauto .lva-ckr .h{font-weight:600}#la-vanauto .lva-ckr i{font-style:normal;color:#8A94AC}#la-vanauto .lva-ckr em{font-style:normal;font-size:11.5px;color:#5B6785}'
      + '#la-vanauto .lva-ckr .z{font-size:11.5px;font-weight:700;border-radius:999px;padding:2px 9px;background:#FDE7C2;color:#7A4B00}#la-vanauto .lva-ckr .z.none{background:#FBE3E0;color:#C0392B}#la-vanauto .lva-ckr .z.ok{background:#DDF6E8;color:#12703F}'
      + '#la-vanauto .lva-zn.odd{color:#7A4B00;font-weight:700;background:#FDE7C2;border-radius:6px;padding:2px 5px;margin-left:-5px}'
      + '#la-vanauto .lva-body{padding:14px 24px 18px;overflow:auto;flex:1}'
      + '#la-vanauto .lva-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;align-items:start}'
      + '@media(max-width:1080px){#la-vanauto .lva-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){#la-vanauto .lva-grid{grid-template-columns:minmax(0,1fr)}}'
      + '#la-vanauto .lva-c{background:#fff;border:1px solid #E3E8F0;border-radius:14px;padding:12px}'
      + '#la-vanauto .lva-c.over{border-color:#F0B4AE}'
      + '#la-vanauto .lva-ch{display:flex;align-items:center;gap:8px}'
      + '#la-vanauto .lva-no{font-weight:800;font-size:14px}'
      + '#la-vanauto .lva-z{font-size:10px;font-weight:700;border-radius:999px;padding:2px 8px;background:#E8F9FC;color:#007A94}'
      + '#la-vanauto .lva-z.zKL{background:#FFF3DC;color:#8A5A00}'
      + '#la-vanauto .lva-seat{margin-left:auto;font-size:12px;color:#5B6785}#la-vanauto .lva-seat b{font-size:16px;color:#000F4C}'
      + '#la-vanauto .over .lva-seat b{color:#C0392B}'
      + '#la-vanauto .lva-bar{height:5px;border-radius:3px;background:#EEF1F6;margin:8px 0 6px;overflow:hidden}#la-vanauto .lva-bar i{display:block;height:100%;background:#00BCDF;border-radius:3px}'
      + '#la-vanauto .over .lva-bar i{background:#E05A4B}'
      + '#la-vanauto .lva-ar{font-size:11px;color:#5B6785;margin-bottom:8px}'
      + '#la-vanauto select{font-family:inherit;color:#000F4C;border:1px solid #D5DCE8;border-radius:8px;background:#fff}'
      + '#la-vanauto .lva-van{width:100%;padding:7px 8px;font-size:12.5px;font-weight:600}#la-vanauto .lva-van.dup{border-color:#E0A03A}'
      + '#la-vanauto .lva-w{font-size:11px;color:#C0392B;margin-top:4px}'
      + '#la-vanauto .lva-ms{margin-top:10px;display:flex;flex-direction:column;gap:4px}'
      + '#la-vanauto .lva-m{display:grid;grid-template-columns:18px 70px 42px 22px minmax(0,2.2fr) minmax(0,.9fr) minmax(0,1.1fr);align-items:center;gap:6px;padding:6px 7px;border:1px solid #E3E8F0;border-radius:9px;background:#fff;font-size:12px}'
      + '#la-vanauto .lva-m.head{border:none;background:none;padding:0 8px;font-size:9.5px;font-weight:700;letter-spacing:.06em;color:#8A94AC;text-transform:uppercase}'
      + '#la-vanauto .lva-t{font-variant-numeric:tabular-nums;font-weight:700;font-size:11.5px;white-space:nowrap}'
      + '#la-vanauto .lva-ht{font-weight:600;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}'
      + '#la-vanauto .lva-zn{color:#5B6785;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#la-vanauto .lva-sb2{font-size:11px;font-weight:600;color:#8A5A00;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#la-vanauto .lva-sb2.same{color:#B8C0D2;font-weight:400}'
      + '#la-vanauto .lva-ag{font-size:10px;font-weight:800;border-radius:5px;padding:2px 4px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:help}'
      + '#la-vanauto .lva-ag.none{background:#F1F3F8;color:#8A94AC;cursor:default}'
      + '#la-vanauto .lva-p{text-align:center;font-weight:800;font-size:13px;background:#F6F8FB;border-radius:6px;padding:2px 0}'
      + '#la-vanauto .lva-no2{width:18px;height:18px;border-radius:50%;background:#000F4C;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center}'
      + '#la-vanauto .lva-m.lock .lva-no2{background:#CBD3E1}#la-vanauto .lva-m.head .lva-no2,#la-vanauto .lva-m.head span:first-child{background:none;text-align:center}'
      + '#la-vanauto .lva-m.ins-b{box-shadow:0 -3px 0 #00BCDF}#la-vanauto .lva-m.ins-a{box-shadow:0 3px 0 #00BCDF}'
      + '#la-vanauto .lva-out{background:#fff;border:1px dashed #CBD3E1;border-radius:14px;padding:10px 12px;margin-top:12px;display:flex;flex-direction:column;gap:6px}'
      + '#la-vanauto .lva-oh{font-size:12.5px;font-weight:700;margin-bottom:4px}#la-vanauto .lva-oh span{font-weight:400;color:#8A94AC;margin-left:6px}'
      + '#la-vanauto .lva-ft{display:flex;align-items:center;gap:10px;padding:12px 24px;background:#fff;border-top:1px solid #E3E8F0}'
      + '#la-vanauto .lva-ft span{font-size:11.5px;color:#8A94AC;margin-right:auto}'
      + '#la-vanauto button{font-family:inherit;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:700;cursor:pointer}'
      + '#la-vanauto .lva-x{background:#fff;border:1px solid #D5DCE8;color:#000F4C}'
      + '#la-vanauto .lva-ok{background:#000F4C;border:1px solid #000F4C;color:#fff}#la-vanauto .lva-ok[disabled]{opacity:.45;cursor:default}'
      + '#la-vanauto .lva-m[draggable=true]{cursor:grab}#la-vanauto .lva-m.drag{opacity:.35}'
      + '#la-vanauto [data-drop].hot{outline:2px dashed #00BCDF;outline-offset:-2px;background:#F0FBFE}'
      + '#la-vanauto .lva-zone{border-radius:16px;padding:12px 12px 14px}'
      + '#la-vanauto .lva-zone.new{background:#fff;border:1.5px solid #9FE3F1}'
      + '#la-vanauto .lva-zone.done{background:#F1EEFA;border:1.5px solid #D6CEF0;margin-top:16px}'
      + '#la-vanauto .lva-zone.new .lva-c:not(.lva-newcar){border-left:4px solid #00BCDF;box-shadow:0 1px 3px rgba(0,15,76,.06)}'
      + '#la-vanauto .lva-c.made{background:#FBFAFE;border-color:#DCD5F2;border-left:4px solid #7B68C8}'
      + '#la-vanauto .lva-c.made .lva-no{color:#4B3A9A}'
      + '#la-vanauto .lva-c.made .lva-bar i{background:#9C8BE0}'
      + '#la-vanauto .lva-made{font-size:10px;font-weight:700;border-radius:999px;padding:2px 8px;background:#E4DEF7;color:#4B3A9A}'
      + '#la-vanauto .lva-chip.done{background:#F1EEFA;border-color:#D6CEF0;color:#4B3A9A;cursor:pointer}#la-vanauto .lva-chip.done b{color:#6A55C2}'
      + '#la-vanauto .lva-vanro{padding:7px 9px;font-size:12.5px;font-weight:600;border:1px solid #E3E8F0;border-radius:8px;background:#F6F8FB;color:#000F4C}'
      + '#la-vanauto .lva-m.lock{background:#F9FAFC;box-shadow:none}'
      + '#la-vanauto .lva-m.add{background:#F0FBFE;border-color:#B7ECF6}'
      + '#la-vanauto .lva-new{font-size:9.5px;font-weight:700;color:#007A94;background:#D8F4FA;border-radius:999px;padding:1px 6px;margin-left:4px;font-style:normal}'
      + '#la-vanauto .lva-sec{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:800;color:#000F4C;margin:0 0 10px}'
      + '#la-vanauto .lva-sec b{font-size:10.5px;font-weight:800;letter-spacing:.06em;border-radius:6px;padding:3px 8px;background:#00BCDF;color:#fff}'
      + '#la-vanauto .lva-sec span{font-size:11.5px;font-weight:500;color:#5B6785}'
      + '#la-vanauto .lva-zone.done .lva-sec{color:#3A2C80}#la-vanauto .lva-zone.done .lva-sec b{background:#7B68C8}#la-vanauto .lva-zone.done .lva-sec span{color:#6E64A0}'
      + '#la-vanauto .lva-newcar{border:2px dashed #CBD3E1;border-radius:14px;min-height:92px;display:flex;align-items:center;justify-content:center;color:#8A94AC;font-size:12.5px;font-weight:600;text-align:center;padding:10px}'
      + '</style>'
      + '<div class="lva-box" onclick="event.stopPropagation()">'
      + '<div class="lva-hd"><div class="lva-date"><b>' + agEsc(dd.day) + '</b><span><i>' + agEsc(dd.week) + '</i>' + agEsc(dd.month) + '</span></div>'
      + '<div class="lva-prog"><div class="lva-tt">AUTO จัดกรุ๊ปรถตู้' + (AG.days ? '<em>เรียนรู้จากการจัดจริง ' + AG.days + ' วันล่าสุด</em>' : '') + '</div><div class="lva-pn">' + agEsc(route ? (route.name || route.id) : AG.routeId) + '</div></div>'
      + '<div class="lva-chips"><span class="lva-chip"><b>' + n + '</b> คันใหม่</span><span class="lva-chip"><b>' + (bk + add) + '</b> booking</span><span class="lva-chip"><b>' + (px + AG.existing.reduce(function(s, g){ return s + agPax(g.added); }, 0)) + '</b> pax</span>' + (AG.existing.length ? '<span class="lva-chip done" onclick="var d=document.getElementById(\'lva-done\');if(d)d.scrollIntoView({behavior:\'smooth\',block:\'start\'})"><b>' + AG.existing.length + '</b> กรุ๊ปที่จัดไว้แล้ว ↓</span>' : '') + '</div></div>'
      + '<div class="lva-note">นี่คือข้อเสนอ ยังไม่บันทึกจนกว่าจะกดยืนยัน · โรงแรมเรียงตามทางที่ทีมเคยวิ่ง · ลาก booking ไปวางคันอื่นหรือกรุ๊ปที่จัดไว้แล้วได้ · ลากขึ้นลงในคันเดียวกันเพื่อเรียงลำดับรับ · คนที่อยู่ในกรุ๊ปเดิมอยู่แล้วไม่ถูกย้าย</div>'
      + '<div class="lva-body">' + agHintBox() + '<div class="lva-zone new"><div class="lva-sec"><b>ใหม่</b>ข้อเสนอใหม่ ' + n + ' คัน<span>จะบันทึกเมื่อกดยืนยัน</span></div><div class="lva-grid">' + cards + '</div>' + out + unp + '</div>'
      + (made ? '<div class="lva-zone done" id="lva-done"><div class="lva-sec"><b>✓</b>กรุ๊ปที่จัดไว้แล้ว ' + AG.existing.length + ' กรุ๊ป<span>บันทึกไว้ก่อนแล้ว · ลาก booking มาเพิ่มได้ · คนเดิมไม่ถูกย้าย</span></div><div class="lva-grid">' + made + '</div></div>' : '') + '</div>'
      + '<div class="lva-ft"><span>หลังยืนยันยังแก้ต่อในหน้าจัดรถได้ตามปกติ</span><button class="lva-x" onclick="laVanAuto.close()"' + (AG.busy ? ' disabled' : '') + '>ยกเลิก</button>'
      + '<button class="lva-ok" onclick="laVanAuto.confirm()"' + (AG.busy || !(n || add) ? ' disabled' : '') + '>' + okLabel + '</button></div></div>';
  }
  /* drag a booking row onto a van, a group already made, the "new van" tile or the left-out box · listeners sit on the popup root
     (the inside is redrawn after each move), and nothing is redrawn while a drag is under way */
  var agDrag = null;
  function agDropOf(t){ while(t && t.id !== 'la-vanauto'){ if(t.getAttribute && t.getAttribute('data-drop')) return t; t = t.parentNode; } return null; }
  function agCanDrop(to, within){
    if(!AG || AG.busy || !agDrag || !to) return false;
    if(to === agDrag.src) return !!within && to !== 'out';   // inside its own van: only to change the pickup order
    var list = agList(agDrag.src), m = list && list[agDrag.mi]; if(!m) return false;
    var z = agZoneOf(to); return !z || z === m.zone;
  }
  /* the row under the pointer inside a drop box, and whether the pointer is in its upper or lower half → the place to insert at */
  function agSpot(ev, box){
    var row = ev.target && ev.target.closest ? ev.target.closest('.lva-m[data-src]') : null, key = box.getAttribute('data-drop');
    if(!row || row.getAttribute('data-src') !== key) return { row: null, pos: null };
    var r = row.getBoundingClientRect(), after = ev.clientY > r.top + r.height / 2;
    return { row: row, after: after, pos: +row.getAttribute('data-mi') + (after ? 1 : 0) };
  }
  function agDragWire(el){
    function cool(){
      var hot = el.querySelectorAll('[data-drop].hot,.lva-m.ins-b,.lva-m.ins-a');
      for(var i = 0; i < hot.length; i++) hot[i].classList.remove('hot', 'ins-b', 'ins-a');
    }
    el.addEventListener('dragstart', function(ev){
      var row = ev.target && ev.target.closest ? ev.target.closest('.lva-m[data-src]') : null;
      if(!row || !AG || AG.busy){ ev.preventDefault(); return; }
      agDrag = { src: row.getAttribute('data-src'), mi: +row.getAttribute('data-mi') };
      try{ ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', agDrag.src + ':' + agDrag.mi); }catch(_){}
      row.classList.add('drag');
    });
    el.addEventListener('dragover', function(ev){
      var box = agDropOf(ev.target); cool();
      if(!box) return;
      var spot = agSpot(ev, box);
      if(!agCanDrop(box.getAttribute('data-drop'), !!spot.row)) return;
      ev.preventDefault(); try{ ev.dataTransfer.dropEffect = 'move'; }catch(_){}
      if(spot.row) spot.row.classList.add(spot.after ? 'ins-a' : 'ins-b'); else box.classList.add('hot');
    });
    el.addEventListener('drop', function(ev){
      var box = agDropOf(ev.target), d = agDrag; cool();
      if(!box || !d){ agDrag = null; return; }
      ev.preventDefault();
      var spot = agSpot(ev, box), ok = agCanDrop(box.getAttribute('data-drop'), !!spot.row); agDrag = null;
      if(ok) window.laVanAuto.move(d.src, d.mi, box.getAttribute('data-drop'), spot.pos);
    });
    el.addEventListener('dragend', function(){ agDrag = null; cool(); var r = el.querySelectorAll('.lva-m.drag'); for(var i = 0; i < r.length; i++) r[i].classList.remove('drag'); });
  }
  window.laVanAuto = {
    close: function(){ if(AG && AG.busy) return; agClose(); },
    van: function(gi, id){ if(!AG || AG.busy || !AG.groups[gi]) return; AG.groups[gi].van_id = id || null; agRender(); },
    /* `pos` = the place in the destination to insert at (dropped on a row); without it the booking goes last.
       The order in a van is the pickup order that is saved, so nothing is re-sorted here. */
    move: function(src, mi, to, pos){
      if(!AG || AG.busy || !to) return;
      var from = agList(src); if(!from || !from[mi]) return;
      var m = from[mi], seats = (String(src).charAt(0) === 'g' && AG.groups[+String(src).slice(1)].seats) || 12;
      if(to === 'new'){ from.splice(mi, 1); AG.groups.push({ zone: m.zone, van_id: null, seats: seats, members: [m] }); }
      else {
        var dest = agList(to), z = agZoneOf(to), at = (pos == null || isNaN(+pos)) ? null : +pos;
        if(!dest || (z && z !== m.zone) || (to === src && at == null)){ agRender(); return; }
        from.splice(mi, 1);
        if(to === src && at > mi) at--;
        if(at == null || at > dest.length) dest.push(m); else dest.splice(Math.max(0, at), 0, m);
      }
      agRender();
    },
    confirm: function(){
      if(!AG || AG.busy) return;
      var st = AG, list = agLive(), joins = st.existing.filter(function(g){ return g.added.length; }), done = 0, joined = 0;
      if(!list.length && !joins.length) return;
      st.busy = true; agRender();
      var members = function(ms){ return ms.map(function(m){ return { trip_id: m.trip_id, idx: +m.idx || 0 }; }); };
      /* one POST per new group in the order shown, then the bookings added to groups already made ·
         the first refusal stops the rest (what was saved stays, the day is read again) */
      var jobs = list.map(function(g){ return function(){
        var body = { service_date: st.date, route_id: st.routeId, zone: g.zone, members: members(g.members) };
        if(g.van_id) body.van_id = g.van_id;
        return O.post(BASE, body).then(function(r){ done++; warn(r); });
      }; }).concat(joins.map(function(g){ return function(){
        return O.post(BASE + '/' + enc(g.id) + '/members', { members: members(g.added) }).then(function(r){ joined += g.added.length; warn(r); });
      }; }));
      var said = function(){ return 'สร้าง ' + done + ' กรุ๊ปใหม่' + (joins.length ? ' · เพิ่มเข้ากรุ๊ปเดิม ' + joined + ' booking' : ''); };
      O.queue(function(){
        return jobs.reduce(function(p, job){ return p.then(job); }, Promise.resolve())
          .then(function(){ return fetchDay(st.date, st.routeId); }, function(e){ return fetchDay(st.date, st.routeId).then(function(){ throw e; }, function(){ throw e; }); });
      }).then(function(){
        agClose(); redraw();
        O.toast({ kind: 'neutral', title: 'Auto จัดกรุ๊ป: ' + said(), status: 'DONE', sub: 'แก้ต่อในหน้าจัดรถได้ตามปกติ', dur: 6000 });
      }, function(e){
        agClose(); redraw();
        O.fail('Auto จัดกรุ๊ป: บันทึกไม่ครบ (' + said() + ') · ' + failCode(e), e);
      });
    }
  };
  window.bookingV2VanAutoGroup = function(date, routeId){
    if(!O.enabled() || AG) return null;
    return (O.queueRead || O.queue)(function(){ return O.get('/operations/van-days/' + enc(date) + '/auto-group', { route_id: routeId }); }).then(function(r){
      var groups = ((r && r.groups) || []).map(function(g){ return { zone: g.zone, van_id: g.van_id || null, seats: +g.seats || 12, members: (g.members || []).slice() }; });
      var unplaced = (r && r.unplaced) || [];
      if(!groups.length && !unplaced.length){ O.toast({ kind: 'neutral', title: 'Auto จัดกรุ๊ป: ไม่มี booking ที่ยังไม่จัดกรุ๊ป', status: 'INFO', sub: '', dur: 5000 }); return null; }
      var existing = ((r && r.existing) || []).map(function(g){ return { id: g.id, number: g.number, zone: g.zone, van_id: g.van_id || null, van: g.van || null, members: (g.members || []).slice(), added: [] }; });
      AG = { date: date, routeId: routeId, groups: groups, existing: existing, out: [], unplaced: unplaced, vans: (r && r.vans) || [], days: +(r && r.learned_days) || 0, busy: false };
      agRender();
      return r;
    }, function(e){
      O.fail('Auto จัดกรุ๊ป: ขอข้อเสนอไม่ได้ · ' + failCode(e), e);
      return null;
    });
  };

  window.bookingV2OpsVansDay = loadDay;
  O.vans.loadDay = loadDay;
})();
