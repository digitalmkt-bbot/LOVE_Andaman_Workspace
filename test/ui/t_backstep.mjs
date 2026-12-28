// t_backstep · §backStep · one press of the browser's Back = one step of the person · js/11-router.js
//   node test/ui/t_backstep.mjs
import { open, goView } from './_harness.mjs';
const { page, errors, close } = await open({ width: 1500, height: 800 });
page.setDefaultTimeout(5000);
let bad = 0;
const ok = (c, m, got) => { console.log((c ? '  ✓ ' : '  ✖ ') + m + (c ? '' : '  → ' + JSON.stringify(got))); if (!c) bad++; };
await page.evaluate(() => {
  laRouter.boot(); document.getElementById('la-login')?.remove(); window.laCanAct = () => true; window.laGuardEdit = () => true;
  const y = n => { const d = new Date(); d.setDate(d.getDate() + n); return bookingV2LocalYMD(d); };
  const sea = ROUTES.find(r => !laIsLandRoute(r.id));
  for (let i = 0; i < 60; i++) SB_BOOKINGS.push({ id: 'BK-T' + i, schemaVer: 2, status: 'confirmed', leadPax: 'P' + i, agentId: SB_AGENTS[0].id, voucherRef: 'V' + i, hotelName: 'x', total: 0, history: [], ops: {}, adjustments: [], addOns: [], paymentState: 'none', bookingDate: y(0),
    trips: [{ routeId: sea.id, date: y(3 + i % 2), zone: 'PK', bookingMode: 'seat', pax: { ad_fr: 2 }, seatSource: { locked: 0, general: 2 }, ops: {} }] });
  window.D3 = y(3); window.D4 = y(4);
});
const st = () => page.evaluate(() => ({ h: location.hash, v: document.querySelector('.nav-item.active')?.dataset.view, tab: _bkV2.tab, d: _bkV2.filterDate, det: _bkV2.detailId, form: !!_bkV2.newBooking, lead: _bkV2.newBooking?.leadPax, modal: !!document.getElementById('bkv2-confirm-modal'), hist: history.length }));
const wait = (ms = 450) => page.waitForTimeout(ms);
const back = async () => { await page.evaluate(() => history.back()); await wait(); return st(); };
const fwd = async () => { await page.evaluate(() => history.forward()); await wait(); return st(); };
const press = () => page.keyboard.press('Shift');                       // the person did something
const run = async (f) => { await press(); await wait(20); await page.evaluate(f); await wait(); return st(); };
const start = async v => { await press(); await wait(20); await goView(page, v, 350); };
const D3 = await page.evaluate(() => D3);

console.log('[1] a jump into Booking is one step');
for (const [from, name, f] of [['dashboard', 'Dashboard → a booking', () => dashOpenBooking('BK-T1')], ['dashboard', 'Dashboard → approvals', () => dashGoApprovals()], ['doccheck', 'Document Check → a booking', () => laOpenBooking({ detail: 'BK-T1' })]]) {
  await start('agents'); await start(from); const a = await run(f), b = await back();
  ok(a.v === 'booking' && b.v === from, name + ' → Back = ' + from, [a, b]);
  const c = await fwd(); ok(c.h === a.h && c.det === a.det, '   Forward opens it again', c);
}
await start('dashboard'); await run(() => dashOpenBooking('BK-T1')); let s = await run(() => bookingV2CloseDetail());
ok(s.v === 'booking' && !s.det, '"Back to list" on that booking still gives the list', s);

console.log('[2] a tab / booking the person opens is still its own step');
await start('agents'); await start('booking'); await run(() => bookingV2SwitchTab('all')); await run(() => bookingV2OpenDetail('BK-T1'));
s = await back(); ok(s.tab === 'all' && !s.det, 'booking → list', s);

