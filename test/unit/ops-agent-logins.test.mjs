// §alPw / §alSales · Agent Logins: own-password rules, and the agent's LOVE salesperson read and saved on the agent.
//   node --test test/unit/ops-agent-logins.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const SRC = fs.readFileSync('allotment_v2/js/ops/47-ops-agent-logins.js', 'utf8');

function boot(over = {}) {
  const host = { innerHTML: '' };
  const calls = [];
  const ctx = {
    console, Promise, Array, Object, Error, String, Number, JSON, Set, Map, Math, Date, RegExp, encodeURIComponent, Uint32Array,
    crypto: { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = i * 7; return a; } },
    location: { origin: 'https://ops.example' },
    document: { getElementById: (id) => (id === 'agentlogins-host' ? host : null) },
    confirm: () => true, alert: (m) => calls.push(['alert', m]), showToast() {},
    laOps: {
      enabled: () => true,
      get: (p) => Promise.resolve(p === '/v1/users' ? { users: [{ id: 'u1', username: 'nextera', portal_only: true, agent_id: 'A1' }] }
        : p === '/v1/sales' ? { sales: [{ id: 'S1', name: 'Alice', full_name: 'Alice W.' }, { id: 'S2', name: 'Bob' }] }
        : { agents: [{ id: 'A1', name: 'Next Era Innovations', code: 'NEXTERAI', sales_id: 'S1' }] }),
      queue: (fn) => fn(),
      post: (p, b) => { calls.push(['post', p, b]); return Promise.resolve({}); },
      patch: (p, b) => { calls.push(['patch', p, b]); return Promise.resolve({}); },
      fail: (t, e) => calls.push(['fail', t, e && e.message]), wrote() {},
      ...over,
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  return { ctx, host, calls, api: ctx.laOpsAgentLogins };
}

test('own password: weak ones are refused with a reason', () => {
  const { api } = boot();
  const ctx = { username: 'nextera', agentName: 'Next Era Innovations', agentCode: 'NEXTERAI' };
  for (const pw of ['short1', '12345678', 'password', 'Password1', 'P@ssw0rd!', 'qwertyui', 'QWERTY123', 'abcdefgh', 'aaaaaaaa',
    'abababab', 'iloveyou', 'Loveandaman2026', '1qaz2wsx', 'Nextera2026!', 'Innovations#1', 'Sunshine99', 'has space1']) {
    assert.notEqual(api.checkPassword(pw, ctx), '', pw + ' should be refused');
  }
});

test('own password: a decent one passes', () => {
  const { api } = boot();
  const ctx = { username: 'nextera', agentName: 'Next Era Innovations', agentCode: 'NEXTERAI' };
  for (const pw of ['Kp7rTx2m', 'blue-Coral-41', 'Mango7Reef', 'Tz9#qLw4']) assert.equal(api.checkPassword(pw, ctx), '', pw);
});

test('reads agents with sales_id and the salespeople; draws the LOVE sales column', async () => {
  const { ctx, host } = boot();
  ctx.renderAgentLogins();
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  assert.match(host.innerHTML, /LOVE sales/);
  assert.match(host.innerHTML, /<option value="S1" selected>Alice W\.<\/option>/);
});

test('setSales patches the agent, server first', async () => {
  const { ctx, calls, api } = boot();
  ctx.renderAgentLogins();
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  await api.setSales('A1', 'S2', { value: 'S2' });
  const p = calls.find((c) => c[0] === 'patch'); assert.equal(p[1], '/v1/agents/A1'); assert.equal(JSON.stringify(p[2]), '{"sales_id":"S2"}');
});

test('create with own password sends it; a weak one never reaches the server', async () => {
  const { ctx, calls, api } = boot();
  ctx.renderAgentLogins();
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  api.field('agent', 'A1'); api.field('user', '  Tata@NextEra-Innovations.com '); api.pwMode('own');
  api.field('pw', 'password1');
  api.create();
  assert.equal(calls.filter((c) => c[0] === 'post').length, 0);
  assert.equal(calls.filter((c) => c[0] === 'alert').length, 1);
  api.field('pw', 'Mango7Reef');
  await api.create();
  const post = calls.find((c) => c[0] === 'post');
  assert.equal(post[1], '/v1/users');
  assert.equal(post[2].password, 'Mango7Reef');
  assert.equal(post[2].agent_id, 'A1');
  assert.equal(post[2].username, 'tata@nextera-innovations.com');
});

test('§alEmail · a login is an email: trimmed, lower case; a non-email is refused before the server', async () => {
  const { ctx, calls, api } = boot();
  assert.equal(api.emailOf(' Bob@Sun-Travel.co.th '), 'bob@sun-travel.co.th');
  for (const bad of ['agent.sunshine', 'bob@', '@x.com', 'bob@x', 'a b@x.com', 'x'.repeat(55) + '@x.com']) assert.equal(api.emailOf(bad), '', bad);
  ctx.renderAgentLogins();
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  api.field('agent', 'A1'); api.field('user', 'agent.sunshine');
  api.create();
  assert.equal(calls.filter((c) => c[0] === 'post').length, 0);
  assert.match(calls.find((c) => c[0] === 'alert')[1], /valid email/);
});

test('§alDelete · every row has Delete; it sends DELETE /v1/users/:id and reloads', async () => {
  const sent = [];
  const { ctx, host, api } = boot({ call: (m, p) => { sent.push([m, p]); return Promise.resolve(null); } });
  ctx.renderAgentLogins();
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  assert.match(host.innerHTML, /laOpsAgentLogins\.remove\(/);
  assert.match(host.innerHTML, />Delete<\/button>/);
  await api.remove('u1');
  assert.deepEqual(sent, [['DELETE', '/v1/users/u1']]);
});

test('§alDelete · cancelling the confirm sends nothing; a refusal is shown', async () => {
  const sent = [];
  const { ctx, calls, api } = boot({ call: (m, p) => { sent.push([m, p]); return Promise.reject(new Error('Only an agent login can be deleted')); } });
  ctx.renderAgentLogins();
  await new Promise((r) => setTimeout(r, 0)); await new Promise((r) => setTimeout(r, 0));
  ctx.confirm = () => false;
  await api.remove('u1');
  assert.equal(sent.length, 0);
  ctx.confirm = () => true;
  await api.remove('u1');
  assert.deepEqual(calls.find((c) => c[0] === 'fail'), ['fail', 'Could not delete the login', 'Only an agent login can be deleted']);
});
