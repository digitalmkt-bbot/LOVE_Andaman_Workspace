// §agentCotIndependent · exercise the portal's real validation and request builder without live data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../../agent/agent.js', import.meta.url), 'utf8');
function portal(amount, on = true) {
  const inputs = new Map();
  const $ = id => {
    if (!inputs.has(id)) inputs.set(id, { value: '', checked: false });
    return inputs.get(id);
  };
  $('cot-on').checked = on;
  $('cot-amt').value = String(amount);
  $('cot-note').value = 'Guest collection';
  $('f-lead').value = 'Test Guest';
  $('f-nat').value = 'SE';
  $('g-en').checked = true;
  const ctx = vm.createContext({
    $, S: { route: { id: 'r1' }, date: '2030-01-02', mode: 'self', pax: { ad: 1 }, quote: { total: 2400 } },
    PAX: [{ key: 'ad' }], zone: () => null, paxTotal: () => 1, t: key => key,
  });
  for (const name of ['cotAmount', 'draft', 'missing']) {
    const start = source.indexOf('  function ' + name + '(');
    assert.ok(start >= 0, name);
    const end = source.indexOf('\n  }', start) + 4;
    vm.runInContext(source.slice(start, end), ctx);
  }
  return ctx;
}

test('COT below, equal to, or above net price remains valid and is sent unchanged', () => {
  for (const amount of [1200, 2400, 7400]) {
    const ctx = portal(amount);
    assert.equal(vm.runInContext('missing().length', ctx), 0);
    assert.equal(vm.runInContext('draft().cash_on_tour.amount', ctx), amount);
    assert.equal(vm.runInContext('S.quote.total', ctx), 2400);
    assert.equal(vm.runInContext('draft().cash_on_tour.note', ctx), 'Guest collection');
  }
});

test('invalid enabled COT still blocks submission; disabled COT is omitted', () => {
  for (const value of ['', 0, -1, 10.5, 'abc']) {
    assert.equal(vm.runInContext('missing()[0].text', portal(value)), 'm_cot');
  }
  const ctx = portal(7400, false);
  assert.equal(vm.runInContext('missing().length', ctx), 0);
  assert.equal(vm.runInContext('draft().cash_on_tour', ctx), undefined);
});

test('summary defers settlement to staff instead of calculating an agent balance', () => {
  assert.ok(!source.includes("sumRow('', 'cot_you'"));
  assert.ok(source.includes("t('cot_settlement')"));
  assert.ok(!source.includes('m_cot_over'));
});
