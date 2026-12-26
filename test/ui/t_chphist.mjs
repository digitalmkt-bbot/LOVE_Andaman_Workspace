// §chpHist · ประวัติการคิดราคาของหน้า Charter Price · js/17b-charter-history.js
//
// ไม่มี backend ในเทส · chpHOn / chpHCall ถูกแทนด้วยตัวเก็บในหน้า (รูปร่างเดียวกับ /v1/charter-quotes)
// CHQ_API=<url> + CHQ_TOKEN / CHQ_TOKEN2 = ยิง operation-backend จริงแทน
//   1 คัดลอก LINE = เก็บให้เอง · กดซ้ำค่าเดิมไม่เก็บซ้ำ · บันทึกพร้อมชื่อลูกค้า = ใส่ชื่อให้แถวเดิม
//   2 เปิดดูได้ · ตัวเลขเป็นของตอนนั้น แม้ต้นทุนเปลี่ยนไปแล้ว
//   3 เปิดกลับมาคิดต่อ · ค่าที่กรอกกลับมาครบ · แถบเทียบราคาตอนนั้นกับวันนี้
//   4 โปรแกรมที่ถูกลบจากแผนต้นทุน = ดูได้ แต่เปิดคิดต่อไม่ได้
//   5 มุมมอง Sales ไม่มีต้นทุนในประวัติ · ชื่อลูกค้าที่มี HTML ไม่ถูกตีความ
//   6 ค้นหา / ของฉัน / ดูเก่ากว่านี้ / ลบ · เก็บไม่สำเร็จแล้วกดใหม่ต้องเก็บได้
import { open } from './_harness.mjs';

