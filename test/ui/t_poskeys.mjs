// t_poskeys · the POS Keys screen against a REAL operation-backend (in-process store) · js/ops/47-ops-pos-keys.js
//
//   node test/ui/t_poskeys.mjs     (needs an operation_backend checkout with the POS counters, migration 756:
//                                    OPS_BACKEND_DIR, default D:/projects/operation-backend, with its node_modules)
//
// Clicks through the screen as an admin and checks both sides: what the page shows, and what the server holds
// (asked directly). Then calls the API with the key the page made, as the POS system would.
//
//   [1] counter   add → POST /v1/pos-counters, code upper-cased, its agent
//   [2] key       create → POST /v1/service-keys {service: pos}; the key is shown once, and it works
//   [3] change    move the counter to another agent → PATCH
//   [4] off       turn the counter off → the POS is refused for it (403 counter_off)
//   [5] revoke    revoke the key → the POS is refused (401)
import { serve } from './_harness.mjs';
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OPS_DIR = process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend';
const PROD = /https:\/\/operationbackend-production\.up\.railway\.app/;

const backend = spawn(process.execPath, ['--import', 'tsx', path.join(HERE, '../helpers/ops-backend-local.mjs')], { cwd: OPS_DIR, stdio: ['ignore', 'pipe', 'pipe'] });
let backendLog = '';
const opsPort = await new Promise((ok, bad) => {
  const t = setTimeout(() => bad(new Error('backend did not start:\n' + backendLog)), 30000);
  backend.on('error', (err) => { clearTimeout(t); bad(err); });
  backend.on('exit', (code) => { if (code) { clearTimeout(t); bad(new Error(`backend exited with code ${code}:\n${backendLog}`)); } });
  backend.stdout.on('data', (b) => { backendLog += b; const m = /OPS_LISTENING (\d+)/.exec(backendLog); if (m){ clearTimeout(t); ok(+m[1]); } });
  backend.stderr.on('data', (b) => { backendLog += b; });
});
const OPS = `http://127.0.0.1:${opsPort}`;
const token = (await (await fetch(OPS + '/v1/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'tester', password: 'pw' }) })).json()).access_token;
const api = async (p, init = {}) => {
  const r = await fetch(OPS + p, { ...init, headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json', ...(init.headers || {}) } });
  return r.status === 204 ? null : r.json();
};
/** A call as the POS system makes it: its key and its counter, no login. */
const asPos = (key, counter) => fetch(OPS + '/v1/availability?route_id=r5&date=2030-01-04', { headers: { 'x-api-key': key, 'x-pos-counter': counter } })
  .then(async (r) => ({ status: r.status, code: (await r.json().catch(() => ({}))).code }));

const { srv, port } = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
const cleanup = () => { try { backend.kill(); } catch (_) {} try { srv.close(); } catch (_) {} try { browser.close(); } catch (_) {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.addInitScript((t) => { try { sessionStorage.setItem('la_ops_token', t); } catch (_) {} }, token);
const refusals = [];
await ctx.route(PROD, async (route) => {
  const req = route.request(), u = new URL(req.url());
  const hd = req.headers(), fwd = {};
  for (const k of ['authorization', 'content-type', 'if-match']) if (hd[k]) fwd[k] = hd[k];
  const r = await fetch(OPS + u.pathname + u.search, { method: req.method(), headers: fwd, body: ['GET', 'HEAD'].includes(req.method()) ? undefined : (req.postData() || undefined) });
  const buf = r.status === 204 ? Buffer.alloc(0) : Buffer.from(await r.arrayBuffer());
  if (r.status >= 400) refusals.push(req.method() + ' ' + u.pathname + ' → ' + r.status + ' ' + buf.toString().slice(0, 200));
  await route.fulfill({ status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'access-control-allow-origin': '*' }, body: buf });
});
const page = await ctx.newPage();
const errors = [], dialogs = [];
const NOISE = /Failed to load resource|\/allotment_v2\/assets\//;
page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.stack || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !NOISE.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
page.on('dialog', (d) => { dialogs.push(d.type() + ': ' + d.message().slice(0, 160)); d.accept(); });

const fails = [];
const ok = (name, cond, got) => { console.log((cond ? '  ✓ ' : '  ✖ ') + name + (cond ? '' : '  → ' + (JSON.stringify(got) || '').slice(0, 400))); if (!cond) fails.push(name); };
const settle = (ms = 700) => page.waitForTimeout(ms);
const idle = () => page.evaluate(() => window.laOps.queue(() => null));
const host = () => page.locator('#poskeys-host');

await page.goto(`http://127.0.0.1:${port}/allotment_v2.html#/booking`);
await page.waitForFunction(() => window.laOps && window.laOps.state.loaded, null, { timeout: 30000 });
await settle(800);
await page.click('.nav-item[data-view="pos-keys"]');
await page.waitForSelector('#pc-code', { timeout: 15000 });
await settle();

console.log('\n[1] counter');
ok('the screen shows its three parts', (await host().innerText()).includes('1 · API key') && (await host().innerText()).includes('2 · Counters') && (await host().innerText()).includes('X-Pos-Counter'));
await page.fill('#pc-code', 'panwa-1');
await page.selectOption('#pc-agent', 'a01');
await page.fill('#pc-name', 'Panwa counter 1');
await page.click('button:has-text("Add counter")');
await idle(); await settle();
let counters = (await api('/v1/pos-counters')).counters;
ok('server holds PANWA-1 → a01', counters.length === 1 && counters[0].code === 'PANWA-1' && counters[0].agent_id === 'a01' && counters[0].name === 'Panwa counter 1', counters);
ok('the row shows the code and the agent', (await host().innerText()).includes('PANWA-1') && (await host().innerText()).includes('Sun Tour'));

console.log('\n[2] key');
await page.fill('#pk-name', 'POS system');
await page.click('button:has-text("Create key")');
await idle(); await settle();
const shown = await host().innerText();
const key = (/lsk_[A-Za-z0-9_-]{20,}/.exec(shown) || [])[0];
ok('the new key is shown once, in full', !!key, shown.slice(0, 300));
const keys = (await api('/v1/service-keys')).keys.filter((k) => k.service === 'pos');
ok('server holds one pos key, active', keys.length === 1 && keys[0].active && keys[0].name === 'POS system', keys);
ok('the key works for the counter', (await asPos(key, 'PANWA-1')).status === 200);
await page.click('button:has-text("Done, I copied it")'); await settle(300);
ok('after Done the key is gone from the page', !(await host().innerText()).includes(key));
ok('the list shows its prefix only', (await host().innerText()).includes(keys[0].key_prefix + '…'));

console.log('\n[3] change');
await page.click('#poskeys-host td[data-code="PANWA-1"] button:has-text("Change")');
await settle(300);
await page.selectOption('#pc-edit-agent', 'a_b2c');
await page.fill('#pc-edit-name', 'Panwa counter one');
await page.click('#poskeys-host td[data-code="PANWA-1"] button:has-text("Save")');
await idle(); await settle();
counters = (await api('/v1/pos-counters')).counters;
ok('server: the counter moved and was renamed', counters[0].agent_id === 'a_b2c' && counters[0].name === 'Panwa counter one', counters[0]);
ok('the move asked first', dialogs.some((d) => d.includes('Move PANWA-1')), dialogs);

console.log('\n[4] off');
await page.click('#poskeys-host td[data-code="PANWA-1"] button:has-text("Turn off")');
await idle(); await settle();
counters = (await api('/v1/pos-counters')).counters;
ok('server: the counter is off', counters[0].active === false, counters[0]);
ok('the POS is refused for it', (await asPos(key, 'PANWA-1')).code === 'counter_off');
const row = () => page.locator('#poskeys-host td[data-code="PANWA-1"]').count();
ok('a turned-off counter is hidden until asked for', (await row()) === 0);
await page.check('#poskeys-host input[type="checkbox"]'); await settle(300);
ok('"Show turned off" shows it', (await row()) === 1);
await page.click('#poskeys-host td[data-code="PANWA-1"] button:has-text("Turn on")');
await idle(); await settle();
ok('turned on again', (await api('/v1/pos-counters')).counters[0].active === true);

console.log('\n[5] revoke');
await page.click('#poskeys-host button:has-text("Revoke")');
await idle(); await settle();
ok('server: the key is revoked', (await api('/v1/service-keys')).keys.find((k) => k.service === 'pos').active === false);
ok('the POS is refused with it', (await asPos(key, 'PANWA-1')).status === 401);

if (process.env.POSKEYS_SHOT) await page.screenshot({ path: process.env.POSKEYS_SHOT, fullPage: false });
ok('no page errors', errors.length === 0, errors);
ok('the app was refused nothing', refusals.length === 0, refusals);
console.log(fails.length ? `\n✖ ${fails.length} failed` : '\n✓ all passed');
cleanup();
process.exit(fails.length ? 1 : 0);
