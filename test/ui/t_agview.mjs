// §agView · สิทธิ์ "เห็นชื่อ Agent ของเซลล์ท่านอื่น" (act-agview) · 2026-11-30
// owner: "หน้านี้ ที่ก่อนหน้านั้นที่เราทำ ที่เซลล์จะไม่เห็นชื่อ Agent ของคนอื่น · เราเพิ่มให้ทุกคนเห็นของคนอื่นด้วยได้ไหม แต่ทำเป็นแบบสิทธิ์เอาดีกว่านะ"
// กัน 4 อย่าง
//   1 จอคอม · เซลล์ไม่มีสิทธิ์ = ของเซลล์อื่นเป็น "Agent อื่น" (เหมือนเดิม)
//   2 จอคอม · เซลล์มีสิทธิ์ = ชื่อ Agent จริงทุกแถว · แถวของคนอื่นยังซีด (t2-othsales)
//   3 มือถือ · มีสิทธิ์ = ป้ายชื่อจริง · การ์ด Agents มีชื่อจริง ไม่มีแถว "Agent อื่น" · ของฉันขึ้นก่อน
//   4 ตัวเลือกสิทธิ์อยู่ในรายการ LA_ACTS (หน้า Users ติ๊กได้)
import { open, goView } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };

async function setup(width, perm, drop){
  const s = await open({ width, height: width > 800 ? 1000 : 844 });
  s.page.on('dialog', d => d.accept());
  await s.page.evaluate(({ perm, mob, drop }) => {
    const pad = n => String(n).padStart(2, '0'), d = new Date(), day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const ags = SB_AGENTS.filter(a => a && a.id).slice(0, 6);
    ags.forEach((a, i) => { a.sales = (i % 2 === 0) ? 's_me' : 's_other'; });
    const rts = (ROUTES || []).filter(r => r && r.id).slice(0, 3);
    for(let i = 0; i < 12; i++){
      const a = ags[i % ags.length], r = rts[i % rts.length], ad = 1 + (i * 7) % 4;
      SB_BOOKINGS.push({ id: 'ZZA' + i, schemaVer: 2, voucherRef: 'ZZV' + (100 + i), agentId: a.id, leadPax: 'Zz Lead ' + i, hotelName: 'Zz Hotel ' + i,
        status: 'confirmed', bookingDate: day, total: 2400, priceBreakdown: { total: 2400 }, ops: {},
        trips: [{ routeId: r.id, date: day, zone: 'PK', bookingMode: 'seat', pax: { ad_fr: ad, chd_fr: 0, inf_fr: 0, foc: 0, ad: ad }, pickupTime: '07:30', seatSource: { locked: 0, general: ad }, ops: {} }],
        passengers: [{ name: 'Zz Lead ' + i }], addOns: [], adjustments: [], history: [] });
    }
    if(mob) window.__bkMroForce = true;
    window.LA_ME = Object.assign({}, window.LA_ME || {}, { salesId: 's_me', role: 'staff', actions: perm ? ['act-agview'] : [] });
    const o = window.laCanEditArea; window.laCanEditArea = a => a === 'operations' ? false : (o ? o(a) : true);
    window.__zzMine = ags.filter(a => a.sales === 's_me').map(a => a.name);
    window.__zzOther = ags.filter(a => a.sales === 's_other').map(a => a.name);
    window.__zzDay = day;
    if(drop){   // §agNames · the server gives a sales login only its own agents; other names come from LA_AGENT_NAMES
      window.LA_AGENT_NAMES = {};
      ags.filter(a => a.sales === 's_other').forEach(a => { window.LA_AGENT_NAMES[a.id] = { name: a.name, color: '#123456' }; });
      const keep = SB_AGENTS.filter(a => a.sales !== 's_other'); SB_AGENTS.length = 0; keep.forEach(a => SB_AGENTS.push(a));
    }
  }, { perm, mob: width < 800, drop });
  await goView(s.page, 'booking', 800);
  await s.page.evaluate(() => { _bkV2.tab = 'bytrip'; _bkV2.filterDate = window.__zzDay; _bkV2.filterRoute = null; bookingV2Render(); });
  await s.page.waitForTimeout(1500);
  return s;
}
const readPc = page => page.evaluate(() => {
  const V = document.getElementById('view-booking');
  const rows = [...V.querySelectorAll('.t2-wrap tr.t2-row')].filter(tr => /ZZV/.test(tr.textContent));
  return { rows: rows.map(tr => ({ oth: tr.classList.contains('t2-othsales'), ag: (tr.querySelector('td.t2-ag') || {}).textContent.trim(), masked: !!tr.querySelector('.t2-agother') })),
    mine: window.__zzMine, other: window.__zzOther };
});

