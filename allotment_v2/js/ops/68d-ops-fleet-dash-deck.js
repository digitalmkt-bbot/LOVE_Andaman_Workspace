/* ══════════════════════════════════════════════════════════════════════════
   §flDeck (2026-12-15) · Fleet Dashboard drawn in the Daily Report look (§drDeck)
   ──────────────────────────────────────────────────────────────────────────
   Owner: "ออกแบบ Fleet Dashboard ใหม่ทั้งหมด โดยวิเคราะห์ข้อมูลฝั่ง Fleet management ทั้งหมด แล้วนำมาสรุปโชว์
   โดยอิงดีไซน์ แบบ Daily Report · CI ใช้สีของเรือลำนี้" (pink of the manta rays on Aluminous 1 = the accent).

   One Overview page that reads what the server already serves, nothing is added up in the browser:
     GET /v1/fleet/dashboard?date=       board lanes, work per boat, memos, service due, cost trend
     GET /v1/fleet/availability?date=    each boat's status and where it is today
     GET /v1/fleet/certificates          licences and permits with days left
     GET /v1/fleet/reports/fuel?month=   fuel cost, litres per engine hour, pax and seats used per boat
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
  var PIER = { tublamu: 'Tub Lamu', panwa: 'Visit Panwa', ranong: 'Ranong' };
  var PTAG = { tublamu: [CY, NAVY], panwa: [NAVY, '#fff'], ranong: ['#E7E5FB', '#4B3FB0'] };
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
  function redraw(){ var v = document.getElementById('view-fl-dashboard'); if(v && v.classList.contains('active') && typeof window.flRenderDashboard === 'function') window.flRenderDashboard(); }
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
  function facts(ds){
    var month = ds.slice(0, 7);
    var D = read('/v1/fleet/dashboard', { date: ds }), A = read('/v1/fleet/availability', { date: ds }), C = read('/v1/fleet/certificates'),
        F = read('/v1/fleet/reports/fuel', { month: month }), R = read('/v1/fleet/reports/fleet', { from: month + '-01', to: ds }), S = read('/v1/fleet/assets/summary');
    var X = { D: D, A: A, C: C, F: F, R: R, S: S, boats: [], ready: null, total: null, down: 0 };
    /* company boats = the ones the dashboard counts work for (pending_work.boats + clear) */
    var ids = [], seen = {};
    if(D && D.pending_work){ (D.pending_work.boats || []).concat(D.pending_work.clear || []).forEach(function(b){ if(!seen[b.boat_id]){ seen[b.boat_id] = 1; ids.push(b.boat_id); } }); }
    var av = {}; ((A && A.days) || []).forEach(function(d){ av[d.boat_id] = d; });
    var work = {}; ((D && D.pending_work && D.pending_work.boats) || []).forEach(function(b){ work[b.boat_id] = b; });
    var late = {}; if(D && D.board && D.board.lanes) Object.keys(D.board.lanes).forEach(function(k){ (D.board.lanes[k] || []).forEach(function(j){ if(j.late) late[j.boat_id] = (late[j.boat_id] || 0) + 1; }); });
    var cert = {}; ((C && C.boats) || []).forEach(function(b){ cert[b.boat_id] = b; });
    var fuel = {}; ((F && F.boats) || []).forEach(function(b){ fuel[b.boat_id] = b; });
    ids.forEach(function(id){
      var a = av[id] || {}, w = work[id] || {}, c = cert[id] || null, f = fuel[id] || {};
      var st = a.status || '', down = !!st && st !== 'available';
      var b = { id: id, name: boatName(id, w.name), pier: (a.current_pier && a.current_pier !== 'shop' ? a.current_pier : a.pier) || w.pier || 'tublamu', st: st, down: down,
        shop: a.current_pier === 'shop' ? (a.shop_location || 'In shop') : '', jobs: n(w.jobs), cost: n(w.cost), late: n(late[id]), oldest: n(w.oldest_days),
        pax: n(f.pax), load: n(f.load_pct), docKey: c ? c.group_key : '', docNext: c && c.next ? c.next.days : null };
      /* a licence that is over is red; the long-dead area permits of 2025 do not make a running boat red, they are listed in the table */
      var worst = null; if(C && C.issues) C.issues.forEach(function(i){ if(i.boat_id === id && n(i.days_left) >= -90 && (worst === null || i.days_left < worst)) worst = i.days_left; });
      b.docDays = worst;
      b.c = down ? RED : (worst !== null && worst < 0) ? RED : (worst !== null && worst <= 30) ? PINK : CY;
      b.flag = down ? (b.shop ? 'In shop' : (st === 'fixing' ? 'Fixing' : 'Not available')) : worst !== null && worst < 0 ? 'Expired' : worst !== null && worst <= 30 ? ('Doc ' + daysTxt(worst)) : '';
      X.boats.push(b);
    });
    if(A && ids.length){ X.total = ids.length; X.down = X.boats.filter(function(b){ return b.down; }).length; X.ready = X.total - X.down; }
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
      ['BOATS', 'b', [
        ['fl-boatstatus', 'Boat status', D && D.piers ? Object.keys(D.piers).filter(function(p){ return n(D.piers[p]); }).map(function(p){ return (PIER[p] || p) + ' ' + D.piers[p]; }).join(' · ') : '', X.total !== null ? (X.down ? ['Down ' + X.down, 'r'] : ['OK', '']) : null, CY],
        ['fl-asset:docs', 'Documents & licences', C && C.counts ? (n(C.counts.all) + ' documents') : '', C && C.counts ? (exp ? ['Expired ' + exp, 'r'] : soon ? ['Due ' + soon, 'a'] : ['OK', '']) : null, CY],
        ['fl-asset:engines', 'Engines & service', S && S.engines ? (n(S.engines.total) + ' engines' + (cur.engine_hours ? ' · ' + int(cur.engine_hours.total) + ' h this month' : '')) : '', D && D.service_due ? (n(D.service_due.count) ? ['Due ' + n(D.service_due.count), 'a'] : ['OK', '']) : null, CY] ]],
      ['MAINTENANCE', 'p', [
        ['mj', 'Repair jobs (MJ)', D && D.board ? (n(D.board.open) + ' open' + (D.incidents ? ' · ' + n(D.incidents.open) + ' incidents' : '')) : '', D && D.board ? (lateN ? ['Late ' + lateN, 'r'] : ['OK', '']) : null, PINK],
        ['fl-projects', 'Projects', cur.projects ? (n(cur.projects.active) + ' active') : '', cur.projects ? (n(cur.projects.late) ? ['Late ' + n(cur.projects.late), 'r'] : ['OK', '']) : null, PINK],
        ['fl-inventory', 'Stock & memos', D && D.memos ? (n(D.memos.pending) + ' memos ' + K(D.memos.pending_amount)) : '', D && D.memos ? (n(D.memos.pending) ? ['Pending ' + n(D.memos.pending), 'a'] : ['OK', '']) : null, PINK] ]],
      ['COST', '', [
        ['fl-fuel', 'Fuel', F ? (K(F.cost) + ' · ฿' + int(F.cost_per_pax) + ' per pax') : '', F ? ((F.anomalies || []).length ? ['Unusual ' + F.anomalies.length, 'a'] : ['OK', '']) : null, NAVY],
        ['fl-cost', 'Maintenance cost', D && D.cost_trend ? (K(D.cost_trend.total) + ' in 6 months') : '', D && D.cost_trend ? ['OK', ''] : null, NAVY] ]]
    ];
    var all = 0, clear = 0, attn = 0;
    rows.forEach(function(g){ g[2].forEach(function(r){ if(r[0] === 'ov') return; all++; if(r[3] && r[3][0] === 'OK') clear++; else if(r[3]) attn++; }); });
    rows[0][2][0][3] = X.total === null && !D ? null : (attn ? ['Attention ' + attn, 'r'] : ['OK', '']);
    all++; if(!attn) clear++;
    var h = '<div class="list"><div class="lih"><span>Fleet Dashboard · TOPICS <b>' + all + '</b></span><span>Clear <b>' + clear + '/' + all + '</b></span></div><div class="lipg"><i style="width:' + Math.round(clear / all * 100) + '%"></i></div>';
    rows.forEach(function(g){
      h += '<div class="lib ' + g[1] + '">' + g[0] + '<i>' + g[2].length + (g[2].length > 1 ? ' pages' : ' page') + '</i></div>';
      g[2].forEach(function(r){
        var here = r[0] === 'ov' || r[0] === 'mj';
        h += '<button type="button" class="li' + (r[0] === tab ? ' on' : '') + '" onclick="flDeckGo(\'' + r[0] + '\')" title="' + (here ? '' : 'Opens the ' + esc(r[1]) + ' page') + '"><u style="background:' + r[4] + '"></u><div><b>' + r[1] + (here ? '' : ' <span class="go">›</span>') + '</b><small>' + (r[2] || '&nbsp;') + '</small></div>'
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
      var wl = X.boats.filter(function(b){ return b.jobs; }).sort(function(a, z){ return z.jobs - a.jobs || z.cost - a.cost; }), mj = wl.length ? wl[0].jobs : 1, lateN = 0;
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
      + '.dk.fdk .det.old{min-width:0}@media print{#view-fl-dashboard .fdk .list{display:none}}';
  }
  function frame(ds, X, inner, cls){
    var s = side(X);
    return '<style id="fl-deck-style">' + css() + '</style><div class="dr-wrap dk fdk" data-dr-deck="fl">' + top(ds, s.attn) + '<div class="two">' + s.html + '<div class="det ' + (cls || 'ovg') + '">' + inner + '</div></div></div>';
  }

  /* §flFit · the header is pinned the way Re-confirm and the Daily Report pin theirs (rcSyncSticky measures --rc-top / --rc-hd);
     the Overview then ends at the bottom of the window: the capsules give up height first, the cards scroll inside themselves.
     A window under 1100px wide or too short for that keeps the normal page scroll. */
  function fitNow(body){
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
    if(k === 'ov' || k === 'mj'){ tab = k; window.flRenderDashboard(); return; }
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
    body.innerHTML = frame(ds, X, overview(ds, X));
    var l = body.querySelector('.list'); if(l && y) l.scrollTop = y;
    fit(body);
  };
  w.__flDeck = true; w.__opsViews = true;
  window.flRenderDashboard = w;
  O.fleetDeck = { facts: facts, tab: function(){ return tab; } };
})();
