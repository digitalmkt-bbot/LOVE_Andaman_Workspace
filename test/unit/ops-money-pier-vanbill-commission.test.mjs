import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync('allotment_v2/js/ops/' + f, 'utf8');
const CORE = read('00-ops-core.js');
const PIER = read('44-ops-pier-money.js');
const VB = read('45-ops-van-bills.js');
const COMM = read('46-ops-commissions.js');
const D = '2026-10-13';
const plain = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));

function runtime({ enabled = true, handlers = {}, confirmAnswer = true, promptAnswer = '' } = {}) {
  const requests = [], toasts = [], legacy = [], alerts = [];
  const hosts = {};
  const hostEl = (id) => (hosts[id] = hosts[id] || { id, innerHTML: '' });
  const ctx = {
    console, Promise, Error, JSON, Object, Array, Set, Number, String, Math, Date,
    LA_LEGACY_UNAVAILABLE: enabled,
    sessionStorage: { getItem: () => (enabled ? 'tok' : null) },
    document: { getElementById: hostEl, activeElement: null, querySelector: () => ({ dataset: { view: 'commissions' } }) },
    laSaveToast: (o) => toasts.push(plain(o)),
    confirm: () => confirmAnswer, prompt: () => promptAnswer, alert: (m) => alerts.push(m),
    setTimeout, clearTimeout,
    _pckDate: D,
    _pckPay: null,
    SB_BOOKINGS: [{ id: 'b1', opsId: 'lg_1', opsVersion: 3, pierPayments: [] }],
    _vb: { sup: '', van: '', ym: '', per: 2, edit: 0, open: {}, foc: '', mode: 'ov' },
  };
  ctx.window = ctx;
  ctx.laOpsFetch = async (path, opts) => {
    const body = opts.body === undefined ? undefined : JSON.parse(opts.body);
    requests.push({ method: opts.method, path, body, headers: plain(opts.headers) });
    const key = opts.method + ' ' + path.split('?')[0];
    const h = handlers[key];
    if (h === undefined) throw new Error('unexpected request ' + key);
    const r = typeof h === 'function' ? await h(body, path) : h;
    const status = r && r.status ? r.status : 200;
    const out = r && 'body' in r ? r.body : null;
    return { status, ok: status >= 200 && status < 300, text: async () => (out == null ? '' : JSON.stringify(out)) };
  };
  // legacy stand-ins
  ctx.pckMoney = (b, date) => { legacy.push(['pckMoney']); return { cot: 1, due: 999, pierPaid: 0, exCov: 0, extras: [], cur: 'THB' }; };
  ctx.renderPierCheckin = () => { legacy.push(['renderPierCheckin']); };
  ctx.pckPayOpen = (id) => { legacy.push(['pckPayOpen', id]); };
  ctx.pckPaySave = () => { legacy.push(['pckPaySave']); };
  ctx.pckPayDel = () => { legacy.push(['pckPayDel']); };
  ctx.pckPayAddSlip = () => { legacy.push(['pckPayAddSlip']); };
  ctx.pckLineNew = (amt) => ({ m: 'cash', amt, feeMode: 'pct', feePct: 3, fee: 0, note: '', slips: [] });
  ctx.pckPayRender = () => { legacy.push(['pckPayRender']); };
  ctx.renderVanBill = () => { legacy.push(['renderVanBill']); };
  ctx.vbPersist = () => { legacy.push(['vbPersist']); };
  ctx.vbSuppliers = () => ['Co A', 'Co B'];
  vm.createContext(ctx);
  vm.runInContext(CORE, ctx);
  vm.runInContext(PIER, ctx);
  vm.runInContext(VB, ctx);
  vm.runInContext(COMM, ctx);
  const settle = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 0)); };
  return { ctx, requests, toasts, legacy, alerts, hosts, settle, O: ctx.laOps };
}

// ── pier money ───────────────────────────────────────────────

const pierRow = (over = {}) => ({ booking_id: 'lg_1', version: 4, route_id: 'r1', service_date: D, overnight_return: false,
  cot: 500, cot_currency: 'THB', cot_handling: null, cot_note: null, upgrades_due: 100, upgrades_got: 0, b2c_balance: 0,
  tour_sales_due: 50, tour_sales_got: 0, gross: 650, paid: 200, fees: 6, due: 450, got: 200, no_slip: 1, payments: [], ...over });

test('pier: guest reschedule fee is separate from deductible COT', async () => {
  const row = pierRow({ cot: 4300, cot_handling: 'deduct', reschedule_due: 2500, upgrades_due: 0, tour_sales_due: 0, gross: 6800, paid: 0, due: 6800 });
  const rt = runtime({ handlers: { 'GET /v1/pier-money': { body: { service_date: D, rows: [row] } } } });
  rt.ctx.renderPierCheckin();
  await rt.settle();
  const m = rt.ctx.pckMoney(rt.ctx.SB_BOOKINGS[0], D);
  assert.deepEqual([m.cot, m.rescheduleDue, m.due], [4300, 2500, 6800]);
});

