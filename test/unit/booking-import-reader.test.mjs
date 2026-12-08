import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source = readFileSync(new URL('../../allotment_v2/js/ops/42-ops-booking-import.js', import.meta.url), 'utf8');

test('AI reader offers Mistral and sends the selection through the backend adapter', async () => {
  let mounted = false, sent;
  const controls = {
    '#bkimp-ai-agent': { value: '' },
    '#bkimp-ai-reader': { value: 'default' },
    '#bkimp-ai-file': { files: [{ name: 'handwriting.png', size: 8 }] },
    '#bkimp-ai-consent': { checked: true },
    '[data-close]': {}, '[data-extract]': {}, '[data-clear]': {},
  };
  const status = {
    classList: { toggle() {} }, style: {}, setAttribute() {}, insertAdjacentHTML() {},
  };
  const dialog = {
    style: {}, setAttribute() {}, addEventListener() {}, showModal() {},
    querySelector: (selector) => controls[selector],
    querySelectorAll: () => Object.values(controls),
  };
  const document = {
    getElementById: (id) => id === 'bkimp-ai' && mounted ? dialog : id === 'bkimp-ai-status' ? status : null,
    createElement: () => dialog,
    body: { appendChild() { mounted = true; } },
  };
  const window = {
    laOps: {
      enabled: () => true,
      async post(path, body) {
        sent = { path, body };
        throw new Error('Stop after capturing the request');
      },
    },
  };
  class FileReader {
    readAsDataURL() { this.result = 'data:image/png;base64,aGVsbG8='; this.onload(); }
  }
  vm.runInNewContext(source, { window, document, FileReader, confirm: () => true });
  window.bkImpAIStart();
  assert.match(dialog.innerHTML, /value="mistral">Mistral Medium 3.5/);
  assert.equal(controls['#bkimp-ai-reader'].value, 'default');
  controls['#bkimp-ai-reader'].value = 'mistral';
  await controls['[data-extract]'].onclick();
  assert.equal(sent.path, '/v1/booking-import/extract');
  assert.equal(sent.body.reader_model, 'mistral');
  assert.equal(sent.body.document.data_b64, 'aGVsbG8=');
  assert.ok(Object.values(controls).every((control) => !control.disabled));
});
