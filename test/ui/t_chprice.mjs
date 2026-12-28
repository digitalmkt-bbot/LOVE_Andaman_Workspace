// §chPrice · หน้า Charter Price (เครื่องคำนวณราคาเหมาลำ) · js/17-charter-price.js
//
// กันแปดอย่าง
//   1 ต้นทุนของหน้านี้ = ctCalc ของหน้า ต้นทุน & จุดคุ้มทุน (แผนเดียวกัน คนเท่ากัน เรือเดียวกัน)
//   2 ราคาขายที่ให้กำไร m% · คิดย้อนกลับแล้วได้กำไรไม่ต่ำกว่า m% ของรายได้หลังหัก VAT และค่าคอม
//   3 ราคาที่ลูกค้าต่อมา · ต่ำกว่าขั้นต่ำขึ้นแดง · ต่ำกว่าทุนขึ้นขาดทุน
//   4 ปิดของเสริม (รถรับส่ง) → ต้นทุนลดเท่ากับบรรทัดนั้นพอดี
//   5 เลือกเรือเช่า → มีบรรทัดค่าเช่า · คนเกินความจุ → ขึ้นคำเตือน
//   6 มุมมอง Sales ไม่มีต้นทุนแยกก้อนและราคาคุ้มทุนบนหน้าจอ
//   7 แผนต้นทุนที่บันทึกไว้ไม่ถูกแก้เลย (หน้านี้อ่านอย่างเดียว)
//   8 ไม่มี error บนหน้า
import { open, goView } from './_harness.mjs';

let bad = 0;
const ok   = m => console.log('  ✓ ' + m);
const fail = m => { bad++; console.log('  ✗ ' + m); };

