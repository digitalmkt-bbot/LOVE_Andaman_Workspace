// fakeOpsApply · the write side of the By trip tests' fake operation-backend (t_vue7b … t_vue7i)
//
// The side-by-side tests answer every GET from fixtures they build in the page (bookings B, the day's GET /operations/by-trip, the
// availability, the van groups …). Before this module a write was only recorded: the fixtures stayed as they were, so the day read
// again after a yes was the same day and the redrawn screen was never compared. Here a write is applied to those fixtures the way
// operation-backend applies it (src/routes/operations.ts, src/domain/*; read only), for the fields By trip draws, and answered with
// the server's response shape (legacy draws most answers into its own copy, e.g. PATCH /operations/trip-ops → { trip }).
//
// In the page (installed by installFake(page)):
//   __fake.use(state, hooks)  the test's fixtures, by reference: { B: bookings[], byTrip: { [date]: day }, avail: [], …anything else }
//                             hooks.row(b, t) → the by-trip row the test would build for that booking's trip (new rows after a write)
//   __fake.restore()          every fixture back to what use() saw, in place (the test's own answer() keeps its references)
//   __fake.apply(m, p, body)  apply one write · its answer, or undefined when this module does not know the write
//   __fake.on(m, re, fn)      a test's own handler for a write of its own fixtures (fn(match, body, ctx) → answer)
//   __fake.skipped            the writes seen but not applied (logged by the test, never faked wrong)
// In node:
//   installFake(page)         put __fake in the page
//   settle(page, host)        wait for the day read again (GET /operations/by-trip in window.__log) and the host's text to stop changing
//   forgetLegacy(page)        restore the fixtures and make legacy drop what it holds, so its next draw reads the server again

