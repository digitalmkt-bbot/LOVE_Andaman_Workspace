// §gjRet (2026-12-28) · the guide sheet names the guests whose van home is not the van they came in, and the boat they are on
// when it is not the sheet's own (YOON: Aluminous2, in on VAN (KL), home on Love1, which stands on the Aluminous1 sheet).
//   node --test test/unit/guide-job-return-van.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const APP = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8').replace(/\r\n/g, '\n');
const fnText = (name) => { const m = new RegExp(`\\nfunction ${name}\\(([\\s\\S]*?)\\n}\\n`).exec(APP); assert.ok(m, name); return `function ${name}(${m[1]}\n}\n`; };
const D = '2026-12-28', VANS = { love1: 'Love1', kl: 'VAN (KL)', love2: 'Love2' }, BOATS = { b1: 'Aluminous1', b10: 'Aluminous2' };
const sum = (p) => ['ad', 'chd', 'inf', 'foc'].reduce((n, k) => n + (+(p && p[k]) || 0), 0);

function ctx(bookings, rounds = {}, rowsOn = true) {
  const c = { PCK_RET_ROWS: rowsOn,
    ckBksOn: () => bookings, ckTripOn: (b) => b.trips[0], bkOpsRead: (b) => b.ops,
    pckPierOf: (r) => (r === 'r7' ? 'panwa' : 'tublamu'), bkIsOvnReturn: (t) => !!t.ovnLeg,
    bookingV2RetInfo: (b) => ({ sep: !!b.drop, selfRet: !!b.selfRet, ovnOut: !!b.ovnOut, sameVan: !!b.ops.returnSameVan }),
    ckPaxBreak: (p) => p, pckJobNames: (b) => ({ lead: b.leadPax, ex: [] }), pckGjPartNames: (NM, r) => ({ lead: r.vsp.altWho || NM.lead, ex: [] }),
    pckPartDrop: (b, d, sp) => ({ t: sp.dropHotel || '' }), pckJobDrop: (b) => (b.drop ? { t: b.drop } : null),
    bkBoatSplits: (b) => b.ops.boatSplits || null, bkSplitPax: (s) => s, bkPaxSum: sum, ckSplitSlot: (s, i) => i,
    ckPaxLeft: (b, d, k, n) => Math.max(0, n - ((b.lost || {})[k] || 0)), ckPaxLeftSlot: (b, d, i, k, n) => n,
    ckEsc: (s) => String(s), pckBoatColor: () => '#123456', bookingV2ContrastInk: () => '#fff',
    pckBoatName: (id) => BOATS[id], pckVanName: (id) => VANS[id],  _pckSameRun: (a, b) => !(a && b) || a.run === b.run
  };
  c.pckVanBoatSplit = (vid) => Object.keys(BOATS).filter((x) => bookings.some((b) => b.ops.vanId === vid && b.ops.boatId === x)).map((x) => ({ bid: x, run: rounds[x] || 0 }));
  vm.createContext(c);
  vm.runInContext(['pckVanHead', 'pckVanJoinHtml', 'pckRetLegs', 'pckRetVanBoats', 'pckRetBoatTag', 'pckRetVan', 'pckRetHeadHtml', 'pckRetRowHtml'].map(fnText).join(''), c);
  c._pckVbsOn = false;
  c.pckAgg = () => ({ n: 1, on: 1, pax: 2 });
  c.pier = (vid, bid) => c.pckVanHead({vid, rows: [{t: bookings[0].trips[0]}]}, D, bid);
  c.guide = (vid, bid) => {
    const legs = c.pckRetLegs(D, 'tublamu'), ret = c.pckRetVan(vid, D, bid, legs);
    return c.pckVanJoinHtml(vid, D, bid, 'gjoin', ret) + c.pckRetHeadHtml(ret, bid, c.pckRetVanBoats(legs, vid));
  };
  const text = (h) => h.replace(/&minus;/g, '−').replace(/<[^>]+>/g, ' ').replace(/&[#\w]+;/g, ' ').replace(/\s+/g, ' ');
  c.van = (vid, bid) => { const legs = c.pckRetLegs(D, 'tublamu'), R = c.pckRetVan(vid, D, bid, legs);
    return { go: R.go, home: R.home, less: Array.from(R.less, (L) => `${L.nm.lead} ${L.pax} ${L.kind || L.ret}`), head: text(c.pckRetHeadHtml(R, bid, c.pckRetVanBoats(legs, vid))), html: R.add.map((L) => c.pckRetRowHtml(L, bid, 11)), rows: R.add.map((L) => text(c.pckRetRowHtml(L, bid, 11))) }; };
  return c;
}
const bk = (lead, boat, van, ad, o = {}) => ({ status: 'confirmed', leadPax: lead, trips: [{ date: D, routeId: o.route || 'r4', pax: { ad }, ovnLeg: o.ovnLeg }], ...o, ops: { boatId: boat, vanId: van, ...(o.ops || {}) } });
const DAY = () => [bk('Alena', 'b1', 'love1', 6), bk('ALEKSEI', 'b1', 'kl', 2), bk('XIA', 'b10', 'kl', 7),
  bk('YOON', 'b10', 'kl', 2, { drop: 'Phuket Airport', ops: { vanReturnId: 'love1' } })];

test('the joining van gets a row of its own per booking: boat, +pax, drop-off, not counted; the head has the van\'s total home', () => {
  const c = ctx(DAY()), v = c.van('love1', 'b1');
  assert.deepEqual([v.go, v.home, v.rows.length], [6, 8, 1]);
  assert.match(v.head, /ขากลับจอยรถกับ Aluminous2.*ขากลับทั้งคัน 8 คน/);
  assert.match(v.rows[0], /เฉพาะขากลับ \+2 คน YOON จาก Aluminous2 .*ส่ง Phuket Airport/);
  assert.deepEqual([v.html[0].match(/<td/g).length, /colspan="10"/.test(v.html[0])], [2, true], 'tick box + one cell');
});

test('for now only the join badge is printed: no return-only row, no return total (§gjRetBadge)', () => {
  assert.match(APP, /\nvar PCK_RET_ROWS=false;/);
  assert.match(APP, /if\(_ret && PCK_RET_ROWS\) _ret\.add\.forEach/);
  const c = ctx(DAY(), {}, false);
  assert.match(c.van('love1', 'b1').head, /ขากลับจอยรถกับ Aluminous2/);
  assert.doesNotMatch(c.van('love1', 'b1').head, /ทั้งคัน/);
  assert.equal(c.van('kl', 'b10').head.trim(), '');
});

test('the van they left counts them out, said only on the sheet that has their row', () => {
  const c = ctx(DAY());
  assert.deepEqual(c.van('kl', 'b10').less, ['YOON 2 love1']);
  assert.match(c.van('kl', 'b10').head, /ขากลับทั้งคัน 9 คน/);
  assert.equal(c.van('kl', 'b1').head, '');
});

test('a guest of the same boat is marked with the van they came in, without a boat tag', () => {
  const c = ctx([bk('A', 'b1', 'love1', 3), bk('B', 'b1', 'kl', 1, { hotelName: 'Kata', ops: { vanReturnId: 'love1' } })]);
  assert.match(c.van('love1', 'b1').rows[0], /เฉพาะขากลับ \+1 คน B .*ขามา VAN \(KL\).*ส่ง Kata/);
});

test('a boat the van already carries out has its badge: no second one for the return', () => {
  const v = ctx([...DAY(), bk('D', 'b10', 'love1', 1)]).van('love1', 'b1');
  assert.doesNotMatch(v.head, /จอยรถกับ/); assert.match(v.head, /ขากลับทั้งคัน 9 คน/);
});

test('a van that takes home exactly who it brought says nothing', () => {
  const v = ctx([bk('A', 'b1', 'love1', 3), bk('B', 'b1', 'love1', 2, { ops: { vanReturnId: 'love1' } })]).van('love1', 'b1');
  assert.deepEqual([v.head, v.rows.length], ['', 0]);
});

test('no-shows are not counted, cancelled bookings and other piers are left out', () => {
  const day = DAY(); day[3].lost = { ad: 1 };
  day.push(bk('GONE', 'b1', 'kl', 5, { status: 'cancelled', ops: { vanReturnId: 'love1' } }), bk('PANWA', 'b1', 'kl', 5, { route: 'r7', ops: { vanReturnId: 'love1' } }));
  const v = ctx(day).van('love1', 'b1');
  assert.equal(v.home, 7); assert.equal(v.rows.length, 1); assert.match(v.rows[0], /\+1 คน YOON/);
  day[3].lost = { ad: 2 };
  assert.equal(ctx(day).van('love1', 'b1').rows.length, 0);
});

test('going back on their own, staying on the island, coming back from the island', () => {
  const v = ctx([bk('A', 'b1', 'love1', 4), bk('SELF', 'b1', 'love1', 1, { selfRet: true, drop: 'x' }), bk('STAY', 'b1', 'love1', 2, { ovnOut: true }), bk('BACK', 'b1', 'love1', 3, { ovnLeg: true })]).van('love1', 'b1');
  assert.deepEqual([v.go, v.home, v.less], [7, 7, ['SELF 1 self', 'STAY 2 ovn']]);
  assert.match(v.rows[0], /\+3 คน BACK.*รับกลับจากเกาะ/);
});

test('a booking split over two vans moves only the part with another van back', () => {
  const v = ctx([bk('A', 'b1', 'love1', 1), bk('FAM', 'b1', null, 4, { ops: { vanSplits: [{ main: true, ad: 2, vanId: 'kl' }, { ad: 2, vanId: 'kl', vanReturnId: 'love1', altWho: 'KIM', dropHotel: 'Seabed' }] } })]).van('love1', 'b1');
  assert.deepEqual([v.go, v.home, v.rows.length], [1, 3, 1]);
  assert.match(v.rows[0], /\+2 คน KIM.*ส่ง Seabed/);
});

test('Love1 gains a return join; 5487 loses it on both sheets once the last Aluminous2 party moves', () => {
  const day = DAY(), c = ctx(day, {}, false);
  for (const view of [c.guide, c.pier]) {
    assert.match(view('love1', 'b1'), /ขากลับจอยรถกับ Aluminous2/);
    assert.match(view('kl', 'b1'), /จอยรถกับ Aluminous2/);
  }
  day[2].ops.vanReturnId = 'love1';
  // §gjJoinLeg (29 Dec): the guide sheet now says so when the ride is shared on the way out only (it used to print nothing)
  assert.match(c.guide('kl', 'b1'), /เฉพาะขาไป จอยรถกับ Aluminous2/); assert.doesNotMatch(c.guide('kl', 'b1'), /ขากลับจอยรถกับ/);
  assert.match(c.guide('kl', 'b10'), /เฉพาะขาไป จอยรถกับ Aluminous1/);
  assert.match(c.pier('kl', 'b1'), /เฉพาะขาไป จอยรถกับ Aluminous2/);
  assert.equal(c.guide('love1', 'b1').match(/Aluminous2/g).length, 1);
});

test('unassigned return, self return and no-show do not imply a shared ride home', () => {
  for (const option of [{drop:'New hotel'}, {selfRet:true}, {lost:{ad:2}}]) {
    const c = ctx([bk('A','b1','kl',2), bk('B','b10','kl',2,option)], {}, false);
    assert.match(c.guide('kl','b1'), /เฉพาะขาไป จอยรถกับ Aluminous2/); assert.doesNotMatch(c.guide('kl','b1'), /ขากลับจอยรถกับ/);   // §gjJoinLeg · out only, never a shared ride home
  }
});

test('another round of the same van is not added to this round\'s total', () => {
  const day = [bk('A', 'b1', 'love1', 3), bk('B', 'b10', 'love1', 9), bk('C', 'b1', 'kl', 1, { ops: { vanReturnId: 'love1' } })];
  assert.equal(ctx(day).van('love1', 'b1').home, 13);
  assert.equal(ctx(day, { b10: 1 }).van('love1', 'b1').home, 4);
});

test('boats in the same van group are one shared round even when their pickup windows are 15+ minutes apart (§joinSameGroup)', () => {
  // owner, 29 Dec: GM1 group 4 · Aluminous2 06:15-06:30 and Aluminous1 06:45-07:00 printed "OTHER ROUND" — "มันคือจอยรถกันนะ"
  const mk = (boat, time, grp) => ({ status: 'confirmed', trips: [{ pax: { ad: 2 }, pickupTime: time }], ops: { boatId: boat, vanId: 'gm1', vanGroup: grp } });
  const run = (list) => {
    const c = { SB_BOOKINGS: list, ckTripOn: (b) => b.trips[0], bkOpsRead: (b) => b.ops, ckBookedPax: (t) => t.pax.ad, _pckVbsOn: false, _pckVbsMemo: null,
      pckAgg: () => ({}), vehGet: () => ({}) };
    vm.createContext(c);
    vm.runInContext(['pckVanBoatSplit', '_pckVanBoatSplitAll', '_pckMin', '_pckSameRun'].map(fnText).join(''), c);
    const r = c.pckVanBoatSplit('gm1', D);
    return { r: Array.from(r, (x) => `${x.bid} ${x.t0}-${x.t1}`), same: c._pckSameRun(r[0], r[1]) };
  };
  const a = run([mk('b10', '06:15-06:30', 4), mk('b1', '06:45-07:00', 4)]);
  assert.deepEqual(a.r, ['b10 06:15-06:30', 'b1 06:45-07:00']);   // the window now ends at the end of the range
  assert.equal(a.same, true);
  assert.equal(run([mk('b10', '06:15-06:30', 4), mk('b1', '07:30-07:45', 4)]).same, true, 'same van group wins over the clock');
  assert.equal(run([mk('b10', '06:15-06:30', 4), mk('b1', '06:45-07:00', 5)]).same, true, 'ranges 15 minutes apart are one round');
  assert.equal(run([mk('b10', '06:15-06:30', 4), mk('b1', '09:00-09:15', 5)]).same, false, 'another group hours later stays another round');
});

test('guide sheet: a Thai booking with no guide language gets TH; a set language is never replaced (§gjThai)', () => {
  const c = { ckEsc: String }; vm.createContext(c);
  c.pckGuideLangs = (b) => b.g || [];
  vm.runInContext(fnText('pckGjLangs'), c);
  assert.deepEqual(Array.from(c.pckGjLangs({ leadNationality: 'TH' })), ['TH']);
  assert.deepEqual(Array.from(c.pckGjLangs({ leadNationality: 'th ' })), ['TH']);
  assert.deepEqual(Array.from(c.pckGjLangs({ leadNationality: 'TH', g: ['EN'] })), ['EN']);
  assert.deepEqual(Array.from(c.pckGjLangs({ leadNationality: 'DE' })), []);
  assert.deepEqual(Array.from(c.pckGjLangs({})), []);
});

test('guide sheet badges name the leg: IN (grey), OUT, both legs = one IN/OUT badge (§gjJoinLeg)', () => {
  const c = {}; vm.createContext(c); vm.runInContext(fnText('pckGjJoinEn'), c);
  const sp = (t) => `<span class="gjoin" style="x">${t}</span>`;
  assert.equal(c.pckGjJoinEn(sp('เฉพาะขาไป จอยรถกับ Aluminous2')), '<span class="gjoin gin">IN &middot; JOIN Aluminous2</span>');
  assert.equal(c.pckGjJoinEn(sp('&#8617; ขากลับจอยรถกับ Aluminous2')), sp('OUT &middot; JOIN Aluminous2'));
  assert.equal(c.pckGjJoinEn(sp('จอยรถกับ Aluminous2')), sp('IN/OUT &middot; JOIN Aluminous2'));
});
