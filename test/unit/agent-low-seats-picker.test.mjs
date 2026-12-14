import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { test } from 'node:test';

const source = readFileSync(new URL('../../agent/agent.js', import.meta.url), 'utf8');
const date = '2030-01-02';
const today = '2030-01-01';

function portal(seats, more = false, view = 'month', bookable = true) {
  const ctx = vm.createContext({
    S: { days: { [date]: { seats, more, bookable } }, view, date: null, anchor: today, route: { name: 'Trip' } },
    bkkToday: () => today, t: (key, n) => n === undefined ? key : `${key}:${n}`,
    parseD: ds => new Date(`${ds}T12:00:00`), esc: String, fmtDate: String, locale: () => 'en',
    IC: {}, renderCal() {}, renderSummary() {}, requote() {},
    lowSeatHours: () => true,
  });
  for (const name of ['dayState', 'lowSeats', 'pickDate', 'chipOf', 'tile', 'dayCard']) {
    const start = source.indexOf('  function ' + name + '(');
    const end = source.indexOf('\n  }', start) + 4;
    // lowSeats is intentionally a single-line helper.
    vm.runInContext(name === 'lowSeats' ? source.slice(start, source.indexOf('\n', start)) : source.slice(start, end), ctx);
  }
  vm.runInContext(source.match(/  var isOpen = .*;/)[0], ctx);
  return ctx;
}

for (const view of ['month', 'week', 'day', 'range']) {
  test(`${view}: 0–5 remaining seats are disabled and cannot be selected`, () => {
    for (const seats of [0, 1, 4, 5]) {
      const ctx = portal(seats, false, view);
      for (const render of ['tile', 'dayCard']) {
        const html = vm.runInContext(`${render}('${date}', false, '${today}', false)`, ctx);
        assert.match(html, /disabled aria-disabled="true"/);
        assert.match(html, /class="[^"]*\blow\b/);
        assert.match(html, new RegExp(`>${render === 'tile' ? '' : 'seats_n:'}${seats}</i>`));
      }
      vm.runInContext(`pickDate('${date}')`, ctx);
      assert.equal(ctx.S.date, null);
    }
  });
}

test('6 seats, unlimited seats, and lower-bound counts remain selectable', () => {
  for (const [seats, more] of [[6, false], [null, false], [5, true], [20, true]]) {
    const ctx = portal(seats, more);
    assert.doesNotMatch(vm.runInContext(`tile('${date}', false, '${today}', false)`, ctx), /disabled/);
    vm.runInContext(`pickDate('${date}')`, ctx);
    assert.equal(ctx.S.date, date);
  }
});

test('server-closed dates remain unselectable even with more than 5 seats', () => {
  const ctx = portal(10, false, 'month', false);
  vm.runInContext(`pickDate('${date}')`, ctx);
  assert.equal(ctx.S.date, null);
});

test('tomorrow quick picker guards against low-seat selections', () => {
  const ctx = portal(5);
  ctx.AV = { data: { rows: [{ id: 'r1', seats: 5, more: false }] } };
  const start = source.indexOf('  function avBook(');
  const end = source.indexOf('\n  }', start) + 4;
  vm.runInContext(source.slice(start, end), ctx);
  // Returning before looking up routes proves the low-seat guard ran.
  vm.runInContext("avBook('r1')", ctx);
  assert.equal(ctx.S.date, null);
});

test('restriction runs from 21:00 inclusive to 08:00 exclusive in Bangkok', () => {
  const ctx = vm.createContext({});
  const start = source.indexOf('  function lowSeatHours(');
  const end = source.indexOf('\n  }', start) + 4;
  vm.runInContext(source.slice(start, end), ctx);
  for (const [time, restricted] of [
    ['07:59:59', true], ['08:00:00', false], ['12:00:00', false],
    ['20:59:59', false], ['21:00:00', true], ['23:59:59', true], ['00:00:00', true],
  ]) {
    assert.equal(vm.runInContext(`lowSeatHours(new Date('2030-01-02T${time}+07:00'))`, ctx), restricted, time);
  }
});

test('outside overnight hours, low-seat dates remain selectable', () => {
  for (const seats of [1, 4, 5]) {
    const ctx = portal(seats);
    ctx.lowSeatHours = () => false;
    for (const render of ['tile', 'dayCard']) {
      assert.doesNotMatch(vm.runInContext(`${render}('${date}', false, '${today}', false)`, ctx), /disabled/);
    }
    vm.runInContext(`pickDate('${date}')`, ctx);
    assert.equal(ctx.S.date, date);
  }
});