/* eslint-disable no-new-func */
export function fakeOpsInstall() {
  const clone = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const LIVE_NOT = ['cancelled', 'cancelled_weather', 'rejected'];
  const WAITING = ['pending_approval', 'pending_foc'];
  const F = {
    S: null, S0: null, hooks: {}, own: [], skipped: [], applied: [], seq: 0,
    use(state, hooks) { F.S = state; F.S0 = clone(state); F.hooks = hooks || {}; F.own = []; F.skipped = []; F.applied = []; },
    /** every fixture back to its first copy, in place */
    restore() {
      if (!F.S) return;
      const fresh = clone(F.S0);
      Object.keys(fresh).forEach((k) => {
        const cur = F.S[k], nu = fresh[k];
        if (Array.isArray(cur) && Array.isArray(nu)) { cur.length = 0; nu.forEach((x) => cur.push(x)); }
        else if (cur && typeof cur === 'object' && nu && typeof nu === 'object') { Object.keys(cur).forEach((x) => { delete cur[x]; }); Object.assign(cur, nu); }
        else F.S[k] = nu;
      });
      F.skipped = []; F.applied = [];
    },
    on(m, re, fn) { F.own.unshift([m, re, fn]); },
  };
  window.__fake = F;
  const S = () => F.S || {};
  const B = () => S().B || [];
  const bkById = (id) => B().find((b) => b.id === id || b.external_id === id || b.code === id) || null;
  const tripById = (id) => { for (const b of B()) for (const t of b.trips || []) if (t.id === id) return { b, t }; return null; };
  const heads = (p) => { p = p || {}; const ad = (+p.ad_fr || 0) + (+p.ad_th || 0) + (+p.ad || 0), chd = (+p.chd_fr || 0) + (+p.chd_th || 0) + (+p.chd || 0), inf = (+p.inf_fr || 0) + (+p.inf_th || 0) + (+p.inf || 0), foc = +p.foc || 0;
    return { ad, chd, inf, foc, total: ad + chd + inf + foc }; };
  const ops = (t) => { t.operations = t.operations || {}; const o = t.operations; if (!Array.isArray(o.boat_splits)) o.boat_splits = []; if (!Array.isArray(o.van_parts)) o.van_parts = []; return o; };
  const bump = (b) => { if (b && b.version != null) b.version = +b.version + 1; };
  const live = (b) => b && !LIVE_NOT.includes(b.status);
  const boatCap = (id) => { const bo = (typeof BOATS !== 'undefined' ? BOATS : []).find((x) => x.id === id); return bo ? +bo.cap || 0 : 0; };
  const boatName = (id) => { const bo = (typeof BOATS !== 'undefined' ? BOATS : []).find((x) => x.id === id); return (bo && bo.name) || id; };
  const deployments = (rid, date) => { const a = (S().avail || []).find((x) => x.route_id === rid && x.service_date === date); return (a && a.deployments) || []; };

  /** GET /operations/by-trip's figures a write can move (src/domain/by-trip.ts): each listed route's rows, bookings / pax, its boats
      (deployed first, then the boats bookings sit on), its "not on a boat" count and the day's boat warning. The rest of the fixture
      (prep, re-confirm, van figures, closures) is the test's. */
  function recount(date) {
    const day = (S().byTrip || {})[date];
    if (!day || !Array.isArray(day.routes)) return;
    const all = B().filter((b) => (b.trips || []).some((t) => t.service_date === date));
    const boatBy = { bookings: 0, pax: 0, by: {} };
    day.routes.forEach((r) => { if (r.unassigned) r.unassigned.boat = { bookings: 0, pax: 0 }; });
    let dayBk = 0; const dayPax = { ad: 0, chd: 0, inf: 0, foc: 0, total: 0 }; const dayWait = { bookings: 0, pax: 0 };
    // a closed trip (routes[].cancelled, an open weather closure): its live bookings count apart in cancelled_trip, nothing else counts them;
    // pending = the ones its follow-up list has not resolved (by-trip.ts §btCxlTrip)
    const shutOf = (rid) => { const r = day.routes.find((x) => x.route_id === rid); return r && r.cancelled ? r : null; };
    const unresolved = (r, b) => { const cl = (S().closures || {})[r.cancelled.closure_id]; const e = cl && (cl.bookings || []).find((x) => x.booking_id === b.id); return !e || e.status !== 'resolved'; };
    day.routes.forEach((r) => {
      const rid = r.route_id, onBoat = new Map(), charterBoats = new Set();
      if (r.cancelled) {
        const ct = { bookings: 0, pax: { ad: 0, chd: 0, inf: 0, foc: 0, total: 0 }, pending: 0 };
        all.forEach((b) => { if (live(b)) (b.trips || []).filter((t) => t.route_id === rid && t.service_date === date).forEach((t) => {
          const h = heads(t.pax); ct.bookings += 1; ['ad', 'chd', 'inf', 'foc', 'total'].forEach((k) => { ct.pax[k] += h[k]; }); if (unresolved(r, b)) ct.pending += 1; }); });
        r.cancelled_trip = ct;
        return;
      }
      const add = (id, h) => { const have = onBoat.get(id) || { ad: 0, chd: 0, inf: 0, foc: 0, total: 0 }; ['ad', 'chd', 'inf', 'foc', 'total'].forEach((k) => { have[k] += h[k] || 0; }); onBoat.set(id, have); };
      const pax = { ad: 0, chd: 0, inf: 0, foc: 0, total: 0 }; let bookings = 0, seat = 0, charter = 0; const wait = { bookings: 0, pax: 0 };
      const keep = new Set();
      all.forEach((b) => {
        if (!live(b)) return;
        (b.trips || []).filter((t) => t.route_id === rid && t.service_date === date).forEach((t) => {
          const h = heads(t.pax), o = ops(t);
          if (t.booking_mode === 'charter') { const cb = t.charter_boat_id || o.boat_id; if (cb) charterBoats.add(cb); }
          if (WAITING.includes(b.status)) { wait.bookings += 1; wait.pax += h.total; return; }
          bookings += 1; ['ad', 'chd', 'inf', 'foc', 'total'].forEach((k) => { pax[k] += h[k]; });
          if (o.boat_splits.length) o.boat_splits.forEach((s) => add(s.boat_id, heads(s)));
          else { const bid = t.booking_mode === 'charter' ? (t.charter_boat_id || o.boat_id) : o.boat_id; if (bid) add(bid, h); }
          if (t.booking_mode === 'charter') charter += h.total; else seat += h.total;
          keep.add(b.id + '|' + t.id);
        });
      });
      if (Array.isArray(r.rows)) {
        r.rows = r.rows.filter((x) => keep.has(x.booking_id + '|' + x.trip_id));
        const have = new Set(r.rows.map((x) => x.booking_id + '|' + x.trip_id));
        if (typeof F.hooks.row === 'function') all.forEach((b) => (b.trips || []).forEach((t) => { if (keep.has(b.id + '|' + t.id) && !have.has(b.id + '|' + t.id)) r.rows.push(F.hooks.row(b, t)); }));
        // a row's own figures follow its trip (heads moved by a split, a reduce …)
        r.rows.forEach((x) => { const hit = tripById(x.trip_id); if (hit) { const h = heads(hit.t.pax); x.pax = { ad: h.ad, chd: h.chd, inf: h.inf, foc: h.foc, total: h.total }; } });
      }
      r.bookings = bookings; r.pax = pax; r.seat_pax = seat; r.charter_pax = charter; r.pending_approval = wait;
      dayBk += bookings; ['ad', 'chd', 'inf', 'foc', 'total'].forEach((k) => { dayPax[k] += pax[k]; }); dayWait.bookings += wait.bookings; dayWait.pax += wait.pax;
      const old = new Map((r.boats || []).map((x) => [x.boat_id, x]));
      const rows = new Map();
      const put = (id, h) => {
        h = h || { ad: 0, chd: 0, inf: 0, foc: 0, total: 0 };
        const have = rows.get(id);
        if (have) { have.pax += h.total; ['ad', 'chd', 'inf', 'foc'].forEach((k) => { have.pax_by_type[k] += h[k]; }); return; }
        const dep = deployments(rid, date).find((d) => d.boat_id === id), was = old.get(id);
        rows.set(id, { boat_id: id, boat_name: (was && was.boat_name) || boatName(id), pax: h.total, pax_by_type: { ad: h.ad, chd: h.chd, inf: h.inf, foc: h.foc },
          capacity: dep ? +dep.capacity : (was ? was.capacity : boatCap(id)), over: false, over_by: 0, ovn_hold: (was && was.ovn_hold) || null, charter: charterBoats.has(id) });
      };
      deployments(rid, date).forEach((d) => { if (!d.chartered) put(d.boat_id); });
      onBoat.forEach((h, id) => put(id, h));
      rows.forEach((x) => { x.over = x.capacity > 0 && x.pax > x.capacity; x.over_by = x.over ? x.pax - x.capacity : 0; });
      r.boats = [...rows.values()];
    });
    // not on a boat: a live, confirmed booking none of whose trips that day has a boat, named by its first trip's route
    all.forEach((b) => {
      if (!live(b) || WAITING.includes(b.status)) return;
      const trips = (b.trips || []).filter((t) => t.service_date === date && !shutOf(t.route_id));
      if (!trips.length || trips.some((t) => { const o = ops(t); return !!o.boat_id || o.boat_splits.length > 0 || (t.booking_mode === 'charter' && !!t.charter_boat_id); })) return;
      const r = day.routes.find((x) => x.route_id === trips[0].route_id);
      if (!r) return;
      const n = trips.reduce((s, t) => s + heads(t.pax).total, 0);
      boatBy.bookings += 1; boatBy.pax += n; boatBy.by[r.route_id] = (boatBy.by[r.route_id] || 0) + n;
      r.unassigned = r.unassigned || { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } };
      r.unassigned.boat.bookings += 1; r.unassigned.boat.pax += n;
    });
    day.warnings = day.warnings || {};
    day.warnings.boat = { bookings: boatBy.bookings, pax: boatBy.pax, by_route: Object.keys(boatBy.by).map((k) => ({ route_id: k, pax: boatBy.by[k] })).sort((a, b) => b.pax - a.pax || a.route_id.localeCompare(b.route_id)) };
    // the Notice line ทริปยกเลิก: live bookings all of whose trips that day are on closed trips
    if (day.cancelled_trip) {
      const cx = { bookings: 0, pax: 0, pending: 0 }, by = new Map();
      all.forEach((b) => {
        if (!live(b)) return;
        const dt = (b.trips || []).filter((t) => t.service_date === date), shut = dt.filter((t) => shutOf(t.route_id));
        if (!shut.length || shut.length !== dt.length) return;
        const n = shut.reduce((x, t) => x + heads(t.pax).total, 0);
        cx.bookings += 1; cx.pax += n; if (shut.some((t) => unresolved(shutOf(t.route_id), b))) cx.pending += 1;
        by.set(shut[0].route_id, (by.get(shut[0].route_id) || 0) + n);
      });
      day.cancelled_trip = Object.assign(cx, { by_route: [...by].map(([route_id, pax]) => ({ route_id, pax })).sort((a, b) => b.pax - a.pax || a.route_id.localeCompare(b.route_id)) });
    }
    if (day.day) { day.day.bookings = dayBk; day.day.pax = dayPax; day.day.pending_approval = dayWait; }
  }
  F.recount = recount;

  /* ── the writes, as operation-backend applies them ── */
  const H = [];
  const on = (m, re, fn) => H.push([m, re, fn]);
  const dec = decodeURIComponent;
  const tripAnswer = (t) => ({ trip: clone(t), warnings: [] });

  // PATCH /operations/trip-ops/{trip_id} (operations.ts · applyDispatch): boat_id | boat_splits, the final pickup, return_same_van, pier_note
  on('PATCH', /^\/operations\/trip-ops\/([^/]+)$/, (mm, b, c) => {
    const hit = tripById(dec(mm[1])); if (!hit) return undefined;
    const o = ops(hit.t);
    if (b.boat_id !== undefined) { o.boat_id = b.boat_id || null; o.boat_splits = []; }
    if (b.boat_splits !== undefined) { o.boat_splits = (b.boat_splits || []).map((s) => ({ boat_id: s.boat_id, ad: +s.ad || 0, chd: +s.chd || 0, inf: +s.inf || 0, foc: +s.foc || 0 })); if (o.boat_splits.length) o.boat_id = null; }
    if (b.boat_id !== undefined || b.boat_splits !== undefined) o.boat_pulled = false;
    ['pickup_time_final', 'pickup_time_final_end', 'pickup_final_at_pier'].forEach((k) => { if (b[k] !== undefined) o[k] = b[k] === '' ? null : b[k]; });
    if (b.pickup_final_text !== undefined) o.pickup_final_text = b.pickup_final_text || null;
    else if (b.pickup_time_final !== undefined || b.pickup_time_final_end !== undefined || b.pickup_final_at_pier !== undefined) o.pickup_final_text = null;
    if (b.return_same_van !== undefined) {
      o.return_same_van = !!b.return_same_van;
      if (b.return_same_van) o.van_parts.forEach((p) => { p.return_van_id = null; });
    }
    if (b.pier_note !== undefined) o.pier_note = b.pier_note ? { text: b.pier_note, at: new Date().toISOString(), by: 'test' } : null;
    if (Array.isArray(b.van_parts) && c.vanParts) c.vanParts(hit, b.van_parts);
    c.touch(hit.t.service_date);
    return tripAnswer(hit.t);
  });
  // POST /operations/deployments/{date}/auto-assign { route_id } (operations.ts · autoAssignBoats): the seat trips with no boat, oldest booking
  // first, each on the first deployed boat with room for it (else the least loaded within capacity + 2)
  on('POST', /^\/operations\/deployments\/([^/]+)\/auto-assign$/, (mm, b, c) => {
    const date = dec(mm[1]), rid = b.route_id;
    const boats = deployments(rid, date).filter((d) => !d.chartered);
    const load = new Map(boats.map((d) => [d.boat_id, 0]));
    const open = [];
    B().forEach((bk) => {
      if (!live(bk)) return;
      (bk.trips || []).forEach((t) => {
        if (t.route_id !== rid || t.service_date !== date || t.booking_mode === 'charter') return;
        const o = ops(t), n = heads(t.pax).total;
        if (o.boat_id) load.set(o.boat_id, (load.get(o.boat_id) || 0) + n);
        o.boat_splits.forEach((s) => load.set(s.boat_id, (load.get(s.boat_id) || 0) + heads(s).total));
        if (!o.boat_id && !o.boat_splits.length) open.push({ bk, t, n });
      });
    });
    const assigned = [], unassigned = [];
    open.forEach(({ t, n }) => {
      let pick = boats.find((d) => (load.get(d.boat_id) || 0) + n <= +d.capacity);
      if (!pick) pick = boats.filter((d) => (load.get(d.boat_id) || 0) + n <= +d.capacity + 2).sort((x, y) => (load.get(x.boat_id) || 0) - (load.get(y.boat_id) || 0))[0];
      if (!pick) { unassigned.push(t.id); return; }
      load.set(pick.boat_id, (load.get(pick.boat_id) || 0) + n);
      ops(t).boat_id = pick.boat_id; assigned.push({ trip_id: t.id, boat_id: pick.boat_id });
    });
    c.touch(date);
    return { service_date: date, route_id: rid, assigned, unassigned };
  });

  /* ── §vans · van groups, members, order, row van fields, van split, stops, drivers (t_vue7c, t_vue7f) ── */
  // State (registered by the test): S().vanGroups (the groups as stored: F.groupsOf(B) builds them from the fixture's parts), S().stops
  // (GET /operations/van-stops), S().drivers ({ [date]: { [van]: { driver, driver_phone, plate } } }), S().board (one day, or by date).
  // The bookings keep their parts as a read shows them (operations.van_parts, each part's `group` the group's ref, van-groups.ts
  // vanPartsView); every write here keeps both in step, then F.vanDay(date) answers GET /operations/van-groups/day from them.
  {
    const PAXK = ['ad', 'chd', 'inf', 'foc'];
    const partN = (p) => PAXK.reduce((n, k) => n + (+p[k] || 0), 0);
    const counts = (t) => { const h = heads(t.pax); return { ad: h.ad, chd: h.chd, inf: h.inf, foc: h.foc }; };
    const groups = () => (Array.isArray(S().vanGroups) ? S().vanGroups : []);
    const stops = () => S().stops || [];
    const gById = (id) => groups().find((g) => g.id === id) || null;
    const gRef = (g) => (g ? { id: g.id, number: g.number, van_id: g.van_id, return_van_id: g.return_van_id, pickup_time: g.pickup_time, pickup_time_end: g.pickup_time_end, pickup_at_pier: g.pickup_at_pier } : null);
    const gidOf = (p) => (p && p.group && p.group.id) || null;
    /** a trip's parts as a read shows them: one whole, ungrouped part when none is stored (partsOrWhole) */
    const partsOf = (t) => { const o = ops(t); if (o.van_parts.length) return o.van_parts; return [{ idx: 0, source: 'main', ...counts(t), sequence: null, group: null, return_van_id: null, alt: null }]; };
    const setParts = (t, parts) => { const o = ops(t); o.van_parts = parts.slice().sort((a, b) => a.idx - b.idx); o.van_parts_version = (+o.van_parts_version || 0) + 1; };
    const active = (b) => b && !LIVE_NOT.includes(b.status);
    const dayTrips = (date, rid) => { const out = []; B().forEach((b) => (b.trips || []).forEach((t) => { if (t.service_date === date && (!rid || t.route_id === rid)) out.push({ b, t }); })); return out; };
    const membersOf = (g) => { const out = []; dayTrips(g.service_date, g.route_id).forEach(({ b, t }) => { if (!active(b)) return; partsOf(t).forEach((p) => { if (gidOf(p) === g.id) out.push({ b, t, p }); }); }); return out; };
    const outSeats = (s) => (s.kind === 'staff' && s.leg !== 'ret' ? +s.pax || 0 : 0);
    const stopsOf = (gid) => stops().filter((s) => s.group_id === gid).sort((a, b) => (a.sequence ?? 9999) - (b.sequence ?? 9999) || String(a.time ?? '~').localeCompare(String(b.time ?? '~')) || String(a.created_at || '').localeCompare(String(b.created_at || '')) || String(a.id).localeCompare(String(b.id)));
    /** every part's group ref from the stored group (a deleted group leaves its parts ungrouped) */
    const sync = () => B().forEach((b) => (b.trips || []).forEach((t) => (ops(t).van_parts || []).forEach((p) => { if (p.group) p.group = gRef(gById(p.group.id)); })));
    const ZR = { PK: 0, KL: 1, RN: 2, NoTransfer: 3, NT: 3 };
    const zoneRank = (z) => (ZR[z] ?? 4);
    /** groupView (van-groups.ts), in the fields the test fixtures answered: members in pickup order, the stops' outbound seats */
    const view = (g) => {
      const mem = membersOf(g).sort((x, y) => (x.p.sequence ?? Infinity) - (y.p.sequence ?? Infinity) || String(x.t.id).localeCompare(String(y.t.id)) || x.p.idx - y.p.idx);
      const cust = mem.reduce((n, m) => n + partN(m.p), 0), seats = stopsOf(g.id).reduce((n, s) => n + outSeats(s), 0);
      return { id: g.id, route_id: g.route_id, service_date: g.service_date, zone: g.zone, number: g.number, van_id: g.van_id, return_van_id: g.return_van_id,
        pickup_time: g.pickup_time, pickup_time_end: g.pickup_time_end, pickup_at_pier: g.pickup_at_pier, display_order: g.display_order, pax: cust + seats, customer_pax: cust,
        stop_seats: seats, stop_seats_return: 0, stops: [],
        members: mem.map(({ b, t, p }) => ({ trip_id: t.id, booking_id: b.id, idx: p.idx, source: p.source, ad: +p.ad || 0, chd: +p.chd || 0, inf: +p.inf || 0, foc: +p.foc || 0, sequence: p.sequence || null,
          pickup_time: null, pickup_time_end: null, pickup_at_pier: false, pickup_text: '', return_van_id: p.return_van_id || null })) };
    };
    const visible = (date, rid) => groups().filter((g) => g.service_date === date && g.route_id === rid)
      .sort((a, b) => zoneRank(a.zone) - zoneRank(b.zone) || String(a.zone).localeCompare(String(b.zone)) || (a.display_order ?? 1e9) - (b.display_order ?? 1e9) || a.number - b.number)
      .map(view).filter((g) => g.members.length > 0 || stopsOf(g.id).length > 0);
    /** zoneOrderVersions: the test's first answer was { PK: 11 }; it moves with the zone's drag order */
    const orderVersions = (date, rid) => { const own = groups().filter((g) => g.service_date === date && g.route_id === rid); const out = {};
      [...new Set(own.map((g) => g.zone))].sort().forEach((z) => { out[z] = 11 + own.filter((g) => g.zone === z && g.display_order != null).reduce((n, g) => n + g.display_order * 7 + 1, 0); }); return out; };
    /** GET /operations/van-groups/day */
    F.vanDay = (date) => {
      const rids = [...new Set((typeof ROUTES !== 'undefined' ? ROUTES : []).map((r) => r.id).concat(groups().filter((g) => g.service_date === date).map((g) => g.route_id)))];
      return { service_date: date, routes: rids.map((rid) => ({ route_id: rid, groups: visible(date, rid), order_versions: orderVersions(date, rid) })) };
    };
    /** the stored groups behind the fixture's parts (each part's `group` names its group) */
    F.groupsOf = (list) => {
      const by = {};
      (list || []).forEach((b) => (b.trips || []).forEach((t) => ((t.operations && t.operations.van_parts) || []).forEach((p) => {
        const g = p.group; if (!g || by[g.id]) return;
        by[g.id] = { id: g.id, service_date: t.service_date, route_id: t.route_id, zone: t.zone || b.pickup_zone || 'PK', number: g.number, van_id: g.van_id || null, return_van_id: g.return_van_id || null,
          pickup_time: g.pickup_time || null, pickup_time_end: g.pickup_time_end || null, pickup_at_pier: !!g.pickup_at_pier, display_order: g.display_order ?? null };
      })));
      return Object.values(by);
    };
    const SELF = ['NoTransfer', 'NT'];
    /** the "no van yet" figures (by-trip routes[].unassigned.van, warnings.van, the van board's unassigned) and the board's return alert, from the parts */
    const vanRecount = (date) => {
      const per = {};
      const ret = {};
      B().forEach((b) => {
        if (!active(b) || WAITING.includes(b.status)) return;
        (b.trips || []).filter((t) => t.service_date === date).forEach((t) => {
          if (t.booking_mode === 'charter') return;
          const parts = partsOf(t);
          if (!b.pickup_self && !SELF.includes(t.zone)) {
            const n = parts.filter((p) => !gidOf(p)).reduce((s, p) => s + partN(p), 0);
            if (n > 0) { const u = per[t.route_id] = per[t.route_id] || { bookings: 0, pax: 0 }; u.bookings += 1; u.pax += n; }
          }
          const drop = b.drop;
          if (drop && drop.separate && !drop.self_return && !ops(t).return_same_van && parts.some((p) => !(p.return_van_id || (p.group && p.group.return_van_id)))) {
            (ret[t.route_id] = ret[t.route_id] || []).push({ booking_id: b.id, pax: heads(t.pax).total });
          }
        });
      });
      const day = (S().byTrip || {})[date];
      if (day && Array.isArray(day.routes)) {
        day.routes.forEach((r) => { r.unassigned = r.unassigned || { boat: { bookings: 0, pax: 0 }, van: { bookings: 0, pax: 0 } }; r.unassigned.van = per[r.route_id] ? { ...per[r.route_id] } : { bookings: 0, pax: 0 }; });
        const listed = new Set(day.routes.map((r) => r.route_id));
        const by = Object.keys(per).filter((k) => listed.has(k)).map((k) => ({ route_id: k, pax: per[k].pax })).sort((a, b) => b.pax - a.pax || a.route_id.localeCompare(b.route_id));
        day.warnings = day.warnings || {};
        day.warnings.van = { bookings: by.reduce((n, x) => n + per[x.route_id].bookings, 0), pax: by.reduce((n, x) => n + x.pax, 0), by_route: by };
      }
      const bd = S().board, bday = bd && (Array.isArray(bd.routes) ? (bd.date === date ? bd : null) : bd[date]);
      if (bday && Array.isArray(bday.routes)) bday.routes.forEach((r) => {
        if (r.unassigned || per[r.route_id]) r.unassigned = per[r.route_id] ? { ...per[r.route_id] } : { bookings: 0, pax: 0 };
        r.return_unarranged = ret[r.route_id] || [];
      });
    };
    F.vanRecount = vanRecount;
    // a test that registered no van groups (S().vanGroups) keeps its parts' groups as the fixture has them: nothing to sync, no van figures to redo
    const done = (date, c) => { if (Array.isArray(S().vanGroups)) { sync(); vanRecount(date); } c.touch(date); };
    /** addParts: the parts join the group after its last member */
    const addParts = (g, refs, self) => {
      let n = membersOf(g).reduce((m, x) => Math.max(m, x.p.sequence || 0), 0);
      (refs || []).forEach((r) => {
        const hit = tripById(r.trip_id || r.booking_trip_id); if (!hit) return;
        const idx = r.idx ?? 0;
        const parts = clone(partsOf(hit.t));
        const p = parts.find((x) => x.idx === idx); if (!p) return;
        p.group = gRef(g); p.sequence = ++n;
        setParts(hit.t, parts);
        if (self === 'clear') hit.b.pickup_self = false;
      });
    };
    /** setGroup: the van, the return van (members stop coming back on the same van), the pickup window (every member's final pickup) */
    const setGroup = (g, body) => {
      const id = (k) => (body[k] === undefined ? undefined : (body[k] || null));
      if (id('van_id') !== undefined) g.van_id = id('van_id');
      if (id('return_van_id') !== undefined) {
        g.return_van_id = id('return_van_id');
        if (g.return_van_id) membersOf(g).forEach(({ t }) => { ops(t).return_same_van = false; });
      }
      if (['pickup_time', 'pickup_time_end', 'pickup_at_pier'].some((k) => body[k] !== undefined)) {
        const w = { start: body.pickup_time || null, end: body.pickup_time_end || null, pier: !!body.pickup_at_pier };
        Object.assign(g, { pickup_time: w.start, pickup_time_end: w.end, pickup_at_pier: w.pier });
        membersOf(g).forEach(({ t, p }) => {
          if (p.source === 'alt_pickup' && p.alt && (p.alt.pick_hotel || p.alt.pick_area_id)) {
            const parts = clone(partsOf(t)); const q = parts.find((x) => x.idx === p.idx);
            q.alt = { ...q.alt, pick_time: w.start, pick_time_end: w.end, pick_at_pier: w.pier, pick_text: null }; setParts(t, parts);
          } else { const o = ops(t); o.pickup_time_final = w.start; o.pickup_time_final_end = w.end; o.pickup_final_at_pier = w.pier; o.pickup_final_text = null; }
        });
      }
    };
    const gAnswer = (g) => ({ ...(visible(g.service_date, g.route_id).find((x) => x.id === g.id) || view(g)), warnings: [] });

    on('POST', /^\/operations\/van-groups$/, (mm, b, c) => {
      const date = b.service_date || b.date, rid = b.route_id;
      const number = groups().filter((g) => g.service_date === date && g.route_id === rid).reduce((m, g) => Math.max(m, g.number), 0) + 1;
      const g = { id: 'vgrp_' + rid + '_' + date + '_' + number, service_date: date, route_id: rid, zone: b.zone, number, van_id: null, return_van_id: null, pickup_time: null, pickup_time_end: null, pickup_at_pier: false, display_order: null };
      if (!Array.isArray(S().vanGroups)) S().vanGroups = [];
      groups().push(g);
      addParts(g, b.members, b.self_arrive);
      if (b.van_id) setGroup(g, { van_id: b.van_id });
      done(date, c);
      return gAnswer(g);
    });
    on('POST', /^\/operations\/van-groups\/clear$/, (mm, b, c) => {
      const date = b.service_date || b.date, rid = b.route_id;
      groups().forEach((g) => { if (g.service_date === date && g.route_id === rid) g.van_id = null; });
      done(date, c);
      return { service_date: date, route_id: rid, groups: visible(date, rid) };
    });
    on('PUT', /^\/operations\/van-groups\/order$/, (mm, b, c) => {
      const date = b.service_date || b.date, rid = b.route_id, ids = b.clear === true ? [] : (b.group_ids || []);
      groups().forEach((g) => { if (g.service_date === date && g.route_id === rid && g.zone === b.zone) g.display_order = ids.includes(g.id) ? ids.indexOf(g.id) + 1 : null; });
      done(date, c);
      return { service_date: date, route_id: rid, groups: visible(date, rid), order_versions: orderVersions(date, rid) };
    });
    on('POST', /^\/operations\/van-groups\/([^/]+)\/members$/, (mm, b, c) => {
      const g = gById(dec(mm[1])); if (!g) return undefined;
      addParts(g, b.members, b.self_arrive); done(g.service_date, c);
      return gAnswer(g);
    });
    on('PATCH', /^\/operations\/van-groups\/([^/]+)$/, (mm, b, c) => {
      const g = gById(dec(mm[1])); if (!g) return undefined;
      setGroup(g, b); done(g.service_date, c);
      return gAnswer(g);
    });
    on('PUT', /^\/operations\/van-groups\/([^/]+)\/order$/, (mm, b, c) => {
      const g = gById(dec(mm[1])); if (!g) return undefined;
      if (b.clear === true) membersOf(g).forEach(({ t, p }) => { const parts = clone(partsOf(t)); parts.find((x) => x.idx === p.idx).sequence = null; setParts(t, parts); });
      else (b.members || []).forEach((r, i) => { const hit = tripById(r.trip_id); if (!hit) return; const parts = clone(partsOf(hit.t)); const q = parts.find((x) => x.idx === (r.idx ?? 0)); if (q) { q.sequence = i + 1; setParts(hit.t, parts); } });
      done(g.service_date, c);
      return gAnswer(g);
    });
    on('DELETE', /^\/operations\/van-groups\/([^/]+)$/, (mm, b, c) => {
      const g = gById(dec(mm[1])); if (!g) return undefined;
      dayTrips(g.service_date, g.route_id).forEach(({ t }) => {
        const parts = clone(partsOf(t));
        if (!parts.some((p) => gidOf(p) === g.id)) return;
        parts.forEach((p) => { if (gidOf(p) === g.id) { p.group = null; p.sequence = null; p.return_van_id = null; } });
        setParts(t, parts);
      });
      groups().splice(groups().indexOf(g), 1);
      done(g.service_date, c);
      return {};
    });
    // PATCH /operations/trip-ops/{trip_id} with van_parts (setTripParts): the boat / pickup fields as the handler above, then the parts replaced
    // whole (an alternate pickup keeps its point, its own window from pick_time / pick_time_end / pick_at_pier); a part with a return van
    // stops the trip coming back on the same van
    const tripOpsRe = /^\/operations\/trip-ops\/([^/]+)$/;
    const coreTripOps = H.find((h) => h[0] === 'PATCH' && String(h[1]) === String(tripOpsRe))[2];
    H.unshift(['PATCH', tripOpsRe, (mm, b, c) => {
      const out = coreTripOps(mm, b, c); if (out === undefined) return out;
      const hit = tripById(dec(mm[1]));
      if (b.van_parts !== undefined) {
        const cur = partsOf(hit.t);
        const rows = (b.van_parts && b.van_parts.length) ? b.van_parts : [{ idx: 0, ...counts(hit.t), group_id: null, sequence: null, return_van_id: null }];
        const parts = rows.map((r) => {
          const kept = cur.find((p) => p.idx === r.idx && p.source === 'alt_pickup');
          let alt = null;
          if (kept && kept.alt) {
            alt = { ...kept.alt };
            const w = ['pick_time', 'pick_time_end', 'pick_at_pier'].some((k) => r[k] !== undefined);
            if (w) { alt.pick_time = r.pick_time || null; alt.pick_time_end = r.pick_time_end || null; alt.pick_at_pier = !!r.pick_at_pier; }
            if (r.pick_text !== undefined) alt.pick_text = r.pick_text || null; else if (w) alt.pick_text = null;
          }
          return { idx: r.idx, source: kept ? 'alt_pickup' : r.idx === 0 ? 'main' : 'manual', ad: +r.ad || 0, chd: +r.chd || 0, inf: +r.inf || 0, foc: +r.foc || 0,
            sequence: r.sequence ?? null, group: gRef(r.group_id ? gById(r.group_id) : null), return_van_id: r.return_van_id || null, alt };
        });
        setParts(hit.t, parts);
        if (parts.some((p) => p.return_van_id)) ops(hit.t).return_same_van = false;
      }
      done(hit.t.service_date, c);
      return { trip: clone(hit.t), warnings: [] };
    }]);
    // POST …/van-split {ad, chd, inf, foc} (van-split.ts planSplit): the heads leave the main part for a new, ungrouped manual part
    on('POST', /^\/operations\/trip-ops\/([^/]+)\/van-split$/, (mm, b, c) => {
      const hit = tripById(dec(mm[1])); if (!hit) return undefined;
      const parts = clone(partsOf(hit.t)), main = parts.find((p) => p.idx === 0);
      PAXK.forEach((k) => { main[k] = (+main[k] || 0) - (+b[k] || 0); });
      const next = Math.max(...parts.map((p) => p.idx)) + 1;
      parts.push({ idx: next, source: 'manual', ad: +b.ad || 0, chd: +b.chd || 0, inf: +b.inf || 0, foc: +b.foc || 0, sequence: null, group: null, return_van_id: null, alt: null });
      setParts(hit.t, parts); done(hit.t.service_date, c);
      return { trip: clone(hit.t), warnings: [], new_idx: next };
    });
    // POST …/van-unsplit (planUnsplit): one main part again with the first part's group, order and return van; alternate pickups stay, ungrouped
    on('POST', /^\/operations\/trip-ops\/([^/]+)\/van-unsplit$/, (mm, b, c) => {
      const hit = tripById(dec(mm[1])); if (!hit) return undefined;
      const cur = clone(partsOf(hit.t));
      if (cur.length > 1) {
        const first = cur[0], alt = cur.filter((p) => p.source === 'alt_pickup'), tot = counts(hit.t), main = {};
        PAXK.forEach((k) => { main[k] = tot[k] - alt.reduce((s, p) => s + (+p[k] || 0), 0); });
        const rows = [];
        if (partN(main) > 0) rows.push({ idx: 0, source: 'main', ...main, sequence: first.sequence ?? null, group: first.group || null, return_van_id: first.return_van_id || null, alt: null });
        alt.forEach((p) => rows.push({ ...p, group: null, sequence: null, return_van_id: null }));
        setParts(hit.t, rows);
      }
      done(hit.t.service_date, c);
      return { trip: clone(hit.t), warnings: [] };
    });
    // van stops (operations.ts · parseStopFields / stopView): a ride-along (staff) takes `pax` seats, cargo none; the area's name copied
    const areaName = (id, fallback) => { const a = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).find((x) => x && x.id === id); return a ? a.name : fallback; };
    const stopFields = (body, cur) => {
      const has = (k) => body[k] !== undefined;
      const text = (k, fb) => (!has(k) ? fb : body[k] === null ? null : (String(body[k]).trim() || null));
      const kind = has('kind') ? body.kind : (cur ? cur.kind : 'staff');
      const pax = kind === 'staff' ? (has('pax') ? +body.pax : (cur && cur.kind === 'staff' ? cur.pax : 0)) : 0;
      let pay = cur ? cur.pay : null;
      if (has('pay')) {
        if (body.pay === null) pay = null;
        else { const amount = Math.round(Number(body.pay.amount) * 100) / 100; const who = body.pay.who || (cur && cur.pay && cur.pay.who) || 'pier';
          const same = cur && cur.pay && cur.pay.amount === amount;
          pay = !amount ? null : { amount, who, method: who === 'office' ? 'transfer' : (body.pay.method || (cur && cur.pay && cur.pay.method) || 'cash'), got_at: same ? cur.pay.got_at : null, got_by: same ? cur.pay.got_by : null }; }
      }
      const area_id = text('area_id', cur ? cur.area_id : null);
      let area = text('area', cur ? cur.area : null);
      if (area_id && !(cur && area_id === cur.area_id && cur.area !== null)) area = areaName(area_id, area);
      return { kind, label: text('label', cur ? cur.label : null), pax, time: text('time', cur ? cur.time : null), place: text('place', cur ? cur.place : null), area_id, area,
        leg: has('leg') ? body.leg : (cur ? cur.leg : 'out'), phone: text('phone', cur ? cur.phone : null), note: text('note', cur ? cur.note : null),
        sequence: has('sequence') ? body.sequence : (cur ? cur.sequence : null), pay };
    };
    const stopView = (s) => ({ ...clone(s), seats: s.kind === 'staff' ? Math.max(0, +s.pax || 0) : 0 });
    on('POST', /^\/operations\/van-stops$/, (mm, b, c) => {
      const g = gById(b.group_id); if (!g || !S().stops) return undefined;
      const s = { id: 'vs_new' + (S().stops.length + 1), service_date: g.service_date, route_id: g.route_id, group_id: g.id, ...stopFields(b), checked_in: null,
        created_at: new Date().toISOString(), created_by: 'test', updated_at: null, updated_by: null };
      s.seats = stopView(s).seats;
      S().stops.push(s); done(g.service_date, c);
      return stopView(s);
    });
    on('PATCH', /^\/operations\/van-stops\/([^/]+)$/, (mm, b, c) => {
      const s = stops().find((x) => x.id === dec(mm[1])); if (!s) return undefined;
      const g = b.group_id !== undefined ? gById(b.group_id) : null;
      Object.assign(s, stopFields(b, s), g ? { group_id: g.id, service_date: g.service_date, route_id: g.route_id } : {}, { updated_at: new Date().toISOString(), updated_by: 'test' });
      s.seats = stopView(s).seats;
      done(s.service_date, c);
      return stopView(s);
    });
    on('DELETE', /^\/operations\/van-stops\/([^/]+)$/, (mm, b, c) => {
      const list = stops(), i = list.findIndex((x) => x.id === dec(mm[1])); if (i < 0) return undefined;
      const [s] = list.splice(i, 1); done(s.service_date, c);
      return {};
    });
    // PUT /operations/van-days/{date}/{van} (applyVanDayPatch): the driver, phone (or driver_phone) and plate of that van that day
    on('PUT', /^\/operations\/van-days\/([^/]+)\/([^/]+)$/, (mm, b, c) => {
      const date = dec(mm[1]), van = dec(mm[2]), s = S();
      if (!s.drivers) return undefined;
      const day = s.drivers[date] = s.drivers[date] || {};
      const cur = day[van] = day[van] || { driver: null, driver_phone: null, plate: null };
      if (b.driver !== undefined) cur.driver = b.driver || null;
      if (b.driver_phone !== undefined || b.phone !== undefined) cur.driver_phone = (b.driver_phone !== undefined ? b.driver_phone : b.phone) || null;
      if (b.plate !== undefined) cur.plate = b.plate || null;
      c.touch(date);
      return { van_id: van, service_date: date, route_ids: [], zone_on: null, usable: true, status_on: null, ...cur };
    });
  }
  /* ── end §vans ── */

  /* ── §money · re-confirm, restore, turn-back, notify, invoice / payment, + Lock seats (t_vue7d, t_vue7e) ── */
  // the server stamps "now": one instant per run, so legacy's side and Vue's side get the same stamp (hooks.now overrides it)
  const M_NOW = new Date().toISOString();
  const mNow = () => F.hooks.now || M_NOW;
  const mHm = (iso) => { const d = new Date(new Date(iso).getTime() + 7 * 3600000); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const mBk = (p) => bkById(dec(p.split('/')[3]));
  /** GET /operations/by-trip warnings.reconfirm (by-trip.ts): every live booking with a trip that day whose re-confirm is not done, by its first trip's route */
  const mRcRecount = (date) => {
    const day = (S().byTrip || {})[date]; if (!day) return;
    const by = {}; let n = 0, pax = 0;
    B().forEach((b) => {
      if (!live(b)) return;
      const trips = (b.trips || []).filter((t) => t.service_date === date); if (!trips.length) return;
      if (b.reconfirm && b.reconfirm.status === 'done') return;
      const k = trips.reduce((s, t) => s + (+t.pax_total || heads(t.pax).total), 0);
      n += 1; pax += k; by[trips[0].route_id] = (by[trips[0].route_id] || 0) + k;
    });
    day.warnings = day.warnings || {};
    day.warnings.reconfirm = { bookings: n, pax, by_route: Object.keys(by).map((r) => ({ route_id: r, pax: by[r] })).sort((a, b) => b.pax - a.pax || a.route_id.localeCompare(b.route_id)) };
  };
  /** /v1/availability's booked / free seats of a route-day move with a booking that comes back or goes */
  const mAvail = (rid, date, d) => { const a = (S().avail || []).find((x) => x.route_id === rid && x.service_date === date); if (!a) return; a.booked_pax = (+a.booked_pax || 0) + d; a.available_seats = (+a.available_seats || 0) - d; };
  // PUT /v1/bookings/{id}/reconfirm {status, via} (reconfirm.ts withStatus): from the ops board the record is replaced whole, the sent mark goes · answers the booking
  on('PUT', /^\/v1\/bookings\/([^/]+)\/reconfirm$/, (mm, b) => {
    const bk = mBk('/v1/bookings/' + mm[1]); if (!bk) return undefined;
    const keep = b.via === 'reconfirm' && bk.reconfirm ? bk.reconfirm : {};
    bk.reconfirm = Object.assign({ sent_at: null, sent_by: null }, keep, { status: b.status, via: b.via || 'reconfirm', at: mNow(), by: 'test' });
    bk.reconfirm.sent = !!bk.reconfirm.sent_at;
    new Set((bk.trips || []).map((t) => t.service_date)).forEach(mRcRecount);
    return clone(bk);
  });
  // DELETE /v1/bookings/{id}/reconfirm[?all=true] (withoutStatus): the record goes (a list already sent stays sent unless all)
  on('DELETE', /^\/v1\/bookings\/([^/]+)\/reconfirm$/, (mm) => {
    const bk = mBk('/v1/bookings/' + mm[1]); if (!bk) return undefined;
    bk.reconfirm = null;
    new Set((bk.trips || []).map((t) => t.service_date)).forEach(mRcRecount);
    return clone(bk);
  });
  // POST /v1/bookings/{id}/restore (store.restoreBooking): back to confirmed, the cancellation goes, the version moves · answers the booking + warnings
  on('POST', /^\/v1\/bookings\/([^/]+)\/restore$/, (mm, b, c) => {
    const bk = mBk('/v1/bookings/' + mm[1]); if (!bk) return undefined;
    const was = live(bk);
    bk.status = 'confirmed'; bk.cancellation = null; bk.cancellation_reason = null; bump(bk);
    (bk.trips || []).forEach((t) => { if (!was) mAvail(t.route_id, t.service_date, +t.pax_total || heads(t.pax).total); c.touch(t.service_date); mRcRecount(t.service_date); });
    return Object.assign(clone(bk), { warnings: [] });
  });
  // PUT /operations/trip-ops/{trip}/turn-back (turn-back.ts planTurnBack): heads = the pier check-in's counted heads, else the trip's;
  // a first save stamps at / hm / by, an edit keeps them and stamps edited_at; the money is stamped on every save · answers { trip }
  on('PUT', /^\/operations\/trip-ops\/([^/]+)\/turn-back$/, (mm, b) => {
    const hit = tripById(dec(mm[1])); if (!hit) return undefined;
    const o = ops(hit.t), cur = o.turn_back || null, now = mNow();
    const pier = ((o.checkins && o.checkins.pier) || []).filter((x) => x.actual_pax !== null && x.actual_pax !== undefined);
    const pax = pier.length ? pier.reduce((s, x) => s + (+x.actual_pax || 0), 0) : (+hit.t.pax_total || heads(hit.t.pax).total);
    const txt = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
    const m = b.money || {}, kind = m.kind || 'pending';
    o.turn_back = { reason: b.reason, note: txt(b.note), pax,
      money: { kind, pct: kind === 'refund' ? (+m.pct || null) : null, amt: kind === 'refund' ? (+m.amt || null) : null, note: txt(m.note), by: 'test', at: now },
      at: cur ? cur.at : now, hm: cur ? cur.hm : mHm(now), by: cur ? cur.by : 'test', edited_at: cur ? now : null };
    return { trip: clone(hit.t) };
  });
  on('DELETE', /^\/operations\/trip-ops\/([^/]+)\/turn-back$/, (mm) => {
    const hit = tripById(dec(mm[1])); if (!hit) return undefined;
    ops(hit.t).turn_back = null;
    return { trip: clone(hit.t) };
  });
  /** a closure's counts / pax (weather.ts closureView) and the closed route's "not resolved" figure on the day (by-trip cancelled_trip.pending) */
  const mClosure = (id) => (S().closures || {})[id] || null;
  const mClosureView = (cl) => {
    const counts = { awaiting: 0, notified: 0, resolved: 0 }, pax = { pending: 0, cancelled: 0, rescheduled: 0, moved: 0, partner: 0, total: 0 };
    (cl.bookings || []).forEach((e) => {
      counts[e.status] = (counts[e.status] || 0) + 1;
      if (e.status !== 'resolved') pax.pending += e.pax; else if (e.outcome === 'reschedule') pax.rescheduled += e.pax;
      else if (e.outcome === 'move') { pax.rescheduled += e.pax; pax.moved += e.pax; } else if (e.outcome === 'partner') pax.partner += e.pax; else pax.cancelled += e.pax;
      pax.total += e.pax;
    });
    cl.counts = counts; cl.pax = pax;
    const day = (S().byTrip || {})[cl.service_date];
    if (day) {
      const open = (cl.bookings || []).filter((e) => e.status !== 'resolved').length;
      (day.routes || []).forEach((r) => { if (r.route_id === cl.route_id && r.cancelled_trip) r.cancelled_trip.pending = open; });
      if (day.cancelled_trip) day.cancelled_trip.pending = (day.routes || []).reduce((s, r) => s + ((r.cancelled && r.cancelled_trip && r.cancelled_trip.pending) || 0), 0);
    }
    return clone(cl);
  };
  // POST /v1/weather-closures/{id}/bookings/{booking}/notify (planNotify): awaiting → notified, stamped · answers the closure with its follow-ups
  on('POST', /^\/v1\/weather-closures\/([^/]+)\/bookings\/([^/]+)\/notify$/, (mm) => {
    const cl = mClosure(dec(mm[1])); if (!cl) return undefined;
    const e = (cl.bookings || []).find((x) => x.booking_id === dec(mm[2])); if (!e) return undefined;
    Object.assign(e, { status: 'notified', notified_at: mNow() });
    return mClosureView(cl);
  });
  // POST …/undo-partner (planUndoPartner): back to notified, the outcome and its partner record go, the booking's version moves
  on('POST', /^\/v1\/weather-closures\/([^/]+)\/bookings\/([^/]+)\/undo-partner$/, (mm) => {
    const cl = mClosure(dec(mm[1])); if (!cl) return undefined;
    const e = (cl.bookings || []).find((x) => x.booking_id === dec(mm[2])); if (!e) return undefined;
    Object.assign(e, { status: 'notified', outcome: null, new_date: null, new_route_id: null, resolved_at: null, resolved_by: null, partner: null });
    bump(bkById(e.booking_id));
    return mClosureView(cl);
  });
  /** the invoice as GET /v1/invoices/{id} answers it, from the briefs the bookings carry (invoices.ts bookingInvoice) */
  const mInvBks = (id) => B().filter((x) => x.invoice && x.invoice.id === id);
  const mInvFull = (id, extra) => { const bs = mInvBks(id), i = bs[0] && bs[0].invoice; if (!i) return undefined;
    return Object.assign({ agent_id: bs[0].agent_id, booking_ids: bs.map((x) => x.id), payments: [] }, clone(i), extra || {}); };
  const mPayState = (i) => (i.status === 'paid' ? 'paid' : (+i.paid || 0) > 0 ? 'partial' : 'invoiced');
  /** GET /v1/invoices [?booking_id=] (the list legacy's finance store reloads after a change, 30-ops-money loadAll / acctCreateFeeInvoice):
      every invoice the bookings carry, as GET /v1/invoices/{id} answers it */
  F.invoices = (q) => ({ invoices: [...new Set(B().filter((x) => x.invoice && (!q || !q.booking_id || x.id === q.booking_id)).map((x) => x.invoice.id))].map((id) => mInvFull(id)) });
  F.invoice = (id) => mInvFull(id);
  // POST /v1/invoices {agent_id, booking_ids, …} (issueInvoice): one invoice over the bookings' amounts owed, each booking carries it · 201 the invoice
  on('POST', /^\/v1\/invoices$/, (mm, b) => {
    const bs = (b.booking_ids || []).map(bkById).filter(Boolean); if (!bs.length) return undefined;
    const n = B().filter((x) => x.invoice).length + 1, id = 'inv-f' + n;
    const total = bs.reduce((s, x) => s + (x.owed != null ? +x.owed : +x.total || 0), 0);
    const brief = { id, number: 'INV-F' + n, kind: b.kind === 'prepay' ? 'prepay' : 'booking', fee_type: null, status: 'issued', total, paid: 0, balance: total, received: 0 };
    bs.forEach((x) => { x.invoice = clone(brief); x.payment_state = 'invoiced'; });
    return mInvFull(id);
  });
  // POST /v1/invoices/{id}/payments: one handler for both tests, in §sales below
  // POST /v1/seat-locks (a day lock, seat-locks.ts create): the lock as GET /v1/seat-locks lists it, holding its seats; the route-day's
  // locked_pax goes up and its free seats down (/v1/availability) · 201 the lock
  on('POST', /^\/v1\/seat-locks$/, (mm, b) => {
    if (!Array.isArray(S().locks) || b.boat_id || b.scope === 'boat' || !b.route_id) return undefined;
    const date = b.service_date || b.date, qty = +b.qty || 0;
    const lock = Object.assign({}, clone(b), { id: 'lk-f' + (S().locks.length + 1), route_id: b.route_id, service_date: date, qty, drawn_pax: 0, used_pax: 0, remaining_pax: qty, held_pax: qty,
      allocated_pax: 0, sub_group_room: qty, holding: true, state: 'active', release_at: null, overdue: false, status: 'active', created_at: mNow(), created_by: 'test', parent_id: null });
    S().locks.push(lock);
    const a = (S().avail || []).find((x) => x.route_id === b.route_id && x.service_date === date);
    if (a) { a.locked_pax = (+a.locked_pax || 0) + qty; a.available_seats = (+a.available_seats || 0) - qty; }
    return clone(lock);
  });
  // §vue7m · a trip's lock row (seat-lock-service.ts): POST …/confirm-pending puts the round's pending seats into the lock (they hold now);
  // POST …/release-departure gives the round's held seats back to the pool · the route-day's locked_pax / free seats follow · 200 the lock
  const lockRow = (id) => (Array.isArray(S().locks) ? S().locks.find((l) => l.id === id) : null);
  const lockAvail = (l, d) => { const a = (S().avail || []).find((x) => x.route_id === l.route_id && x.service_date === l.service_date); if (a) { a.locked_pax = (+a.locked_pax || 0) + d; a.available_seats = (+a.available_seats || 0) - d; } };
  on('POST', /^\/v1\/seat-locks\/([^/]+)\/confirm-pending$/, (mm) => {
    const l = lockRow(decodeURIComponent(mm[1])); if (!l) return undefined;
    const n = +l.pending_pax || 0;
    Object.assign(l, { pending_pax: 0, held_pax: (+l.held_pax || 0) + n, remaining_pax: (+l.remaining_pax || 0) + n, sub_group_room: (+l.sub_group_room || 0) + n, version: (+l.version || 1) + 1 });
    lockAvail(l, n);
    return clone(l);
  });
  on('POST', /^\/v1\/seat-locks\/([^/]+)\/release-departure$/, (mm) => {
    const l = lockRow(decodeURIComponent(mm[1])); if (!l) return undefined;
    const n = +l.held_pax || 0;
    Object.assign(l, { released_pax: (+l.released_pax || 0) + n, held_pax: 0, remaining_pax: 0, sub_group_room: 0, holding: false, overdue: false, status: 'released', state: 'released', version: (+l.version || 1) + 1 });
    lockAvail(l, -n);
    return clone(l);
  });
  // §vue7n · the lock windows By trip opens (seat-locks.ts): POST …/add {pax} adds held seats; POST …/release {pax} gives seats back
  // (a whole-boat hold: {} gives the boat back); POST …/sub-groups {sub_name, pax} carves a sub-group out of the parent's room;
  // PATCH /v1/seat-locks/{id} changes a hold's holder / boat / expiry / note · the route-day's locked_pax / free seats follow · 200 the lock
  // (a pending add, {pending}, is the server's split / wait: not faked)
  on('POST', /^\/v1\/seat-locks\/([^/]+)\/add$/, (mm, b) => {
    const l = lockRow(decodeURIComponent(mm[1])); const n = +b.pax || 0; if (!l || n <= 0 || b.pending) return undefined;
    Object.assign(l, { pax: (+l.pax || 0) + n, held_pax: (+l.held_pax || 0) + n, remaining_pax: (+l.remaining_pax || 0) + n, sub_group_room: (+l.sub_group_room || 0) + n, version: (+l.version || 1) + 1 });
    lockAvail(l, n);
    return clone(l);
  });
  on('POST', /^\/v1\/seat-locks\/([^/]+)\/release$/, (mm, b) => {
    const l = lockRow(decodeURIComponent(mm[1])); if (!l) return undefined;
    if (l.boat_id) { Object.assign(l, { status: 'released', state: 'released', holding: false, version: (+l.version || 1) + 1 }); return clone(l); }
    const n = Math.min(+b.pax || 0, +l.held_pax || 0); if (n <= 0) return undefined;
    Object.assign(l, { pax: (+l.pax || 0) - n, released_pax: (+l.released_pax || 0) + n, held_pax: (+l.held_pax || 0) - n, remaining_pax: Math.max(0, (+l.remaining_pax || 0) - n),
      sub_group_room: Math.max(0, (+l.sub_group_room || 0) - n), version: (+l.version || 1) + 1 });
    lockAvail(l, -n);
    return clone(l);
  });
  on('POST', /^\/v1\/seat-locks\/([^/]+)\/sub-groups$/, (mm, b) => {
    const p = lockRow(decodeURIComponent(mm[1])); const n = +b.pax || 0; if (!p || n <= 0 || !b.sub_name) return undefined;
    const kid = Object.assign(clone(p), { id: p.id + '-s' + (S().locks.length + 1), parent_id: p.id, sub_name: String(b.sub_name), pax: n, pending_pax: 0, released_pax: 0, drawn_pax: 0, used_pax: 0,
      remaining_pax: n, held_pax: n, allocated_pax: 0, sub_group_room: n, reason: b.reason || null, log: [], version: 1 });
    S().locks.push(kid);
    Object.assign(p, { allocated_pax: (+p.allocated_pax || 0) + n, sub_group_room: Math.max(0, (+p.sub_group_room || 0) - n), version: (+p.version || 1) + 1 });
    return Object.assign(clone(kid), { adjusted_pax: 0 });
  });
  on('PATCH', /^\/v1\/seat-locks\/([^/]+)$/, (mm, b) => {
    const l = lockRow(decodeURIComponent(mm[1])); if (!l) return undefined;
    ['holder_type', 'agent_id', 'holder_name', 'boat_id', 'boat_deal', 'min_capacity', 'expiry', 'expiry_time', 'reason', 'route_id', 'service_date'].forEach((k) => { if (k in b) l[k] = b[k]; });
    l.version = (+l.version || 1) + 1;
    return clone(l);
  });
  // §vue7n · POST /v1/bookings/{id}/approve (bookings.ts approve): the waiting booking is confirmed, its pending approval decided;
  // by-trip counts it on its route-days from now on · 200 the booking (+ warnings)
  on('POST', /^\/v1\/bookings\/([^/]+)\/approve$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); if (!b || !WAITING.includes(b.status)) return undefined;
    const ap = (b.approvals || []).filter((a) => a && a.status === 'pending').pop();
    if (ap) Object.assign(ap, { status: 'approved', decided_by: 'test', decided_at: mNow() });
    b.status = 'confirmed'; bump(b);
    (b.trips || []).forEach((t) => c.touch(t.service_date));
    [...new Set((b.trips || []).map((t) => t.service_date))].forEach((d) => reavail(d));
    return Object.assign(clone(b), { warnings: [] });
  });
  /* ── end §money ── */

  /* ── §upgrades · zone change, route upgrade / undo, whole-van upgrade / undo, boat split fill (t_vue7g) ── */
  // (⚡ POST …/boat-split/fill is a read: the test answers it, nothing changes)
  const routeNm = (rid) => { const r = (typeof ROUTES !== 'undefined' ? ROUTES : []).find((x) => x.id === rid); return (r && r.name) || rid; };
  /** a trip moved to another route (operations.ts retrip · clearedOnMove): its boat, final pickup, return van and van parts go */
  const moveTrip = (t, to) => {
    const o = ops(t);
    t.route_id = to;
    Object.assign(o, { boat_id: null, boat_splits: [], boat_pulled: false, pickup_time_final: null, pickup_time_final_end: null, pickup_final_at_pier: false, pickup_final_text: null, return_same_van: false, van_parts: [] });
  };
  /** /v1/availability follows the moved heads: booked = the live trips on the route-day, free = the sold boats' seats less booked and locked */
  const reavail = (date) => (S().avail || []).filter((a) => a.service_date === date).forEach((a) => {
    let n = 0;
    B().forEach((b) => { if (live(b) && !WAITING.includes(b.status)) (b.trips || []).forEach((t) => { if (t.route_id === a.route_id && t.service_date === date && t.booking_mode !== 'charter') n += heads(t.pax).total; }); });
    const cap = (a.deployments || []).filter((d) => !d.chartered).reduce((s, d) => s + (+d.capacity || 0), 0);
    a.booked_pax = n; a.available_seats = cap - n - (+a.locked_pax || 0);
  });
  const upSale = (id, charge, to, reason, now) => ({ id, label: 'Upgrade > ' + routeNm(to), sell_price: charge, to_company: charge, commission: 0, seller: null, note: reason, collected: false, settle: 'pending',
    method: 'cash', fee_pct: 0, fee: 0, customer_paid: charge, at: now, slips: [] });
  const groupsOn = (date, rid) => { const by = {}; B().forEach((b) => (b.trips || []).forEach((t) => { if (t.route_id === rid && t.service_date === date) ops(t).van_parts.forEach((p) => { if (p.group) by[p.group.id] = p.group; }); })); return Object.values(by); };
  const membersOf = (gid) => { const out = []; B().forEach((b) => { if (live(b)) (b.trips || []).forEach((t) => { if (ops(t).van_parts.some((p) => p.group && p.group.id === gid)) out.push({ b, t }); }); }); return out; };
  // POST /v1/bookings/{id}/upgrade { trip_id, to_route_id, reason, charge, kind, boat_id } (operations.ts): the trip moves (boat, van cleared),
  // a charge adds an upgrade sale, the upgrade in force is kept on the trip, a promise lands on its boat · answers the booking
  on('POST', /^\/v1\/bookings\/([^/]+)\/upgrade$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); const t = b && (b.trips || []).find((x) => x.id === body.trip_id); if (!t) return undefined;
    const now = new Date().toISOString(), from = t.route_id, charge = +body.charge || 0, kind = body.kind === 'promise' ? 'promise' : 'fill';
    moveTrip(t, body.to_route_id);
    let upId = null;
    if (charge > 0) { upId = 'up_' + Date.now(); b.upgrades = (b.upgrades || []).concat([upSale(upId, charge, body.to_route_id, body.reason, now)]); }
    ops(t).upgrade = { from_route_id: from, to_route_id: body.to_route_id, to_date: t.service_date, reason: body.reason, charge, upgrade_id: upId, at: now, by: 'test', kind,
      promised_boat_id: kind === 'promise' ? body.boat_id : null };
    if (kind === 'promise' && body.boat_id) ops(t).boat_id = body.boat_id;
    bump(b); reavail(t.service_date); c.touch(t.service_date);
    return clone(b);
  });
  // POST /v1/bookings/{id}/upgrade/undo { trip_id }: back to the route it came from (boat, van cleared), an uncollected charge goes
  on('POST', /^\/v1\/bookings\/([^/]+)\/upgrade\/undo$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); const t = b && (b.trips || []).find((x) => x.id === body.trip_id); const u = t && ops(t).upgrade; if (!u) return undefined;
    moveTrip(t, u.from_route_id);
    ops(t).upgrade = null;
    const sale = (b.upgrades || []).find((x) => x.id === u.upgrade_id);
    if (sale && !sale.collected) b.upgrades = b.upgrades.filter((x) => x !== sale);
    bump(b); reavail(t.service_date); c.touch(t.service_date);
    return clone(b);
  });
  // POST /operations/van-groups/{id}/upgrade { to_route_id, reason, charge, pickup_time? } (operations.ts): every trip of the group moves with its
  // van parts (the group takes the next number on the new route), its boat cleared; a new pickup time becomes each trip's final pickup; a charge
  // adds an upgrade sale to each booking · answers the group
  on('POST', /^\/operations\/van-groups\/([^/]+)\/upgrade$/, (mm, body, c) => {
    const gid = dec(mm[1]), mem = membersOf(gid); if (!mem.length) return undefined;
    const g0 = ops(mem[0].t).van_parts.find((p) => p.group && p.group.id === gid).group, from = mem[0].t.route_id, date = mem[0].t.service_date, to = body.to_route_id;
    const toNo = groupsOn(date, to).reduce((m, g) => Math.max(m, +g.number || 0), 0) + 1, charge = +body.charge || 0, now = new Date().toISOString(), key = 'uv_' + Date.now();
    const changed = !!body.pickup_time;
    let n = 0, pax = 0;
    mem.forEach(({ b, t }) => {
      const o = ops(t), parts = clone(o.van_parts), was = { t: o.pickup_time_final || null, e: o.pickup_time_final_end || null, p: !!o.pickup_final_at_pier }, rsv = !!o.return_same_van;
      const saleId = charge > 0 ? 'up_' + Date.now() + '_' + (++n) : null;
      moveTrip(t, to);
      parts.forEach((p) => { if (p.group && p.group.id === gid) p.group = Object.assign({}, p.group, { number: toNo }, changed ? { pickup_time: body.pickup_time } : {}); });
      o.van_parts = parts; o.return_same_van = rsv;
      if (changed) Object.assign(o, { pickup_time_final: body.pickup_time, pickup_time_final_end: body.pickup_time_end || null, pickup_final_at_pier: !!body.pickup_at_pier });
      else Object.assign(o, { pickup_time_final: was.t, pickup_time_final_end: was.e, pickup_final_at_pier: was.p });
      if (saleId) b.upgrades = (b.upgrades || []).concat([upSale(saleId, charge, to, body.reason, now)]);
      o.upgrade = { from_route_id: from, to_route_id: to, to_date: date, kind: 'fill', reason: body.reason, charge, upgrade_id: saleId, at: now, by: 'test', promised_boat_id: null,
        van: { key, group_id: gid, from_number: g0.number, to_number: toNo, van_id: g0.van_id, pickup_time: was.t, pickup_time_end: was.e, pickup_at_pier: was.p, group_pickup_time: g0.pickup_time || null, pickup_changed: changed } };
      pax += heads(t.pax).total; bump(b);
    });
    reavail(date); c.touch(date);
    return Object.assign({}, g0, { route_id: to, number: toNo, service_date: date, upgraded: mem.length, pax, key, from_route_id: from, from_number: g0.number });
  });
  // POST /operations/van-groups/{id}/upgrade/undo: every trip back to its route with its van, the group back to its old number when free,
  // the pickup as it was when the upgrade changed it, an uncollected charge removed
  on('POST', /^\/operations\/van-groups\/([^/]+)\/upgrade\/undo$/, (mm, body, c) => {
    const gid = dec(mm[1]), mem = membersOf(gid); if (!mem.length || mem.some(({ t }) => !(ops(t).upgrade && ops(t).upgrade.van))) return undefined;
    const v = ops(mem[0].t).upgrade.van, from = ops(mem[0].t).upgrade.from_route_id, date = mem[0].t.service_date;
    const nums = groupsOn(date, from).map((g) => +g.number || 0), back = v.from_number > 0 && !nums.includes(v.from_number) ? v.from_number : nums.reduce((m, x) => Math.max(m, x), 0) + 1;
    let pax = 0;
    mem.forEach(({ b, t }) => {
      const o = ops(t), u = o.upgrade, parts = clone(o.van_parts), keep = { t: o.pickup_time_final || null, e: o.pickup_time_final_end || null, p: !!o.pickup_final_at_pier }, rsv = !!o.return_same_van;
      moveTrip(t, from);
      parts.forEach((p) => { if (p.group && p.group.id === gid) p.group = Object.assign({}, p.group, { number: back }); });
      o.van_parts = parts; o.return_same_van = rsv; o.upgrade = null;
      if (u.van.pickup_changed) Object.assign(o, { pickup_time_final: u.van.pickup_time, pickup_time_final_end: u.van.pickup_time_end || null, pickup_final_at_pier: u.van.pickup_at_pier === true });
      else Object.assign(o, { pickup_time_final: keep.t, pickup_time_final_end: keep.e, pickup_final_at_pier: keep.p });
      const sale = (b.upgrades || []).find((x) => x.id === u.upgrade_id);
      if (sale && !sale.collected) b.upgrades = b.upgrades.filter((x) => x !== sale);
      pax += heads(t.pax).total; bump(b);
    });
    reavail(date); c.touch(date);
    return { id: gid, route_id: from, number: back, service_date: date, undone: mem.length, pax };
  });
  // PATCH /v1/bookings/{id} { pickup_area_id, refresh_pickup_times, follow_zone } (operations.ts, legacy's Pickup zone dialog): the area, the trips'
  // pickup times from the area's plan (hooks.pickupPlan, the test's GET …/pickup-area-plan) when asked, the trips' zone when asked and it differs;
  // the price is not touched · answers the booking. Another booking edit is not this module's.
  on('PATCH', /^\/v1\/bookings\/([^/]+)$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); if (!b || body.pickup_area_id === undefined || Object.keys(body).some((k) => !['pickup_area_id', 'refresh_pickup_times', 'follow_zone', 'version'].includes(k))) return undefined;
    const area = (typeof SB_PICKUP_AREAS !== 'undefined' ? SB_PICKUP_AREAS : []).find((a) => a.id === body.pickup_area_id) || {};
    const plan = typeof F.hooks.pickupPlan === 'function' ? F.hooks.pickupPlan(b, body.pickup_area_id) : null;
    if (body.pickup_area_id !== b.pickup_area_id) {
      if (body.refresh_pickup_times && plan) (plan.changes || []).forEach((ch) => { const t = (b.trips || []).find((x) => x.id === ch.trip_id); if (t) t.pickup_text = ch.to; });
      if (body.follow_zone && plan && plan.zone_differs) { (b.trips || []).forEach((t) => { if (!t.ovn_leg) t.zone = plan.area_zone; }); if (b.pickup_zone) b.pickup_zone = plan.area_zone; }
    }
    b.pickup_area_id = body.pickup_area_id; b.pickup_area = area.name || b.pickup_area;
    // the day's rows carry the trip's pickup text: built again from the booking
    if (typeof F.hooks.row === 'function') Object.values(S().byTrip || {}).forEach((day) => (day.routes || []).forEach((r) => {
      r.rows = (r.rows || []).map((x) => { if (x.booking_id !== b.id) return x; const t = (b.trips || []).find((y) => y.id === x.trip_id); return t ? F.hooks.row(b, t) : x; });
    }));
    bump(b); (b.trips || []).forEach((t) => c.touch(t.service_date));
    return clone(b);
  });
  /* ── end §upgrades ── */

  /* ── §sales · on-tour sales, upgrade sales, slips, agent colour (t_vue7h) ── */
  // state: B, TS (the on-tour sales, money.ts tourSaleView), FILES { id: file }, agents (GET /v1/agents' rows), ctr { n } (new ids, back to 0
  // on restore so both sides send the same ids); hooks.now = the clock the answers carry
  const nowS = () => F.hooks.now || new Date().toISOString();
  const nextN = () => { const c = S().ctr || (S().ctr = { n: 0 }); c.n += 1; return c.n; };
  const fileOf = (id) => (S().FILES || {})[id] || { id, name: id, mime: 'application/octet-stream', size: 0 };
  const bkOfPath = (p) => bkById(dec(p.split('/')[3]));
  // money.ts planTourSale / tourSaleView: the total, the card fee, what the customer paid, cash on tour pending until collected
  const saleFrom = (b, id, bkId, old) => {
    const qty = b.qty, tot = Math.round(qty * b.unit_price * 100) / 100, card = b.method === 'card' ? tot : (b.split || []).filter((x) => x.method === 'card').reduce((s, x) => s + x.amount, 0);
    const fee = Math.round(card * (b.fee_pct || 0)) / 100;
    return Object.assign({}, old || {}, { id, booking_id: bkId, trip_date: b.trip_date || (old && old.trip_date) || null, service: b.service, qty, unit_price: b.unit_price, total: tot, to_company: b.to_company,
      commission: Math.max(0, tot - b.to_company), seller: b.seller, method: b.method, split: b.split || null, fee_pct: b.fee_pct, fee, customer_paid: b.method === 'cot' ? 0 : tot + fee,
      settle: b.method === 'cot' ? 'pending' : 'done', covered_by_pier: false, collected_at: null, collected_by: null, sold_at: nowS(), slips: (b.slip_ids || []).map(fileOf) });
  };
  // upgrades.ts: the commission, the card fee, what the customer paid
  const upFrom = (x, old) => { const u = Object.assign({}, old || {}, x); u.commission = Math.max(0, (u.sell_price || 0) - (u.to_company || 0)); u.settle = u.settle || 'pending';
    u.slips = (u.slips || []).map((s) => fileOf(s.id)); u.fee = u.method === 'card' ? Math.round((u.sell_price || 0) * (u.fee_pct || 0)) / 100 : 0; u.customer_paid = (u.sell_price || 0) + u.fee; u.at = u.at || nowS(); return u; };
  const touchBk = (b, c) => { bump(b); (b.trips || []).forEach((t) => c.touch(t.service_date)); };
  on('POST', /^\/v1\/attachments$/, (mm, b) => { const n = nextN(); const f = { id: 'att-' + n, name: b.filename, mime: b.mime, size: 1000 + n }; (S().FILES || (S().FILES = {}))[f.id] = f; return f; });
  on('DELETE', /^\/v1\/attachments\/[^/]+$/, () => ({}));
  // PATCH /v1/agents/{id} { color } (agents.ts): the agent as read again, its colour changed
  on('PATCH', /^\/v1\/agents\/([^/]+)$/, (mm, b) => {
    const a = (S().agents || []).find((x) => x.id === dec(mm[1])); if (!a) return undefined;
    if (b.color !== undefined) a.color = b.color;
    return clone(a);
  });
  on('POST', /^\/v1\/bookings\/[^/]+\/tour-sales$/, (mm, b, c) => { const bk = bkOfPath(mm[0]); if (!bk || !S().TS) return undefined; const s = saleFrom(b, 'ts-n' + nextN(), bk.id); S().TS.push(s); touchBk(bk, c); return clone(s); });
  on('POST', /^\/v1\/bookings\/[^/]+\/tour-sales\/([^/]+)\/collect$/, (mm, b, c) => {
    const s = (S().TS || []).find((x) => x.id === dec(mm[1])); if (!s) return undefined;
    Object.assign(s, { settle: 'done', method: b.method || 'cash', collected_at: nowS(), customer_paid: s.total }); touchBk(bkOfPath(mm[0]), c); return clone(s);
  });
  on('PATCH', /^\/v1\/bookings\/[^/]+\/tour-sales\/([^/]+)$/, (mm, b, c) => {
    const L = S().TS || [], i = L.findIndex((x) => x.id === dec(mm[1])); if (i < 0) return undefined;
    const bk = bkOfPath(mm[0]); L[i] = saleFrom(b, L[i].id, bk.id, L[i]); touchBk(bk, c); return clone(L[i]);
  });
  on('DELETE', /^\/v1\/bookings\/[^/]+\/tour-sales\/([^/]+)$/, (mm, b, c) => {
    const L = S().TS || [], i = L.findIndex((x) => x.id === dec(mm[1])); if (i < 0) return undefined;
    L.splice(i, 1); touchBk(bkOfPath(mm[0]), c); return {};
  });
  // the booking's upgrade sales (operations.ts planEdit): each answers the booking
  on('POST', /^\/v1\/bookings\/[^/]+\/upgrades$/, (mm, b, c) => { const bk = bkOfPath(mm[0]); if (!bk) return undefined; const x = Object.assign({}, b); delete x.edit_anyway; (bk.upgrades = bk.upgrades || []).push(upFrom(x)); touchBk(bk, c); return clone(bk); });
  on('PATCH', /^\/v1\/bookings\/[^/]+\/upgrades\/([^/]+)$/, (mm, b, c) => {
    const bk = bkOfPath(mm[0]); if (!bk) return undefined; const i = (bk.upgrades || []).findIndex((u) => u.id === dec(mm[1])); if (i < 0) return undefined;
    const x = Object.assign({}, b); delete x.edit_anyway; bk.upgrades[i] = upFrom(x, bk.upgrades[i]); touchBk(bk, c); return clone(bk);
  });
  on('DELETE', /^\/v1\/bookings\/[^/]+\/upgrades\/([^/]+)$/, (mm, b, c) => {
    const bk = bkOfPath(mm[0]); if (!bk) return undefined; const i = (bk.upgrades || []).findIndex((u) => u.id === dec(mm[1])); if (i < 0) return undefined;
    bk.upgrades.splice(i, 1); touchBk(bk, c); return clone(bk);
  });
  // the booking's slips (money.ts POST /v1/bookings/{id}/slips): the slip row; DELETE takes it off
  on('POST', /^\/v1\/bookings\/[^/]+\/slips$/, (mm, b) => { const bk = bkOfPath(mm[0]); if (!bk) return undefined; const s = { id: 'bs-' + nextN(), attachment_id: b.attachment_id, added_at: nowS(), added_by: 'Nok' }; (bk.slips = bk.slips || []).push(s); return s; });
  on('DELETE', /^\/v1\/bookings\/[^/]+\/slips\/([^/]+)$/, (mm) => { const bk = bkOfPath(mm[0]); if (!bk) return undefined; bk.slips = (bk.slips || []).filter((s) => s.id !== dec(mm[1])); return {}; });
  // POST /v1/invoices/{id}/payments (operations.ts recordPayment → fullInvoice): the payment on the invoice, its paid / balance / status, and
  // the payment state of every booking it bills
  on('POST', /^\/v1\/invoices\/([^/]+)\/payments$/, (mm, b, c) => {
    const id = dec(mm[1]), bks = B().filter((x) => x.invoice && x.invoice.id === id); if (!bks.length) return undefined;
    const inv = bks[0].invoice, amt = +b.amount || 0;
    const paid = Math.round(((+inv.paid || 0) + amt) * 100) / 100, bal = Math.max(0, Math.round(((+inv.total || 0) - paid) * 100) / 100);
    const pay = { id: 'pay-' + nextN(), amount: amt, method: b.method, slips: (b.slip_ids || []).map(fileOf) };
    const next = Object.assign({}, inv, { paid, received: Math.round(((+inv.received || 0) + amt) * 100) / 100, balance: bal, status: bal <= 0 ? 'paid' : 'partial', payments: (inv.payments || []).concat([pay]) });
    bks.forEach((x) => { x.invoice = clone(next); x.payment_state = next.status === 'paid' ? 'paid' : 'partial'; touchBk(x, c); });
    return Object.assign({ booking_ids: bks.map((x) => x.id) }, clone(next));
  });
  // DELETE /v1/invoices/{id}/payments/{pid}/slips/{att} (operations.ts: one slip off a live payment; the file stays): the invoice (t_vue7l)
  on('DELETE', /^\/v1\/invoices\/([^/]+)\/payments\/([^/]+)\/slips\/([^/]+)$/, (mm) => {
    const id = dec(mm[1]), bks = B().filter((x) => x.invoice && x.invoice.id === id); if (!bks.length) return undefined;
    const pay = (bks[0].invoice.payments || []).find((p) => p.id === dec(mm[2]) && !p.deleted_at); if (!pay || !(pay.slips || []).some((s) => s.id === dec(mm[3]))) return undefined;
    bks.forEach((x) => { (x.invoice.payments || []).forEach((p) => { if (p.id === pay.id) p.slips = (p.slips || []).filter((s) => s.id !== dec(mm[3])); }); });
    return mInvFull(id);
  });
  /* ── end §sales ── */

  /* ── §weather · move program, reschedule, cancel-weather, refund / credit, send-to-partner (t_vue7i) ── */
  // (GET …/move-targets is a read and the partner list editor's POST / PATCH /v1/partner-companies change no day: the test answers them;
  //  POST …/email-partner only stamps the partner record's email, which no day shows: answered by the test, nothing changes)
  /** the follow-up rows a booking command resolves (operations.ts resolveWeather → weather.ts resolvedRows): every closure of a trip the
      booking had before, its row resolved with the outcome; on_trip says whether the booking is still on that closed trip */
  const wxResolve = (b, before, outcome, newDate, newRoute) => {
    Object.values(S().closures || {}).forEach((cl) => {
      if (!before.some((t) => t.route_id === cl.route_id && t.service_date === cl.service_date)) return;
      const e = (cl.bookings || []).find((x) => x.booking_id === b.id); if (!e || e.status === 'resolved') return;
      Object.assign(e, { status: 'resolved', outcome, new_date: newDate || null, new_route_id: newRoute || null, resolved_at: mNow(), resolved_by: 'test', booking_status: b.status,
        on_trip: (b.trips || []).some((t) => t.route_id === cl.route_id && t.service_date === cl.service_date) });
      mClosureView(cl);
    });
  };
  const wxBefore = (b) => (b.trips || []).map((t) => ({ route_id: t.route_id, service_date: t.service_date }));
  /** one trip moved to another programme and / or day (operations.ts moveOne: retrip + clearedOnMove) */
  const wxMove = (b, t, toRoute, toDate, c) => {
    const from = t.service_date;
    moveTrip(t, toRoute || t.route_id);
    t.service_date = toDate || from;
    bump(b); reavail(from); reavail(t.service_date); c.touch(from); c.touch(t.service_date);
  };
  // POST /v1/bookings/{id}/move-program { trip_id, to_route_id, to_date?, move_anyway? }: the trip moves, its follow-up resolved 'move' · the booking
  on('POST', /^\/v1\/bookings\/([^/]+)\/move-program$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); const t = b && (b.trips || []).find((x) => x.id === body.trip_id); if (!t || !body.to_route_id) return undefined;
    const before = wxBefore(b);
    wxMove(b, t, body.to_route_id, body.to_date || t.service_date, c);
    wxResolve(b, before, 'move', t.service_date, t.route_id);
    return clone(b);
  });
  // POST /v1/bookings/{id}/reschedule { from_date, to_date, reason }: the trip of that day moves to the new day, its follow-up resolved
  // 'reschedule' · the booking
  on('POST', /^\/v1\/bookings\/([^/]+)\/reschedule$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); const t = b && ((b.trips || []).find((x) => x.service_date === body.from_date) || (b.trips || [])[0]); if (!t || !body.to_date) return undefined;
    const before = wxBefore(b);
    wxMove(b, t, t.route_id, body.to_date, c);
    wxResolve(b, before, 'reschedule', body.to_date, null);
    return clone(b);
  });
  // POST /v1/bookings/{id}/cancel-weather { outcome: cancel | refund | credit, note? } (parseWeatherCancel, weatherMoney): the booking is
  // cancelled_weather (out of every count), what was paid comes back as a refund or an agent credit, its follow-up resolved with the outcome
  // · the booking with its refunds
  on('POST', /^\/v1\/bookings\/([^/]+)\/cancel-weather$/, (mm, body, c) => {
    const b = bkById(dec(mm[1])); if (!b) return undefined;
    const outcome = ['refund', 'credit'].includes(body.outcome) ? body.outcome : 'cancel', before = wxBefore(b);
    const paid = +((b.invoice && b.invoice.paid) || 0);
    b.status = 'cancelled_weather';
    bump(b); (b.trips || []).forEach((t) => { reavail(t.service_date); c.touch(t.service_date); });
    wxResolve(b, before, outcome, null, null);
    return Object.assign(clone(b), { warnings: [], refunds: outcome === 'cancel' || paid <= 0 ? [] : [{ id: 'rf_' + b.id, kind: outcome === 'credit' ? 'credit' : 'refund', amount: paid }] });
  });
  // POST /v1/weather-closures/{id}/move-program { to_route_id, to_date?, move_anyway } (the bulk move): every open follow-up still on the
  // closed trip moves, a charter or an overnight trip is skipped · { closure, moved, skipped }
  on('POST', /^\/v1\/weather-closures\/([^/]+)\/move-program$/, (mm, body, c) => {
    const cl = mClosure(dec(mm[1])); if (!cl || !body.to_route_id) return undefined;
    const moved = [], skipped = [];
    (cl.bookings || []).filter((e) => e.status !== 'resolved' && e.on_trip !== false).forEach((e) => {
      const b = bkById(e.booking_id); const t = b && (b.trips || []).find((x) => x.route_id === cl.route_id && x.service_date === cl.service_date); if (!t) return;
      const code = t.booking_mode === 'charter' ? 'charter' : (t.ovn || t.ovn_leg) ? 'overnight' : !live(b) ? 'not_open' : null;
      if (code) { skipped.push({ booking_id: b.id, code }); return; }
      const before = wxBefore(b);
      wxMove(b, t, body.to_route_id, body.to_date || cl.service_date, c);
      wxResolve(b, before, 'move', t.service_date, t.route_id);
      moved.push({ booking_id: b.id, trip_id: t.id });
    });
    return { closure: mClosureView(cl), moved, skipped };
  });
  // POST /v1/weather-closures/{id}/send-to-partner { name, price_per_head, booking_ids?, vans?, ref?, drop_point?, drop_time?, partner_id?, email? }
  // (planSendToPartner): the open bookings still on the trip (or those named) are resolved 'partner' with the partner record; our boat goes,
  // and with van 'partner' the van parts too · the closure, with what became of the email (the fake sends none: a listed partner with an
  // address is answered as sent)
  on('POST', /^\/v1\/weather-closures\/([^/]+)\/send-to-partner$/, (mm, body, c) => {
    const cl = mClosure(dec(mm[1])); if (!cl || !body.name) return undefined;
    const want = Array.isArray(body.booking_ids) ? new Set(body.booking_ids) : null;
    const rows = (cl.bookings || []).filter((e) => e.status !== 'resolved' && e.on_trip !== false && (!want || want.has(e.booking_id)));
    if (!rows.length) return undefined;
    const co = body.partner_id ? (S().partners || []).find((x) => x.id === body.partner_id) : null;
    const name = co ? co.name : body.name, ppx = +body.price_per_head || 0, now = mNow();
    const mail = !!(co && co.email && body.email !== false);
    rows.forEach((e) => {
      const van = (body.vans && body.vans[e.booking_id]) === 'partner' ? 'partner' : 'ours';
      Object.assign(e, { status: 'resolved', outcome: 'partner', resolved_at: now, resolved_by: 'test',
        partner: { name, price_per_head: ppx, pax: e.pax, cost: ppx * e.pax, van, drop_point: van === 'ours' ? (body.drop_point || null) : null, drop_time: van === 'ours' ? (body.drop_time || null) : null,
          ref: body.ref || null, by: 'test', at: now, partner_id: co ? co.id : null, emailed_at: mail ? now : null, emailed_to: mail ? co.email : null, email_error: null } });
      const b = bkById(e.booking_id);
      (b ? b.trips || [] : []).filter((t) => t.route_id === cl.route_id && t.service_date === cl.service_date).forEach((t) => {
        const o = ops(t); o.boat_id = null; o.boat_splits = [];
        if (van === 'partner') o.van_parts = [];
        c.touch(t.service_date);
      });
      bump(b);
    });
    return Object.assign(mClosureView(cl), { email: mail ? { sent: true, to: co.email } : null });
  });
  /* ── end §weather ── */

  /* ── §tmPax · the Ranong immigration rows and the insurer's nationality (t_vue7o) · the fixture's rows are state.tm (GET /v1/tm-pax's shape) ── */
  const TMF = ['th_name', 'en_name', 'id_no', 'id_laser', 'dob', 'remark', 'qr'];
  /** src/domain/tm-pax.ts tmValue / dobNorm: the value as the server keeps it */
  const tmDob = (v) => {
    let d, m, y, x; if (!v) return '';
    if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v))) [y, m, d] = [+x[1], +x[2], +x[3]];
    else if ((x = /^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4})$/.exec(v))) [d, m, y] = [+x[1], +x[2], +x[3]];
    else if ((x = /^(\d{2})(\d{2})(\d{4})$/.exec(v))) [d, m, y] = [+x[1], +x[2], +x[3]];
    else return v;
    if (y >= 2400 && y <= 2700) y -= 543;
    if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900 && y <= 2100)) return v;
    const dt = new Date(Date.UTC(y, m - 1, d)); if (dt.getUTCDate() !== d || dt.getUTCMonth() !== m - 1) return v;
    return String(d).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y;
  };
  const tmVal = (f, raw) => {
    if (raw === null || raw === undefined) return null;
    if (f === 'qr') return raw === '1' || raw === 1 || raw === true ? '1' : raw === '0' || raw === 0 || raw === false ? '0' : null;
    let v = String(raw).replace(/[​‌‍﻿]/g, '').trim();
    if (f === 'id_no') v = v.replace(/[^0-9]/g, '').slice(0, 13); else if (f === 'id_laser') v = v.toUpperCase().replace(/[^A-Z0-9]/g, ''); else if (f === 'dob') v = tmDob(v); else v = v.replace(/\s+/g, ' ');
    return v || null;
  };
  const tmRowOf = (bid, key) => (S().tm || []).find((x) => x.booking_id === bid && x.pax_key === key) || null;
  const tmPut = (bid, key, fields) => {
    const L = S().tm; const was = tmRowOf(bid, key);
    const cur = Object.assign({ booking_id: bid, pax_key: key, nationality: null }, ...TMF.map((f) => ({ [f]: null })), was ? clone(was) : {}, fields);
    const i = L.indexOf(was);
    if (TMF.every((f) => !cur[f]) && !cur.nationality) { if (i >= 0) L.splice(i, 1); return null; }
    cur.updated_at = mNow(); cur.updated_by = 'test';
    if (i >= 0) L[i] = cur; else L.push(cur);
    return clone(cur);
  };
  // PUT /v1/bookings/{id}/tm-pax/{key} (tm-pax.ts): the fields sent, cleaned; a row left empty goes · { row }
  on('PUT', /^\/v1\/bookings\/([^/]+)\/tm-pax\/([^/]+)$/, (mm, body) => {
    const b = bkById(dec(mm[1])); if (!b || !Array.isArray(S().tm)) return undefined;
    const f = {}; Object.keys(body || {}).forEach((k) => { if (TMF.includes(k)) f[k] = tmVal(k, body[k]); });
    return { row: tmPut(b.id, dec(mm[2]), f) };
  });
  // PUT /v1/bookings/{id}/insurance {passengers:[{passenger, nationality}]}: the insurer's nationality (a padded traveller's on its tm-pax row) · the booking
  on('PUT', /^\/v1\/bookings\/([^/]+)\/insurance$/, (mm, body) => {
    const b = bkById(dec(mm[1])); if (!b || !Array.isArray(body.passengers)) return undefined;
    body.passengers.forEach((it) => {
      if (it.nationality === undefined) return;
      const v = it.nationality ? String(it.nationality) : null;
      if (it.passenger === 'lead') b.lead_insurance_nationality = v;
      else if ((b.passengers || [])[it.passenger]) b.passengers[it.passenger].insurance_nationality = v;
      else if (Array.isArray(S().tm)) tmPut(b.id, String(it.passenger), { nationality: v });
    });
    bump(b);
    return clone(b);
  });
  /* ── end §tmPax ── */

  F.apply = (m, p, body) => {
    if (!F.S) return undefined;
    m = String(m || 'GET').toUpperCase(); p = String(p || '').split('?')[0];
    const touched = new Set();
    const ctx = { touch: (d) => { if (d) touched.add(d); }, bkById, tripById, heads, ops, bump, clone, recount, deployments, S: S(), F };
    for (const [hm, re, fn] of F.own.concat(H)) {
      if (hm !== m) continue;
      const mm = re.exec(p); if (!mm) continue;
      const out = fn(mm, body || {}, ctx);
      if (out === undefined) continue;
      touched.forEach((d) => recount(d));
      F.applied.push(m + ' ' + p);
      return out;
    }
    F.skipped.push(m + ' ' + p);
    return undefined;
  };
}

