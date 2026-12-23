/* ═══════════════════════════════════════════════════════════════════════════
   §agOnlineAlert (2026-12-13) · a booking the agent made themselves (Agent Portal / Online) pops up
   Owner: "ต้องมีขึ้นใน Notice ด้วยว่า มีบุคกิ้งเข้ามา รอ Approve และต้องมี Popup เด้งเตือนด้วย
           ว่ามีบุคกิ้งจากเอเจ้นนี้ เข้า User ต้องกด รับทราบ ก่อน ถึงปิดได้"
   ───────────────────────────────────────────────────────────────────────────
   GET /v1/bookings?status=pending_approval&limit=100   the queue, whatever the travel date
       a booking is the agent's own when its pending approval has reason "agent_portal"
   Asked as soon as the login is known (§agolFast), after a booking change (change feed, 2 s calm, at most every 8 s)
   and every 60 s while the window is in front.
   · window.laAgOnlinePend  the waiting ones (By-trip NOTICE reads it · §agOnlineBig)
   · the popup: only for a login that may approve them (act-approve-portal / act-approve / admin);
     it has no ✕, Esc and a click outside do nothing · "รับทราบ" (or "รับทราบ · ไปหน้ารออนุมัติ") closes it.
     §agolAgain (owner 2026-12-14: "พอรีเฟรชใหม่ ต่อให้รับทราบ ถ้าไม่จัดการ ก็ควรขึ้นไหม") · "รับทราบ" quiets the popup for this open
     page only (kept in memory, not localStorage) · a refresh or a new login shows it again while the booking still waits.
   Load order: after 40-ops-bookings.js. Classic script.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  window.laAgOnlinePend = window.laAgOnlinePend || [];

  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function me(){ return window.LA_ME || null; }
  function mayApprove(){
    var u = me(); if(!u) return false;
    if(u.portalOnly || u.portal_only) return false;
    if(typeof window.laCanAct !== 'function') return u.role === 'admin';
    return window.laCanAct('act-approve-portal') || window.laCanAct('act-approve');
  }
  var acked = {};   /* §agolAgain · this page only */
  function ackRead(){ return acked; }
  function ackWrite(ids){ ids.forEach(function(id){ acked[id] = Date.now(); }); }

  function isPortal(b){
    var ap = (b && b.approvals) || [];
    for(var i = ap.length - 1; i >= 0; i--){
      var a = ap[i];
      if(a && a.kind === 'approval' && a.status === 'pending') return a.reason === 'agent_portal';
    }
    return false;
  }
  function agentName(id){
    try{ var a = (typeof sbGetAgent === 'function') ? sbGetAgent(id) : null; if(a && a.name) return a.name; }catch(_){}
    return id || '—';
  }
  function routeName(id){
    try{ var r = (typeof getRoute === 'function') ? getRoute(id) : null; if(r && r.name) return r.name; }catch(_){}
    return id || '';
  }
  /* §agolColor · owner: "popup ชื่อทริป วันเดินทาง จำนวน ชื่อเอเจ้น อิงสี ต้องชัดเจน"
     the agent's own colour (bookingV2AgentColor, the one on By trip's Agency cell) and the programme's colour (route.color) */
  function agentColor(id){ try{ var c = (typeof bookingV2AgentColor === 'function' && id) ? bookingV2AgentColor(id) : ''; return c || '#64748B'; }catch(_){ return '#64748B'; } }
  function routeColor(id){ try{ var r = (typeof getRoute === 'function') ? getRoute(id) : null; return (r && r.color) || '#0098BA'; }catch(_){ return '#0098BA'; } }
  function ink(bg){
    try{ if(typeof bookingV2ContrastInk === 'function') return bookingV2ContrastInk(bg); }catch(_){}
    var m = /^#?([0-9a-f]{6})$/i.exec(String(bg || '')); if(!m) return '#fff';
    var n = parseInt(m[1], 16), L = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return L > 0.6 ? '#1F2937' : '#fff';
  }
  function slim(b){
    var t = (b.trips || [])[0] || {};
    var ap = (b.approvals || []).filter(function(a){ return a && a.kind === 'approval' && a.status === 'pending'; }).pop() || {};
    return { id: b.id, code: b.voucher_ref || b.code || b.id, bk: b.code || '', vc: b.voucher_ref || '', agentId: b.agent_id || b.market_agent_id || '',
      lead: b.lead_pax || '', routeId: t.route_id || b.route_id || '', date: t.service_date || b.service_date || '',
      pax: (typeof b.pax === 'number' ? b.pax : (t.pax_total || 0)), total: +b.total || 0,
      at: ap.requested_at || b.created_at || '', by: ap.requested_by || '', raw: b };
  }
  function fmtDate(d){
    if(!d) return '';
    try{ return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }catch(_){ return d; }
  }
  function ago(iso){
    var t = Date.parse(iso || ''); if(!t) return '';
    var m = Math.max(0, Math.round((Date.now() - t) / 60000));
    if(m < 1) return 'เมื่อกี้'; if(m < 60) return m + ' นาทีที่แล้ว';
    var h = Math.round(m / 60); if(h < 24) return h + ' ชม.ที่แล้ว';
    return Math.round(h / 24) + ' วันที่แล้ว';
  }

  /* ── the popup ───────────────────────────────────────────────────────────── */
  var CSS = '#agol-ov{position:fixed;inset:0;z-index:100000;background:rgba(0,15,76,.45);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,"Noto Sans Thai",system-ui,sans-serif}'
    + '#agol-ov .agol-c{background:#fff;border-radius:18px;width:min(620px,100%);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,15,76,.35);overflow:hidden;animation:agolIn .18s ease-out}'
    + '@keyframes agolIn{from{transform:translateY(10px) scale(.98);opacity:0}to{transform:none;opacity:1}}'
    + '#agol-ov .agol-h{background:#0098BA;color:#fff;padding:18px 22px 16px}'
    + '#agol-ov .agol-k{font-size:11px;font-weight:800;letter-spacing:.12em;opacity:.9}'
    + '#agol-ov .agol-t{font-size:21px;font-weight:800;margin-top:4px;line-height:1.3}'
    + '#agol-ov .agol-s{font-size:13px;margin-top:4px;opacity:.92}'
    + '#agol-ov .agol-l{overflow:auto;padding:6px 16px 8px}'
    + '#agol-ov .agol-r{border:2px solid var(--ac);border-radius:14px;overflow:hidden;margin:10px 2px}'
    + '#agol-ov .agol-ag{font-size:19px;font-weight:800;padding:9px 14px;display:flex;align-items:center;gap:10px;line-height:1.25}'
    + '#agol-ov .agol-agk{font-size:10px;font-weight:800;letter-spacing:.12em;opacity:.8;border:1.5px solid currentColor;border-radius:5px;padding:1px 6px}'
    + '#agol-ov .agol-b2{display:flex;align-items:stretch;gap:14px;padding:12px 14px;background:#fff}'
    + '#agol-ov .agol-dt{flex:none;width:78px;text-align:center;border-radius:10px;background:#000F4C;color:#fff;padding:6px 4px;display:flex;flex-direction:column;justify-content:center}'
    + '#agol-ov .agol-dt b{font-size:32px;line-height:1;font-weight:800}'
    + '#agol-ov .agol-dt span{font-size:12px;font-weight:800;letter-spacing:.06em;margin-top:3px}'
    + '#agol-ov .agol-dt small{font-size:11.5px;opacity:.8;font-weight:600}'
    + '#agol-ov .agol-tr{flex:1;min-width:0;border-left:6px solid var(--rc);padding-left:12px;display:flex;flex-direction:column;justify-content:center}'
    + '#agol-ov .agol-rn{font-size:18px;font-weight:800;color:#000F4C;line-height:1.3;display:flex;align-items:center;gap:8px}'
    + '#agol-ov .agol-rn i{flex:none;width:12px;height:12px;border-radius:50%;background:var(--rc)}'
    + '#agol-ov .agol-ln{font-size:13.5px;color:#33415C;margin-top:4px}'
    + '#agol-ov .agol-m{font-size:11.5px;color:#6B7690;margin-top:3px;font-family:"DM Mono",ui-monospace,monospace}'
    + '#agol-ov .agol-px{flex:none;min-width:74px;text-align:center;border-radius:10px;background:#E6F7FB;color:#005E75;padding:6px 8px;display:flex;flex-direction:column;justify-content:center}'
    + '#agol-ov .agol-px b{font-size:34px;line-height:1;font-weight:800}'
    + '#agol-ov .agol-px small{font-size:12px;font-weight:800;letter-spacing:.06em}'
    + '#agol-ov .agol-px em{font-style:normal;font-size:11px;color:#2C6E80;margin-top:3px;white-space:nowrap}'
    + '#agol-ov .agol-of{margin-left:auto;font-size:13px;font-weight:800;background:rgba(255,255,255,.92);color:#000F4C;border-radius:999px;padding:2px 10px}'
    + '#agol-ov .agol-grp{border:2.5px dashed #F59E0B;background:#FFFBEB;border-radius:16px;padding:4px 8px 2px;margin:10px 0}'
    + '#agol-ov .agol-gh{font-size:15.5px;font-weight:700;color:#92400E;padding:8px 6px 0}'
    + '#agol-ov .agol-gh b{font-size:17px;color:#B45309}'
    + '#agol-ov .agol-gh small{display:block;font-size:12.5px;font-weight:600;color:#A16207;margin-top:2px}'
    + '#agol-ov .agol-acts{display:flex;justify-content:flex-end;padding:0 14px 12px;background:#fff}'
    + '#agol-ov .agol-acts.dup{align-items:center;justify-content:space-between;gap:12px;background:#FDECEA;padding:10px 14px;font-size:14px;font-weight:700;color:#B42318}'
    + '#agol-ov .agol-ap.dup{background:#B42318!important;box-shadow:none;white-space:nowrap}'
    + '#agol-ov .agol-ap{border:0;border-radius:10px;background:#0C8A5B;color:#fff;font-weight:800;font-size:14.5px;font-family:inherit;padding:9px 18px;cursor:pointer;box-shadow:0 3px 10px rgba(12,138,91,.3)}'
    + '#agol-ov .agol-ap:hover{filter:brightness(1.07)}'
    + '#agol-ov .agol-f{display:flex;gap:10px;padding:14px 18px 18px;border-top:1px solid #E6EEF5;background:#F6F8FB}'
    + '#agol-ov .agol-b{flex:1;border-radius:12px;padding:13px 10px;font-weight:800;font-size:15px;font-family:inherit;cursor:pointer;border:1.5px solid #0098BA;background:#fff;color:#00809B}'
    + '#agol-ov .agol-b.ok{background:#0098BA;color:#fff;box-shadow:0 4px 12px rgba(0,152,186,.35)}'
    + '#agol-ov .agol-n{font-size:11.5px;color:#6B7690;text-align:center;padding:0 18px 12px;background:#F6F8FB}';

  var shown = null;   // ids in the open popup
  function popup(list){
    if(!list.length) return;
    var ov = document.getElementById('agol-ov');
    if(ov) ov.remove();
    if(!document.getElementById('agol-css')){ var st = document.createElement('style'); st.id = 'agol-css'; st.textContent = CSS; document.head.appendChild(st); }
    var ags = []; list.forEach(function(x){ var n = agentName(x.agentId); if(ags.indexOf(n) < 0) ags.push(n); });
    /* §agolGroup (owner 2026-12-14: "บุคกิ้งมันเข้ามาพร้อมกันเหรอ ตอนที่เรากด ทำไมไม่เห็นว่ามี 2 อัน")
       an agent often books one customer's trips as separate bookings with the same voucher (ET-20261213-01: Marian,
       Whale Shark 14 Dec + Krabi 15 Dec, 6 min apart) · those sit together in one framed group headed
       "ลูกค้าเดียวกัน N ทริป" and each card says "ทริป i/N", so the second one is never missed */
    var gkey = function(x){ return (x.agentId || '') + '|' + String(x.vc || x.lead || x.id).trim().toLowerCase(); };
    var gN = {}; list.forEach(function(x){ var k = gkey(x); gN[k] = (gN[k] || 0) + 1; });
    var firstAt = {}; list.forEach(function(x, i){ var k = gkey(x); if(firstAt[k] == null) firstAt[k] = i; });
    list = list.slice().sort(function(a, b){ var ka = gkey(a), kb = gkey(b); return (firstAt[ka] - firstAt[kb]) || String(a.date).localeCompare(String(b.date)); });
    var gI = {};
    /* §portalDup · a booking staff keyed already: the card names it and its button opens the comparison (bookingV2ApprAsk does that by itself) */
    var dupOf = {};
    list.forEach(function(x){ if(!x.raw || !x.raw.possible_duplicate || typeof bookingV2PortalDup !== 'function') return;
      try{ var d = bookingV2PortalDup(localOf(x)); if(d.length) dupOf[x.id] = d[0]; }catch(_){} });
    var card = function(x){
      var ac = agentColor(x.agentId), rc = routeColor(x.routeId), d = x.date ? new Date(x.date + 'T00:00:00') : null;
      var dd = d ? d.getDate() : '', mm = d ? d.toLocaleDateString('en-GB', { month: 'short' }).toUpperCase() : '', wd = d ? d.toLocaleDateString('en-GB', { weekday: 'short' }) : '', yy = d ? d.getFullYear() : '';
      return '<div class="agol-r" style="--ac:' + ac + ';--rc:' + rc + '">'
        + '<div class="agol-ag" style="background:' + ac + ';color:' + ink(ac) + '"><span class="agol-agk">AGENT</span>' + esc(agentName(x.agentId))
        +   (gN[gkey(x)] > 1 ? '<span class="agol-of">ทริป ' + (gI[gkey(x)] = (gI[gkey(x)] || 0) + 1) + '/' + gN[gkey(x)] + '</span>' : '') + '</div>'
        + '<div class="agol-b2">'
        +   '<div class="agol-dt"><b>' + dd + '</b><span>' + esc(mm) + ' ' + yy + '</span><small>' + esc(wd) + '</small></div>'
        +   '<div class="agol-tr"><div class="agol-rn"><i></i>' + esc(routeName(x.routeId)) + '</div>'
        +     '<div class="agol-ln">' + esc(x.lead || '—') + '</div>'
        +     '<div class="agol-m">' + (x.bk ? esc(x.bk) + ' · ' : '') + (x.vc ? 'VC ' + esc(x.vc) : '') + (x.at ? ' · ' + esc(ago(x.at)) : '') + '</div></div>'
        +   '<div class="agol-px"><b>' + (x.pax || 0) + '</b><small>pax</small>' + (x.total ? '<em>฿' + x.total.toLocaleString() + '</em>' : '') + '</div>'
        + '</div>'
        + (dupOf[x.id]
            ? '<div class="agol-acts dup"><span>&#9888; ซ้ำกับใบ <b>' + esc(dupOf[x.id].code) + '</b> ที่ลงไว้แล้ว</span><button type="button" class="agol-ap dup" data-ap="' + esc(x.id) + '">เทียบ / ปิดใบซ้ำ</button></div>'
            : '<div class="agol-acts"><button type="button" class="agol-ap" data-ap="' + esc(x.id) + '">&#10003; อนุมัติใบนี้</button></div>')
        + '</div>';
    };
    var rows = '', done = {};
    list.forEach(function(x){
      var k = gkey(x); if(done[k]) return; done[k] = 1;
      var g = list.filter(function(y){ return gkey(y) === k; });
      if(g.length < 2){ rows += card(x); return; }
      var pax = g.reduce(function(s2, y){ return s2 + (+y.pax || 0); }, 0);
      rows += '<div class="agol-grp"><div class="agol-gh">&#128279; ลูกค้าเดียวกัน <b>' + g.length + ' ทริป</b> · ' + esc(x.lead || '—') + (x.vc ? ' · VC ' + esc(x.vc) : '') + ' · ' + pax + ' pax รวม'
        + '<small>Agent จองแยกเป็น ' + g.length + ' ใบ · ต้องอนุมัติทีละใบ</small></div>' + g.map(card).join('') + '</div>';
    });
    ov = document.createElement('div'); ov.id = 'agol-ov';
    ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="agol-c"><div class="agol-h"><div class="agol-k">&#127760; AGENT จองเอง · ONLINE</div>'
      + '<div class="agol-t">มีบุคกิ้งใหม่จาก ' + esc(ags.length === 1 ? ags[0] : (ags.length + ' เอเจนต์')) + '</div>'
      + '<div class="agol-s">' + list.length + ' booking' + (Object.keys(gN).length < list.length ? ' (' + Object.keys(gN).length + ' ลูกค้า)' : '') + ' · ยังไม่มีพนักงานเช็ค · รอ Approve</div></div>'
      + '<div class="agol-l">' + rows + '</div>'
      + '<div class="agol-f"><button type="button" class="agol-b" data-go="1">รับทราบ · ไปหน้ารออนุมัติ</button><button type="button" class="agol-b ok" data-ok="1">&#10003; รับทราบ</button></div>'
      + '<div class="agol-n">ต้องกด "รับทราบ" ก่อนจึงจะปิดได้</div></div>';
    /* no ✕ · a click outside and Esc do nothing */
    ov.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('button'); if(!b) return;
      /* §agolApprove · owner: "มันสามารถกดอนุมัติจาก Popup เลยได้ไหม" · the same Approve sheet as the Pending approval tab
         (bookingV2ApprAsk → its own confirm, the server records the login) · this popup steps aside while the sheet is open
         and comes back with the bookings still waiting; an approved one counts as acknowledged */
      var apId = b.getAttribute('data-ap');
      if(apId){ approveOne(list, apId, ov); return; }
      ackWrite(list.map(function(x){ return x.id; }));
      ov.remove(); shown = null;
      if(b.getAttribute('data-go')){
        try{ var n = document.querySelector('.nav-item[data-view="booking"]'); if(n && typeof nav === 'function') nav(n); }catch(_){}
        try{ if(typeof bookingV2SwitchTab === 'function') bookingV2SwitchTab('approvals'); }catch(_){}
      }
    });
    document.body.appendChild(ov);
    shown = list.map(function(x){ return x.id; });
    try{ ov.querySelector('[data-ok]').focus(); }catch(_){}
  }
  function localOf(x){
    var L = (typeof SB_BOOKINGS !== 'undefined') ? SB_BOOKINGS : [];
    var f = function(){ return L.find(function(b){ return b && (b.opsId === x.id || b.id === x.id); }); };
    var b = f();
    if(!b && x.raw && O.bookings && typeof O.bookings.upsert === 'function'){ try{ O.bookings.upsert(x.raw); }catch(_){} b = f(); }
    return b || null;
  }
  function approveOne(list, id, ov){
    var x = list.filter(function(y){ return y.id === id; })[0]; if(!x) return;
    var b = localOf(x);
    if(!b || typeof bookingV2ApprAsk !== 'function'){ alert('เปิดใบนี้ไม่ได้ · ไปอนุมัติที่หน้ารออนุมัติแทนนะครับ'); return; }
    ov.style.display = 'none';
    try{ bookingV2ApprAsk(b.id, 'approve'); }catch(err){ ov.style.display = ''; return; }
    var t0 = Date.now();
    (function wait(){
      if(document.getElementById('apk-ov') && Date.now() - t0 < 30 * 60000){ setTimeout(wait, 300); return; }
      var done = !b || b.status !== 'pending_approval';
      var rest = done ? list.filter(function(y){ return y.id !== id; }) : list;
      if(done) ackWrite([id]);
      ov.remove(); shown = null;
      if(rest.length) popup(rest);
    })();
  }
  document.addEventListener('keydown', function(e){
    var o = document.getElementById('agol-ov');
    if(e.key === 'Escape' && o && o.style.display !== 'none'){ e.stopPropagation(); e.preventDefault(); }
  }, true);

  /* ── asking the server ───────────────────────────────────────────────────── */
  var busy = false, lastAt = 0, lastSig = '';
  function check(){
    if(busy || !(O.enabled ? O.enabled() : true)) return;
    if(!me()) return;
    busy = true; lastAt = Date.now();
    O.get('/v1/bookings', { status: 'pending_approval', limit: 100 }).then(function(j){
      var list = ((j && j.bookings) || []).filter(isPortal).map(slim);
      window.laAgOnlinePend = list;
      var sig = list.map(function(x){ return x.id; }).sort().join(',');
      if(sig !== lastSig){
        lastSig = sig;
        /* the By-trip NOTICE line follows the count */
        try{ if(typeof _bkV2 !== 'undefined' && _bkV2.tab === 'bytrip' && typeof bookingV2RenderKeep === 'function') bookingV2RenderKeep(); }catch(_){}
      }
      if(!mayApprove()) return;
      var ack = ackRead();
      var fresh = list.filter(function(x){ return !ack[x.id]; });
      if(!fresh.length) return;
      if(shown && fresh.every(function(x){ return shown.indexOf(x.id) >= 0; })) return;
      popup(fresh);
    }, function(e){ try{ console.warn('[ops] agent online check · ' + (e && e.message)); }catch(_){} })
      .then(function(){ busy = false; }, function(){ busy = false; });
  }
  window.laAgOnlineCheck = check;

  var calm = null;
  if(O.onChange) O.onChange(function(change){
    if(!change || change.kind !== 'booking') return;
    clearTimeout(calm);
    calm = setTimeout(function(){ if(Date.now() - lastAt > 8000) check(); }, 2000);
  });
  /* §agolFast (2026-12-14) · owner "ให้เด้งไวกว่านี้ได้ไหม": first ask as soon as the login is known (was a fixed 4 s),
     then every 60 s (was 3 min); a booking change asks again after 2 s calm (was 5 s, at most once per 8 s, was 20 s). */
  (function boot(n){
    if((O.enabled ? O.enabled() : true) && me()){ check(); return; }
    if(n < 60) setTimeout(function(){ boot(n + 1); }, 500);
  })(0);
  setInterval(function(){ if(!document.hidden) check(); }, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && Date.now() - lastAt > 60000) check(); });
})();