const { page, errors, close } = await open({ blob: process.env.LAD, width: 1600, height: 1000 });
const R = await page.evaluate(async () => {
  const W = ms => new Promise(z => setTimeout(z, ms));
  const lg = document.getElementById('la-login'); if (lg) lg.remove();
  const p0 = ctBlankPlan('Charter test'); p0.pax = 30; p0.paxTH = 8; p0.chPct = 10; p0.cap = 38; p0.fuel = 40;
  const rt = ROUTES.filter(r => r.pier && r.color)[0];
  const p1 = ctBlankPlan('Charter pier test'); p1.famId = rt.id; p1.pax = 20; p1.cap = 38; p1.fuel = 40;
  ctPlansSave([p0, p1]);
  const boat = BOATS.filter(b => !b.retired && +b.cap > 0)[0];
  const all = ctRentAll(); all[boat.id] = Object.assign(ctRentBlank(), { amt: 450000, days: 30 }); ctRentAllSave(all);
  const own = BOATS.filter(b => !b.retired && +b.cap > 0 && b.id !== boat.id)[0];
  const before = JSON.stringify(ctPlans());
  nav(document.querySelector('.nav-item[data-view="charterprice"]')); await W(300);
  const out = {};
  // 1 · same heads as the plan, no boat picked
  _chp.touched = false; _chp.boatId = ''; _chp.date = ''; _chp.vz = 'plan'; chpSeed(true);
  out.zero = [_chp.adFR, _chp.chFR, _chp.adTH, _chp.chTH].every(v => v === 0) && chpCompute().px.n === 0;   // 1b · page opens with 0 guests
  { const pid0 = _chp.pid; _chp.adFR = 5; _chp.offer = 1000; _chp.comm = 10; _chp.off = { van: 1 }; _chp.touched = true; chpRender(); await W(30);   // 1c · clear button
    document.getElementById('chp-clr').click(); await W(30);
    out.clear = _chp.adFR === 0 && _chp.offer === '' && _chp.comm === 0 && !Object.keys(_chp.off).length && _chp.pid === pid0 && !!document.getElementById('chp-clr'); }
  _chp.vz = 'plan'; chpSeedPlan(); _chp.touched = true;
  let X = chpCompute();
  const pl = ctPlan(p0.id), ref = ctCalc(pl, Object.assign(ctCtxAt(pl, 30), { paxChTH: X.px.chTH }), ctTpl());
  out.same = { mine: X.cost, ref: ref.net, pax: X.px.n, ch: X.px.ch, th: X.px.th };
  // 2 · price for a margin
  out.tiers = X.tiers.map(t => ({ m: t.m, pct: t.pct, price: t.price, profit: t.profit, back: t.price * X.keep - X.cost }));
  out.keep = X.keep; out.R = X.R;
  chpSet('comm', 10); X = chpCompute();
  out.comm = { keep: X.keep, min: X.min.pct, tgt: X.tgt.pct };
  chpSet('comm', 0);
  chpSet('thb', 20000); X = chpCompute(); out.thb = { profit: X.tgt.profit, price: X.tgt.price };
  chpSet('target', 25);
  // 3 · offers
  X = chpCompute();
  chpSet('offer', X.min.price - 500); await W(30);
  out.low = document.querySelector('#chp-host .chp-rev') ? document.querySelector('#chp-host .chp-rev').innerText : '';
  chpSet('offer', Math.round(X.be.price * 0.8)); await W(30);
  out.loss = document.querySelector('#chp-host .chp-rev').innerText;
  chpSet('offer', X.tgt.price + 1000); await W(30);
  out.good = document.querySelector('#chp-host .chp-rev').innerText;
  chpSet('offer', '');
  // 4 · add-on off
  X = chpCompute(); const van = X.C.rows.filter(r => r.id === 'van')[0];
  chpAddon('van', false); const X2 = chpCompute();
  out.addon = { van: van ? van.net : null, drop: X.cost - X2.cost, has: !!document.querySelector('#chp-host .chp-add') };
  chpAddon('van', true);
  ctTplSave(ctTpl());   // a saved template marks the van line as an on-demand line (the real data's shape)
  // 4b · §chpVanZone · van cost = vans x the zone's rate; Phuket and Khaolak differ; back to per head = the plan's figure
  const vanNet = () => { const r = chpCompute().C.rows.filter(r => r.id === 'van')[0]; return r ? r.net : 0; };
  const perHead = vanNet();
  const keepR = ctRead('van_rates'); const gk = (vanGroups()[0] || { key: 'p:—' }).key;
  const VRt = {}; vanGroups().forEach(g => { VRt[g.key] = { base: 1700 }; }); VRt[gk] = VRt[gk] || { base: 1700 };
  ctWrite('van_rates', VRt);
  chpSet('vz', 'PK'); let Xv = chpCompute(); const pk = { net: vanNet(), v: Xv.van };
  const VRk = JSON.parse(JSON.stringify(VRt)); Object.keys(VRk).forEach(k => { VRk[k].rt = { '': { KL: 3000 } }; });
  ctWrite('van_rates', VRk);
  chpSet('vz', 'KL'); await W(30); Xv = chpCompute(); const kl = { net: vanNet(), v: Xv.van };
  const zoneBtns = [...document.querySelectorAll('#chp-host .chp-vz button')].map(b => b.getAttribute('data-z') + (b.classList.contains('on') ? '*' : ''));
  const row1 = { oneRow: !!document.querySelector('#chp-host .chp-vrow .chp-vz'), editHidden: !document.getElementById('chp-vn') };
  chpSet('vedit', 1); await W(20); row1.editShown = !!document.getElementById('chp-vn'); chpSet('vedit', 0);
  chpSet('vn', 5); chpSet('vr', 2000); const manual = vanNet();
  chpSet('vn', ''); chpSet('vr', '');
  chpSet('vz', 'plan'); const back = vanNet();
  chpSet('vz', 'PK'); const odPk = { od: !!(ctTpl().lines.filter(l => l.id === 'van')[0] || {}).od, net: vanNet(), v: chpCompute().van }; chpSet('vz', 'plan');
  ctWrite('van_rates', keepR || {});
  out.zone = { perHead, pk, kl, zoneBtns, manual, back, odPk, row1 };
  // 5 · rented boat + over capacity
  chpSet('boatId', boat.id); X = chpCompute();
  out.rent = { row: X.C.rows.some(r => r.id === 'rent'), dep: X.C.rows.some(r => r.id === 'dep'), cap: X.cap, boatCap: +boat.cap };
  chpSet('boatId', own.id); X = chpCompute(); out.ownRent = X.C.rows.some(r => r.id === 'rent');
  chpSet('adFR', +own.cap + 5); await W(30);
  out.over = /เกินความจุเรือ/.test(document.getElementById('chp-host').innerText);
  chpSet('adFR', 10);
  // 5b · §chpBoatClass · Love / rented, then boat type + engines only (no boat names)
  chpSet('boatId', ''); chpSet('own', 'love'); await W(30);
  const tiles = () => [...document.querySelectorAll('#chp-boat button')].map(b => ({ c: b.getAttribute('data-c'), t: b.querySelector('b').textContent, s: b.querySelector('small').textContent, on: b.classList.contains('on') }));
  const love = tiles(), names = BOATS.map(b => b.name), hostTxt = document.getElementById('chp-boat').innerText;
  const loveCls = chpClasses(ctPlan(p0.id), 'love');
  chpSet('own', 'rent'); await W(30);
  const rentT = tiles(), rentCls = chpClasses(ctPlan(p0.id), 'rent');
  chpSet('bcls', rentCls[0].key); await W(30); let Xc = chpCompute();
  const rentPick = { row: Xc.C.rows.some(r => r.id === 'rent'), cap: Xc.cap, max: rentCls[0].max, on: tiles().filter(t => t.on).map(t => t.c).join(), line: chpLineText(Xc) };
  chpSet('own', 'love'); const cleared = _chp.bcls === '';
  // the type's cost = its most expensive boat
  const c0 = loveCls[0]; chpSet('bcls', c0.key); Xc = chpCompute();
  const each = c0.boats.map(b => { _chp.bcls = ''; _chp.boatId = b.id; const v = chpCompute().cost; _chp.boatId = ''; return v; });
  out.pick = { love: love.map(t => t.t), first: love.filter(t => t.on).length === 1 && love.every(t => t.c), cols: getComputedStyle(document.getElementById('chp-boat')).gridTemplateColumns.split(' ').length, noNames: !names.some(n => hostTxt.includes(n)), counts: love.every(t => /ว่าง \d+ ลำ/.test(t.s)),
    engs: loveCls.every(c => c.boats.every(b => (+b.engineCount >= 4 ? 4 : Math.round(+b.engineCount || 0)) === c.eng)), rentKeys: rentT.map(t => t.c), rentBoats: rentCls.flatMap(c => c.boats.map(b => b.id)), rentBoat: boat.id,
    rentPick, cleared, clsCost: Xc.cost, maxCost: Math.max(...each), tabs: document.querySelectorAll('#chp-host .chp-own button').length };
  // free boats of the picked type on the travel date are listed under the chips
  const dayF = _chp.date; (TRIPS[dayF] = TRIPS[dayF] || {}); const busyB = c0.boats[0], keepF = TRIPS[dayF][busyB.id];
  TRIPS[dayF][busyB.id] = { route: rt.id, type: 'normal', booked: 0 }; chpSet('bcls', c0.key); await W(30);
  const boxTxt = document.querySelector('#chp-free .v').innerText, bzTxt = (document.querySelectorAll('#chp-free .v')[1] || {}).innerText || '';
  // 5i · §chpPickBoat · placed boats are listed separately; tapping a boat prices with it, tapping again goes back to the most expensive
  const costOf = id => { const k = _chp.bcls; _chp.bcls = ''; _chp.boatId = id; const v = chpCompute().cost; _chp.boatId = ''; _chp.bcls = k; return v; };
  const bBtn = document.querySelector('#chp-free button[data-b="' + busyB.id + '"]'); const isBz = !!(bBtn && bBtn.classList.contains('bz'));
  if (bBtn) bBtn.click(); await W(30);
  const XP = chpCompute(), onBtn = document.querySelector('#chp-free button.on');
  out.pickBoat = { isBz, picked: XP.picked && XP.picked.id === busyB.id, cost: XP.cost, want: costOf(busyB.id), on: onBtn && onBtn.getAttribute('data-b') === busyB.id,
    warn: /ถูกวางทริปไว้แล้ว/.test(document.getElementById('chp-host').innerText) };
  document.querySelector('#chp-free button[data-b="' + busyB.id + '"]').click(); await W(30);
  out.pickBoat.back = !_chp.pick && Math.abs(chpCompute().cost - Math.max(...c0.boats.map(b => costOf(b.id)))) < 1;
  chpSet('pick', busyB.id); chpSet('bcls', c0.key); out.pickBoat.reset = _chp.pick === '';
  out.free = { ok: bzTxt.includes(busyB.name) && !boxTxt.includes(busyB.name) && c0.boats.filter(b => b.id !== busyB.id && !(TRIPS[dayF][b.id] || {}).route).every(b => boxTxt.includes(b.name)), busy: /เรือที่ว่าง/.test(document.getElementById('chp-free').innerText), date: !!(document.getElementById('chp-pid').compareDocumentPosition(document.getElementById('chp-date')) & 4) && !!(document.getElementById('chp-date').compareDocumentPosition(document.getElementById('chp-boat')) & 4), arrows: document.querySelectorAll('#chp-host .chp-arw').length, gone: !document.querySelector('#chp-host .chp-at') && !document.querySelector('#chp-host .chp-cap') };
  if (keepF) TRIPS[dayF][busyB.id] = keepF; else delete TRIPS[dayF][busyB.id];
  chpSet('bcls', '');
  // 5j · §chpCapDay · a seat range covering the travel date is the capacity on the page; a day outside the range = the boat's own seats
  { const cb = busyB, keepH = cb.capHist, d0 = _chp.date, own = +cb.cap, top = Math.max(...c0.boats.map(b => +b.cap)) + 6;
    cb.capHist = [{ id: 'sr1', from: d0, to: d0, cap: top, reason: 'test' }];
    chpSet('bcls', c0.key); chpSet('pick', cb.id); await W(30);
    const inn = { cap: chpCompute().cap, max: chpCompute().cls.max, btn: document.querySelector('#chp-free button[data-b="' + cb.id + '"] small').innerText };
    const d1 = new Date(d0 + 'T12:00:00'); d1.setDate(d1.getDate() + 1); _chp.date = d1.toISOString().slice(0, 10); const out1 = chpCap(cb); _chp.date = d0;
    out.capDay = { ok: inn.cap === top && inn.max === top && inn.btn.startsWith(String(top)) && out1 === own, inn, out1, own, top };
    cb.capHist = keepH; chpSet('pick', ''); chpSet('bcls', ''); }
  // 5k · §chpBoatFree · free = usable that day: a rented boat with no status, a cancelled rental and a boat in repair are not free, but can still be picked
  { const d0 = _chp.date, mk = (id, log) => ({ id, name: id, cap: 30, type: 'Speedboat', engineCount: 3, ownership: 'charter', pier: 'tublamu', log }), n0 = BOATS.length;
    const row = (s, note) => [{ id: 'l' + s + note, from: d0, to: d0, s, note, loc: 'Tub Lamu Pier' }];
    const own1 = Object.assign(mk('ZOwnFix', row('fixing', '')), { ownership: 'own' });
    BOATS.push(mk('ZOpen', row('available', '')), mk('ZNone', []), mk('ZCxl', row('unavailable', 'ยกเลิกเรือเช่า · x')), mk('ZTrip', row('available', '')), own1);
    TRIPS[d0]['ZTrip'] = { route: rt.id, type: 'normal', booked: 0 };
    chpSet('own', 'rent'); chpSet('bcls', 'sp3'); await W(30);
    const cl = chpCompute().cls, H = {}; document.querySelectorAll('#chp-free button').forEach(b => { H[b.getAttribute('data-b')] = b.className + '|' + b.innerText; });
    const tile = document.querySelector('#chp-boat button[data-c="sp3"] small').innerText;
    chpSet('pick', 'ZNone'); await W(30); const wNone = document.getElementById('chp-host').innerText.includes('ZNone ยังไม่มีสถานะ'), pk = (chpCompute().picked || {}).id;
    chpSet('pick', 'ZCxl'); await W(30); const wCxl = document.getElementById('chp-host').innerText.includes('ZCxl ไม่พร้อมใช้');
    out.boatFree = { free: cl.free.map(b => b.id).filter(x => x[0] === 'Z').join(), tileOk: tile.includes('ว่าง ' + cl.free.length + ' ลำ'), H, st: ['ZOpen', 'ZNone', 'ZCxl', 'ZTrip', 'ZOwnFix'].map(id => chpBoatState(getBoat(id))).join(), wNone, wCxl, pk };
    BOATS.length = n0; delete TRIPS[d0]['ZTrip']; chpSet('own', 'love'); chpSet('pick', ''); chpSet('bcls', ''); }
  // 5c · §chpBoatAt · only boats at the programme's pier on the travel date are counted; placed boats are not free
  chpSet('pid', p1.id); chpSet('allPier', false); await W(30);
  const day = _chp.date, usable = BOATS.filter(b => b && b.id && b.active !== false && !b.retired && +b.cap > 0);
  const want = usable.filter(b => getBoatCurrentPier(b, day) === rt.pier).map(b => b.id).sort();
  const counted = () => ['love', 'rent'].flatMap(o => chpClasses(ctPlan(p1.id), o).flatMap(c => c.boats.map(b => b.id))).sort();
  const got = counted();
  chpSet('allPier', true); const gotAll = counted(); chpSet('allPier', false);
  const wantAll = usable.filter(b => getBoatCurrentPier(b, day) !== 'shop').map(b => b.id).sort();
  out.at = { pier: rt.pier, want: want.length, same: JSON.stringify(got) === JSON.stringify(want), all: JSON.stringify(gotAll) === JSON.stringify(wantAll), more: wantAll.length - want.length };
  // 5e · §chpPierPick · pier pills sit above the programme field
  out.pierPills = [...document.querySelectorAll('#chp-host .chp-inp .chp-pills.in .chp-pill')].map(b => b.getAttribute('data-p'));
  // 5d · §chpProgPick · programmes grouped by pier, programme colour on each row
  chpMenu(true); await W(30);
  const hex = c => { const m = String(c).match(/\d+/g); return m ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : ''; };
  const it = document.querySelector('#chp-pkm .chp-pki[data-id="' + p1.id + '"]');
  out.prog = { heads: [...document.querySelectorAll('#chp-pkm .chp-pkh b')].map(x => x.textContent), items: document.querySelectorAll('#chp-pkm .chp-pki').length,
    dot: it ? hex(getComputedStyle(it.querySelector('.dot')).backgroundColor) : '', col: String(rt.color).toLowerCase(), pierName: ctPierName(rt.pier),
    btnDot: hex(getComputedStyle(document.querySelector('#chp-pid .dot')).backgroundColor) };
  document.querySelector('#chp-pkm .chp-pki[data-id="' + p0.id + '"]').click(); await W(30);
  out.prog.picked = _chp.pid === p0.id && !document.getElementById('chp-pkm') && document.getElementById('chp-pid').getAttribute('data-id') === p0.id;
  // 5f · §chpScroll · only the input card scrolls; it keeps its place across a redraw
  { const inp = document.querySelector('#chp-host .chp-inp'); inp.scrollTop = 200; const y0 = inp.scrollTop; chpSet('comm', 5); await W(30); const inp2 = document.querySelector('#chp-host .chp-inp');
    out.scroll = { own: getComputedStyle(inp2).overflowY, can: inp2.scrollHeight > inp2.clientHeight, y0, y1: inp2.scrollTop, page: document.documentElement.scrollHeight <= window.innerHeight + 2 }; chpSet('comm', 0); }
  // 5g · §chpSum · trip summary on the result side, bottom edge level with the input card
  { const sm = document.querySelector('#chp-host .chp-sum'), X5 = chpCompute(), o = document.querySelector('#chp-host .chp-out'), i = document.querySelector('#chp-host .chp-inp');
    const lastB = Math.max(...[...o.querySelectorAll('.chp-card,.chp-foot')].map(e => e.getBoundingClientRect().bottom));
    out.sum = { has: !!sm, txt: sm ? sm.innerText : '', name: X5.pl.name, n: X5.px.n, price: chpN(chpDeal(X5).net), bottom: o.scrollHeight > o.clientHeight + 1 ? 0 : Math.abs(lastB - i.getBoundingClientRect().bottom), top: Math.abs(o.getBoundingClientRect().top - i.getBoundingClientRect().top) }; }
  // 5h · §chpEdge · the page panel's top and bottom edges match the sidebar's
  { const sb = document.querySelector('.sidebar').getBoundingClientRect(), c = document.querySelector('#chp-host .chp').getBoundingClientRect();
    out.edge = { top: Math.round(c.top - sb.top), bottom: Math.round(c.bottom - sb.bottom), fit: document.querySelector('#chp-host .chp').classList.contains('fit'), page: document.documentElement.scrollHeight <= window.innerHeight + 2 }; }
  // 6 · views
  chpSet('view', ''); await W(30);
  const txtFull = document.getElementById('chp-host').innerText;
  chpSet('view', 'sales'); await W(30);
  const txtSales = document.getElementById('chp-host').innerText;
  out.views = { fullCost: /ต้นทุนแยกก้อน/.test(txtFull) && /ราคาคุ้มทุน/.test(txtFull), salesCost: /ต้นทุนแยกก้อน|ราคาคุ้มทุน|ต้นทุนรวม/.test(txtSales), salesPrice: /ราคาแนะนำ/.test(txtSales) && /ราคาขั้นต่ำ/.test(txtSales) };
  chpSet('view', '');
  // 6b · §chpEN · English version
  document.querySelector('#chp-lang button:last-child').click(); await W(200);
  const enTxt = document.getElementById('chp-host').innerText;
  out.en = { on: laLangGet() === 'en', keys: ['Suggested price', 'Recommended selling price', 'Programme', 'Guests', 'Add-ons', 'Cost breakdown', 'Love boats', 'Phuket', 'Khaolak'].filter(k => !enTxt.includes(k)),
    thai: [...new Set(enTxt.match(/[\u0E01-\u0E3A\u0E40-\u0E7F]+/g) || [])].slice(0, 12), line: chpLineText(chpCompute()) };
  document.querySelector('#chp-lang button:first-child').click(); await W(200);
  out.en.back = laLangGet() === 'th' && /ราคาแนะนำ/.test(document.getElementById('chp-host').innerText);
  // 7 · stored plans untouched
  out.untouched = JSON.stringify(ctPlans()) === before;
  out.line = chpLineText(chpCompute());
  return out;
});