export async function installFake(page) { await page.evaluate(fakeOpsInstall); }

/** the fixtures back to their first copy; legacy drops its bookings and every cache a write would drop, so its next draw reads again */
export async function forgetLegacy(page) {
  await page.evaluate(() => {
    if (window.__fake) window.__fake.restore();
    try { if (typeof bookingV2OpsResetCache === 'function') bookingV2OpsResetCache(); } catch (_) {}
    try { window.laOps.wrote('test:fresh'); } catch (_) {}
  });
  // legacy's finance store (ops/30 SB_INVOICES) holds the last save's invoices until it reads again: read the restored ones
  await page.evaluate(() => { const M = window.laOps.money; return M && M.loaded && M.loaded() ? M.load().catch(() => null) : null; });
}

/** the writes the fake server saw but does not apply (named, so a test never compares a day the server would have changed) */
export async function logSkipped(page, name) {
  const s = await page.evaluate(() => { const x = (window.__fake && window.__fake.skipped) || []; if (window.__fake) window.__fake.skipped = []; return [...new Set(x)]; });
  if (s.length) console.log('      · ' + name + ' · not applied by the fake server (its answer only): ' + s.join(', '));
  return s;
}

/** the day's cards as t_vue7a reads them (the same selectors on both hosts): the Programmes card, Boats running, the Notice and the
    Seat Lock card · a save that moves a boat, a van or a booking moves these too */