test('pier: pckMoney takes its numbers from the server row; the day loads once', async () => {
  const rt = runtime({ handlers: { 'GET /v1/pier-money': { body: { service_date: D, rows: [pierRow()] } } } });
  rt.ctx.renderPierCheckin();
  await rt.settle();
  const m = rt.ctx.pckMoney(rt.ctx.SB_BOOKINGS[0], D);
  assert.equal(m.due, 450); assert.equal(m.pierPaid, 200); assert.equal(m.gross, 650); assert.equal(m.noSlip, 1);
  assert.equal(m.upDue, 100); assert.equal(m.exDue, 50);
  assert.equal(rt.requests.filter((r) => r.path.startsWith('/v1/pier-money')).length, 1);
  assert.equal(rt.requests[0].path, '/v1/pier-money?date=' + D);
  rt.ctx.renderPierCheckin();
  await rt.settle();
  assert.equal(rt.requests.length, 1, 'a second paint inside the TTL does not re-fetch');
});

test('pier: legacy mode delegates and sends nothing', async () => {
  const rt = runtime({ enabled: false });
  assert.equal(rt.ctx.pckMoney(rt.ctx.SB_BOOKINGS[0], D).due, 999);
  rt.ctx.renderPierCheckin(); rt.ctx.pckPaySave();
  await rt.settle();
  assert.equal(rt.requests.length, 0);
});

test('pier: save sends lines, asks before overpaying, resends with overpay_anyway, keeps the version', async () => {
  let calls = 0;
  const rt = runtime({ handlers: {
    'GET /v1/bookings/lg_1/pier-money': { body: pierRow() },
    'POST /v1/bookings/lg_1/pier-payments': (body) => (calls++ === 0
      ? { status: 409, body: { statusCode: 409, code: 'overpayment', message: 'Received more than owed' } }
      : { status: 201, body: pierRow({ version: 5, due: 0, paid: 650, payments: [{ id: 'pp_1', service_date: D, method: 'card', amount: 650, fee: 19.5, fee_pct: 3, note: '', slips: [{ id: 's1', name: 'a.jpg', mime: 'image/jpeg', size: 1 }], by: 'u', at: 'x' }] }) }),
  } });
  rt.ctx.pckPayOpen('b1');
  await rt.settle();
  rt.ctx._pckPay = { bkId: 'b1', date: D, thenCk: false, lines: [
    { m: 'card', amt: 650, feeMode: 'pct', feePct: 3, fee: 0, note: '', slips: [{ id: 's1' }] },
    { m: 'cash', amt: 0, feeMode: 'pct', feePct: 3, fee: 0, note: '', slips: [] } ] };
  rt.ctx.pckPaySave();
  await rt.settle();
  const posts = rt.requests.filter((r) => r.method === 'POST');
  assert.equal(posts.length, 2);
  assert.deepEqual(plain(posts[0].body), { service_date: D, lines: [{ method: 'card', amount: 650, note: '', slip_ids: ['s1'], fee_pct: 3 }] });
  assert.equal(posts[0].headers['If-Match'], '"4"', 'sends the version it read');
  assert.equal(posts[1].body.overpay_anyway, true);
  const b = rt.ctx.SB_BOOKINGS[0];
  assert.equal(b.opsVersion, 5);
  assert.equal(b.pierPayments.length, 1); assert.equal(b.pierPayments[0].id, 'pp_1'); assert.equal(b.pierPayments[0].feePct, 3);
  assert.equal(rt.ctx.pckMoney(b, D).due, 0);
});

test('pier: declining the overpayment saves nothing on screen', async () => {
  const rt = runtime({ confirmAnswer: false, handlers: {
    'GET /v1/bookings/lg_1/pier-money': { body: pierRow() },
    'POST /v1/bookings/lg_1/pier-payments': { status: 409, body: { statusCode: 409, code: 'overpayment', message: 'Received more than owed' } },
  } });
  rt.ctx.pckPayOpen('b1'); await rt.settle();
  rt.ctx._pckPay = { bkId: 'b1', date: D, lines: [{ m: 'cash', amt: 9999, feeMode: 'pct', feePct: 3, fee: 0, note: '', slips: [] }] };
  rt.ctx.pckPaySave(); await rt.settle();
  assert.equal(rt.requests.filter((r) => r.method === 'POST').length, 1);
  assert.equal(rt.ctx.SB_BOOKINGS[0].pierPayments.length, 0);
  assert.equal(rt.toasts.length, 0, 'a declined dialog is not an error');
});

