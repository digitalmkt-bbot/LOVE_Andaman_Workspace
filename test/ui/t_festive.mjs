// §festive · holiday touches stay in the sidebar header, only on their dates, never block a click, never print
import assert from 'node:assert/strict';
import { open } from './_harness.mjs';
const { page, errors, close, url } = await open();
const shotDir = process.env.SHOTS;
const go = async (q) => { await page.goto(url + q); await page.waitForFunction(() => document.querySelector('.sb-profile')); await page.evaluate(() => document.getElementById('la-login')?.remove()); await page.waitForTimeout(600); };
try {
  const days = await page.evaluate(() => Object.fromEntries(['2026-12-23','2026-12-24','2026-12-25','2026-12-26','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03','2027-01-09','2027-02-06','2027-02-14','2027-04-12','2027-04-13','2027-04-15','2027-04-16','2027-10-01','2027-10-31','2027-11-13','2027-12-25','2028-02-06'].map(d => [d, laFestiveFor(d)?.id || null])));
  assert.deepEqual(days, {'2026-12-23':null,'2026-12-24':'xmas','2026-12-25':'xmas','2026-12-26':null,'2026-12-30':null,'2026-12-31':'newyear','2027-01-01':'newyear','2027-01-02':'newyear','2027-01-03':null,'2027-01-09':'kids','2027-02-06':'cny','2027-02-14':'valentine','2027-04-12':null,'2027-04-13':'songkran','2027-04-15':'songkran','2027-04-16':null,'2027-10-01':'veg','2027-10-31':'halloween','2027-11-13':'loy','2027-12-25':'xmas','2028-02-06':null});
  for (const id of ['xmas','newyear','kids','cny','valentine','songkran','veg','halloween','loy']) {
    await go('?festive=' + id); await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const sb = document.querySelector('.sidebar').getBoundingClientRect();
      const inside = [...document.querySelectorAll('.la-fz,#la-fz-badge')].every(e => { const b = e.getBoundingClientRect(); return b.left >= sb.left - 1 && b.right <= sb.right + 1; });
      const hit = ['.sb-lang','.sb-pill','.sb-theme','#la-fz-btn','.sb-toggle','.sb-menu-search input','.nav-item'].filter(s => { const e = document.querySelector(s), b = e.getBoundingClientRect(); const h = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !(h && (h === e || e.contains(h))); });
      const nav = document.querySelector('.nav-item').getBoundingClientRect().top;
      const rows = ['.sb-lang','#la-fz-btn','.sb-toggle'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().top + document.querySelector(s).offsetHeight / 2));
      const sc = document.getElementById('la-fz-scene').getBoundingClientRect(), fall = document.getElementById('la-fz-fall').getBoundingClientRect();
      const el = document.querySelector('.sidebar'); el.scrollTop = 1200;
      const fall2 = document.getElementById('la-fz-fall').getBoundingClientRect(), sc2 = document.getElementById('la-fz-scene').getBoundingClientRect();
      el.scrollTop = el.scrollHeight;
      const foot = document.querySelector('.sidebar-footer').getBoundingClientRect(), sc3 = document.getElementById('la-fz-scene').getBoundingClientRect();
      const txt = (() => { const e = [...document.querySelectorAll('.nav-item')].filter(n => { const b = n.getBoundingClientRect(); return b.height && b.top > 300 && b.bottom < sc3.top; })[0]; const b = e.getBoundingClientRect(); const h = document.elementFromPoint(b.x + 40, b.y + b.height / 2); return h === e || e.contains(h); })();
      el.scrollTop = 0;
      const ends = Math.max(...document.getAnimations().filter(a => /^laFz/.test(a.animationName || '')).map(a => a.effect.getComputedTiming().endTime));
      return { inside, hit, nav, rows, whole: Math.abs(fall.top - sb.top) < 2 && Math.abs(fall.height - sb.height) < 4 && Math.abs(fall2.top - fall.top) < 1, foot: Math.abs(sc.bottom - sb.bottom) < 2 && Math.abs(sc2.top - sc.top) < 1, reach: foot.bottom <= sc3.top + 1, txt, ends, n: document.querySelectorAll('.la-fz').length, greet: document.querySelector('.sb-greet').dataset.fz };
    });
    console.log(id, JSON.stringify(r));
    assert.ok(r.inside); assert.deepEqual(r.hit, []); assert.equal(r.n, 3); assert.ok(r.whole, 'falls down the whole bar, still while the menu scrolls'); assert.ok(r.foot, 'scene at the foot'); assert.ok(r.reach, 'last menu line clear of the scene'); assert.ok(r.txt, 'menu clickable over the falling layer'); assert.ok(r.ends < 40000, 'motion ends'); assert.ok(Math.max(...r.rows) - Math.min(...r.rows) <= 1, 'one button row');
    if (shotDir) await page.screenshot({ path: `${shotDir}/${id}.png` });
  }
  await go('?festive=xmas');
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('.la-fz,#la-fz-sky,#la-fz-scene,#la-fz-badge,#la-fz-btn')].filter(e => getComputedStyle(e).display !== 'none').length), 0, 'not printed');
  await page.emulateMedia({ media: 'screen' });
  await page.click('#la-fz-btn');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz,#la-fz-sky,#la-fz-scene').length + (document.querySelector('.sb-greet').dataset.fz ? 1 : 0)), 0, 'off');
  await go('?festive=xmas');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz').length), 0, 'stays off after reload');
  await go('?festive=newyear');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz').length), 3, 'the next holiday starts on again');
  await page.evaluate(() => localStorage.setItem('la_festive_off', 'xmas|' + (Date.now() - 300 * 864e5)));
  await go('?festive=xmas');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz').length), 3, 'same holiday next year starts on again');
  await page.click('#la-fz-btn');
  await go('?festive=xmas');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz').length), 0, 'off again for this one');
  await page.click('#la-fz-btn');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz').length), 3, 'on again');
  // the user badge sits on the foot of the bar: the scene moves up above it
  await page.evaluate(() => { const b = document.createElement('div'); b.id = 'la-userbadge'; b.style.cssText = 'position:fixed;left:14px;bottom:10px;width:250px;height:58px;box-sizing:border-box'; b.textContent = 'user'; document.body.appendChild(b); });
  await page.waitForTimeout(400);
  assert.ok(await page.evaluate(() => document.getElementById('la-fz-scene').getBoundingClientRect().bottom <= document.getElementById('la-userbadge').getBoundingClientRect().top + 1), 'scene above the user badge');
  await page.evaluate(() => document.getElementById('la-userbadge').remove());
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.click('#la-fz-btn'); await page.click('#la-fz-btn');
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('la-fz-fall')).display), 'none');
  // an ordinary day adds nothing
  await page.evaluate(() => localStorage.clear());
  await page.addInitScript(() => { const N = Date.now, off = Date.parse('2027-03-10T03:00:00Z') - N(); Date.now = () => N() + off; });
  await go('');
  assert.equal(await page.evaluate(() => document.querySelectorAll('.la-fz,#la-fz-sky,#la-fz-scene,#la-fz-btn,#la-fz-css').length), 0, 'ordinary day untouched');
  assert.deepEqual(errors.filter(e => /festive|laFz/i.test(e)), []);
  console.log('t_festive OK');
} finally { await close(); }
