/* ══════════════════════════════════════════════════════════════════════════
   §agentLogins · the logins agents use on the agent booking page (/agent/)
   ──────────────────────────────────────────────────────────────────────────
   Its own page, apart from the staff Users screen: an agent's login (`portal_only`) books for that
   agent on /agent/ only, at the agent's rate, and every booking waits for staff approval. The server
   holds every rule (a portal login needs its agent); this page lists and sends.
   §agentLoginsSales · admin, or a login with the sales edit area. A salesperson's login (sales-bound) gets only its own
   agents' logins from GET /v1/users and its own agents from GET /v1/agents; the server refuses anything else.

   GET   /v1/users                        the logins; this page shows the portal_only ones
   GET   /v1/agents?active=all            the agents to pick from, with their LOVE salesperson (sales_id)
   GET   /v1/sales                        the salespeople (§alSales)
   PATCH /v1/agents/:id {sales_id}        set the agent's LOVE salesperson from this page (§alSales)
   POST  /v1/users {username (the person's email, §alEmail),name,password,agent_id,portal_only:true,can_edit:false,view_perms:[]}
   POST  /v1/users/:id/password {password}
   PATCH /v1/users/:id {disabled:true|false}
   DELETE /v1/users/:id                   §alDelete · Delete beside Turn off: an agent login only (the server refuses a staff login)

   §alSales · each agent's LOVE salesperson shows (and can be changed) in the form and in the list. It is the
   agent's own `sales_id`, the same field as Agent Info: one agent, one salesperson, whatever login row it is set from.
   §alPw · Create login: "Generate" (10 readable characters) or "Set my own" (8+ characters; refused when it is a
   well-known / rainbow-table password, a common word padded with digits, a run like 12345678 or qwertyui, a repeated
   pattern, or contains the email / agent name). The server's own rule is still only 6+ characters.
   §alEmail · a new login's username is the person's email, trimmed and lower-cased (the server matches usernames
   case-insensitively and accepts @ and .). Older logins keep their plain usernames and still sign in with them.

   Screen: nav item "Agent Logins" (view `agent-logins`) -> renderAgentLogins().
   Load order: after 46-ops-commissions.js, before 90-ops-boot.js. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var S = { users: [], agents: [], sales: [], q: '', showOff: false, loading: false, error: '', made: null,
    form: { agent: '', user: '', name: '', pwMode: 'gen', pw: '' } };

  function enc(v){ return encodeURIComponent(v == null ? '' : String(v)); }
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function host(){ return document.getElementById('agentlogins-host'); }
  // §agentDomain · the agents' own address once staff are on ops.loveandaman.com; any other host (local, Railway URL) keeps /agent/.
  function pageUrl(){ return /(^|\.)loveandaman\.com$/i.test(location.hostname) ? 'https://agent.loveandaman.com/' : location.origin + '/agent/'; }
  function agentOf(id){ return S.agents.find(function(x){ return x.id === id; }) || null; }
  function agentName(id){ var a = agentOf(id); return a ? a.name + (a.code ? ' · ' + a.code : '') : id; }
  function salesOf(id){ return id ? S.sales.find(function(x){ return x.id === id; }) || null : null; }
  function salesName(p){ return p ? (p.full_name || p.name || p.id) : ''; }
  function agentSales(agentId){ var a = agentOf(agentId); return salesName(salesOf(a && a.sales_id)); }
  /** A password staff can read out over the phone: no look-alike letters. */
  function newPassword(){
    var abc = 'abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRSTUVWXYZ23456789', out = '', r = new Uint32Array(10);
    crypto.getRandomValues(r); for(var i = 0; i < r.length; i++) out += abc[r[i] % abc.length];
    return out;
  }

  /* §alPw · own password rules. COMMON: passwords of 8+ characters from the top breach / rainbow-table lists.
     WORDS: the base words people pad with digits and symbols ("password1", "P@ssw0rd!", "loveandaman2026").
     Both are compared after lower-casing and undoing leet (@4->a, 0->o, 1!|->i, 3->e, 5$->s, 7->t). */
  var COMMON = ('password passw0rd password1 password12 password123 12345678 123456789 1234567890 0123456789 87654321 987654321 '
    + '11111111 00000000 12341234 12121212 11223344 123123123 112233445566 147258369 159753456 789456123 741852963 '
    + 'qwertyui qwertyuiop qwerty12 qwerty123 asdfghjk asdfghjkl zxcvbnm1 1q2w3e4r 1q2w3e4r5t 1qaz2wsx zaq12wsx qazwsxedc '
    + 'abcd1234 abc12345 aa123456 a1b2c3d4 abcdefgh iloveyou iloveyou1 sunshine princess football baseball basketball '
    + 'welcome1 welcome123 letmein1 trustno1 superman batman12 starwars dragon12 monkey12 master12 shadow12 michael1 '
    + 'computer internet whatever freedom1 jennifer jordan23 charlie1 liverpool chelsea1 arsenal1 pokemon1 '
    + 'admin123 administrator changeme changeme1 default1 secret12 test1234 testtest guest123 login123 '
    + 'loveandaman andaman1 phuket12 thailand bangkok1 similan1 phiphi12 khaolak1').split(' ');
  var WORDS = ['password', 'passwd', 'pass', 'qwerty', 'iloveyou', 'admin', 'welcome', 'letmein', 'login', 'secret', 'changeme',
    'loveandaman', 'andaman', 'phuket', 'thailand', 'bangkok', 'similan', 'phiphi', 'khaolak', 'agent', 'booking', 'travel', 'tour',
    'sunshine', 'princess', 'football', 'monkey', 'dragon', 'master', 'superman', 'test', 'guest', 'love', 'iloveu', 'hello'];
  var RUNS = ['abcdefghijklmnopqrstuvwxyz', '01234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm', '1qaz2wsx3edc4rfv', 'qazwsxedcrfv'];
  function unleet(v){ return v.replace(/[@4]/g, 'a').replace(/0/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[5$]/g, 's').replace(/7/g, 't'); }
  function isRun(v){
    if(v.length < 4) return false;
    return RUNS.some(function(r){ return r.indexOf(v) >= 0 || r.split('').reverse().join('').indexOf(v) >= 0; });
  }
  function isRepeat(v){
    for(var k = 1; k <= 4 && k < v.length; k++){ var unit = v.slice(0, k), rep = ''; while(rep.length < v.length) rep += unit; if(rep.slice(0, v.length) === v) return true; }
    return false;
  }
  /** Why an own password is refused, or '' when it is fine. ctx: {username, agentName, agentCode}. */
  function checkPassword(pw, ctx){
    pw = String(pw == null ? '' : pw); ctx = ctx || {};
    if(pw.length < 8) return 'At least 8 characters (' + pw.length + ' now)';
    if(pw.length > 64) return 'At most 64 characters';
    if(/\s/.test(pw)) return 'No spaces';
    var low = pw.toLowerCase();
    if(new Set(low.split('')).size < 4) return 'Too few different characters';
    var kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter(function(r){ return r.test(pw); }).length;
    if(kinds < 2) return 'Mix at least two of: small letters, CAPITALS, digits, symbols';
    var plain = low.replace(/[^a-z0-9]/g, '');
    if(isRun(low) || isRun(plain)) return 'A keyboard or number run (like 12345678 or qwertyui) is easy to guess';
    if(isRepeat(low)) return 'A repeated pattern (like abababab) is easy to guess';
    var soft = unleet(low).replace(/[^a-z0-9]/g, '');
    if(COMMON.indexOf(low) >= 0 || COMMON.indexOf(plain) >= 0 || COMMON.indexOf(soft) >= 0) return 'A well-known password (in breach / rainbow-table lists)';
    // the word left after taking digits and symbols off both ends: "P@ssw0rd2026!" -> "p@ssw0rd" -> "password"
    var core = unleet(low.replace(/^[^a-z]+/, '').replace(/[^a-z]+$/, '')).replace(/[^a-z0-9]/g, '');
    if(core.length <= 3 || WORDS.indexOf(core) >= 0 || COMMON.indexOf(core) >= 0 || isRun(core)) return 'A common word or run padded with digits/symbols is easy to guess';
    var mine = [ctx.agentCode].concat(String(ctx.username || '').split(/[^A-Za-z0-9]+/), String(ctx.agentName || '').split(/[^A-Za-z0-9]+/))
      .map(function(x){ return String(x || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }).filter(function(x){ return x.length >= 4; });
    for(var i = 0; i < mine.length; i++) if(plain.indexOf(mine[i]) >= 0 || soft.indexOf(mine[i]) >= 0) return 'Must not contain the email or the agent\'s name / code';
    return '';
  }
  /** A login's email as it is stored: trimmed, lower case; '' when it is not an email. */
  function emailOf(v){ v = String(v == null ? '' : v).trim().toLowerCase(); return v.length <= 60 && /^[a-z0-9._%+'-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(v) ? v : ''; }
  function pwContext(){
    var a = agentOf(S.form.agent);
    return { username: S.form.user, agentName: a ? a.name : '', agentCode: a ? a.code : '' };
  }
  function pwMsg(){
    if(!S.form.pw) return '<span style="color:#6b7686">Type a password of 8 or more characters</span>';
    var why = checkPassword(S.form.pw, pwContext());
    return why ? '<span style="color:#c0392b">✕ ' + esc(why) + '</span>' : '<span style="color:#14804a">✓ OK</span>';
  }

  function load(){
    S.loading = true; S.error = ''; draw();
    // §alSales · the full list carries sales_id; ?names=all does not. A sales-bound login gets its own agents only (§agentLoginsSales).
    return Promise.all([O.get('/v1/users'), O.get('/v1/agents', { active: 'all' }), O.get('/v1/sales')]).then(function(r){
      S.users = ((r[0] && r[0].users) || []).filter(function(u){ return u.portal_only; });
      S.agents = ((r[1] && r[1].agents) || []).slice().sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
      S.sales = ((r[2] && r[2].sales) || []).slice().sort(function(a, b){ return salesName(a).localeCompare(salesName(b)); });
    }).catch(function(e){
      S.error = e && (e.statusCode === 403 || e.status === 403) ? 'Agent logins are managed by an admin or a login with the Sales edit right.' : ((e && e.message) || 'Could not load');
    }).then(function(){ S.loading = false; draw(); });
  }

  var cell = 'padding:9px 12px;border-bottom:1px solid #eef0f4;font-size:13px;vertical-align:middle';
  var head = 'padding:8px 12px;border-bottom:1px solid #e3e6ec;font-size:11px;color:#6b7686;text-transform:uppercase;letter-spacing:.03em;text-align:left';
  var input = 'padding:7px 9px;border:1px solid #d8dde5;border-radius:8px;font:inherit;font-size:13px';
  var btn = 'padding:7px 12px;border-radius:8px;border:1px solid #d8dde5;background:#fff;font:inherit;font-size:13px;cursor:pointer';
  var primary = 'padding:7px 14px;border-radius:8px;border:0;background:#1683C7;color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer';
  var lbl = 'display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7686';

  /** The agent's LOVE salesperson as a select that saves on change (§alSales). */
  function salesSelect(agentId, cur, extra){
    var opts = S.sales.filter(function(p){ return p.active !== false || p.id === cur; });
    return '<select style="' + input + ';padding:4px 6px' + (extra || '') + '" data-agent="' + esc(agentId) + '" onchange="laOpsAgentLogins.setSales(this.getAttribute(\'data-agent\'), this.value, this)">'
      + '<option value="">— no sales —</option>'
      + opts.map(function(p){ return '<option value="' + esc(p.id) + '"' + (p.id === cur ? ' selected' : '') + '>' + esc(salesName(p)) + (p.active === false ? ' (inactive)' : '') + '</option>'; }).join('')
      + '</select>';
  }

  function draw(){
    var h = host(); if(!h) return;
    var top = '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:14px">'
      + '<div><h2 style="margin:0 0 4px;font-size:20px">Agent Logins</h2>'
      + '<div style="color:#6b7686;font-size:13px;max-width:640px">Logins for agents to book for themselves on the agent booking page. An agent login sees only its own agent\'s trips, contract price and bookings, and cannot open this staff app. Every booking it makes waits in Booking → Approvals.</div></div>'
      + '<div style="background:#e8f3fb;border-radius:10px;padding:10px 12px;font-size:13px">Agent booking page<br><b style="font-family:DM Mono,monospace">' + esc(pageUrl()) + '</b> '
      + '<button style="' + btn + ';padding:3px 9px;margin-left:6px" onclick="laOpsAgentLogins.copyUrl()">Copy</button></div></div>';
    if(S.error){ h.innerHTML = '<div style="padding:18px 20px">' + top + '<div style="padding:30px;text-align:center;color:#b4690e;background:#fdf3e3;border-radius:12px">' + esc(S.error) + '</div></div>'; return; }

    var made = S.made ? '<div style="background:#e6f5ec;border:1px solid #bfe3cc;border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px">'
      + '<b>' + esc(S.made.title) + '</b> · give these to the agent (the password is shown only now):<div style="font-family:DM Mono,monospace;font-size:14px;margin-top:6px">'
      + 'Page: ' + esc(pageUrl()) + '<br>Email (login): ' + esc(S.made.username) + '<br>Password: ' + esc(S.made.password)
      + (S.made.sales ? '<br>LOVE sales: ' + esc(S.made.sales) : '') + '</div>'
      + '<button style="' + btn + ';margin-top:8px" onclick="laOpsAgentLogins.copyMade()">Copy login details</button> '
      + '<button style="' + btn + ';margin-top:8px" onclick="laOpsAgentLogins.dismiss()">Done</button></div>' : '';

    var F = S.form, fa = agentOf(F.agent), own = F.pwMode === 'own';
    var seg = function(mode, text){
      var on = F.pwMode === mode;
      return '<button type="button" style="padding:6px 11px;border:0;font:inherit;font-size:13px;cursor:pointer;' + (on ? 'background:#1683C7;color:#fff;font-weight:600' : 'background:#fff;color:#334155')
        + '" onclick="laOpsAgentLogins.pwMode(\'' + mode + '\')">' + text + '</button>';
    };
    var form = '<div style="background:#fff;border:1px solid #e3e6ec;border-radius:12px;padding:14px;margin-bottom:14px">'
      + '<div style="font-weight:600;margin-bottom:10px">New agent login</div>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">'
      + '<label style="' + lbl + '">Agent<select id="al-agent" style="' + input + ';min-width:240px" onchange="laOpsAgentLogins.field(\'agent\', this.value, true)"><option value="">Select agent…</option>'
      + S.agents.map(function(a){ return '<option value="' + esc(a.id) + '"' + (a.id === F.agent ? ' selected' : '') + '>' + esc(a.name) + (a.code ? ' · ' + esc(a.code) : '') + (a.active === false ? ' (inactive)' : '') + '</option>'; }).join('') + '</select></label>'
      + (fa ? '<label style="' + lbl + '">LOVE sales (agent\'s owner)' + salesSelect(fa.id, fa.sales_id || '', ';padding:7px 9px;min-width:150px') + '</label>' : '')
      + '<label style="' + lbl + '">Email (login)<input id="al-user" type="email" inputmode="email" style="' + input + ';min-width:230px" placeholder="e.g. booking@sunshine-travel.com" autocomplete="off" spellcheck="false" value="' + esc(F.user) + '" oninput="laOpsAgentLogins.field(\'user\', this.value)"></label>'
      + '<label style="' + lbl + '">Person\'s name<input id="al-name" style="' + input + '" placeholder="Who will use it" value="' + esc(F.name) + '" oninput="laOpsAgentLogins.field(\'name\', this.value)"></label>'
      + '<div style="' + lbl + '">Password<div style="display:inline-flex;border:1px solid #d8dde5;border-radius:8px;overflow:hidden">' + seg('gen', 'Generate') + seg('own', 'Set my own') + '</div></div>'
      + (own ? '<label style="' + lbl + '">Own password (8+)<input id="al-pw" style="' + input + ';font-family:DM Mono,monospace;width:180px" placeholder="min 8 characters" autocomplete="new-password" spellcheck="false" value="' + esc(F.pw) + '" oninput="laOpsAgentLogins.field(\'pw\', this.value)"></label>' : '')
      + '<button style="' + primary + '" onclick="laOpsAgentLogins.create()">Create login</button></div>'
      + (own ? '<div id="al-pw-msg" style="font-size:12px;margin-top:8px">' + pwMsg() + '</div>' : '')
      + '<div style="font-size:12px;color:#6b7686;margin-top:8px">'
      + (own ? 'Own password: 8+ characters, at least two of small letters / CAPITALS / digits / symbols. Well-known passwords (rainbow-table lists), common words with numbers, runs like 12345678 or qwertyui, and the email or agent name are refused.'
        : 'A password is made for you.')
      + ' It is shown once. An agent can have several logins (one per person). The LOVE salesperson belongs to the agent: changing it here changes it in Agent Info too.</div></div>';

    var q = S.q.trim().toLowerCase();
    var rows = S.users.filter(function(u){
      if(!S.showOff && u.disabled_at) return false;
      if(!q) return true;
      return (u.username + ' ' + (u.name || '') + ' ' + agentName(u.agent_id) + ' ' + agentSales(u.agent_id)).toLowerCase().indexOf(q) >= 0;
    }).sort(function(a, b){ return agentName(a.agent_id).localeCompare(agentName(b.agent_id)) || String(a.username).localeCompare(String(b.username)); });
    var off = S.users.filter(function(u){ return u.disabled_at; }).length;

    var list = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;flex-wrap:wrap">'
      + '<input id="al-q" style="' + input + ';min-width:260px" placeholder="Search agent, sales, email, name" value="' + esc(S.q) + '" oninput="laOpsAgentLogins.search(this.value)">'
      + '<label style="font-size:13px;color:#6b7686;display:flex;gap:6px;align-items:center"><input type="checkbox"' + (S.showOff ? ' checked' : '') + ' onchange="laOpsAgentLogins.toggleOff(this.checked)"> Show turned off (' + off + ')</label>'
      + '<button style="' + btn + '" onclick="laOpsAgentLogins.reload()">Reload</button>'
      + (S.loading ? '<span style="color:#6b7686;font-size:13px">Loading…</span>' : '') + '</div>'
      + '<div style="background:#fff;border:1px solid #e3e6ec;border-radius:12px;overflow:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>'
      + '<th style="' + head + '">Agent</th><th style="' + head + '">LOVE sales</th><th style="' + head + '">Email / username</th><th style="' + head + '">Name</th><th style="' + head + '">Created</th><th style="' + head + '">Status</th><th style="' + head + '"></th></tr></thead><tbody>'
      + (rows.length ? rows.map(function(u){
        var on = !u.disabled_at, ag = agentOf(u.agent_id);
        return '<tr style="' + (on ? '' : 'color:#9aa5b1') + '"><td style="' + cell + '">' + esc(agentName(u.agent_id)) + '</td>'
          + '<td style="' + cell + '">' + (ag ? salesSelect(ag.id, ag.sales_id || '') : '') + '</td>'
          + '<td style="' + cell + ';font-family:DM Mono,monospace">' + esc(u.username) + '</td>'
          + '<td style="' + cell + '">' + esc(u.name || '') + '</td>'
          + '<td style="' + cell + '">' + esc(String(u.created_at || '').slice(0, 10)) + '</td>'
          + '<td style="' + cell + '">' + (on ? '<span style="background:#e6f5ec;color:#14804a;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600">Active</span>' : '<span style="background:#eef1f4;color:#6b7686;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600">Turned off</span>') + '</td>'
          + '<td style="' + cell + ';text-align:right;white-space:nowrap">'
          + (on ? '<button style="' + btn + '" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.reset(this.getAttribute(\'data-id\'))">Reset password</button> '
            + '<button style="' + btn + ';color:#c0392b" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.setOff(this.getAttribute(\'data-id\'), true)">Turn off</button>'
            : '<button style="' + btn + '" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.setOff(this.getAttribute(\'data-id\'), false)">Turn on</button>')
          + ' <button style="' + btn + ';color:#fff;background:#c0392b;border-color:#c0392b" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.remove(this.getAttribute(\'data-id\'))">Delete</button>'
          + '</td></tr>';
      }).join('') : '<tr><td colspan="7" style="' + cell + ';text-align:center;color:#6b7686;padding:26px">' + (S.loading ? 'Loading…' : 'No agent logins yet') + '</td></tr>')
      + '</tbody></table></div>';

    h.innerHTML = '<div style="padding:18px 20px">' + top + made + form + list + '</div>';
  }

  function byId(id){ return S.users.find(function(u){ return String(u.id) === String(id); }); }
  function copy(text){
    var done = function(){ if(typeof showToast === 'function') showToast('Copied'); };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function(){ prompt('Copy:', text); });
    else prompt('Copy:', text);
  }

  window.laOpsAgentLogins = {
    reload: load,
    checkPassword: checkPassword,
    emailOf: emailOf,
    search: function(v){ S.q = v; var pos = (document.getElementById('al-q') || {}).selectionStart; draw(); var el = document.getElementById('al-q'); if(el){ el.focus(); try{ el.setSelectionRange(pos, pos); }catch(_){} } },
    toggleOff: function(v){ S.showOff = !!v; draw(); },
    copyUrl: function(){ copy(pageUrl()); },
    copyMade: function(){
      if(S.made) copy('LOVE Andaman agent booking\n' + pageUrl() + '\nEmail: ' + S.made.username + '\nPassword: ' + S.made.password + (S.made.sales ? '\nYour LOVE sales: ' + S.made.sales : ''));
    },
    dismiss: function(){ S.made = null; draw(); },
    /** The form keeps its values in S.form so a redraw (search, reload) does not wipe what was typed. */
    field: function(k, v, redraw){
      S.form[k] = v;
      if(redraw) return draw();
      if(k === 'pw' || k === 'user'){ var m = document.getElementById('al-pw-msg'); if(m) m.innerHTML = pwMsg(); }
    },
    pwMode: function(m){
      S.form.pwMode = m === 'own' ? 'own' : 'gen'; draw();
      if(m === 'own'){ var el = document.getElementById('al-pw'); if(el) el.focus(); }
    },
    /** §alSales · the agent's LOVE salesperson, saved on the agent. Server first: the select goes back on refusal. */
    setSales: function(agentId, salesId, el){
      var a = agentOf(agentId); if(!a) return;
      var was = a.sales_id || '';
      if(salesId === was) return;
      var to = salesName(salesOf(salesId)) || 'no salesperson';
      if(!confirm('Set the LOVE salesperson of ' + a.name + ' to ' + to + '?')){ if(el) el.value = was; return; }
      return O.queue(function(){ return O.patch('/v1/agents/' + enc(agentId), { sales_id: salesId || null }); }).then(function(){
        a.sales_id = salesId || null; draw();
        if(O.wrote) O.wrote('agents');
        if(typeof showToast === 'function') showToast('Sales saved');
      }).catch(function(e){ if(el) el.value = was; O.fail('Could not set the salesperson', e); });
    },
    create: function(){
      var F = S.form;
      var agent = F.agent || '';
      var username = emailOf(F.user);
      var name = String(F.name || '').trim();
      if(!agent) return alert('Pick the agent this login books for');
      if(!String(F.user || '').trim()) return alert('Enter the email this person will log in with');
      if(!username) return alert('That is not a valid email address (max 60 characters)');
      var password;
      if(F.pwMode === 'own'){
        var why = checkPassword(F.pw, pwContext());
        if(why) return alert('Password not accepted: ' + why);
        password = F.pw;
      } else password = newPassword();
      var body = { username: username, name: name || username, password: password, agent_id: agent, portal_only: true, role: 'staff', can_edit: false, view_perms: [] };
      return O.queue(function(){ return O.post('/v1/users', body); }).then(function(){
        S.made = { title: 'Login created for ' + agentName(agent), username: username, password: password, sales: agentSales(agent) };
        S.form = { agent: '', user: '', name: '', pwMode: F.pwMode, pw: '' };
        return load();
      }).catch(function(e){ O.fail('Could not create the login', e); });
    },
    reset: function(id){
      var u = byId(id); if(!u) return;
      if(!confirm('Make a new password for ' + u.username + '? The old one stops working and the agent is logged out.')) return;
      var password = newPassword();
      return O.queue(function(){ return O.post('/v1/users/' + enc(id) + '/password', { password: password }); }).then(function(){
        S.made = { title: 'New password for ' + agentName(u.agent_id), username: u.username, password: password, sales: agentSales(u.agent_id) };
        draw();
      }).catch(function(e){ O.fail('Could not reset the password', e); });
    },
    /** §alDelete · delete the login for good (DELETE /v1/users/:id). The server decides: an agent's login only, a sales login its own agents' only. */
    remove: function(id){
      var u = byId(id); if(!u) return;
      if(!confirm('Delete ' + u.username + ' (' + agentName(u.agent_id) + ')?\n\nThe login is removed for good and the agent can no longer log in with it. Their bookings stay.\nThis cannot be undone; use Turn off to keep it.')) return;
      return O.queue(function(){ return O.call('DELETE', '/v1/users/' + enc(id)); }).then(function(){
        if(typeof showToast === 'function') showToast('Login deleted');
        return load();
      }).catch(function(e){ O.fail('Could not delete the login', e); });
    },
    setOff: function(id, off){
      var u = byId(id); if(!u) return;
      if(off && !confirm('Turn off ' + u.username + '? The agent can no longer log in. Their bookings stay.')) return;
      return O.queue(function(){ return O.patch('/v1/users/' + enc(id), { disabled: !!off }); }).then(load)
        .catch(function(e){ O.fail(off ? 'Could not turn off the login' : 'Could not turn on the login', e); });
    },
  };

  window.renderAgentLogins = function(){
    if(!O.enabled()){
      var h = host(); if(h) h.innerHTML = '<div style="padding:40px;text-align:center;color:#6b7686">Agent logins need operation-backend</div>';
      return;
    }
    draw(); load();
  };
})();