test('pier: a refused save shows the server message; delete goes to the server first', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/bookings/lg_1/pier-money': { body: pierRow() },
    'POST /v1/bookings/lg_1/pier-payments': { status: 409, body: { statusCode: 409, code: 'stale_version', message: 'Booking changed' } },
    'DELETE /v1/bookings/lg_1/pier-payments/pp_9': { body: pierRow({ version: 6, paid: 0, due: 650, payments: [] }) },
  } });
  rt.ctx.pckPayOpen('b1'); await rt.settle();
  rt.ctx._pckPay = { bkId: 'b1', date: D, lines: [{ m: 'cash', amt: 10, feeMode: 'pct', feePct: 3, fee: 0, note: '', slips: [] }] };
  rt.ctx.pckPaySave(); await rt.settle();
  assert.equal(rt.toasts.length, 1); assert.match(rt.toasts[0].sub, /Booking changed/);
  rt.ctx.SB_BOOKINGS[0].pierPayments = [{ id: 'pp_9', date: D, amount: 650 }];
  rt.ctx.pckPayDel('pp_9'); await rt.settle();
  assert.equal(rt.ctx.SB_BOOKINGS[0].pierPayments.length, 0);
  assert.equal(rt.ctx.SB_BOOKINGS[0].opsVersion, 6);
});

// ── van bills ───────────────────────────────────────────────

const bill = (over = {}) => ({ partner: 'Co A', month: '2026-10', period: 2, pier: null, from: '2026-10-11', to: '2026-10-20', label: '11–20', saved: true,
  van_id: null, vans: [{ id: 'veh1', name: 'VAN1', plate: null, capacity: 13, zone_base: 'PK', driver: null, driver_phone: null, active: true }],
  per_pax: 100, per_pax_by_pier: { panwa: 100 }, by_pier: [{ pier: 'panwa', trips: 1 }], rate: 0, route_rates: { PP: 1700 }, row_overrides: { 'K1': { rate: 1500, ex: null, cut: null, per: null } },
  codes: [{ code: 'PP', rows: 1, rate: 1700 }],
  rows: [{ key: '2026-10-12~r10~veh1', date: '2026-10-12', route_id: 'r10', code: 'PP', van_id: 'veh1', return_only: false, ad: 7, chd: 0, inf: 0, foc: 0, pax: 7, booked_pax: 7,
    bookings: 1, return_pax: 0, return_bookings: 0, return_same_van: 0, pickups: ['Patong'], drops: [], rate: 1700, ex: 0, cut: 0, per_pax: 100, bill: 1700, sale: 700, pl: -1000, new: false, override: { rate: 1700 } }],
  extra_lines: [], totals: { ad: 7, chd: 0, inf: 0, foc: 0, vans: 1, outbound_vans: 1, avg_pax_per_van: 7, booked_pax: 7, pax: 7, bill: 1700, sale: 700, pl: -1000, ex: 0, cut: 0 },
  by_code: [], missing_rate: 0, new_rows: [], seen: null,
  updated_at: null, updated_by: null, state: 'draft', sent: null, paid: null, ...over });
const VANS = { 'GET /operations/vans': { body: { vans: [{ id: 'veh1', name: 'VAN1' }, { id: 'veh2', name: 'VAN (KL)' }] } } };
// w5-c: the overview is drawn by pier (piers[] with their partners, tabs[], totals, idle_partners[])
const pierBlock = (partners, totals = {}) => ({ pier: 'panwa', totals: { owners: partners.length, trips: 0, pax: 0, vans: 0, bill: 0, sale: 0, pl: 0, ex: 0, cut: 0, missing_rate: 0, avg_pax_per_trip: 0, ...totals }, partners });
const partnerRow = (partner, over = {}) => ({ partner, van_ids: ['veh1'], vans: [{ id: 'veh1', name: 'VAN1' }], trips: 1, pax: 7, booked_pax: 7, avg_pax_per_trip: 7, by_code: [], bill: 0, sale: 0, pl: 0, ex: 0, cut: 0, missing_rate: 0, state: 'draft', ...over });
const overview = (names, over = {}) => ({ body: { month: '2026-10', period: 2,
  tabs: [{ pier: null, owners: names.length, bill: 0 }, { pier: 'panwa', owners: names.length, bill: 0 }],
  totals: { trips: names.length, pax: 7, bill: 0, sale: 0, pl: 0, missing_rate: 0, avg_pax_per_trip: 7 },
  partners: names.map((p) => partnerRow(p)),   // the flat list stays on the server; the owner picker reads it
  piers: [pierBlock(names.map((p) => partnerRow(p)))], idle_partners: [], ...over } });
const WHOLE = 'GET /v1/van-bills/Co%20A/2026-10/2';
const PATCHA = 'PATCH /v1/van-bills/Co%20A/2026-10/2';