const near = (a, b, e = 0.01) => Math.abs(a - b) <= e;
if (near(R.same.mine, R.same.ref) && R.same.pax === 30 && R.same.ch === 3 && R.same.th === 8) ok('1 ต้นทุนเท่ากับ ctCalc ของหน้าต้นทุน (' + Math.round(R.same.mine) + ')');
else fail('1 ' + JSON.stringify(R.same));
const t2 = R.tiers.every(t => t.pct >= t.m - 1e-6 && t.pct < t.m + 0.05 && near(t.profit, t.back)) && R.tiers[0].m === 15
  && near(R.keep, 1 - R.R) && near(R.comm.keep, (1 - R.R) * 0.9, 1e-9) && R.comm.min >= 15 - 1e-6 && R.comm.tgt >= 25 - 1e-6
  && R.thb.profit >= 20000 && R.thb.profit < 20010;
if (t2) ok('2 ราคาที่ให้กำไร 15/25/35% และแบบใส่เป็นบาท คิดย้อนกลับได้กำไรตามเป้า (รวมกรณีมีคอม 10%)');
else fail('2 ' + JSON.stringify({ tiers: R.tiers, comm: R.comm, thb: R.thb }));
if (/ต่ำกว่าขั้นต่ำ 15%/.test(R.low) && /ขาดทุน/.test(R.loss) && /ขายได้/.test(R.good)) ok('3 ราคาที่ลูกค้าต่อ · ต่ำกว่าขั้นต่ำ / ขาดทุน / ขายได้ ขึ้นถูก');
else fail('3 ' + JSON.stringify([R.low, R.loss, R.good]));
if (R.addon.van > 0 && near(R.addon.van, R.addon.drop) && R.addon.has) ok('4 ปิดรถรับส่ง · ต้นทุนลด ' + Math.round(R.addon.drop) + ' เท่ากับบรรทัดนั้น');
else fail('4 ' + JSON.stringify(R.addon));
const zn = R.zone;
if (zn.pk.v && zn.pk.v.vans === Math.ceil(30 / zn.pk.v.seat) && zn.pk.v.rate === 1700 && near(zn.pk.net, zn.pk.v.vans * 1700) && zn.kl.v.rate === 3000 && near(zn.kl.net, zn.kl.v.vans * 3000)
  && zn.zoneBtns.join(',') === 'PK,KL*,plan' && near(zn.manual, 10000) && near(zn.back, zn.perHead) && near(zn.odPk.net, zn.odPk.v.vans * zn.odPk.v.rate) && zn.row1.oneRow && zn.row1.editHidden && zn.row1.editShown) ok('4b ค่ารถแยกโซน · Phuket ' + zn.pk.v.vans + ' คัน x 1,700 = ' + zn.pk.net + ' · Khaolak x 3,000 = ' + zn.kl.net + ' · แก้จำนวนคันและราคาเองได้ · ต่อหัวตามแผนได้เลขเดิม · โซนอยู่แถวเดียวกับรถรับส่ง ช่องแก้ซ่อนจนกด ✎');