export const dayCards = (page, host) => page.evaluate((h) => {
  const N = (s) => String(s || '').replace(/\s+/g, ' ').replace(/ ↗/g, '').trim();
  const R = document.querySelector(h); if (!R) return null;
  const tx = (el, sel) => { const x = sel ? el.querySelector(sel) : el; return x ? N(x.innerText) : ''; };
  const prog = [tx(R, '.bt-prog .bt-cnt'), tx(R, '.bt-daytot')].concat([...R.querySelectorAll('.bt-pgbody > div')].map((d) => d.classList.contains('bt-pgf')
    ? 'F ' + [tx(d, '.nm'), tx(d, '.n'), tx(d, '.bt-fsum'), [...d.querySelectorAll('.bt-tag')].map((x) => N(x.innerText)).join('/')].join(' | ')
    : 'V ' + [tx(d, '.vn'), N(d.children[1] && d.children[1].innerText), tx(d, '.bt-bd'), tx(d, '.sp')].join(' | ')));
  const boats = [tx(R, '.bt-boat .bt-ct')].concat([...R.querySelectorAll('.bt-tgp')].map((t) => [tx(t, '.nm'), tx(t, '.tm'), tx(t, '.sm'), [...t.querySelectorAll('.bt-tbc')].map((x) => N(x.innerText)).join(' / '), tx(t, '.bt-ghost'), tx(t, '.bt-prep')].join(' | ')));
  const notice = [...R.querySelectorAll('.bt-ncb .btc-nt .h, .bt-ncb .btc-nt .r, .bt-ncb .t2-hd-warnchip, .bt-ncb .bt-nc')].map((b) => N(b.innerText) + [...b.querySelectorAll('.c[data-k]')].map((c) => ' ~' + (c.getAttribute('title') || '').replace(/ · opens legacy By trip$/, '')).join(''));
  const lock = [...R.querySelectorAll('.bt-lockc .bt-ct .bt-cnt, .bt-lockc .bt-lkbadge, .bt-lockc .bt-none2')].map((x) => N(x.innerText));
  return ['PROG'].concat(prog, ['BOATS'], boats, ['NOTICE'], notice, ['LOCK'], lock);
}, host);

