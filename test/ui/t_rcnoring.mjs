// §rcNoRing · หัวการ์ด Re-confirm (By agent) ส่งแล้วไม่มีกรอบ · ✓ และ "Sent" ยังอยู่
import { open, goView } from './_harness.mjs';
let bad = 0; const is = (n, v, x) => { console.log((v ? '  ✓ ' : '  ✗ ') + n + (v ? '' : ' ' + JSON.stringify(x))); if (!v) bad++; };
const { page, errors, close } = await open({ width: 1600, height: 700 });
await page.evaluate(() => {
  document.getElementById('la-login')?.remove();
  const D = '2027-01-01', R = ROUTES.find(r => r.pier === 'tublamu') || ROUTES[0];
  SB_AGENTS.push({ id: 'zz_gyg', code: 'GETYOURG', name: 'Get Your Guide', market: 'ota', payType: 'invoice', color: '#8dff92' });
  const mk = (id, ag, lead) => ({ id, schemaVer: 2, code: id, voucherRef: id, agentId: ag, status: 'confirmed', leadPax: lead, leadPhone: '+390000000000', hotelName: 'Sample Hotel', pickupArea: 'Patong', pickupZone: 'PK', bookingType: 'normal', dropoffSame: true, createdBy: 'RSVN',
    trips: [{ routeId: R.id, date: D, zone: 'PK', pax: { ad_fr: 2 }, pickupTime: '06:00-06:15' }], ops: { reconfirm: { sent: true, sentAt: '2026-12-31T04:56:00.000Z', sentBy: 'RSVN02' } } });
  SB_BOOKINGS.push(mk('T1', 'zz_gyg', 'Anna Sample'), mk('T2', 'zz_gyg', 'Paul Example'), mk('T3', 'a_b2c', 'Web Guest'));
  window.__D = D;
});
await goView(page, 'reconfirm', 500);
const heads = await page.evaluate(() => { _rcDate = window.__D; const o = {};
  for (const k of ['agent', 'trip']) { rcSetView(k); o[k] = document.querySelector('#reconfirm-host .rc-sub')?.innerText || ''; }
  rcSetView('agent');
  o.h = [...document.querySelectorAll('#reconfirm-host .rc-agc')].map(c => { const n = c.querySelector('.rc-dhn'); return { ag: c.dataset.ag, sh: getComputedStyle(n).boxShadow, tick: !!n.querySelector('svg'), st: c.querySelector('.rc-dha .st').innerText }; });
  return o; });
is('1 หัวการ์ดทุกเจ้าไม่มีกรอบ', heads.h.length === 2 && heads.h.every(h => h.sh === 'none'), heads.h);
is('2 ✓ และ Sent ยังอยู่', heads.h.every(h => h.tick && /Sent/.test(h.st) && /RSVN02/.test(h.st)), heads.h);
is('3 คำอธิบาย By agent ไม่พูดถึงกรอบ · By trip คงเดิม', !/unpaid/.test(heads.agent) && /✓/.test(heads.agent) && /unpaid/.test(heads.trip), heads);
if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
is('4 ไม่มี error', !errors.filter(e => e.startsWith('pageerror')).length, errors);
await close(); process.exit(bad ? 1 : 0);
