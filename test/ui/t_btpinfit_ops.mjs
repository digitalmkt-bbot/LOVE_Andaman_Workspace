// §btPinSkip / §btPin16 (2026-11-28) · By trip: ctBtPinFit re-measures only when something it reads has changed.
// A live trace showed every redraw unpin, measure, re-pin and measure the whole day table (1 layout + 3 style
// recalculations, ~190 ms on a busy day), and again 300 ms later. Against a REAL operation-backend (in-process), a busy
// day seeded through the API: the pin decision at three sizes (printed for a side-by-side run), no unpin/re-pin on a
// redraw with nothing changed, a resize re-measures, Compact and Classic keep their scroll, timing printed.
//   node test/ui/t_btpinfit_ops.mjs
import { serve, goView } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;

// ── local backend ──
const backend = spawn(process.execPath, ['--import', 'tsx', path.join(HERE, '../helpers/ops-backend-local.mjs')], { cwd: OPS_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
let backendLog = '';
const opsPort = await new Promise((ok, bad) => {
  const t = setTimeout(() => bad(new Error('backend did not start:\n' + backendLog)), 30000);
  backend.on('error', (err) => { clearTimeout(t); bad(err); });
  backend.on('exit', (code) => { if (code) { clearTimeout(t); bad(new Error(`backend exited with code ${code}:\n${backendLog}`)); } });
  backend.stdout.on('data', (b) => { backendLog += b; const m = /OPS_LISTENING (\d+)/.exec(backendLog); if (m) { clearTimeout(t); ok(+m[1]); } });
  backend.stderr.on('data', (b) => { backendLog += b; });
});
const OPS = `http://127.0.0.1:${opsPort}`;
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const raw = async (p, init = {}) => {
  const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } });
  const text = r.status === 204 ? '' : await r.text();
  let body = null; try { body = text ? JSON.parse(text) : null; } catch (_) { body = text; }
  return { status: r.status, body };
};
const api = async (p, init = {}) => (await raw(p, init)).body;
const post = (p, b) => raw(p, { method: 'POST', body: JSON.stringify(b || {}) });

// ── app ──
const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const cleanup = () => { try { backend.kill(); } catch (_) {} try { srv.close(); } catch (_) {} try { browser.close(); } catch (_) {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });
const ctx = await browser.newContext({ viewport: { width: 1600, height: 1000 } });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const calls = [], bodies = [], refusals = [];
const hook = { doctor: {} };      // pathname -> (json, request) => json   (one server answer changed on its way to the screen)
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url());
  calls.push(req.method() + ' ' + u.pathname + u.search);
  if (req.method() !== 'GET') bodies.push([req.method() + ' ' + u.pathname, req.postData() || '']);
  const hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  let buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  const fn = hook.doctor[u.pathname];
  if (fn && r.status >= 200 && r.status < 300) { try { const j = JSON.parse(buf.toString()); const out = fn(j, req); buf = Buffer.from(JSON.stringify(out === undefined ? j : out)); } catch (_) {} }
  if (r.status >= 400) refusals.push(req.method() + ' ' + u.pathname + ' → ' + r.status + ' ' + buf.toString().slice(0, 300));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body: buf });
});
const page = await ctx.newPage();
const errors = [], dialogs = [];
const NOISE = /Failed to load resource|\/allotment_v2\/assets\//;
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
const answer = { confirm: true, refuse: null };      // refuse: a regexp - a confirm whose text matches is answered Cancel
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message()); d.type() === 'prompt' ? d.accept('Tester') : (d.type() === 'confirm' && ((answer.refuse && answer.refuse.test(d.message())) || !answer.confirm) ? d.dismiss() : d.accept()); });

const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ✓ ' : '  ✖ ') + name + (cond ? '' : '  → ' + (JSON.stringify(got) || '').slice(0, 700))); if (!cond) fails.push(name); };
const settle = (ms = 700) => page.waitForTimeout(ms);
const ev = (fn, arg) => page.evaluate(fn, arg);