/** the redrawn day after a yes, legacy's (La) against Vue's (Va), line by line with the test's own extractor; and the save really shows:
    legacy's day after it is not its day before it (L0), and expect(lines) when given holds on both sides · ok(cond, msg) is the test's */
export function sameAfter(ok, name, { L0, La, Va, expect, readL = true, readV = true, omit = null }) {
  // omit: { re, why } · lines a known, named gap draws differently on the two sides (a GAP comment in Vue) are left out of the line-by-line check
  const flat = (x) => (Array.isArray(x) ? x.flat(Infinity) : [x]).map((s) => String(s)).filter((s) => !omit || !omit.re.test(s));
  if (omit) console.log('      · §afterSave · ' + name + ' · not compared: ' + omit.why);
  const a = flat(La), b = flat(Va);
  if (process.env.AFTER_DEBUG) console.log('      [after] ' + name + '\n        ' + b.join('\n        '));
  ok(readL && readV, name + ' · after the save both read the day again' + (readL && readV ? '' : ' (legacy ' + readL + ', vue ' + readV + ')'));
  const same = JSON.stringify(a) === JSON.stringify(b);
  if (!same) {
    let shown = 0;
    for (let i = 0; i < Math.max(a.length, b.length) && shown < 6; i++) if (a[i] !== b[i]) { console.log('      [' + i + ']\n        legacy: ' + String(a[i]).slice(0, 500) + '\n        vue:    ' + String(b[i]).slice(0, 500)); shown++; }
  }
  ok(same, name + ' · the redrawn day, legacy vs Vue, line by line (' + b.length + ' lines)');
  if (L0 !== undefined) ok(JSON.stringify(flat(L0)) !== JSON.stringify(a), name + ' · the save shows: legacy\'s day changed');
  if (expect) { const e = expect(a) && expect(b); ok(e, name + ' · the save shows where it should, both sides'); }
}