console.log('[3] New Booking form');
await start('agents'); await start('booking'); await run(() => laOpenBooking({ tab: 'bytrip', date: D3 }));
const h = (await st()).h;
await run(() => bookingV2NewBooking()); s = await back();
ok(!s.form && s.h === h && !s.modal, 'empty form · Back → the list, not another page', s);
await run(() => bookingV2NewBooking()); await run(() => { _bkV2.newBooking.leadPax = 'Somchai'; bookingV2Render(); });
s = await back(); ok(s.form && s.modal && s.lead === 'Somchai', 'typed data · Back asks first', s);
s = await back(); ok(s.form && s.modal && s.v === 'booking', '   Back again while asking changes nothing', s);
await page.click('#bkv2-cf-cancel'); await wait(); s = await st(); ok(s.form && !s.modal && s.lead === 'Somchai', '   Keep editing keeps it', s);
await page.keyboard.press('Enter'); await wait(); s = await st(); ok(s.form, '   Enter afterwards does not discard', s);
await start('agents'); s = await back(); ok(s.form && s.lead === 'Somchai', '   another page and Back → what was typed is still there', s);
await back(); await page.click('#bkv2-cf-ok'); await wait(600); s = await st(); ok(!s.form && s.h === h, '   Discard → the list', s);

console.log('[4] Edit form · from the booking and from Document Check');
await run(() => bookingV2OpenDetail('BK-T2')); const hd = (await st()).h; await run(() => bookingV2EditBooking('BK-T2'));
s = await back(); ok(s.form && s.modal, 'Back asks', s);
await page.click('#bkv2-cf-ok'); await wait(600); s = await st(); ok(!s.form && s.det === 'BK-T2' && s.h === hd, 'Discard → the booking', s);
s = await back(); ok(s.h === h && !s.det, 'Back → the list', s);
await run(() => bookingV2OpenDetail('BK-T2')); await run(() => bookingV2EditBooking('BK-T2')); await run(() => _bkV2DoCloseNewBooking());
s = await st(); ok(s.det === 'BK-T2' && s.h === hd, 'Cancel button → the booking', s);
s = await run(() => bookingV2CloseDetail()); ok(s.h === h && !s.det, 'Back to list → the list', s);
await start('agents'); await start('doccheck'); await run(() => docCheckEditBk('BK-T1')); s = await st(); ok(s.form, 'edit from Document Check', s);
await back(); await page.click('#bkv2-cf-ok'); await wait(600); s = await st(); ok(s.v === 'doccheck' && !s.form, 'Back → Document Check', s);
await page.evaluate(() => docCheckClose()); s = await back(); ok(s.v === 'agents', 'Back → the page before', s);
await start('doccheck'); await run(() => docCheckEditBk('BK-T1')); await run(() => _bkV2DoCloseNewBooking()); s = await st(); ok(s.v === 'doccheck', 'Cancel → Document Check', s);
await page.evaluate(() => docCheckClose()); s = await back(); ok(s.v === 'agents', 'then Back → the page before (no doubled step)', s);

console.log('[5] days on By trip');
await start('booking'); await run(() => laOpenBooking({ tab: 'bytrip', date: D3 })); let n = (await st()).hist;
await run(() => laOpenBooking({ tab: 'bytrip', date: D4 })); s = await back(); ok(s.d === D3, 'a jump to another day · Back → the day before the jump', s);
n = (await st()).h; const n0 = (await st()).hist; await run(() => bookingV2Tab2DateShift(-1)); s = await st(); ok(s.h !== n && s.hist === n0, 'stepping day by day adds nothing', s);

console.log('[6] scroll');
await page.evaluate(() => laOpenBooking({ tab: 'bytrip', date: D3 })); await wait(1500);
const top = () => page.evaluate(() => { let n = Math.round(scrollY + (document.querySelector('main')?.scrollTop || 0)); document.querySelectorAll('.view.active div').forEach(e => { n += Math.round(e.scrollTop); }); return n; });
for (const v of ['booking', 'fl-maintenance', 'vehicles', 'agents', 'rate-types', 'daily', 'fl-inventory']) {
  if (v !== 'booking') await start(v);
  await wait(500); await page.evaluate(() => { window.scrollTo(0, 260); document.querySelectorAll('main, .view.active div').forEach(e => { if (e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 260; }); }); await wait(500); const t1 = await top();
  await start(v === 'dashboard' ? 'agents' : 'calendar'); await back(); await wait(1500); const t2 = await top();
  if (v === 'booking') ok(t1 > 100 && Math.abs(t1 - t2) < 6, 'By trip comes back where it was', [t1, t2]);
  else ok(Math.abs(t1 - t2) < 6, v + ' comes back where it was (' + t1 + ')', [t1, t2]);
}
const pe = errors.filter(e => /pageerror/.test(e)); ok(!pe.length, 'no page errors', pe);
await close(); console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