test('van bills: overview is drawn from the server, nothing computed locally', async () => {
  const rt = runtime({ handlers: { ...VANS, 'GET /v1/van-bills': overview(['Co A'], {
    piers: [pierBlock([partnerRow('Co A', { van_ids: ['veh1', 'veh2'], vans: [{ id: 'veh1', name: 'VAN1' }, { id: 'veh2', name: 'VAN (KL)' }], trips: 3, pax: 20, booked_pax: 23, bill: 5100, sale: 2000, pl: -3100, missing_rate: 1, state: 'sent' })],
      { trips: 3, pax: 20, bill: 5100 })],
    // totals deliberately unlike the line: the screen must show the server's, not a sum of its own
    totals: { trips: 4, pax: 21, bill: 9999, sale: 2001, pl: -7998, missing_rate: 0, avg_pax_per_trip: 5.25 }, idle_partners: [{ partner: 'Co Z' }] }) } });
  rt.ctx._vb.ym = '2026-10';
  rt.ctx.renderVanBill();
  await rt.settle();
  const html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /VAN SUPPLIER BILLING/);
  assert.match(html, /ตุลาคม 2569/, 'Thai month');
  assert.match(html, /onclick="vbPrint\(\)">&#128424; พิมพ์สรุปรอบบิล/);
  assert.match(html, /Co A/); assert.match(html, /5,100/);
  assert.match(html, /฿9,999/, 'billed total is the server total'); assert.match(html, /−฿7,998/);
  assert.match(html, /2\/3 แถว/, 'rate fill of the owner: 2 of 3 rows'); assert.match(html, /ส่งแล้ว/);
  assert.match(html, /VAN1 · VAN \(KL\)/, 'vehicle names from the server\'s partner row');
  assert.match(html, /จอง 23 · −3/);
  assert.match(html, /อีก 1 เจ้าไม่มีงานรอบนี้ · Co Z/, 'idle owners are the server\'s list');
  assert.match(html, /onclick="vbOpenSupP\(this\.dataset\.sup,'panwa'\)"/);
  assert.equal(rt.requests[0].path, '/v1/van-bills?month=2026-10&period=2');
  assert.equal(rt.legacy.filter((l) => l[0] === 'renderVanBill').length, 0, 'the legacy renderer is not used');
  rt.ctx.vbPersist();
  assert.equal(rt.legacy.filter((l) => l[0] === 'vbPersist').length, 0, 'the blob writer is silenced');
});

test('van bills: overview shows the missing-rate rows, the pier block and the codes the server sends', async () => {
  const rt = runtime({ handlers: { ...VANS, 'GET /v1/van-bills': overview(['Co A'], {
    piers: [pierBlock([partnerRow('Co A', { trips: 3, pax: 20, booked_pax: 20, missing_rate: 3, by_code: [{ code: 'PP', bill: 4000 }], extra_totals: { vans: 1, bill: 321 } })],
      { trips: 3, pax: 20, bill: 4321, vans: 17, missing_rate: 3 })],
    totals: { trips: 3, pax: 20, bill: 4321, sale: 0, pl: 0, missing_rate: 40, avg_pax_per_trip: 6.67 } }) } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 1 });
  rt.ctx.renderVanBill(); await rt.settle();
  const html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /<b>40<small>แถว<\/small>/, 'rows without a rate: the server\'s number');
  assert.match(html, /<td>17<\/td>/, 'vans of the pier block');
  assert.match(html, /ยังไม่ใส่เรต · 3 แถว/, 'an owner with no rate at all');
  assert.match(html, /vbx-cd" style="background:#C0392B">PP<\/span><span class="vbx-cdv">4,000/);
  assert.match(html, />นอก<\/span><span class="vbx-cdv">321/, 'typed (outside) vans');
  assert.match(html, /6\.67/, 'average of the server');
});

test('van bills: a row click opens that owner\'s bill of that pier, not a demo vehicle\'s partner', async () => {
  // vbSuppliers() reads SB_VEHICLES, which in ops mode still holds 08-app.js's demo vehicles ('Co A', 'Co B' here)
  const rt = runtime({ handlers: { ...VANS,
    'GET /v1/van-bills': overview(['ภูเก็ตล่ำซำ', 'Queen']),
    'GET /v1/van-bills/%E0%B8%A0%E0%B8%B9%E0%B9%80%E0%B8%81%E0%B9%87%E0%B8%95%E0%B8%A5%E0%B9%88%E0%B8%B3%E0%B8%8B%E0%B9%8D%E0%B8%B2/2026-10/2': { body: bill({ partner: 'ภูเก็ตล่ำซำ' }) },
  } });
  rt.ctx._vb.ym = '2026-10';
  rt.ctx.renderVanBill(); await rt.settle();
  assert.match(rt.hosts['vanbill-host'].innerHTML, /data-sup="ภูเก็ตล่ำซำ" onclick="vbOpenSupP\(this\.dataset\.sup,'panwa'\)"/);
  rt.ctx.vbOpenSupP('ภูเก็ตล่ำซำ', 'panwa'); await rt.settle();   // what the row's onclick does
  assert.equal(rt.ctx._vb.sup, 'ภูเก็ตล่ำซำ', 'the clicked owner is kept');
  assert.equal(rt.ctx._vb.pier, 'panwa');
  assert.ok(rt.requests.some((r) => r.path.startsWith('/v1/van-bills/%E0%B8%A0') && r.path.endsWith('?pier=panwa')), 'that owner\'s sheet of the pier is fetched');
  const html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /<option value="Queen"/, 'the picker lists the period\'s owners from the server');
  assert.doesNotMatch(html, /Co A|Co B/, 'no demo partners in the picker');
});

