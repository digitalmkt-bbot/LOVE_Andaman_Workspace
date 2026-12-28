// B35 · an agent whose VAT mode was never set reads as '' in the browser, as in legacy (blank
// sb_agents.vatmode). Totals still treat it as no VAT (legacy `a.vatMode||'none'`); Travel Summary's
// "⚠ N agent ยังไม่ได้ตั้งโหมด" and the Agents page VAT-gap filter flag it. The server now answers
// vat_mode: null for it; before, both mappers turned null into 'none' and the warning could never show.
//   node --test test/unit/ops-agent-vatmode.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const CATALOGUE = fs.readFileSync('allotment_v2/js/ops/10-ops-catalogue.js', 'utf8');
const AGENTS = fs.readFileSync('allotment_v2/js/ops/16-ops-agents.js', 'utf8');

function base() {
  const ctx = { console: { log() {}, warn() {} }, Promise, Array, Object, Error, String, Number, JSON, Set, Map, Math, Date, RegExp, encodeURIComponent, setTimeout };
  ctx.window = ctx;
  return ctx;
}

test('catalogue summary/detail: null vat_mode stays blank, a set mode is kept', () => {
  const ctx = base();
  ctx.laOps = { enabled: () => true, get: () => Promise.resolve({}), onWrite() {}, wrote() {} };
  vm.createContext(ctx); vm.runInContext(CATALOGUE, ctx);
  const map = ctx.laOps.catalogue.mapAgentDetail;
  assert.equal(map({ id: 'a1', name: 'Never set', vat_mode: null }).vatMode, '');
  assert.equal(map({ id: 'a2', name: 'Excl', vat_mode: 'exclude' }).vatMode, 'exclude');
  assert.equal(map({ id: 'a3', name: 'None', vat_mode: 'none' }).vatMode, 'none');
});

test('agent detail read: null vat_mode stays blank on SB_AGENTS', async () => {
  const ctx = base();
  ctx.SB_AGENTS = [{ id: 'a1', name: 'Old', vatMode: 'none' }];
  ctx.agRenderDetail = () => {};
  ctx.laOps = {
    enabled: () => true,
    get: (p) => Promise.resolve(/activity$/.test(p) ? { activity: [] } : { id: 'a1', name: 'Never set', active: true, vat_mode: null }),
    call: () => Promise.reject(new Error('no write expected')), queue: (fn) => fn(), wrote() {}, fail() {}, onWrite() {},
  };
  vm.createContext(ctx); vm.runInContext(AGENTS, ctx);
  await ctx.agRenderDetail('a1');
  assert.equal(ctx.SB_AGENTS[0].vatMode, '', 'the stale local "none" is replaced by the server\'s never-set');
});

// §progVat · VAT per programme: read on the list and the detail, and a save sends only what changed.
test('programme VAT: the list and the detail put it on programPeriods; blank = as the agent', () => {
  const ctx = base();
  ctx.laOps = { enabled: () => true, get: () => Promise.resolve({}), onWrite() {}, wrote() {} };
  vm.createContext(ctx); vm.runInContext(CATALOGUE, ctx);
  const modes = (a) => JSON.stringify(a.programPeriods.map((p) => [p.routeId, p.vatMode]));
  assert.equal(modes(ctx.laOps.catalogue.mapAgentDetail({ id: 'a1', name: 'A', vat_mode: 'include', programs: [{ route_id: 'r1', vat_mode: null }, { route_id: 'r2', vat_mode: 'exclude' }] })), '[["r1",""],["r2","exclude"]]');
  assert.equal(modes(ctx.laOps.catalogue.mapAgentDetail({ id: 'a1', name: 'A', program_route_ids: ['r1', 'r2'], program_vat: { r2: 'none' } })), '[["r1",""],["r2","none"]]');
});

test('programme VAT: saving Payment sends only the programmes changed, null = back to the agent; nothing changed sends none', async () => {
  const ctx = base(); const sent = [];
  ctx.SB_AGENTS = [{ id: 'a1', name: 'A', vatMode: 'include', programPeriods: [{ routeId: 'r1', vatMode: '' }, { routeId: 'r2', vatMode: 'exclude' }, { routeId: 'r3', vatMode: 'none' }] }];
  ctx.agRenderDetail = () => {}; ctx.agEditSave = () => { throw new Error('legacy save'); };
  ctx.laOps = {
    enabled: () => true, get: () => Promise.resolve({ activity: [] }), queue: (fn) => fn(), wrote() {}, fail(m, e) { throw e; }, onWrite() {},
    call: (m, p, body) => { sent.push(JSON.parse(JSON.stringify([m, p, body]))); return Promise.resolve({ id: 'a1', name: 'A', vat_mode: 'include', programs: [] }); },
  };
  vm.createContext(ctx); vm.runInContext('var _agEditSection="profile", _agEditAgentId="a1", _agEditDraft=null;', ctx); vm.runInContext(AGENTS, ctx);
  const save = async (progVat) => { ctx.SB_AGENTS[0].programPeriods = [{ routeId: 'r1', vatMode: '' }, { routeId: 'r2', vatMode: 'exclude' }, { routeId: 'r3', vatMode: 'none' }]; ctx.draft = { payType: 'invoice', vatMode: 'include', progVat }; vm.runInContext('_agEditDraft=draft', ctx); await ctx.agEditSave(); return sent.pop(); };
  assert.deepEqual((await save({ r1: 'exclude', r3: 'none' }))[2].program_vat, { r1: 'exclude', r2: null });
  assert.equal('program_vat' in (await save({ r2: 'exclude', r3: 'none' }))[2], false);
});
