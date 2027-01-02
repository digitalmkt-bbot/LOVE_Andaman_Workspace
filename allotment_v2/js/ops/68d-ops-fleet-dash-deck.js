/* ══════════════════════════════════════════════════════════════════════════
   §flDeck (2026-12-15) · Fleet Dashboard drawn in the Daily Report look (§drDeck)
   ──────────────────────────────────────────────────────────────────────────
   Owner: "ออกแบบ Fleet Dashboard ใหม่ทั้งหมด โดยวิเคราะห์ข้อมูลฝั่ง Fleet management ทั้งหมด แล้วนำมาสรุปโชว์
   โดยอิงดีไซน์ แบบ Daily Report · CI ใช้สีของเรือลำนี้" (pink of the manta rays on Aluminous 1 = the accent).

   One Overview page that reads what the server already serves, nothing is added up in the browser:
     GET /v1/fleet/dashboard?date=       board lanes, work per boat, memos, service due, cost trend
     GET /v1/fleet/availability?date=    each boat's status and where it is today
     GET /v1/fleet/certificates          licences and permits with days left
     GET /v1/fleet/reports/fuel?month=   fuel cost, litres per engine hour
     GET /v1/fleet/daily-log?from=&to=   §bmTrips: pax and seats used per boat (every trip, fuel typed or not)
     GET /v1/fleet/reports/fleet?from=&to=   availability %, stock, projects
     GET /v1/fleet/assets/summary        engines, gearboxes, propellers

   The left list is the Daily Report's topic list. "Overview" is this page, "Repair jobs (MJ)" is the work board and
   pier canvas the page had before (legacy flRenderDashboard, moved into the frame untouched), every other topic opens
   the Fleet page that already owns that subject. Colours and the .dk vocabulary come from window.drDeck.css().

   Outside ops mode, or when 59c (drDeck) is not loaded, nothing here runs and the legacy page is untouched.
   Load order: after js/ops/68-ops-fleet-views.js and js/ops/59c-ops-daily-report-deck.js. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var NAVY = '#000F4C', CY = '#00BCDF', PINK = '#F08DBD', PINKD = '#C2408A', PINKS = '#FDE8F2', RED = '#C7401F', GRN = '#18A66A';
  var PIER = { tublamu: 'Tub Lamu', panwa: 'Visit Panwa', ranong: 'Ranong',rawai: 'Rawai', rent: 'Rented monthly' };
  var PTAG = { tublamu: [CY, NAVY], panwa: [NAVY, '#fff'], ranong: ['#E7E5FB', '#4B3FB0'], rent: ['#FDEBD3', '#9A5B00'] };
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var DOW = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var tab = 'ov';

  function enabled(){ return !!(O.enabled && O.enabled()) && !!(window.drDeck && typeof window.drDeck.css === 'function') && !!window.laOpsFleetViews; }
  function n(v){ var x = Number(v); return Number.isFinite(x) ? x : 0; }
  function esc(v){ return (v == null ? '' : String(v)).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function int(v){ return Math.round(n(v)).toLocaleString('en-US'); }
  function K(v){ v = n(v); return v >= 1e6 ? '฿' + (Math.round(v / 1e4) / 100).toFixed(2) + 'M' : v >= 1000 ? '฿' + (Math.round(v / 100) / 10) + 'k' : '฿' + int(v); }
  function kk(v){ v = n(v); return v >= 1e6 ? (Math.round(v / 1e4) / 100).toFixed(2) + 'M' : v >= 1000 ? Math.round(v / 1000) + 'k' : int(v); }
  function today(){ return (typeof TODAY_STR !== 'undefined' && TODAY_STR) || (O.today ? O.today() : new Date().toISOString().slice(0, 10)); }
  function dateEl(){ return document.getElementById('fl-dash-date'); }
  function curDate(){ var el = dateEl(); return (el && el.value) || today(); }
  function boatName(id, fb){ try{ var b = typeof getBoat === 'function' ? getBoat(id) : null; return (b && b.name) || fb || id; }catch(_){ return fb || id; } }
  function dashboardActive(){ var v = document.getElementById('view-fl-dashboard'); return !!(v && v.classList.contains('active')); }
  function redraw(){ if(dashboardActive()) window.flRenderDashboard(); }
  function read(path, params){ return window.laOpsFleetViews.read(path, params || {}, redraw); }

  /* ── small pieces (the Daily Report's vocabulary) ── */
  function pill(t, k){ return '<span class="pill ' + (k || '') + '">' + t + '</span>'; }
  function pk(t){ return '<span class="pill pk">' + t + '</span>'; }
  function bar(p, c, w){ return '<span class="bar" style="' + (w ? 'width:' + w + 'px' : 'width:100%') + '"><i style="width:' + Math.max(1.5, Math.min(100, n(p))) + '%;background:' + (c || NAVY) + '"></i></span>'; }
  function nm(v, l, k){ return '<div class="nm ' + (k || '') + '"><b>' + v + '</b><span>' + l + '</span></div>'; }
  function tr(cells){ return '<tr>' + cells.map(function(c){ return Array.isArray(c) ? '<td style="text-align:' + c[1] + '">' + c[0] + '</td>' : '<td>' + c + '</td>'; }).join('') + '</tr>'; }
  function th(cols){ return '<thead><tr>' + cols.map(function(c){ return '<th style="' + (c[1] ? 'text-align:' + c[1] : '') + '">' + c[0] + '</th>'; }).join('') + '</tr></thead>'; }
  function ag(c, t, s){ return '<span class="ag"><i style="background:' + c + '"></i><span><b>' + esc(t) + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span></span>'; }
  function ct(t, r){ return '<div class="ct">' + t + '<span>' + (r || '') + '</span></div>'; }
  function empty(t){ return '<div class="dk-empty">' + t + '</div>'; }
  function wait(){ return empty('Loading…'); }
  function daysTxt(d){ return d < 0 ? (d + ' d') : d === 0 ? 'today' : (d + ' d'); }

  /* ── what the day says: every figure below is the server's ── */
  /* §bmTrips (2027-01-02) · owner "ทำไมวันนี้ไม่ขึ้น": "Boats this month" took its passengers from the fuel report, which only
     counts a boat's day once fuel or an engine meter is typed, so today's trips were missing and boats read "no trips".
     The Daily Fleet Log lists every boat that ran from its bookings. Same rule as the fuel report otherwise: booked pax,
     a day = a day with guests or fuel, seats used = pax per day over the boat's seats. Never later than today.
     null = not read yet or the read failed: the caller keeps the fuel report's figures. */
  function monthPax(month){
    var from = month + '-01', last = month + '-' + ('0' + new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate()).slice(-2), t = today(), to = last < t ? last : t;
    if(from > to) return null;
    var L = read('/v1/fleet/daily-log', { from: from, to: to });
    if(!L || !Array.isArray(L.days)) return null;
    var by = {};
    L.days.forEach(function(d){ (d.boats || []).forEach(function(b){
      var px = n(b.pax_booked); if(!(px > 0 || n(b.fuel_litres) > 0)) return;
      var x = by[b.boat_id] || (by[b.boat_id] = { pax: 0, days: 0 }); x.pax += px; x.days++;
    }); });
    return by;
  }
  function facts(ds){
    var month = ds.slice(0, 7);
    var D = read('/v1/fleet/dashboard', { date: ds }), A = read('/v1/fleet/availability', { date: ds }), C = read('/v1/fleet/certificates'),
        F = read('/v1/fleet/reports/fuel', { month: month }), R = read('/v1/fleet/reports/fleet', { from: month + '-01', to: ds }), S = read('/v1/fleet/assets/summary');
    var X = { D: D, A: A, C: C, F: F, R: R, S: S, boats: [], svc: [], ready: null, total: null, down: 0 };
    /* company boats = the ones the dashboard counts work for (pending_work.boats + clear) */
    var ids = [], seen = {};
    if(D && D.pending_work){ (D.pending_work.boats || []).concat(D.pending_work.clear || []).forEach(function(b){ if(!seen[b.boat_id]){ seen[b.boat_id] = 1; ids.push(b.boat_id); } }); }
    var av = {}; ((A && A.days) || []).forEach(function(d){ av[d.boat_id] = d; });
    var work = {}; ((D && D.pending_work && D.pending_work.boats) || []).forEach(function(b){ work[b.boat_id] = b; });
    var late = {}; if(D && D.board && D.board.lanes) Object.keys(D.board.lanes).forEach(function(k){ (D.board.lanes[k] || []).forEach(function(j){ if(j.late) late[j.boat_id] = (late[j.boat_id] || 0) + 1; }); });
    var cert = {}; ((C && C.boats) || []).forEach(function(b){ cert[b.boat_id] = b; });
    var fuel = {}; ((F && F.boats) || []).forEach(function(b){ fuel[b.boat_id] = b; });
    var trips = monthPax(month);
    ids.forEach(function(id){
      var a = av[id] || {}, w = work[id] || {}, c = cert[id] || null, f = fuel[id] || {};
      var st = a.status || '', down = !!st && st !== 'available';
      var b = { id: id, name: boatName(id, w.name), pier: (a.current_pier && a.current_pier !== 'shop' ? a.current_pier : a.pier) || w.pier || 'tublamu', home: a.pier || w.pier || '', st: st, down: down,
        shop: a.current_pier === 'shop' ? (a.shop_location || 'In shop') : '', jobs: n(w.jobs), cost: n(w.cost), late: n(late[id]), oldest: n(w.oldest_days),
        pax: n(f.pax), load: n(f.load_pct), docKey: c ? c.group_key : '', docNext: c && c.next ? c.next.days : null };
      if(trips){
        var tp = trips[id] || { pax: 0, days: 0 }, bt = (typeof window.getBoat === 'function') ? window.getBoat(id) : null, cap = n(bt && bt.cap);
        b.pax = tp.pax; if(cap) b.load = tp.days ? Math.round(tp.pax / tp.days / cap * 100) : 0;
      }
      /* a licence that is over is red; the long-dead area permits of 2025 do not make a running boat red, they are listed in the table */
      var worst = null; if(C && C.issues) C.issues.forEach(function(i){ if(i.boat_id === id && n(i.days_left) >= -90 && (worst === null || i.days_left < worst)) worst = i.days_left; });
      b.docDays = worst;
      b.c = down ? RED : (worst !== null && worst < 0) ? RED : (worst !== null && worst <= 30) ? PINK : CY;
      b.flag = down ? (b.shop ? 'In shop' : (st === 'fixing' ? 'Fixing' : 'Not available')) : worst !== null && worst < 0 ? 'Expired' : worst !== null && worst <= 30 ? ('Doc ' + daysTxt(worst)) : '';
      /* §fdSvc (2026-12-18) · owner "มี Dinghy โผล่มา อาจจะต้องแยกออกไว้" · a service boat (serviceBoat, §svcBoat: the Visit Panwa
         dinghy) carries no customers: it stays out of the boat counts, the passenger capsules and Profit by boat, and is shown
         on its own line under "Boats this month"; its repair jobs still count in Repair load */
      var bo = (typeof window.getBoat === 'function') ? window.getBoat(id) : null;
      if(bo && bo.serviceBoat){ b.svc = true; X.svc.push(b); return; }
      X.boats.push(b);
    });
    if(A && X.boats.length){ X.total = X.boats.length; X.down = X.boats.filter(function(b){ return b.down; }).length; X.ready = X.total - X.down; }
    return X;
  }

  /* ── the left list ── */
  function side(X){
    var D = X.D, C = X.C, F = X.F, R = X.R, S = X.S, cur = (R && R.current) || {};
    var lateN = 0; X.boats.forEach(function(b){ lateN += b.late; });
    var exp = C && C.counts ? n(C.counts.exp) : 0, soon = C && C.counts ? n(C.counts.warn30) : 0;
    var rows = [
      ['OVERVIEW', '', [
        ['ov', 'Overview', X.total !== null ? (X.ready + '/' + X.total + ' boats ready' + (D && D.board ? ' · ' + n(D.board.open) + ' jobs' : '')) : '', null, NAVY] ]],
      ['BOAT MONEY', 'm', [ pfSide() ]],
      ['BOATS', 'b', [
        ['fl-boatstatus', 'Boat status', D && D.piers ? Object.keys(D.piers).filter(function(p){ return n(D.piers[p]); }).map(function(p){ return (PIER[p] || p) + ' ' + D.piers[p]; }).join(' · ') : '', X.total !== null ? (X.down ? ['Down ' + X.down, 'r'] : ['OK', '']) : null, CY],
        ['fl-asset:docs', 'Documents & licences', C && C.counts ? (n(C.counts.all) + ' documents') : '', C && C.counts ? (exp ? ['Expired ' + exp, 'r'] : soon ? ['Due ' + soon, 'a'] : ['OK', '']) : null, CY],
        ['fl-asset:engines', 'Engines & service', S && S.engines ? (n(S.engines.total) + ' engines' + (cur.engine_hours ? ' · ' + int(cur.engine_hours.total) + ' h this month' : '')) : '', D && D.service_due ? (n(D.service_due.count) ? ['Due ' + n(D.service_due.count), 'a'] : ['OK', '']) : null, CY] ]],
      ['MAINTENANCE', 'p', [
        ['mj', 'Repair jobs (MJ)', D && D.board ? (n(D.board.open) + ' open' + (D.incidents ? ' · ' + n(D.incidents.open) + ' incidents' : '')) : '', D && D.board ? (lateN ? ['Late ' + lateN, 'r'] : ['OK', '']) : null, PINK],
        ['fl-projects', 'Projects', cur.projects ? (n(cur.projects.active) + ' active') : '', cur.projects ? (n(cur.projects.late) ? ['Late ' + n(cur.projects.late), 'r'] : ['OK', '']) : null, PINK],
        ['fl-inventory', 'Stock & memos', D && D.memos ? (n(D.memos.pending) + ' memos ' + K(D.memos.pending_amount)) : '', D && D.memos ? (n(D.memos.pending) ? ['Pending ' + n(D.memos.pending), 'a'] : ['OK', '']) : null, PINK] ]],
      ['COST', '', [
        fuSide(F),
        ['fl-cost', 'Maintenance cost', D && D.cost_trend ? (K(D.cost_trend.total) + ' in 6 months') : '', D && D.cost_trend ? ['OK', ''] : null, NAVY] ]]
    ];
    var all = 0, clear = 0, attn = 0;
    rows.forEach(function(g){ g[2].forEach(function(r){ if(r[0] === 'ov' || r[0] === 'pb') return; all++; if(r[3] && r[3][0] === 'OK') clear++; else if(r[3]) attn++; }); });
    rows[0][2][0][3] = X.total === null && !D ? null : (attn ? ['Attention ' + attn, 'r'] : ['OK', '']);
    all += 2; if(!attn) clear++; clear++;
    var h = '<div class="list"><div class="lih"><span>Fleet Dashboard · TOPICS <b>' + all + '</b></span><span>Clear <b>' + clear + '/' + all + '</b></span></div><div class="lipg"><i style="width:' + Math.round(clear / all * 100) + '%"></i></div>';
    rows.forEach(function(g){
      h += '<div class="lib ' + g[1] + '">' + g[0] + '<i>' + g[2].length + (g[2].length > 1 ? ' pages' : ' page') + '</i></div>';
      g[2].forEach(function(r){
        var here = r[0] === 'ov' || r[0] === 'mj' || r[0] === 'pb' || r[0] === 'fu';
        h += '<button type="button" class="li' + (r[0] === tab ? ' on' : '') + (r[0] === 'pb' ? ' pfo' : '') + '" onclick="flDeckGo(\'' + r[0] + '\')" title="' + (here ? '' : 'Opens the ' + esc(r[1]) + ' page') + '"><u style="background:' + r[4] + '"></u><div><b>' + r[1] + (here ? '' : ' <span class="go">›</span>') + '</b><small>' + (r[2] || '&nbsp;') + '</small></div>'
          + (r[3] ? '<em class="' + r[3][1] + '">' + r[3][0] + '</em>' : '') + '</button>';
      });
    });
    return { html: h + '</div>', attn: attn };
  }

  /* ── header (Daily Report's date bar · title · chips) ── */
  function top(ds, attn){
    var d = new Date(ds + 'T00:00:00');
    return '<div class="top rc-chrome"><div class="dbar"><button type="button" class="arw" onclick="flDashShift(-1)" aria-label="Previous day">‹</button>'
      + '<span class="dnum">' + d.getDate() + '</span><span class="dgrp"><span class="dwk">' + DOW[d.getDay()] + '</span><span class="dmo">' + MON[d.getMonth()].toUpperCase() + ' ' + d.getFullYear()
      + '<input type="date" value="' + ds + '" onchange="flDeckDate(this.value)" aria-label="Pick a date"></span></span>'
      + '<button type="button" class="arw" onclick="flDashShift(1)" aria-label="Next day">›</button>'
      + (ds === today() ? '' : '<button type="button" class="today" onclick="flDeckDate(\'\')">Today</button>') + '</div>'
      + '<div class="mid"><span>LOVE ANDAMAN</span><b>FLEET DASHBOARD</b></div>'
      + '<div class="chips">' + (attn ? '<span class="chip r">⚠ Attention <b>' + attn + '</b></span>' : '<span class="chip g">All clear</span>')
      + '<button type="button" class="chip" onclick="window.print()">Print / PDF</button></div></div>';
  }

  /* ── Overview ── */
  function capsules(list, mx){
    return '<div class="cC">' + list.map(function(b){
        var h = b.pax ? 'max(34px,calc(var(--cap,150px) * ' + (Math.round(b.pax / mx * 1000) / 1000) + '))' : '34px';
        return '<div title="' + esc(b.name) + '"><b>' + (b.pax ? int(b.pax) : '—') + '</b><u class="' + (b.pax ? '' : 'idle') + '" style="height:' + h + '"><i style="height:' + Math.min(100, b.load) + '%;background:' + b.c + '"></i></u><em>' + (b.pax ? Math.round(b.load) + '%' : 'no trips') + '</em></div>';
      }).join('') + '</div><div class="xA">' + list.map(function(b){
        return '<span><i style="background:' + b.c + '"></i>' + esc(b.name) + '<small class="' + (b.flag ? (b.c === RED ? 'r' : 'p') : '') + '">' + (b.flag || (b.jobs ? b.jobs + (b.jobs > 1 ? ' jobs' : ' job') : 'clear')) + '</small></span>';
      }).join('') + '</div>';
  }
  function overview(ds, X){
    var D = X.D, C = X.C, F = X.F, R = X.R, S = X.S, cur = (R && R.current) || {}, h = '';
    var cc = C && C.counts ? C.counts : null, inDate = cc ? n(cc.ok) + n(cc.warn90) + n(cc.warn30) : 0, dated = cc ? inDate + n(cc.exp) : 0;
    /* number strip */
    h += '<div class="card st"><div class="hd">'
      + nm(X.total !== null ? (X.ready + '<small> / ' + X.total + '</small>') : '—', 'BOATS READY', 'hero')
      + nm(cur.availability ? (n(cur.availability.availability_pct) + '<span class="pc">%</span>') : '—', 'AVAILABILITY THIS MONTH')
      + nm(D && D.board ? int(D.board.open) : '—', 'OPEN JOBS')
      + nm(D && D.memos ? int(D.memos.pending) : '—', 'MEMOS PENDING', 'pk')
      + nm(F ? K(F.cost) : '—', 'FUEL ' + MON[+ds.slice(5, 7) - 1].toUpperCase(), 'mo')
      + nm(F ? '฿' + int(F.cost_per_pax) : '—', 'FUEL PER PAX', 'mo')
      + '<div class="pg"><div class="pgt"><span>Licences in date <b>' + (cc ? inDate + '/' + dated + ' · ' + (dated ? Math.round(inDate / dated * 100) : 0) + '%' : '—') + '</b></span><span>'
      + (cc && n(cc.exp) ? pill('Expired ' + n(cc.exp), 'sr') + ' ' : '') + (cc && n(cc.warn30) ? pk('≤30 days ' + n(cc.warn30)) : '') + '</span></div>' + bar(dated ? inDate / dated * 100 : 0, NAVY) + '</div></div></div>';
    /* boats this month, by pier */
    h += '<div class="card bc">' + ct('Boats this month', 'Capsule height = passengers carried · filled = seats used · pink = document due within 30 days · red = expired or not available');
    if(!X.boats.length) h += (D && X.A ? empty('No company boats') : wait());
    else {
      var mx = Math.max.apply(null, X.boats.map(function(b){ return b.pax; }).concat([1]));
      var piers = ['tublamu', 'panwa', 'ranong'].filter(function(p){ return X.boats.some(function(b){ return b.pier === p; }); });
      h += '<div class="fin">' + piers.map(function(p){
        var l = X.boats.filter(function(b){ return b.pier === p; }).sort(function(a, z){ return a.name.localeCompare(z.name); });
        var rd = l.filter(function(b){ return !b.down; }).length, px = 0; l.forEach(function(b){ px += b.pax; });
        return '<div class="fg" style="flex:' + l.length + '"><div class="fh"><span class="ptag" style="background:' + PTAG[p][0] + ';color:' + PTAG[p][1] + '">' + PIER[p] + '</span><span>' + l.length + ' boats · <b>' + rd + '</b> ready'
          + (l.length - rd ? ' · ' + (l.length - rd) + ' down' : '') + ' · ' + int(px) + ' pax</span></div>' + capsules(l, mx) + '</div>';
      }).join('') + '</div>';
    }
    if(X.svc.length) h += '<div class="fdsvc"><span class="fdsvc-t">Service boats · เรือบริการ ไม่รับลูกค้า</span>'
      + X.svc.map(function(b){ return '<span class="fdsvc-b"><b>' + esc(b.name) + '</b> · ' + esc(PIER[b.pier] || b.pier) + ' · '
        + (b.flag ? '<em style="color:' + b.c + '">' + esc(b.flag) + '</em>' : 'ready') + (b.jobs ? ' · ' + b.jobs + (b.jobs > 1 ? ' jobs' : ' job') : '') + '</span>'; }).join('')
      + '<span class="fdsvc-n">not counted in boats, seats or profit by boat</span></div>';   /* §fdSvc */
    h += '</div>';

    /* row 1 · documents · repair load · fuel */
    var docs = '';
    if(!C) docs = wait();
    else {
      var iss = (C.issues || []).slice().sort(function(a, z){ var ra = a.days_left < -90 ? 1 : 0, rz = z.days_left < -90 ? 1 : 0; return ra - rz || a.days_left - z.days_left; });
      var merged = [];
      iss.forEach(function(i){ var m = merged.filter(function(x){ return x.boat_id === i.boat_id && x.expires_on === i.expires_on; })[0]; if(m) m.names.push(i.name); else merged.push({ boat_id: i.boat_id, expires_on: i.expires_on, days: n(i.days_left), names: [i.name] }); });
      docs = merged.length ? '<div class="sc"><table class="t dc">' + th([['Boat'], ['Document'], ['Left', 'right']]) + '<tbody>' + merged.map(function(m){
        var c = m.days < 0 ? RED : PINK;
        return tr([ag(c, boatName(m.boat_id)), '<span title="' + esc(m.names.join(' + ')) + '">' + esc(m.names.join(' + ')) + '</span>', [m.days < 0 ? pill(daysTxt(m.days), 'sr') : pk(daysTxt(m.days)), 'right']]);
      }).join('') + '</tbody></table></div>' : empty('Every document is in date');
      docs = ct('Documents to renew', (C.issues || []).length + ' of ' + (cc ? n(cc.all) : '')) + docs;
    }
    var rep = '';
    if(!D) rep = wait();
    else {
      var wl = X.boats.concat(X.svc).filter(function(b){ return b.jobs; }).sort(function(a, z){ return z.jobs - a.jobs || z.cost - a.cost; }), mj = wl.length ? wl[0].jobs : 1, lateN = 0;
      X.boats.forEach(function(b){ lateN += b.late; });
      rep = ct('Repair load by boat', n(D.board && D.board.open) + ' open' + (lateN ? ' · late ' + lateN : ''))
        + (wl.length ? '<div class="sc"><table class="t fx c4">' + th([['Boat'], ['Jobs', 'right'], [''], ['', 'right']]) + '<tbody>' + wl.map(function(b){
          var note = b.down ? pill(b.shop ? 'in shop' : 'down', 'sr') : b.late ? pill('late ' + b.late, 'sr') : b.cost ? K(b.cost) : b.oldest > 60 ? pill('oldest ' + b.oldest + ' d', 'a') : '<span class="mut">—</span>';
          return tr([ag(b.c, b.name), ['<b>' + b.jobs + '</b>', 'right'], bar(b.jobs / mj * 100, NAVY, 56), [note, 'right']]);
        }).join('') + '</tbody></table></div>' : empty('No open jobs'));
    }
    var fu = '';
    if(!F) fu = wait();
    else {
      var eff = (F.efficiency || []).slice().sort(function(a, z){ return n(a.l_per_hour) - n(z.l_per_hour); }), me = eff.length ? n(eff[eff.length - 1].l_per_hour) : 1, per = {};
      (F.boats || []).forEach(function(b){ per[b.boat_id] = b; });
      var pick = eff;
      fu = ct('Fuel · litres per engine hour', 'median ' + Math.round(n(F.efficiency_median)))
        + (pick.length ? '<div class="sc"><table class="t fx c4">' + th([['Boat'], ['L / h', 'right'], [''], ['L / pax', 'right']]) + '<tbody>' + pick.map(function(e){
          var c = e.best ? GRN : e.thirsty ? RED : CY, p = per[e.boat_id] || {};
          return tr([ag(c, boatName(e.boat_id, e.name), e.best ? 'best' : e.thirsty ? 'thirstiest' : ''), ['<b>' + Math.round(n(e.l_per_hour)) + '</b>', 'right'], bar(n(e.l_per_hour) / me * 100, c, 56), [p.l_per_pax != null ? n(p.l_per_pax).toFixed(1) : '—', 'right']]);
        }).join('') + '</tbody></table></div>' : empty('No fuel logged this month'));
    }
    
    /* row 2 · cost trend · service due · stock, memos and assets */
    var cost = '';
    if(!D || !D.cost_trend) cost = wait();
    else {
      var ms = D.cost_trend.months || [], mc = Math.max.apply(null, ms.map(function(m){ return n(m.cost); }).concat([1]));
      cost = ct('Maintenance cost', '6 months · ' + K(D.cost_trend.total) + ' · ' + int(D.cost_trend.jobs) + ' jobs')
        + '<div class="cols">' + ms.map(function(m, i){ var now = i === ms.length - 1; return '<div class="' + (now ? 'now' : '') + '">' + kk(m.cost) + '<i style="height:' + Math.max(3, Math.round(n(m.cost) / mc * 56)) + 'px"></i></div>'; }).join('') + '</div>'
        + '<div class="colx">' + ms.map(function(m, i){ return '<span class="' + (i === ms.length - 1 ? 'now' : '') + '">' + MON[+m.month.slice(5, 7) - 1] + '</span>'; }).join('') + '</div>';
    }
    var sv = '';
    if(!D || !D.service_due) sv = wait();
    else {
      var en = D.service_due.engines || [];
      sv = ct('Engine service due', n(D.service_due.count) + ' engines · every ' + n(D.service_due.interval) + ' h')
        + (en.length ? '<div class="sc"><table class="t fx c3">' + th([['Engine'], [''], ['Left h', 'right']]) + '<tbody>' + en.map(function(e){
          var c = e.overdue || n(e.pct) >= 90 ? RED : PINK;
          return tr([ag(c, boatName(e.boat_id, e.boat_name) + ' · ' + (e.pos || '')), bar(e.pct, c, 60), ['<b>' + (e.overdue ? 'over' : Math.round(n(e.remaining))) + '</b>', 'right']]);
        }).join('') + '</tbody></table></div>' : empty('No engine is close to its service'));
    }
    var st = (R && R.stock) || null, rows = '';
    if(D && D.memos) rows += tr(['Memos waiting for approval', ['<b>' + int(D.memos.pending) + '</b> · ' + K(D.memos.pending_amount), 'right']]);
    if(st){ rows += tr(['Parts below minimum', ['<b>' + int(st.below_min) + '</b> of ' + int(st.with_min) + ' with a minimum', 'right']]); rows += tr(['Parts at zero', ['<b>' + int(st.at_zero) + '</b> of ' + int(st.items), 'right']]); }
    if(S && S.engines) rows += tr(['Engines', ['<b>' + int(S.engines.total) + '</b> · ready ' + int(S.engines.ready) + ' · fixing ' + int(S.engines.fixing) + ' · broken ' + int(S.engines.broken), 'right']]);
    if(S && S.gearboxes && S.propellers) rows += tr(['Gearboxes / propellers', ['<b>' + int(S.gearboxes.total) + '</b> / <b>' + int(S.propellers.total) + '</b> · spare ' + int(S.gearboxes.spare) + ' / ' + int(S.propellers.spare), 'right']]);
    if(cur.projects) rows += tr(['Projects', ['<b>' + int(cur.projects.active) + '</b> active' + (n(cur.projects.late) ? ' · ' + pill('late ' + int(cur.projects.late), 'sr') : ''), 'right']]);
    var misc = ct('Stock, memos & assets', st ? 'stock value ' + K(st.value) : '') + (rows ? '<table class="t"><tbody>' + rows + '</tbody></table></div>' : wait());
    h += '<div class="rc"><div class="card">' + docs + '</div><div class="card">' + cost + '</div></div>'
      + '<div class="card">' + rep + '</div><div class="card">' + fu + '</div><div class="card">' + sv + '</div><div class="card">' + misc + '</div>';
    return h;
  }


  /* ══ §flProfit (2026-12-16) · topic "Profit by boat" ═══════════════════════════════════════════════
     Owner: "เราจะทำเป็นเพิ่มเป็นอีกหัวข้อเลย จะเน้นเรื่องนี้โดยเฉพาะ ตัวเลขอันไหนบวก ให้เป็นเขียว" → "ทำ".
     What each company boat left: revenue − trip cost WITHOUT the boat depreciation − actual repairs. The Trip P&L trip cost
     carries a depreciation line (row id "dep", ฿5,000 / ฿3,000 a trip) that is the boat's wear set aside; subtracting the
     real repairs as well would charge the boat twice, so that line is taken out here and shown on its own beside repairs.
       GET /v1/reports/trip-pl/boat-months            monthly totals for the fleet from one Trip P&L range read
       GET /v1/fleet/reports/cost?period=all          repair jobs and memos with date + cost (done and in progress)
     The year starts at the first month with Trip P&L figures; repairs before it are left out. A month tab shows that month. */
  var PF = {}, pfReading = false, pfBadge = null, pfM = '', pfT = null, pfV = 'left';
  /* §flPfColour (2026-12-16) · owner picked colour set B: trip cost Daily Report navy, repairs solid manta pink, left green, loss orange-red */
  var GRN2 = '#0B9A5A', GRNS = '#2DBE7E', CYC = '#2B4C9B', RED2 = '#E4572E';
  /* §flPfRentCol · owner "เรือเช่ารายเดือนใช้อีกสี": a rented boat's trip cost (rent included) is amber like its group tag, not the company navy */
  var RENTC = '#D9922E';
  var HATP = '#F08DBD', HATR = 'repeating-linear-gradient(135deg,#E4572E 0 6px,#F6B9A6 6px 10px)';
  function pfRedraw(){ clearTimeout(pfT); pfT = setTimeout(function(){ if(tab === 'pb') redraw(); }, 200); }
  /* Cache only today's report. A historical date may end mid-month, so it cannot use today's totals. */
  var PFK = 'flPf:v4', PF_FULL = 7 * 86400000;
  function pfStore(){ try{ return JSON.parse(localStorage.getItem(PFK) || 'null'); }catch(_){ return null; } }
  function pfKeep(c){ try{ localStorage.setItem(PFK, JSON.stringify(c)); }catch(_){ } }
  function pfLoad(ds, ids){
    var boats = ids.slice().sort().join(','), key = ds + '|' + boats, month = ds.slice(0, 7), year = ds.slice(0, 4);
    if(PF.key !== key || (PF.at && Date.now() - PF.at >= 600000)){
      var cache = ds === today() && pfStore();
      if(!cache || cache.year !== year || cache.boats !== boats || !Array.isArray(cache.rows)) cache = null;
      PF = { key: key, rows: cache && cache.rows, full: !cache || Date.now() - cache.fullAt >= PF_FULL, fullAt: cache && cache.fullAt };
    }
    var report = PF;
    // If the date changes before this read finishes, the next draw asks only for the latest date still on screen.
    if(pfReading || report.at || !dashboardActive()) return report;
    pfReading = true;
    O.get('/v1/reports/trip-pl/boat-months', { from: report.full ? year + '-01-01' : month + '-01', to: ds, boats: boats }).then(function(result){
      if(PF !== report) return;
      if(!result || !Array.isArray(result.boats)) throw new Error('Invalid monthly Trip P&L response');
      if(!report.full){
        var old = new Map(report.rows.map(function(b){ return [b.id, b]; }));
        if(old.size !== result.boats.length || result.boats.some(function(b){
          var prev = old.get(b.id);
          return !prev || JSON.stringify(prev.contract) !== JSON.stringify(b.contract);
        })){
          report.full = true;
          return;
        }
        result.boats.forEach(function(b){
          var months = Object.assign({}, old.get(b.id).months);
          delete months[month];
          b.months = Object.assign(months, b.months);
        });
      }
      report.rows = result.boats;
      report.at = Date.now();
      if(ds === today()) pfKeep({ year: year, boats: boats, fullAt: report.full ? report.at : report.fullAt, rows: report.rows });
    }).catch(function(e){
      if(PF !== report) return;
      report.err = e && e.message || 'Read failed';
      report.at = Date.now();
    }).finally(function(){
      pfReading = false;
      pfRedraw();
    });
    return report;
  }
  function zero(){ return { rev: 0, tc: 0, dep: 0, rep: 0, trips: 0, jobs: 0, rent: 0 }; }
  function add(a, b){ ['rev', 'tc', 'dep', 'rep', 'trips', 'jobs', 'rent'].forEach(function(k){ a[k] += b[k]; }); return a; }
  function left(r){ return r.rev - r.tc - r.rep; }
  function sg(v){ v = Math.round(n(v)); return (v > 0 ? '+' : v < 0 ? '−' : '') + kk(Math.abs(v)); }
  function cl(v){ return v > 0 ? 'pos' : v < 0 ? 'neg' : 'zer'; }
  function pfData(ds, X){
    var cids = X.boats.map(function(b){ return b.id; });
    if(!cids.length) return null;
    var report = pfLoad(ds, cids);
    var Q = read('/v1/fleet/reports/cost', { period: 'all' });
    var Y = { ready: !!(report.rows && Q), busy: !report.at, err: report.err, months: [], by: {}, first: '' };
    if(!Y.ready) return Y;
    var rentals = report.rows.filter(function(b){ return b.contract; });
    var ids = cids.concat(rentals.map(function(b){ return b.id; })), mk = {};
    ids.forEach(function(id){ Y.by[id] = {}; });
    report.rows.forEach(function(b){ Object.keys(b.months).forEach(function(m){
      Y.by[b.id][m] = Object.assign(zero(), b.months[m]); mk[m] = 1;
    }); });
    var ms = Object.keys(mk).sort(); Y.first = ms[0] || '';
    if(Y.first){ for(var m = Y.first; m <= ds.slice(0, 7); m = nextM(m)) Y.months.push(m); }
    /* §pfSvc (2026-12-18) · owner "มันเป็นค่าใช้จ่าย": a service boat (the Visit Panwa dinghy) earns nothing, so its fuel (fleet fuel
       report, by month) and repairs are a cost of the pier it works at: no capsule of its own, taken off that pier's left, the
       fleet's left and All boats. It is not counted as a boat in profit. */
    var sids = X.svc.map(function(b){ return b.id; });
    Y.svc = X.svc.map(function(b){ return { id: b.id, name: b.name, home: b.pier, svc: true }; });
    sids.forEach(function(id){ Y.by[id] = {}; ids.push(id); });
    if(sids.length) Y.months.forEach(function(m){
      var fr = read('/v1/fleet/reports/fuel', { month: m });
      ((fr && fr.boats) || []).forEach(function(r){ if(sids.indexOf(r.boat_id) < 0 || !n(r.cost)) return;
        var c = Y.by[r.boat_id][m] || (Y.by[r.boat_id][m] = zero()); c.tc += n(r.cost); c.fuel = (c.fuel || 0) + n(r.cost); });
    });
    ((Q && Q.rows) || []).forEach(function(r){
      var dt = String(r.date || '').slice(0, 10), m = dt.slice(0, 7); if(!Y.by[r.boat_id] || !Y.first || m < Y.first || dt > ds) return;
      var c = Y.by[r.boat_id][m] || (Y.by[r.boat_id][m] = zero()); c.rep += n(r.cost); c.jobs++;
    });
    Y.of2 = function(id, m){ var o = zero(), b = Y.by[id] || {}; (m ? [m] : Y.months).forEach(function(k){ if(b[k]) add(o, b[k]); }); return o; };
    Y.fleet = function(m){ var o = zero(); ids.forEach(function(id){ add(o, Y.of2(id, m)); }); return o; };
    Y.fleetC = function(m){ var o = zero(); cids.concat(sids).forEach(function(id){ add(o, Y.of2(id, m)); }); return o; };
    Y.fuel = function(id, m){ var t = 0, b = Y.by[id] || {}; (m ? [m] : Y.months).forEach(function(k){ if(b[k]) t += b[k].fuel || 0; }); return t; };
    Y.nc = cids.length; Y.nr = rentals.length;
    Y.boats = X.boats.concat(rentals.map(function(b){ return { id: b.id, name: boatName(b.id, b.name), home: 'rent', rent: true }; }));
    return Y;
  }
  /* §flPfPier (2026-12-16) · owner "เรือมันต้องย้ายตามท่าที่อยู่ด้วย ณ เดือนนั้นๆนะ": in a month view a boat stands under the pier it
     sailed from that month (the pier of the programmes it was deployed on, most days wins), not under today's home pier.
     A month with no trips keeps the pier of the nearest month before it (else after it, else home). Whole year = today's pier.
     One light read: GET /operations/deployments {from, to} (boat, programme, day), kept 10 minutes; if it fails the home pier stays. */
  var PP = { key: '', at: 0, by: null, busy: false };
  function pfPiers(ds, first){
    var from = (first || ds.slice(0, 7)) + '-01', key = from + '|' + ds;
    if(!PP.busy && (PP.key !== key || Date.now() - PP.at > 600000)){
      PP.busy = true;
      O.get('/operations/deployments', { from: from, to: ds }).then(function(r){
        var by = {};
        ((r && r.deployments) || []).forEach(function(d){
          var rt = null; try{ rt = typeof getRoute === 'function' ? getRoute(d.route_id) : null; }catch(_){ }
          var p = rt && rt.pier, m = String(d.service_date || '').slice(0, 7); if(!p || !PIER[p] || !m) return;
          var b = by[d.boat_id] || (by[d.boat_id] = {}), c = b[m] || (b[m] = {}); c[p] = (c[p] || 0) + 1;
        });
        PP.by = by;
      }, function(){ PP.by = PP.by || {}; }).then(function(){ PP.busy = false; PP.key = key; PP.at = Date.now(); pfRedraw(); });
    }
    return PP.by;
  }
  function pierIn(b, m, months){
    if(b.rent) return 'rent';
    var home = b.home || b.pier, by = PP.by && PP.by[b.id]; if(!m || !by) return home;
    function top(k){ var c = by[k], best = '', nn = 0; if(c) Object.keys(c).forEach(function(p){ if(c[p] > nn){ nn = c[p]; best = p; } }); return best; }
    var i = months.indexOf(m), j, p = top(m); if(p) return p;
    for(j = i - 1; j >= 0; j--){ p = top(months[j]); if(p) return p; }
    for(j = i + 1; j < months.length; j++){ p = top(months[j]); if(p) return p; }
    return home;
  }
  function nextM(m){ var y = +m.slice(0, 4), mo = +m.slice(5, 7) + 1; if(mo > 12){ mo = 1; y++; } return y + '-' + (mo < 10 ? '0' : '') + mo; }
  function mName(m){ return MON[+m.slice(5, 7) - 1]; }
  /* §flPfFit · a piece's height is a share of the capsule room (--pc each boat, --pm each month), which the fit below sets from the window */
  function piece(f, bg, v){ return f > 0 ? '<u style="height:max(7px,calc(var(' + v + ') * ' + (Math.round(f * 10000) / 10000) + '));background:' + bg + '"></u>' : ''; }
  function capP(r, mx, v, lab, sub, click, cls, col){
    var k = mx ? 1 / mx : 0, L = left(r), p = '';
    if(L > 0) p += piece(L * k, GRNS, v);
    if(L < 0) p += piece(-L * k, HATR, v);
    p += piece(r.rep * k, HATP, v);
    p += piece((L >= 0 ? r.tc : Math.max(0, r.rev - r.rep)) * k, col || CYC, v);
    var has = r.rev || r.rep, tip = 'Revenue ' + K(r.rev) + '\nTrip cost (no depreciation) ' + K(r.tc) + '\nRepairs ' + K(r.rep) + (r.jobs ? ' (' + r.jobs + ' jobs)' : '') + '\nLeft ' + sg(L) + '\nTrips ' + r.trips + ' · depreciation in Trip P&L ' + K(r.dep) + (r.rent ? '\nRent due on the monthly contract ' + K(r.rent) + ' (in trip cost)' : '');
    return '<div class="pfc ' + (cls || '') + '"' + (click ? ' onclick="' + click + '" role="button"' : '') + ' title="' + esc(tip) + '"><b class="' + cl(L) + '">' + (has ? sg(L) : '—') + '</b><div class="pfs">' + (p || '<u class="idle" style="height:34px"></u>') + '</div>'
      + '<em class="' + cl(L) + '">' + (r.rev ? (Math.round(L / r.rev * 1000) / 10).toFixed(1) + '%' : (r.rep ? 'no trips' : '&nbsp;')) + '</em>'
      + '<div class="pff"><i style="background:' + (L < 0 ? RED2 : has ? GRN2 : '#C9D2DF') + '"></i><span>' + esc(lab) + '</span><small>' + sub + '</small></div></div>';
  }
  function profit(ds, X){
    var Y = pfData(ds, X);
    var error = Y && Y.err ? '<b class="neg">Could not load profit: ' + esc(Y.err) + '</b> <button type="button" onclick="flPfRetry()">Retry</button>' : '';
    if(!Y) return '<div class="card">' + (X.D ? empty('No company boats') : wait()) + '</div>';
    if(!Y.ready) return '<div class="card">' + empty(error || 'Loading monthly profit…') + '</div>';
    var allLeft = left(Y.fleet('')), allInProfit = Y.boats.filter(function(b){ return left(Y.of2(b.id, '')) > 0; }).length;
    pfBadge = { date: ds, row: ['pb', 'Profit by boat', allInProfit + '/' + Y.boats.length + ' in profit · year', [sg(allLeft), allLeft < 0 ? 'r' : ''], GRN2] };
    if(!Y.first) return '<div class="card">' + empty(error || (Y.busy ? 'Loading monthly profit…' : 'No Trip P&L figures this year yet')) + '</div>';
    if(pfM && Y.months.indexOf(pfM) < 0) pfM = '';
    var M = pfM, F = Y.fleet(M), L = left(F), FC = Y.fleetC(M), boats = Y.boats.slice(), h = '';
    var inP = boats.filter(function(b){ return left(Y.of2(b.id, M)) > 0; }).length;
    var last = ds.slice(0, 7), lastD = +ds.slice(8, 10);
    var span = M ? (mName(M) + ' ' + M.slice(0, 4) + (M === last ? ' · 1–' + lastD : '')) : (mName(Y.first) + ' – ' + lastD + ' ' + mName(last) + ' ' + ds.slice(0, 4));
    h += '<div class="pfh"><h2>Profit by boat<small>' + span + ' · ' + Y.nc + ' company boats' + (Y.nr ? ' + ' + Y.nr + ' rented monthly' : '') + ' · ' + int(F.trips) + ' trips' + (Y.busy ? ' · <span class="pfu">updating…</span>' : '') + '</small></h2><div class="pft">'
      + ['', ].concat(Y.months).map(function(m){ return '<button type="button" class="' + (m === M ? 'on' : '') + '" onclick="flPfMonth(\'' + m + '\')">' + (m ? mName(m) : 'Whole year') + '</button>'; }).join('') + '</div></div>';
    h += '<div class="card pfk">'
      + '<div><b><small>฿</small>' + kk(F.rev) + '</b><span>REVENUE</span></div>'
      + '<div><b><small>฿</small>' + kk(F.tc) + '</b><span>TRIP COST · NO DEPRECIATION</span></div>'
      + '<div><b class="pk"><small>฿</small>' + kk(F.rep) + '</b><span>REPAIRS</span></div>'
      + '<div class="hero"><b class="' + cl(L) + '"><small>฿</small>' + sg(L) + '</b><span>LEFT</span></div>'
      + '<div><b class="' + cl(L) + '">' + (F.rev ? (Math.round(L / F.rev * 1000) / 10).toFixed(1) : '0') + '<small>%</small></b><span>MARGIN</span></div>'
      + '<div><b class="' + (inP ? 'pos' : 'zer') + '">' + inP + '<small> / ' + boats.length + '</small></b><span>BOATS IN PROFIT</span></div>'
      /* §flPfDep · owner "ขอเพิ่ม ตัวผลรวมของ Depreciation Vs ค่าซ่อมหน่อยว่า ติดลบ หรือ +": depreciation set aside in Trip P&L − actual repairs */
      + '<div class="dv" title="Company boats: depreciation charged ' + K(FC.dep) + ' − repairs ' + K(FC.rep) + '"><b class="' + cl(FC.dep - FC.rep) + '"><small>฿</small>' + sg(FC.dep - FC.rep) + '</b><span>DEPRECIATION − REPAIRS</span></div></div>';
    /* each boat, by pier */
    pfPiers(ds, Y.first); boats = boats.map(function(b){ var o = Object.assign({}, b); o.at = pierIn(b, M, Y.months); return o; });
    var moved = M ? boats.filter(function(b){ return !b.rent && b.at !== (b.home || b.pier); }).length : 0;
    var piers = ['tublamu', 'panwa', 'ranong', 'rent'].filter(function(p){ return boats.some(function(b){ return b.at === p; }); });
    var mx = 1; boats.forEach(function(b){ var r = Y.of2(b.id, M); mx = Math.max(mx, left(r) >= 0 ? r.rev : r.tc + r.rep); });
    h += '<div class="card pfe">' + ct('Each boat · ' + (M ? mName(M) : 'whole year') + (moved ? ' <span class="pfmv">' + moved + (moved > 1 ? ' boats' : ' boat') + ' at another pier this month</span>' : ''), '<span class="pfl"><i style="background:' + CYC + '"></i>Trip cost (no depreciation)' + (Y.nr ? '<i style="background:' + RENTC + '"></i>Rented boat · trip cost with rent' : '') + '<i style="background:' + HATP + '"></i>Repairs<i style="background:' + GRNS + '"></i>Left<i style="background:' + HATR + '"></i>Loss</span>')
      + '<div class="pfp' + ((Y.svc || []).length ? ' hasv' : '') + '">' + piers.map(function(p){
        var l = boats.filter(function(b){ return b.at === p; }).sort(function(a, z){ return a.name.localeCompare(z.name); }), lp = 0, np = 0;
        l.forEach(function(b){ var v = left(Y.of2(b.id, M)); lp += v; if(v > 0) np++; });
        var sv = (Y.svc || []).filter(function(b){ return b.home === p; }), svH = '';
        sv.forEach(function(b){ var r = Y.of2(b.id, M), f = Y.fuel(b.id, M), v = left(r); lp += v;
          svH += '<span class="pfsv" title="' + esc(b.name + ' · service boat, carries no customers\nFuel ' + K(f) + '\nRepairs ' + K(r.rep) + (r.jobs ? ' (' + r.jobs + ' jobs)' : '')) + '"><i>SERVICE</i>' + esc(b.name) + ' <em class="' + cl(v) + '">' + sg(v) + '</em></span>'; });
        return '<div class="pfg" style="flex:' + Math.max(l.length, p === 'rent' ? 3.8 : 3) + '"><div class="fh"><span class="ptag" style="background:' + PTAG[p][0] + ';color:' + PTAG[p][1] + '">' + PIER[p] + '</span><span>' + (p === 'rent' ? '' : l.length + ' boats · ' + np + ' in profit · ') + 'left <b class="' + cl(lp) + '">' + sg(lp) + '</b></span>' + svH + '</div>'
          + '<div class="pfC">' + l.map(function(b){ var r = Y.of2(b.id, M); return capP(r, mx, '--pc', b.name, 'rev ' + kk(r.rev), typeof window.bhOpen === 'function' ? 'bhOpen(\'' + b.id + '\')' : '', '', b.rent ? RENTC : ''); }).join('') + '</div></div>';
      }).join('') + '</div></div>';
    /* whole fleet by month + depreciation vs repairs */
    var fm = Y.months.map(function(m){ return [m, Y.fleet(m)]; }), mxm = 1;
    fm.forEach(function(x){ mxm = Math.max(mxm, left(x[1]) >= 0 ? x[1].rev : x[1].tc + x[1].rep); });
    h += '<div class="card pfm">' + ct('Fleet by month', 'height = revenue · click a month')
      + '<div class="pfC">' + fm.map(function(x){ return capP(x[1], mxm, '--pm', mName(x[0]), int(x[1].trips) + (x[0] === last ? ' · 1–' + lastD : ''), 'flPfMonth(\'' + (x[0] === M ? '' : x[0]) + '\')', M && x[0] !== M ? 'dim' : ''); }).join('') + '</div></div>'
      ;
    /* boat × month */
    /* §flPfFit · one table, two readings: what each boat left, or depreciation set aside − repairs (owner's first idea) */
    var dm = pfV === 'dep', val = function(r){ return dm ? r.dep - r.rep : left(r); };
    var rows = '';
    piers.forEach(function(p){
      rows += '<tr class="pfb"><td colspan="' + (Y.months.length + 2) + '">' + PIER[p].toUpperCase() + '</td></tr>';
      if(dm && p === 'rent') return; /* a rented boat has no depreciation of ours */
      boats.filter(function(b){ return b.at === p; }).sort(function(a, z){ return val(Y.of2(z.id)) - val(Y.of2(a.id)); }).forEach(function(b){
        var yv = val(Y.of2(b.id));
        rows += '<tr><td>' + ag(yv < 0 ? RED2 : GRN2, b.name) + '</td>' + Y.months.map(function(m){ var r = Y.of2(b.id, m), v = val(r), on = r.rev || r.rep || r.rent;
          return '<td class="' + (m === M ? 'sel ' : '') + (on ? cl(v) : 'zer') + '">' + (on ? sg(v) : '–') + '</td>'; }).join('')
          + '<td class="yr ' + cl(yv) + '">' + sg(yv) + '</td></tr>';
      });
      (Y.svc || []).filter(function(b){ return b.home === p; }).forEach(function(b){
        var yv = val(Y.of2(b.id));
        rows += '<tr class="pfsr"><td>' + '<span class="pfst" title="Service boat · carries no customers · fuel + repairs">' + ag('#8A93A6', b.name) + '<i>SERVICE</i></span></td>' + Y.months.map(function(m){ var r = Y.of2(b.id, m), v = val(r), on = r.tc || r.rep;
          return '<td class="' + (m === M ? 'sel ' : '') + (on ? cl(v) : 'zer') + '">' + (on ? sg(v) : '–') + '</td>'; }).join('')
          + '<td class="yr ' + cl(yv) + '">' + sg(yv) + '</td></tr>';
      });
    });
    var Fy = dm ? Y.fleetC('') : Y.fleet(''), ft = dm ? Y.fleetC : Y.fleet;
    h += '<div class="card pfy">' + ct('Each boat · each month <span class="pfsw"><button type="button" class="' + (dm ? '' : 'on') + '" onclick="flPfView(\'left\')">Left</button><button type="button" class="' + (dm ? 'on' : '') + '" onclick="flPfView(\'dep\')">Depreciation − repairs</button></span>',
        dm ? 'depreciation set aside in Trip P&amp;L − actual repairs' : 'left = revenue − trip cost (no depreciation) − repairs')
      + '<div class="pfx"><table class="t pfz">' + th([['Boat']].concat(Y.months.map(function(m){ return [mName(m), 'right']; })).concat([['Year', 'right']])) + '<tbody>' + rows + '</tbody>'
      + '<tfoot><tr><td><b>' + (dm && Y.nr ? 'Company boats' : 'All boats') + '</b></td>' + Y.months.map(function(m){ var v = val(ft(m)); return '<td class="' + (m === M ? 'sel ' : '') + cl(v) + '">' + sg(v) + '</td>'; }).join('') + '<td class="yr ' + cl(val(Fy)) + '">' + sg(val(Fy)) + '</td></tr></tfoot></table></div>'
      + '<div class="pfn">' + (error ? error + ' · Showing saved figures. ' : '') + 'Trip figures are Trip P&amp;L\'s: a cost line uses the actual once staff key it, else the estimate. Repairs = maintenance jobs and memos (done and in progress) by their date; repairs before ' + mName(Y.first) + ' are left out because Trip P&amp;L starts then.' + ((Y.svc || []).length ? ' Service boats carry no customers: their fuel and repairs are taken off the pier\'s left and All boats (no capsule, not counted as a boat in profit).' : '') + (Y.nr ? ' Rented monthly: trip cost carries the whole rent the contract makes us pay each month (per calendar day), not the per-trip share, so days it did not sail still cost.' : '') + ' Click a boat to open its history.</div></div>';
    return h;
  }
  /* the left-list row: figures only once this topic has been read (the list never starts the heavy read by itself) */
  function pfSide(){
    return pfBadge && pfBadge.date === curDate() ? pfBadge.row : ['pb', 'Profit by boat', 'Revenue − trip cost − repairs', null, GRN2];
  }
  window.flPfRetry = function(){ PF = {}; if(tab === 'pb') redraw(); };
  window.flPfView = function(v){ pfV = v === 'dep' ? 'dep' : 'left'; if(tab === 'pb') window.flRenderDashboard(); };
  window.flPfMonth = function(m){ pfM = m || ''; if(tab === 'pb') window.flRenderDashboard(); };
  /* §flFuel (2026-12-16) · owner "ออกแบบ สำหรับ Fuel ต่อเลย ตอนนี้กดแล้วเด้งไปหน้า Fuel แต่ควรทำเป็นตัวสรุปเหมือนดีไซน์ของหน้านี้":
     the Fuel topic is drawn here like Profit by boat. Every figure is the server's fuel report (GET /v1/fleet/reports/fuel?month=),
     the same one the Fuel page reads; one read per month shown (the month in view + the months of the trend for the chart). */
  var fuM = '', fuLg = false, fuPg = '', fuPk = false; /* fuPk: the programme picker is open */ /* fuPg: one programme picked on the Each boat card ('' = all, the overview) */ /* the programme colour list under the Each boat title stays folded until asked for */
  /* §flFuelPlan: the set fuel comes from the Trip P&L (GET /v1/reports/trip-pl/fuel?month=: per company boat and programme, plan_cost =
     the fuel line's estimate, pl_cost = what it used); it is laid onto the fuel report's boats and programmes. A programme the Trip P&L
     has no sailed trip for (a move between piers, no route) gets trips 0 so it draws no piece. Until it arrives the report stands alone. */
  var fuMx = {};
  function fuRep(m){
    var r = read('/v1/fleet/reports/fuel', { month: m }), p = read('/v1/reports/trip-pl/fuel', { month: m });
    if(!r || !p) return r;
    var c = fuMx[m]; if(c && c.r === r && c.p === p) return c.v;
    var v = {}; Object.keys(r).forEach(function(k){ v[k] = r[k]; });
    var bs = (r.boats || []).map(function(b){ var o = {}; Object.keys(b).forEach(function(k){ o[k] = b[k]; }); o.routes = (b.routes || []).map(function(x){ var y = {}; Object.keys(x).forEach(function(k){ y[k] = x[k]; }); y.trips = 0; return y; }); return o; });
    (p.boats || []).forEach(function(pb){
      var b = bs.filter(function(o){ return o.boat_id === pb.boat_id; })[0];
      if(!b){ b = { boat_id: pb.boat_id, name: pb.name, cost: 0, fuel: 0, pax: 0, days: 0, routes: [] }; bs.push(b); }
      (pb.routes || []).forEach(function(pr){
        var x = b.routes.filter(function(o){ return o.route_id === pr.route_id; })[0];
        if(!x){ x = { route_id: pr.route_id, name: pr.name, days: 0, fuel: 0, cost: 0, pax: 0 }; b.routes.push(x); }
        x.trips = n(pr.trips); x.plan_cost = n(pr.plan_cost); x.pl_cost = n(pr.pl_cost);
      });
    });
    v.boats = bs; v.plan_cost = n(p.plan_cost); v.pl_cost = n(p.pl_cost);
    fuMx[m] = { r: r, p: p, v: v };
    return v;
  }
  /* set vs used for a whole report: the server's month totals, else the sum of its boats' programmes; null when it has no set fuel */
  function fuPlan(r){
    if(!r) return null;
    if(r.plan_cost != null) return { plan: n(r.plan_cost), used: n(r.pl_cost != null ? r.pl_cost : r.cost) };
    var plan = 0, used = 0, any = false;
    (r.boats || []).forEach(function(b){ (b.routes || []).forEach(function(x){ if(x.plan_cost != null){ any = true; plan += n(x.plan_cost); used += n(x.pl_cost != null ? x.pl_cost : x.cost); } }); });
    return any ? { plan: plan, used: used } : null;
  }
  function fuCap(v, mx, cssv, top, em, emCls, lab, sub, col, click, cls, tip){
    var f = mx ? v / mx : 0;
    return '<div class="pfc ' + (cls || '') + '"' + (click ? ' onclick="' + click + '" role="button"' : '') + ' title="' + esc(tip || '') + '"><b>' + top + '</b><div class="pfs">'
      + (f > 0 ? '<u style="height:max(7px,calc(var(' + cssv + ') * ' + (Math.round(f * 10000) / 10000) + '));background:' + col + '"></u>' : '<u class="idle" style="height:34px"></u>') + '</div>'
      + '<em class="' + (emCls || '') + '">' + (em || '&nbsp;') + '</em><div class="pff"><i style="background:' + col + '"></i><span>' + esc(lab) + '</span><small>' + sub + '</small></div></div>';
  }
  function fuel(ds, X){
    var cur = ds.slice(0, 7), F0 = X.F;
    if(!F0) return '<div class="card">' + wait() + '</div>';
    F0 = fuRep(cur) || F0;   /* with the Trip P&L's set fuel laid on, once it has answered */
    var months = ((F0.trend && F0.trend[0] && F0.trend[0].months) || []).map(function(x){ return x.month; }).filter(function(m){ return m <= cur; });
    if(months.indexOf(cur) < 0) months.push(cur);
    if(fuM && months.indexOf(fuM) < 0) fuM = '';
    var M = fuM || cur, F = M === cur ? F0 : fuRep(M), h = '', lastD = +ds.slice(8, 10);
    h += '<div class="pfh"><h2>Fuel<small>' + mName(M) + ' ' + M.slice(0, 4) + (M === cur ? ' · 1–' + lastD : '') + (F ? ' · ' + (F.boats || []).filter(function(b){ return !b.rented; }).length + ' boats' + ((F.boats || []).some(function(b){ return b.rented; }) ? ' + ' + (F.boats || []).filter(function(b){ return b.rented; }).length + ' rented monthly' : '') + ' · ' + int(F.trip_days) + ' boat-days · ' + int(F.pax) + ' pax' : '') + '</small></h2><div class="pft">'
      + months.map(function(m){ return '<button type="button" class="' + (m === M ? 'on' : '') + '" onclick="flFuMonth(\'' + m + '\')">' + mName(m) + '</button>'; }).join('')
      + '<button type="button" class="fugo" onclick="flDeckGo(\'fl-fuel\')">Fuel page ›</button></div></div>';
    if(!F) return h + '<div class="card">' + wait() + '</div>';
    var P = F.previous || {}, cpp = n(F.cost_per_pax), ch = P.cost_per_pax ? (cpp - n(P.cost_per_pax)) / n(P.cost_per_pax) * 100 : null;
    var fam = (F.families || []).filter(function(f){ return n(f.fuel) > 0; }), frev = 0, fcost = 0; fam.forEach(function(f){ frev += n(f.revenue); fcost += n(f.cost); });
    var lpp = n(F.pax) ? n(F.fuel) / n(F.pax) : 0, an = F.anomalies || [];
    h += '<div class="card pfk fuk">'
      + '<div class="hero"><b><small>฿</small>' + kk(F.cost) + '</b><span>FUEL COST</span></div>'
      + '<div><b>' + kk(F.fuel) + '<small> L</small></b><span>LITRES</span></div>'
      + '<div><b><small>฿</small>' + int(cpp) + '</b><span>PER PAX' + (ch !== null ? ' · <i class="' + (ch <= 0 ? 'pos' : 'neg') + '">' + (ch > 0 ? '+' : '−') + Math.abs(Math.round(ch)) + '% vs ' + mName(P.month || M) + '</i>' : '') + '</span></div>'
      + '<div><b>' + (Math.round(lpp * 10) / 10).toFixed(1) + '<small> L</small></b><span>LITRES PER PAX</span></div>'
      + '<div><b' + (frev ? '>' + Math.round(fcost / frev * 100) + '<small>%</small>' : ' class="zer">—') + '</b><span>OF TRIP REVENUE</span></div>'
      + (function(){ var q = fuPlan(F); if(!q) return '<div><b class="zer">—</b><span>SAVED VS SET FUEL</span></div>'; var v = q.plan - q.used, d = q.plan ? (q.used - q.plan) / q.plan * 100 : 0; return '<div class="fusv"><b class="' + (v >= 0 ? 'pos' : 'neg') + '"><small>฿</small>' + (v >= 0 ? '+' : '−') + kk(Math.abs(v)) + '</b><span>' + (v >= 0 ? 'SAVED' : 'OVER') + ' VS SET FUEL · ' + (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(Math.round(d)) + '%</span></div>'; })()
      + (F.budget != null ? '<div><b class="' + (F.over_budget ? 'neg' : 'pos') + '"><small>฿</small>' + kk(F.budget) + '</b><span>BUDGET · ' + (F.over_budget ? 'OVER' : 'WITHIN') + '</span></div>' : '<div><b class="zer">—</b><span>BUDGET NOT SET</span></div>')
      + '<div><b class="' + (an.length ? 'pk' : 'pos') + '">' + an.length + '</b><span>UNUSUAL DAYS</span></div></div>';
    /* §flFuelPlan · owner "มันควรเป็นเรือแบบเดิม … แบ่งกราฟเป็นเหมือนรายได้ ค่าใช้จ่าย แต่เป็นโปรแกรมแทน … ก้อนใหญ่คือน้ำมันที่กำหนด
       และสีข้างในคือน้ำมัน Avg ที่ใช้": one capsule a boat (under its pier, as before), cut into one piece per programme it ran.
       A piece's size = the fuel set for that programme (Trip P&L's estimate) per trip; the colour inside = the fuel used (Trip P&L's
       figure) per trip, so a piece not filled to the top used less than set; a red hatch on top = used more than set.
       routes[].plan_cost (set) / pl_cost (used) / trips come from GET /v1/reports/trip-pl/fuel (fuRep); until it has answered the card says so. */
    var boats = F.boats || [], odd = function(b){ return n(b.l_per_hour) > 300 || (b.run_hours && n(b.l_per_hour) < 30); };
    var rc = function(id){ var rt = null; try{ rt = typeof getRoute === 'function' ? getRoute(id) : null; }catch(_){ } return rt || {}; };
    var progs = {}, ptr = {}; boats.forEach(function(b){ (b.routes || []).forEach(function(r){ var t = n(r.trips != null ? r.trips : r.days); if(t && r.route_id){ progs[r.route_id] = r.name || rc(r.route_id).name || r.route_id; ptr[r.route_id] = (ptr[r.route_id] || 0) + t; } }); });
    /* §flFuPick: every boat programme of the Config (Settings > Programs order, per pier), not only the ones that ran; one that did not run this month is dim, still pickable */
    var cfgR = (typeof ROUTES !== 'undefined' && Array.isArray(ROUTES) ? ROUTES : []).filter(function(r){ return r && r.id && r.active !== false && !(typeof laIsLandRoute === 'function' && laIsLandRoute(r)); });
    cfgR.forEach(function(r){ if(!progs[r.id]) progs[r.id] = r.name || r.id; });
    if(fuPg && !progs[fuPg]) fuPg = '';
    var pkGroups = (function(){
      var g = {}, order = ['tublamu', 'panwa', 'ranong'], seen = {};
      cfgR.forEach(function(r){ seen[r.id] = 1; var p = order.indexOf(r.pier) >= 0 ? r.pier : 'other'; (g[p] = g[p] || []).push(r.id); });
      Object.keys(ptr).forEach(function(id){ if(!seen[id]){ var p = rc(id).pier; p = order.indexOf(p) >= 0 ? p : 'other'; (g[p] = g[p] || []).push(id); } });
      return order.concat(['other']).filter(function(p){ return g[p] && g[p].length; }).map(function(p){ return [p, g[p]]; });
    })();
    var picker = function(){
      var cur = fuPg ? rc(fuPg) : null, dot = cur ? (cur.color || CYC) : null;
      var h = '<span class="fupk' + (fuPk ? ' open' : '') + '"><button type="button" class="fupkb' + (fuPg ? ' on' : '') + '" onclick="flFuPick()" title="See one programme">'
        + (fuPg ? '<i style="background:' + dot + '"></i>' + esc(progs[fuPg]) : 'All programmes') + '<span class="car">' + (fuPk ? '▴' : '▾') + '</span></button>';
      if(fuPg) h += '<button type="button" class="fupkx" onclick="flFuProg(\'\')" title="Back to all programmes">✕</button>';
      if(fuPk){
        h += '<div class="fupkp"><div class="fupkh"><button type="button" class="fuch all' + (!fuPg ? ' sel' : '') + '" onclick="flFuProg(\'\')">All programmes</button><span>Order as in Settings · Programs</span></div><div class="fupkw">';
        pkGroups.forEach(function(x){
          var p = x[0], t = PTAG[p] || ['#EEF1F6', '#4A5368'];
          h += '<div class="fupkg"><span class="ptag" style="background:' + t[0] + ';color:' + t[1] + '">' + (PIER[p] || 'Other') + '</span><div class="fupkc">'
            + x[1].map(function(id){ var c = rc(id).color || CYC, k = ptr[id] || 0; return '<button type="button" class="fuch' + (id === fuPg ? ' sel' : '') + (k ? '' : ' none') + '" style="--c:' + c + '" onclick="flFuProg(\'' + esc(id) + '\')" title="' + esc(progs[id] + ' · ' + (k ? k + ' trips' : 'no trips') + ' in ' + mName(M)) + '"><i></i>' + esc(progs[id]) + '<small>' + (k || '—') + '</small></button>'; }).join('')
            + '</div></div>';
        });
        h += '</div></div>';
      }
      return h + '</span>';
    };
    var hasPlan = boats.some(function(b){ return (b.routes || []).some(function(r){ return r.plan_cost != null; }); });
    var B2 = boats.filter(function(b){ var bo = (typeof window.getBoat === 'function') ? window.getBoat(b.boat_id) : null; return !(bo && bo.serviceBoat); }).map(function(b){   /* §fdSvc · no service boat (dinghy) in the fuel capsules */
      var o = { id: b.boat_id, name: b.rented ? boatName(b.boat_id, b.name) : b.name, rent: !!b.rented, all: 0, trips: 0, plan: 0, used: 0, rs: [] }, c = {};
      /* the boats and their places stay the same whatever programme is picked: pier and order come from all its trips */
      (b.routes || []).forEach(function(r){
        var t = n(r.trips != null ? r.trips : r.days), used = n(r.pl_cost != null ? r.pl_cost : r.cost), plan = n(r.plan_cost); if(!t) return;
        var p = rc(r.route_id).pier; if(p && PIER[p]) c[p] = (c[p] || 0) + t; o.all += t;
        if(fuPg && r.route_id !== fuPg) return;
        o.trips += t; o.plan += plan; o.used += used; o.rs.push({ id: r.route_id, name: r.name || rc(r.route_id).name || r.route_id, t: t, plan: plan, used: used, col: rc(r.route_id).color || CYC });
      });
      var best = '', nn = 0; Object.keys(c).forEach(function(p){ if(c[p] > nn){ nn = c[p]; best = p; } }); o.at = o.rent ? 'rent' : (best || 'tublamu');   /* §fuRent: boats on a monthly rent contract stand in their own group, as on Profit by boat */
      o.rs.sort(function(a, z){ return z.plan - a.plan; });
      return o;
    }).filter(function(o){ return o.all; }), mx = 1, legend = {};
    B2.forEach(function(o){ if(!o.trips) return; mx = Math.max(mx, o.plan / o.trips, o.used / o.trips); o.rs.forEach(function(r){ legend[r.id] = r; }); });
    var piers = ['tublamu', 'panwa', 'ranong', 'rent'].filter(function(p){ return B2.some(function(o){ return o.at === p; }); });
    var OVR = 'repeating-linear-gradient(135deg,#7A1F12 0 4px,#fff 4px 6px)', sav = function(v){ v = Math.round(v); return (v > 0 ? '+' : v < 0 ? '−' : '') + kk(Math.abs(v)); }, pct = function(d){ d = Math.round(d); return (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + '%'; };
    var piece = function(r, T){
      var hp = r.plan / T / mx, f = r.plan ? Math.min(1, r.used / r.plan) : 1, over = r.plan && r.used > r.plan ? (r.used - r.plan) / T / mx : 0, q = function(v){ return Math.round(v * 10000) / 10000; };
      return (over > 0 ? '<u class="fuO" style="height:max(9px,calc(var(--pc) * ' + q(over) + '));background:' + OVR + '"></u>' : '')
        + '<u class="fuP" title="' + esc(r.name + '\n' + r.t + ' trips · set ' + K(r.plan / r.t) + ' · used ' + K(r.used / r.t) + ' per trip (' + (r.plan ? Math.round(r.used / r.plan * 100) : '–') + '%)') + '" style="height:max(9px,calc(var(--pc) * ' + q(hp) + '));background:' + r.col + '2E;box-shadow:inset 0 0 0 1.5px ' + r.col + '66"><i style="height:' + Math.round(f * 100) + '%;background:' + r.col + '"></i></u>';
    };
    h += '<div class="card pfe">' + ct('Each boat · fuel saved vs set · ' + mName(M), '<span class="pfl"><i style="background:#C9D8EE"></i>Pale = set (Trip P&amp;L estimate)<i style="background:' + CYC + '"></i>Solid = used<i style="background:' + OVR + '"></i>Over set</span>' + (hasPlan ? picker() : '') + (hasPlan && !fuPg ? '<button type="button" class="fulgb' + (fuLg ? ' on' : '') + '" onclick="flFuLegend()">Programme colours ' + (fuLg ? '▴' : '▾') + '</button>' : ''))
      + (hasPlan && fuLg && !fuPg ? '<div class="fulg">' + Object.keys(legend).sort(function(a, z){ return (+a.slice(1) || 0) - (+z.slice(1) || 0); }).map(function(k){ var r = legend[k]; return '<span><i style="background:' + r.col + '"></i>' + esc(r.name) + '</span>'; }).join('') + '</div>' : '')
      + (!hasPlan ? empty('Reading the set fuel from the Trip P&L…') : '<div class="pfp">' + piers.map(function(p){
        var l = B2.filter(function(o){ return o.at === p; }).sort(function(a, z){ return z.all - a.all || a.name.localeCompare(z.name); }), pl = 0, us = 0; l.forEach(function(o){ pl += o.plan; us += o.used; });
        var d = pl ? (us - pl) / pl * 100 : 0;
        return '<div class="pfg" style="flex:' + Math.max(l.length, 3) + '"><div class="fh"><span class="ptag" style="background:' + PTAG[p][0] + ';color:' + PTAG[p][1] + '">' + PIER[p] + '</span>' + (fuPg && !pl ? '<span>no trips on this programme</span></div>' : '<span>' + (fuPg ? l.filter(function(o){ return o.trips; }).length + ' of ' + l.length : l.length) + ' boats · ' + (pl - us >= 0 ? 'saved' : 'over') + ' <b class="' + (d > 0 ? 'neg' : 'pos') + '">' + K(Math.abs(pl - us)) + '</b> · ' + pct(d) + ' vs set</span></div>')
          + '<div class="pfC">' + l.map(function(o){
            if(!o.trips) return '<div class="pfc dim" title="' + esc(o.name + ' did not run this programme in ' + mName(M)) + '"><b class="zer">—</b><div class="pfs"><u class="idle" style="height:34px"></u></div><em class="zer">not run</em><div class="pff"><i style="background:#C9D2DF"></i><span>' + esc(String(o.name).replace(/([a-z])(\d+)$/i, '$1 $2')) + '</span><small>0 trips</small></div></div>';
            var d = o.plan ? (o.used - o.plan) / o.plan * 100 : 0, cls = d > 0 ? 'neg' : 'pos';
            var tip = o.name + ' · ' + o.trips + ' trips\nSet ' + K(o.plan) + ' · used ' + K(o.used) + ' · ' + (o.plan >= o.used ? 'saved ' : 'over by ') + K(Math.abs(o.plan - o.used)) + '\nPer trip: set ' + K(o.plan / o.trips) + ' · used ' + K(o.used / o.trips) + '\n\n' + o.rs.map(function(r){ return r.name + ': ' + r.t + ' trips · set ' + K(r.plan / r.t) + ' · used ' + K(r.used / r.t); }).join('\n');
            return '<div class="pfc" onclick="flDeckGo(\'fl-fuel\')" role="button" title="' + esc(tip) + '"><b class="' + cls + '">' + sav(o.plan - o.used) + '</b><div class="pfs fuS">' + o.rs.map(function(r){ return piece(r, o.trips); }).join('') + '</div>'
              + '<em class="' + cls + '">' + pct(d) + '<small> vs set</small></em><div class="pff"><i style="background:' + (d > 0 ? RED2 : CYC) + '"></i><span>' + esc(String(o.name).replace(/([a-z])(\d+)$/i, '$1 $2')) + '</span><small>' + o.trips + (o.trips === 1 ? ' trip' : ' trips') + '</small></div></div>';
          }).join('') + '</div></div>';
      }).join('') + '</div>') + '</div>';
    /* the fleet month by month (one report a month) */
    var mm = months.map(function(m){ return [m, m === cur ? F0 : fuRep(m)]; }), mxm = 1;
    mm.forEach(function(x){ if(!x[1]) return; var q = fuPlan(x[1]); mxm = Math.max(mxm, q ? Math.max(q.plan, q.used) : n(x[1].cost)); });
    h += '<div class="card pfm">' + ct('Fleet by month', '<b class="pos">+saved</b> / <b class="neg">−over</b> set · used under')
      + '<div class="pfC">' + mm.map(function(x){ var r = x[1];
        if(!r) return fuCap(0, 1, '--pm', '…', '', '', mName(x[0]), 'loading', '#C9D2DF', '', '', '');
        var q = fuPlan(r);
        if(q){ var v = q.plan - q.used, on = x[0] === M, k = function(a){ return Math.round(a / mxm * 10000) / 10000; };
          return '<div class="pfc' + (on ? '' : ' dim') + '" onclick="flFuMonth(\'' + x[0] + '\')" role="button" title="' + esc(mName(x[0]) + ': set ' + K(q.plan) + ' · used ' + K(q.used) + ' · ' + (v >= 0 ? 'saved ' : 'over by ') + K(Math.abs(v))) + '"><b class="' + (v >= 0 ? 'pos' : 'neg') + '">' + (v >= 0 ? '+' : '−') + kk(Math.abs(v)) + '</b><div class="pfs fuS">'
            + (v < 0 ? '<u class="fuO" style="height:max(9px,calc(var(--pm) * ' + k(-v) + '));background:repeating-linear-gradient(135deg,#7A1F12 0 4px,#fff 4px 6px)"></u>' : '')
            + '<u class="fuP" style="height:max(9px,calc(var(--pm) * ' + k(q.plan) + '));background:#2B4C9B2E;box-shadow:inset 0 0 0 1.5px #2B4C9B66"><i style="height:' + Math.round(Math.min(1, q.plan ? q.used / q.plan : 1) * 100) + '%;background:' + (on ? NAVY : CYC) + '"></i></u></div>'
            + '<em>' + kk(q.used) + '</em><div class="pff"><i style="background:' + (on ? NAVY : CYC) + '"></i><span>' + mName(x[0]) + '</span><small>' + int(r.trip_days) + ' days</small></div></div>'; }
        return fuCap(n(r.cost), mxm, '--pm', kk(r.cost), '฿' + int(r.cost_per_pax) + '/pax', '', mName(x[0]), int(r.trip_days) + ' days', x[0] === M ? NAVY : CYC, 'flFuMonth(\'' + x[0] + '\')', x[0] !== M ? 'dim' : '', K(r.cost) + ' · ' + int(r.fuel) + ' L · ' + int(r.pax) + ' pax');
      }).join('') + '</div></div>';
    /* by programme */
    var mxp = 0; fam.forEach(function(f){ mxp = Math.max(mxp, n(f.baht_per_pax)); });
    h += '<div class="card pfy fup">' + ct('Fuel by programme', 'share of the programme\'s trip revenue')
      + '<div class="pfx"><table class="t pfz">' + th([['Programme'], ['Pax', 'right'], ['L / pax', 'right'], ['฿ / pax', 'right'], ['% rev', 'left']]) + '<tbody>'
      + fam.sort(function(a, z){ return n(z.cost) - n(a.cost); }).map(function(f){ return '<tr><td>' + ag(n(f.baht_per_pax) >= mxp && fam.length > 1 ? '#F08DBD' : CYC, f.name, K(f.cost)) + '</td><td>' + int(f.pax) + '</td><td>' + (Math.round(n(f.l_per_pax) * 10) / 10).toFixed(1) + '</td><td>฿' + int(f.baht_per_pax) + '</td><td class="fub">' + bar(n(f.pct_of_revenue) * 4, CYC, 38) + ' <b>' + n(f.pct_of_revenue) + '%</b></td></tr>'; }).join('')
      + '</tbody></table></div></div>';
    /* unusual days + engine hours to check */
    var chk = boats.filter(odd);
    /* §fuUsualGrid (owner "แบบนี้ งง"): the card says in its title what it shows. Unusual days (if any) in their own table; under it,
       one small table a pier: a row a boat, a column a programme family, the boat's usual litres a day there (the yardstick). */
    h += '<div class="card pfy fua">' + ct(an.length ? 'Unusual days · ' + an.length : 'Fuel a day · by programme', an.length ? 'over 30% above the boat\'s usual on that programme' : '<span class="fuok">✓ No unusual day</span>')
      + '<div class="pfx">'
      + (an.length ? '<table class="t pfz">' + th([['Boat'], ['Day', 'right'], ['Litres', 'right'], ['Usual', 'right'], ['Over', 'right']]) + '<tbody>' + an.map(function(a){ return '<tr><td>' + ag('#F08DBD', a.name) + '</td><td>' + +a.date.slice(8, 10) + ' ' + mName(a.date.slice(0, 7)) + (a.family ? '<small class="fufam">' + esc(String(a.family).replace(/ Islands$/, '')) + '</small>' : '') + '</td><td>' + int(a.fuel) + '</td><td>' + int(a.average) + '</td><td class="neg">+' + n(a.pct) + '%</td></tr>'; }).join('') + '</tbody></table>' : '')
      + fuUsual(F, !!an.length)
      + '</div>'
      + '<div class="pfn">' + (chk.length ? '<b class="neg">Check engine hours:</b> ' + chk.map(function(b){ return esc(b.name) + ' ' + Math.round(n(b.l_per_hour)) + ' L/h'; }).join(', ') + ' · ' : '') + 'Logged ' + n(F.logged_pct) + '% of boat-days' + (F.price_missing ? ' · <b class="neg">fuel price missing</b>' : '') + '</div></div>';
    return h;
  }
  /* §fuFam: with no unusual day, each boat's usual litres a day per programme family (the yardstick a day is held against) */
  function fuUsual(F, below){
    var fn = {}; (F.families || []).forEach(function(f){ fn[f.family_id] = String(f.name || f.family_id).replace(/ Islands$/, '').replace(/ Phi Phi Maiton$/, '').replace(/^Phi Phi Bamboo$/, 'Phi Phi').replace(/^Krabi \+ Phang Nga$/, 'Krabi'); });
    var groups = {}, order = ['tublamu', 'panwa', 'ranong', 'rent'];
    (F.boats || []).forEach(function(b){
      var g = {}, pc = {}, best = '', nn = 0;
      (b.routes || []).forEach(function(r){ if(!r.route_id || r.route_id === '_pos' || !n(r.days)) return; var rt = getRoute2(r.route_id) || {}, k = rt.familyId || r.route_id; g[k] = g[k] || { f: 0, d: 0 }; g[k].f += n(r.fuel); g[k].d += n(r.days); if(rt.pier) pc[rt.pier] = (pc[rt.pier] || 0) + n(r.days); });
      if(!Object.keys(g).length) return;
      Object.keys(pc).forEach(function(p){ if(pc[p] > nn){ nn = pc[p]; best = p; } });
      var p = b.rented ? 'rent' : (order.indexOf(best) >= 0 ? best : 'tublamu');
      (groups[p] = groups[p] || []).push({ name: b.rented ? boatName(b.boat_id, b.name) : b.name, g: g });
    });
    var h = '';
    order.forEach(function(p){
      var rows = groups[p]; if(!rows) return;
      var cols = {}; rows.forEach(function(r){ Object.keys(r.g).forEach(function(k){ cols[k] = (cols[k] || 0) + r.g[k].d; }); });
      var ks = Object.keys(cols).sort(function(a, z){ return cols[z] - cols[a]; });
      rows.sort(function(a, z){ return a.name.localeCompare(z.name); });
      var t = PTAG[p] || ['#EEF1F6', '#4A5368'];
      h += '<div class="fuug"><div class="fuuh"><span class="ptag" style="background:' + t[0] + ';color:' + t[1] + '">' + PIER[p] + '</span><span>litres a day, usual</span></div><table class="t pfz fuut">'
        + th([['Boat']].concat(ks.map(function(k){ return [esc(fn[k] || (getRoute2(k) || {}).name || k), 'right']; }))) + '<tbody>'
        + rows.map(function(r){ return '<tr><td><b>' + esc(r.name) + '</b></td>' + ks.map(function(k){ var c = r.g[k]; return c ? '<td title="' + c.d + ' days"><b>' + int(c.f / c.d) + '</b> <small>L</small></td>' : '<td class="zer">—</td>'; }).join('') + '</tr>'; }).join('')
        + '</tbody></table></div>';
    });
    return h ? (below ? '<div class="fuusub">Usual litres a day, the yardstick a day is held against</div>' : '') + h : '';
  }
  function getRoute2(id){ try{ return typeof getRoute === 'function' ? getRoute(id) : null; }catch(_){ return null; } }
  function fuSide(F){ return ['fu', 'Fuel', F ? (K(F.cost) + ' · ฿' + int(F.cost_per_pax) + ' per pax') : '', F ? ((F.anomalies || []).length ? ['Unusual ' + F.anomalies.length, 'a'] : ['OK', '']) : null, NAVY]; }
  window.flFuProg = function(v){ fuPg = v || ''; fuPk = false; if(tab === 'fu') window.flRenderDashboard(); };
  window.flFuPick = function(){ fuPk = !fuPk; if(tab === 'fu') window.flRenderDashboard(); };
  if(typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', function(e){ if(fuPk && tab === 'fu' && !(e.target.closest && e.target.closest('.fupk'))){ fuPk = false; window.flRenderDashboard(); } });
  window.flFuLegend = function(){ fuLg = !fuLg; if(tab === 'fu') window.flRenderDashboard(); };
  window.flFuMonth = function(m){ fuM = m || ''; if(tab === 'fu') window.flRenderDashboard(); };
  function fuCss(){
    return '.dk.fdk .det.pfw.fuw{grid-template-columns:minmax(0,3.2fr) minmax(0,3.6fr) minmax(0,3.2fr);grid-template-areas:"h h h" "k k k" "e e e" "m p a"}.dk.fdk .fuw>.fup{grid-area:p}.dk.fdk .fuw>.fua{grid-area:a}'
      + '.dk.fdk.pff .det.pfw.fuw{grid-template-rows:auto auto minmax(0,1.25fr) minmax(0,1fr)}.dk.fdk.pff .fuw>.fup,.dk.fdk.pff .fuw>.fua{margin-bottom:0}'
      + '.dk.fdk .fuw .pfc>b{color:' + NAVY + '}.dk.fdk .fuw .pfc>em{color:#4A5368}.dk.fdk .fuw .pfc>em.fuh{color:#C2408A}.dk.fdk .fuk>div.hero{background:#EEF3FB}.dk.fdk .fuk span i{font-style:normal;font-weight:800}'
      + '.dk.fdk .fuk>div:nth-child(2),.dk.fdk .fuk>div:nth-child(3){border-top-color:' + CYC + '}.dk.fdk .fuk>div:nth-child(8):has(b.pk){border-top-color:#F08DBD}.dk.fdk .fuk b.pk{color:#C2408A}'
      + '.dk.fdk .fuw .fub{text-align:left;white-space:nowrap}.dk.fdk .fuw .fub .bar{display:inline-block;vertical-align:middle}.dk.fdk .fuw .pfz td.neg{background:#FDE8F2;color:#C2408A}'
      + '.dk.fdk .fuw .fulgb{font:inherit;font-size:11.5px;font-weight:700;margin-left:12px;padding:3px 11px;border-radius:13px;border:1px solid #D5DCE7;background:#fff;color:#4A5368;cursor:pointer;letter-spacing:0;text-transform:none}.dk.fdk .fuw .fusel{font:inherit;font-size:11.5px;font-weight:700;margin-left:12px;padding:3px 8px;border-radius:13px;border:1px solid #D5DCE7;background:#fff;color:' + NAVY + ';cursor:pointer;letter-spacing:0;text-transform:none;max-width:220px}.dk.fdk .fuw .fusel.on{background:#EAF8FC;border-color:' + CY + '}.dk.fdk .fuw .fupn{color:#0E7C9A;font-style:normal}.dk.fdk .fuw .fuus{text-align:left!important}.dk.fdk .fuw .fuus span{display:inline-block;margin-right:12px;font-size:11.5px;color:#5B6478;white-space:nowrap}.dk.fdk .fuw .fuus b{color:' + NAVY + '}.dk.fdk .fuw tr.fuush td{font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7A8499;padding-top:12px;text-align:left}.dk.fdk .fuw .fuok{color:' + GRN2 + ';font-weight:700}.dk.fdk .fuw .fuug{padding:8px 0 4px}.dk.fdk .fuw .fuuh{display:flex;align-items:center;gap:8px;padding:2px 14px 6px;font-size:10.5px;font-weight:600;color:#7A8499}.dk.fdk .fuw .fuut td,.dk.fdk .fuw .fuut th{text-align:right}.dk.fdk .fuw .fuut td:first-child,.dk.fdk .fuw .fuut th:first-child{text-align:left}.dk.fdk .fuw .fuut td{white-space:nowrap;padding-top:6px;padding-bottom:6px}.dk.fdk .fuw .fuut td small{display:inline;font-size:9.5px;color:#9AA3B5;font-weight:600}.dk.fdk .fuw .fuusub{font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#7A8499;padding:12px 14px 0}.dk.fdk .fuw .fufam{display:block;font-size:10px;font-weight:600;color:#7A8499;line-height:1.1}.dk.fdk .fuw .fupk{position:relative;display:inline-flex;align-items:center;gap:4px;margin-left:12px;letter-spacing:0;text-transform:none}.dk.fdk .fuw .fupkb{font:inherit;font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:7px;padding:5px 12px 5px 13px;border-radius:16px;border:1px solid #D5DCE7;background:#fff;color:' + NAVY + ';cursor:pointer;max-width:300px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 1px 2px rgba(0,15,76,.06)}.dk.fdk .fuw .fupkb:hover{border-color:' + CY + '}.dk.fdk .fuw .fupkb.on{background:' + NAVY + ';color:#fff;border-color:' + NAVY + '}.dk.fdk .fuw .fupkb i{width:10px;height:10px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.85)}.dk.fdk .fuw .fupkb .car{font-size:10px;opacity:.7}.dk.fdk .fuw .fupkx{font:inherit;font-size:11px;width:24px;height:24px;border-radius:50%;border:1px solid #D5DCE7;background:#fff;color:#7A8499;cursor:pointer;padding:0}.dk.fdk .fuw .fupkx:hover{color:' + RED2 + ';border-color:' + RED2 + '}.dk.fdk .fuw .pfe:has(.fupk.open),.dk.fdk .fuw .pfe:has(.fupk.open) .ct{overflow:visible;position:relative;z-index:30}.dk.fdk .fuw .fupkp{position:absolute;right:0;top:calc(100% + 8px);z-index:40;width:min(920px,78vw);max-height:min(620px,72vh);overflow:auto;background:#fff;border:1px solid #E3E8F0;border-radius:16px;box-shadow:0 18px 44px rgba(0,15,76,.18);padding:12px 14px 14px;text-align:left}.dk.fdk .fuw .fupkh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;border-bottom:1px solid #EEF1F6;margin-bottom:4px}.dk.fdk .fuw .fupkh span{font-size:10.5px;font-weight:600;color:#7A8499}.dk.fdk .fuw .fupkw{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;padding-top:8px}.dk.fdk .fuw .fupkg{padding:4px 0}.dk.fdk .fuw .fupkg .ptag{display:inline-block;margin-bottom:9px}.dk.fdk .fuw .fupkc{display:flex;flex-direction:column;gap:5px}.dk.fdk .fuw .fupkc .fuch{justify-content:flex-start}.dk.fdk .fuw .fupkc .fuch small{margin-left:auto}.dk.fdk .fuw .fuch{font:inherit;font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:6px;padding:5px 6px 5px 10px;border-radius:14px;border:1px solid #DDE3EC;background:#F7F9FC;color:' + NAVY + ';cursor:pointer;white-space:nowrap}.dk.fdk .fuw .fuch i{width:9px;height:9px;border-radius:50%;background:var(--c);flex:none}.dk.fdk .fuw .fuch small{font-size:10px;font-weight:700;color:#5B6478;background:#fff;border-radius:9px;padding:1px 7px;min-width:12px;text-align:center}.dk.fdk .fuw .fuch:hover{border-color:var(--c,' + CY + ');background:#fff}.dk.fdk .fuw .fuch.none{color:#9AA3B5}.dk.fdk .fuw .fuch.none i{opacity:.4}.dk.fdk .fuw .fuch.sel{background:' + NAVY + ';color:#fff;border-color:' + NAVY + '}.dk.fdk .fuw .fuch.sel small{background:rgba(255,255,255,.18);color:#fff}.dk.fdk .fuw .fuch.all{padding-right:10px}.dk.fdk .fuw .fulgb.on{background:' + NAVY + ';color:#fff;border-color:' + NAVY + '}.dk.fdk .fuw .fuS{gap:4px}.dk.fdk .fuw .fuS u.fuO{border-radius:15px 15px 0 0;margin-bottom:-4px;box-shadow:inset 0 0 0 1.5px #7A1F12}.dk.fdk .fuw .fuS u.fuO+u.fuP{border-top-left-radius:0;border-top-right-radius:0}.dk.fdk .fuk>div.fusv{background:#F1FAF5}.dk.fdk .fuk>div.fusv:has(b.neg){background:#FDF1EE}.dk.fdk .fuw .fuS u.fuP{position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end}.dk.fdk .fuw .fuS u.fuP i{display:block;width:100%;border-radius:0 0 15px 15px}.dk.fdk .fuw .pfe em small{font-weight:600;color:#7A8499}.dk.fdk .fuw .pfm .pfc>em{font-size:11px;white-space:nowrap;color:' + NAVY + ';font-weight:700}.dk.fdk .fuw .pfm .pfc>b.pos{color:' + GRN2 + '}.dk.fdk .fuw .pfm .pfc>b.neg{color:' + RED2 + '}.dk.fdk .fuw .pfm .pfc>em.pos,.dk.fdk .fuw .pfe .pfc>em.pos{color:' + GRN2 + '}.dk.fdk .fuw .pfm .pfc>em.neg,.dk.fdk .fuw .pfe .pfc>em.neg{color:' + RED2 + '}.dk.fdk .fuw .fulg{display:flex;flex-wrap:wrap;gap:3px 14px;padding:7px 20px 0;font-size:11px;font-weight:600;color:#4A5368;flex:none}.dk.fdk .fuw .fulg span{white-space:nowrap;display:inline-flex;align-items:center;gap:5px}.dk.fdk .fuw .fulg i{width:10px;height:10px;border-radius:3px;display:inline-block}.dk.fdk .fuw .pfc>b.pos{color:' + GRN2 + '}.dk.fdk .fuw .pfc>b.neg{color:' + RED2 + '}.dk.fdk .fuw .pfe .pfp{gap:12px;padding-left:14px;padding-right:14px}.dk.fdk .fuw .pfe .pfg+.pfg{padding-left:12px}.dk.fdk .fuw .pfe .pfC{gap:3px;padding:0}.dk.fdk .fuw .pfe .pff span{font-size:10px;overflow-wrap:normal;word-break:normal;letter-spacing:-.02em}.dk.fdk .fuw .pfe .pfg .fh{flex-wrap:wrap;white-space:normal;row-gap:4px;min-height:48px;align-content:flex-start}.dk.fdk .fuw .pfe .pfc>b{font-size:16px}.dk.fdk .fuw .pfe .pfc>em{font-size:11px}.dk.fdk .fuw .pfe .pff small{white-space:normal;line-height:1.3}.dk.fdk .fuw .fup .pfz td,.dk.fdk .fuw .fup .pfz th{padding-left:7px;padding-right:7px}.dk.fdk .pft .fugo{border-style:dashed;color:' + NAVY + '}';
  }
  function pfCss(){
    var G = GRN2, R = RED2;
    return '.dk.fdk .lib.m{background:' + G + ';color:#fff}.dk.fdk .li.on.pfo{border-color:' + G + ';box-shadow:0 0 0 1px ' + G + ',0 6px 16px -8px rgba(10,138,85,.45);background:#F1FAF5}'
      + '.dk.fdk .pos{color:' + G + '}.dk.fdk .neg{color:' + R + '}.dk.fdk .zer{color:#5B6478}.dk.fdk b.pos{color:' + G + '}.dk.fdk b.neg{color:' + R + '}'
      + '@media (min-width:1101px){.main:has(>#view-fl-dashboard.active .fdk){padding-top:6px!important}}.dk.fdk .pfh{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 10px}.dk.fdk .pfh h2{margin:0;font-size:21px;font-weight:800;color:' + NAVY + '}.dk.fdk .pfh h2 small{font-size:12.5px;font-weight:600;color:#4A5368;margin-left:10px}'
      + '.dk.fdk .pft{display:flex;gap:5px;flex-wrap:wrap}.dk.fdk .pft button{font:inherit;font-size:12px;font-weight:700;padding:5px 12px;border-radius:15px;background:#fff;border:1px solid #D5DCE7;color:#4A5368;cursor:pointer}.dk.fdk .pft button.on{background:' + NAVY + ';color:#fff;border-color:' + NAVY + '}'
      + '.dk.fdk .pfk{display:flex;flex-wrap:wrap}.dk.fdk .pfk>div{flex:1 1 150px;padding:13px 16px;text-align:center;border-right:1px solid #EEF1F6}.dk.fdk .pfk>div:last-child{border-right:0}.dk.fdk .pfk>div.dv{background:#F8FAFC}'
      + '.dk.fdk .pfk b.pos{color:' + G + '}.dk.fdk .pfk b.neg{color:' + R + '}.dk.fdk .pfk b.zer{color:#5B6478}.dk.fdk .pfk b{white-space:nowrap}.dk.fdk .pfk>div{flex:1 1 140px;padding:13px 10px}'
      + '.dk.fdk .pfk b{display:block;font-size:28px;color:' + NAVY + ';line-height:1.15;font-variant-numeric:tabular-nums;letter-spacing:-.01em}.dk.fdk .pfk b.pk{color:' + PINKD + '}.dk.fdk .pfk b small{font-size:15px;font-weight:700;margin:0 2px}.dk.fdk .pfk .hero b{font-size:34px}'
      + '.dk.fdk .pfk span{display:block;font-size:10px;font-weight:800;letter-spacing:.13em;color:#4A5368;margin-top:3px}'
      + '.dk.fdk .pfl{display:inline-flex;align-items:center;gap:6px;color:#4A5368;font-weight:600}.dk.fdk .pfl i{display:inline-block;width:14px;height:10px;border-radius:3px;margin-left:8px}'
      + '.dk.fdk .pfp{display:flex;gap:22px;padding:12px 20px 4px}.dk.fdk .pfg{min-width:0}.dk.fdk .pfg+.pfg{border-left:1px dashed #C9D2DF;padding-left:22px}.dk.fdk .pfg .fh{margin-bottom:0;color:#4A5368;font-weight:600;white-space:nowrap;overflow:hidden;flex-wrap:nowrap}.dk.fdk .pfg .fh>span:last-child{overflow:hidden;text-overflow:ellipsis}'
      + '.dk.fdk .pfC{display:flex;align-items:flex-end;gap:8px;padding:0 4px}.dk.fdk .pfw{--pc:220px;--pm:200px}.dk.fdk .pfg .pfC{height:calc(var(--pc) + 180px)}.dk.fdk .pfm{display:flex;flex-direction:column}.dk.fdk .pfm .pfC{flex:1;min-height:calc(var(--pm) + 150px);padding:0 10px;gap:6px}'
      + '.dk.fdk .pfc{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer}.dk.fdk .pfc.dim{opacity:.35}.dk.fdk .pfc:hover .pfs u{filter:brightness(.95)}'
      + '.dk.fdk .pfc>b{font-size:19px;font-weight:800;margin-bottom:7px;white-space:nowrap;font-variant-numeric:tabular-nums}.dk.fdk .pfm .pfc>b{font-size:16px}'
      + '.dk.fdk .pfs{display:flex;flex-direction:column;align-items:center;gap:4px}.dk.fdk .pfs u{display:block;width:30px;border-radius:15px;text-decoration:none}.dk.fdk .pfm .pfs u{width:38px}.dk.fdk .pfs u.idle{background:repeating-linear-gradient(135deg,#E3E8EF 0 5px,#fff 5px 8px)}'
      + '.dk.fdk .pfc>em{font-style:normal;font-size:12px;font-weight:700;margin:8px 0 7px}'
      + '.dk.fdk .pff{align-self:stretch;border-top:1px solid #C9D2DF;padding:8px 0 10px;display:flex;flex-direction:column;align-items:center;text-align:center}.dk.fdk .pff i{width:20px;height:4px;border-radius:2px;margin-bottom:6px}'
      + '.dk.fdk .pff span{font-size:12.5px;font-weight:800;color:' + NAVY + ';line-height:1.2;overflow-wrap:anywhere}.dk.fdk .pff small{font-size:11px;font-weight:600;color:#4A5368;margin-top:1px;white-space:nowrap}'
      /* §flPfAlign · owner "ทำให้ตรงกันหน่อย บางอันเหลื่อมกัน": a name on 2 lines lifted its capsule; every boat name now keeps 2 lines of room, so all capsules stand on one line */
      + '.dk.fdk .pfe .pff span{display:block;height:2.4em;overflow:hidden;align-self:stretch}'
      + '.dk.fdk .det.pfw{display:grid;grid-template-columns:minmax(0,3.4fr) minmax(0,6.6fr);column-gap:12px;align-content:start;grid-template-areas:"h h" "k k" "e e" "m y"}'+ '.dk.fdk .pfw>.pfh{grid-area:h}.dk.fdk .pfw>.pfk{grid-area:k}.dk.fdk .pfw>.pfe{grid-area:e}.dk.fdk .pfw>.pfd{grid-area:d}.dk.fdk .pfw>.pfm{grid-area:m}.dk.fdk .pfw>.pfy{grid-area:y}.dk.fdk .pfw>.card{min-width:0;margin-bottom:12px}'+ '.dk.fdk .pfm .pfs u{width:24px}.dk.fdk .pfm .pff span{font-size:11.5px}.dk.fdk .pfm .pfc>b{font-size:13px;letter-spacing:-.02em}.dk.fdk .pfm .pfc>em{font-size:11px}.dk.fdk .pfd .t td{padding:4px 10px}.dk.fdk .pfd .t th{padding:6px 10px}'+ '.dk.fdk.pff .det.pfw{grid-template-rows:auto auto minmax(0,1.25fr) minmax(0,1fr)}.dk.fdk.pff .pfw>.card{margin:0 0 10px;min-height:0}.dk.fdk.pff .pfw>.card:not(.pfk){display:flex;flex-direction:column}.dk.fdk.pff .pfw>.pfy,.dk.fdk.pff .pfw>.pfm{margin-bottom:0}.dk.fdk.pff .pfw .ct{flex:none}'+ '.dk.fdk.pff .pfe .pfp{flex:1;min-height:0}.dk.fdk.pff .pfg{display:flex;flex-direction:column;min-height:0}.dk.fdk .pfg .fh{flex:none}.dk.fdk.pff .pfg .pfC{flex:1;height:auto;min-height:0}.dk.fdk.pff .pfm .pfC{min-height:0}'+ '.dk.fdk.pff .pfdx,.dk.fdk.pff .pfy .pfx{flex:1;min-height:0;overflow:auto}.dk.fdk.pff .pfdx th,.dk.fdk.pff .pfy th{position:sticky;top:0;z-index:1}.dk.fdk.pff .pfdx tfoot td,.dk.fdk.pff .pfy tfoot td{position:sticky;bottom:0;background:#fff;z-index:1}.dk.fdk.pff .pfn{flex:none;padding:6px 16px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk.fdk.pff .pfz td{padding:3px 10px}.dk.fdk.pff .pfz tr.pfb td{padding:3px 12px}'+ '.dk.fdk.pfn1 .det.pfw{display:block}.dk.fdk.pfn1 .pfc>b{font-size:14.5px;letter-spacing:-.02em}.dk.fdk.pfn1 .pff span{font-size:11px;overflow-wrap:normal}.dk.fdk.pfn1 .pfC{gap:4px}.dk.fdk.pfn1 .pfs u{width:26px}'
      + '.dk.fdk .pfd .t td,.dk.fdk .pfz td{font-size:12.5px;color:#1F2A44;font-weight:600}.dk.fdk .pfd tfoot td,.dk.fdk .pfz tfoot td{border-top:2px solid ' + NAVY + ';border-bottom:0;font-weight:800}'
      + '.dk.fdk .pfx{overflow-x:auto}.dk.fdk .pfz td{text-align:right;white-space:nowrap;font-weight:700;font-variant-numeric:tabular-nums}.dk.fdk .pfz td:first-child{text-align:left}.dk.fdk .pfz td.yr{background:#F1FAF5;font-weight:800}.dk.fdk .pfz td.sel{background:#EAF8FC}'
      + '.dk.fdk .pfz tr.pfb td{background:#EAF8FC;color:' + NAVY + ';font-size:10.5px;font-weight:800;letter-spacing:.12em;text-align:left;padding:5px 12px}'
      + '.dk.fdk .pfmv{margin-left:10px;padding:2px 9px;border-radius:10px;background:#EAF8FC;color:' + NAVY + ';font-size:11px;font-weight:700;letter-spacing:0;text-transform:none;vertical-align:1px}'
      + '.dk.fdk .pfsw{display:inline-flex;margin-left:12px;border:1px solid #D5DCE7;border-radius:14px;overflow:hidden;vertical-align:1px}.dk.fdk .pfsw button{font:inherit;font-size:11.5px;font-weight:700;padding:3px 11px;border:0;background:#fff;color:#4A5368;cursor:pointer}.dk.fdk .pfsw button.on{background:' + NAVY + ';color:#fff}.dk.fdk .pfu{color:#0E7C9A;font-weight:700}/* §flPfVivid · owner "ตัวเลข + - ใช้สีแยกหน่อย · ปรับสีให้ดูสดขึ้น": + / − cells on a light green / red ground, brighter page colours */.dk.fdk .pfz td.pos{color:' + G + ';background:#E2F6EB}.dk.fdk .pfz td.neg{color:' + R + ';background:#FDE7E2}.dk.fdk .pfz td.zer{color:#9AA3B5}.dk.fdk .pfz td.yr.pos{background:#C9EEDA}.dk.fdk .pfz td.yr.neg{background:#FBD3C9}.dk.fdk .pfz td.sel{box-shadow:inset 0 0 0 2px ' + CY + '}.dk.fdk .pfz tbody td{border-bottom:2px solid #fff}.dk.fdk .pfd td b.pos{color:#fff;background:' + G + ';padding:2px 8px;border-radius:10px}.dk.fdk .pfd td b.neg{color:#fff;background:' + R + ';padding:2px 8px;border-radius:10px}.dk.fdk .pfk>div{border-top:4px solid transparent}.dk.fdk .pfk>div:nth-child(1){border-top-color:' + NAVY + '}.dk.fdk .pfk>div:nth-child(2){border-top-color:' + CYC + '}.dk.fdk .pfk>div:nth-child(3){border-top-color:#F08DBD}.dk.fdk .pfk>div:has(b.pos):not(:nth-child(-n+3)){border-top-color:' + G + '}.dk.fdk .pfk>div:has(b.neg){border-top-color:' + R + '}.dk.fdk .pfk>div.hero:has(b.pos){background:#EFFAF4}.dk.fdk .pfk>div.hero:has(b.neg){background:#FEF1EE}.dk.fdk .pfk b.pk{color:#D6338A}.dk.fdk .pfn{font-size:11.5px;color:#4A5368;padding:9px 16px 11px;line-height:1.45}'
      + '@media (max-width:1100px){.dk.fdk .det.pfw{display:block}.dk.fdk .pfp{display:block}.dk.fdk .pfg+.pfg{border-left:0;padding-left:0;margin-top:14px}}';
  }

  /* sharper than the Daily Report's greys (owner "เพิ่มความคมชัดให้ด้วย") + the pink of the boat */
  function css(){
    return window.drDeck.css()
      + '#view-fl-dashboard:has(.fdk)>.page-hd{display:none}.main:has(#view-fl-dashboard.active .fdk){background:#F6F8FB}'
      + '.dk.fdk{padding:6px 4px 24px}'
      + '.dk.fdk .lib.p{background:' + PINK + ';color:' + NAVY + '}.dk.fdk .mid b:after{background:linear-gradient(90deg,' + CY + ',' + PINK + ')}'
      + '.dk.fdk .li .go{color:#8A91A3;font-weight:700}.dk.fdk .pill.pk{background:' + PINKS + ';color:' + PINKD + '}.dk.fdk .nm.pk b{color:' + PINKD + ';font-size:26px}'
      + '.dk.fdk .card{margin-bottom:12px;border-color:#D5DCE7}.dk.fdk .g3{gap:12px}.dk.fdk .g3.r2{margin-top:12px}.dk.fdk .t th{padding:7px 12px;color:#4A5268}.dk.fdk .t td{padding:5px 12px;font-size:12.5px;color:#1F2A44}'
      + '.dk.fdk .ct{padding:9px 16px}.dk.fdk .ct span{color:#5B6478;text-align:right}.dk.fdk .ag i{height:18px}.dk.fdk .ag small{display:block;font-size:10.5px;color:#5B6478}'
      + '.dk.fdk .nm{padding:9px 15px}.dk.fdk .nm span{color:#5B6478}.dk.fdk .nm.hero{padding:9px 22px}.dk.fdk .nm.hero b{font-size:36px}.dk.fdk .nm.hero span{color:' + NAVY + '}.dk.fdk .nm b small{font-size:14px;color:#5B6478;font-weight:700}'
      + '.dk.fdk .pfsv{display:inline-flex;align-items:center;gap:7px;padding:3px 10px 3px 3px;border:1px solid #DDE3EC;border-radius:13px;background:#F7F9FC;font-size:11.5px;font-weight:700;color:' + NAVY + ';white-space:nowrap;cursor:help}.dk.fdk .pfsv i{font-style:normal;font-size:9.5px;font-weight:800;letter-spacing:.08em;color:#fff;background:#5B6478;border-radius:10px;padding:2px 8px}.dk.fdk .pfsv em{font-style:normal;font-weight:800}.dk.fdk .pfst{display:inline-flex;align-items:center;gap:7px;height:18px;vertical-align:middle}.dk.fdk .pfst>i{font-style:normal;font-size:9px;font-weight:800;letter-spacing:.08em;color:#fff;background:#8A93A6;border-radius:8px;padding:0 6px;line-height:14px;height:14px}.dk.fdk .pfp.hasv .pfg .fh{flex-wrap:wrap;white-space:normal;row-gap:5px;min-height:52px;align-content:flex-start}'
      + '.dk.fdk .fdsvc{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;margin:10px 22px 4px;padding:8px 12px;border:1px solid #DDE3EC;border-radius:10px;background:#F7F9FC;font-size:12px;color:#3B4560}.dk.fdk .fdsvc-t{font-weight:800;color:' + NAVY + '}.dk.fdk .fdsvc-b em{font-style:normal;font-weight:700}.dk.fdk .fdsvc-n{margin-left:auto;color:#8A8F9C;font-size:11px}'
      + '.dk.fdk .fin{padding:6px 22px 0}.dk.fdk .fh{color:#3B4560}.dk.fdk .xA{padding:7px 6px 8px}.dk.fdk .xA small{display:block;font-weight:600;font-size:10.5px;color:#5B6478}.dk.fdk .xA small.p{color:' + PINKD + '}.dk.fdk .xA small.r{color:#A8362B}'
      + '.dk.fdk .cC em{color:#5B6478}.dk.fdk .cC u.idle{background:repeating-linear-gradient(135deg,#F3C4B8 0 5px,#fff 5px 8px)}'
      + '.dk.fdk .cols{height:84px;margin-top:8px;padding:0 14px;gap:8px;font-size:11.5px;color:#3B4560}.dk.fdk .colx{padding:5px 14px 9px;gap:8px;font-size:11px}.dk.fdk .cols .now i{background:' + PINK + '}.dk.fdk .colx{color:#5B6478}'
      + '.dk.fdk .li small{color:#5B6478}.dk.fdk .lih{color:#5B6478}.dk.fdk .dmo{color:#5B6478}.dk.fdk .mid span{color:#5B6478}.dk.fdk .mut{color:#5B6478}'
      + '.dk.fdk .t.dc{table-layout:fixed}.dk.fdk .t.dc th:first-child{width:30%}.dk.fdk .t.dc th:last-child{width:86px}.dk.fdk .t.dc td:last-child{overflow:visible;text-overflow:clip}.dk.fdk .t.dc td{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk.fdk .ct{gap:10px}.dk.fdk .ct span{white-space:nowrap}'
      + '.dk.fdk .li div{padding:6px 10px}.dk.fdk .lib{margin:8px 0 5px;padding:5px 11px}.dk.fdk .bar{flex:none}'
      /* §flFit · owner "ตรึงหัว และให้ข้อมูลมันพอดีกับหน้าจอเลย": one screen, the cards keep their place and scroll inside */
      + '.dk.fdk .det.ovg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;align-content:start}.dk.fdk .ovg>.st{grid-column:1/-1}.dk.fdk .ovg>.bc{grid-column:span 3}'
      + '.dk.fdk .ovg .rc{display:flex;flex-direction:column;gap:10px;min-height:0;min-width:0}.dk.fdk .ovg .card{margin:0;display:flex;flex-direction:column;min-height:0;min-width:0}.dk.fdk .ovg .ct{flex:none}'
      + '.dk.fdk .ovg .sc{flex:1;min-height:0;overflow-y:auto}.dk.fdk .ovg .sc .t th{position:sticky;top:0;z-index:1}.dk.fdk .ovg .rc .card:first-child{flex:1}.dk.fdk .ovg .rc .card:last-child{flex:none}'
      + '.dk.fdk .ovg .bc .fin{flex:1;min-height:0;align-items:flex-start}.dk.fdk .ovg .t td{padding:4px 10px}.dk.fdk .ovg .t th{padding:6px 10px}.dk.fdk .ovg .ag b{white-space:nowrap}'
      + '.dk.fdk.fit .det.ovg{grid-template-rows:auto minmax(0,1.25fr) minmax(0,1fr)}.dk.fdk.fit{padding-bottom:0}#view-fl-dashboard:has(.fdk.fit){padding-bottom:0}'
      + '.dk.fdk .ovg .ct{white-space:nowrap;overflow:hidden}.dk.fdk .ovg .ct span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.dk.fdk .pg{flex:1 1 190px;min-width:190px}'
      + '.dk.fdk.n3 .det.ovg{grid-template-columns:repeat(3,minmax(0,1fr))}.dk.fdk.n3 .ovg>.bc{grid-column:1/-1}.dk.fdk.n3 .ovg .rc{display:contents}.dk.fdk.n3 .ovg .sc{max-height:236px}'
      + '.dk.fdk .t.fx{table-layout:fixed}.dk.fdk .t.fx td{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dk.fdk .t.fx .ag{min-width:0}.dk.fdk .t.fx .ag>span{min-width:0;overflow:hidden;text-overflow:ellipsis}'
      + '.dk.fdk .t.c4 th:nth-child(2){width:46px}.dk.fdk .t.c4 th:nth-child(3){width:74px}.dk.fdk .t.c4 th:nth-child(4){width:76px}.dk.fdk .t.c3 th:nth-child(2){width:80px}.dk.fdk .t.c3 th:nth-child(3){width:62px}.dk.fdk .t.fx th{white-space:nowrap;overflow:hidden}'
      + '.dk.fdk .ovg .xA{gap:6px}.dk.fdk .ovg .cC{gap:6px}.dk.fdk .ovg .xA span{overflow:hidden;overflow-wrap:anywhere}.dk.fdk .ovg .fin{gap:16px}.dk.fdk .ovg .fg+.fg{padding-left:16px}'
      + '.dk.fdk.nb .t.c4 th:nth-child(3),.dk.fdk.nb .t.c4 td:nth-child(3){display:none}.dk.fdk.nb .ovg .xA span{font-size:10.5px}.dk.fdk.nb .ovg .xA small{font-size:10px}'
      + '@media (max-width:1100px){.dk.fdk .det.ovg{display:block}.dk.fdk .ovg .card,.dk.fdk .ovg .rc{margin-bottom:12px}}'
      + '.dk.fdk .det.old{min-width:0}@media print{#view-fl-dashboard .fdk .list{display:none}}' + pfCss() + fuCss();
  }
  function frame(ds, X, inner, cls){
    var s = side(X);
    return '<style id="fl-deck-style">' + css() + '</style><div class="dr-wrap dk fdk" data-dr-deck="fl">' + top(ds, s.attn) + '<div class="two">' + s.html + '<div class="det ' + (cls || 'ovg') + '">' + inner + '</div></div></div>';
  }

  /* §flFit · the header is pinned the way Re-confirm and the Daily Report pin theirs (rcSyncSticky measures --rc-top / --rc-hd);
     the Overview then ends at the bottom of the window: the capsules give up height first, the cards scroll inside themselves.
     A window under 1100px wide or too short for that keeps the normal page scroll. */
  function fitPf(body, dk, det){
    dk.classList.remove('pff'); dk.classList.remove('pfn1'); det.style.height = ''; det.style.removeProperty('--pc'); det.style.removeProperty('--pm');
    /* §fuTop · the topic list starts level with the first card, not with the page title above it */
    var li = dk.querySelector('.two>.list'), c1 = det.querySelector('.pfh~.card');
    if(li){ li.style.marginTop = ''; var lr = li.getBoundingClientRect(); if(c1 && lr.right <= det.getBoundingClientRect().left){ var d = Math.round(c1.getBoundingClientRect().top - lr.top); if(d > 0) li.style.marginTop = d + 'px'; } }
    if(window.innerWidth <= 1100) return;
    if(det.clientWidth < 1040){ dk.classList.add('pfn1'); return; }
    var hd = parseFloat(body.style.getPropertyValue('--rc-hd')) || det.getBoundingClientRect().top, avail = Math.floor(window.innerHeight - hd - 10);
    if(avail < 600) return;
    dk.classList.add('pff'); det.style.height = avail + 'px';
    /* the room the capsules may take = the chart area − the tallest number + % + name under it */
    [['.pfe', '--pc', 380], ['.pfm', '--pm', 330]].forEach(function(x){
      var card = det.querySelector(x[0]); if(!card) return;
      var room = 1e9; [].forEach.call(card.querySelectorAll('.pfC'), function(c){
        var other = 0; [].forEach.call(c.children, function(k){ var st = k.querySelector('.pfs'); other = Math.max(other, k.offsetHeight - (st ? st.offsetHeight : 0)); });
        room = Math.min(room, c.clientHeight - other - 14);
      });
      if(room < 1e9) det.style.setProperty(x[1], Math.max(50, Math.min(x[2], room)) + 'px');
    });
  }
  function fitNow(body){
    if(!dashboardActive()) return;
    try{ var pw = body.querySelector('.fdk .det.pfw'); if(pw){ fitPf(body, body.querySelector('.fdk'), pw); return; } }catch(_){ }
    try{ var dk = body.querySelector('.fdk'), det = dk && dk.querySelector('.det.ovg'); if(!dk) return;
      dk.classList.remove('fit'); dk.classList.remove('n3'); dk.classList.remove('nb'); dk.style.setProperty('--cap', '150px'); if(det) det.style.height = '';
      if(!det || window.innerWidth <= 1100) return;
      /* a narrow pane (a laptop with the menu open) cannot hold four cards side by side: three per row, and the page scrolls under the pinned header */
      if(det.clientWidth < 1040){ dk.classList.add('n3'); return; }
      dk.classList.toggle('nb', det.clientWidth < 1300);
      var hd = parseFloat(body.style.getPropertyValue('--rc-hd')) || det.getBoundingClientRect().top, avail = Math.floor(window.innerHeight - hd - 10);
      if(avail < 480) return;
      dk.classList.add('fit'); det.style.height = avail + 'px'; dk.style.setProperty('--cap', '40px');
      var bc = det.querySelector('.bc'), c = bc && bc.querySelector('.ct'), need = 0; if(!bc) return;
      [].forEach.call(bc.querySelectorAll('.fg'), function(g){ var h = 0; [].forEach.call(g.children, function(x){ h += x.offsetHeight; }); if(h > need) need = h; });
      var extra = bc.clientHeight - (c ? c.offsetHeight : 0) - need - 8;
      dk.style.setProperty('--cap', Math.max(40, Math.min(210, 40 + Math.floor(extra))) + 'px');
    }catch(_){ } }
  function fit(body){
    try{ var p = Math.round(parseFloat(getComputedStyle(body.closest('.view') || body).paddingTop) || 0); if(p >= 0 && p <= 80) body.style.setProperty('--dk-pull', p + 'px'); }catch(_){ }
    if(typeof window.rcSyncSticky === 'function') window.rcSyncSticky(body);
    fitNow(body); if(typeof requestAnimationFrame === 'function') requestAnimationFrame(function(){ requestAnimationFrame(function(){ fitNow(body); }); });
    setTimeout(function(){ fitNow(body); }, 350); setTimeout(function(){ fitNow(body); }, 1300);
    if(!fit.on){ fit.on = true; window.addEventListener('resize', function(){ var b = document.getElementById('fl-dash-body'); if(b && b.querySelector('.fdk')){ if(typeof window.rcSyncSticky === 'function') window.rcSyncSticky(b); fitNow(b); setTimeout(function(){ fitNow(b); }, 120); } }); } }

  window.flDeckGo = function(k){
    if(k === 'ov' || k === 'mj' || k === 'pb' || k === 'fu'){ tab = k; window.flRenderDashboard(); return; }
    var p = k.split(':'), el = document.querySelector('.nav-item[data-view="' + p[0] + '"]') || document.querySelector('[data-view="' + p[0] + '"]');
    if(!el || typeof nav !== 'function') return;
    nav(el);
    if(p[1] && typeof flGoAssetTab === 'function'){ try{ flGoAssetTab(p[1], document.querySelector('.fl-tab-btn[onclick*="\'' + p[1] + '\'"]')); }catch(_){ } }
  };
  window.flDeckDate = function(v){ var el = dateEl(); if(!el) return; el.value = v || today(); window.flRenderDashboard(); };

  var legacy = window.flRenderDashboard;
  if(typeof legacy !== 'function' || legacy.__flDeck) return;
  var w = function(){
    if(!enabled()) return legacy.apply(this, arguments);
    var body = document.getElementById('fl-dash-body'), el = dateEl(); if(!body) return legacy.apply(this, arguments);
    if(el && !el.value) el.value = today();
    var ds = curDate(), X = facts(ds);
    if(tab === 'mj'){
      /* the work board and pier canvas the page always had: drawn by legacy, then moved (not re-parsed) into the frame so its listeners live on */
      legacy.apply(this, arguments);
      var keep = document.createDocumentFragment(); while(body.firstChild) keep.appendChild(body.firstChild);
      body.innerHTML = frame(ds, X, '', 'old');
      var det = body.querySelector('.det'); if(det) det.appendChild(keep);
      try{ if(typeof flDrawPierWires === 'function') requestAnimationFrame(flDrawPierWires); }catch(_){ }
      fit(body);
      return;
    }
    var y = body.querySelector('.list') ? body.querySelector('.list').scrollTop : 0;
    body.innerHTML = tab === 'pb' ? frame(ds, X, profit(ds, X), 'pfw') : tab === 'fu' ? frame(ds, X, fuel(ds, X), 'pfw fuw') : frame(ds, X, overview(ds, X));
    var l = body.querySelector('.list'); if(l && y) l.scrollTop = y;
    fit(body);
  };
  w.__flDeck = true; w.__opsViews = true;
  window.flRenderDashboard = w;
  O.fleetDeck = { facts: facts, tab: function(){ return tab; } };
})();
