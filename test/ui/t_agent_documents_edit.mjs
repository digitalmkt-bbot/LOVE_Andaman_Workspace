// Real portal UI with mocked API: no production credentials, bookings or passport documents.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (!['index.html', 'agent.js', 'agent.css', 'voucher.js', 'booking-tools.js'].includes(file)) return res.writeHead(404).end();
    res.setHeader('Content-Type', file.endsWith('.js') ? 'application/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
    res.end(await readFile(new URL('../../agent/' + file, import.meta.url)));
  } catch { res.writeHead(500).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [], uploads = [], edits = [];
    let made, original, stale = false, creates = 0, full = false;
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { sessionStorage.setItem('la_agent_token', 'test'); localStorage.setItem('la_agent_lang', 'en'); });
    await page.route('**/v1/**', async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname;
      let data = {}, status = 200;
      if (path.endsWith('/me')) data = { agent: { name: 'Test Agent' }, user: { name: 'Tester' } };
      else if (path.endsWith('/routes')) data = { routes: [{ id: 'r1', name: 'Test Trip', pier: 'panwa', times: [] }] };
      else if (path.endsWith('/pickup-areas')) data = { areas: [{ id: 'area1', name: 'Kata', zone: 'PK' }] };
      else if (path.endsWith('/availability')) {
        const days = [];
        for (let d = new Date(url.searchParams.get('from') + 'T00:00:00Z'); d.toISOString().slice(0, 10) <= url.searchParams.get('to'); d.setUTCDate(d.getUTCDate() + 1)) {
          days.push({ service_date: d.toISOString().slice(0, 10), bookable: !full, seats: full ? 0 : 20, more: !full });
        }
        data = { days };
      } else if (path.endsWith('/quote')) {
        const trip = request.postDataJSON().trips[0], pax = trip.pax;
        const rate = trip.zone === 'PK' ? 1500 : 1200;
        const total = Object.entries(pax).reduce((sum, [key, count]) => sum + count * (key.startsWith('inf') ? 0 : key.startsWith('chd') ? rate / 2 : rate), 0);
        data = { total, seat: total, trips: [{ subtotal: total }], warnings: [] };
      }
      else if (path === '/v1/portal/passports') {
        const payload = request.postDataJSON(); uploads.push(payload);
        data = { id: 'passport1', name: payload.filename, mime: payload.mime, size: 20 }; status = 201;
      } else if (path === '/v1/portal/bookings' && request.method() === 'POST') {
        creates++;
        if (creates === 1) return route.fulfill({ status: 400, json: { message: 'Please retry the booking' } });
        original = request.postDataJSON();
        made = { ...original, id: 'b1', code: 'B1', version: 1, status: 'pending_approval', total: 2400, created_at: new Date().toISOString(),
          trips: original.trips.map(t => ({ ...t, id: 'trip1', pax_total: 2 })), passport_documents: [{ id: 'passport1', name: 'passport.pdf', mime: 'application/pdf', size: 20 }] };
        data = made; status = 201;
      } else if (path === '/v1/portal/bookings/b1' && request.method() === 'PATCH') {
        const body = request.postDataJSON(); edits.push(body);
        if (stale) { data = { code: 'stale_version', message: 'Booking changed' }; status = 409; }
        else { made = { ...made, ...body, version: made.version + 1, passport_documents: made.passport_documents }; data = made; }
      } else if (path === '/v1/portal/bookings/b1') data = made;
      else if (path === '/v1/portal/bookings') data = { bookings: made ? [made] : [] };
      else if (path.includes('/passports/')) return route.fulfill({ contentType: 'application/pdf', body: '%PDF-1.4 mock' });
      await route.fulfill({ status, json: data });
    });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.locator('#routes .route').first().click();
    await page.locator('.pickable.open').first().click();
    await page.locator('[data-mode="self"]').click();
    await page.locator('#f-lead').fill('Test Guest');
    await page.locator('#f-nat').fill('Sweden');
    assert.equal(await page.locator('#passport-create [role=alert]').isVisible(), false);
    await page.locator('#passport-create input[type=file]').setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid document') });
    assert.equal(await page.locator('#passport-create [role=alert]').isVisible(), true);
    assert.match(await page.locator('#passport-create [role=alert]').innerText(), /JPEG, PNG or PDF/);
    // A single guide radio; stale Other text must never leak into a predefined choice.
    await page.locator('label:has(#g-other-on)').click();
    await page.locator('#g-other').fill('French');
    await page.locator('label:has(#g-ru)').click();
    assert.equal(await page.locator('#g-en').isChecked(), false);
    assert.equal(await page.locator('#g-other').isDisabled(), true);
    await page.locator('#passport-create input[type=file]').setInputFiles({ name: 'passport.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4 fake passport') });
    assert.equal(await page.locator('#passport-create [role=alert]').isVisible(), false);
    await page.locator('#submit').click();
    await page.locator('#toast').filter({ hasText: 'Please retry' }).waitFor();
    await page.locator('#submit').click();
    await page.locator('#again').waitFor();
    assert.equal(uploads.length, 1);
    assert.equal(creates, 2, 'a failed save retries with existing uploaded ids');
    assert.deepEqual(original.passport_documents, ['passport1']);
    assert.equal(original.guide_russian, true);
    assert.equal(original.guide_english, false);
    assert.equal(original.guide_other_lang, undefined);
    await page.locator('[data-tab="list"]').click();
    await page.locator('[data-details]').first().click();
    await page.locator('#edit-booking').waitFor();
    assert.match(await page.locator('#modal-body').innerText(), /passport.pdf/);
    await page.locator('#edit-booking').click();
    assert.equal(await page.locator('#edit-error').isVisible(), false);
    await page.locator('.edit-availability').filter({ hasText: '20+ seats open' }).waitFor();
    const originalDate = await page.locator('#agent-edit [name=service_date]').inputValue();
    full = true;
    await page.locator('#agent-edit [name=service_date]').fill('2030-01-01');
    await page.locator('#agent-edit [name=service_date]').dispatchEvent('change');
    await page.locator('.edit-availability').filter({ hasText: 'Full' }).waitFor();
    full = false;
    await page.locator('#agent-edit [name=service_date]').fill(originalDate);
    await page.locator('#agent-edit [name=service_date]').dispatchEvent('change');
    await page.locator('.edit-availability').filter({ hasText: '20+ seats open' }).waitFor();
    await page.locator('[data-unit-key=ad_fr]').filter({ hasText: '฿1,200 / guest' }).waitFor();
    await page.locator('[data-unit-key=chd_fr]').filter({ hasText: '฿600 / guest' }).waitFor();
    await page.locator('[data-unit-key=inf_fr]').filter({ hasText: 'Free' }).waitFor();
    await page.locator('#agent-edit [name=zone]').selectOption('PK');
    await page.locator('[data-unit-key=ad_fr]').filter({ hasText: '฿1,500 / guest' }).waitFor();
    await page.locator('#agent-edit [name=zone]').selectOption('NoTransfer');
    await page.locator('[data-unit-key=ad_fr]').filter({ hasText: '฿1,200 / guest' }).waitFor();
    await page.locator('#agent-edit [name=f_lead]').fill('Edited Guest');
    await page.locator('#agent-edit [name=f_phone]').fill('+66 1234');
    await page.locator('#agent-edit [type=submit]').click();
    await page.locator('#edit-booking').waitFor();
    assert.match(await page.locator('#modal-body').innerText(), /Edited Guest/);
    assert.equal(edits[0].version, 1);
    assert.equal(edits[0].lead_pax, 'Edited Guest');
    assert.equal(edits[0].trips, undefined, 'unchanged trips are not replaced or repriced');
    assert.deepEqual(edits[0].passport_documents, ['passport1']);
    assert.equal(made.status, 'pending_approval');
    // Stale edits keep the form and draft visible rather than overwriting the booking.
    stale = true;
    await page.locator('#edit-booking').click();
    await page.locator('#agent-edit [name=f_lead]').fill('Stale Guest');
    await page.locator('#agent-edit [type=submit]').click();
    await page.locator('#edit-error').filter({ hasText: 'Close and reopen' }).waitFor();
    assert.equal(await page.locator('#agent-edit [name=f_lead]').inputValue(), 'Stale Guest');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`PASS passport upload + versioned edit + pending status + stale refusal at ${width}px`);
  }
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
