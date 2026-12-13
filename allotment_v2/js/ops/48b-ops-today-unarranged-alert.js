/* ═══════════════════════════════════════════════════════════════════════════
   §todayUnarr (2026-12-14) · popup: today's trips still have bookings with no van / no boat
   Owner: "กรณีวันเดินทาง ถ้ายังไม่ได้จัดรถ จัดเรือ ควร popup เตือนด้วยเลยไหม" → "เอาแค่วันเดินทางเลย"
   = only bookings travelling TODAY (no next-day warning, no cut-off time).
   ───────────────────────────────────────────────────────────────────────────
   Figures: the By-trip answer of 72-ops-by-trip.js for today (GET /operations/by-trip?date=today, marine and land),
   warnings.van / warnings.boat {bookings, pax, by_route[{route_id, pax}]} — the same numbers as the NOTICE รถ / เรือ
   columns (pending approval and cancelled trips are already out; a pier login gets its own pier only).
   No extra request when the page already holds today's answer (shared cache).
   Who: a staff login that may edit operations (laCanEditArea('operations')) or admin; never an agent portal login.
   When: as soon as the login is known (§tdunFast), every 60 s while the window is in front, and when today's answer changes.
   The popup has no ✕; Esc and a click outside do nothing · "รับทราบ" quiets it for this open page until a programme's
   unarranged pax go UP (a new booking, a van taken off) · a refresh shows it again while anything is still unarranged.
   It waits while the Agent-online popup (§agOnlineAlert, #agol-ov) is on screen.
   Load order: after 48-ops-agent-online-alert.js. Classic script.
   ═══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  function esc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function me(){ return window.LA_ME || null; }
  function mayAssign(){
    var u = me(); if(!u) return false;
    if(u.portalOnly || u.portal_only) return false;
    if(u.role === 'admin') return true;
    return typeof window.laCanEditArea === 'function' ? !!window.laCanEditArea('operations') : false;
  }
  function today(){
    if(typeof window.bookingV2LocalYMD === 'function') return window.bookingV2LocalYMD(new Date());
    var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function route(id){ try{ return (typeof getRoute === 'function' ? getRoute(id) : null) || {}; }catch(_){ return {}; } }
  function famName(id){
    try{ var f = (typeof bookingV2RouteFamily === 'function') ? bookingV2RouteFamily(id) : null; if(f && f.name) return f.name; }catch(_){}
    return route(id).name || id;
  }

  /* today's figures: [{rid, name, color, dep, van, boat}] sorted by departure · null while the server has not answered */
  function read(){
    if(typeof window.laOpsByTripFor !== 'function') return null;
    var d = today(), a = window.laOpsByTripFor(d, false), b = window.laOpsByTripFor(d, true);
    if(!a && !b) return null;
    var by = {};
    [a, b].forEach(function(src, i){
      if(!src) return;
      var w = src.warnings || {};
      ((w.van && w.van.by_route) || []).forEach(function(x){ if(+x.pax){ (by[x.route_id] = by[x.route_id] || { van: 0, boat: 0 }).van += +x.pax; } });
      if(i === 0) ((w.boat && w.boat.by_route) || []).forEach(function(x){ if(+x.pax){ (by[x.route_id] = by[x.route_id] || { van: 0, boat: 0 }).boat += +x.pax; } });
    });
    var bookings = { van: 0, boat: 0 };
    [a, b].forEach(function(src, i){ if(!src) return; var w = src.warnings || {}; bookings.van += +(w.van && w.van.bookings) || 0; if(i === 0) bookings.boat += +(w.boat && w.boat.bookings) || 0; });
    var rows = Object.keys(by).map(function(rid){
      var r = route(rid);
      return { rid: rid, name: r.name || famName(rid), color: r.color || '#64748B', dep: (Array.isArray(r.times) && r.times[0]) || r.dep || '', pier: r.pier || '', van: by[rid].van, boat: by[rid].boat };
    }).sort(function(x, y){ return String(x.dep).localeCompare(String(y.dep)) || String(x.name).localeCompare(String(y.name)); });
    return { date: d, rows: rows, bookings: bookings };
  }

  var CSS = '#tdun-ov{position:fixed;inset:0;z-index:99990;background:rgba(0,15,76,.45);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,"Noto Sans Thai",system-ui,sans-serif}'
    + '#tdun-ov .td-c{background:#fff;border-radius:18px;width:min(640px,100%);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,15,76,.35);overflow:hidden;animation:tdIn .18s ease-out}'
    + '@keyframes tdIn{from{transform:translateY(10px) scale(.98);opacity:0}to{transform:none;opacity:1}}'
    + '#tdun-ov .td-h{background:#D92D20;color:#fff;padding:18px 22px 16px}'
    + '#tdun-ov .td-k{font-size:11px;font-weight:800;letter-spacing:.12em;opacity:.92}'
    + '#tdun-ov .td-t{font-size:22px;font-weight:800;margin-top:4px;line-height:1.3}'
    + '#tdun-ov .td-s{font-size:13.5px;margin-top:4px;opacity:.95}'
    + '#tdun-ov .td-s b{font-weight:800}'
    + '#tdun-ov .td-l{overflow:auto;padding:8px 16px}'
    + '#tdun-ov .td-r{display:flex;align-items:center;gap:12px;border:1.5px solid #F3C9C2;border-left:7px solid var(--rc);border-radius:12px;padding:12px 14px;margin:8px 0;background:#fff}'
    + '#tdun-ov .td-rn{flex:1;min-width:0}'
    + '#tdun-ov .td-rn b{display:block;font-size:17px;font-weight:800;color:#000F4C;line-height:1.3}'
    + '#tdun-ov .td-rn small{font-size:12px;color:#6B7690;font-weight:600}'
    + '#tdun-ov .td-x{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:92px;border-radius:10px;padding:6px 8px}'
    + '#tdun-ov .td-x b{font-size:26px;line-height:1;font-weight:800}'
    + '#tdun-ov .td-x span{font-size:11.5px;font-weight:800;margin-top:3px;white-space:nowrap}'
    + '#tdun-ov .td-x.van{background:#FFF1DE;color:#9A4A06}'
    + '#tdun-ov .td-x.boat{background:#FDECEA;color:#B42318}'
    + '#tdun-ov .td-x.z{background:#F1F5F9;color:#94A3B8}'
    + 'button.td-x{border:1.5px solid currentColor;font-family:inherit;cursor:pointer;transition:transform .1s,box-shadow .1s}'
    + 'button.td-x:hover{transform:translateY(-1px);box-shadow:0 4px 12px rgba(180,35,24,.22)}'
    + 'button.td-x i{font-style:normal;font-size:10.5px;font-weight:800;margin-top:3px;padding:1px 8px;border-radius:999px;background:currentColor}'
    + 'button.td-x i{color:#fff;-webkit-text-fill-color:#fff}'
    + 'button.td-x.van i{background:#C2580C} button.td-x.boat i{background:#D92D20}'
    + '@keyframes tdunFl{0%,100%{outline-color:rgba(217,45,32,0)}40%,60%{outline-color:rgba(217,45,32,1)}}'
    + 'tr.tdun-flash>td{outline:3px solid #D92D20;outline-offset:-2px;animation:tdunFl .65s ease 4}'
    + '#tdun-ov .td-f{display:flex;gap:10px;padding:14px 18px 18px;border-top:1px solid #E6EEF5;background:#F6F8FB;flex-wrap:wrap}'
    + '#tdun-ov .td-b{flex:1;min-width:150px;border-radius:12px;padding:13px 10px;font-weight:800;font-size:15px;font-family:inherit;cursor:pointer;border:1.5px solid #D92D20;background:#fff;color:#B42318}'
    + '#tdun-ov .td-b.van{border-color:#E07C24;color:#9A4A06}'
    + '#tdun-ov .td-b.ok{background:#000F4C;border-color:#000F4C;color:#fff}'
    + '#tdun-ov .td-n{font-size:11.5px;color:#6B7690;text-align:center;padding:0 18px 12px;background:#F6F8FB}';

  var PIER = { panwa: 'Panwa', tublamu: 'Tub Lamu', ranong: 'Ranong' };
  var acked = {};    // 'rid|van' / 'rid|boat' -> pax when acknowledged · this page only
  var openSig = '';
  /* §tdunGo (2026-12-14) · owner "พอกดหน้าจัด มันไม่พาไปที่บุคกิ้งเลย": the buttons now open By trip on today, filtered to that
     programme (when one is picked), and scroll to the red "ยังไม่จัดรถ" card / the "ยังไม่จัดเรือ" group, with a short flash. */
  function goAssign(kind, rid){
    try{ var n = document.querySelector('.nav-item[data-view="booking"]'); if(n && typeof nav === 'function') nav(n); }catch(_){}
    try{
      if(typeof _bkV2 === 'undefined') return;
      _bkV2.tab = 'bytrip'; _bkV2.filterDate = today(); _bkV2.filterRoute = rid || null; _bkV2.detailId = null;
      if(kind === 'van'){ _bkV2.vanAssignMode = true; _bkV2.boatAssignMode = false; _bkV2.reconfirmMode = false; }
      else { _bkV2.boatAssignMode = true; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false; }
      if(typeof bookingV2Render === 'function') bookingV2Render();
    }catch(_){}
    var sel = kind === 'van' ? 'tr.t2-unhd' : 'tr.t2-unbhd', t0 = Date.now();
    (function seek(){
      var el = document.querySelector(sel);
      if(!el){ if(Date.now() - t0 < 6000) setTimeout(seek, 250); return; }
      try{ el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }catch(_){ el.scrollIntoView(); }
      el.classList.remove('tdun-flash'); void el.offsetWidth; el.classList.add('tdun-flash');
      setTimeout(function(){ el.classList.remove('tdun-flash'); }, 2600);
    })();
  }
  function show(data){
    var rows = data.rows;
    var tv = rows.reduce(function(s, r){ return s + r.van; }, 0), tb = rows.reduce(function(s, r){ return s + r.boat; }, 0);
    var sig = rows.map(function(r){ return r.rid + ':' + r.van + ':' + r.boat; }).join(',');
    var ov = document.getElementById('tdun-ov');
    if(ov && sig === openSig) return;
    if(ov) ov.remove();
    if(!document.getElementById('tdun-css')){ var st = document.createElement('style'); st.id = 'tdun-css'; st.textContent = CSS; document.head.appendChild(st); }
    var d = new Date(data.date + 'T00:00:00');
    var dTxt = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    var cell = function(n, kind, label, rid){ return n ? '<button type="button" class="td-x ' + kind + '" data-go="' + kind + '" data-rid="' + esc(rid) + '" title="ไปที่บุคกิ้งของโปรแกรมนี้"><b>' + n + '</b><span>' + label + '</span><i>จัด &rarr;</i></button>' : '<div class="td-x z"><b>—</b><span>' + label + '</span></div>'; };
    var list = rows.map(function(r){
      return '<div class="td-r" style="--rc:' + esc(r.color) + '"><div class="td-rn"><b>' + esc(r.name) + '</b><small>' + (r.dep ? esc(r.dep) + ' · ' : '') + (r.pier ? esc(PIER[r.pier] || r.pier) + ' &middot; ' : '') + 'วันนี้ ' + esc(dTxt) + '</small></div>'
        + cell(r.van, 'van', 'ยังไม่จัดรถ', r.rid) + cell(r.boat, 'boat', 'ยังไม่ลงเรือ', r.rid) + '</div>';
    }).join('');
    ov = document.createElement('div'); ov.id = 'tdun-ov';
    ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="td-c"><div class="td-h"><div class="td-k">&#9888; TODAY · ' + esc(dTxt.toUpperCase()) + '</div>'
      + '<div class="td-t">ทริปวันนี้ยังจัดไม่ครบ</div>'
      + '<div class="td-s">' + (tv ? 'ยังไม่จัดรถ <b>' + tv + ' pax</b> (' + data.bookings.van + ' booking)' : '') + (tv && tb ? ' · ' : '') + (tb ? 'ยังไม่ลงเรือ <b>' + tb + ' pax</b> (' + data.bookings.boat + ' booking)' : '') + '</div></div>'
      + '<div class="td-l">' + list + '</div>'
      + '<div class="td-f">' + (tv ? '<button type="button" class="td-b van" data-go="van">&#128656; ไปจัดรถ</button>' : '') + (tb ? '<button type="button" class="td-b" data-go="boat">&#9973; ไปจัดเรือ</button>' : '')
      + '<button type="button" class="td-b ok" data-ok="1">&#10003; รับทราบ</button></div>'
      + '<div class="td-n">ต้องกด "รับทราบ" หรือปุ่มไปจัด ก่อนจึงจะปิดได้</div></div>';
    ov.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('button'); if(!b) return;
      rows.forEach(function(r){ acked[r.rid + '|van'] = r.van; acked[r.rid + '|boat'] = r.boat; });
      ov.remove(); openSig = '';
      var go = b.getAttribute('data-go'); if(go) goAssign(go, b.getAttribute('data-rid') || (rows.length === 1 ? rows[0].rid : null));
    });
    document.body.appendChild(ov);
    openSig = sig;
    try{ ov.querySelector('[data-ok]').focus(); }catch(_){}
  }
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && document.getElementById('tdun-ov')){ e.stopPropagation(); e.preventDefault(); }
  }, true);

  function check(){
    if(!(O.enabled ? O.enabled() : true) || !me() || !mayAssign()) return;
    var data = read(); if(!data) return;
    var open = document.getElementById('tdun-ov');
    if(!data.rows.length){ if(open){ open.remove(); openSig = ''; } return; }
    /* a programme pops when its unarranged pax went up since "รับทราบ" (or were never acknowledged) */
    var fresh = data.rows.some(function(r){ return r.van > (acked[r.rid + '|van'] || 0) || r.boat > (acked[r.rid + '|boat'] || 0); });
    if(!fresh && !open) return;
    var ag = document.getElementById('agol-ov');
    if(ag && ag.style.display !== 'none'){ setTimeout(check, 1500); return; }
    show(data);
  }
  window.laTodayUnarrCheck = check;

  if(typeof window.laOpsByTripOnLoad === 'function') window.laOpsByTripOnLoad(function(date){ if(date === today()) check(); });
  /* §tdunFast (2026-12-14) · owner "ให้เด้งไวกว่านี้ได้ไหม": ask for today's figures as soon as the login is known
     (was a fixed 6 s / 12 s); the popup shows the moment the answer lands (laOpsByTripOnLoad above). Then every 60 s (was 3 min). */
  (function boot(n){
    if((O.enabled ? O.enabled() : true) && me()){ check(); if(n < 60 && mayAssign() && !read()) setTimeout(function(){ boot(n + 1); }, 1000); return; }
    if(n < 60) setTimeout(function(){ boot(n + 1); }, 500);
  })(0);
  setInterval(function(){ if(!document.hidden) check(); }, 60000);
})();
