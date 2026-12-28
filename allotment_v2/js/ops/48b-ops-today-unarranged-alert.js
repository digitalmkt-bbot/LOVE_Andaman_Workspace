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
   §tdunList (2026-12-22) · owner "ควรโชว์รายละเอียด ด้วย กี่คน agent อะไร รับที่ไหน": under each programme, the bookings behind the
   figures (pax, agent, lead name, voucher, pickup place + area + time). The answer above has no booking list for them, so the
   rows are the day's bookings (bookingV2OpsEnsureDay + the van groups of the day) that have no van / boat, by By trip's own rule.
   The figures stay the server's: when the rows add up to fewer pax, a line says how many are missing from the list.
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
    var rows = Object.keys(by).map(function(rid){
      var r = route(rid);
      return { rid: rid, name: r.name || famName(rid), color: r.color || '#64748B', dep: (Array.isArray(r.times) && r.times[0]) || r.dep || '', pier: r.pier || '', van: by[rid].van, boat: by[rid].boat };
    }).sort(function(x, y){ return String(x.dep).localeCompare(String(y.dep)) || String(x.name).localeCompare(String(y.name)); });
    return { date: d, rows: rows };
  }

  /* ── §tdunList · the bookings behind the figures ── */
  var DEAD = ['cancelled', 'rejected', 'cancelled_weather', 'pending_approval'];
  var loadedFor = '', loadState = '', failedAt = 0;   // the figures the bookings were last read for · 'loading' | 'ok' | 'failed'
  function fn(name){ return typeof window[name] === 'function' ? window[name] : null; }
  function agentOf(b){
    var a = null, n = null;
    try{ a = fn('sbGetAgentFor') ? window.sbGetAgentFor(b) : null; }catch(_){}
    try{ if(!a && fn('laAgentNameOf')) n = window.laAgentNameOf(b.agentId); }catch(_){}
    var col = ''; try{ col = (b.agentId && fn('bookingV2AgentColor')) ? window.bookingV2AgentColor(b.agentId) : ''; }catch(_){}
    return { name: (a && a.name) || (n && n.name) || b.agentId || 'ไม่ระบุ agent', col: col || '#64748B' };
  }
  function areaName(id, text){ var a = null; try{ a = (id && fn('bookingV2GetArea')) ? window.bookingV2GetArea(id) : null; }catch(_){} return (a && a.name) || text || ''; }
  function selfPart(s){ try{ return !!(fn('bookingV2SplitIsSelf') && window.bookingV2SplitIsSelf(s)); }catch(_){ return false; } }
  function inkOn(col){ try{ if(fn('bookingV2ContrastInk')) return window.bookingV2ContrastInk(col); }catch(_){} return '#fff'; }
  var PK = ['ad', 'chd', 'inf', 'foc'];
  function bdOf(p){ var o = {}; PK.forEach(function(k){ o[k] = fn('bookingV2PaxTot') ? (+window.bookingV2PaxTot(p || {}, k) || 0) : (+(p || {})[k] || 0); }); return o; }
  function bdPart(x){ var q = fn('bkSplitPax') ? window.bkSplitPax(x) : x, o = {}; PK.forEach(function(k){ o[k] = +(q || {})[k] || 0; }); return o; }
  function sum(p){ return (+p.ad || 0) + (+p.chd || 0) + (+p.inf || 0) + (+p.foc || 0); }

  /* one programme: [{key, van, boat (pax still without one), agent, lead, vc, place, area, time}] */
  function rowsOf(r, date){
    var out = [], late = [], all = [];
    try{ all = SB_BOOKINGS; }catch(_){}
    (all || []).forEach(function(b){
      if(!b || DEAD.indexOf(b.status) >= 0 || b.bookingType === 'transfer_only') return;
      (b.trips || []).forEach(function(t){
        if(!t || t.date !== date || t.routeId !== r.rid) return;
        var o = (fn('bkOpsRead') ? window.bkOpsRead(b, date) : b.ops) || {};
        var pax = fn('bookingV2PaxAllTot') ? window.bookingV2PaxAllTot(t.pax || {}) : sum(t.pax || {});
        if(!pax) return;
        var pt = null; try{ pt = fn('tcxPtOf') ? window.tcxPtOf(b, date) : null; }catch(_){}
        var gone = false; try{ gone = !!fn('ckLostByType') && (+(window.ckLostByType(b, date) || {}).total || 0) >= pax; }catch(_){}
        var ag = agentOf(b);
        var base = { bid: b.id, key: b.id, van: 0, boat: 0, agent: ag, lead: b.leadPax || '', vc: b.voucherRef || b.code || b.id,
          place: b.hotelName || b.pickup || '', area: areaName(b.pickupAreaId, b.pickupArea),
          time: o.pickupTimeFinal || t.pickupTime || b.pickupTime || '', self: false, ovn: !!t.ovnLeg, bd: bdOf(t.pax), part: false };
        var zone = (fn('bookingV2EffZone') ? window.bookingV2EffZone(b, t) : '') || t.zone || b.pickupZone || 'NoTransfer';
        base.self = !!b.pickupSelf || zone === 'NoTransfer' || zone === 'NT';
        var put = function(x){ (x.ovn ? late : out).push(x); };
        var sp = Array.isArray(o.boatSplits) && o.boatSplits.length > 1 ? o.boatSplits : null;
        if(r.boat && !pt && !t.charterBoatId){
          if(sp){
            var nb = { ad: 0, chd: 0, inf: 0, foc: 0 };
            sp.forEach(function(x){ if(x && !x.boatId){ var q = bdPart(x); PK.forEach(function(k){ nb[k] += q[k]; }); } });
            base.boat = sum(nb); if(base.boat) base.bd = nb;
          }
          else if(!o.boatId) base.boat = pax;
        }
        var vs = Array.isArray(o.vanSplits) && o.vanSplits.length ? o.vanSplits : null;
        if(r.van && !base.self && !gone && !(pt && pt.van === 'partner')){
          if(!vs){ if(!o.vanId){ base.van = pax; base.bd = bdOf(t.pax); } }
          else vs.forEach(function(s, i){
            if(!s || s.vanId || selfPart(s) || !(+s.pax || sum(s))) return;
            var n = +s.pax || sum(s), own = !s.main && (s.pickHotel || s.pickAreaId);
            base.part = true;   // its van is on the part's own row
            put(Object.assign({}, base, { key: b.id + '@' + i, boat: 0, noBoat: !!base.boat, van: n, bd: bdPart(s), part: false, lead: base.lead + (s.altWho ? ' · ' + s.altWho : '') },
              own ? { place: s.pickHotel || '', area: areaName(s.pickAreaId, ''), time: s.pickTime || '' } : {}));
          });
        }
        if(base.van || base.boat) put(base);
      });
    });
    /* the way back of an overnight has no hotel pickup: listed only while the server's own figure still has room for it */
    var have = out.reduce(function(n, x){ return n + x.van; }, 0);
    late.forEach(function(x){ if(!x.van || have + x.van <= r.van){ have += x.van; out.push(x); } });
    return out.sort(function(x, y){ var a = x.time || '~', c = y.time || '~'; return (a < c ? -1 : a > c ? 1 : 0) || String(x.agent.name).localeCompare(String(y.agent.name)); });
  }
  /* the day's bookings, then its van groups · read again each time the server's figures change */
  function loadRows(date, sig){
    if(loadedFor === date + '|' + sig && !(loadState === 'failed' && Date.now() - failedAt > 50000)) return;   // a failed read is tried again by the 60 s check
    loadedFor = date + '|' + sig; loadState = 'loading';
    var mine = loadedFor;
    var books = null; try{ books = fn('bookingV2OpsEnsureDay') ? window.bookingV2OpsEnsureDay(date) : null; }catch(_){}
    var failed = false;
    Promise.resolve(books).then(function(j){ if(books && !j) failed = true; }, function(){ failed = true; })
      .then(function(){ return (!failed && O.vans && O.vans.loadDay) ? O.vans.loadDay(date) : null; }).catch(function(){})
      .then(function(){ if(loadedFor !== mine) return; loadState = failed ? 'failed' : 'ok'; failedAt = Date.now(); if(document.getElementById('tdun-ov')) check(); });
  }
  var LIST_MAX = 10, more = {};   // rid -> true once "ดูอีก" is pressed
  function listHtml(r, date){
    var rows = rowsOf(r, date);
    var sv = rows.reduce(function(n, x){ return n + x.van; }, 0), sb = rows.reduce(function(n, x){ return n + x.boat; }, 0);
    if(loadState !== 'ok' && (sv < r.van || sb < r.boat)) return '<div class="td-w">' + (loadState === 'failed' ? 'โหลดรายชื่อไม่สำเร็จ · ดูใน By trip' : 'กำลังโหลดรายชื่อ…') + '</div>';
    var shown = more[r.rid] ? rows : rows.slice(0, LIST_MAX);
    /* §tdunTable · owner: Agent (own colour) | AD CHD INF FOC | pickup | van | boat, one line per booking */
    var st = function(bad, txt, lab){ return '<span class="td-st' + (bad ? ' bad' : '') + '" data-l="' + lab + '"><b>' + txt + '</b></span>'; };
    var h = '<div class="td-bk td-hd"><span>Agent</span><span class="td-n4"><span>AD</span><span>CHD</span><span>INF</span><span>FOC</span></span><span>ที่รับ</span><span>เวลา</span><span>รถ</span><span>เรือ</span></div>'
      + shown.map(function(x){
      var none = !x.self && !x.ovn && !x.place && !x.area, noBoat = x.boat || x.noBoat;
      var where = x.ovn ? 'รับกลับจากเกาะ' : x.self ? 'มาเองที่ท่า' : none ? 'ยังไม่ระบุจุดรับ' : (x.place || x.area);
      var area = (!x.self && !x.ovn && x.place && x.area && x.area.toLowerCase() !== String(x.place).toLowerCase()) ? x.area : '';
      return '<button type="button" class="td-bk" data-go="' + (x.van ? 'van' : 'boat') + '" data-rid="' + esc(r.rid) + '" data-key="' + esc(x.key) + '" data-bid="' + esc(x.bid) + '" title="' + esc([x.lead, x.vc].filter(Boolean).join(' · ')) + '">'
        + '<span class="td-ag" style="background:' + esc(x.agent.col) + ';color:' + esc(inkOn(x.agent.col)) + '">' + esc(x.agent.name) + '</span>'
        + '<span class="td-n4">' + PK.map(function(k){ return '<span data-l="' + k.toUpperCase() + '"' + (x.bd[k] ? '' : ' class="z"') + '>' + (x.bd[k] || '0') + '</span>'; }).join('') + '</span>'
        + '<span class="td-pk' + (none ? ' no' : '') + '">' + esc(where) + (area ? '<em>' + esc(area) + '</em>' : '') + '</span>'
        + '<span class="td-tm">' + (x.time && !x.self && !x.ovn ? esc(x.time) : '') + '</span>'
        + (x.van ? st(1, 'ยังไม่จัด', 'รถ') : st(0, x.self ? 'มาเอง' : x.part ? 'แยกรับ' : 'จัดแล้ว', 'รถ'))
        + (noBoat ? st(1, 'ยังไม่จัด', 'เรือ') : st(0, 'จัดแล้ว', 'เรือ')) + '</button>';
    }).join('');
    if(rows.length > shown.length) h += '<button type="button" class="td-mo" data-more="' + esc(r.rid) + '">ดูอีก ' + (rows.length - shown.length) + ' booking</button>';
    var miss = []; if(sv < r.van) miss.push('รถ ' + (r.van - sv)); if(sb < r.boat) miss.push('เรือ ' + (r.boat - sb));
    if(miss.length) h += '<div class="td-w">อีก ' + miss.join(' · ') + ' pax ไม่อยู่ในรายการนี้ · ดูใน By trip</div>';
    return h;
  }

  var CSS = '#tdun-ov{position:fixed;inset:0;z-index:99990;background:rgba(0,15,76,.45);display:flex;align-items:center;justify-content:center;padding:20px;font-family:Inter,"Noto Sans Thai",system-ui,sans-serif}'
    + '#tdun-ov .td-c{background:#fff;border-radius:18px;width:min(1040px,100%);max-height:86vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(0,15,76,.35);overflow:hidden;animation:tdIn .18s ease-out}'
    + '@keyframes tdIn{from{transform:translateY(10px) scale(.98);opacity:0}to{transform:none;opacity:1}}'
    + '#tdun-ov .td-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;padding:18px 22px 14px;border-top:5px solid #D92D20;border-bottom:1px solid #E6EBF2}'
    + '#tdun-ov .td-t{font-size:19px;font-weight:800;color:#B42318;line-height:1.3}'
    + '#tdun-ov .td-d{flex:none;font-size:13px;font-weight:600;color:#6B7690}'
    + '#tdun-ov .td-l{overflow:auto;padding:0 22px 8px}'
    + '#tdun-ov .td-r{border:1px solid #DCE3EC;border-radius:12px;overflow:hidden;margin:14px 0}'
    + '#tdun-ov .td-rn{display:flex;align-items:center;flex-wrap:wrap;gap:4px 14px;background:var(--rc);color:var(--ri);padding:11px 16px;font-size:14px}'
    + '#tdun-ov .td-rn b{font-size:17px;font-weight:800;line-height:1.3}'
    + '#tdun-ov .td-rn u{text-decoration:none;margin-left:auto;font-weight:700}'
    + '#tdun-ov .td-bk{display:grid;grid-template-columns:minmax(150px,1.1fr) 176px minmax(180px,1.8fr) 100px 84px 84px;align-items:center;gap:0 14px;width:100%;box-sizing:border-box;text-align:left;background:none;border:0;border-top:1px solid #E9EDF3;padding:8px 16px;font-family:inherit;font-size:14px;line-height:1.4;color:#1F2A44;cursor:pointer}'
    + '#tdun-ov button.td-bk:hover{background:#F6F8FB}'
    + '#tdun-ov .td-hd{border-top:0;background:#F3F5F9;color:#5A6680;font-size:12px;font-weight:700;padding:7px 16px;cursor:default}'
    + '#tdun-ov .td-ag{border-radius:7px;padding:6px 10px;font-weight:700;overflow-wrap:anywhere}'
    + '#tdun-ov .td-n4{display:grid;grid-template-columns:repeat(4,1fr);text-align:center;font-variant-numeric:tabular-nums}'
    + '#tdun-ov button .td-n4 span{font-size:16px;font-weight:800;color:#000F4C}#tdun-ov button .td-n4 .z{color:#B3BCCB;font-weight:500}'
    + '#tdun-ov .td-pk{font-weight:700;overflow-wrap:anywhere}#tdun-ov .td-pk.no{color:#B42318}'
    + '#tdun-ov .td-pk em{font-style:normal;font-weight:400;color:#5A6680;margin-left:7px}'
    + '#tdun-ov .td-tm{white-space:nowrap;font-size:13.5px}'
    + '#tdun-ov .td-st{font-size:13px;color:#6B7690;white-space:nowrap}#tdun-ov .td-st b{font-weight:inherit}#tdun-ov .td-st.bad b{display:inline-block;background:#D92D20;color:#fff;font-weight:800;border-radius:7px;padding:3px 9px}'
    + '#tdun-ov .td-mo{width:100%;border:0;border-top:1px solid #EDF0F5;background:none;color:#0F5FA8;font-weight:700;font-size:13px;font-family:inherit;padding:11px 0;cursor:pointer}'
    + '#tdun-ov .td-w{border-top:1px solid #EDF0F5;padding:10px 16px;font-size:12.5px;color:#6B7690}'
    + '#tdun-ov .td-f{display:flex;justify-content:flex-end;gap:10px;padding:14px 22px 18px;border-top:1px solid #E6EBF2}'
    + '#tdun-ov .td-b{flex:0 1 170px;min-width:0;border-radius:11px;padding:12px 8px;font-weight:700;font-size:14.5px;font-family:inherit;cursor:pointer;border:1px solid #C9D2DF;background:#fff;color:#000F4C}'
    + '#tdun-ov .td-b.go{background:#000F4C;border-color:#000F4C;color:#fff}'
    + '@keyframes tdunFl{0%,100%{outline-color:rgba(217,45,32,0)}40%,60%{outline-color:rgba(217,45,32,1)}}'
    + 'tr.tdun-flash>td{outline:3px solid #D92D20;outline-offset:-2px;animation:tdunFl .65s ease 4}'
    + '@media(max-width:760px){#tdun-ov{padding:10px}#tdun-ov .td-h{padding:14px 16px 12px}#tdun-ov .td-l{padding:0 10px 4px}#tdun-ov .td-r{margin:10px 0}#tdun-ov .td-f{padding:12px 14px 14px;gap:8px}#tdun-ov .td-b{flex:1}'
    + '#tdun-ov .td-rn{padding:10px 12px}#tdun-ov .td-rn b{width:100%;font-size:16px}#tdun-ov .td-hd{display:none}'
    + '#tdun-ov .td-bk{grid-template-columns:1fr auto;gap:7px 12px;padding:11px 12px}#tdun-ov .td-ag{justify-self:start}#tdun-ov .td-tm{grid-row:2;grid-column:2;text-align:right;line-height:20px}#tdun-ov .td-pk{grid-row:2;grid-column:1}'
    + '#tdun-ov .td-n4{grid-row:1;grid-column:2;grid-template-columns:repeat(4,30px)}#tdun-ov .td-n4 span::before{content:attr(data-l);display:block;font-size:10.5px;font-weight:700;color:#6B7690;line-height:1.2}'
    + '#tdun-ov .td-st{grid-row:3}#tdun-ov .td-st::before{content:attr(data-l) " ";font-weight:400;color:#6B7690}}';

  var PIER = { panwa: 'Panwa', tublamu: 'Tub Lamu', ranong: 'Ranong',rawai: 'Rawai' };
  var acked = {};    // 'rid|van' / 'rid|boat' -> pax when acknowledged · this page only
  var openHtml = '', cur = null;
  /* §tdunGo (2026-12-14) · owner "พอกดหน้าจัด มันไม่พาไปที่บุคกิ้งเลย": the buttons now open By trip on today, filtered to that
     programme (when one is picked), and scroll to the red "ยังไม่จัดรถ" card / the "ยังไม่จัดเรือ" group, with a short flash. */
  function goAssign(kind, rid, key, bid){
    try{ var n = document.querySelector('.nav-item[data-view="booking"]'); if(n && typeof nav === 'function') nav(n); }catch(_){}
    try{
      if(typeof _bkV2 === 'undefined') return;
      if(window.laRouter && window.laRouter.jump) window.laRouter.jump();   /* §backStep · the browser's Back returns to the day the person was on */
      _bkV2.tab = 'bytrip'; _bkV2.filterDate = today(); _bkV2.filterRoute = rid || null; _bkV2.detailId = null;
      if(kind === 'van'){ _bkV2.vanAssignMode = true; _bkV2.boatAssignMode = false; _bkV2.reconfirmMode = false; }
      else { _bkV2.boatAssignMode = true; _bkV2.vanAssignMode = false; _bkV2.reconfirmMode = false; }
      if(typeof bookingV2Render === 'function') bookingV2Render();
    }catch(_){}
    var sel = kind === 'van' ? 'tr.t2-unhd' : 'tr.t2-unbhd', t0 = Date.now();
    (function seek(){
      /* §tdunList · a booking row of the popup: that booking's own row, else (not drawn after 3 s) the group heading as before */
      var own = key ? [].slice.call(document.querySelectorAll('tr[data-al]')) : [];
      var el = own.filter(function(x){ return x.getAttribute('data-al') === key; })[0] || own.filter(function(x){ return String(x.getAttribute('data-al')).split(/[@#]/)[0] === bid; })[0]
        || ((!key || Date.now() - t0 > 3000) ? document.querySelector(sel) : null);
      if(!el){ if(Date.now() - t0 < 6000) setTimeout(seek, 250); return; }
      try{ el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }catch(_){ el.scrollIntoView(); }
      el.classList.remove('tdun-flash'); void el.offsetWidth; el.classList.add('tdun-flash');
      setTimeout(function(){ el.classList.remove('tdun-flash'); }, 2600);
    })();
  }
  function show(data){
    var rows = data.rows;
    var tv = rows.reduce(function(s, r){ return s + r.van; }, 0), tb = rows.reduce(function(s, r){ return s + r.boat; }, 0);
    loadRows(data.date, rows.map(function(r){ return r.rid + ':' + r.van + ':' + r.boat; }).join(','));
    cur = data;
    var ov = document.getElementById('tdun-ov');
    if(!document.getElementById('tdun-css')){ var st = document.createElement('style'); st.id = 'tdun-css'; st.textContent = CSS; document.head.appendChild(st); }
    var d = new Date(data.date + 'T00:00:00');
    var dTxt = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    /* §tdunCalm (2026-12-22) · owner "ปรับหน้าตาหน่อย อันนี้รกไป": figures as one short line under the name, no big boxes, no repeated date */
    var list = rows.map(function(r){
      return '<div class="td-r" style="--rc:' + esc(r.color) + ';--ri:' + esc(inkOn(r.color)) + '"><div class="td-rn"><b>' + esc(r.name) + '</b>'
        + '<span>' + [r.dep, PIER[r.pier] || r.pier].filter(Boolean).map(esc).join(' · ') + '</span>'
        + '<u>' + [r.van ? 'ยังไม่จัดรถ ' + r.van + ' คน' : '', r.boat ? 'ยังไม่จัดเรือ ' + r.boat + ' คน' : ''].filter(Boolean).join(' · ') + '</u>'
        + '</div>' + listHtml(r, data.date) + '</div>';
    }).join('');
    var html = '<div class="td-h"><div class="td-t">ทริปวันนี้ยังจัดไม่ครบ</div><div class="td-d">' + esc(dTxt) + '</div></div>'
      + '<div class="td-l">' + list + '</div>'
      + '<div class="td-f"><button type="button" class="td-b" data-ok="1">รับทราบ</button>'
      + (tb ? '<button type="button" class="td-b go" data-go="boat">ไปจัดเรือ</button>' : '') + (tv ? '<button type="button" class="td-b go" data-go="van">ไปจัดรถ</button>' : '') + '</div>';
    if(ov){   // already open: only what changed inside the card, the list stays where it was scrolled
      if(html === openHtml) return;
      var l0 = ov.querySelector('.td-l'), top = l0 ? l0.scrollTop : 0;
      ov.firstChild.innerHTML = html; openHtml = html;
      ov.querySelector('.td-l').scrollTop = top;
      return;
    }
    ov = document.createElement('div'); ov.id = 'tdun-ov';
    ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="td-c">' + html + '</div>';
    ov.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('button'); if(!b) return;
      var m = b.getAttribute('data-more'); if(m){ more[m] = true; show(cur); return; }
      var rs = cur.rows;
      rs.forEach(function(r){ acked[r.rid + '|van'] = r.van; acked[r.rid + '|boat'] = r.boat; });
      close();
      var go = b.getAttribute('data-go');
      if(go) goAssign(go, b.getAttribute('data-rid') || (rs.length === 1 ? rs[0].rid : null), b.getAttribute('data-key'), b.getAttribute('data-bid'));
    });
    document.body.appendChild(ov);
    openHtml = html;
    try{ ov.querySelector('[data-ok]').focus(); }catch(_){}
  }
  function close(){ var ov = document.getElementById('tdun-ov'); if(ov) ov.remove(); openHtml = ''; more = {}; }
  document.addEventListener('keydown', function(e){
    if(e.key === 'Escape' && document.getElementById('tdun-ov')){ e.stopPropagation(); e.preventDefault(); }
  }, true);

  function check(){
    if(!(O.enabled ? O.enabled() : true) || !me() || !mayAssign()) return;
    var data = read(); if(!data) return;
    var open = document.getElementById('tdun-ov');
    if(!data.rows.length){ if(open) close(); return; }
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
