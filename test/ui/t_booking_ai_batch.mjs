// Browser test: partial-success batch, edits, duplicate acknowledgement, and lost-response replay.
// Uses the production editor with a mocked ordinary booking API; never touches production data.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './_harness.mjs';

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('dialog', (dialog) => dialog.accept());
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body:
    '<!doctype html><dialog id="bkimp-ai" style="position:fixed;inset:0;margin:auto;width:900px;max-width:calc(100vw - 32px);box-sizing:border-box;max-height:90vh;overflow:auto"><p id="status" role="status"></p><div id="rows"></div></dialog>' }));
  await page.goto(`http://127.0.0.1:${port}/batch-fixture`);
  await page.addStyleTag({ path: 'allotment_v2/css/01-base.css' });
  await page.addScriptTag({ path: 'allotment_v2/js/ops/42-ops-booking-import-batch.js' });
  await page.evaluate(() => {
    window.SB_AGENTS = [{ id: 'agent', name: 'Agent' }];
    window.ROUTES = [{ id: 'r1', name: 'Program' }, { id: 'r2', name: 'Other program' }];
    window.SB_PICKUP_AREAS = [{ id: 'area', name: 'Hotel area', zone: 'PK' }];
    window.calls = []; window.saved = {}; window.createCounts = {};
    window.busy = false; window.recoveryBlocked = false;
    const notFound = () => Object.assign(new Error('Booking not found'), { status: 404 });
    const sample = (voucher, name) => ({
      voucher_ref: voucher, lead_name: name, phone: null, email: null, hotel: 'Hotel', room: '', notes: '',
      source: 'Page 1', warnings: [], passengers: [{ name, nationality: 'TH', type: 'AD' }],
      trips: [{ route_id: 'r1', date: '2026-12-20', booking_mode: 'seat', pax: { ad_th: 1 },
        route_suggestions:[{id:'r1',name:'Program',reason:'exact',score:1}] }],
    });
    window.rows = window.laBookingImportBatch.createRows([
      sample('V1', 'First'), sample('V2', 'Bad'), sample('DUP', 'Duplicate'), sample('LOST', 'Lost response'),
    ], 'agent');
    window.laOps = {
      queue: async (fn) => fn(), wrote() {}, bookings: { upsert() {} },
      get: async (path) => {
        calls.push({ method: 'GET', path });
        const key = decodeURIComponent(path.split('/').pop());
        if(recoveryBlocked && saved[key]?.voucher_ref === 'LOST') { recoveryBlocked = false; throw new Error('Connection interrupted'); }
        if(saved[key]) return saved[key];
        throw notFound();
      },
      post: async (path, body) => {
        calls.push({ method: 'POST', path, body: structuredClone(body) });
        if(path === '/v1/bookings/check') {
          if(body.lead_pax === 'Bad') throw Object.assign(new Error('กรุณาระบุสัญชาติผู้โดยสาร'), { status: 400 });
          return { warnings: body.voucher_ref === 'DUP' ? [{ code: 'possible_duplicate', duplicates: [{ code: 'OLD-1' }] }] : [] };
        }
        if(body.voucher_ref === 'V1') await new Promise((resolve) => { window.releaseFirst = resolve; });
        createCounts[body.external_id] = (createCounts[body.external_id] || 0) + 1;
        const answer = { id: 'server-' + body.voucher_ref, code: 'BK-' + body.voucher_ref, total: 1200, status: 'confirmed', external_id: body.external_id, voucher_ref: body.voucher_ref };
        saved[body.external_id] = answer;
        if(body.voucher_ref === 'LOST') { recoveryBlocked = true; throw new Error('Response lost after commit'); }
        return answer;
      },
    };
    const config = {
      open() {}, allowed: () => true, warnings: () => [],
      isBusy: () => window.busy, setBusy: (b) => { window.busy = b; },
      status: (text) => { document.querySelector('#status').textContent = text; },
    };
    window.laBookingImportBatch.render(document.querySelector('#rows'), rows, config);
    document.querySelector('dialog').showModal();
  });
  assert.equal(await page.locator('[data-batch-row]').count(), 4);
  assert.equal(await page.locator('[data-select-row]:checked').count(), 0);
  assert.equal(await page.locator('[data-suggest="route"][aria-pressed="true"]').count(), 4, 'prefilled exact programmes start solid');
  await page.locator('[data-batch-row="0"] [data-field="route_id"]').selectOption('r2');
  assert.equal(await page.locator('[data-batch-row="0"] [data-suggest="route"]').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('[data-suggest="route"][aria-pressed="true"]').count(), 3, 'changing one programme leaves other rows selected');
  await page.locator('[data-batch-row="0"] [data-field="route_id"]').selectOption('r1');
  assert.equal(await page.locator('[data-suggest="route"][aria-pressed="true"]').count(), 4);
  await page.locator('[data-batch-row="0"] [data-field="lead_pax"]').fill('First edited');
  await page.locator('[data-select-all]').check();
  await page.locator('[data-create-selected]').click();
  await page.waitForFunction(() => typeof window.releaseFirst === 'function');
  assert.equal(await page.locator('[data-batch-row="0"] [data-field="lead_pax"]').isDisabled(), true);
  assert.equal(await page.locator('.bkimp-ai-spinner').isVisible(), true);
  await page.evaluate(() => window.releaseFirst());
  await page.waitForFunction(() => !window.busy && document.querySelector('#status').textContent.includes('1 / 4'));
  assert.equal(await page.locator('[data-batch-row="0"] [data-field="lead_pax"]').isDisabled(), true);
  assert.equal(await page.locator('[data-batch-row="1"] [data-field="lead_pax"]').isEnabled(), true);
  assert.match(await page.locator('[data-batch-row="1"] [data-row-status]').innerText(), /กรุณาระบุสัญชาติ/);
  assert.match(await page.locator('[data-batch-row="2"] [data-row-status]').innerText(), /อาจซ้ำ/);
  assert.match(await page.locator('[data-batch-row="2"]').innerText(), /OLD-1/);
  assert.equal(await page.evaluate(() => Object.keys(saved).length), 2, 'lost response committed but is not yet marked successful');
  assert.equal(await page.locator('[data-batch-row="3"] [data-field="lead_pax"]').isDisabled(), true, 'unknown save must be reconciled before editing');
  await page.locator('[data-batch-row="1"] [data-field="lead_pax"]').fill('Fixed');
  await page.locator('[data-batch-row="2"] [data-duplicate-ack]').check();
  await page.locator('[data-create-selected]').click();
  await page.waitForFunction(() => !window.busy && document.querySelector('#status').textContent.includes('3 / 3'));
  assert.equal(await page.locator('.bkimp-batch-saved').count(), 4);
  assert.equal(await page.locator('[data-select-row]:enabled').count(), 0);
  assert.equal(await page.evaluate(() => Object.keys(saved).length), 4);
  assert.deepEqual(await page.evaluate(() => Object.values(createCounts)), [1, 1, 1, 1], 'a committed row is never posted a second time');
  assert.equal(await page.evaluate(() => calls.find((c) => c.path === '/v1/bookings' && c.body.voucher_ref === 'V1').body.lead_pax), 'First edited');
  assert.equal(await page.locator('.bkimp-ai-spinner').count(), 0);
  const before = await page.evaluate(() => calls.length);
  await page.locator('[data-create-selected]').click();
  assert.equal(await page.evaluate(() => calls.length), before);
  assert.match(await page.locator('#status').innerText(), /กรุณาเลือกรายการ/);
  await page.setViewportSize({ width: 390, height: 700 });
  assert.equal(await page.locator('#bkimp-ai').evaluate((el) => el.scrollWidth <= el.clientWidth + 2), true, 'batch cards fit the mobile dialog');
  console.log('PASS: independent editing, selection, partial success, failed-row retry, duplicate acknowledgement, loading, locked successes and durable lost-response reconciliation.');
} finally {
  await browser.close();
  await new Promise((resolve) => srv.close(resolve));
}
