import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../../agent/agent.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../../agent/index.html', import.meta.url), 'utf8');

function portal(selected, other = '') {
  const inputs = new Map();
  const $ = id => {
    if (!inputs.has(id)) inputs.set(id, { value: '', checked: false });
    return inputs.get(id);
  };
  if (selected) $(selected).checked = true;
  $('g-other').value = other;
  $('f-lead').value = 'Test Guest';
  $('f-nat').value = 'SE';
  const ctx = vm.createContext({
    $, S: { route: { id: 'r1' }, date: '2030-01-02', mode: 'self', pax: { ad: 1 } },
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

test('all guide options share one native radio group; English is the default', () => {
  const radios = html.match(/<input type="radio" name="guide-language"[^>]*>/g);
  assert.equal(radios.length, 4);
  assert.equal(radios.filter(input => /\bchecked\b/.test(input)).length, 1);
  assert.match(radios[0], /id="g-en" checked/);
  assert.match(html, /<input id="g-other"[^>]* disabled>/);
});

test('each predefined choice sends only its language, ignoring stale Other text', () => {
  const flags = ['guide_english', 'guide_russian', 'guide_chinese'];
  ['g-en', 'g-ru', 'g-zh'].forEach((id, index) => {
    const ctx = portal(id, 'French');
    const body = vm.runInContext('draft()', ctx);
    flags.forEach((flag, i) => assert.equal(body[flag], i === index));
    assert.equal(body.guide_other_lang, undefined);
    assert.equal(vm.runInContext('missing().length', ctx), 0);
  });
});

test('Other requires a nonblank language; unselected text is not a choice', () => {
  for (const [selected, value] of [['g-other-on', '  '], [null, 'French']]) {
    assert.equal(vm.runInContext('missing()[0].text', portal(selected, value)), 'm_guide');
  }
  const ctx = portal('g-other-on', ' French ');
  const body = vm.runInContext('draft()', ctx);
  assert.equal(body.guide_other_lang, 'French');
  assert.equal(body.guide_english || body.guide_russian || body.guide_chinese, false);
  assert.equal(vm.runInContext('missing().length', ctx), 0);
});
