/* ══════════════════════════════════════════════════════════════════════════
   §posKeys · the POS system's API key and its counters
   ──────────────────────────────────────────────────────────────────────────
   The POS system books with one service key (`lsk_…`, service `pos`). Every call names its counter in
   `X-Pos-Counter`, and each counter is mapped here to the agent of its shop, so each booking is that
   shop's. The server holds every rule (admin only, a counter needs an agent, a key is shown once);
   this page lists and sends. Backend contract: operation-backend todo/pos-api-model.md.

   GET   /v1/pos-counters                       the counters
   POST  /v1/pos-counters {code, agent_id, name}
   PATCH /v1/pos-counters/:code {agent_id?, name?, active?}
   GET   /v1/service-keys                       the service keys; this page shows the `pos` ones
   POST  /v1/service-keys {service:'pos', name} → { key } shown once
   POST  /v1/service-keys/:id/revoke
   GET   /v1/agents?names=all                   the agents to pick from

   Screen: nav item "POS Keys" (view `pos-keys`) -> renderPosKeys().
   Load order: after 47-ops-agent-logins.js, before 90-ops-boot.js. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var S = { counters: [], keys: [], agents: [], showOff: false, loading: false, error: '', made: null, editing: null };

  function enc(v){ return encodeURIComponent(v == null ? '' : String(v)); }
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function host(){ return document.getElementById('poskeys-host'); }
  /** The backend the POS calls: the one this app uses (01-auth-sync.js `OPS_BACKEND`). */
  function apiBase(){ return String((window.LA_CONFIG && window.LA_CONFIG.opsBackend) || 'https://operationbackend-production.up.railway.app').replace(/\/+$/, ''); }
  // Swagger is served by operation-backend itself: the site's address (ops.loveandaman.com) passes only /v1 calls through.
  var DOCS_URL = 'https://operationbackend-production.up.railway.app/docs';
  function agentName(id){ var a = S.agents.find(function(x){ return x.id === id; }); return a ? a.name + (a.code ? ' · ' + a.code : '') : id; }
  function day(v){ return String(v || '').slice(0, 10); }
  function when(v){ return v ? String(v).slice(0, 16).replace('T', ' ') : '—'; }

  function load(){
    S.loading = true; S.error = ''; draw();
    return Promise.all([O.get('/v1/pos-counters'), O.get('/v1/service-keys'), O.get('/v1/agents', { names: 'all' })]).then(function(r){
      S.counters = (r[0] && r[0].counters) || [];
      S.keys = ((r[1] && r[1].keys) || []).filter(function(k){ return k.service === 'pos'; });
      S.agents = ((r[2] && r[2].agents) || []).slice().sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
    }).catch(function(e){
      S.error = e && (e.statusCode === 403 || e.status === 403) ? 'Only an admin can manage the POS key and counters.' : ((e && e.message) || 'Could not load');
    }).then(function(){ S.loading = false; draw(); });
  }

  var cell = 'padding:9px 12px;border-bottom:1px solid #eef0f4;font-size:13px;vertical-align:middle';
  var head = 'padding:8px 12px;border-bottom:1px solid #e3e6ec;font-size:11px;color:#6b7686;text-transform:uppercase;letter-spacing:.03em;text-align:left';
  var input = 'padding:7px 9px;border:1px solid #d8dde5;border-radius:8px;font:inherit;font-size:13px';
  var btn = 'padding:7px 12px;border-radius:8px;border:1px solid #d8dde5;background:#fff;font:inherit;font-size:13px;cursor:pointer';
  var primary = 'padding:7px 14px;border-radius:8px;border:0;background:#1683C7;color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer';
  var card = 'background:#fff;border:1px solid #e3e6ec;border-radius:12px;padding:14px;margin-bottom:14px';
  var label = 'display:flex;flex-direction:column;gap:4px;font-size:12px;color:#6b7686';
  function pill(on, yes, no){
    return on ? '<span style="background:#e6f5ec;color:#14804a;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600">' + yes + '</span>'
      : '<span style="background:#eef1f4;color:#6b7686;border-radius:99px;padding:2px 9px;font-size:12px;font-weight:600">' + no + '</span>';
  }
  function agentOptions(selected){
    return '<option value="">Select the shop\'s agent…</option>' + S.agents.map(function(a){
      return '<option value="' + esc(a.id) + '"' + (a.id === selected ? ' selected' : '') + '>' + esc(a.name) + (a.code ? ' · ' + esc(a.code) : '') + '</option>';
    }).join('');
  }

  function draw(){
    var h = host(); if(!h) return;
    var top = '<div style="margin-bottom:14px"><h2 style="margin:0 0 4px;font-size:20px">POS Keys</h2>'
      + '<div style="color:#6b7686;font-size:13px;max-width:760px">The POS system connects with <b>one API key</b>. Each call names its <b>counter</b>, and each counter belongs to a shop\'s agent, so every booking lands on that shop. '
      + 'The POS sees only its counters\' bookings; the price and seats are ours.</div></div>';
    if(S.error){ h.innerHTML = '<div style="padding:18px 20px">' + top + '<div style="padding:30px;text-align:center;color:#b4690e;background:#fdf3e3;border-radius:12px">' + esc(S.error) + '</div></div>'; return; }

    var made = S.made ? '<div style="background:#e6f5ec;border:1px solid #bfe3cc;border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:13px">'
      + '<b>Key created: ' + esc(S.made.name) + '</b> · copy it now and give it to the POS team. <b>It is shown only this once.</b>'
      + '<div style="font-family:DM Mono,monospace;font-size:13px;margin-top:8px;padding:8px 10px;background:#fff;border-radius:8px;word-break:break-all">' + esc(S.made.key) + '</div>'
      + '<button style="' + btn + ';margin-top:8px" onclick="laOpsPosKeys.copyMade()">Copy key and setup</button> '
      + '<button style="' + btn + ';margin-top:8px" onclick="laOpsPosKeys.dismiss()">Done, I copied it</button></div>' : '';

    // ── The key ──
    var live = S.keys.filter(function(k){ return k.active; }).length;
    var keys = '<div style="' + card + '"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">'
      + '<div><div style="font-weight:600">1 · API key</div><div style="font-size:12px;color:#6b7686;margin-top:2px">Usually one key for the whole POS system. Make a new one and revoke the old if it leaks.</div></div>'
      + '<div style="display:flex;gap:8px;align-items:flex-end"><label style="' + label + '">Key name<input id="pk-name" style="' + input + ';min-width:200px" placeholder="e.g. POS system" autocomplete="off"></label>'
      + '<button style="' + primary + '" onclick="laOpsPosKeys.createKey()">Create key</button></div></div>'
      + '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="' + head + '">Name</th><th style="' + head + '">Key starts</th><th style="' + head + '">Created</th><th style="' + head + '">Last used</th><th style="' + head + '">Status</th><th style="' + head + '"></th></tr></thead><tbody>'
      + (S.keys.length ? S.keys.map(function(k){
        return '<tr style="' + (k.active ? '' : 'color:#9aa5b1') + '"><td style="' + cell + '">' + esc(k.name) + '</td>'
          + '<td style="' + cell + ';font-family:DM Mono,monospace">' + esc(k.key_prefix) + '…</td>'
          + '<td style="' + cell + '">' + esc(day(k.created_at)) + (k.created_by ? ' · ' + esc(k.created_by) : '') + '</td>'
          + '<td style="' + cell + '">' + esc(when(k.last_used_at)) + '</td>'
          + '<td style="' + cell + '">' + pill(k.active, 'Active', 'Revoked') + '</td>'
          + '<td style="' + cell + ';text-align:right">' + (k.active ? '<button style="' + btn + ';color:#c0392b" data-id="' + esc(k.id) + '" onclick="laOpsPosKeys.revoke(this.getAttribute(\'data-id\'))">Revoke</button>' : '') + '</td></tr>';
      }).join('') : '<tr><td colspan="6" style="' + cell + ';text-align:center;color:#6b7686;padding:20px">' + (S.loading ? 'Loading…' : 'No POS key yet') + '</td></tr>')
      + '</tbody></table>' + (live > 1 ? '<div style="font-size:12px;color:#b4690e;margin-top:8px">' + live + ' keys are active. Revoke the ones the POS no longer uses.</div>' : '') + '</div>';

    // ── The counters ──
    var shown = S.counters.filter(function(c){ return S.showOff || c.active; });
    var off = S.counters.filter(function(c){ return !c.active; }).length;
    var counters = '<div style="' + card + '"><div style="font-weight:600">2 · Counters</div>'
      + '<div style="font-size:12px;color:#6b7686;margin:2px 0 10px">The POS sends the counter code in <code>X-Pos-Counter</code>. A booking from a counter belongs to the counter\'s agent.</div>'
      + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px">'
      + '<label style="' + label + '">Counter code<input id="pc-code" style="' + input + ';width:150px;text-transform:uppercase" placeholder="e.g. PANWA-1" autocomplete="off"></label>'
      + '<label style="' + label + '">Shop\'s agent<select id="pc-agent" style="' + input + ';min-width:240px">' + agentOptions('') + '</select></label>'
      + '<label style="' + label + '">Name<input id="pc-name" style="' + input + '" placeholder="e.g. Panwa pier counter 1"></label>'
      + '<button style="' + primary + '" onclick="laOpsPosKeys.addCounter()">Add counter</button></div>'
      + '<div style="display:flex;gap:10px;align-items:center;margin-bottom:6px">'
      + '<label style="font-size:13px;color:#6b7686;display:flex;gap:6px;align-items:center"><input type="checkbox"' + (S.showOff ? ' checked' : '') + ' onchange="laOpsPosKeys.toggleOff(this.checked)"> Show turned off (' + off + ')</label>'
      + '<button style="' + btn + '" onclick="laOpsPosKeys.reload()">Reload</button>' + (S.loading ? '<span style="color:#6b7686;font-size:13px">Loading…</span>' : '') + '</div>'
      + '<table style="width:100%;border-collapse:collapse"><thead><tr><th style="' + head + '">Code</th><th style="' + head + '">Shop\'s agent</th><th style="' + head + '">Name</th><th style="' + head + '">Status</th><th style="' + head + '"></th></tr></thead><tbody>'
      + (shown.length ? shown.map(function(c){
        var editing = S.editing === c.code;
        return '<tr style="' + (c.active ? '' : 'color:#9aa5b1') + '"><td style="' + cell + ';font-family:DM Mono,monospace;font-weight:600">' + esc(c.code) + '</td>'
          + '<td style="' + cell + '">' + (editing ? '<select id="pc-edit-agent" style="' + input + '">' + agentOptions(c.agent_id) + '</select>' : esc(agentName(c.agent_id))) + '</td>'
          + '<td style="' + cell + '">' + (editing ? '<input id="pc-edit-name" style="' + input + '" value="' + esc(c.name || '') + '">' : esc(c.name || '')) + '</td>'
          + '<td style="' + cell + '">' + pill(c.active, 'On', 'Turned off') + '</td>'
          + '<td style="' + cell + ';text-align:right;white-space:nowrap" data-code="' + esc(c.code) + '">'
          + (editing ? '<button style="' + primary + '" onclick="laOpsPosKeys.saveEdit(this.parentNode.getAttribute(\'data-code\'))">Save</button> <button style="' + btn + '" onclick="laOpsPosKeys.edit(null)">Cancel</button>'
            : (c.active ? '<button style="' + btn + '" onclick="laOpsPosKeys.edit(this.parentNode.getAttribute(\'data-code\'))">Change</button> '
              + '<button style="' + btn + ';color:#c0392b" onclick="laOpsPosKeys.setActive(this.parentNode.getAttribute(\'data-code\'), false)">Turn off</button>'
              : '<button style="' + btn + '" onclick="laOpsPosKeys.setActive(this.parentNode.getAttribute(\'data-code\'), true)">Turn on</button>'))
          + '</td></tr>';
      }).join('') : '<tr><td colspan="5" style="' + cell + ';text-align:center;color:#6b7686;padding:20px">' + (S.loading ? 'Loading…' : 'No counters yet') + '</td></tr>')
      + '</tbody></table></div>';

    // ── How the POS calls ──
    var how = '<div style="' + card + ';background:#f7f9fc"><div style="font-weight:600;margin-bottom:6px">3 · What the POS team needs</div>'
      + '<div style="font-size:13px;color:#3d4756;line-height:1.6">Every call sends these headers:'
      + '<div style="font-family:DM Mono,monospace;font-size:12px;background:#fff;border-radius:8px;padding:8px 10px;margin:6px 0">X-Api-Key: lsk_…<br>X-Pos-Counter: PANWA-1<br>X-Cashier: &lt;staff name&gt;  (optional)</div>'
      + 'API: <b style="font-family:DM Mono,monospace">' + esc(apiBase() || 'the operation-backend URL') + '</b> · full guide: the <b>POS</b> section of <b style="font-family:DM Mono,monospace">' + esc(DOCS_URL) + '</b></div></div>';

    h.innerHTML = '<div style="padding:18px 20px">' + top + made + keys + counters + how + '</div>';
  }

  function copy(text){
    var done = function(){ if(typeof showToast === 'function') showToast('Copied'); };
    if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function(){ prompt('Copy:', text); });
    else prompt('Copy:', text);
  }
  function value(id){ return ((document.getElementById(id) || {}).value || '').trim(); }

  window.laOpsPosKeys = {
    reload: load,
    toggleOff: function(v){ S.showOff = !!v; draw(); },
    dismiss: function(){ S.made = null; draw(); },
    copyMade: function(){
      if(!S.made) return;
      copy('LOVE Andaman POS API\nAPI: ' + (apiBase() || '') + '\nGuide: ' + DOCS_URL + ' (POS section)\n'
        + 'X-Api-Key: ' + S.made.key + '\nX-Pos-Counter: <counter code, e.g. PANWA-1>\nX-Cashier: <staff name>');
    },
    createKey: function(){
      var name = value('pk-name') || 'POS system';
      if(S.keys.some(function(k){ return k.active; }) && !confirm('A POS key is already active. Make another one? (The old one keeps working until you revoke it.)')) return;
      return O.queue(function(){ return O.post('/v1/service-keys', { service: 'pos', name: name }); }).then(function(r){
        S.made = { name: name, key: r && r.key };
        return load();
      }).catch(function(e){ O.fail('Could not create the key', e); });
    },
    revoke: function(id){
      var k = S.keys.find(function(x){ return String(x.id) === String(id); }); if(!k) return;
      if(!confirm('Revoke ' + k.name + ' (' + k.key_prefix + '…)? The POS stops working with it at once.')) return;
      return O.queue(function(){ return O.post('/v1/service-keys/' + enc(id) + '/revoke', {}); }).then(load)
        .catch(function(e){ O.fail('Could not revoke the key', e); });
    },
    addCounter: function(){
      var code = value('pc-code').toUpperCase(), agent = value('pc-agent'), name = value('pc-name');
      if(!code) return alert('Enter the counter code, e.g. PANWA-1');
      if(!agent) return alert('Pick the agent of the counter\'s shop');
      return O.queue(function(){ return O.post('/v1/pos-counters', { code: code, agent_id: agent, name: name || null }); }).then(load)
        .catch(function(e){ O.fail('Could not add the counter', e); });
    },
    edit: function(code){ S.editing = code; draw(); },
    saveEdit: function(code){
      var c = S.counters.find(function(x){ return x.code === code; }); if(!c) return;
      var agent = value('pc-edit-agent'), name = value('pc-edit-name'), body = {};
      if(agent && agent !== c.agent_id){
        if(!confirm('Move ' + code + ' to ' + agentName(agent) + '? Its next bookings go to that agent; the ones it made stay where they are.')) return;
        body.agent_id = agent;
      }
      if(name !== (c.name || '')) body.name = name || null;
      if(!Object.keys(body).length){ S.editing = null; draw(); return; }
      return O.queue(function(){ return O.patch('/v1/pos-counters/' + enc(code), body); }).then(function(){ S.editing = null; return load(); })
        .catch(function(e){ O.fail('Could not change the counter', e); });
    },
    setActive: function(code, on){
      if(!on && !confirm('Turn off ' + code + '? The POS can no longer sell from it. Its bookings stay.')) return;
      return O.queue(function(){ return O.patch('/v1/pos-counters/' + enc(code), { active: !!on }); }).then(load)
        .catch(function(e){ O.fail(on ? 'Could not turn the counter on' : 'Could not turn the counter off', e); });
    },
  };

  window.renderPosKeys = function(){
    if(!O.enabled()){
      var h = host(); if(h) h.innerHTML = '<div style="padding:40px;text-align:center;color:#6b7686">POS keys need operation-backend</div>';
      return;
    }
    draw(); load();
  };
})();