test('van bills: opening "By partner" with no owner picked loads the period\'s owners first', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Queen']),
    'GET /v1/van-bills/Queen/2026-10/2': { body: bill({ partner: 'Queen' }) },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: '' });
  rt.ctx.renderVanBill(); await rt.settle();
  assert.equal(rt.ctx._vb.sup, 'Queen');
  assert.equal(rt.ctx._vb.pier, 'panwa', 'the first pier this owner works at');
  assert.equal(rt.requests[0].path, '/v1/van-bills?month=2026-10&period=2');
  assert.equal(rt.requests[1].path, '/v1/van-bills/Queen/2026-10/2', 'the whole bill tells which piers');
  assert.equal(rt.requests[2].path, '/v1/van-bills/Queen/2026-10/2?pier=panwa');
});

test('van bills: the owner\'s sheet is laid out as legacy, every figure from the server', async () => {
  const rows = [
    { ...bill().rows[0], ad: 9, chd: 2, inf: 1, foc: 0, pax: 12, booked_pax: 14, return_pax: 5, return_bookings: 1, drops: [{ name: 'Airport', changed: true }], new: true },
    { ...bill().rows[0], key: '2026-10-13~r10~veh1~R', date: '2026-10-13', return_only: true, ad: 0, pax: 0, booked_pax: 0, return_pax: 13, pickups: [], drops: [{ name: 'Karon', changed: false }], bill: 0, sale: 0, pl: 0 },
  ];
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: { body: bill({ rows, updated_by: 'AC.Tublamu', updated_at: '2026-10-09T07:22:18Z',
      // totals unlike the rows on purpose: the footer and cards show these, not sums of the rows
      totals: { ad: 90, chd: 20, inf: 10, foc: 3, vans: 2, outbound_vans: 1, avg_pax_per_van: 7.3, booked_pax: 181, pax: 168, bill: 7777, sale: 8888, pl: 1111, ex: 300, cut: 100 },
      by_code: [{ code: 'PP', vans: 3, pax: 12, bill: 5400, ex: 900, cut: 0, mix: [{ rate: 1500, ex: 300, cut: 0, per_van: 1800, vans: 3, amount: 5400 }] }] }) },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  const html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /<button class="on" onclick="vbPick\('van',''\)">ทุกคัน <em>2<\/em><\/button>/, 'van chips: all vans, with the pier\'s row count');
  assert.match(html, /11–20/); assert.match(html, /ตุลาคม 2569/);
  assert.match(html, /onclick="vbEdit\(\)">&#9998; แก้ไขช่องที่กรอกแล้ว/); assert.match(html, /onclick="vbPrint\(\)" title="[^"]*">&#128424; พิมพ์รวม · panwa/);
  assert.match(html, /onclick="vbPrintSplit\(\)"[^>]*>&#128424; พิมพ์แยกคัน/);   // legacy §vbSplit (parity L3): all vans → split or one bill
  assert.match(html, /มี 1 แถวที่เพิ่งโผล่หลังจากกรอกบิลใบนี้ไปแล้ว/);
  assert.match(html, /<span class="vbx-cd" style="background:#C0392B"[^>]*>PP<\/span>/);
  assert.match(html, /9 AD · 2 CHD · 1 INF/, 'pax types of a row');
  assert.match(html, /จอง 14 · ไม่ขึ้น 2/); assert.match(html, /รับกลับให้อีก 1 ใบ · 5 คน/);
  assert.match(html, /ขากลับอย่างเดียว · 13 คน/); assert.match(html, /ค่ารถอย่างเดียว/);
  assert.match(html, /7\.30<small>คน\/คัน/, 'average is the server\'s');
  assert.match(html, /90 AD · 20 CHD · 10 INF · 3 FOC/, 'footer pax types from server totals');
  assert.match(html, /฿7,777/); assert.match(html, /฿8,888/); assert.match(html, /฿1,111/);
  assert.match(html, /1,500 \+ 300 = 1,800<\/span><span class="x">× 3<\/span><span class="a">฿5,400/, 'code card mix from the server');
  assert.match(html, /แก้ล่าสุด AC\.Tublamu · 2026-10-09/);
  assert.match(html, /<span>\+ Extra<\/span><b>฿300<\/b><span>− หัก<\/span><b>฿100/);
});

test('van bills: an edit sends the whole override map and shows the server answer', async () => {
  let patched, cur = bill();
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: () => ({ body: cur }),
    [PATCHA]: (body) => { patched = body; cur = bill({ totals: { ...bill().totals, bill: 2100, pl: -1400 } }); return { body: cur }; },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  assert.match(rt.hosts['vanbill-host'].innerHTML, /จุดรับ/);
  rt.ctx.laOpsVanBills.setRow('2026-10-12~r10~veh1', 'rate', '2100'); await rt.settle();
  assert.deepEqual(plain(patched), { row_overrides: { K1: { rate: 1500, ex: null, cut: null, per: null }, '2026-10-12~r10~veh1': { rate: 2100, ex: null, cut: null, per: null } } });
  assert.match(rt.hosts['vanbill-host'].innerHTML, /2,100/);
});

test('van bills: two quick edits both land (each is built from the latest answer)', async () => {
  const sent = [];
  let cur = bill();
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: () => ({ body: cur }),
    [PATCHA]: (body) => { sent.push(body); cur = bill({ row_overrides: { ...cur.row_overrides, ...body.row_overrides } }); return { body: cur }; },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  rt.ctx.laOpsVanBills.setRow('2026-10-12~r10~veh1', 'ex', '300');
  rt.ctx.laOpsVanBills.setRow('2026-10-12~r10~veh1', 'cut', '-100');   // before the first answer
  await rt.settle();
  assert.equal(sent.length, 2);
  assert.deepEqual(plain(sent[1].row_overrides['2026-10-12~r10~veh1']), { rate: null, ex: 300, cut: 100, per: null }, 'the second keeps the first; "-100" is a 100 deduction');
});

test('van bills: a filled field is locked until the edit button; save marks rows seen; cancel puts the figures back', async () => {
  const sent = [];
  let cur = bill();
  const rt = runtime({ confirmAnswer: true, handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: () => ({ body: cur }),
    [PATCHA]: (body) => { sent.push(plain(body)); if (body.per_pax != null) cur = bill({ ...body }); return { body: cur }; },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  let html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /<span class="vbx-ro" data-r="0" data-c="rate"[^>]*>1,700<\/span>/, 'a rate that is set is read-only');
  assert.match(html, /<input value="" onchange="laOpsVanBills.setRow\(this.getAttribute\('data-rk'\),'ex',this.value\)"/, 'an empty extra takes a value at once');
  rt.ctx.vbEdit(); await rt.settle();
  html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /<input value="1700" onchange="laOpsVanBills.setRow\(this.getAttribute\('data-rk'\),'rate'/);
  assert.match(html, /onclick="vbSave\(\)"/); assert.match(html, /onclick="vbCancel\(\)"/);
  rt.ctx.laOpsVanBills.setPerPax('250'); await rt.settle();
  rt.ctx.vbCancel(); await rt.settle();
  assert.equal(sent.length, 2);
  assert.equal(sent[1].per_pax, 100, 'cancel sends the per-pax sale from before the edit');
  assert.deepEqual(sent[1].route_rates, { PP: 1700 });
  assert.equal(rt.ctx._vb.edit, 0);
  rt.ctx.vbEdit(); await rt.settle();
  rt.ctx.vbSave(); await rt.settle();
  assert.deepEqual(sent[2], { mark_seen: true });
  assert.equal(rt.ctx._vb.edit, 0, 'saved: out of edit mode');
  assert.equal(rt.ctx.vbLeave(), true);
});

test('van bills: the sale price per person belongs to the pier on screen', async () => {
  const sent = [];
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: { body: bill({ per_pax_by_pier: { panwa: 100, tublamu: 80 } }) },
    [PATCHA]: (body) => { sent.push(plain(body)); return { body: bill() }; },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  rt.ctx.vbSetPer('120'); await rt.settle();
  assert.deepEqual(sent, [{ per_pax_by_pier: { panwa: 120, tublamu: 80 } }], 'one pier changed, the others kept');
});

test('van bills: an extra line is dated and noted like legacy; its date is sent as a date', async () => {
  const sent = [];
  let cur = bill();
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: () => ({ body: cur }),
    [PATCHA]: (body) => { sent.push(plain(body));
      cur = bill({ extra_lines: body.extra_lines.map((x, i) => ({ id: x.id || 'x' + i, ...x, bill: 0, sale: 0 })) }); return { body: cur }; },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  rt.ctx.laOpsVanBills.addExtra(); await rt.settle();
  assert.deepEqual(sent[0].extra_lines, [{ date: '2026-10-11', note: 'รถนอก', vans: 1, pax: 0, rate: 0, ex: 0, cut: 0, per_pax: 0, pier: 'panwa' }], 'the line belongs to the sheet it was added on');
  assert.match(rt.hosts['vanbill-host'].innerHTML, /<input type="date" value="2026-10-11"/, 'the new line is open to type in');
  rt.ctx.laOpsVanBills.setExtra('x0', 'date', '2026-10-15'); await rt.settle();
  assert.equal(sent[1].extra_lines[0].date, '2026-10-15');
});

test('van bills: a refused edit shows the server message and the screen keeps the server figures', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: { body: bill({ state: 'paid', paid: { at: 'x', by: 'u', on: '2026-10-13', via: 'cash', ref: null, amount: 1700 } }) },
    [PATCHA]: { status: 409, body: { statusCode: 409, code: 'bill_paid', message: 'The bill is paid: undo the payment first' } },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  rt.ctx.laOpsVanBills.setRate('5'); await rt.settle();
  assert.match(rt.toasts[0].sub, /undo the payment/);
  const html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /1,700/);
  assert.doesNotMatch(html, />(ยกเลิกการจ่าย|ส่งให้เจ้าของรถ)</, 'N3 (parity 2026-11-27): the legacy sheet has no send / pay step');
  assert.doesNotMatch(html, /<input /, 'a paid bill has no input');
  assert.doesNotMatch(html, /vbEdit\(\)/, 'and no edit button');
});