// ── a busy day: 70 bookings on one date (quotes, so no seat limit gets in the way) ──
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const D = day(5);
await post('/operations/deployments', { boat_id: 'b6', route_id: 'r5', service_date: D, capacity: 40 });
for (let i = 0; i < 70; i++) {
  const r = await post('/v1/bookings', { external_id: 'zz-pf-' + i, intent: 'quote', agentId: 'a01', leadPax: 'ZZ PF ' + i, leadNationality: 'RU', leadPhone: '+7 900 ' + i,
    pickupSelf: true, guides: { english: true }, trips: [{ routeId: 'r5', date: D, pax: { ad_fr: 1 + (i % 3) }, zone: 'NoTransfer' }] });
  if (r.status !== 201 && i === 0) console.log('seed refused', r.status, JSON.stringify(r.body).slice(0, 300));
}
await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(1200);
await ev((d) => { _bkV2.filterDate = d; _bkV2.filterRoute = null; bookingV2SwitchTab('bytrip'); if (window.btcSet) btcSet('classic'); }, D);
await page.waitForFunction(() => document.querySelectorAll('#bkv2-host .t2-wrap tr').length > 30, null, { timeout: 20000 });
await settle(900);
console.log('By trip rows on the day:', await ev(() => document.querySelectorAll('#bkv2-host .t2-wrap tbody tr').length));

const state = () => ev(() => { const v = document.getElementById('view-booking'); return { pin: v.classList.contains('bt-pinok'), max: v.style.getPropertyValue('--t2-wrap-max'), pkh: v.style.getPropertyValue('--t2-pkh-top') }; });
// 1 · the decision at three sizes (printed, to compare a run of the old code with a run of the new)
const sizes = [[1600, 1000], [1440, 900], [1024, 768]], dec = {};
for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await settle(700); await ev(() => bookingV2Render()); await settle(500); dec[w + 'x' + h] = await state(); }
console.log('DECISIONS ' + JSON.stringify(dec));
ok('1 pinned on the big screen, the box height set', dec['1600x1000'].pin && /px$/.test(dec['1600x1000'].max), dec);
await page.setViewportSize({ width: 1600, height: 1000 }); await settle(700); await ev(() => bookingV2Render()); await settle(500);

// 2 · a redraw with nothing changed: no unpin / re-pin
const toggles = await ev(async () => {
  const v = document.getElementById('view-booking'); let n = 0;
  const mo = new MutationObserver((l) => l.forEach((m) => { if (m.attributeName === 'class') n++; })); mo.observe(v, { attributes: true });
  bookingV2Render(); await new Promise((z) => setTimeout(z, 450)); mo.disconnect(); return n;
});
ok('2 a redraw with nothing changed leaves the pin alone (class changes seen: ' + toggles + ')', toggles === 0, toggles);
const s2 = await state();
ok('2 and the decision is the same', s2.pin === dec['1600x1000'].pin && s2.max === dec['1600x1000'].max, { s2, before: dec['1600x1000'] });

// 2b · Classic, pinned: what the box does frame by frame after a redraw (printed, to compare with the old code's run)
const seq = await ev(async () => { const v = document.getElementById('view-booking'); bookingV2Render(); const out = []; const t = performance.now();
  while (performance.now() - t < 700) { await new Promise((z) => requestAnimationFrame(z)); out.push((v.classList.contains('bt-pinok') ? 'pin ' : 'free ') + v.style.getPropertyValue('--t2-wrap-max')); }
  return out.filter((x, i) => i === 0 || x !== out[i - 1]); });
console.log('SEQ ' + JSON.stringify(seq));
ok('2b Classic · §btPin16: the box keeps its height from the first frame after a redraw (no 16 px step)', seq.length === 1 && seq[0] === 'pin ' + s2.max, seq);
const parts = await ev(() => ({ tg: !!document.querySelector('#view-booking .bt-hdtop .btc-tg'), nt: !document.querySelector('#view-booking .bt-ncb .t2-hd-warn') || !!document.querySelector('#view-booking .bt-ncb .t2-hd-warn.btc-done') }));
ok('2b Classic · the view switch is in the date row and the Notice is its table', parts.tg && parts.nt, parts);