else fail('4b ' + JSON.stringify(zn));
if (R.rent.row && !R.rent.dep && R.rent.cap === R.rent.boatCap && !R.ownRent && R.over) ok('5 เรือเช่ามีบรรทัดค่าเช่าแทนค่าเสื่อม · เรือบริษัทไม่มี · คนเกินความจุขึ้นเตือน');
else fail('5 ' + JSON.stringify({ rent: R.rent, own: R.ownRent, over: R.over }));
const pk = R.pick;
if (pk.tabs === 2 && pk.first && pk.cols === 3 && R.free.ok && R.free.busy && R.free.date && R.free.arrows === 0 && R.free.gone && pk.noNames && pk.counts && pk.engs && pk.love.length >= 3 && pk.love.every(l => /^(Catamaran|Speedboat|ประเภทอื่น)[34] EN$/.test(l)) && pk.rentBoats.length === 1 && pk.rentBoats[0] === pk.rentBoat
  && pk.rentPick.row && pk.rentPick.cap === pk.rentPick.max && pk.rentPick.on === pk.rentKeys[0] && /เรือ: (Catamaran|Speedboat|ประเภทอื่น) [34] เครื่องยนต์/.test(pk.rentPick.line) && pk.cleared && near(pk.clsCost, pk.maxCost)) ok('5b เรือเป็นชิป 3 อัน ' + pk.love.join(' | ') + ' · กดแล้วขึ้นเฉพาะลำที่ว่างของวันนั้น · ไม่มีบรรทัดนับเรือและแถบที่นั่ง · วันเดินทางอยู่ใต้โปรแกรม · ต้นทุน = ลำที่แพงสุดของประเภท');
