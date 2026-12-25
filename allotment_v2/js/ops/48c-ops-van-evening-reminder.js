/* ═══════════════════════════════════════════════════════════════════════════
   §vanEve (2026-12-25) · popup in the evening: tomorrow's van work is not finished
   Owner: "น่าจะต้องทำตัวเตือน งานที่ยังไม่เสร็จเช่น จัดรถ ส่งใบงาน เช่น ตอน 20.58 เตือน 21.28 เตือน 21.50 เตือน เพราะเราจะปิดตอน 22.00"
   ───────────────────────────────────────────────────────────────────────────
   Reads: GET /operations/van-jobs?date=tomorrow   only while a round is due and not acknowledged. No writes.
     ยังไม่จัดรถ     unassigned.by_route
     ↻ ใบงานเปลี่ยน  jobs[].sent.resend [{code, text}] (§vjEdited): ticked, then changed in a way the driver must know. The server's rule,
                     the same one the Van Jobs page marks "↻ n"; ticking the sheet again clears it
     ยังไม่ส่งใบงาน   jobs with no "ส่งคนขับ" tick, counted like the Van Jobs page (one sheet per van + programme, or per round), by van team
   All follow the Van Jobs side rule (§rnVan2: Phuket · Khao Lak or Ranong), so the figures equal that page's.
   When: 20:58, 21:28, 21:50 Bangkok time whatever the device's clock zone, until 22:00. A page opened between two rounds shows the
   round that is due. Nothing left = no popup, and an open one closes. "รับทราบ" (or a button that goes to the work) quiets that
   round for this login on this browser, also after a refresh; the next round asks again.
   Who: a staff login that may edit operations, or admin; never an agent portal login (as 48b).
   It waits while the Agent-online popup (#agol-ov) or today's popup (#tdun-ov) is on screen.
   Load order: after 48b-ops-today-unarranged-alert.js; 35-ops-van-jobs.js and 08-app.js are looked up when called. Classic script.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var ROUNDS = [20 * 60 + 58, 21 * 60 + 28, 21 * 60 + 50], CLOSE = 22 * 60;   // minutes of the Bangkok day
  var COLOR = ['#0F5FA8', '#D9730D', '#D92D20'];
  var READ_MS = 60000, RETRY_MS = 20000, ACK_KEY = 'la_van_eve_ack';

  function fn(name){ return typeof window[name] === 'function' ? window[name] : null; }
  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function me(){ return window.LA_ME || null; }
  function mayAssign(){
    var u = me(); if(!u) return false;
    if(u.portalOnly || u.portal_only) return false;
    if(u.role === 'admin') return true;
    return fn('laCanEditArea') ? !!window.laCanEditArea('operations') : false;
  }
  /* Bangkok has no daylight saving: UTC + 7 h, read with the UTC getters */
  function bkk(){ return new Date(Date.now() + 7 * 3600000); }
  function dueRound(d){
    var m = d.getUTCHours() * 60 + d.getUTCMinutes(), r = -1;
    if(m >= CLOSE) return -1;
    ROUNDS.forEach(function(t, i){ if(m >= t) r = i; });
    return r;
  }
  function tomorrow(d){ return new Date(d.getTime() + 86400000).toISOString().slice(0, 10); }

  /* acknowledged: 'login|date|round' · kept in the browser so a refresh does not ask again */
  var ackMem = '';
  function ackId(date, round){ var u = me() || {}; return [u.username || u.id || '', date, round].join('|'); }
  function acked(id){ if(ackMem === id) return true; try{ return localStorage.getItem(ACK_KEY) === id; }catch(_){ return false; } }
  function ack(id){ ackMem = id; try{ localStorage.setItem(ACK_KEY, id); }catch(_){} }

  function route(id){ try{ return (typeof getRoute === 'function' ? getRoute(id) : null) || {}; }catch(_){ return {}; } }
  function teamOf(job){
    var v = job.van || {}, p = String(v.partner_name || '').trim();
    return v.ownership === 'partner' ? { k: 'p:' + p.toLowerCase(), name: p || 'รถร่วม' } : { k: 'own', name: 'รถบริษัท' };   // = vjTeamOf
  }
  function jobOk(j){
    if(fn('laFleetJobOk')) return window.laFleetJobOk(j.route_id || '', j.zones || [], j.van && j.van.zone_base);
    return fn('laFleetRouteOk') ? window.laFleetRouteOk(j.route_id || '') : true;
  }
  /* the day read -> { van: [{rid, name, color, pax}], sheets: [{k, name, n}], edited: [{van, k, team, text}], pax, unsent } */
  function workOf(day){
    var van = ((day.unassigned && day.unassigned.by_route) || []).filter(function(x){
      return +x.pax > 0 && (!fn('laFleetRouteOk') || window.laFleetRouteOk(x.route_id || ''));
    }).map(function(x){ var r = route(x.route_id); return { rid: x.route_id || '', name: r.name || x.route_id || 'ไม่ระบุโปรแกรม', color: r.color || '#64748B', pax: +x.pax }; })
      .sort(function(a, b){ return b.pax - a.pax || String(a.name).localeCompare(String(b.name)); });
    var sheet = {};
    (day.jobs || []).forEach(function(j){
      if(!jobOk(j)) return;
      var k = j.van_id + '~' + (j.route_id || '') + (j.round && j.round.of > 1 ? '~' + j.group_number : '');
      var s = sheet[k] = sheet[k] || { team: teamOf(j), van: (j.van && j.van.name) || j.van_id, sent: false, resend: [] };
      if(j.sent && j.sent.at) s.sent = true;
      ((j.sent && j.sent.resend) || []).forEach(function(x){ if(x && x.text && s.resend.indexOf(x.text) < 0) s.resend.push(x.text); });
    });
    var teams = {};
    Object.keys(sheet).forEach(function(k){ var s = sheet[k]; if(s.sent) return; (teams[s.team.k] = teams[s.team.k] || { k: s.team.k, name: s.team.name, n: 0 }).n++; });
    var sheets = Object.keys(teams).map(function(k){ return teams[k]; }).sort(function(a, b){ return b.n - a.n || String(a.name).localeCompare(String(b.name), 'th'); });
    var edited = Object.keys(sheet).map(function(k){ return sheet[k]; }).filter(function(s){ return s.sent && s.resend.length; })
      .map(function(s){ return { van: s.van, k: s.team.k, team: s.team.name, text: s.resend.join(' · ') }; });
    var add = function(f){ return function(n, x){ return n + x[f]; }; };
    return { van: van, sheets: sheets, edited: edited, pax: van.reduce(add('pax'), 0), unsent: sheets.reduce(add('n'), 0) };
  }

  var CSS = '#vev-ov{position:fixed;inset:0;z-index:99989;background:rgba(0,15,76,.45);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,"Noto Sans Thai",system-ui,sans-serif;color:#1F2A44}'
    + '#vev-ov .ve-c{background:#fff;border-radius:18px;width:min(720px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,15,76,.35);overflow:hidden;border-top:6px solid var(--k)}'
    + '#vev-ov .ve-h{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:16px 22px;border-bottom:1px solid #E6EBF2}'
    + '#vev-ov .ve-t{font-size:19px;font-weight:800;color:#000F4C;line-height:1.35}#vev-ov .ve-d{font-size:13px;color:#5A6680;margin-top:2px}'
    + '#vev-ov .ve-k{flex:none;background:var(--k);color:#fff;border-radius:12px;padding:8px 14px;text-align:center;font-size:12px;font-weight:600;line-height:1.3}#vev-ov .ve-k b{display:block;font-size:20px;font-weight:800;white-space:nowrap}'
    + '#vev-ov .ve-l{overflow:auto;padding:0 22px}'
    + '#vev-ov .ve-s{padding:14px 0;border-bottom:1px solid #E9EDF3}#vev-ov .ve-s:last-child{border:0}'
    + '#vev-ov .ve-sh{display:flex;align-items:baseline;gap:10px;font-size:15px;font-weight:700}#vev-ov .ve-sh b{margin-left:auto;font-size:17px;font-weight:800;white-space:nowrap}'
    + '#vev-ov button{font-family:inherit;cursor:pointer}'
    + '#vev-ov .ve-r{display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:7px 0;font-size:14px;color:inherit;text-align:left;border-radius:8px}#vev-ov .ve-r:hover{background:#F6F8FB}'
    + '#vev-ov .ve-r i{width:10px;height:10px;border-radius:3px;flex:none}#vev-ov .ve-r b{margin-left:auto;font-weight:700;white-space:nowrap}'
    + '#vev-ov .ve-m{background:#D9730D;color:#fff;border-radius:99px;padding:2px 10px;font-size:13px}#vev-ov .ve-e strong{flex:none;min-width:58px;font-weight:800;color:#000F4C}#vev-ov .ve-e span{flex:none;color:#5A6680}#vev-ov .ve-e b{white-space:normal;text-align:right;overflow-wrap:anywhere}'
    + '#vev-ov .ve-ps{display:flex;flex-wrap:wrap;gap:7px;margin-top:9px}#vev-ov .ve-p{border:1px solid #CFE0F0;background:#EEF6FD;color:#0B3A66;border-radius:99px;padding:6px 12px;font-size:13px;font-weight:600}#vev-ov .ve-p:hover{border-color:#0F5FA8}'
    + '#vev-ov .ve-f{display:flex;justify-content:flex-end;gap:10px;padding:14px 22px 18px;border-top:1px solid #E6EBF2}'
    + '#vev-ov .ve-b{flex:0 1 170px;min-width:0;border-radius:11px;padding:12px 8px;font-weight:700;font-size:14.5px;border:1px solid #C9D2DF;background:#fff;color:#000F4C}#vev-ov .ve-b.go{background:#000F4C;border-color:#000F4C;color:#fff}'
    + '@media(max-width:760px){#vev-ov{padding:10px}#vev-ov .ve-h{padding:14px 16px}#vev-ov .ve-l{padding:0 16px}#vev-ov .ve-t{font-size:17px}#vev-ov .ve-f{padding:12px 14px 14px;gap:8px}#vev-ov .ve-b{flex:1;font-size:13.5px}}';

  function htmlOf(w, date, round, now){
    var left = CLOSE - (now.getUTCHours() * 60 + now.getUTCMinutes()), h = Math.floor(left / 60), m = left % 60;
    var d = new Date(date + 'T00:00:00Z'), of = function(loc, o){ o.timeZone = 'UTC'; return d.toLocaleDateString(loc, o); };
    return '<div class="ve-c" style="--k:' + COLOR[round] + '"><div class="ve-h"><div><div class="ve-t">งานรถของพรุ่งนี้ยังไม่เสร็จ</div>'
      + '<div class="ve-d">ทริป' + esc(of('th-TH', { weekday: 'long' })) + ' ' + esc(of('en-GB', { day: 'numeric', month: 'short' })) + '</div></div>'
      + '<div class="ve-k">ปิด 22:00 อีก<b>' + (h ? h + ' ชม. ' : '') + (m || !h ? m + ' นาที' : '') + '</b></div></div><div class="ve-l">'
      + (w.van.length ? '<div class="ve-s"><div class="ve-sh" style="color:#B42318">ยังไม่จัดรถ<b>' + w.pax + ' คน</b></div>' + w.van.map(function(x){
          return '<button type="button" class="ve-r" data-go="van" data-rid="' + esc(x.rid) + '"><i style="background:' + esc(x.color) + '"></i>' + esc(x.name) + '<b>' + x.pax + ' คน</b></button>'; }).join('') + '</div>' : '')
      + (w.sheets.length ? '<div class="ve-s"><div class="ve-sh" style="color:#0B3A66">ยังไม่ส่งใบงาน<b>' + w.unsent + ' ใบ</b></div><div class="ve-ps">' + w.sheets.map(function(x){
          return '<button type="button" class="ve-p" data-go="jobs" data-team="' + esc(x.k) + '">' + esc(x.name) + ' ' + x.n + '</button>'; }).join('') + '</div></div>' : '')
      + (w.edited.length ? '<div class="ve-s"><div class="ve-sh" style="color:#A8540A">ใบงานเปลี่ยน ต้องส่งคนขับใหม่<b><span class="ve-m">↻ ' + w.edited.length + '</span></b></div>' + w.edited.map(function(x){
          return '<button type="button" class="ve-r ve-e" data-go="jobs" data-team="' + esc(x.k) + '"><strong>' + esc(x.van) + '</strong><span>' + esc(x.team) + '</span><b>' + esc(x.text) + '</b></button>'; }).join('') + '</div>' : '')
      + '</div><div class="ve-f"><button type="button" class="ve-b" data-ok="1">รับทราบ</button>'
      + (w.van.length ? '<button type="button" class="ve-b go" data-go="van">ไปจัดรถ</button>' : '')
      + (w.sheets.length || w.edited.length ? '<button type="button" class="ve-b go" data-go="jobs">ไปใบงานรถ</button>' : '') + '</div></div>';
  }

  function goVan(date, rid){
    try{
      if(typeof _bkV2 !== 'undefined'){
        _bkV2.tab = 'bytrip'; _bkV2.filterDate = date; _bkV2.filterRoute = rid || null; _bkV2.detailId = null;
        _bkV2.vanAssignMode = true; _bkV2.boatAssignMode = false; _bkV2.reconfirmMode = false;
      }
      var n = document.querySelector('.nav-item[data-view="booking"]'); if(n && typeof nav === 'function') nav(n);
      if(typeof bookingV2Render === 'function') bookingV2Render();
    }catch(e){ console.warn('[ops] evening reminder · By trip did not open', e); }
  }
  function goJobs(date, team){
    try{
      _vanJobsDate = date; _vanJobsRoute = 'all'; _vanJobsPier = ''; _vanJobsOwner = 'all'; _vanJobsTeam = team || 'all';
      _vanJobsPreview = null; _vanJobsFull = null;
      var n = document.querySelector('.nav-item[data-view="vanjobs"]');
      if(n && typeof nav === 'function') nav(n); else if(typeof renderVanJobs === 'function') renderVanJobs();
    }catch(e){ console.warn('[ops] evening reminder · Van Jobs did not open', e); }
  }

  var shown = null, drawn = '';   // { date, round } on screen
  function close(){ var ov = document.getElementById('vev-ov'); if(ov) ov.remove(); shown = null; drawn = ''; }
  function show(w, date, round, now){
    var html = htmlOf(w, date, round, now), ov = document.getElementById('vev-ov');
    shown = { date: date, round: round };
    if(ov){
      if(html === drawn) return;
      var l0 = ov.querySelector('.ve-l'), top = l0 ? l0.scrollTop : 0;
      ov.innerHTML = html; drawn = html; ov.querySelector('.ve-l').scrollTop = top;
      return;
    }
    if(!document.getElementById('vev-css')){ var st = document.createElement('style'); st.id = 'vev-css'; st.textContent = CSS; document.head.appendChild(st); }
    ov = document.createElement('div'); ov.id = 'vev-ov';
    ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'งานรถของพรุ่งนี้ยังไม่เสร็จ');
    ov.innerHTML = html; drawn = html;
    ov.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('button'); if(!b || !shown) return;
      var s = shown, go = b.getAttribute('data-go');
      ack(ackId(s.date, s.round)); close();
      if(go === 'van') goVan(s.date, b.getAttribute('data-rid'));
      else if(go === 'jobs') goJobs(s.date, b.getAttribute('data-team'));
    });
    document.body.appendChild(ov);
    try{ ov.querySelector('[data-ok]').focus(); }catch(_){}
  }
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && document.getElementById('vev-ov')){ e.stopPropagation(); e.preventDefault(); }
  }, true);

  var held = null, busy = false, failedAt = 0;   // { date, at, day } the last read
  function read(date){
    if(busy) return;
    busy = true;
    O.get('/operations/van-jobs', { date: date }).then(function(j){
      busy = false; failedAt = 0; held = { date: date, at: Date.now(), day: j || {} }; check();
    }, function(e){ busy = false; failedAt = Date.now(); console.warn('[ops] evening reminder did not load · ' + (e && e.message)); });
  }
  function otherPopup(){
    var a = document.getElementById('agol-ov');
    return !!((a && a.style.display !== 'none') || document.getElementById('tdun-ov'));
  }
  function check(){
    var now = bkk(), round = dueRound(now), date = tomorrow(now);
    if(round < 0 || !(O.enabled ? O.enabled() : true) || !mayAssign() || acked(ackId(date, round))){ if(shown) close(); return; }
    var fresh = held && held.date === date && Date.now() - held.at < READ_MS;
    if(!fresh && !(failedAt && Date.now() - failedAt < RETRY_MS)) read(date);
    if(!held || held.date !== date) return;
    /* a new round asks with new figures, not with the ones the last round read */
    if(!shown && !fresh) return;
    var w = workOf(held.day);
    if(!w.pax && !w.unsent && !w.edited.length){ if(shown) close(); return; }
    if(!shown && otherPopup()) return;
    show(w, date, round, now);
  }
  window.laVanEveCheck = check;

  /* somebody arranges a van or ticks a sheet while the popup is open: read again */
  if(O.onChange && O.touches) O.onChange(function(change){
    if(shown && held && O.touches(change, O.VAN_DAY_KINDS, shown.date)){ held.at = 0; check(); }
  });
  setInterval(function(){ if(!document.hidden) check(); }, 10000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); });
})();