let bad = 0;
const t = (ok, m, x) => { if (ok) console.log('  ✓ ' + m); else { bad++; console.log('  ✗ ' + m + ' ' + JSON.stringify(x)); } };
const { page, errors, close } = await open({ blob: process.env.LAD, width: +(process.env.W || 1600), height: +(process.env.H || 1000) });
const API = process.env.CHQ_API || '';
await page.exposeFunction('nodeCall', async (m, p, b, who) => {
  const r = await fetch(API + p, { method: m, headers: { authorization: 'Bearer ' + (who ? process.env.CHQ_TOKEN2 : process.env.CHQ_TOKEN), ...(b ? { 'content-type': 'application/json' } : {}) }, body: b ? JSON.stringify(b) : undefined });
  const x = await r.text(); return { ok: r.ok, status: r.status, j: x ? JSON.parse(x) : null };
});
const R = await page.evaluate(async (api) => {
  const W = ms => new Promise(z => setTimeout(z, ms)), $ = s => document.querySelector(s), out = {};
  const lg = document.getElementById('la-login'); if (lg) lg.remove();
  const rt = ROUTES.filter(r => r.pier && r.color)[0];
  const p0 = ctBlankPlan('Hist A'), p1 = ctBlankPlan('Hist B'); [p0, p1].forEach(p => { p.famId = rt.id; p.pax = 20; p.cap = 38; p.fuel = 40; }); ctPlansSave([p0, p1]);
  // the stand-in server
  const db = []; let n = 0; window.__calls = []; window.__fail = false;
  window.chpHOn = () => true;
  window.chpHCall = async (m, p, b) => {
    __calls.push(m); if (window.__fail) throw new Error('offline'); await W(5);
    if (api) { const r = await nodeCall(m, p, b, window.__who || 0); if (!r.ok) throw new Error(r.status + ' ' + JSON.stringify(r.j)); return r.j; }
    const u = new URL(p, 'http://x'), id = decodeURIComponent(u.pathname.split('/')[3] || '');
    if (m === 'POST') { const r = { ...JSON.parse(JSON.stringify(b)), id: 'cq_' + (++n), made_at: new Date(Date.now() + n).toISOString(), made_by: 'me', can_change: true }; db.unshift(r); return r; }
    if (m === 'PATCH') { const r = db.find(x => x.id === id); r.customer = b.customer; return r; }
    if (m === 'DELETE') { db.splice(db.findIndex(x => x.id === id), 1); return null; }
    let L = db.slice(); const q = u.searchParams.get('q'), bf = u.searchParams.get('before');
    if (q) L = L.filter(r => (r.programme + ' ' + (r.customer || '')).toLowerCase().includes(q.toLowerCase()));
    if (bf) L = L.slice(L.findIndex(x => x.id === bf) + 1);
    return { quotes: L.slice(0, 30), more: L.length > 30 };
  };
  const posts = () => __calls.filter(x => x === 'POST').length;
  const openList = async () => { $('#chph-btn').click(); await W(150); };
  nav($('.nav-item[data-view="charterprice"]')); await W(300);
  const btn0 = $('#chph-btn') ? getComputedStyle($('#chph-btn')).borderTopLeftRadius : 'none';   /* §chpHBtnCss · ปุ่มประวัติมีหน้าตาตั้งแต่ยังไม่เคยเปิดลิ้นชัก */
  chpSet('pid', p1.id); chpSet('adFR', 12); chpSet('chTH', 2); chpSet('comm', 10); chpSet('target', 35); chpSet('vz', 'KL'); chpSet('vn', 3); chpSet('offer', 50000);
  const pk = chpCompute().cls.boats[0]; chpSet('pick', pk.id);
  const add = chpAddons(chpCompute().pl, chpCompute().T, {}).filter(a => a.id !== 'van')[0]; chpAddon(add.id, !add.on);
  const inp0 = JSON.stringify(chpHInputs(chpCompute())), price0 = chpCompute().tgt.price, cost0 = chpCompute().cost;
  // 1
  chpCopy(); await W(120); chpCopy(); await W(120); out.once = posts();
  $('#chph-save').click(); await W(30); $('#chph-name').value = '<img src=x onerror=window.__x=1> Ann'; $('#chph-name').form.requestSubmit(); await W(250);
  out.afterSave = { posts: posts(), closed: !$('#chph-name') };
  await openList(); out.list1 = { n: document.querySelectorAll('.chph-it').length, txt: $('#chph-list').innerText };
  // 2 · dearer costs today
  const P = ctPlans(); P.forEach(p => { p.fuel = 80; }); ctPlansSave(P);
  $('.chph-it').click(); await W(30); out.detail = { txt: $('.chph-dr').innerText, x: window.__x, img: !!$('.chph-dr img') };
  // 3
  chpReset(); out.cleared = chpCompute().px.n;
  $('#chph-use').click(); await W(60);
  const X = chpCompute(); out.back = { same: JSON.stringify(chpHInputs(X)) === inp0, a: JSON.stringify(chpHInputs(X)), b: inp0, price0, now: X.tgt.price, bar: ($('#chph-from') || {}).innerText, shut: !$('.chph-dr') };
  chpSet('adFR', 13); await W(30); out.edited = $('#chph-from').innerText;
  chpReset(); out.barGone = !$('#chph-from');
  // 5
  chpSet('view', 'sales'); await openList(); $('.chph-it').click(); await W(30); out.sales = $('.chph-dr').innerText; chpHClose(); chpSet('view', '');
  out.want = { price: chpN(price0), cost: chpN(cost0) };
  // 4
  ctPlansSave(ctPlans().filter(p => p.id !== p1.id)); await openList(); $('.chph-it').click(); await W(30);
  out.gone = { dis: $('#chph-use').disabled, txt: $('.chph-ft').innerText }; chpHUse(_chpH.sel); out.gone.still = !!$('.chph-dr'); chpHClose();
  // 6
  window.__fail = true; chpSet('adFR', 5); chpCopy(); await W(60); window.__fail = false; const before = posts(); chpCopy(); await W(120); out.retry = posts() - before;
  for (let i = 1; i <= 31; i++) { chpSet('adFR', i + 20); await chpHKeep('save', 'Bulk ' + i); }
  await openList(); const a = document.querySelectorAll('.chph-it').length; $('.chph-more').click(); await W(200); out.pages = [a, document.querySelectorAll('.chph-it').length, new Set([...document.querySelectorAll('.chph-it')].map(e => e.dataset.id)).size];
  $('#chph-q').focus(); $('#chph-q').value = 'bulk 31'; $('#chph-q').dispatchEvent(new Event('input')); await W(600); out.search = { n: document.querySelectorAll('.chph-it').length, focus: document.activeElement.id };
  $('.chph-it').click(); await W(30); $('.chph-lnk.r').click(); await W(20); const asked = !!$('.chph-del'); $('.chph-del .r').click(); await W(200); out.del = { asked, left: document.querySelectorAll('.chph-it').length };
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); out.esc = !$('.chph-dr');
  out.btn0 = btn0;
  return out;
}, API);
t(parseFloat(R.btn0) > 100, '0 ปุ่มประวัติมีหน้าตาตั้งแต่เปิดหน้า ก่อนเปิดลิ้นชัก', R.btn0);
t(R.once === 1 && R.afterSave.posts === 1 && R.afterSave.closed && R.list1.txt.includes('Ann'), '1 คัดลอก = เก็บ 1 แถว · กดซ้ำและใส่ชื่อทีหลังไม่เพิ่มแถว', [R.once, R.afterSave, R.list1]);
t(R.detail.txt.includes(R.want.price) && R.detail.txt.includes(R.want.cost) && !R.detail.x && !R.detail.img, '2 เปิดดูเป็นตัวเลขของตอนนั้น (ราคา ' + R.want.price + ' ต้นทุน ' + R.want.cost + ') · ชื่อลูกค้าไม่ถูกตีความเป็น HTML', [R.want, R.detail]);
t(R.cleared === 0 && R.back.same && R.back.shut && R.back.now > R.back.price0 && /คิดด้วยต้นทุนวันนี้.*\+/.test(R.back.bar.replace(/\n/g, ' ')) && /แก้ค่าแล้ว/.test(R.edited) && R.barGone, '3 เปิดกลับมาคิดต่อ ค่ากลับมาครบ · แถบเทียบราคา ' + R.back.price0 + ' → ' + R.back.now, [R.back, R.edited, R.barGone]);
t(R.gone.dis && R.gone.still && /แผนต้นทุน/.test(R.gone.txt), '4 โปรแกรมที่ไม่อยู่แล้ว ดูได้อย่างเดียว', R.gone);
t(!/ต้นทุน/.test(R.sales) && !R.sales.includes(R.want.cost) && R.sales.includes(R.want.price), '5 มุมมอง Sales ไม่เห็นต้นทุนในประวัติ', R.sales);
t(R.retry === 1 && (API || R.pages.join() === '30,33,33') && R.pages[1] === R.pages[2] && R.search.n === 1 && R.search.focus === 'chph-q' && R.del.asked && R.del.left === 0 && R.esc, '6 เก็บไม่สำเร็จกดใหม่ได้ · ดูเก่ากว่านี้ · ค้นหา · ลบ · Esc', [R.retry, R.pages, R.search, R.del, R.esc]);
const own = errors.filter(e => /chp|17b?-charter|TypeError|ReferenceError/i.test(e)); t(!own.length, '7 ไม่มี error บนหน้า', own);
await close(); process.exit(bad ? 1 : 0);
