import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runtime } from './fe-harness.mjs';

// §readInLine (2026-12-26), allotment_v2/js/ops/00-ops-core.js · a read that stands in the write line is not a save.
function rt() {
  const timers = [];
  const r = runtime({ handlers: {}, globals: {
    AbortController,
    setTimeout: (fn, ms) => { const t = { fn, ms, on: true }; timers.push(t); return t; },
    clearTimeout: (t) => { if (t) t.on = false; },
  } });
  const sent = [];
  r.ctx.laOpsFetch = (path, opts) => {
    sent.push(opts.method + ' ' + path);
    if (path.indexOf('/hang') === 0) return new Promise((_, bad) => { if (opts.signal) opts.signal.addEventListener('abort', () => bad(Object.assign(new Error('aborted'), { name: 'AbortError' }))); });
    return Promise.resolve({ status: 200, ok: true, text: async () => '{"ok":true}' });
  };
  const fire = (ms) => timers.filter((t) => t.on && t.ms === ms).forEach((t) => { t.on = false; t.fn(); });
  return { ...r, timers, fire, sent };
}
const settle = async () => { for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r)); };

test('§readInLine: a read in the line is not counted as a save and sets no slow-save timer', async () => {
  const r = rt();
  r.O.queueRead(() => r.O.get('/hang')).catch(() => {});
  await settle();
  assert.deepEqual(r.sent, ['GET /hang']);
  assert.equal(r.O.pending(), 0);                                        // no badge, no reload warning
  assert.equal(r.timers.filter((t) => t.on && t.ms === 8000).length, 0); // nothing will say "ใช้เวลานานกว่าปกติ"
});

test('§readInLine: a read that never answers is given up after 20 s and the save behind it goes out', async () => {
  const r = rt();
  let readErr = null, saved = null;
  r.O.queueRead(() => r.O.get('/hang')).catch((e) => { readErr = e; });
  r.O.queue(() => r.O.post('/save', {})).then((j) => { saved = j; });
  await settle();
  assert.deepEqual(r.sent, ['GET /hang']);     // order kept: the save waits for the read in front of it
  assert.equal(r.O.pending(), 1);              // only the save is counted
  r.fire(20000);
  await settle();
  assert.equal(readErr && readErr.code, 'timeout');
  assert.deepEqual(r.sent, ['GET /hang', 'POST /save']);
  assert.deepEqual(JSON.parse(JSON.stringify(saved)), { ok: true });
  assert.equal(r.O.pending(), 0);
});

test('§readInLine: the read still waits for the save in front of it, and reads what follows', async () => {
  const r = rt();
  let got = null;
  r.O.queue(() => r.O.post('/hang-save', {})).catch(() => {});
  r.O.queueRead(() => r.O.get('/day')).then((j) => { got = j; });
  await settle();
  assert.deepEqual(r.sent, ['POST /hang-save']);
  r.fire(60000);
  await settle();
  assert.deepEqual(r.sent, ['POST /hang-save', 'GET /day']);
  assert.deepEqual(JSON.parse(JSON.stringify(got)), { ok: true });
});

test('§readInLine: a read in the line does not join a GET already out, and a GET outside the line keeps no limit', async () => {
  const r = rt();
  r.O.get('/hang').catch(() => {});                       // an ordinary read, no limit
  await settle();
  assert.equal(r.timers.filter((t) => t.on && t.ms === 20000).length, 0);
  r.O.queueRead(() => r.O.get('/hang')).catch(() => {});  // asks by itself, with the limit
  await settle();
  assert.deepEqual(r.sent, ['GET /hang', 'GET /hang']);
  assert.equal(r.timers.filter((t) => t.on && t.ms === 20000).length, 1);
});
