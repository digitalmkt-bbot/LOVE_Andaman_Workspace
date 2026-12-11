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
  _chp.touched = false; _chp.boatId = ''; _chp.date = ''; chpSeed(true);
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
  // 5 · rented boat + over capacity
  chpSet('boatId', boat.id); X = chpCompute();
  out.rent = { row: X.C.rows.some(r => r.id === 'rent'), dep: X.C.rows.some(r => r.id === 'dep'), cap: X.cap, boatCap: +boat.cap };
  chpSet('boatId', own.id); X = chpCompute(); out.ownRent = X.C.rows.some(r => r.id === 'rent');
  chpSet('adFR', +own.cap + 5); await W(30);
  out.over = /เกินความจุเรือ/.test(document.getElementById('chp-host').innerText);
  chpSet('adFR', 10);
  // 5b · §chpBoatPick · Love / rented tabs, grouped by type
  chpSet('boatId', ''); chpSet('own', 'love'); await W(30);
  const optsOf = () => [...document.querySelectorAll('#chp-boat optgroup')].map(g => ({ l: g.label, ids: [...g.querySelectorAll('option')].map(o => o.value).filter(Boolean), subs: [...g.querySelectorAll('option[disabled]')].map(o => o.textContent.trim()), rows: [...g.querySelectorAll('option')].map(o => o.disabled ? 'H' + (/4 EN/.test(o.textContent) ? 4 : 3) : (+getBoat(o.value).engineCount >= 4 ? 4 : 3)) }));
  const love = optsOf();
  chpSet('own', 'rent'); await W(30);
  const rentG = optsOf();
  out.pick = { subs: love.flatMap(g => g.subs), order: love.every(g => { let cur = 0; return g.rows.every(r => typeof r === 'string' ? ((cur = +r.slice(1)), true) : r === cur); }),
    love: love.map(g => g.l), loveHasRent: love.some(g => g.ids.includes(boat.id)), rentIds: rentG.flatMap(g => g.ids), rentBoat: boat.id,
    tabs: document.querySelectorAll('#chp-host .chp-own button').length, on: (document.querySelector('#chp-host .chp-own button.on') || {}).innerText };
  chpSet('boatId', boat.id); chpSet('own', 'love'); out.pick.cleared = _chp.boatId === '';
  // 5c · §chpBoatAt · boats at the programme's pier on the travel date, placed boats marked
  chpSet('pid', p1.id); chpSet('boatId', ''); chpSet('allPier', false); await W(30);
  const day = _chp.date, usable = BOATS.filter(b => b && b.id && b.active !== false && !b.retired && +b.cap > 0);
  const want = usable.filter(b => getBoatCurrentPier(b, day) === rt.pier).map(b => b.id).sort();
  const listed = () => { const ids = []; ['love', 'rent'].forEach(o => { chpSet('own', o); document.querySelectorAll('#chp-boat option').forEach(x => { if (x.value) ids.push(x.value); }); }); return ids.sort(); };
  const got = listed();
  const hasBtn = !!document.getElementById('chp-allpier');
  chpSet('allPier', true); const gotAll = listed(); chpSet('allPier', false);
  const wantAll = usable.filter(b => getBoatCurrentPier(b, day) !== 'shop').map(b => b.id).sort();
  const pb = getBoat(want[0]); const keepT = (TRIPS[day] || {})[pb.id];
  (TRIPS[day] = TRIPS[day] || {})[pb.id] = { route: rt.id, type: 'normal', booked: 0 };
  chpSet('own', chpIsRent(pb, p1) ? 'rent' : 'love'); await W(30);
  const optTxt = [...document.querySelectorAll('#chp-boat option')].filter(x => x.value === pb.id)[0].textContent;
  chpSet('boatId', pb.id); await W(30);
  const warned = /ถูกวางทริปไว้แล้ว/.test(document.getElementById('chp-host').innerText);
  if (keepT) TRIPS[day][pb.id] = keepT; else delete TRIPS[day][pb.id];
  chpSet('boatId', '');
  out.at = { pier: rt.pier, want: want.length, same: JSON.stringify(got) === JSON.stringify(want), all: JSON.stringify(gotAll) === JSON.stringify(wantAll), more: wantAll.length - want.length, hasBtn, optTxt, warned, note: (document.querySelector('#chp-host .chp-at') || {}).innerText };
  // 5d · §chpProgPick · programmes grouped by pier, programme colour on each row
  chpMenu(true); await W(30);
  const hex = c => { const m = String(c).match(/\d+/g); return m ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : ''; };
  const it = document.querySelector('#chp-pkm .chp-pki[data-id="' + p1.id + '"]');
  out.prog = { heads: [...document.querySelectorAll('#chp-pkm .chp-pkh b')].map(x => x.textContent), items: document.querySelectorAll('#chp-pkm .chp-pki').length,
    dot: it ? hex(getComputedStyle(it.querySelector('.dot')).backgroundColor) : '', col: String(rt.color).toLowerCase(), pierName: ctPierName(rt.pier),
    btnDot: hex(getComputedStyle(document.querySelector('#chp-pid .dot')).backgroundColor) };
  document.querySelector('#chp-pkm .chp-pki[data-id="' + p0.id + '"]').click(); await W(30);
  out.prog.picked = _chp.pid === p0.id && !document.getElementById('chp-pkm') && document.getElementById('chp-pid').getAttribute('data-id') === p0.id;
  // 6 · views
  chpSet('view', ''); await W(30);
  const txtFull = document.getElementById('chp-host').innerText;
  chpSet('view', 'sales'); await W(30);
  const txtSales = document.getElementById('chp-host').innerText;
  out.views = { fullCost: /ต้นทุนแยกก้อน/.test(txtFull) && /ราคาคุ้มทุน/.test(txtFull), salesCost: /ต้นทุนแยกก้อน|ราคาคุ้มทุน|ต้นทุนรวม/.test(txtSales), salesPrice: /ราคาแนะนำ/.test(txtSales) && /ราคาขั้นต่ำ/.test(txtSales) };
  chpSet('view', '');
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
if (R.rent.row && !R.rent.dep && R.rent.cap === R.rent.boatCap && !R.ownRent && R.over) ok('5 เรือเช่ามีบรรทัดค่าเช่าแทนค่าเสื่อม · เรือบริษัทไม่มี · คนเกินความจุขึ้นเตือน');
else fail('5 ' + JSON.stringify({ rent: R.rent, own: R.ownRent, over: R.over }));
const pk = R.pick;
if (pk.tabs === 2 && /เช่า/.test(pk.on) && !pk.loveHasRent && pk.rentIds.length === 1 && pk.rentIds[0] === pk.rentBoat && pk.love.length >= 1 && pk.love.every(l => /^(Catamaran|Speedboat|ประเภทอื่น) · \d+ ลำ$/.test(l)) && pk.subs.length >= 2 && pk.subs.every(t => /^[34] EN · \d+ ลำ$/.test(t)) && pk.order && pk.cleared) ok('5b เลือก เรือ Love / เรือเช่า ก่อน · รายการแยกชั้น ' + pk.love.join(' | ') + ' → ' + pk.subs.join(', '));
else fail('5b ' + JSON.stringify(pk));
const at = R.at;
if (at.want >= 1 && at.same && at.all && (at.more > 0) === at.hasBtn && /วางแล้ว/.test(at.optTxt) && at.warned && /เฉพาะเรือที่อยู่ท่า/.test(at.note)) ok('5c เรือในรายการ = ลำที่อยู่ท่า ' + at.pier + ' ในวันเดินทาง (' + at.want + ' ลำ, ทุกท่า +' + at.more + ') · ลำที่วางทริปแล้วมีป้ายและคำเตือน');
else fail('5c ' + JSON.stringify(at));
const pg = R.prog;
if (pg.heads.length === 2 && pg.heads[0] === pg.pierName && pg.items === 2 && pg.dot === pg.col && pg.btnDot === pg.col && pg.picked) ok('5d โปรแกรมแยกตามท่า (' + pg.heads.join(' | ') + ') · จุดสีตรงกับสีโปรแกรม ' + pg.col + ' · กดเลือกแล้วเปลี่ยนแผน');
else fail('5d ' + JSON.stringify(pg));
if (R.views.fullCost && !R.views.salesCost && R.views.salesPrice) ok('6 มุมมอง Sales ไม่มีต้นทุนแยกก้อน / ราคาคุ้มทุน · ยังมีราคาขั้นต่ำและราคาแนะนำ');
else fail('6 ' + JSON.stringify(R.views));
if (R.untouched && /ราคาเหมาลำ: [\d,]+ บาท/.test(R.line)) ok('7 แผนต้นทุนที่บันทึกไว้ไม่ถูกแก้ · ข้อความสำหรับ LINE มีราคา');
else fail('7 ' + JSON.stringify({ untouched: R.untouched, line: R.line }));
const e1 = errors.filter(e => !/Failed to load resource/.test(e));
if (!e1.length) ok('8 ไม่มี error บนหน้า'); else fail('8 ' + e1.slice(0, 3).join(' | '));
await close();
console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed');
process.exit(bad ? 1 : 0);
