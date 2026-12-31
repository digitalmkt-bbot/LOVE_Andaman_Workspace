// §btBoatGo · Boats running card on By trip: shortcuts to Boat Operation (same day, same programme) and Boat Status
//   node test/ui/t_btboatgo.mjs   (SHOT=<dir> saves pictures · VIEW=compact|layer · W=<width>)
import { open, goView } from './_harness.mjs';
const { page, errors, close } = await open({ width: +(process.env.W || 1640), height: 940 });
page.setDefaultTimeout(5000);
let bad = 0;
const ok = (c, m, got) => { console.log((c ? '  ✓ ' : '  ✖ ') + m + (c ? '' : '  → ' + JSON.stringify(got))); if (!c) bad++; };
const P = await page.evaluate(() => {
  document.getElementById('la-login')?.remove(); window.laCanAct = () => true;
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(3);           // next month, so the month has to move too
  const date = bookingV2LocalYMD(d), sea = ROUTES.filter(r => !laIsLandRoute(r.id) && r.pier === 'tublamu').slice(0, 3);
  const boats = BOATS.filter(b => b.pier === 'tublamu' && !b.retired).slice(0, 3);
  TRIPS[date] = TRIPS[date] || {};
  sea.forEach((r, i) => { if (boats[i]) TRIPS[date][boats[i].id] = { route: r.id, status: 'trip' };
    SB_BOOKINGS.push({ id: 'BK-G' + i, schemaVer: 2, status: 'confirmed', leadPax: 'Sample ' + i, agentId: SB_AGENTS[0].id, voucherRef: 'V' + i, hotelName: 'Khao Lak', total: 0, history: [], ops: {}, adjustments: [], addOns: [], paymentState: 'none', bookingDate: date,
      trips: [{ routeId: r.id, date, zone: 'KL', bookingMode: 'seat', pax: { ad_fr: 12 + i }, seatSource: { locked: 0, general: 12 + i }, ops: { boatId: boats[i]?.id } }] }); });
  _bop2.pier = 'panwa';
  return { date, rid: sea[0].id };
});
const trip = async rid => { await goView(page, 'booking', 300); await page.evaluate(([d, r]) => { laOpenBooking({ tab: 'bytrip', date: d }); bookingV2Tab2SetRoute(r); }, [P.date, rid]); await page.waitForTimeout(700); };
const shot = n => process.env.SHOT ? page.screenshot({ path: process.env.SHOT + '/' + n + '.png' }) : null;
const st = () => page.evaluate(() => ({ v: document.querySelector('.nav-item.active')?.dataset.view, sel: _bop2.selDate, m: _bop2.anchor && bookingV2LocalYMD(_bop2.anchor), rid: _bop2.selRoute, pier: _bop2.pier, start: _bopD.start }));
const labels = () => page.evaluate(() => [...document.querySelectorAll('.bt-boat .bt-bgo')].map(b => b.textContent));

await trip(''); if (process.env.VIEW) { await page.click('#view-booking button[data-v="' + process.env.VIEW + '"]'); await page.waitForTimeout(500); }
await shot('1-all');
let L = await labels();
const h1 = await page.evaluate(() => document.querySelector('.bt-boat .bt-ct').getBoundingClientRect().height); ok(h1 < 40, 'no programme picked · header stays on one line', h1); ok(L.join() === 'Operation,Status', 'no programme picked · two shortcuts', L);
await trip(P.rid); await shot('2-one');
const wrap = await page.evaluate(() => { const r = document.querySelector('.bt-boat .bt-ct').getBoundingClientRect(); return r.height; });
L = await labels(); ok(L.length === 2 && wrap < 40, 'programme picked · two shortcuts on one line', [L, wrap]);
await page.click('.bt-boat .bt-bgo >> nth=0'); await page.waitForTimeout(700); await shot('3-operation');
let s = await st(); ok(s.v === 'operation' && s.sel === P.date && s.m === P.date.slice(0, 8) + '01' && s.rid === P.rid && s.pier === 'all', 'Operation · same day, month and programme, pier filter does not hide it', s);
await page.evaluate(() => { _bop2.dnd = true; _bopD.start = TODAY_STR; }); await trip(P.rid);
await page.click('.bt-boat .bt-bgo >> nth=0'); await page.waitForTimeout(500);
s = await st(); ok(s.start === P.date, 'drag board with nothing unsaved · opens at that day', s);
await page.evaluate(() => { _bopD.log.push({}); _bopD.start = TODAY_STR; }); await page.evaluate(d => btBoatGo('operation', d, ''), P.date);
s = await st(); ok(s.start !== P.date, 'drag board with unsaved moves · days stay', s);
await page.evaluate(() => { _bopD.log = []; _bop2.dnd = false; }); await trip(P.rid);
await page.click('.bt-boat .bt-bgo >> nth=1'); await page.waitForTimeout(500); await shot('4-status');
s = await st(); ok(s.v === 'fl-boatstatus', 'Status · Boat Status page', s);
await page.evaluate(() => { document.querySelector('.nav-item[data-view="fl-boatstatus"]').style.display = 'none'; }); await trip(P.rid);
L = await labels(); ok(L.join() === 'Operation', 'login without Boat Status · only Operation', L);
const pe = errors.filter(e => /pageerror/.test(e)); ok(!pe.length, 'no page errors', pe);
await close(); console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
