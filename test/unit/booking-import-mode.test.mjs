import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../../allotment_v2/js/08-app.js', import.meta.url), 'utf8');
const start = source.indexOf('function bkImpStart(){');
const end = source.indexOf('function bkImpClose()', start);

function harness({ allowed = true, limited = false, excel = true } = {}) {
  let modal = null, fileClicks = 0, restored = 0;
  const opener = { isConnected: true, focus() { restored++; } };
  const controls = {
    '[data-close]': {},
    '[data-classic]': { focus() {} },
    '[data-ai]': {},
  };
  const document = {
    activeElement: opener,
    getElementById() { return modal; },
    body: { appendChild(node) { modal = node; } },
    createElement(tag) {
      if (tag === 'input') return { click() { fileClicks++; } };
      const listeners = {};
      return {
        style: {}, setAttribute() {}, focus() {},
        addEventListener(name, fn) { listeners[name] = fn; },
        querySelector(selector) { return controls[selector]; },
        showModal() { this.open = true; },
        close() { this.open = false; listeners.close(); },
        remove() { modal = null; },
      };
    },
  };
  const context = vm.createContext({
    document, window: { laGuardEdit: () => allowed },
    bkLimProg: () => limited,
    ...(excel ? { XLSX: {} } : {}),
    alert() { throw new Error('Unexpected alert'); },
  });
  vm.runInContext(source.slice(start, end), context);
  return { context, controls, modal: () => modal, clicks: () => fileClicks, restored: () => restored };
}

test('Import opens the chooser without opening a file picker', () => {
  const h = harness({ excel: false });
  h.context.bkImpStart();
  assert.equal(h.modal().open, true);
  assert.match(h.modal().innerHTML, /Classic mode/);
  assert.match(h.modal().innerHTML, /data-ai.*AI mode &middot; Alpha/);
  assert.equal(h.clicks(), 0);
  const modal = h.modal();
  h.context.bkImpStart();
  assert.equal(h.modal(), modal);
});

test('Classic closes the chooser and opens the existing Excel file picker', () => {
  const h = harness();
  h.context.bkImpStart();
  h.controls['[data-classic]'].onclick();
  assert.equal(h.modal(), null);
  assert.equal(h.clicks(), 1);
});

test('AI closes the chooser and opens the AI importer, not the Excel picker', () => {
  const h = harness();
  let opened = 0;
  h.context.window.bkImpAIStart = () => { opened++; };
  h.context.bkImpStart();
  h.controls['[data-ai]'].onclick();
  assert.equal(h.modal(), null);
  assert.equal(h.clicks(), 0);
  assert.equal(opened, 1);
});

test('Closing restores focus without starting an import', () => {
  const h = harness();
  h.context.bkImpStart();
  h.controls['[data-close]'].onclick();
  assert.equal(h.modal(), null);
  assert.equal(h.clicks(), 0);
  assert.equal(h.restored(), 1);
});

test('Permission and programme restrictions still block both entry points', () => {
  for (const options of [{ allowed: false }, { limited: true }]) {
    const h = harness(options);
    h.context.bkImpStart();
    h.context.bkImpClassicStart();
    assert.equal(h.modal(), null);
    assert.equal(h.clicks(), 0);
  }
});