test('van bills: send, pay and pull-rates go to their endpoints', async () => {
  let cur = bill();
  const rt = runtime({ promptAnswer: 'transfer', handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: () => ({ body: cur }),
    'POST /v1/van-bills/Co%20A/2026-10/2/send': () => { cur = bill({ state: 'sent', sent: { at: '2026-10-13T00:00:00Z', by: 'u', bill: 1700, changed_since_sent: false } }); return { body: cur }; },
    'POST /v1/van-bills/Co%20A/2026-10/2/pay': (body) => { cur = bill({ state: 'paid', paid: { at: 'x', by: 'u', on: D, via: body.via, ref: body.ref, amount: 1700 } }); return { body: cur }; },
    'POST /v1/van-bills/Co%20A/2026-10/2/pull-rates': { status: 409, body: { statusCode: 409, code: 'no_van_rates', message: 'No rates set' } },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  rt.ctx.laOpsVanBills.send(); await rt.settle();
  assert.doesNotMatch(rt.hosts['vanbill-host'].innerHTML, />(บันทึกว่าจ่ายแล้ว|ส่งให้เจ้าของรถ|ดึงกลับเป็นร่าง)</, 'N3: the commands stay, the screen offers no send / pay button (legacy)');
  assert.match(rt.hosts['vanbill-host'].innerHTML, /ส่งแล้ว 2026-10-13/);
  rt.ctx.laOpsVanBills.pay(); await rt.settle();
  const pay = rt.requests.find((r) => r.path.endsWith('/pay'));
  assert.equal(pay.body.via, 'transfer'); assert.equal(pay.body.ref, 'transfer', 'ref is the second prompt');
  rt.ctx.laOpsVanBills.pullRates(); await rt.settle();
  assert.match(rt.toasts.at(-1).sub, /No rates set/);
});

// ── commissions ───────────────────────────────────────────────

const item = (id, over = {}) => ({ kind: 'tour_sale', id, booking_id: 'lg_1', voucher_ref: 'V1', label: 'Snorkel', date: D, seller: 'Noi',
  total: 1000, to_company: 800, commission: 200, collected: true, payout_id: null, ...over });

test('commissions: lists items and totals, pays out only the picked payable ones', async () => {
  let posted;
  const rt = runtime({ handlers: {
    'GET /v1/commissions': { body: { from: '2026-10-01', to: D, items: [item('ts1'), item('ts2', { collected: false }), item('ts3', { payout_id: 'cp_1' })],
      totals: [{ seller: 'Noi', commission: 600, paid: 200, unpaid: 400 }] } },
    'GET /v1/commission-payouts': { body: { payouts: [{ id: 'cp_1', seller: 'Noi', amount: 200, method: 'cash', paid_on: D, ref: null, note: null, items: [{}], voided_at: null }] } },
    'POST /v1/commission-payouts': (body) => { posted = body; return { status: 201, body: { id: 'cp_2' } }; },
    'POST /v1/commission-payouts/cp_1/void': { body: { id: 'cp_1', voided_at: 'x' } },
  } });
  rt.ctx.renderCommissions(); await rt.settle();
  const html = rt.hosts['commissions-host'].innerHTML;
  assert.match(html, /unpaid ฿400/);
  assert.equal((html.match(/type="checkbox"/g) || []).length, 1, 'only the collected, unpaid item can be picked');
  assert.match(rt.requests[0].path, /^\/v1\/commissions\?from=\d{4}-\d{2}-01&to=/);
  rt.ctx.laOpsCommissions.pick('tour_sale|lg_1|ts1', true);
  rt.ctx.laOpsCommissions.pick('tour_sale|lg_1|ts2', true);   // not payable: ignored
  rt.ctx.laOpsCommissions.payOut(); await rt.settle();
  assert.deepEqual(plain(posted.items), [{ kind: 'tour_sale', booking_id: 'lg_1', id: 'ts1' }]);
  assert.equal(posted.seller, 'Noi'); assert.equal(posted.method, 'cash');
  rt.ctx.laOpsCommissions.voidPayout('cp_1'); await rt.settle();
  assert.ok(rt.requests.some((r) => r.path === '/v1/commission-payouts/cp_1/void'));
});

test('commissions: a refused payout shows the server message and reloads', async () => {
  const rt = runtime({ handlers: {
    'GET /v1/commissions': { body: { items: [item('ts1')], totals: [] } },
    'GET /v1/commission-payouts': { body: { payouts: [] } },
    'POST /v1/commission-payouts': { status: 409, body: { statusCode: 409, code: 'already_paid', message: 'Already paid (payout cp_9)' } },
  } });
  rt.ctx.renderCommissions(); await rt.settle();
  rt.ctx.laOpsCommissions.pick('tour_sale|lg_1|ts1', true);
  rt.ctx.laOpsCommissions.payOut(); await rt.settle();
  assert.match(rt.toasts[0].sub, /Already paid/);
  assert.equal(rt.requests.filter((r) => r.path.startsWith('/v1/commissions')).length, 2, 'reloaded after the refusal');
});

test('van bills (parity L3): column O, the cash strip and the daily summary come from the server; "จ่ายสด" asks the server\'s plan', async () => {
  const paid = { ...bill().rows[0], key: '2026-10-13~r10~veh1', date: '2026-10-13', bill: 1700,
    cash: { lines: [{ row_id: 'pc1', pier: 'panwa', date: '2026-10-13', amount: 1700, total: 1700, vans: 1, by: 'AC' }], paid: 1700, diff: 0, state: 'paid' } };
  const open = { ...bill().rows[0], bill: 1750, cash: { lines: [], paid: 0, diff: 1750, state: 'none' } };
  const rt = runtime({ handlers: {
    'GET /v1/van-bills': overview(['Co A']),
    [WHOLE]: { body: bill({ rows: [open, paid], cash_totals: { paid: 1700, due: 1750, rows_paid: 1, rows_due: 1, differs: 0 },
      days: [{ date: '2026-10-12', trips: 1, outbound: 1, pax: 5, avg_pax_per_van: 5, car_cost: 1700, ex: 100, cut: 50, bill: 1750, sale: 1000, pl: -750, vans: 1, van_ids: ['veh1'] }] }) },
    'POST /v1/van-bills/Co%20A/2026-10/2/cash/plan': { body: { items: [{ keys: ['2026-10-12~r10~veh1'], parts: {}, date: '2026-10-12', pier: 'panwa', text: 'ค่ารถตู้ภูเก็ต PP 12/10/26 (1คัน) Somchai', amount: 1750, payee: 'Somchai', vans: 1, subs: ['VAN1'], base: 1700, ex: 100, cut: 50 }] } },
  } });
  Object.assign(rt.ctx._vb, { ym: '2026-10', per: 2, mode: 'one', sup: 'Co A' });
  rt.ctx.renderVanBill(); await rt.settle();
  const html = rt.hosts['vanbill-host'].innerHTML;
  assert.match(html, /<th class="">จ่ายสด<\/th>/);
  assert.match(html, /&#128181; จ่ายสด 1,750<\/button>/, 'the unpaid row');
  assert.match(html, /vbp-chip ok[^>]*>&#10003; จ่ายแล้ว ฿1,700/, 'the paid row');
  assert.match(html, /จ่ายสดหน้าท่าแล้ว <b class="ok">฿1,700<\/b><span class="mut">· 1 แถว<\/span>/);
  assert.match(html, /ยังไม่จ่าย <b class="due">฿1,750<\/b>/);
  assert.match(html, /<b>สรุปรายวัน<\/b><span>1 วัน · Co A/);
  assert.match(html, /onclick="vbPrint\(0,1\)">&#128424; พิมพ์สรุปรายวัน/);
  let painted = null;
  rt.ctx.vbPayPaint = function(){ painted = rt.ctx._vbPay; };
  rt.ctx.vbPayOpen(['2026-10-12~r10~veh1']); await rt.settle();
  const req = rt.requests.find((r) => r.path === '/v1/van-bills/Co%20A/2026-10/2/cash/plan');
  assert.ok(req, 'the plan is the server\'s');
  assert.deepEqual(JSON.parse(JSON.stringify(painted.items.map((i) => [i.ks, i.amt, i.who, i.ds]))), [[['2026-10-12~r10~veh1'], 1750, 'Somchai', '2026-10-12']], 'in legacy\'s dialog shape');
});
