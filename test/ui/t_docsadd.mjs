// §bkDocsAdd · attach a voucher on the booking page itself, without Edit (2027-01-02)
//   1 upload → POST /v1/attachments, then POST /v1/bookings/{id}/attachments with If-Match → the file is on the card
//   2 two files, one after another · 3 paste (image) · paste into a text box is left alone · 4 drop a PDF · 5 capture
//   6 another desk saved meanwhile (409 stale_version) → read again, sent once more
//   7 refused → message on the card, the upload is deleted again · 8 not a picture or PDF → nothing is sent
//   9 closed booking → asked first; No = nothing stays, OK = edit_anyway · 10 view-only login → no buttons
import { open, goView } from './_harness.mjs';
let bad = 0;
const check = (c, m, v) => { if (c) console.log('  ✓ ' + m); else { bad++; console.log('  ✗ ' + m + ' ' + JSON.stringify(v)); } };
const { page, errors, close } = await open({ width: 1440, height: 1100 });
page.setDefaultTimeout(5000);
const OPS = 'https://operationbackend-production.up.railway.app';
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const S = { calls: [], files: {}, docs: [], version: 5, status: 'confirmed', stale: false, refuse: false, n: 0 };
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
let base = null;
const ob = () => ({ ...base, version: S.version, status: S.status, attachments: S.docs });
await page.route(OPS + '/**', async route => {
  const q = route.request(), m = q.method(), p = new URL(q.url()).pathname;
  const send = (status, j) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: j === undefined ? '' : JSON.stringify(j) });
  if (m === 'OPTIONS') return send(204);
  const body = q.postData() ? q.postDataJSON() : null;
  if (m === 'POST' && p === '/v1/attachments') { S.calls.push('upload'); const id = 'att_' + (++S.n); S.files[id] = { id, name: body.filename, mime: body.mime, size: Buffer.from(body.data_b64, 'base64').length }; return send(201, S.files[id]); }
  if (p.startsWith('/v1/attachments/')) { const id = p.split('/').pop(); if (m === 'DELETE') { S.calls.push('delete'); delete S.files[id]; return send(204); } return route.fulfill({ status: 200, headers: cors, contentType: 'image/png', body: PNG }); }
  if (m === 'POST' && /^\/v1\/bookings\/[^/]+\/attachments$/.test(p)) {
    S.calls.push('link ' + q.headers()['if-match'] + ' ' + body.kind + (body.edit_anyway ? ' anyway' : ''));
    if (S.stale) { S.stale = false; S.version++; return send(409, { statusCode: 409, code: 'stale_version', message: 'stale' }); }
    if (S.refuse) return send(400, { statusCode: 400, message: 'Refused by test' });
    if (S.status === 'completed' && !body.edit_anyway) return send(409, { statusCode: 409, code: 'booking_closed', message: 'closed' });
    S.docs = [...S.docs, { ...S.files[body.id], kind: body.kind, by: 'tester', at: new Date().toISOString() }]; S.version++;
    return send(201, ob());
  }
  if (m === 'GET' && /^\/v1\/bookings\/[^/]+$/.test(p)) { return send(200, ob()); }
  return send(404, { statusCode: 404, message: 'not in this test' });
});
await goView(page, 'booking', 600);
base = await page.evaluate(() => {
  const lg = document.getElementById('la-login'); if (lg) lg.remove();
  const r = ROUTES.find(x => !laIsLandRoute(x.id) && x.pier === 'panwa'), d = bookingV2LocalYMD(new Date(Date.now() + 2 * 864e5));
  return { id: 'srv-1', agent_id: SB_AGENTS[0].id, voucher_ref: 'AS-SAMPLE-001', lead_passenger: 'Sample Guest', booking_date: d, created_at: new Date().toISOString(), history: [], add_ons: [], adjustments: [], passengers: [],
    hotel_name: 'Sample Resort', total: 7600, trips: [{ id: 't1', route_id: r.id, service_date: d, zone: 'PK', booking_mode: 'seat', pax: { ad_fr: 2, chd_fr: 1 }, subtotal: 7600, ops: {} }] };
});
await page.evaluate(j => {
  sessionStorage.setItem('la_ops_token', 't'); window.LA_LEGACY_UNAVAILABLE = true;
  const bk = laOps.bookings.fromServer(j); SB_BOOKINGS.push(bk); _bkV2.newBooking = null; _bkV2.detailId = bk.id; bookingV2Render();
}, ob());
const card = () => page.evaluate(() => { const c = document.querySelector('.bkvc2-docs'); return { text: c.innerText, tiles: c.querySelectorAll('a').length, btn: !!c.querySelector('input[type=file]'), busy: !!c.querySelector('[data-docs-busy]'), err: (c.querySelector('[data-docs-err]') || {}).textContent || '' }; });
const idle = async () => { await page.waitForTimeout(80); await page.waitForFunction(() => !document.querySelector('[data-docs-busy]')); return card(); };
const pick = async fs => { S.calls = []; await page.setInputFiles('.bkvc2-docs input[type=file]', fs); return idle(); };
const shot = async n => { if (process.env.SHOT) { await page.waitForTimeout(600); const b = await page.locator('.bkvc2-docs').boundingBox(); await page.screenshot({ clip: b, fullPage: false, path: process.env.SHOT + '/' + n + '.png' }); } };
const img = n => ({ name: n, mimeType: 'image/png', buffer: PNG });

