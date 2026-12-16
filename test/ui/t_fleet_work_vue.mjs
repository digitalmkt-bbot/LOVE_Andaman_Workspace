// npm run build:vue && node test/ui/t_fleet_work_vue.mjs
import assert from 'node:assert/strict';
import { goView, open } from './_harness.mjs';

const { page, errors, close } = await open({ width: 280, height: 740 });
try {
  const boatId = await page.evaluate(() => {
    const boat = BOATS.find(b => b && !b.retired && b.ownership !== 'charter');
    const job = { id: 'test-fleet-work', no: 'MJ-481', title: 'BBJJ-1009112 · เครื่องซ้าย ไดชาร์จเสีย',
      boatId: boat.id, status: 'inprogress', startDate: TODAY_STR, progressLog: [] };
    FL_MAINT.push(job);
    FL_MEMOS.push({ id: 'test-fleet-memo', no: 'MO-788', title: job.title, maintId: job.id, status: 'pending_approval', amount: 3900 });
    FLW.boat = null;
    FLW.item = '';
    return boat.id;
  });
  await goView(page, 'fl-work-vue');
  const view = page.locator('#fl-work-vue-host');
  const boats = view.locator('.flwv-boats');
  const jobs = view.locator('.flwv-jobs');
  const detail = view.locator('.flwv-detail');
  // Use DOM clicks so the shared harness's local login overlay doesn't intercept pointer input.
  const click = locator => locator.evaluate(el => el.click());
  const checkWidth = () => detail.evaluate(el => el.scrollWidth <= el.clientWidth);
  assert.equal(await page.evaluate(() => laVue.current()), 'fl-work-vue');
  assert.equal(await page.evaluate(() => location.hash), '#/fl-work-vue');
  assert.match(await page.locator('.nav-item[data-view="fl-work-vue"]').textContent(), /Fleet \(Vue\)/);
  assert.equal(await boats.isVisible(), true);
  assert.equal(await jobs.isVisible(), false);
  assert.equal(await detail.isVisible(), false);

  await click(boats.locator(`[data-id="${boatId}"]`));
  assert.equal(await boats.isVisible(), false);
  assert.equal(await jobs.isVisible(), true);
  await click(jobs.locator('[data-k="mj:test-fleet-work"]'));
  assert.equal(await jobs.isVisible(), false);
  assert.equal(await detail.isVisible(), true);
  assert.match(await detail.innerText(), /MO-788/);
  assert.equal(await detail.locator('[aria-current="step"]').count(), 1);
  assert.equal(await checkWidth(), true);
  const approve = detail.locator('.flwv-actions button.pri').filter({ hasText: 'MO-788' });
  assert.equal(await approve.isVisible(), true);

  const note = detail.locator('#flw-note');
  await note.evaluate(el => { el.value = 'Test progress note'; });
  await click(detail.locator('button[type="submit"]'));
  await page.waitForFunction(() => document.querySelector('.flwv-links')?.textContent.includes('Test progress note'), null, { timeout: 5000 });
  assert.equal(await note.inputValue(), '');

  await click(detail.locator('.mj-tbtn'));
  assert.equal(await detail.locator('.mj-tin').inputValue(), 'BBJJ-1009112 · เครื่องซ้าย ไดชาร์จเสีย');
  await click(detail.getByRole('button', { name: 'Cancel' }));
  assert.match(await detail.locator('h2').innerText(), /BBJJ-1009112/);

  await click(view.locator('.flwv-mobile-nav button'));
  assert.equal(await jobs.isVisible(), true);
  assert.equal(await detail.isVisible(), false);
  await click(view.locator('.flwv-mobile-nav button'));
  assert.equal(await boats.isVisible(), true);
  await page.setViewportSize({ width: 1600, height: 900 });
  assert.equal(await boats.isVisible(), true);
  assert.equal(await jobs.isVisible(), true);
  assert.equal(await detail.isVisible(), true);

  await goView(page, 'fl-work');
  assert.equal(await page.evaluate(() => laVue.current()), null);
  assert.equal(await view.locator('.flwv-grid').count(), 0);
  assert.equal(await page.locator('#view-fl-work.active .flw-3').count(), 1);
  assert.deepEqual(errors.filter(e => /pageerror:|\[laVue\]|\[Fleet Work\]/.test(e)), []);
  console.log('Fleet (Vue): separate route, mobile job details, desktop board and return to classic Fleet Work passed');
} finally {
  await close();
}
