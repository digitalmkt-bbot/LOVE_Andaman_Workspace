// Isolated layout check: no login, server writes, or production data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { chromium } from 'playwright';

const source = fs.readFileSync('allotment_v2/js/01-auth-sync.js', 'utf8');
const dock = source.slice(source.indexOf('    function dockNotice('), source.indexOf('    /* §codeVerCalm'));
const css = fs.readFileSync('allotment_v2/css/02-skins.css', 'utf8');
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || 'chrome', headless: true });
try {
  for (const viewport of [{ width: 1200, height: 800 }, { width: 390, height: 700 }]) {
    const page = await browser.newPage({ viewport });
    await page.route('http://notice.test/**', (route) => route.fulfill({
      contentType: 'text/html', body: `<html><head><style>${css}</style></head><body></body></html>`,
    }));
    await page.goto('http://notice.test/');
    await page.evaluate(`(function(){${dock}\nfunction go(){ window.reloadClicks=(window.reloadClicks||0)+1; }\nbar();})()`);
    const notice = page.locator('#la-codever');
    // §codeVerDot · a small round button (48px with its rim); owner: nothing blinks
    let rect = await notice.boundingBox();
    assert.ok(rect.width <= 50 && rect.height <= 50, 'small round notice');
    assert.equal(await notice.evaluate((el) => getComputedStyle(el).animationName), 'none');
    assert.equal(await notice.evaluate((el) => getComputedStyle(el.querySelector('.la-cv-dot')).animationName), 'none');
    await page.mouse.move(rect.x + 3, rect.y + rect.height / 2);   // the rim is the drag handle
    await page.mouse.down();
    await page.mouse.move(20, 120, { steps: 8 });
    await page.mouse.up();
    rect = await notice.boundingBox();
    assert.ok(rect.x >= 14 && rect.x <= 20, 'notice docks at the left edge');
    await page.evaluate(() => {
      const toast = document.createElement('div');
      toast.className = 'la-st';
      toast.style.cssText = 'height:140px;background:white';
      document.getElementById('la-savetoast-wrap').appendChild(toast);
    });
    await page.waitForFunction(() => {
      const notice = document.getElementById('la-codever').getBoundingClientRect();
      const toast = document.querySelector('.la-st').getBoundingClientRect();
      return toast.bottom <= notice.top && notice.bottom <= innerHeight - 14;
    });
    await notice.focus();
    await page.keyboard.press('ArrowRight');
    rect = await notice.boundingBox();
    assert.ok(viewport.width - rect.x - rect.width >= 14 && viewport.width - rect.x - rect.width <= 20);
    await page.setViewportSize({ width: viewport.width, height: 400 });
    await page.waitForFunction(() => {
      const r = document.getElementById('la-savetoast-wrap').getBoundingClientRect();
      return r.top >= 14 && r.bottom <= innerHeight - 14;
    });
    await notice.locator('button').click();
    assert.equal(await page.evaluate(() => window.reloadClicks), 1);
    await page.close();
  }
  console.log('Notice docking: desktop/mobile drag, edge snap, stacked toasts, resize, and reload passed.');
} finally {
  await browser.close();
}
