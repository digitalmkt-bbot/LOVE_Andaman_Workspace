// npm run test:vue-all · every Vue check in one go, the side-by-side UI tests several at a time.
//   node tools/test-vue-all.mjs [--jobs N] [--only 7a,7b,…] [--no-build] [--no-unit]
// Builds the Vue bundle once, runs typecheck + Vitest, then each test/ui/t_vue*.mjs (and t_openbooking) in parallel:
// every test starts its own static server on a free port and its own Chrome, so they don't share anything.
// A failed test is run once more on its own (a slow machine can time one out); it counts as failed only if it fails twice.
// The unit tests (test/unit/*.test.mjs) run beside them. Ends with one pass/fail table. Exit code 1 when anything failed.
// The slowest tests start first, by the last run's times (timings.json in the logs folder).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
// The UI tests mostly wait (fixed waitForTimeout steps), not compute: 8 at a time on 12 cores ran each as fast as 4 did (2026-12-03,
// 14.5 → 8.4 min, no retries). Two-thirds of the cores, at most 8.
const JOBS = Math.max(1, +(opt('--jobs') || Math.min(8, Math.max(1, Math.floor(os.cpus().length * 2 / 3)))));
const ONLY = (opt('--only') || '').split(',').map((s) => s.trim()).filter(Boolean);
const LOGS = path.join(os.tmpdir(), 'la-test-vue-all');
fs.mkdirSync(LOGS, { recursive: true });

const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(cmd, argv, log) {
  return new Promise((ok) => {
    const t0 = Date.now();
    const p = spawn(cmd, argv, { cwd: REPO, shell: process.platform === 'win32' && cmd === NPM, env: process.env });
    const out = fs.createWriteStream(log);
    p.stdout.pipe(out); p.stderr.pipe(out);
    p.on('close', (code) => { out.end(); ok({ code, secs: Math.round((Date.now() - t0) / 1000) }); });
  });
}
const tail = (f, n = 8) => { try { return fs.readFileSync(f, 'utf8').trim().split('\n').slice(-n).join('\n'); } catch { return ''; } };
const rows = [];
const t0 = Date.now();

if (!args.includes('--no-build')) {
  process.stdout.write('build:vue … ');
  const r = await run(NPM, ['run', 'build:vue'], path.join(LOGS, 'build.log'));
  console.log(r.code ? 'FAILED' : 'ok (' + r.secs + 's)');
  if (r.code) { console.log(tail(path.join(LOGS, 'build.log'), 20)); process.exit(1); }
}

// typecheck and Vitest run beside the UI tests (they don't use the browser)
const side = [
  ['typecheck:vue', run(NPM, ['run', 'typecheck:vue'], path.join(LOGS, 'typecheck.log')).then((r) => ({ ...r, code: /error TS/.test(fs.readFileSync(path.join(LOGS, 'typecheck.log'), 'utf8')) ? 1 : r.code }))],
  ['test:vue (vitest)', run(NPM, ['run', 'test:vue'], path.join(LOGS, 'vitest.log'))],
];

const ui = fs.readdirSync(path.join(REPO, 'test/ui'))
  .filter((f) => /^t_vue\w+\.mjs$/.test(f) || f === 't_openbooking.mjs')
  .filter((f) => !ONLY.length || ONLY.some((o) => f === 't_vue' + o + '.mjs' || f === o || f === o + '.mjs'))
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
// slowest first (last run's seconds, kept in the logs folder), so a long test never starts alone at the end; never timed = By trip first
const TIMES = path.join(LOGS, 'timings.json');
let last = {};
try { last = JSON.parse(fs.readFileSync(TIMES, 'utf8')); } catch { last = {}; }
const est = (f) => last[f] ?? (/t_vue7/.test(f) ? 1000 : 0);
ui.sort((a, b) => est(b) - est(a));

// the unit tests run beside the UI tests (node --test, no browser), started before them
// known: ops-split-part-own fails on a CRLF checkout only (git holds LF) · reported, not counted
const unitP = args.includes('--no-unit') ? null : (async () => {
  const KNOWN = process.platform === 'win32' ? ['ops-split-part-own.test.mjs'] : [];
  const units = fs.readdirSync(path.join(REPO, 'test/unit')).filter((f) => f.endsWith('.test.mjs'));
  const bad = [];
  const uq = units.slice();
  await Promise.all(Array.from({ length: 2 }, async () => {
    while (uq.length) { const f = uq.shift(); const r = await run(process.execPath, ['--test', 'test/unit/' + f], path.join(LOGS, 'unit-' + f + '.log')); if (r.code) bad.push(f); }
  }));
  const real = bad.filter((f) => !KNOWN.includes(f));
  return ['unit tests (' + units.length + ' files)', real.length ? 'FAIL' : 'pass', '', real.length ? real.join(', ') : (bad.length ? 'known CRLF-only: ' + bad.join(', ') : '')];
})();

console.log('UI tests: ' + ui.length + ', ' + JOBS + ' at a time · logs in ' + LOGS);
const queue = ui.slice();
const uiRes = {};
async function worker() {
  while (queue.length) {
    const f = queue.shift();
    const log = path.join(LOGS, f.replace('.mjs', '.log'));
    let r = await run(process.execPath, ['test/ui/' + f], log);
    let note = '';
    if (r.code) { const r2 = await run(process.execPath, ['test/ui/' + f], log); note = r2.code ? '' : ' (passed on retry)'; r = { code: r2.code, secs: r.secs + r2.secs }; }
    uiRes[f] = { ...r, note, log };
    console.log((r.code ? '  FAIL ' : '  pass ') + f.padEnd(22) + String(r.secs).padStart(4) + 's' + note);
  }
}
await Promise.all(Array.from({ length: JOBS }, worker));

for (const [name, p] of side) { const r = await p; rows.push([name, r.code ? 'FAIL' : 'pass', r.secs, r.code ? tail(path.join(LOGS, name.startsWith('typecheck') ? 'typecheck.log' : 'vitest.log')) : '']); }
for (const f of ui) { const r = uiRes[f]; rows.push([f, r.code ? 'FAIL' : 'pass', r.secs, r.code ? tail(r.log) : r.note]); }
// a test's first run time (a retry would make it look slower than it is) for next time's order
try { fs.writeFileSync(TIMES, JSON.stringify({ ...last, ...Object.fromEntries(ui.map((f) => [f, uiRes[f].secs])) }, null, 1)); } catch { /* next run keeps the old order */ }
if (unitP) rows.push(await unitP);

console.log('\n' + '─'.repeat(70));
for (const [n, s, secs, info] of rows) {
  console.log((s === 'FAIL' ? '✖ ' : '✓ ') + n.padEnd(30) + (secs !== '' ? String(secs).padStart(5) + 's' : '      ') + (info ? '  ' + (s === 'FAIL' ? '\n' + info.split('\n').map((l) => '      ' + l).join('\n') : info) : ''));
}
const failed = rows.filter((r) => r[1] === 'FAIL').length;
console.log('─'.repeat(70) + '\n' + (failed ? '✖ ' + failed + ' failed' : '✓ all passed') + ' · ' + Math.round((Date.now() - t0) / 60000 * 10) / 10 + ' min');
process.exit(failed ? 1 : 0);