// 1
let s = await setup(1990, false), a = await readPc(s.page);
let oth = a.rows.filter(r => r.oth);
if (oth.length === 6 && oth.every(r => r.masked && !a.other.some(n => r.ag.includes(n)))) ok('1 ไม่มีสิทธิ์ · 6 แถวของเซลล์อื่นเป็น "Agent อื่น"');
else fail('1 ' + JSON.stringify(a.rows));
if (s.errors.length) fail('1 errors ' + s.errors.join(' | '));
await s.close();
// 2
s = await setup(1990, true); a = await readPc(s.page);
oth = a.rows.filter(r => r.oth);
if (a.rows.length === 12 && oth.length === 6 && !a.rows.some(r => r.masked) && oth.every(r => a.other.some(n => r.ag.includes(n)))) ok('2 มีสิทธิ์ · ชื่อจริงครบ 12 แถว · ของคนอื่นยังซีด 6 แถว');
else fail('2 ' + JSON.stringify(a.rows));
if (s.errors.length) fail('2 errors ' + s.errors.join(' | '));
const acts = await s.page.evaluate(() => fetch('js/01-auth-sync.js?x=' + Date.now()).then(r => r.text()).then(t => (t.match(/\{v:'act-agview'/g) || []).length));
if (acts === 1) ok('4 act-agview อยู่ใน LA_ACTS'); else fail('4 LA_ACTS');
await s.close();
// 3
s = await setup(390, true);
const m = await s.page.evaluate(() => {
  const L = document.querySelector('.bk-mro-l');
  return { cards: L ? [...L.querySelectorAll('.bk-mro-c')].map(c => ({ ag: (c.querySelector('.ag') || {}).textContent || '', ms: c.classList.contains('ms') })) : [],
    agNames: [...document.querySelectorAll('.bk-mro-ag .bk-mro-pr .nm')].map(x => x.textContent), other: window.__zzOther, mine: window.__zzMine };
});
const mo = m.cards.filter(c => c.ms);
if (m.cards.length === 12 && mo.length === 6 && mo.every(c => !/Agent อื่น/.test(c.ag) && m.other.some(n => c.ag.includes(n)))
    && !m.agNames.some(n => /Agent อื่น/.test(n)) && m.mine.some(n => (m.agNames[0] || '').includes(n))) ok('3 มือถือ · ป้ายชื่อจริง · การ์ด Agents ไม่มี "Agent อื่น" · ของฉันขึ้นก่อน');
else fail('3 ' + JSON.stringify(m));
if (s.errors.length) fail('3 errors ' + s.errors.join(' | '));
await s.close();
// 5 §agNames · other sales' agents missing from SB_AGENTS (server scope) still show by name from LA_AGENT_NAMES
s = await setup(1990, true, true); a = await readPc(s.page);
oth = a.rows.filter(r => r.oth);
if (oth.length === 6 && oth.every(r => !r.masked && a.other.some(n => r.ag.includes(n)))) ok('5 ไม่มีใน SB_AGENTS · ชื่อมาจาก LA_AGENT_NAMES ครบ 6 แถว');
else fail('5 ' + JSON.stringify(a.rows));
await s.close();
s = await setup(390, true, true);
const m5 = await s.page.evaluate(() => [...document.querySelectorAll('.bk-mro-l .bk-mro-c.ms .ag')].map(x => x.textContent));
const oth5 = await s.page.evaluate(() => window.__zzOther);
if (m5.length === 6 && m5.every(t => oth5.some(n => t.includes(n)))) ok('5b มือถือ · ชื่อจาก LA_AGENT_NAMES'); else fail('5b ' + JSON.stringify(m5));
await s.close();
// 6 §bkMroAgFold · owner 2026-12-04 "ควรขึ้นมาเฉพาะของตัวเอง ส่วนของคนอื่นก็เป็น Agent + ให้ user กดดูเอา"
s = await setup(390, true);
const f0 = await s.page.evaluate(() => { const C = document.querySelector('.bk-mro-ag'), D = C && C.querySelector('details.bk-mro-agx');
  return { top: C ? [...C.querySelectorAll(':scope > .bk-mro-pr .nm')].map(x => x.textContent) : [], d: !!D, open: !!(D && D.open), sum: D ? D.querySelector('summary').textContent : '',
    inside: D ? [...D.querySelectorAll('.bk-mro-pr .nm')].map(x => x.textContent) : [], mine: window.__zzMine, other: window.__zzOther,
    shot: document.querySelector('.bk-mro-ag').getBoundingClientRect().height }; });
await s.page.evaluate(() => document.querySelector('.bk-mro-agx summary').click());   // login modal sits on top in the harness await s.page.waitForTimeout(200);
const id1 = await s.page.evaluate(() => document.querySelector('.bk-mro-agx .bk-mro-pr').getAttribute('data-ag'));
await s.page.evaluate(() => document.querySelector('.bk-mro-agx .bk-mro-pr').click()); await s.page.waitForTimeout(800);
const f1 = await s.page.evaluate(id => { const D = document.querySelector('details.bk-mro-agx'); return { open: !!(D && D.open), on: !!document.querySelector('.bk-mro-agx .bk-mro-pr.on[data-ag="' + id + '"]') }; }, id1);
if (f0.d && !f0.open && f0.top.length === 3 && f0.top.every(t => f0.mine.some(n => t.includes(n))) && /\+3/.test(f0.sum)
    && f0.inside.length === 3 && f0.inside.every(t => f0.other.some(n => t.includes(n))) && f1.open && f1.on)
  ok('6 มือถือ · การ์ด Agents โชว์ของฉัน 3 · Agent อื่น +3 พับไว้ · กางแล้วเลือกได้ และยังกางอยู่หลังวาดใหม่');
else fail('6 ' + JSON.stringify({ f0, f1 }));
if (s.errors.length) fail('6 errors ' + s.errors.join(' | '));
await s.close();
console.log(bad ? `\n  ${bad} FAILED` : '\n  all passed'); process.exit(bad ? 1 : 0);