/** after a save: wait until the page has read the day again (GET /operations/by-trip after the reset of __log) and the host's text
    has stopped changing (three reads 200 ms apart) · answers whether the day was read again */
export async function settle(page, host, { timeout = 6000, read = /^(GET|FETCH) \/operations\/by-trip/, echo = false } = {}) {
  const re = read.source;
  const t0 = Date.now();
  let readAgain = false, echoed = !echo;
  while (Date.now() - t0 < timeout) {
    // a read after the last write (a test that marks its writes in __log with 'WRITE …'): a read made while the window opened is not the re-read
    readAgain = await page.evaluate((r) => { const L = window.__log || []; let i = L.length - 1; while (i >= 0 && !/^WRITE /.test(L[i])) i--; return L.slice(i + 1).some((x) => new RegExp(r).test(x)); }, re);
    if (readAgain) break;
    // echo: a legacy adapter that reloads only its own data after a save (no laOps.wrote) gets the day's cards again from the change
    // feed's echo of its own save (70-ops-changes.js deliver → laOps.wrote('remote:…'), then §bookingLive's redraw); the fake has no
    // feed, so the test gives that echo once the save has had 1.2 s to read on its own
    if (!echoed && Date.now() - t0 > 1200) {
      echoed = true;
      await page.evaluate(() => { try { window.laOps.wrote('remote:change'); } catch (_) {} try { if (typeof bookingV2Render === 'function') bookingV2Render(); } catch (_) {} });
    }
    await page.waitForTimeout(150);
  }
  let last = null, same = 0;
  for (let i = 0; i < 40 && same < 3; i++) {
    await page.waitForTimeout(200);
    const t = await page.evaluate((h) => { const el = document.querySelector(h); return el ? el.innerText : ''; }, host);
    if (t === last) same++; else { same = 0; last = t; }
  }
  return readAgain;
}
