/* ══════════════════════════════════════════════════════════════════════════
   §agentLogins · the logins agents use on the agent booking page (/agent/)
   ──────────────────────────────────────────────────────────────────────────
   Its own page, apart from the staff Users screen: an agent's login (`portal_only`) books for that
   agent on /agent/ only, at the agent's rate, and every booking waits for staff approval. The server
   holds every rule (admin only, a portal login needs its agent); this page lists and sends.

   GET   /v1/users                        the logins; this page shows the portal_only ones
   GET   /v1/agents?names=all             the agents to pick from
   POST  /v1/users {username,name,password,agent_id,portal_only:true,can_edit:false,view_perms:[]}
   POST  /v1/users/:id/password {password}
   PATCH /v1/users/:id {disabled:true|false}

   Screen: nav item "Agent Logins" (view `agent-logins`) -> renderAgentLogins().
   Load order: after 46-ops-commissions.js, before 90-ops-boot.js. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var S = { users: [], agents: [], q: '', showOff: false, loading: false, error: '', made: null };

  function enc(v){ return encodeURIComponent(v == null ? '' : String(v)); }
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function host(){ return document.getElementById('agentlogins-host'); }
  function pageUrl(){ return location.origin + '/agent/'; }
  function agentName(id){ var a = S.agents.find(function(x){ return x.id === id; }); return a ? a.name + (a.code ? ' · ' + a.code : '') : id; }
  /** A password staff can read out over the phone: no look-alike letters. */
  function newPassword(){
    var abc = 'abcdefghjkmnpqrstuvwxyzACDEFGHJKLMNPQRSTUVWXYZ23456789', out = '', r = new Uint32Array(10);
    crypto.getRandomValues(r); for(var i = 0; i < r.length; i++) out += abc[r[i] % abc.length];
    return out;
  }

  function load(){
    S.loading = true; S.error = ''; draw();
    return Promise.all([O.get('/v1/users'), O.get('/v1/agents', { names: 'all' })]).then(function(r){
      S.users = ((r[0] && r[0].users) || []).filter(function(u){ return u.portal_only; });
      S.agents = ((r[1] && r[1].agents) || []).slice().sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
    }).catch(function(e){
      S.error = e && (e.statusCode === 403 || e.status === 403) ? 'Only an admin can manage agent logins.' : ((e && e.message) || 'Could not load');
    }).then(function(){ S.loading = false; draw(); });
  }

  var cell = 'padding:9px 12px;border-bottom:1px solid #eef0f4;font-size:13px;vertical-align:middle';
  var head = 'padding:8px 12px;border-bottom:1px solid #e3e6ec;font-size:11px;color:#6b7686;text-transform:uppercase;letter-spacing:.03em;text-align:left';
  var input = 'padding:7px 9px;border:1px solid #d8dde5;border-radius:8px;font:inherit;font-size:13px';
  var btn = 'padding:7px 12px;border-radius:8px;border:1px solid #d8dde5;background:#fff;font:inherit;font-size:13px;cursor:pointer';
  var primary = 'padding:7px 14px;border-radius:8px;border:0;background:#1683C7;color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer';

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
      + 'Page: ' + esc(pageUrl()) + '<br>Username: ' + esc(S.made.username) + '<br>Password: ' + esc(S.made.password) + '</div>'
      + '<button style="' + btn + ';margin-top:8px" onclick="laOpsAgentLogins.copyMade()">Copy login details</button> '
      + '<button style="' + btn + ';margin-top:8px" onclick="laOpsAgentLogins.dismiss()">Done</button></div>' : '';

    var form = '<div style="background:#fff;border:1px solid #e3e6ec;border-radius:12px;padding:14px;margin-bottom:14px">'
      + '<div style="font-weight:600;margin-bottom:10px">New agent login</div>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">'
      + '<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7686">Agent<select id="al-agent" style="' + input + ';min-width:240px"><option value="">Select agent…</option>'
      + S.agents.map(function(a){ return '<option value="' + esc(a.id) + '">' + esc(a.name) + (a.code ? ' · ' + esc(a.code) : '') + '</option>'; }).join('') + '</select></label>'
      + '<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7686">Username<input id="al-user" style="' + input + '" placeholder="e.g. agent.sunshine" autocomplete="off"></label>'
      + '<label style="display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7686">Person\'s name<input id="al-name" style="' + input + '" placeholder="Who will use it"></label>'
      + '<button style="' + primary + '" onclick="laOpsAgentLogins.create()">Create login</button></div>'
      + '<div style="font-size:12px;color:#6b7686;margin-top:8px">A password is made for you and shown once. An agent can have several logins (one per person).</div></div>';

    var q = S.q.trim().toLowerCase();
    var rows = S.users.filter(function(u){
      if(!S.showOff && u.disabled_at) return false;
      if(!q) return true;
      return (u.username + ' ' + (u.name || '') + ' ' + agentName(u.agent_id)).toLowerCase().indexOf(q) >= 0;
    }).sort(function(a, b){ return agentName(a.agent_id).localeCompare(agentName(b.agent_id)) || String(a.username).localeCompare(String(b.username)); });
    var off = S.users.filter(function(u){ return u.disabled_at; }).length;

    var list = '<div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;flex-wrap:wrap">'
      + '<input id="al-q" style="' + input + ';min-width:260px" placeholder="Search agent, username, name" value="' + esc(S.q) + '" oninput="laOpsAgentLogins.search(this.value)">'
      + '<label style="font-size:13px;color:#6b7686;display:flex;gap:6px;align-items:center"><input type="checkbox"' + (S.showOff ? ' checked' : '') + ' onchange="laOpsAgentLogins.toggleOff(this.checked)"> Show turned off (' + off + ')</label>'
      + '<button style="' + btn + '" onclick="laOpsAgentLogins.reload()">Reload</button>'
      + (S.loading ? '<span style="color:#6b7686;font-size:13px">Loading…</span>' : '') + '</div>'
      + '<div style="background:#fff;border:1px solid #e3e6ec;border-radius:12px;overflow:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>'
      + '<th style="' + head + '">Agent</th><th style="' + head + '">Username</th><th style="' + head + '">Name</th><th style="' + head + '">Created</th><th style="' + head + '">Status</th><th style="' + head + '"></th></tr></thead><tbody>'
      + (rows.length ? rows.map(function(u){
        var on = !u.disabled_at;
        return '<tr style="' + (on ? '' : 'color:#9aa5b1') + '"><td style="' + cell + '">' + esc(agentName(u.agent_id)) + '</td>'
          + '<td style="' + cell + ';font-family:DM Mono,monospace">' + esc(u.username) + '</td>'
          + '<td style="' + cell + '">' + esc(u.name || '') + '</td>'
          + '<td style="' + cell + '">' + esc(String(u.created_at || '').slice(0, 10)) + '</td>'
          + '<td style="' + cell + '">' + (on ? '<span style="background:#e6f5ec;color:#14804a;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600">Active</span>' : '<span style="background:#eef1f4;color:#6b7686;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600">Turned off</span>') + '</td>'
          + '<td style="' + cell + ';text-align:right;white-space:nowrap">'
          + (on ? '<button style="' + btn + '" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.reset(this.getAttribute(\'data-id\'))">Reset password</button> '
            + '<button style="' + btn + ';color:#c0392b" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.setOff(this.getAttribute(\'data-id\'), true)">Turn off</button>'
            : '<button style="' + btn + '" data-id="' + esc(u.id) + '" onclick="laOpsAgentLogins.setOff(this.getAttribute(\'data-id\'), false)">Turn on</button>')
          + '</td></tr>';
      }).join('') : '<tr><td colspan="6" style="' + cell + ';text-align:center;color:#6b7686;padding:26px">' + (S.loading ? 'Loading…' : 'No agent logins yet') + '</td></tr>')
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
    search: function(v){ S.q = v; var pos = (document.getElementById('al-q') || {}).selectionStart; draw(); var el = document.getElementById('al-q'); if(el){ el.focus(); try{ el.setSelectionRange(pos, pos); }catch(_){} } },
    toggleOff: function(v){ S.showOff = !!v; draw(); },
    copyUrl: function(){ copy(pageUrl()); },
    copyMade: function(){ if(S.made) copy('LOVE Andaman agent booking\n' + pageUrl() + '\nUsername: ' + S.made.username + '\nPassword: ' + S.made.password); },
    dismiss: function(){ S.made = null; draw(); },
    create: function(){
      var agent = (document.getElementById('al-agent') || {}).value || '';
      var username = ((document.getElementById('al-user') || {}).value || '').trim();
      var name = ((document.getElementById('al-name') || {}).value || '').trim();
      if(!agent) return alert('Pick the agent this login books for');
      if(!username) return alert('Enter a username');
      var password = newPassword();
      var body = { username: username, name: name || username, password: password, agent_id: agent, portal_only: true, role: 'staff', can_edit: false, view_perms: [] };
      return O.queue(function(){ return O.post('/v1/users', body); }).then(function(){
        S.made = { title: 'Login created for ' + agentName(agent), username: username, password: password };
        return load();
      }).catch(function(e){ O.fail('Could not create the login', e); });
    },
    reset: function(id){
      var u = byId(id); if(!u) return;
      if(!confirm('Make a new password for ' + u.username + '? The old one stops working and the agent is logged out.')) return;
      var password = newPassword();
      return O.queue(function(){ return O.post('/v1/users/' + enc(id) + '/password', { password: password }); }).then(function(){
        S.made = { title: 'New password for ' + agentName(u.agent_id), username: u.username, password: password };
        draw();
      }).catch(function(e){ O.fail('Could not reset the password', e); });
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