else fail('5b ' + JSON.stringify([pk, R.free]));
const at = R.at;
if (R.clear) ok('1c ปุ่มล้าง · ลูกค้า 0 ราคาที่ต่อ ค่าคอม ของเสริม กลับค่าเริ่ม · โปรแกรมคงเดิม'); else fail('1c ปุ่มล้าง');
if (R.zero) ok('1b เปิดหน้ามาลูกค้าเป็น 0 ทุกช่อง'); else fail('1b ไม่เป็น 0');
const pbx = R.pickBoat;
if (pbx && pbx.isBz && pbx.picked && Math.abs(pbx.cost - pbx.want) < 1 && pbx.on && pbx.warn && pbx.back && pbx.reset) ok('5i กดชื่อลำ (รวมลำที่วางทริปแล้ว) = คิดราคาจากลำนั้น · กดซ้ำกลับไปลำที่แพงสุด · เปลี่ยนประเภทแล้วล้าง');
else fail('5i ' + JSON.stringify(pbx));
if (R.capDay && R.capDay.ok) ok('5j ความจุ = ที่นั่งของวันเดินทาง (ช่วงวันที่) · วันนอกช่วง = ค่าตั้งต้น');
else fail('5j ' + JSON.stringify(R.capDay));
const bf = R.boatFree;
if (bf && bf.free === 'ZOpen' && bf.tileOk && bf.st === 'free,none,off,trip,off' && /^no\|/.test(bf.H.ZNone) && /^of( on)?\|.*ยกเลิกเช่า/s.test(bf.H.ZCxl) && /^bz\|/.test(bf.H.ZTrip) && bf.wNone && bf.wCxl && bf.pk === 'ZNone') ok('5k ว่าง = พร้อมใช้จริงวันนั้น · เรือเช่าไม่มีสถานะ / ยกเลิกเช่า / ซ่อม ไม่นับว่าง แต่ยังกดคิดราคาได้ พร้อมคำเตือน');
else fail('5k ' + JSON.stringify(bf));
if (at.want >= 1 && at.same && at.all && R.pierPills.join(',') === ',panwa,tublamu,ranong') ok('5c ชิปเรือนับเฉพาะเรือที่อยู่ท่า ' + at.pier + ' ในวันเดินทาง (' + at.want + ' ลำ จาก ' + (at.want + at.more) + ') · ปุ่มท่าเรืออยู่เหนือช่องโปรแกรม');
else fail('5c ' + JSON.stringify(at));
const pg = R.prog;
if (pg.heads.length === 2 && pg.heads[0] === pg.pierName && pg.items === 2 && pg.dot === pg.col && pg.btnDot === pg.col && pg.picked) ok('5d โปรแกรมแยกตามท่า (' + pg.heads.join(' | ') + ') · จุดสีตรงกับสีโปรแกรม ' + pg.col + ' · กดเลือกแล้วเปลี่ยนแผน');
else fail('5d ' + JSON.stringify(pg));
const scr = R.scroll;
if (scr.own === 'auto' && scr.page && (scr.can ? (scr.y0 > 0 && scr.y1 === scr.y0) : true))   /* ถ้ากล่องสั้นพอดีจอ (ไม่ต้องเลื่อน) ก็ถือว่าผ่าน */ ok('5f เลื่อนเฉพาะกล่องกรอกข้อมูล · หน้าไม่เลื่อน · วาดใหม่แล้วตำแหน่งเลื่อนอยู่ที่เดิม');
else fail('5f ' + JSON.stringify(scr));
const eg = R.edge;
if (eg.fit && Math.abs(eg.top) <= 1 && Math.abs(eg.bottom) <= 1 && eg.page) ok('5h ขอบบนและขอบล่างของแผงตรงกับ Sidebar · หน้าไม่เลื่อน');
else fail('5h ' + JSON.stringify(eg));
const sm = R.sum;
if (sm.has && sm.txt.includes(sm.name) && sm.txt.includes(sm.n + ' คน') && sm.txt.includes(sm.price) && /สรุปรายการทริป/.test(sm.txt) && /วันเดินทาง/.test(sm.txt) && sm.bottom <= 4 && sm.top <= 2) ok('5g สรุปรายการทริปอยู่ฝั่งผลลัพธ์ (โปรแกรม วันเดินทาง เรือ ลูกค้า ของเสริม ราคา) · ขอบบนและขอบล่างตรงกับกล่องฝั่งซ้าย');
else fail('5g ' + JSON.stringify(sm));
if (R.views.fullCost && !R.views.salesCost && R.views.salesPrice) ok('6 มุมมอง Sales ไม่มีต้นทุนแยกก้อน / ราคาคุ้มทุน · ยังมีราคาขั้นต่ำและราคาแนะนำ');
else fail('6 ' + JSON.stringify(R.views));
if (R.en.on && !R.en.keys.length && !R.en.thai.length && /Net Rate: [\d,]+ THB/.test(R.en.line) && R.en.back) ok('6b เวอร์ชันอังกฤษ · ไม่มีข้อความไทยค้างบนหน้า · ข้อความ LINE เป็นอังกฤษ · สลับกลับไทยได้');
else fail('6b ' + JSON.stringify(R.en));
if (R.untouched && /Net Rate: [\d,]+ บาท/.test(R.line)) ok('7 แผนต้นทุนที่บันทึกไว้ไม่ถูกแก้ · ข้อความสำหรับ LINE มีราคา');
else fail('7 ' + JSON.stringify({ untouched: R.untouched, line: R.line }));
/* §chpAddPrice · ของเสริมบอกกี่คน × ราคา และแก้ราคาต่อหัวได้ · ไม่แตะสูตรกลาง */
const ap = await page.evaluate(() => {
  const keep = JSON.stringify({ a: _chp.adFR, b: _chp.chFR, c: _chp.adTH, d: _chp.chTH, off: _chp.off, view: _chp.view }), tpl0 = JSON.stringify(ctTpl());
  _chp.view = ''; _chp.adFR = 7; _chp.chFR = 0; _chp.adTH = 0; _chp.chTH = 0; _chp.off = Object.assign({}, _chp.off, { meal: 0 }); _chp.au = {}; _chp.aed = '';
  chpRender(); let X = chpCompute();
  const row = () => X.C.rows.find(r => r.id === 'meal'), u0 = chpAddUnit(X.pl, X.T, 'meal');
  const amt0 = row() ? row().amt : -1, cost0 = X.cost;
  const btn = document.querySelector('#view-charterprice [data-ae="meal"]'), txt0 = btn ? btn.parentElement.textContent : '';
  if (btn) btn.click();
  const inp = document.querySelector('#view-charterprice [data-au="meal"]'), has = !!inp;
  chpAddPrice('meal', '350'); X = chpCompute();
  const amt1 = row() ? row().amt : -1, cost1 = X.cost, txt1 = (document.querySelector('#view-charterprice [data-ae="meal"]') || { parentElement: { textContent: '' } }).parentElement.textContent;
  const pier0 = _chp.pier, pid0 = _chp.pid; chpPier(pier0 === 'tublamu' ? 'panwa' : 'tublamu'); const pierClr = !Object.keys(_chp.au).length;   /* เปลี่ยนท่า = ล้างราคาที่แก้เอง */
  chpPier(pier0); chpSet('pid', pid0); _chp.view = ''; _chp.adFR = 7; _chp.chFR = 0; _chp.adTH = 0; _chp.chTH = 0; _chp.off = Object.assign({}, _chp.off, { meal: 0 }); _chp.au = { meal: 350 }; chpRender();
  chpAddAuto('meal'); X = chpCompute();
  const amt2 = row() ? row().amt : -1, same = JSON.stringify(ctTpl()) === tpl0;
  const K = JSON.parse(keep); _chp.adFR = K.a; _chp.chFR = K.b; _chp.adTH = K.c; _chp.chTH = K.d; _chp.off = K.off; _chp.view = K.view; _chp.au = {}; _chp.aed = ''; chpRender();
  return { pierClr, base: u0 && u0.base, amt0, amt1, amt2, d: Math.round(cost1 - cost0), txt0, txt1, has, same };
});
if (ap.base > 0 && ap.amt0 === 7 * ap.base && ap.amt1 === 2450 && ap.amt2 === ap.amt0 && ap.d === 2450 - ap.amt0 && ap.has && ap.txt0.includes('7 คน × ' + ap.base) && ap.txt1.includes('7 คน × 350') && ap.same && ap.pierClr) ok('7b ของเสริมบอก 7 คน × ' + ap.base + ' · แก้เป็น 350 ต่อคน ต้นทุนเปลี่ยนตาม · กลับค่าตั้งต้นได้ · สูตรกลางไม่ถูกแก้');
else fail('7b ' + JSON.stringify(ap));
/* §chpDeal · Net Rate + Selling Price ปัดให้ลงตัว · พิมพ์ทับได้ · ใบสรุปเป็นรูป */
const dl = await page.evaluate(() => {
  const K = {}; ['adFR', 'chFR', 'adTH', 'chTH', 'view', 'net', 'sell', 'mk', 'rnd', 'aud', 'comm'].forEach(k => K[k] = _chp[k]);
  _chp.view = ''; _chp.adFR = 7; _chp.chFR = 0; _chp.adTH = 0; _chp.chTH = 0; _chp.comm = 0; _chp.net = ''; _chp.sell = ''; _chp.mk = ''; _chp.rnd = ''; _chp.aud = '';
  chpRender(); let X = chpCompute(), D = chpDeal(X);
  const up = (n, s) => Math.ceil(n / s - 1e-9) * s;
  const def = D.net === up(X.tgt.price, 100) && D.sell === up(D.net * 1.2, 100) && D.net % 100 === 0 && D.sell % 100 === 0;
  const box = !!document.querySelector('#chp-deal #chp-net') && !!document.querySelector('#chp-deal #chp-sell') && !!document.querySelector('#chp-copy-img') && !!document.querySelector('#chp-sp2');
  const lineAg = chpLineText(X);
  chpDealSet('rnd', 500); X = chpCompute(); D = chpDeal(X); const r500 = D.net === up(X.tgt.price, 500) && D.sell === up(D.net * 1.2, 500);
  chpDealSet('rnd', 100); chpDealSet('net', '40,000'); chpDealSet('mk', '25'); X = chpCompute(); D = chpDeal(X);
  const typed = D.net === 40000 && D.sell === 50000 && D.netMan && Math.abs(D.profit - (40000 * (1 - X.R) - X.cost)) < 0.01 && document.querySelector('#chp-net').value === '40,000';
  /* §chpDealGuard · Net ที่พิมพ์ทับต่ำกว่าขั้นต่ำ = เตือนทั้งมุมมองผู้จัดการและ Sales · บอกราคาอัตโนมัติ */
  chpDealSet('net', String(Math.floor(X.min.price / 100) * 100 - 100)); const g1 = !!document.querySelector('#chp-deal-warn') && !!document.querySelector('#chp-foot-warn') && !!document.querySelector('#chp-deal-drift');
  _chp.view = 'sales'; chpRender(); const g2 = !!document.querySelector('#chp-deal-warn') && !/ขาดทุน|กำไร/.test(document.querySelector('#chp-deal').textContent);
  _chp.view = ''; chpDealSet('net', '40,000'); const g3 = !document.querySelector('#chp-foot-warn') || chpDeal(chpCompute()).under;
  const guard = g1 && g2 && g3;
  chpDealSet('sell', '49999'); D = chpDeal(chpCompute()); const sellTyped = D.sell === 49999 && D.agent === 9999;
  chpDealSet('aud', 'cu'); X = chpCompute(); const lineCu = chpLineText(X);
  const cv = chpSheetCanvas(X), px = cv.getContext('2d').getImageData(70, 70, 1, 1).data;
  chpSheet(); const pop = !!document.querySelector('#chp-sheet img[src^="data:image/png"]'); chpSheetClose(); const closed = !document.getElementById('chp-sheet');
  chpDealSet('auto'); D = chpDeal(chpCompute()); const auto = !D.netMan && !D.sellMan;
  Object.keys(K).forEach(k => _chp[k] = K[k]); chpRender();
  return { guard, def, box, r500, typed, sellTyped, auto, pop, closed, lineAg, lineCu, cw: cv.width, ch: cv.height, navy: px[0] < 40 && px[2] > 60 && px[2] > px[0] + 40 };
});
if (dl.guard && dl.def && dl.box && dl.r500 && dl.typed && dl.sellTyped && dl.auto && /Net Rate: [\d,]+ บาท/.test(dl.lineAg) && /Selling Price แนะนำ: [\d,]+ บาท/.test(dl.lineAg)
  && /ราคาเหมาลำ: 49,999 บาท/.test(dl.lineCu) && !/Net Rate/.test(dl.lineCu) && dl.cw === 1080 && dl.ch > 700 && dl.navy && dl.pop && dl.closed)
  ok('7c Net Rate = ราคาแนะนำปัดขึ้นหลัก 100 · Selling = Net + 20% ปัดขึ้น · ปัดหลัก 500 ได้ · พิมพ์ทับได้ · ส่งให้ลูกค้าไม่มี Net Rate · ใบสรุปเป็นรูป ' + dl.cw + '×' + dl.ch);