let c = await card(); await shot('1-empty');
check(c.btn && !c.tiles, '0 no file yet · the buttons are there', c);
c = await pick(img('voucher.png'));
check(c.tiles === 1 && /voucher\.jpg/.test(c.text) && S.calls.join() === 'upload,link "5" upload', '1 upload · on the card, If-Match sent', [c, S.calls]);
c = await pick([img('a.png'), img('b.png')]);
check(c.tiles === 3 && S.calls.join() === 'upload,link "6" upload,upload,link "7" upload', '2 two files, in order', [c, S.calls]);
const paste = sel => page.evaluate(([sel, b64]) => { const dt = new DataTransfer(); dt.items.add(new File([Uint8Array.from(atob(b64), x => x.charCodeAt(0))], 'image.png', { type: 'image/png' }));
  let t = document.body; if (sel) { t = document.createElement('input'); document.body.appendChild(t); } t.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); if (sel) t.remove(); }, [sel, PNG.toString('base64')]);
S.calls = []; await paste(); c = await idle();
check(c.tiles === 4 && / paste$/.test(S.calls[1] || ''), '3a paste', [c, S.calls]);
S.calls = []; await paste('input'); c = await idle(); check(c.tiles === 4 && !S.calls.length, '3b paste into a text box does nothing here', S.calls);
S.calls = []; await page.evaluate(() => { const dt = new DataTransfer(); dt.items.add(new File(['%PDF-1.4'], 'v.pdf', { type: 'application/pdf' })); document.querySelector('.bkvc2-docs').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true })); }); c = await idle();
check(c.tiles === 5 && /v\.pdf/.test(c.text), '4 drop a PDF', [c, S.calls]);
S.calls = []; await page.evaluate(() => { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 200; cv.getContext('2d').fillRect(0, 0, 320, 200); navigator.mediaDevices.getDisplayMedia = async () => cv.captureStream(10); });
await page.click('.bkvc2-docs button'); await page.waitForFunction(() => document.querySelectorAll('.bkvc2-docs a').length === 6); await idle();
check(/ capture$/.test(S.calls[1] || ''), '5 capture', S.calls);
S.stale = true; c = await pick(img('stale.png'));
check(c.tiles === 7 && !c.err && S.calls.filter(x => /^link/.test(x)).length === 2, '6 saved by another desk meanwhile · sent again', [c, S.calls]);
S.refuse = true; c = await pick(img('no.png')); await page.waitForTimeout(150); S.refuse = false; await shot('2-refused');
check(c.tiles === 7 && /Refused by test/.test(c.err) && S.calls.at(-1) === 'delete', '7 refused · said on the card, upload deleted', [c, S.calls]);
if (process.env.SHOT) { await page.evaluate(() => document.querySelector('.bkvc2-docs').scrollIntoView({ block: 'center' })); await page.screenshot({ path: process.env.SHOT + '/3-page.png' }); }
c = await pick({ name: 'x.zip', mimeType: 'application/zip', buffer: PNG });
check(!S.calls.length && /x\.zip/.test(c.err), '8 not a picture or PDF · nothing sent', [c, S.calls]);
S.status = 'completed'; let yes = false, asked = 0; page.on('dialog', d => { asked++; yes ? d.accept() : d.dismiss(); });
c = await pick(img('late.png')); await page.waitForTimeout(150);
check(asked === 1 && c.tiles === 7 && !c.err && S.calls.at(-1) === 'delete', '9a closed booking, No', [asked, c, S.calls]);
yes = true; c = await pick(img('late.png')); check(c.tiles === 8 && / anyway$/.test(S.calls.at(-1)), '9b closed booking, OK', [c, S.calls]);
await page.evaluate(() => { window.laCanEditArea = () => false; bookingV2Render(); }); c = await card();
check(!c.btn && c.tiles === 8, '10 view only · files shown, no buttons', c);
const pe = errors.filter(e => /pageerror/.test(e)); check(!pe.length, 'no page errors', pe);
await close(); console.log(bad ? bad + ' failed' : 'all ok'); process.exit(bad ? 1 : 0);
