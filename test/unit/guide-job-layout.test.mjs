import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app = fs.readFileSync('allotment_v2/js/08-app.js', 'utf8').replace(/\r\n/g, '\n');
const match = /\nfunction pckGuideJobSheet\(([\s\S]*?)\n}\n/.exec(app);
assert.ok(match);

function render(rows, guides = []) {
  const ctx = {
    ckEsc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'),
    pckTripStats: () => ({
      real: { all: 2, ad: 2, chd: 0, inf: 0, foc: 0 },
      lang: {}, meal: {}, lost: 0
    }),
    pjGuidesFull: () => guides,
    pjCrewOf: () => null,
    pckGuideBadge: langs => langs.join('/'),
    pckGuideLangs: b => (b.lang === '' ? [] : [b.lang || 'EN']),
    pckGjLangs: b => { const a = (b.lang === '' ? [] : [b.lang || 'EN']); return (!a.length && b.leadNationality === 'TH') ? ['TH'] : a; },   // same rule as the app (§gjThai)
    pckJobService: r => r.b.services || [],
    pckJobNote: b => b.notes || [],
    ckPaxBreak: () => ({ ad: 2 }),
    pckJobNames: b => ({ lead: b.leadPax, ex: [] }),
    pckJobDrop: () => null,
    pckPartLines: () => null,
    ckGroupVanId: r => r.vanId || '',
    pckVanName: v => v,
    pckVanHeadHtml: () => 'Van',
    pckVanCellHtml: () => 'Van',
    pckGjJoinEn: h => h,
    pckVanJoinHtml: () => '',
    ckVanGroupSplit: () => ({ n: 0 })
  };
  vm.createContext(ctx);
  vm.runInContext(`function pckGuideJobSheet(${match[1]}\n}`, ctx);
  return ctx.pckGuideJobSheet('boat1', '2026-12-11', rows, null);
}

const row = (id, overrides = {}) => ({
  b: { id, leadPax: 'Guest', hotelName: 'Wyndham Grand Kalim Bay', ...overrides.b },
  t: { routeId: 'r10', pax: {} }, O: {}, arr: 'OWN',
  ...Object.fromEntries(Object.entries(overrides).filter(([k]) => k !== 'b'))
});

function checkGrid(html, expected) {
  const table = html.split('<div class="tw"><table>')[1];
  assert.ok(table);
  const head = table.split('</thead>')[0];
  assert.equal([...head.matchAll(/<th(?:\s|>)/g)].length, expected);
  const spans = [...table.matchAll(/colspan="(\d+)"/g)].map(m => Number(m[1]));
  assert.ok(spans.length);
  assert.ok(spans.every(n => n === expected), `Group spans ${spans} must match ${expected} columns`);
  // §gjLayer: the van cell spans the rows of its van, so only a row that carries one has every column
  let rowsSeen = 0;
  for (const match of table.matchAll(/<tr class="in[^"]*">([\s\S]*?)<\/tr>/g)) {
    rowsSeen++;
    const own = /<td class="vcell/.test(match[1]) ? 0 : 1;
    assert.equal([...match[1].matchAll(/<td(?:\s|>)/g)].length, expected - own);
  }
  assert.ok(rowsSeen);
  return head;
}

test('short notes keep their compact column without a phantom column after Note', () => {
  const html = render([row('one', { b: { notes: [{ t: 'ศาลา 2' }] } })]);
  assert.match(checkGrid(html, 13), /class="nt">NOTE/);
  assert.ok(html.includes('ศาลา 2'));
});

test('uniform guide language collapses the language column and group span together', () => {
  checkGrid(render(Array.from({ length: 6 }, (_, i) => row(String(i)))), 12);
});

test('shared notes and van groups span only the visible columns', () => {
  const notes = [{ t: 'Please bring your original identification document for this trip.' }];
  const html = render([
    row('one', { vanId: 'van1', b: { notes } }),
    row('two', { vanId: 'van1', b: { notes, lang: 'RU' } })
  ]);
  checkGrid(html, 13);
  assert.match(html, /class="cnrow"/);
});

test('long unique notes retain flexible width and all text', () => {
  const text = 'Please bring your original identification document and contact the guide before departure.';
  const html = render([row('one', { b: { notes: [{ t: text }] } })]);
  assert.match(checkGrid(html, 13), /class="nt">NOTE/);
  assert.ok(html.includes(text));
});