else fail('7c ' + JSON.stringify(dl));
/* §chpEng2 · ลำที่มี 2 เครื่องต้องขึ้น 2 EN ทั้งป้ายเลือกเรือ สรุปทริป ข้อความ และใบสรุปรูป · ไม่ใช่ 3 EN */
const e2 = await page.evaluate(async () => {
  const W = ms => new Promise(r => setTimeout(r, ms));
  const pl = chpPlan(), b = chpBoats(pl)[0], was = b.engineCount, K = { boatId: _chp.boatId, bcls: _chp.bcls, pick: _chp.pick, own: _chp.own };
  b.engineCount = 2; chpSet('own', chpIsRent(b, pl) ? 'rent' : 'love'); await W(20);
  const c = chpClasses(pl, chpOwn(pl)).find(c => c.boats.some(z => z.id === b.id)); _chp.boatId = ''; _chp.bcls = c.key; _chp.pick = b.id; chpRender(); await W(40);
  const X = chpCompute();
  const out = { key: c && c.key, eng: c && c.eng, cls: X.cls && X.cls.eng, sum: (document.querySelector('.chp-sum') || document.body).textContent.includes('2 EN'), line: /2 เครื่องยนต์|2 engines/.test(chpLineText(X)), sheet: /^2 /.test(chpSheetData(X).eng), ctx: X.ctx.eng };
  b.engineCount = null; chpRender(); const c0 = chpClasses(pl, chpOwn(pl)).find(c => c.boats.some(z => z.id === b.id)); _chp.bcls = c0.key; chpRender(); await W(40);
  const X0 = chpCompute(); out.none = { eng: c0.eng, cls: X0.cls && X0.cls.key === c0.key, line: !/เครื่องยนต์|engines/.test(chpLineText(X0).split('\n').find(l => /^(เรือ|Boat):/.test(l)) || ''), sheet: chpSheetData(X0).eng === '', ctx: X0.ctx.eng };
  b.engineCount = was; Object.keys(K).forEach(k => _chp[k] = K[k]); chpRender();
  return out;
});
if (e2.eng === 2 && e2.cls === 2 && e2.sum && e2.line && e2.sheet && e2.ctx === '3EN' && e2.none.eng === 0 && e2.none.cls && e2.none.line && e2.none.sheet && e2.none.ctx === '3EN') ok('7d เรือ 2 เครื่องขึ้น 2 EN ทุกที่ · ลำที่ไม่ได้กรอกจำนวนเครื่องไม่พิมพ์จำนวนเครื่อง · ต้นทุนยังคิดแบบไม่ถึง 4 เครื่อง'); else fail('7d ' + JSON.stringify(e2));
const e1 = errors.filter(e => !/Failed to load resource/.test(e));
if (!e1.length) ok('8 ไม่มี error บนหน้า'); else fail('8 ' + e1.slice(0, 3).join(' | '));
await close();
console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed');
process.exit(bad ? 1 : 0);
