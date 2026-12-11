// Isolated browser integration: actual import UI + actual legacy draft helpers;
// mocked extraction only. No production API calls and no paid AI requests.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
import { serve } from './_harness.mjs';

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.route('**/*', async (route) => {
    if (route.request().url() === `http://127.0.0.1:${port}/ai-import-fixture`) {
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><style>*{box-sizing:border-box;margin:0;padding:0}</style></head><body><button id="import" onclick="bkImpStart()">Import booking</button><main id="form"></main></body></html>' });
    }
    return route.abort();
  });
  await page.goto(`http://127.0.0.1:${port}/ai-import-fixture`);
  await page.addStyleTag({ path: 'allotment_v2/css/01-base.css' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addScriptTag({ content: `
    var _bkV2={newBooking:null,editingId:null}, _bkImp=null;
    var SB_AGENTS=[{id:'agent-one',code:'AG',name:'Agent One',active:true}];
    var ROUTES=[{id:'r4',name:'Similan Islands by Catamaran'},{id:'r5',name:'Similan Islands by Speedboat'}];
    var calls=[], renders=0;
    window.laGuardEdit=()=>true;
    function bkLimProg(){return false;}
    function bkImpStop(){}
    function bkImpExists(){return null;}
    function sbGetAgent(id){return SB_AGENTS.find(a=>a.id===id);}
    function bookingV2GenerateBookingCode(){return 'NEW-DRAFT';}
    function bookingV2LocalYMD(){return '2026-12-07';}
    function bookingV2LoginUser(){return 'tester';}
    function bookingV2PaxTot(p,k){return (p[k+'_th']||0)+(p[k+'_fr']||0);}
    function bookingV2PaxAllTot(p){return Object.values(p).reduce((a,b)=>a+b,0);}
    function bookingV2Render(){renders++;document.querySelector('#form').textContent=JSON.stringify(_bkV2.newBooking);}
    window.laOps={enabled:()=>true,post:async(path,body)=>{calls.push({path,body});if(window.rejectAI)throw new Error('Provider unavailable');
      if(window.delayAI)await new Promise(resolve=>{window.resumeAI=resolve;});
      return {warnings:[],cost_usd:0.0123,bookings:[{
        voucher_ref:'000123',document_agent:'Printed Issuer',lead_name:'Exact Name',phone:'+6600112233',email:'guest@example.test',
        hotel:'<script>bad</script>',room:'004',notes:'Vegetarian',pickup_text:'Lobby',source:'Page 1 left column',
        warnings:['กรุณาตรวจสอบสัดส่วนสัญชาติ'],duplicates:[],
        cash_on_tour:{amount:200,currency:'THB',reason:'Luggage',source_text:'จ่าย 200 ฿'},
        luggage:{large:1,small:1,backpacks:2,source_text:'1 large, 1 small, 2 backpacks'},
        boat_restriction:'CAT 1 LOVE',special_request:'CHECKOUT',
        agent_suggestions:[{id:'agent-one',name:'Agent One',reason:'approved_alias',score:1}],
        hotel_suggestions:[{id:'Grand Mercure Khao Lak',name:'Grand Mercure Khao Lak',reason:'words',score:0.8}],
        passengers:[{name:'Exact Name',nationality:'TH',type:'AD'},{name:'Child Exact',nationality:null,type:'CHD'},{name:'Unknown Type',nationality:null,type:null}],
        trips:[{route_text:'Unknown route',route_id:null,date:null,booking_mode:'seat',adults:1,children:1,infants:0,foc:0,
           date_text:'12/11/26',date_uncertain:true,date_suggestion:'2026-11-12',pickup_time:'07:00',pickup_time_end:'07:10',
           route_suggestions:[{id:'r4',name:'Similan Islands by Catamaran',reason:'words',score:1}],
           pax:{ad_th:1,ad_fr:0,chd_th:0,chd_fr:1,inf_th:0,inf_fr:0,foc_th:0,foc_fr:0}}]
      }]};}};
  ` });
  const app = await readFile('allotment_v2/js/08-app.js', 'utf8');
  await page.addScriptTag({ content: app.slice(app.indexOf('function bkImpStart(){'), app.indexOf('function bkImpClassicStart(){')) });
  for (const name of ['bookingV2NewBooking', 'bookingV2NewTrip', 'bookingV2SyncPassengers', 'bookingV2ApplyAgentRules']) {
    await page.addScriptTag({ path: `allotment_v2/js/booking/${name}.js` });
  }
  await page.addScriptTag({ path: 'allotment_v2/js/ops/42-ops-booking-import-batch.js' });
  await page.addScriptTag({ path: 'allotment_v2/js/ops/42-ops-booking-import.js' });
  const assertCentered = async (selector) => {
    const box = await page.locator(selector).boundingBox();
    const viewport = page.viewportSize();
    assert.ok(box && Math.abs(box.x + box.width / 2 - viewport.width / 2) <= 2, `${selector} must be horizontally centered`);
    assert.ok(Math.abs(box.y + box.height / 2 - viewport.height / 2) <= 2, `${selector} must be vertically centered`);
    assert.ok(box.x >= 0 && box.y >= 0 && box.width <= viewport.width && box.height <= viewport.height, `${selector} must fit the viewport`);
  };
  await page.locator('#import').click();
  assert.equal(await page.locator('#bkimp-mode').isVisible(), true);
  await assertCentered('#bkimp-mode');
  await page.setViewportSize({ width: 390, height: 700 });
  await assertCentered('#bkimp-mode');
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator('[data-ai]').click();
  assert.equal(await page.locator('#bkimp-ai').isVisible(), true);
  await assertCentered('#bkimp-ai');
  await page.setViewportSize({ width: 390, height: 700 });
  await assertCentered('#bkimp-ai');
  await page.setViewportSize({ width: 1280, height: 900 });
  const buttonStyle = await page.locator('[data-extract]').evaluate((el) => {
    const s = getComputedStyle(el);
    return { color: s.borderTopColor, radius: s.borderTopLeftRadius, style: s.borderTopStyle };
  });
  assert.deepEqual(buttonStyle, { color: 'rgb(0, 15, 76)', radius: '999px', style: 'solid' });
  await page.locator('[data-extract]').click();
  assert.match(await page.locator('#bkimp-ai-status').innerText(), /กรุณาเลือกเอกสาร/);
  await page.locator('#bkimp-ai-agent').selectOption('agent-one');
  const voucherImage = await page.evaluate(() => {
    const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 650;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0,0,1000,650);
    ctx.fillStyle = '#000F4C'; ctx.font = '32px sans-serif'; ctx.fillText('TEST VOUCHER 000123',50,70);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  await page.locator('#bkimp-ai-file').setInputFiles({ name: 'voucher.png', mimeType: 'image/png', buffer: Buffer.from(voucherImage,'base64') });
  await page.locator('[data-extract]').click();
  assert.match(await page.locator('#bkimp-ai-status').innerText(), /กรุณายืนยันสิทธิ์/);
  await page.locator('#bkimp-ai-consent').check();
  await page.evaluate(() => { window.delayAI = true; });
  await page.locator('[data-extract]').click();
  await page.locator('.bkimp-ai-spinner').waitFor({ state: 'visible' });
  assert.equal(await page.locator('[data-extract]').isDisabled(), true);
  assert.equal(await page.locator('#bkimp-ai').getAttribute('aria-busy'), 'true');
  assert.match(await page.locator('#bkimp-ai-status').innerText(), /กำลังอ่านเอกสาร/);
  assert.equal(await page.locator('.bkimp-ai-spinner').evaluate((el) => getComputedStyle(el).animationName), 'bkimp-ai-spin');
  await page.waitForFunction(() => typeof window.resumeAI === 'function');
  await page.evaluate(() => { window.delayAI = false; window.resumeAI(); });
  await page.locator('[data-open="0"]').waitFor();
  assert.equal(await page.locator('.bkimp-ai-spinner').count(), 0);
  assert.equal(await page.locator('#bkimp-ai').getAttribute('aria-busy'), 'false');
  assert.match(await page.locator('#bkimp-ai-results').innerText(), /กรุณาตรวจสอบสัดส่วนสัญชาติ/);
  assert.equal(await page.locator('#bkimp-ai-results script').count(), 0);
  assert.equal((await page.evaluate(() => calls)).length, 1);
  assert.equal(await page.evaluate(() => _bkV2.newBooking), null);
  await page.waitForFunction(() => {
    const img = document.querySelector('#bkimp-ai-preview img');
    return img && img.complete && img.naturalWidth === 1000;
  });
  const reviewLayout = await page.locator('.bkimp-ai-layout').evaluate(el => {
    const form = el.querySelector('.bkimp-ai-form').getBoundingClientRect();
    const preview = el.querySelector('.bkimp-ai-preview').getBoundingClientRect();
    return {formLeft:form.left < preview.left, beside:preview.left >= form.right,
      sticky:getComputedStyle(el.querySelector('.bkimp-ai-preview')).position};
  });
  assert.deepEqual(reviewLayout, {formLeft:true,beside:true,sticky:'sticky'});
  await page.setViewportSize({width:963,height:900});
  assert.equal(await page.locator('.bkimp-ai-layout').evaluate(el => {
    const form = el.querySelector('.bkimp-ai-form').getBoundingClientRect();
    const preview = el.querySelector('.bkimp-ai-preview').getBoundingClientRect();
    return preview.left >= form.right && el.scrollWidth <= el.clientWidth + 2;
  }), true, 'the two columns also fit a smaller desktop window');
  await page.setViewportSize({width:1280,height:900});
  await page.evaluate(() => { window.originalPreviewImage = document.querySelector('#bkimp-ai-preview img'); });
  const sticky = await page.locator('#bkimp-ai').evaluate(async dlg => {
    const preview = dlg.querySelector('.bkimp-ai-preview'), form = dlg.querySelector('.bkimp-ai-form');
    dlg.scrollTop = 600; await new Promise(requestAnimationFrame);
    const first = {preview:preview.getBoundingClientRect().top,form:form.getBoundingClientRect().top,scroll:dlg.scrollTop};
    dlg.scrollTop = 1000; await new Promise(requestAnimationFrame);
    const second = {preview:preview.getBoundingClientRect().top,form:form.getBoundingClientRect().top,scroll:dlg.scrollTop};
    dlg.scrollTop = 0;
    return {movement:second.scroll-first.scroll,previewMovement:Math.abs(second.preview-first.preview),formMovement:first.form-second.form};
  });
  assert.ok(sticky.movement > 100 && sticky.formMovement > 100, 'the form scrolls');
  assert.ok(sticky.previewMovement <= 1, 'the uploaded image stays pinned while the form scrolls');
  assert.equal(await page.locator('[data-field="route_id"]').inputValue(), '', 'suggestion is not silently assigned');
  const routeButton = page.locator('[data-suggest="route"]');
  assert.equal(await routeButton.getAttribute('aria-pressed'), 'false');
  assert.equal(await routeButton.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 255, 255)');
  const placement = await page.locator('.bkimp-batch-program').evaluate(el => {
    const select = el.querySelector('select').getBoundingClientRect();
    const button = el.querySelector('button').getBoundingClientRect();
    return {beside:button.left >= select.right, aligned:Math.abs(button.top-select.top)<8};
  });
  assert.deepEqual(placement, {beside:true,aligned:true}, 'programme suggestion sits beside its dropdown');
  assert.match(await page.locator('#bkimp-ai-results').innerText(), /12\/11\/26/);
  assert.equal(await page.locator('[data-field="service_date"]').inputValue(), '2026-11-12', 'source date suggestion fills the actual date input');
  assert.match(await page.locator('[data-date-source]').innerText(), /วันที่แนะนำ: 2026-11-12/);
  assert.match(await page.locator('[data-date-source]').innerText(), /กรุณายืนยันวันเดินทาง/);
  assert.equal(await page.locator('[data-select-row]').isChecked(), false, 'date prefilling never selects the booking for creation');
  await page.locator('[data-suggest="hotel"]').click();
  assert.equal(await page.locator('[data-field="hotel_name"]').inputValue(), 'Grand Mercure Khao Lak');
  await page.locator('[data-suggest="route"]').click();
  assert.equal(await page.locator('[data-field="route_id"]').inputValue(), 'r4');
  assert.equal(await routeButton.getAttribute('aria-pressed'), 'true');
  await page.waitForFunction(() => getComputedStyle(document.querySelector('[data-suggest="route"]')).backgroundColor === 'rgb(0, 15, 76)');
  assert.equal(await routeButton.evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(0, 15, 76)');
  assert.equal(await routeButton.evaluate(el => getComputedStyle(el).color), 'rgb(255, 255, 255)');
  await page.locator('[data-field="route_id"]').selectOption('r5');
  assert.equal(await routeButton.getAttribute('aria-pressed'), 'false', 'manual selection clears a different suggestion');
  await page.locator('[data-field="route_id"]').selectOption('r4');
  assert.equal(await routeButton.getAttribute('aria-pressed'), 'true', 'manual matching selection also fills the button');
  assert.equal(await page.evaluate(() => document.querySelector('#bkimp-ai-preview img') === window.originalPreviewImage), true, 'editing does not recreate the sticky image');
  await page.setViewportSize({width:390,height:700});
  assert.equal(await page.locator('#bkimp-ai').evaluate(el => el.scrollWidth <= el.clientWidth + 2), true, 'programme controls fit mobile');
  assert.equal(await page.locator('.bkimp-ai-preview').evaluate(el => getComputedStyle(el).position), 'static', 'mobile preview stacks instead of pinning over the form');
  await page.setViewportSize({width:1280,height:900});
  await page.locator('[data-open="0"]').click();
  assert.match(await page.locator('#bkimp-ai-status').innerText(), /กรุณายืนยันว่าจะตรวจสอบ/);
  await page.locator('[data-batch-row="0"] [data-field="lead_phone"]').fill('+6600998877');
  await page.locator('[data-reviewed="0"]').check();
  await page.locator('[data-open="0"]').click();
  assert.match(await page.locator('#bkimp-ai-status').innerText(), /ยืนยันยอด Cash on tour/);
  assert.equal(await page.evaluate(() => _bkV2.newBooking), null);
  await page.locator('[data-field="cash_on_tour_handling"]').selectOption('separate');
  await page.locator('[data-field="cash_on_tour_confirmed"]').check();
  await page.locator('[data-field="cash_on_tour_amount"]').fill('250');
  assert.equal(await page.locator('[data-field="cash_on_tour_confirmed"]').isChecked(), false, 'editing the amount resets confirmation');
  await page.locator('[data-field="cash_on_tour_confirmed"]').check();
  await page.locator('[data-open="0"]').click();
  const draft = await page.evaluate(() => _bkV2.newBooking);
  assert.equal(draft.agentId, 'agent-one');
  assert.equal(draft.voucherRef, '000123');
  assert.equal(draft.roomNumber, '004');
  assert.equal(draft.leadPax, 'Exact Name');
  assert.equal(draft.leadNationality, 'TH');
  assert.equal(draft.leadPhone, '+6600998877', 'inline edits carry into the full booking form');
  assert.equal(draft.trips[0].routeId, 'r4');
  assert.equal(draft.trips[0].date, '2026-11-12'); // source suggestion, never "tomorrow"
  assert.equal(draft.passengers[0].name, 'Child Exact');
  assert.equal(draft.passengers[0].nationality, '');
  assert.match(draft.notes, /Unknown Type/); // never silently lose unplaced names
  assert.equal(draft.pickupAreaId, null); // no historical hotel guesses
  assert.equal(draft.hotelName, 'Grand Mercure Khao Lak');
  assert.equal(draft.largeLuggage, 1);
  assert.equal(draft.cashOnTour.amount, 250);
  assert.equal(draft.cashOnTour.currency, 'THB');
  assert.equal(draft.cashOnTour.handling, 'separate');
  assert.equal(draft.trips[0].pickupTime, '07:00-07:10');
  assert.match(draft.notes, /small: 1, backpacks: 2/);
  assert.match(draft.notes, /CAT 1 LOVE/);
  assert.equal(await page.locator('#bkimp-ai-bar').isVisible(), true);
  assert.equal((await page.evaluate(() => calls)).length, 1); // extraction only, no booking POST
  await page.locator('[data-list]').click();
  assert.equal(await page.locator('#bkimp-ai-results').isVisible(), true);
  assert.equal(await page.locator('#bkimp-ai-preview img').getAttribute('alt'), 'Uploaded voucher: voucher.png', 'reopening retains the original voucher');
  await page.locator('[data-close]').click();
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-stop]').click();
  assert.equal(await page.locator('#bkimp-ai-bar').count(), 0);
  // A failed extraction keeps the draft untouched and permits a manual retry.
  await page.evaluate(() => { window.rejectAI = true; window.bkImpAIStart(); });
  await page.locator('#bkimp-ai-agent').selectOption('agent-one');
  await page.locator('#bkimp-ai-file').setInputFiles({ name: 'again.png', mimeType: 'image/png', buffer: Buffer.from([137,80,78,71,13,10,26,10]) });
  await page.locator('#bkimp-ai-consent').check();
  await page.locator('[data-extract]').click();
  await page.waitForFunction(() => document.querySelector('#bkimp-ai-status').textContent.includes('กรุณาลองใหม่อีกครั้ง'));
  assert.equal(await page.locator('.bkimp-ai-spinner').count(), 0);
  assert.equal(await page.locator('#bkimp-ai').getAttribute('aria-busy'), 'false');
  assert.equal(await page.locator('[data-extract]').isEnabled(), true);
  assert.deepEqual(await page.evaluate(() => _bkV2.newBooking), draft);
  // Spreadsheet ingestion must keep addresses/merged cells rather than OCR a screenshot.
  await page.evaluate(() => {
    window.rejectAI = false;
    window.XLSX = { read: () => ({
      SheetNames: ['Left and Right'],
      Sheets: { 'Left and Right': { A1: { v: '000123', w: '000123' }, D1: { v: '<other voucher>' }, '!merges': [{ s: { r: 0, c: 0 }, e: { r: 0, c: 1 } }] } },
    }) };
  });
  await page.locator('#bkimp-ai-file').setInputFiles({ name: 'vouchers.csv', mimeType: 'text/csv', buffer: Buffer.from('000123,,,other voucher') });
  await page.locator('#bkimp-ai-agent').selectOption('');
  await page.locator('[data-extract]').click();
  await page.locator('[data-open="0"]').waitFor();
  const last = await page.evaluate(() => calls.at(-1).body.document);
  assert.equal(last.mime, 'application/x-booking-spreadsheet');
  assert.equal(last.data_b64, undefined);
  assert.deepEqual(JSON.parse(last.spreadsheet)[0].cells[0], ['A1', '000123']);
  assert.equal(JSON.parse(last.spreadsheet)[0].merges.length, 1);
  assert.equal(await page.locator('#bkimp-ai-preview img').count(), 0, 'replacing an image does not leave the old voucher beside new results');
  assert.match(await page.locator('#bkimp-ai-preview .bkimp-ai-preview-media').innerText(), /Left and Right/);
  assert.deepEqual(await page.evaluate(() => _bkV2.newBooking), draft);
  assert.equal(await page.evaluate(() => calls.at(-1).body.agent_id), null);
  assert.match(await page.locator('#bkimp-ai-results').innerText(), /ยังไม่ได้เลือก.*กรุณาเลือกในฟอร์มจอง/);
  assert.match(await page.locator('#bkimp-ai-results').innerText(), /ผู้ออกเอกสาร: Printed Issuer/);
  assert.equal(await page.locator('[data-field="agent_id"]').inputValue(), '');
  await page.locator('[data-suggest="agent"]').click();
  assert.equal(await page.locator('[data-field="agent_id"]').inputValue(), 'agent-one');
  await page.locator('[data-field="agent_id"]').selectOption('');
  await page.locator('[data-reviewed="0"]').check();
  await page.locator('[data-field="cash_on_tour_handling"]').selectOption('separate');
  await page.locator('[data-field="cash_on_tour_confirmed"]').check();
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-open="0"]').click();
  await page.locator('#bkimp-ai').waitFor({ state: 'detached' });
  const optionalDraft = await page.evaluate(() => _bkV2.newBooking);
  assert.equal(optionalDraft.agentId, null); // never auto-assign from printed issuer
  assert.equal(optionalDraft.voucherRef, draft.voucherRef);
  assert.equal(optionalDraft.leadPax, draft.leadPax);
  await page.locator('[data-list]').click();
  page.once('dialog', (d) => d.accept());
  await page.locator('[data-clear]').click();
  await page.locator('#bkimp-ai').waitFor({ state: 'detached' });
  assert.equal(await page.locator('#bkimp-ai').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS: mode chooser, consent, extraction, escaped review, safe prefilling, failure recovery, spreadsheet structure, source/session cleanup; no automatic save.');
} finally {
  await browser.close();
  await new Promise((resolve) => srv.close(resolve));
}