test('overnight return groups and third-language guide groups match the grid', () => {
  const guides = [{ guide: true, name: 'Guide', langs: ['RU'] }];
  checkGrid(render([row('one', { _ovnBack: true })], guides), 13);
});

test('content-sized service layout still wraps unbroken map links in Note', () => {
  const cssMatch = /\nfunction pckGuideJobCss\(([\s\S]*?)\n}\n/.exec(app);
  assert.ok(cssMatch);
  const ctx = vm.createContext({});
  vm.runInContext(`function pckGuideJobCss(${cssMatch[1]}\n}`, ctx);
  const css = ctx.pckGuideJobCss();
  assert.match(css, /\.tw > table\{table-layout:auto\}/);
  assert.match(css, /\.svcc\{white-space:nowrap\}/);
  assert.match(css, /\.svc\{[^}]*width:max-content;max-width:50mm[^}]*white-space:normal;overflow-wrap:anywhere/);
  assert.match(css, /\.nt\{[^}]*white-space:normal;overflow-wrap:anywhere/);
  const link = 'https://www.google.com/maps/search/' + 'Chardonnay%20NaiHarn%20'.repeat(15);
  const html = render([row('one', { b: { notes: [{ t: link }] } })]);
  assert.match(checkGrid(html, 13), /class="nt">NOTE/);
  assert.ok(html.includes(link));
});

test('service column fits badges rather than fixing their width to ten percent', () => {
  const html = render([row('one', { b: { services: [
    { t: 'Longtail Charter · 1 boat' }, { t: 'International Park Fee' }
  ] } })]);
  const head = checkGrid(html, 13);
  assert.match(head, /<th class="svcc">SERVICE<\/th>/);
  assert.match(html, /<td class="svcc"><span class="svc">Longtail Charter · 1 boat<\/span><br><span class="svc">International Park Fee<\/span><\/td>/);
});

test('the guide job sheet window can be closed on a phone and the button never prints (§shClose)', () => {
  const grab = name => { const m = new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n}\\n`).exec(app); assert.ok(m, name); return m[0]; };
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(grab('shCloseCss') + grab('shCloseHtml'), ctx);
  const css = ctx.shCloseCss(), html = ctx.shCloseHtml('https://x.test/app?back=1#/a</script>');
  assert.match(css, /pointer:coarse\)\{#shx\{display:block\}/);
  assert.match(css, /@media print\{#shx\{display:none!important\}\}/);
  assert.match(html, /window\.close\(\)/);
  assert.equal(html.split('</script>').length, 2, 'the return address must not end the script early');
  const print = app.slice(app.indexOf('\nfunction pckGuideJobOrder('));
  assert.ok(print.indexOf('shCloseHtml(') > 0 && print.indexOf('shCloseHtml(') < print.indexOf('\n}\n'));
});

test('each van is one box: van cell in front of the voucher, room and zone in their own column (§gjLayer)', () => {
  const html = render([
    row('one', { vanId: 'van1', arr: 'PK', b: { roomNo: '418', pickupArea: 'Bang Sak' } }),
    row('two', { vanId: 'van1', arr: 'PK', b: { lang: 'RU' } }),
    row('three', {})
  ]);
  const table = html.split('<div class="tw"><table>')[1];
  assert.match(table, /<th class="vch">VAN &middot; DRIVER<\/th><th style="width:18px">&#10003;<\/th><th style="width:10%">VOUCHER<\/th>/);
  assert.match(table, /<tr class="in first"><td class="vcell" rowspan="2">Van<\/td><td><span class="ck">/);
  assert.equal([...table.matchAll(/<tr class="spc">/g)].length, 2, 'one closing gap per van box');
  assert.match(table, /<td class="rz"><span class="rm">418<\/span><span class="ar">Bang Sak<\/span><\/td>/);
  assert.match(table, /OWN TRANSPORT/);
  assert.doesNotMatch(table, /<tr class="grp">/);
  assert.match(html, /<div class="jt1">GUIDE JOB ORDER<\/div>/);
  assert.match(html, /<div class="stl">TOTAL<\/div><div class="stv"><b class="stbig">2<\/b> pax/);
});