// 3 · a resize re-measures
await page.setViewportSize({ width: 1600, height: 820 }); await settle(700);
const s3 = await state();
ok('3 a shorter window re-measures: the box height follows', s3.max !== s2.max || !s3.pin, { s2, s3 });
await page.setViewportSize({ width: 1600, height: 1000 }); await settle(700);
const s3b = await state();
ok('3 and back: the same decision as before', s3b.pin === s2.pin && s3b.max === s2.max, { s2, s3b });

// 4 · Compact keeps the table where it was
await ev(() => { if (window.btcSet) btcSet('compact'); }); await settle(700);
const W = () => ev(() => { const w = document.querySelector('#bkv2-host .t2-wrap'), r = w && w.getBoundingClientRect();
  return { y: Math.round(scrollY), st: w ? Math.round(w.scrollTop) : null, top: r ? Math.round(r.top) : null, h: r ? Math.round(r.height) : null, own: !!w && getComputedStyle(w).overflowY !== 'visible' && w.scrollHeight > w.clientHeight + 5 }; });
await ev(() => { const w = document.querySelector('#bkv2-host .t2-wrap'); if (w) w.scrollTop = 400; }); await settle(300);
const c0 = await W();
const frames = await ev(async () => { bookingV2Render(); const out = []; const t = performance.now();
  while (performance.now() - t < 700) { await new Promise((z) => requestAnimationFrame(z)); const w = document.querySelector('#bkv2-host .t2-wrap'), r = w.getBoundingClientRect(); out.push([Math.round(scrollY), Math.round(r.top), Math.round(r.height)].join(',')); }
  return [...new Set(out)]; });
const c1 = await W();
ok('4 Compact · table scrolled to ' + c0.st + ' · bookingV2Render() keeps it (' + c1.st + '), page stays at the top', c0.own && c0.st >= 300 && c1.st === c0.st && c1.y === 0, { c0, c1 });
ok('4 Compact · table top/height and page scroll do not move for 700 ms after a redraw', frames.length === 1, frames);

// 5 · Classic, not pinned (small window): the page keeps its scroll
await ev(() => { if (window.btcSet) btcSet('classic'); }); await settle(700);
await page.setViewportSize({ width: 1024, height: 768 }); await settle(800);
await ev(() => window.scrollTo(0, 500)); await settle(300);
const p0 = await ev(() => Math.round(scrollY));
await ev(() => bookingV2Render()); await settle(600);
const p1 = await ev(() => Math.round(scrollY));
ok('5 Classic · page at ' + p0 + ' · bookingV2Render() keeps it (' + p1 + ')', p0 > 100 && Math.abs(p1 - p0) <= 1, { p0, p1 });
await page.setViewportSize({ width: 1600, height: 1000 }); await settle(800);

// 6 · timing (median of 9): a redraw (with its layout), and ctBtPinFit alone when nothing changed
const timing = await ev(async () => {
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  const r = [], p = [];
  for (let i = 0; i < 9; i++) { const t = performance.now(); bookingV2Render(); void document.body.offsetHeight; r.push(performance.now() - t); await new Promise((z) => setTimeout(z, 400)); }
  for (let i = 0; i < 9; i++) { const t = performance.now(); ctBtPinFit(); p.push(performance.now() - t); await new Promise((z) => requestAnimationFrame(z)); }
  return { render: +med(r).toFixed(1), pinFitAlone: +med(p).toFixed(2) };
});
console.log('TIMING ' + JSON.stringify(timing));
ok('no page errors', errors.length === 0, errors);
console.log(fails.length ? `\n✖ ${fails.length} failed` : '\nall passed');
cleanup(); process.exit(fails.length ? 1 : 0);
