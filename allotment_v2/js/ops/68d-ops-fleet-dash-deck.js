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
  var PIER = { tublamu: 'Tub Lamu', panwa: 'Visit Panwa', ranong: 'Ranong', rent: 'Rented monthly' };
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
      var b = { id: id, name: boatName(id, w.name), pier: (a.current_pier && a.current_pier !== 'shop' ? a.current_pier : a.pier) || w.pier || 'tublamu', home: a.pier || w.pier || '', st: st, down: down,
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
      ['BOAT MONEY', 'm', [ pfSide(X) ]],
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
    rows.forEach(function(g){ g[2].forEach(function(r){ if(r[0] === 'ov' || r[0] === 'pb') return; all++; if(r[3] && r[3][0] === 'OK') clear++; else if(r[3]) attn++; }); });
    rows[0][2][0][3] = X.total === null && !D ? null : (attn ? ['Attention ' + attn, 'r'] : ['OK', '']);
    all += 2; if(!attn) clear++; clear++;
    var h = '<div class="list"><div class="lih"><span>Fleet Dashboard · TOPICS <b>' + all + '</b></span><span>Clear <b>' + clear + '/' + all + '</b></span></div><div class="lipg"><i style="width:' + Math.round(clear / all * 100) + '%"></i></div>';
    rows.forEach(function(g){
      h += '<div class="lib ' + g[1] + '">' + g[0] + '<i>' + g[2].length + (g[2].length > 1 ? ' pages' : ' page') + '</i></div>';
      g[2].forEach(function(r){
        var here = r[0] === 'ov' || r[0] === 'mj' || r[0] === 'pb';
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


  /* ══ §flProfit (2026-12-16) · topic "Profit by boat" ═══════════════════════════════════════════════
     Owner: "เราจะทำเป็นเพิ่มเป็นอีกหัวข้อเลย จะเน้นเรื่องนี้โดยเฉพาะ ตัวเลขอันไหนบวก ให้เป็นเขียว" → "ทำ".
     What each company boat left: revenue − trip cost WITHOUT the boat depreciation − actual repairs. The Trip P&L trip cost
     carries a depreciation line (row id "dep", ฿5,000 / ฿3,000 a trip) that is the boat's wear set aside; subtracting the
     real repairs as well would charge the boat twice, so that line is taken out here and shown on its own beside repairs.
       GET /v1/reports/trip-pl/boat/{id}?from=&to=   every trip of the boat in the year up to the day shown (one read a boat)
       GET /v1/fleet/reports/cost?period=all          repair jobs and memos with date + cost (done and in progress)
     The year starts at the first month with Trip P&L figures; repairs before it are left out. A month tab shows that month. */
  var PF = { key: '', at: 0, sum: {}, n: 0, of: 0, err: '', cached: false }, pfM = '', pfT = null, pfV = 'left';
  /* §flPfColour (2026-12-16) · owner picked colour set B: trip cost Daily Report navy, repairs solid manta pink, left green, loss orange-red */
  var GRN2 = '#0B9A5A', GRNS = '#2DBE7E', CYC = '#2B4C9B', RED2 = '#E4572E';
  var HATP = '#F08DBD', HATR = 'repeating-linear-gradient(135deg,#E4572E 0 6px,#F6B9A6 6px 10px)';
  function pfRedraw(){ clearTimeout(pfT); pfT = setTimeout(function(){ if(tab === 'pb') redraw(); }, 200); }
  /* §flPfFast (2026-12-16) · owner "โหลดนานมาก": the whole year was read trip by trip for every boat on each visit.
     Now each boat's year is kept in this browser as month totals (localStorage, a few KB). A visit draws from it at once
     and reads only the shown month again (1st of the month → the day shown); the whole year is read again in the
     background once the kept copy is over 12 hours old. Only a read for today is kept, so a past date never overwrites it. */
  var PFK = 'flPf:v3', PF_OLD = 7 * 86400000;
  function pfStore(){ try{ var c = JSON.parse(localStorage.getItem(PFK) || 'null'); return c && c.by ? c : null; }catch(_){ return null; } }
  function pfKeep(c){ try{ localStorage.setItem(PFK, JSON.stringify(c)); }catch(_){ } }
  function sumTrips(trips, w){
    var o = {};
    (trips || []).forEach(function(t){
      if(!t || t.no_sail || !t.date) return;
      var m = t.date.slice(0, 7), c = o[m] || (o[m] = { rev: 0, tc: 0, dep: 0, trips: 0, rin: 0 }), dep = depOf(t);
      c.rev += n(t.revenue); c.tc += n(t.cost) - dep; c.dep += dep; c.trips++;
      /* §flPfRent · the per-trip share of a monthly contract (amount / run days) — swapped below for the rent actually due */
      if(w && w.some(function(k){ return t.date >= k.from && t.date <= k.to; })) c.rin += rowUse(t, 'rent');
    });
    return o;
  }
  function rowUse(t, id){ var d = 0; (t.rows || []).forEach(function(r){ if(r && r.id === id) d += r.use != null ? n(r.use) : (r.actual != null ? n(r.actual) : n(r.estimate)); }); return d; }
  function rentName(t){ var nm = ''; (t && t.rows || []).some(function(r){ if(r && r.id === 'rent' && r.label){ var p = String(r.label).split('·'); nm = (p[1] || '').trim(); } return !!nm; }); return nm; }
  /* §flPfRent (2026-12-16) · owner "มันมีเรือเช่ารายเดือนด้วย กราฟ Profit ต้องเอาเข้าด้วย": boats on a monthly contract
     (boat-rents mode lump with an amount, e.g. LKC66 ฿420k, LKC77 ฿520k) join the page as their own group. Their trip cost
     counts the rent the contract makes us pay that month (per calendar day × days of the month under contract, up to the
     day shown), in place of the per-trip share Trip P&L puts on each trip, so days the boat did not sail still cost.
     Boats hired by the day are not here: their rent is already exact on each trip. */
  /* read here, not through the shared read(): if it fails the page goes on without rented boats instead of waiting for ever */
  var PR = { at: 0, data: null, busy: false };
  function pfRents(ds){
    if(!PR.busy && (!PR.data || Date.now() - PR.at > 600000)){
      PR.busy = true;
      O.get('/v1/costing/boat-rents', {}).then(function(d){ PR.data = d || { rents: [] }; }, function(e){ PR.data = PR.data || { rents: [], failed: (e && e.message) || 'read failed' }; })
        .then(function(){ PR.busy = false; PR.at = Date.now(); pfRedraw(); });
    }
    var R = PR.data; if(!R) return null;
    var by = {};
    (R.rents || []).forEach(function(r){
      if(!r || r.rented === false || r.mode !== 'lump' || !(n(r.amount) > 0) || !r.from || r.from > ds) return;
      (by[r.boat_id] || (by[r.boat_id] = [])).push({ from: r.from, to: r.to || '9999-12-31', day: n(r.per_calendar_day) || n(r.amount) / (n(r.days) || 30) });
    });
    return by;
  }
  function dnum(d){ return Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) / 86400000; }
  function rentDue(w, m, ds){
    var y = +m.slice(0, 4), mo = +m.slice(5, 7), a = m + '-01', z = m + '-' + new Date(Date.UTC(y, mo, 0)).getUTCDate(), t = 0;
    if(z > ds) z = ds;
    (w || []).forEach(function(k){ var f = k.from > a ? k.from : a, e = k.to < z ? k.to : z; if(e >= f) t += k.day * (dnum(e) - dnum(f) + 1); });
    return Math.round(t);
  }
  /* §flPfLight (2026-12-16) · owner "User แจ้งว่า ระบบช้าขึ้น เป็นเพราะที่เราสร้างตัวนี้ไหม": it was. The page asked the server for
     each boat's year (GET trip-pl/boat/{id}), 16 boats, 6 at a time, and for every one of those the server works out the Trip P&L
     of ALL boats over that boat's whole period. Now it asks one month at a time for all boats at once (GET trip-pl/days, one
     server pass a month), one request after the other: about 7 light passes for a year in place of 16 heavy ones, and a visit
     re-reads only the shown month (1 request, was 16). A past month is read again only when its copy is over 7 days old. */
  function mEnd(m){ return m + '-' + new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(); }
  function prevM(m){ var y = +m.slice(0, 4), mo = +m.slice(5, 7) - 1; if(mo < 1){ mo = 12; y--; } return y + '-' + (mo < 10 ? '0' : '') + mo; }
  function pfLoad(ds, ids, RW){
    var key = ds + '|' + ids.join(',');
    if(PF.key === key && (Date.now() - PF.at) < 600000) return;
    var year = ds.slice(0, 4), curM = ds.slice(0, 7), c = pfStore(), now = Date.now();
    if(!c || c.year !== year || !c.at || typeof c.at !== 'object') c = null;
    var at = c ? JSON.parse(JSON.stringify(c.at)) : {}, floor = (c && c.floor) || '';
    /* what to ask: the shown month always, then back through the year the months with no copy or an old one, down to the month before the first trips */
    var q = [curM];
    for(var m = prevM(curM); m.slice(0, 4) === year && (!floor || m > floor); m = prevM(m)) if(!at[m] || now - n(at[m]) > PF_OLD) q.push(m);
    var my = { key: key, at: now, nm: (c && c.nm) || {}, sum: c ? JSON.parse(JSON.stringify(c.by)) : {}, n: 0, of: q.length, err: '', cached: !!c && !!at[curM] };
    ids.forEach(function(id){ if(!my.sum[id]) my.sum[id] = {}; });
    PF = my;
    function keep(){ if(ds === today()) pfKeep({ year: year, at: at, floor: floor, by: my.sum, nm: my.nm }); }
    function next(){
      var mo = q.shift(); if(!mo){ my.n = my.of; pfRedraw(); return; }
      var to = mEnd(mo); if(to > ds) to = ds;
      O.get('/v1/reports/trip-pl/days', { from: mo + '-01', to: to }).then(function(r){
        if(PF !== my) return;
        var by = {}, seen = {}, any = 0;
        ((r && r.days) || []).forEach(function(d){ ((d && d.trips) || []).forEach(function(t){
          if(!t || !t.boat_id || !t.date || seen[t.date + '|' + t.boat_id]) return; seen[t.date + '|' + t.boat_id] = 1; any++;
          if(!my.sum[t.boat_id]) return;
          (by[t.boat_id] || (by[t.boat_id] = [])).push(t); if(t.name) my.nm[t.boat_id] = t.name;
        }); });
        ids.forEach(function(id){ var x = sumTrips(by[id], RW && RW[id])[mo]; if(x) my.sum[id][mo] = x; else delete my.sum[id][mo]; });
        if(mo === curM || any) at[mo] = Date.now();
        else { floor = mo; q.length = 0; }           /* a month with no trips at all: Trip P&L starts after it, nothing earlier is asked */
        my.n++; keep(); pfRedraw(); next();
      }, function(e){ if(PF !== my) return; my.err = (e && e.message) || 'read failed'; my.n++; pfRedraw(); next(); });
    }
    next();
  }
  function depOf(t){ var d = 0; (t.rows || []).forEach(function(r){ if(r && r.id === 'dep') d += r.use != null ? n(r.use) : (r.actual != null ? n(r.actual) : n(r.estimate)); }); return d; }
  function zero(){ return { rev: 0, tc: 0, dep: 0, rep: 0, trips: 0, jobs: 0, rent: 0 }; }
  function add(a, b){ ['rev', 'tc', 'dep', 'rep', 'trips', 'jobs', 'rent'].forEach(function(k){ a[k] += b[k]; }); return a; }
  function left(r){ return r.rev - r.tc - r.rep; }
  function sg(v){ v = Math.round(n(v)); return (v > 0 ? '+' : v < 0 ? '−' : '') + kk(Math.abs(v)); }
  function cl(v){ return v > 0 ? 'pos' : v < 0 ? 'neg' : 'zer'; }
  function pfData(ds, X){
    var cids = X.boats.map(function(b){ return b.id; });
    if(!cids.length) return null;
    var RW = pfRents(ds);
    if(!RW) return { ready: false, busy: true, n: 0, of: cids.length, err: '' };
    var rids = Object.keys(RW).filter(function(id){ return cids.indexOf(id) < 0; }).sort(), ids = cids.concat(rids);
    pfLoad(ds, ids, RW);
    var Q = read('/v1/fleet/reports/cost', { period: 'all' });
    var Y = { ready: (PF.n >= PF.of || PF.cached) && !!Q, busy: PF.n < PF.of, n: PF.n, of: PF.of, err: PF.err, months: [], by: {}, first: '' };
    var mk = {}, curM = ds.slice(0, 7);
    ids.forEach(function(id){ Y.by[id] = {}; var sm = PF.sum[id] || {}; Object.keys(sm).forEach(function(m){
      if(m > curM) return; var c = sm[m]; Y.by[id][m] = { rev: n(c.rev), tc: n(c.tc) - (RW[id] ? n(c.rin) : 0), dep: n(c.dep), rep: 0, trips: n(c.trips), jobs: 0, rent: 0 }; mk[m] = 1;
    }); });
    /* rented monthly: the rent due each month of the contract this year, trips or not */
    rids.forEach(function(id){ for(var m = ds.slice(0, 4) + '-01'; m <= curM; m = nextM(m)){ var due = rentDue(RW[id], m, ds); if(!due) continue;
      var c = Y.by[id][m] || (Y.by[id][m] = zero()); c.rent = due; c.tc += due; mk[m] = 1; } });
    var ms = Object.keys(mk).sort(); Y.first = ms[0] || '';
    if(Y.first){ for(var m = Y.first; m <= ds.slice(0, 7); m = nextM(m)) Y.months.push(m); }
    ((Q && Q.rows) || []).forEach(function(r){
      var dt = String(r.date || '').slice(0, 10), m = dt.slice(0, 7); if(!Y.by[r.boat_id] || !Y.first || m < Y.first || dt > ds) return;
      var c = Y.by[r.boat_id][m] || (Y.by[r.boat_id][m] = zero()); c.rep += n(r.cost); c.jobs++;
    });
    Y.of2 = function(id, m){ var o = zero(), b = Y.by[id] || {}; (m ? [m] : Y.months).forEach(function(k){ if(b[k]) add(o, b[k]); }); return o; };
    Y.fleet = function(m){ var o = zero(); ids.forEach(function(id){ add(o, Y.of2(id, m)); }); return o; };
    Y.fleetC = function(m){ var o = zero(); cids.forEach(function(id){ add(o, Y.of2(id, m)); }); return o; };
    Y.nc = cids.length; Y.nr = rids.length;
    Y.boats = X.boats.concat(rids.map(function(id){ return { id: id, name: boatName(id, PF.nm && PF.nm[id]), home: 'rent', rent: true }; }));
    return Y;
  }
  function nextM(m){ var y = +m.slice(0, 4), mo = +m.slice(5, 7) + 1; if(mo > 12){ mo = 1; y++; } return y + '-' + (mo < 10 ? '0' : '') + mo; }
  function mName(m){ return MON[+m.slice(5, 7) - 1]; }
  /* §flPfFit · a piece's height is a share of the capsule room (--pc each boat, --pm each month), which the fit below sets from the window */
  function piece(f, bg, v){ return f > 0 ? '<u style="height:max(7px,calc(var(' + v + ') * ' + (Math.round(f * 10000) / 10000) + '));background:' + bg + '"></u>' : ''; }
  function capP(r, mx, v, lab, sub, click, cls){
    var k = mx ? 1 / mx : 0, L = left(r), p = '';
    if(L > 0) p += piece(L * k, GRNS, v);
    if(L < 0) p += piece(-L * k, HATR, v);
    p += piece(r.rep * k, HATP, v);
    p += piece((L >= 0 ? r.tc : Math.max(0, r.rev - r.rep)) * k, CYC, v);
    var has = r.rev || r.rep, tip = 'Revenue ' + K(r.rev) + '\nTrip cost (no depreciation) ' + K(r.tc) + '\nRepairs ' + K(r.rep) + (r.jobs ? ' (' + r.jobs + ' jobs)' : '') + '\nLeft ' + sg(L) + '\nTrips ' + r.trips + ' · depreciation in Trip P&L ' + K(r.dep) + (r.rent ? '\nRent due on the monthly contract ' + K(r.rent) + ' (in trip cost)' : '');
    return '<div class="pfc ' + (cls || '') + '"' + (click ? ' onclick="' + click + '" role="button"' : '') + ' title="' + esc(tip) + '"><b class="' + cl(L) + '">' + (has ? sg(L) : '—') + '</b><div class="pfs">' + (p || '<u class="idle" style="height:34px"></u>') + '</div>'
      + '<em class="' + cl(L) + '">' + (r.rev ? (Math.round(L / r.rev * 1000) / 10).toFixed(1) + '%' : (r.rep ? 'no trips' : '&nbsp;')) + '</em>'
      + '<div class="pff"><i style="background:' + (L < 0 ? RED2 : has ? GRN2 : '#C9D2DF') + '"></i><span>' + esc(lab) + '</span><small>' + sub + '</small></div></div>';
  }
  function profit(ds, X){
    var Y = pfData(ds, X);
    if(!Y) return '<div class="card">' + (X.D ? empty('No company boats') : wait()) + '</div>';
    if(!Y.ready) return '<div class="card">' + empty('Reading the year\'s trips, a month at a time… ' + Y.n + ' / ' + Y.of + '<br><small>Only the first time: after this the page keeps the past months and opens at once</small>') + '</div>';
    if(!Y.first) return '<div class="card">' + empty('No Trip P&L figures this year yet') + '</div>';
    if(pfM && Y.months.indexOf(pfM) < 0) pfM = '';
    var M = pfM, F = Y.fleet(M), L = left(F), FC = Y.fleetC(M), boats = Y.boats.slice(), h = '';
    var inP = boats.filter(function(b){ return left(Y.of2(b.id, M)) > 0; }).length;
    var last = ds.slice(0, 7), lastD = +ds.slice(8, 10);
    var span = M ? (mName(M) + ' ' + M.slice(0, 4) + (M === last ? ' · 1–' + lastD : '')) : (mName(Y.first) + ' – ' + lastD + ' ' + mName(last) + ' ' + ds.slice(0, 4));
    h += '<div class="pfh"><h2>Profit by boat<small>' + span + ' · ' + Y.nc + ' company boats' + (Y.nr ? ' + ' + Y.nr + ' rented monthly' : '') + ' · ' + int(F.trips) + ' trips' + (Y.busy ? ' · <span class="pfu">updating ' + Y.n + '/' + Y.of + '</span>' : '') + '</small></h2><div class="pft">'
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
    var piers = ['tublamu', 'panwa', 'ranong', 'rent'].filter(function(p){ return boats.some(function(b){ return (b.home || b.pier) === p; }); });
    var mx = 1; boats.forEach(function(b){ var r = Y.of2(b.id, M); mx = Math.max(mx, left(r) >= 0 ? r.rev : r.tc + r.rep); });
    h += '<div class="card pfe">' + ct('Each boat · ' + (M ? mName(M) : 'whole year'), '<span class="pfl"><i style="background:' + CYC + '"></i>Trip cost (no depreciation)<i style="background:' + HATP + '"></i>Repairs<i style="background:' + GRNS + '"></i>Left<i style="background:' + HATR + '"></i>Loss</span>')
      + '<div class="pfp">' + piers.map(function(p){
        var l = boats.filter(function(b){ return (b.home || b.pier) === p; }).sort(function(a, z){ return a.name.localeCompare(z.name); }), lp = 0, np = 0;
        l.forEach(function(b){ var v = left(Y.of2(b.id, M)); lp += v; if(v > 0) np++; });
        return '<div class="pfg" style="flex:' + Math.max(l.length, p === 'rent' ? 3.8 : 3) + '"><div class="fh"><span class="ptag" style="background:' + PTAG[p][0] + ';color:' + PTAG[p][1] + '">' + PIER[p] + '</span><span>' + (p === 'rent' ? '' : l.length + ' boats · ' + np + ' in profit · ') + 'left <b class="' + cl(lp) + '">' + sg(lp) + '</b></span></div>'
          + '<div class="pfC">' + l.map(function(b){ var r = Y.of2(b.id, M); return capP(r, mx, '--pc', b.name, 'rev ' + kk(r.rev), typeof window.bhOpen === 'function' ? 'bhOpen(\'' + b.id + '\')' : ''); }).join('') + '</div></div>';
      }).join('') + '</div></div>';
    /* whole fleet by month + depreciation vs repairs */
    var fm = Y.months.map(function(m){ return [m, Y.fleet(m)]; }), mxm = 1;
    fm.forEach(function(x){ mxm = Math.max(mxm, left(x[1]) >= 0 ? x[1].rev : x[1].tc + x[1].rep); });
    var dr = boats.map(function(b){ var r = Y.of2(b.id, M); return [b, r, r.dep - r.rep]; }).sort(function(a, z){ return a[2] - z[2]; });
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
      boats.filter(function(b){ return (b.home || b.pier) === p; }).sort(function(a, z){ return val(Y.of2(z.id)) - val(Y.of2(a.id)); }).forEach(function(b){
        var yv = val(Y.of2(b.id));
        rows += '<tr><td>' + ag(yv < 0 ? RED2 : GRN2, b.name) + '</td>' + Y.months.map(function(m){ var r = Y.of2(b.id, m), v = val(r), on = r.rev || r.rep || r.rent;
          return '<td class="' + (m === M ? 'sel ' : '') + (on ? cl(v) : 'zer') + '">' + (on ? sg(v) : '–') + '</td>'; }).join('')
          + '<td class="yr ' + cl(yv) + '">' + sg(yv) + '</td></tr>';
      });
    });
    var Fy = dm ? Y.fleetC('') : Y.fleet(''), ft = dm ? Y.fleetC : Y.fleet;
    h += '<div class="card pfy">' + ct('Each boat · each month <span class="pfsw"><button type="button" class="' + (dm ? '' : 'on') + '" onclick="flPfView(\'left\')">Left</button><button type="button" class="' + (dm ? 'on' : '') + '" onclick="flPfView(\'dep\')">Depreciation − repairs</button></span>',
        dm ? 'depreciation set aside in Trip P&amp;L − actual repairs' : 'left = revenue − trip cost (no depreciation) − repairs')
      + '<div class="pfx"><table class="t pfz">' + th([['Boat']].concat(Y.months.map(function(m){ return [mName(m), 'right']; })).concat([['Year', 'right']])) + '<tbody>' + rows + '</tbody>'
      + '<tfoot><tr><td><b>' + (dm && Y.nr ? 'Company boats' : 'All boats') + '</b></td>' + Y.months.map(function(m){ var v = val(ft(m)); return '<td class="' + (m === M ? 'sel ' : '') + cl(v) + '">' + sg(v) + '</td>'; }).join('') + '<td class="yr ' + cl(val(Fy)) + '">' + sg(val(Fy)) + '</td></tr></tfoot></table></div>'
      + '<div class="pfn">Trip figures are Trip P&amp;L\'s: a cost line uses the actual once staff key it, else the estimate. Repairs = maintenance jobs and memos (done and in progress) by their date; repairs before ' + mName(Y.first) + ' are left out because Trip P&amp;L starts then.' + (Y.nr ? ' Rented monthly: trip cost carries the whole rent the contract makes us pay each month (per calendar day), not the per-trip share, so days it did not sail still cost.' : '') + ' Click a boat to open its history.' + (Y.err ? ' <b class="neg">Some boats did not load: ' + esc(Y.err) + '</b>' : '') + '</div></div>';
    return h;
  }
  /* the left-list row: figures only once this topic has been read (the list never starts the heavy read by itself) */
  function pfSide(X){
    var ds = curDate(), ok = !!PF.key && PF.key.indexOf(ds + '|') === 0 && (PF.n >= PF.of || PF.cached) && PF.of > 0;
    var none = ['pb', 'Profit by boat', 'Revenue − trip cost − repairs', null, GRN2];
    if(!ok || !read('/v1/fleet/reports/cost', { period: 'all' })) return none;
    var Y = pfData(ds, X); if(!Y || !Y.ready || !Y.boats) return none;
    var F = Y.fleet(''), L = left(F), inP = Y.boats.filter(function(b){ return left(Y.of2(b.id, '')) > 0; }).length;
    return ['pb', 'Profit by boat', inP + '/' + Y.boats.length + ' in profit · year', [sg(L), L < 0 ? 'r' : ''], GRN2];
  }
  window.flPfView = function(v){ pfV = v === 'dep' ? 'dep' : 'left'; if(tab === 'pb') window.flRenderDashboard(); };
  window.flPfMonth = function(m){ pfM = m || ''; if(tab === 'pb') window.flRenderDashboard(); };
  function pfCss(){
    var G = GRN2, R = RED2;
    return '.dk.fdk .lib.m{background:' + G + ';color:#fff}.dk.fdk .li.on.pfo{border-color:' + G + ';box-shadow:0 0 0 1px ' + G + ',0 6px 16px -8px rgba(10,138,85,.45);background:#F1FAF5}'
      + '.dk.fdk .pos{color:' + G + '}.dk.fdk .neg{color:' + R + '}.dk.fdk .zer{color:#5B6478}.dk.fdk b.pos{color:' + G + '}.dk.fdk b.neg{color:' + R + '}'
      + '.dk.fdk .pfh{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:0 0 10px}.dk.fdk .pfh h2{margin:0;font-size:21px;font-weight:800;color:' + NAVY + '}.dk.fdk .pfh h2 small{font-size:12.5px;font-weight:600;color:#4A5368;margin-left:10px}'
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
      + '.dk.fdk .pfs{display:flex;flex-direction:column;align-items:center;gap:4px}.dk.fdk .pfs u{display:block;width:42px;border-radius:21px;text-decoration:none}.dk.fdk .pfm .pfs u{width:38px}.dk.fdk .pfs u.idle{background:repeating-linear-gradient(135deg,#E3E8EF 0 5px,#fff 5px 8px)}'
      + '.dk.fdk .pfc>em{font-style:normal;font-size:12px;font-weight:700;margin:8px 0 7px}'
      + '.dk.fdk .pff{align-self:stretch;border-top:1px solid #C9D2DF;padding:8px 0 10px;display:flex;flex-direction:column;align-items:center;text-align:center}.dk.fdk .pff i{width:20px;height:4px;border-radius:2px;margin-bottom:6px}'
      + '.dk.fdk .pff span{font-size:12.5px;font-weight:800;color:' + NAVY + ';line-height:1.2;overflow-wrap:anywhere}.dk.fdk .pff small{font-size:11px;font-weight:600;color:#4A5368;margin-top:1px;white-space:nowrap}'
      /* §flPfAlign · owner "ทำให้ตรงกันหน่อย บางอันเหลื่อมกัน": a name on 2 lines lifted its capsule; every boat name now keeps 2 lines of room, so all capsules stand on one line */
      + '.dk.fdk .pfe .pff span{display:block;height:2.4em;overflow:hidden;align-self:stretch}'
      + '.dk.fdk .det.pfw{display:grid;grid-template-columns:minmax(0,3.4fr) minmax(0,6.6fr);column-gap:12px;align-content:start;grid-template-areas:"h h" "k k" "e e" "m y"}'+ '.dk.fdk .pfw>.pfh{grid-area:h}.dk.fdk .pfw>.pfk{grid-area:k}.dk.fdk .pfw>.pfe{grid-area:e}.dk.fdk .pfw>.pfd{grid-area:d}.dk.fdk .pfw>.pfm{grid-area:m}.dk.fdk .pfw>.pfy{grid-area:y}.dk.fdk .pfw>.card{min-width:0;margin-bottom:12px}'+ '.dk.fdk .pfm .pfs u{width:30px}.dk.fdk .pfm .pff span{font-size:11.5px}.dk.fdk .pfm .pfc>b{font-size:13px;letter-spacing:-.02em}.dk.fdk .pfm .pfc>em{font-size:11px}.dk.fdk .pfd .t td{padding:4px 10px}.dk.fdk .pfd .t th{padding:6px 10px}'+ '.dk.fdk.pff .det.pfw{grid-template-rows:auto auto minmax(0,1.25fr) minmax(0,1fr)}.dk.fdk.pff .pfw>.card{margin:0 0 10px;min-height:0}.dk.fdk.pff .pfw>.card:not(.pfk){display:flex;flex-direction:column}.dk.fdk.pff .pfw>.pfy,.dk.fdk.pff .pfw>.pfm{margin-bottom:0}.dk.fdk.pff .pfw .ct{flex:none}'+ '.dk.fdk.pff .pfe .pfp{flex:1;min-height:0}.dk.fdk.pff .pfg{display:flex;flex-direction:column;min-height:0}.dk.fdk .pfg .fh{flex:none}.dk.fdk.pff .pfg .pfC{flex:1;height:auto;min-height:0}.dk.fdk.pff .pfm .pfC{min-height:0}'+ '.dk.fdk.pff .pfdx,.dk.fdk.pff .pfy .pfx{flex:1;min-height:0;overflow:auto}.dk.fdk.pff .pfdx th,.dk.fdk.pff .pfy th{position:sticky;top:0;z-index:1}.dk.fdk.pff .pfdx tfoot td,.dk.fdk.pff .pfy tfoot td{position:sticky;bottom:0;background:#fff;z-index:1}.dk.fdk.pff .pfn{flex:none;padding:6px 16px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk.fdk.pff .pfz td{padding:3px 10px}.dk.fdk.pff .pfz tr.pfb td{padding:3px 12px}'+ '.dk.fdk.pfn1 .det.pfw{display:block}.dk.fdk.pfn1 .pfc>b{font-size:14.5px;letter-spacing:-.02em}.dk.fdk.pfn1 .pff span{font-size:11px;overflow-wrap:normal}.dk.fdk.pfn1 .pfC{gap:4px}.dk.fdk.pfn1 .pfs u{width:34px}'
      + '.dk.fdk .pfd .t td,.dk.fdk .pfz td{font-size:12.5px;color:#1F2A44;font-weight:600}.dk.fdk .pfd tfoot td,.dk.fdk .pfz tfoot td{border-top:2px solid ' + NAVY + ';border-bottom:0;font-weight:800}'
      + '.dk.fdk .pfx{overflow-x:auto}.dk.fdk .pfz td{text-align:right;white-space:nowrap;font-weight:700;font-variant-numeric:tabular-nums}.dk.fdk .pfz td:first-child{text-align:left}.dk.fdk .pfz td.yr{background:#F1FAF5;font-weight:800}.dk.fdk .pfz td.sel{background:#EAF8FC}'
      + '.dk.fdk .pfz tr.pfb td{background:#EAF8FC;color:' + NAVY + ';font-size:10.5px;font-weight:800;letter-spacing:.12em;text-align:left;padding:5px 12px}'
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
      + '.dk.fdk .det.old{min-width:0}@media print{#view-fl-dashboard .fdk .list{display:none}}' + pfCss();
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
    if(k === 'ov' || k === 'mj' || k === 'pb'){ tab = k; window.flRenderDashboard(); return; }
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
    body.innerHTML = tab === 'pb' ? frame(ds, X, profit(ds, X), 'pfw') : frame(ds, X, overview(ds, X));
    var l = body.querySelector('.list'); if(l && y) l.scrollTop = y;
    fit(body);
  };
  w.__flDeck = true; w.__opsViews = true;
  window.flRenderDashboard = w;
  O.fleetDeck = { facts: facts, tab: function(){ return tab; } };
})();
