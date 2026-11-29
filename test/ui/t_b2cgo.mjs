// §b2cGo · B2C changes · "ไปที่ <วัน> →" ต้องพาไปเจอใบนั้นจริง (2026-11-29)
// owner: "ตรวจอันนี้ด้วย กดแล้วไม่เด้งไป" · ใบ LOV-… Airport (Phuket) ↔ Khao Lak เลื่อนวันมา 10 Jan · หน้าอยู่ 10 Jan (Booking ทางเรือ, กรองท่า Panwa)
// ไม่ต้องใช้ LAD · ยัดใบเองสองใบ (เส้นทางบก + เส้นทางเรือ) · ประวัติ b2c จำลองด้วยการต่อท้าย history
// กันสี่อย่าง
//   1 ใบเส้นทางบก กดจากหน้า Booking (ทางเรือ) + กรองท่าอยู่ → ไปหน้า Transfer / City Tour วันนั้น · แถวของใบอยู่กลางจอ + กระพริบ
//   2 ใบเส้นทางเรือ กดจากหน้า Transfer / City Tour → กลับหน้า Booking ทางเรือ วันนั้น · เจอแถว
//   3 ใบที่ไม่ได้โหลดเที่ยว (trips ว่าง) · ปุ่มยังใช้วันที่จากรายการ ไม่เงียบ (แถบปิด + ไปวันนั้น)
//   4 ไม่มี error
import { open, goView } from './_harness.mjs';
let bad = 0;
const ok = m => console.log('  ✓ ' + m), fail = m => { bad++; console.log('  ✗ ' + m); };

const { page, errors, close } = await open({ width: 1600, height: 900 });
page.on('dialog', d => d.accept());
await goView(page, 'booking', 900);

const P = await page.evaluate(() => {
  const ymd = n => { const d = new Date(); d.setDate(d.getDate() + n); return bookingV2LocalYMD(d); };
  const D = ymd(5), OLD = ymd(1);
  let land = ROUTES.find(r => laIsLandRoute(r.id));
  if (!land) { land = { id: 'zz_land', name: 'Airport (Phuket) ↔ Khao Lak (Phang Nga)', kind: 'land', pier: (typeof LAND_PIER !== 'undefined' ? LAND_PIER : 'land') }; ROUTES.push(land); }
  const sea = ROUTES.find(r => !laIsLandRoute(r.id) && r.pier === 'tublamu') || ROUTES.find(r => !laIsLandRoute(r.id));
  const ag = SB_AGENTS.find(a => a && a.id);
  const mk = (id, rid, lead) => ({ id, schemaVer: 2, voucherRef: id.toUpperCase(), agentId: ag.id, leadPax: lead, leadNationality: 'TH', status: 'confirmed', bookingDate: OLD, total: 2400, priceBreakdown: { total: 2400 }, ops: {},
    trips: [{ routeId: rid, date: D, zone: 'PK', bookingMode: 'seat', pax: { ad_fr: 4, chd_fr: 0, inf_fr: 0, foc: 0, ad: 4 }, pickupTime: '07:30', seatSource: { locked: 0, general: 4 }, ops: {} }],
    passengers: [{ name: lead, nationality: 'TH' }], addOns: [], adjustments: [],
    history: [{ at: new Date(Date.now() - 600000).toISOString(), kind: 'b2c', text: 'Date: ' + OLD + ' → ' + D, tag: 'B2C', by: 'B2C sync' }] });
  SB_BOOKINGS.push(mk('b2c_zzland', land.id, 'Zz Land Lead'), mk('b2c_zzsea', sea.id, 'Zz Sea Lead'));
  bookingV2PersistBookings();
  return { D, land: land.id, sea: sea.id, landIsLand: laIsLandRoute(land.id) };
});
if (!P.landIsLand) fail('prep · no land route');

async function clickGo(id){
  await page.evaluate(() => bookingV2B2COpen());
  await page.waitForTimeout(250);
  const n = await page.evaluate(id => {
    const b = [...document.querySelectorAll('#b2cchg-drw .b2ci')].find(x => x.querySelector('button.ok') && x.querySelector('button.ok').getAttribute('onclick').includes(id));
    if (!b) return 0; b.querySelector('.b2ci-a button').click(); return 1;
  }, id);
  await page.waitForTimeout(1800);
  return n;
}
const where = id => page.evaluate(id => {
  const tr = document.querySelector('tr.t2-row[data-al="' + id + '"]') || document.querySelector('tr.t2-row[data-al^="' + id + '#"]');
  const r = tr && tr.getBoundingClientRect();
  return { drawer: !!document.getElementById('b2cchg-drw'), city: _bkV2CityTourOnly, date: _bkV2.filterDate, tab: _bkV2.tab, row: !!tr,
    inView: !!r && r.top >= 0 && r.bottom <= innerHeight, active: (document.querySelector('.nav-item.active') || {}).dataset || {} };
}, id);

/* 1 · from the marine page with the pier filter on, a land booking */
await page.evaluate(() => { _bkV2.tab = 'bytrip'; _bkV2T2Pier = 'panwa'; bookingV2Render(); });
await page.waitForTimeout(500);
if (!(await clickGo('b2c_zzland'))) fail('1 no drawer card for the land booking');
let W = await where('b2c_zzland');
if (!W.drawer && W.city === true && W.date === P.D && W.tab === 'bytrip' && W.row && W.inView && W.active.citytour === '1') ok('1 land booking · Transfer / City Tour page, its day, row on screen');
else fail('1 ' + JSON.stringify(W));

/* 2 · from the land page, a marine booking */
if (!(await clickGo('b2c_zzsea'))) fail('2 no drawer card for the sea booking');
W = await where('b2c_zzsea');
if (!W.drawer && W.city === false && W.date === P.D && W.row && W.inView && W.active.citytour !== '1') ok('2 sea booking · marine Booking page, its day, row on screen');
else fail('2 ' + JSON.stringify(W));

/* 3 · trips not loaded: the list's date is used */
const R3 = await page.evaluate(D => {
  const bk = SB_BOOKINGS.find(b => b.id === 'b2c_zzsea'); const keep = bk.trips; bk.trips = [];
  _bkV2.filterDate = '2030-01-01'; bookingV2B2COpen(); bookingV2B2CGo('b2c_zzsea', D);
  const r = { drawer: !!document.getElementById('b2cchg-drw'), date: _bkV2.filterDate };
  bk.trips = keep; return r;
}, P.D);
if (!R3.drawer && R3.date === P.D) ok('3 no trips loaded · still goes to the listed day'); else fail('3 ' + JSON.stringify(R3));

await page.waitForTimeout(400);
const E = errors.filter(e => !/favicon|Failed to load resource/.test(e));
if (!E.length) ok('4 no error'); else fail('4 ' + E.join(' | '));
await close();
console.log(bad ? `\n${bad} failed` : '\nall passed');
process.exit(bad ? 1 : 0);
