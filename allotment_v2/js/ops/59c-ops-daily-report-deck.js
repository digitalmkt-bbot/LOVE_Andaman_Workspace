/* ══════════════════════════════════════════════════════════════════════════
   §drDeck (2026-12-12) · Daily Report drawn in the Re-confirm look
   ──────────────────────────────────────────────────────────────────────────
   Owner: "เราจะอิงดีไซน์แบบ Re-confirm · หน้าแรกคือ Overview · เพิ่มคอลัมน์ซ้าย · ใช้ภาษาอังกฤษ ·
   Passengers by route แบบแคปซูล แยกท่าเรือ สีตามเส้นทาง · Market เป็นแถบสัดส่วน · Top Agent ขีดสีหน้า ·
   ตัวเลขพื้นขาว ใช้สีที่ตัวเลข". Drawing only: every figure is the model that
   59-ops-daily-report.js builds from GET /v1/reports/daily (nothing is counted here).
   59 calls window.drDeck.html / .frame when this file is loaded and keeps its own page otherwise.
   Topics (left list): ov bt pg px vn ag fi tr. The passenger list and the van table are the
   legacy pane's own last card, shown under the new summary. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var NAVY = '#000F4C', CYAN = '#00BCDF', TEAL = '#0E7C9A', AMB = '#E0A82E', RED = '#C7401F', GRN = '#0F6E56';
  var PIER = { tublamu: 'Tub Lamu', panwa: 'Visit Panwa', ranong: 'Ranong',rawai: 'Rawai' };
  var PCI = { tublamu: [CYAN, NAVY], panwa: [NAVY, '#fff'], ranong: ['#006595', '#fff'] };
  var MK = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#A7AEBD'];
  var TABS = [['ov','Overview'],['bt','Boats & Seats'],['pg','Programmes'],['px','Passengers'],['vn','Van Transfers'],['ag','Market · Agent'],['fi','Finance'],['tr','Trend']];
  var PAY = { cot: 'COT', invoice: 'Invoice', proforma: 'Proforma', transfer: 'Transfer' };
  var LEG = [['<th>ทะเบียน</th>','<th>Plate</th>'],['<th>คนขับ</th>','<th>Driver</th>'],['<th>โซน</th>','<th>Zone</th>'],['<th class="c">รับแรก</th>','<th class="c">First pickup</th>'],
    ['<th class="c">ความจุ</th>','<th class="c">Seats</th>'],['<th>ส่งขึ้นเรือ</th>','<th>To boat</th>'],['<th class="r">ต้นทุน</th>','<th class="r">Cost</th>'],
    ['<span>รถในโควตา <b>','<span>In quota <b>'],['<span>นอกโควตา <b','<span>Over quota <b'],['<span>คนที่ใช้รถ <b>','<span>Pax on vans <b>'],['<span>เฉลี่ยต่อหัว <b>','<span>Per pax <b>'],
    ['<span>ค่ารถรวมทั้งวัน</span>','<span>Van cost total</span>'],[' คัน</b>',' vans</b>'],['>ยังไม่ตั้งเรต<','>No rate set<'],['<b>ยังไม่จัดรถ</b>','<b>No van yet</b>'],['>ไม่มีรถของวันนี้<','>No vans on this day<'],
    ['<th>ภาษา</th>','<th>Language</th>'],['<th>อาหารพิเศษ</th>','<th>Special meal</th>'],['>จุดเดิม<','>Same<'],['<span>ผู้ใหญ่ <b>','<span>Adult <b>'],['<span>เด็ก <b>','<span>Child <b>'],['<span>ทารก <b>','<span>Infant <b>'],
    ['<span>ไทย <b>','<span>Thai <b>'],['<span>ต่างชาติ <b>','<span>Foreign <b>'],['<span>ยังไม่ระบุสัญชาติ <b','<span>Nationality not specified <b'],['<span>รวมผู้โดยสารทั้งวัน</span>','<span>Total passengers</span>'],
    [' คน</b>',' pax</b>'],['>ไม่มี booking ในวันนี้<','>No bookings on this day<']];
  function n(v){ return Number.isFinite(+v) ? +v : 0; }
  function has(v){ return v !== null && v !== undefined; }
  function esc(v){ return (v == null ? '' : String(v)).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function g(name){ return typeof window[name] === 'function' ? window[name] : null; }
  function B(v){ return '฿' + Math.round(n(v)).toLocaleString('en-US'); }
  function K(v){ v = n(v); return v >= 1e6 ? '฿' + (Math.round(v / 1e4) / 100).toFixed(2) + 'M' : v >= 1000 ? '฿' + (Math.round(v / 100) / 10) + 'k' : B(v); }
  function pct(a, b){ return b > 0 ? Math.round(a / b * 1000) / 10 : 0; }
  function dash(v){ return has(v) ? v : '<span class="mut" title="operation-backend does not report this yet">—</span>'; }
  function route(id){ var f = g('getRoute'); return (f && f(id)) || {}; }
  function routeIdx(id){ try{ if(typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)){ for(var i = 0; i < ROUTES.length; i++) if(ROUTES[i] && ROUTES[i].id === id) return i; } }catch(_){ } return 999; }
  function agentColor(id){ var f = g('bookingV2AgentColor'); var c = (id && f) ? f(id) : ''; return c || '#C9D2DF'; }
  function hm(t){ var m = /(\d{1,2})[:.](\d{2})/.exec(t == null ? '' : String(t)); return m ? (('0' + m[1]).slice(-2) + ':' + m[2]) : ''; }
  function pierTag(p){ var c = PCI[p] || ['#EEF1F6', '#5B6478']; return '<span class="ptag" style="background:' + c[0] + ';color:' + c[1] + '">' + esc(PIER[p] || p || '—') + '</span>'; }

  /* ── small pieces (Re-confirm vocabulary) ── */
  function pill(t, k){ return '<span class="pill ' + (k || '') + '">' + t + '</span>'; }
  function bar(p, c, w){ return '<span class="bar" style="' + (w ? 'width:' + w + 'px' : '') + '"><i style="width:' + Math.max(1.5, Math.min(100, n(p))) + '%;background:' + (c || NAVY) + '"></i></span>'; }
  function chip(l, v, k){ return '<span class="chip ' + (k || '') + '">' + l + '<b>' + v + '</b></span>'; }
  function num(v, l, k){ return '<div class="nm ' + (k || '') + '"><b>' + v + '</b><span>' + l + '</span></div>'; }
  function head(o){
    return '<div class="hd">' + (o.title ? '<div class="blk" style="background:' + (o.bg || NAVY) + ';color:' + (o.ink || '#fff') + '"><b>' + o.title + '</b><span>' + (o.sub || '') + '</span></div>' : '')
      + (o.nums || []).map(function(x){ return num(x[0], x[1], x[2]); }).join('')
      + (o.prog ? '<div class="pg"><div class="pgt"><span>' + o.prog.l + ' <b>' + o.prog.v + '</b></span><span>' + (o.prog.pills || []).join(' ') + '</span></div>' + bar(o.prog.p, o.prog.c || AMB) + '</div>' : '<div class="pg"></div>')
      + '</div>';
  }
  function table(cols, body){
    var blank = cols.every(function(c){ return !c[0]; });
    if(blank) return '<table class="t"><colgroup>' + cols.map(function(c){ return '<col style="' + (c[1] ? 'width:' + c[1] + 'px' : '') + '">'; }).join('') + '</colgroup><tbody>' + body + '</tbody></table>';
    return '<table class="t"><thead><tr>' + cols.map(function(c){ return '<th style="' + (c[1] ? 'width:' + c[1] + 'px;' : '') + (c[2] ? 'text-align:' + c[2] : '') + '">' + c[0] + '</th>'; }).join('') + '</tr></thead><tbody>' + body + '</tbody></table>';
  }
  function tr(cells){ return '<tr>' + cells.map(function(c){ return Array.isArray(c) ? '<td style="text-align:' + c[1] + '">' + c[0] + '</td>' : '<td>' + c + '</td>'; }).join('') + '</tr>'; }
  function band(nc, t, sub){ return '<tr class="band"><td colspan="' + nc + '"><b>' + t + '</b>' + (sub ? ' · ' + sub : '') + '</td></tr>'; }
  function card(inner, x){ return '<div class="card" style="' + (x || '') + '">' + inner + '</div>'; }
  function ct(t, r){ return '<div class="ct">' + t + '<span>' + (r || '') + '</span></div>'; }
  function empty(t){ return '<div class="dk-empty">' + t + '</div>'; }
  function agCell(a){ return '<span class="ag"><i style="background:' + agentColor(a.agent_id) + '"></i><b>' + esc(a.name || a.agent_id || '—') + '</b></span>'; }

  /* ── what the day says (same joins the panes use; nothing is counted from bookings here) ── */
  function facts(M){
    var bt = M.bt, vn = M.vn, ops = M.ops || {}, F = { boats: [], low: 0, over: [], attn: [] };
    if(bt) bt.order.forEach(function(id){ var b = bt.boats[id]; F.boats.push(b); if(b.cap > 0 && pct(b.pax, b.cap) < 25) F.low++; });
    if(vn) vn.order.forEach(function(id){ var v = vn.vans[id]; if(v.cap > 0 && v.pax > v.cap) F.over.push(v); });
    F.allergy = ops.meals ? n(ops.meals.allergy) : null;
    F.docs = n(M.docWarn);
    F.picked = vn ? n(vn.pax) : 0;
    F.perHead = F.picked > 0 ? M.vanCost / F.picked : 0;
    if(F.docs) F.attn.push('Documents incomplete: ' + F.docs + ' bookings');
    F.over.forEach(function(v){ F.attn.push('Van over capacity: ' + v.name + ' ' + v.pax + '/' + v.cap); });
    if(M.cfg.targetPerPax > 0 && F.perHead > M.cfg.targetPerPax) F.attn.push('Van cost per pax ' + B(F.perHead) + ' over target ' + B(M.cfg.targetPerPax));
    if(M.vanNoRate) F.attn.push('Vans without a rate: ' + M.vanNoRate);
    if(F.low) F.attn.push('Low-load boats: ' + F.low);
    if(F.allergy) F.attn.push('Food allergies to confirm: ' + F.allergy);
    if(M.due > 0) F.attn.push('Outstanding on site: ' + B(M.due));
    return F;
  }
  /* join seats of the day: a chartered boat is sold whole, so its seats and heads stay out (§drCharter) */
  function joinOf(M){ var C = M._chr || {}, J = { jp: 0, jc: 0, cn: 0, cp: 0 }; if(!M.bt) return J;
    M.bt.order.forEach(function(id){ var b = M.bt.boats[id]; if(Object.keys(b.routes || {}).some(function(r){ return C[id + '|' + r]; })){ J.cn++; J.cp += b.pax; } else { J.jp += b.pax; J.jc += b.cap; } });
    J.q = Math.round(pct(J.jp, J.jc)); J.free = Math.max(0, J.jc - J.jp); return J; }
  function routesOf(M){
    return M.routes.map(function(r){ var R = route(r.id), p = R.pier || '';
      if(!p && M.bt){ M.bt.order.some(function(id){ var b = M.bt.boats[id]; if(b.routes && b.routes[r.id]){ p = b.pier; return true; } return false; }); }
      var nb = 0; if(M.bt) M.bt.order.forEach(function(id){ if(M.bt.boats[id].routes && M.bt.boats[id].routes[r.id]) nb++; });
      /* §drCharter · a chartered boat is sold whole: its seats and heads leave the fill rate, which is join pax / join seats (as By trip counts) */
      var ch = { pax: 0, cap: 0, n: 0, who: [] }, C = M._chr || {};
      if(M.bt) M.bt.order.forEach(function(id){ var b = M.bt.boats[id], on = b.routes && b.routes[r.id], c = C[id + '|' + r.id]; if(!on || !c) return;
        ch.pax += on; ch.cap += Math.round(b.cap * (b.pax > 0 ? on / b.pax : 0)); ch.n++; if(c.agent) ch.who.push(c.agent); });
      ch.pax = Math.min(ch.pax, r.pax); ch.cap = Math.min(ch.cap, r.cap);
      var jp = r.pax - ch.pax, jc = r.cap - ch.cap;
      return { id: r.id, name: r.name, color: r.color || NAVY, pax: r.pax, rev: r.rev, per: r.per, n: r.n, cap: r.cap, q: Math.round(pct(jp, jc)), jp: jp, jc: jc, ch: ch, pier: p || 'tublamu', so: routeIdx(r.id), nb: nb, split: r.split }; });
  }

  /* ── the left list (Re-confirm's agent list, here the report's topics) ── */
  function side(tab, M, F){
    var d = function(v, f){ return has(v) ? f(v) : '—'; };
    var rows = {
      ov: [M ? (M.pax.tot + ' pax · ' + (M.bt ? M.bt.order.length : '—') + ' boats · ' + M.nVan + ' vans') : '', F && F.attn.length ? ['Attention ' + F.attn.length, 'r'] : ['OK', '']],
      bt: [M && M.bt ? (function(){ var J = joinOf(M); return J.jp + '/' + J.jc + ' join seats · free ' + J.free; })() : '', F && F.low ? ['Low load ' + F.low, 'a'] : ['OK', '']],
      pg: [M ? (M.routes.length + ' programmes') : '', ['OK', '']],
      px: [M ? ('Foreign ' + d(M.pax.fr, String) + ' · Thai ' + d(M.pax.th, String)) : '', F && F.allergy ? ['Allergy ' + F.allergy, 'a'] : ['OK', '']],
      vn: [M ? (M.nVan + ' vans' + (F && F.picked ? ' · ' + F.picked + ' pax' : '')) : '', F && F.over.length ? ['Over capacity ' + F.over.length, 'r'] : ['OK', '']],
      ag: [M ? (M.mkts.length + ' markets · ' + M.agents.length + ' agents') : '', F && F.docs ? ['Docs pending ' + F.docs, 'r'] : ['OK', '']],
      fi: [M ? ('Revenue ' + K(M.rev)) : '', M && M.due > 0 ? ['Outstanding ' + K(M.due), 'r'] : ['Outstanding 0', '']],
      tr: ['Next 14 days', ['OK', '']]
    };
    var G = [['OVERVIEW', '', ['ov'], NAVY], ['OPERATIONS', 'b', ['bt', 'pg', 'px', 'vn'], CYAN], ['BUSINESS', '', ['ag', 'fi', 'tr'], NAVY]];
    var all = TABS.length, ok = 0; TABS.forEach(function(t){ if(!rows[t[0]][1][1]) ok++; });
    var nm = {}; TABS.forEach(function(t){ nm[t[0]] = t[1]; });
    return '<div class="list dr-noprint"><div class="lih"><span>Daily Report · TOPICS <b>' + all + '</b></span>' + (M ? '<span>Clear <b>' + ok + '/' + all + '</b></span>' : '') + '</div>'
      + '<div class="lipg"><i style="width:' + (M ? ok / all * 100 : 0) + '%"></i></div>'
      + G.map(function(gp){ return '<div class="lib ' + gp[1] + '"><span>' + gp[0] + '</span><i>' + gp[2].length + (gp[2].length > 1 ? ' pages' : ' page') + '</i></div>'
          + gp[2].map(function(k){ var r = rows[k]; return '<button type="button" class="li ' + (k === tab ? 'on' : '') + '" onclick="drTab(\'' + k + '\')"><u style="background:' + gp[3] + '"></u><div><b>' + nm[k] + '</b><small>' + esc(r[0]) + '</small></div>' + (M ? '<em class="' + r[1][1] + '">' + esc(r[1][0]) + '</em>' : '') + '</button>'; }).join(''); }).join('')
      + '</div>';
  }
  function top(date, chips){
    var d; try{ d = new Date(date + 'T12:00:00'); if(isNaN(d)) d = new Date(); }catch(_){ d = new Date(); }
    var wk = d.toLocaleDateString('en-GB', { weekday: 'long' }), mo = d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    return '<div class="top rc-chrome"><span class="dbar dr-noprint">'
      + '<button type="button" class="arw" onclick="drDateShift(-1)" title="Previous day">&lsaquo;</button><span class="dnum">' + d.getDate() + '</span>'
      + '<span class="dgrp"><span class="dwk">' + wk + '</span><span class="dmo" title="Pick a date">' + mo.toUpperCase() + '<input type="date" value="' + esc(date) + '" onchange="drPickDay(this.value)"></span></span>'
      + '<button type="button" class="arw" onclick="drDateShift(1)" title="Next day">&rsaquo;</button><button type="button" class="today" onclick="drToday()">Today</button></span>'
      + '<span class="mid"><span>LOVE ANDAMAN</span><b>DAILY REPORT</b></span>'
      + '<span class="chips">' + (chips || '') + '<button type="button" class="chip dr-noprint" onclick="drPrint()">Print / PDF</button><button type="button" class="chip nv dr-noprint" onclick="drMailShow()">Send e-mail</button></span></div>';
  }

  /* ── pages ── */
  function capsules(list, cmax){
    var H = function(c){ return 'max(18px,calc(var(--cap,190px) * ' + (cmax > 0 ? Math.round(c / cmax * 1000) / 1000 : 0) + '))'; };   /* §drDeckFitOv · capsule heights follow --cap */
    return '<div class="cC">' + list.map(function(r){
      var ch = r.ch && r.ch.n ? r.ch : null, tip = esc(r.name) + ' · ' + r.jp + ' / ' + r.jc + ' seats' + (ch ? ' · charter ' + ch.n + ' boat' + (ch.n > 1 ? 's' : '') + ' ' + ch.pax + ' pax' + (ch.who.length ? ' (' + esc(ch.who.join(', ')) + ')' : '') : '');
      return '<div title="' + tip + '"><b>' + r.pax + '</b>'
        + (ch ? '<u class="chr" style="height:' + H(ch.cap) + ';--c:' + r.color + '"></u>' : '')
        + (r.jc > 0 || !ch ? '<u style="height:' + H(r.jc) + '"><i style="height:' + Math.min(100, r.q) + '%;background:' + r.color + '"></i></u>' : '')
        + '<em>' + (r.jc ? r.q + '%' : ch ? 'Charter' : '—') + '</em>'
        + '<em class="chn">' + (ch ? '&#9875; ' + ch.pax + ' charter' : '&nbsp;') + '</em></div>'; }).join('')
      + '</div><div class="xA">' + list.map(function(r){ return '<span><i style="background:' + r.color + '"></i>' + esc(r.name) + '</span>'; }).join('') + '</div>';
  }
  function pageOv(M, F){
    var bt = M.bt, J = joinOf(M), sp = J.q;
    var R = routesOf(M), cmax = R.reduce(function(a, r){ return Math.max(a, r.cap, r.pax); }, 0);
    var groups = []; R.forEach(function(r){ if(groups.indexOf(r.pier) < 0) groups.push(r.pier); });
    groups.sort(function(a, c){ var o = ['tublamu', 'panwa', 'ranong']; return (o.indexOf(a) < 0 ? 9 : o.indexOf(a)) - (o.indexOf(c) < 0 ? 9 : o.indexOf(c)); });
    var chart = R.length ? '<div class="fin">' + groups.map(function(p){ var list = R.filter(function(r){ return r.pier === p; }).sort(function(a, c){ return a.so - c.so; });
        var px = list.reduce(function(s, r){ return s + r.jp; }, 0), cp = list.reduce(function(s, r){ return s + r.jc; }, 0), cx = list.reduce(function(s, r){ return s + (r.ch ? r.ch.pax : 0); }, 0);
        return '<div class="fg" style="flex:' + list.length + '"><div class="fh">' + pierTag(p) + '<span>' + list.length + ' programme' + (list.length > 1 ? 's' : '') + ' · <b>' + px + '</b>' + (cp ? ' / ' + cp + ' seats · ' + Math.round(px / cp * 100) + '%' : ' pax') + (cx ? ' · &#9875; charter <b>' + cx + '</b> pax' : '') + '</span></div>' + capsules(list, cmax) + '</div>'; }).join('') + '</div>'
      : empty('No programmes on this day');
    var tot = M.pax.tot, mk = M.mkts.slice().sort(function(a, c){ return c.pax - a.pax; }), topM = mk.slice(0, 5), rest = mk.slice(5);
    var sl = topM.map(function(m){ return [m.name, m.pax, m.rev, '']; });
    if(rest.length) sl.push(['Other (' + rest.length + ' market' + (rest.length > 1 ? 's' : '') + ')', rest.reduce(function(s, m){ return s + m.pax; }, 0), rest.reduce(function(s, m){ return s + m.rev; }, 0), rest.map(function(m){ return m.name + ' ' + m.pax; }).join(' · ')]);
    var market = (tot > 0 && sl.length) ? '<div class="pb"><div class="pbt"><b>' + tot + '</b> PAX</div><div class="pbar">' + sl.map(function(x, i){ return x[1] > 0 ? '<i style="flex:' + x[1] + ';background:' + MK[i] + '" title="' + esc(x[0]) + ' ' + x[1] + '">' + (x[1] / tot > .08 ? Math.round(x[1] / tot * 100) + '%' : '') + '</i>' : ''; }).join('') + '</div>'
        + '<div class="dlg">' + sl.map(function(x, i){ return '<div><u style="background:' + MK[i] + '"></u><span><b>' + esc(x[0]) + '</b>' + (x[3] ? '<small>' + esc(x[3]) + '</small>' : '') + '</span><em>' + x[1] + '</em><em class="p">' + Math.round(x[1] / tot * 100) + '%</em><em class="r">' + K(x[2]) + '</em></div>'; }).join('') + '</div></div>'
      : empty('No passengers on this day');
    var ags = M.agents.slice().sort(function(a, c){ return n(c.revenue) - n(a.revenue); }).slice(0, 10), amax = ags.length ? n(ags[0].revenue) : 0;
    return card(head({ nums: [[tot, 'PASSENGERS', 'hero'], [M.bookings, 'BOOKINGS', 'op'], [bt ? bt.order.length : dash(null), 'BOATS', 'op'], [M.nVan, 'VANS', 'op'],
          [M.rev >= 1e6 ? '<small>฿</small>' + (M.rev / 1e6).toFixed(2) + '<small>M</small>' : '<small>฿</small>' + Math.round(M.rev).toLocaleString('en-US'), 'REVENUE', 'mo'],
          ['<small>฿</small>' + Math.round(M.perPax).toLocaleString('en-US'), 'PER PAX', 'mo']],
        prog: bt ? { l: 'Join seats', v: J.jp + '/' + J.jc + ' · ' + sp + '%', p: sp, c: NAVY, pills: [J.cn ? pill('Charter ' + J.cn + ' · ' + J.cp + ' pax', 'v') : '', pill('Free ' + J.free)] } : null })
      + '<div class="ct" style="border-bottom:none;padding-bottom:0">Passengers by route<span>Capsule height = seats · filled = passengers · striped = charter boat, sold whole · % = join seats</span></div>' + chart)
      + '<div class="g2">' + card(ct('Market', mk.length + ' groups · ' + tot + ' pax') + '<div class="sc">' + market + '</div>')
      + card(ct('Top ' + ags.length + ' Agents', 'of ' + M.agents.length) + '<div class="sc">' + (ags.length ? table([['Agent'], ['Pax', 60, 'right'], ['', 150], ['Revenue', 100, 'right']], ags.map(function(a){ return tr([agCell(a), ['<b>' + n(a.pax) + '</b>', 'right'], bar(amax > 0 ? n(a.revenue) / amax * 100 : 0, NAVY, 130), [K(a.revenue), 'right']]); }).join('')) : empty('No agents on this day')) + '</div>') + '</div>';
  }
  /* §drBoats · owner "ถ้าปรับดีไซน์หน้านี้ ขอดูดีไซน์": one screen instead of a long table. A white number strip, then each pier's boats as tiles in
     departure order. A chartered boat is sold whole (§drCharter): striped, named, and its seats leave the join seats and the free count. */
  function pageBt(M){
    var bt = M.bt; if(!bt || !bt.order.length) return card(empty('No boats carry passengers on this day'));
    var C = M._chr || {}, vanN = {}; if(M.vn) M.vn.order.forEach(function(id){ ((M.vn.vans[id].boats) || []).forEach(function(b){ vanN[b] = (vanN[b] || 0) + 1; }); });
    var all = bt.order.map(function(id){ var b = bt.boats[id], rids = Object.keys(b.routes || {}), ch = null;
      rids.forEach(function(rid){ if(C[b.id + '|' + rid] || C[id + '|' + rid]) ch = C[b.id + '|' + rid] || C[id + '|' + rid]; });
      var q = pct(b.pax, b.cap), r0 = route(rids[0]) || {};
      return { b: b, ch: ch, q: q, col: r0.color || NAVY, prog: rids.map(function(rid){ var r = route(rid); return esc(r.name || rid); }).join(' · '),
        low: !ch && b.cap > 0 && q < 25, full: !ch && b.cap > 0 && b.pax >= b.cap, over: b.cap > 0 && b.pax > b.cap, vans: vanN[b.id] || vanN[id] || 0 }; });
    /* fill rate reads as a figure first; five steps from red (nearly empty) to deep green (nearly full) */
    var fc = function(q){ return q > 100 ? RED : q >= 90 ? '#0F6E56' : q >= 75 ? '#2E9E6B' : q >= 50 ? '#B7791F' : q >= 25 ? '#D9730D' : RED; };
    var sum = function(L){ var s = { n: L.length, pax: 0, jp: 0, jc: 0, cn: 0, cp: 0, low: 0, mv: 0 };
      L.forEach(function(x){ s.pax += x.b.pax; if(x.ch){ s.cn++; s.cp += x.b.pax; } else { s.jp += x.b.pax; s.jc += x.b.cap; } if(x.low) s.low++; if(x.b.moved) s.mv++; });
      s.free = Math.max(0, s.jc - s.jp); s.q = Math.round(pct(s.jp, s.jc)); return s; };
    var T = sum(all), ps = []; all.forEach(function(x){ var p = x.b.pier || '—'; if(ps.indexOf(p) < 0) ps.push(p); });
    ps.sort(function(a, c){ var o = ['tublamu', 'panwa', 'ranong']; return (o.indexOf(a) < 0 ? 9 : o.indexOf(a)) - (o.indexOf(c) < 0 ? 9 : o.indexOf(c)); });
    var strip = '<div class="hd">' + num('<u style="text-decoration:none;color:' + fc(T.q) + '">' + T.q + '<i class="pc">%</i></u>', 'FILL RATE', 'hero') + num(T.n, 'BOATS', 'op') + num(T.jp + '<small> / ' + T.jc + '</small>', 'JOIN SEATS', 'op') + num(T.free, 'FREE', 'mo')
      + (T.cn ? num(T.cn + '<small> · ' + T.cp + ' pax</small>', 'CHARTER', 'op') : '') + (T.low ? num(T.low, 'LOW LOAD', 'wn') : '')
      + '<div class="pg"><div class="pgt"><span>Passengers / join seats' + (T.cn ? ' · charter not counted' : '') + '</span></div>' + bar(T.q, fc(T.q))
      + '<div class="fql">' + [['0', RED], ['25', '#D9730D'], ['50', '#B7791F'], ['75', '#2E9E6B'], ['90%+', '#0F6E56']].map(function(v){ return '<span><i style="background:' + v[1] + '"></i>' + v[0] + '</span>'; }).join('') + '</div></div></div>';
    var row = function(x){ var b = x.b;
      return tr(['<b>' + esc(hm(b.dep) || b.dep || '—') + '</b>', '<b>' + esc(b.name) + '</b> <span class="mut">' + (b.moved ? 'from ' + esc(PIER[b.homePier] || b.homePier) : '') + '</span>',
        /* owner 2026-12-12: the route colour leads the programme; a charter's agent code follows it */
        '<span class="pgc"><span>' + Object.keys(b.routes || {}).map(function(rid){ var r = route(rid); return '<i class="pdot" style="background:' + (r.color || NAVY) + '"></i>' + esc(r.name || rid); }).join(' &nbsp;') + '</span>' + (x.ch && x.ch.agent ? '<span class="chc">' + esc(x.ch.agent) + '</span>' : '') + '</span>', ['<b>' + b.pax + '</b><span class="mut"> / ' + b.cap + '</span>', 'right'],
        x.ch ? '<span class="fq"><b class="mut" style="font-size:12px">Charter</b><span class="bxb chr" style="--c:' + x.col + '"><i style="width:' + Math.max(2, Math.min(100, x.q)) + '%"></i></span></span>'
          : '<span class="fq"><b style="color:' + fc(x.q) + '">' + Math.round(x.q) + '<i class="pc">%</i></b><span class="bxb"><i style="width:' + Math.max(2, Math.min(100, x.q)) + '%;background:' + fc(x.q) + '"></i></span></span>',
        [x.ch ? '<span class="mut">—</span>' : x.full ? '<span class="mut">0</span>' : '<b>' + Math.max(0, b.cap - b.pax) + '</b>', 'right'], [x.vans || '<span class="mut">—</span>', 'right'],
        x.ch ? pill('Charter', 'v') : x.over ? pill('Over', 'r') : x.full ? pill('Full', 'g') : x.low ? pill('Low load', 'a') : '']); };
    return card(strip) + ps.map(function(p){
      var L = all.filter(function(x){ return (x.b.pier || '—') === p; }).sort(function(a, c){ return String(a.b.dep).localeCompare(String(c.b.dep)) || c.b.pax - a.b.pax; }), s = sum(L);
      var hd = '<div class="bph">' + pierTag(p) + '<span><b>' + s.n + '</b> boat' + (s.n > 1 ? 's' : '') + ' · <b>' + s.jp + '</b> / ' + s.jc + ' join seats · <b style="font-size:15px;color:' + fc(s.q) + '">' + s.q + '%</b> · <b class="fr">' + s.free + '</b> free'
        + (s.cn ? ' · &#9875; charter <b>' + s.cn + '</b> boat' + (s.cn > 1 ? 's' : '') + ' ' + s.cp + ' pax' : '') + '</span><span class="bpp">' + (s.mv ? pill('Moved pier ' + s.mv, 'v') : '') + (s.low ? ' ' + pill('Low load ' + s.low, 'a') : '') + '</span></div>';
      return card(hd + '<div class="btc">' + table([['Dep', 62], ['Boat', 168], ['Programme'], ['Pax', 76, 'right'], ['Fill rate', 168], ['Free', 52, 'right'], ['Vans', 56, 'right'], ['', 96]], L.map(row).join('')) + '</div>');
    }).join('');
  }
  function pagePg(M){
    var R = routesOf(M).sort(function(a, c){ return c.pax - a.pax; }); if(!R.length) return card(empty('No programmes on this day'));
    return card(table([['Programme'], ['Pier', 130], ['Boats', 60, 'right'], ['Booking', 80, 'right'], ['Pax', 70, 'right'], ['Seats used', 230], ['Revenue', 110, 'right'], ['Per pax', 90, 'right']], R.map(function(r){
      return tr(['<span class="ag"><i style="background:' + r.color + '"></i><span><b>' + esc(r.name) + '</b>' + (r.split ? '<small>Adult ' + r.split.ad + ' · Child ' + r.split.chd + ' · Infant ' + r.split.inf + '</small>' : '') + '</span></span>', pierTag(r.pier), [r.nb || '<span class="mut">—</span>', 'right'], [r.n, 'right'], ['<b style="font-size:15px">' + r.pax + '</b>', 'right'],
        r.cap ? bar(r.q, r.q < 60 ? AMB : NAVY, 150) + ' <b>' + r.q + '%</b>' : dash(null), ['<b>' + B(r.rev) + '</b>', 'right'], [B(r.per), 'right']]); }).join('')));
  }
  function mini(title, sub, rows, tot){
    return card(ct(title, sub) + table([['', 0], ['', 60, 'right'], ['', 135]], rows.map(function(r){ return tr(['<b>' + r[0] + '</b>' + (r[3] ? ' ' + r[3] : ''), ['<b style="font-size:15px">' + dash(r[1]) + '</b>', 'right'], has(r[1]) ? bar(tot > 0 ? r[1] / tot * 100 : 0, r[2] || NAVY, 110) : '']); }).join('')));
  }
  function pagePx(M, legacy){
    var P = M.pax, ops = M.ops || {}, ml = ops.meals || null, lg = ops.langs || null, dc = M.docs || {};
    var lk = lg ? Object.keys(lg).filter(function(k){ return n(lg[k]) > 0; }).sort(function(a, c){ return lg[c] - lg[a]; }) : [];
    var LN = { EN: 'English', RU: 'Russian', DE: 'German', ES: 'Spanish', CN: 'Chinese', TH: 'Thai', FR: 'French', KR: 'Korean', JP: 'Japanese' };
    var mealMax = ml ? Math.max(1, n(ml.veg) + n(ml.vegan), n(ml.halal), n(ml.allergy)) * 1.6 : 1;
    var docTot = Object.keys(dc).reduce(function(s, k){ return s + n(dc[k]); }, 0);
    return '<div class="g2" style="margin-bottom:16px">' + mini('Passenger type', P.tot + ' pax', [['Adult', P.ad], ['Child', P.chd], ['Infant', P.inf], ['FOC', P.foc]], P.tot)
      + mini('Nationality', 'affects park fees', [['Foreign', P.fr], ['Thai', P.th, TEAL], ['Not specified', P.un, AMB, P.un ? pill('Follow up', 'a') : '']], P.tot) + '</div><div class="g3" style="margin-bottom:16px">'
      + (lk.length ? mini('Guide language', 'pax per language', lk.map(function(k){ return [esc(LN[k] || k), n(lg[k])]; }), P.tot) : card(ct('Guide language', 'pax per language') + empty(lg ? 'No guide language needed' : '—')))
      + mini('Special meals', 'for the kitchen', [['Vegetarian', ml ? n(ml.veg) : null], ['Vegan', ml ? n(ml.vegan) : null], ['Halal', ml ? n(ml.halal) : null], ['Food allergy', ml ? n(ml.allergy) : null, RED, ml && n(ml.allergy) ? pill('Confirm kitchen', 'sr') : '']], mealMax)
      + mini('Documents', M.bookings + ' bookings', [['Verified', n(dc.verified), GRN], ['To verify', n(dc.pending), AMB], ['Issue', n(dc.issue), RED, n(dc.issue) ? pill('Follow up', 'sr') : ''], ['Not uploaded', n(dc.nofiles), RED, n(dc.nofiles) ? pill('Follow up', 'sr') : '']].filter(function(r){ return r[0] !== 'Issue' || r[1]; }), docTot) + '</div>'
      + lastBlock(legacy, 'Passenger list');
  }
  /* the detailed table the legacy pane already draws (roster / van table): its last card, reused as is */
  function lastBlock(legacy, title){
    if(!legacy) return '';
    var k = legacy.lastIndexOf('<div class="eg p6">'); if(k < 0) return '';
    var blk = legacy.slice(k), tb = blk.indexOf('<div style="overflow-x:auto">'); if(tb < 0) return '';
    var end = blk.lastIndexOf('</div>');
    var body = blk.slice(tb, end);
    LEG.forEach(function(p){ body = body.split(p[0]).join(p[1]); });   // the legacy card's own Thai labels, in the page's English
    return '<div class="card dk-leg">' + ct(title, '') + body + '</div>';
  }
  function pageVn(M, F, legacy){
    var vn = M.vn, ops = M.ops || {}, z = ops.zones || null, ret = ops.ret || null, self = ops.self_arrive || null;
    if(!vn) return card(empty('No van data for this day'));
    var zs = z ? Object.keys(z).map(function(k){ return (z[k].name || k).toUpperCase() + ' ' + n(z[k].vans); }).join(' · ') : '';
    var per = F.perHead, tg = M.cfg.targetPerPax, overT = tg > 0 && per > tg;
    var bt = M.bt, byBoat = {}, loose = [];
    vn.order.forEach(function(id){ var v = vn.vans[id], b0 = (v.boats || [])[0]; if(b0 && bt && bt.boats[b0]){ (byBoat[b0] = byBoat[b0] || []).push(v); } else loose.push(v); });
    var vp = function(v){ var t = esc(v.name) + (hm(v.first) ? ' ' + hm(v.first) : '') + ' · ' + v.pax + '/' + v.cap; return pill(t, v.cap > 0 && v.pax > v.cap ? 'r' : ''); };
    var body = '';
    if(bt){
      var ps = []; bt.order.forEach(function(id){ var p = bt.boats[id].pier || '—'; if(byBoat[id] && ps.indexOf(p) < 0) ps.push(p); });
      ps.sort(function(a, c){ var o = ['tublamu', 'panwa', 'ranong']; return (o.indexOf(a) < 0 ? 9 : o.indexOf(a)) - (o.indexOf(c) < 0 ? 9 : o.indexOf(c)); });
      ps.forEach(function(p){
        var list = bt.order.map(function(id){ return bt.boats[id]; }).filter(function(b){ return (b.pier || '—') === p && byBoat[b.id]; }).sort(function(a, c){ return String(a.dep).localeCompare(String(c.dep)); });
        body += band(5, esc(PIER[p] || p), list.length + ' boats with vans');
        list.forEach(function(b){ var vs = byBoat[b.id].slice().sort(function(a, c){ return hm(a.first).localeCompare(hm(c.first)); });
          body += tr(['<b>' + esc(b.name) + '</b>', esc(hm(b.dep) || b.dep || '—'), ['<b>' + vs.length + '</b>', 'right'], [vs.reduce(function(s, v){ return s + v.pax; }, 0), 'right'], vs.map(vp).join(' ')]); });
      });
    }
    if(loose.length) body += band(5, 'Other vans', loose.length + ' vans') + tr(['<span class="mut">—</span>', '', ['<b>' + loose.length + '</b>', 'right'], [loose.reduce(function(s, v){ return s + v.pax; }, 0), 'right'], loose.map(vp).join(' ')]);
    return card(head({ title: 'Van Transfers', sub: esc(zs), nums: [[M.nVan, 'VANS'], [vn.pax, 'PAX'], [B(M.vanCost), M.vanEst ? 'COST (EST.)' : 'COST']],
        prog: { l: 'Van cost per pax', v: B(per) + (tg ? ' · target ' + B(tg) : ''), p: tg > 0 ? Math.min(100, per / tg * 50) : 0, c: overT ? RED : GRN, pills: [overT ? pill('Over target ' + (per / tg).toFixed(1) + 'x', 'sr') : '', M.vanNoRate ? pill('No rate set ' + M.vanNoRate, 'a') : '', self ? pill('Self-arrive ' + n(self.pax)) : ''] } })
      + (body ? table([['Boats', 190], ['Dep', 70], ['Vans', 60, 'right'], ['Pax on vans', 90, 'right'], ['Vans for this boat · first pickup · pax/seats']], body) : empty('No vans on this day')))
      + card(ct('Return trips', '') + table([['', 0], ['', 90, 'right'], ['', 140]],
          tr(['<b>Same drop-off</b>', ['<b>' + dash(ret ? n(ret.same) : null) + '</b>', 'right'], ret ? pill('Done', 'sg') : ''])
        + tr(['<b>Different drop-off · van arranged</b>', ['<b>' + dash(ret ? n(ret.arr) : null) + '</b>', 'right'], ret ? pill('Done', 'sg') : ''])
        + tr(['<b>Return van not arranged</b>', ['<b>' + vn.retTodo + '</b>', 'right'], vn.retTodo ? pill('Arrange', 'sr') : pill('None')])))
      + lastBlock(legacy, 'Van table · driver, plate, cost');
  }
  function pageAg(M){
    var ags = M.agents.slice().sort(function(a, c){ return n(c.revenue) - n(a.revenue); }); if(!ags.length) return card(empty('No agents on this day'));
    var mk = {}; M.mkts.forEach(function(m){ mk[m.id] = m.name; }); var amax = n(ags[0].revenue);
    return card(table([['Agent'], ['Market', 190], ['Payment', 100], ['Booking', 80, 'right'], ['Pax', 70, 'right'], ['', 170], ['Revenue', 110, 'right'], ['Documents', 130]], ags.map(function(a){
      var bad = 0; Object.keys(a.docs || {}).forEach(function(k){ if(k !== 'verified') bad += n(a.docs[k]); });
      return tr([agCell(a), esc(mk[a.market_id] || a.market_id || ''), esc(PAY[a.pay_type] || a.pay_type || ''), [n(a.bookings), 'right'], ['<b>' + n(a.pax) + '</b>', 'right'], bar(amax > 0 ? n(a.revenue) / amax * 100 : 0, NAVY, 150), ['<b>' + B(a.revenue) + '</b>', 'right'], bad ? pill('Pending ' + bad, 'r') : pill('Complete', 'g')]); }).join('')));
  }
  function pageFi(M){
    var base = Math.max(1, M.rev + M.extras), ch = M.pay || {}, keep = pct(M.net, base);
    var rows = [['Booking revenue', M.rev, NAVY, ''], ['On-site extras', M.extras, GRN, '+'], ['Van transfers', M.vanCost, RED, '−'], ['Longtail boats', M.ltCost, RED, '−']];
    var chs = [['Invoice · credit', n(ch.invoice)], ['Proforma', n(ch.proforma)], ['COT · pay on site', n(ch.cot)], ['Transfer', n(ch.transfer)], ['Other', n(ch.other)]].filter(function(r, i){ return i < 3 || r[1]; });
    return card(head({ title: B(M.net), sub: 'NET BEFORE BOAT COSTS', nums: [[K(M.rev), 'REVENUE'], [K(M.extras), 'EXTRAS'], [K(M.known), 'KNOWN COST']],
        prog: { l: 'Kept from revenue', v: Math.round(keep) + '%', p: keep, c: TEAL, pills: [pill('Before fuel, park fees, meals and crew')] } })
      + table([['Item'], ['', 340], ['Amount', 160, 'right']], rows.map(function(r){ return tr(['<b>' + r[0] + '</b>', bar(r[1] / base * 100, r[2], 320), ['<b>' + r[3] + B(r[1]) + '</b>', 'right']]); }).join('')
        + '<tr><td><b style="font-size:15px">Net</b></td><td>' + bar(M.net / base * 100, TEAL, 320) + '</td><td style="text-align:right"><b style="font-size:17px;color:' + TEAL + '">' + B(M.net) + '</b></td></tr>'))
      + '<div class="g2">' + card(ct('Payment channel', 'share of revenue') + table([['', 0], ['', 60, 'right'], ['', 190], ['', 110, 'right']], chs.map(function(r){ return tr(['<b>' + r[0] + '</b>', [Math.round(pct(r[1], M.rev)) + '%', 'right'], bar(pct(r[1], M.rev), NAVY, 160), ['<b>' + B(r[1]) + '</b>', 'right']]); }).join('')))
      + card(ct('On-site collection', 'COT') + table([['', 0], ['', 130, 'right'], ['', 130]],
          tr(['<b>Collected</b>', ['<b>' + B(M.got) + '</b>', 'right'], pill('Done', 'sg')])
        + tr(['<b>Outstanding</b>', ['<b>' + B(M.due) + '</b>', 'right'], M.due > 0 ? pill('Follow up', 'sr') : pill('None')])
        + tr(['<b>Awaiting slip</b>', ['<b>' + M.noSlip + '</b>', 'right'], M.noSlip ? pill('Follow up', 'sr') : pill('None')]))) + '</div>';
  }
  function pageTr(M, T){
    var pts = (T && T.pts) || []; if(!pts.length) return card(empty('No trend data for this day'));
    var mx = pts.reduce(function(a, p){ return Math.max(a, n(p.tot)); }, 0), sum = pts.reduce(function(a, p){ return a + n(p.tot); }, 0), peak = pts.slice().sort(function(a, c){ return n(c.tot) - n(a.tot); })[0];
    var dn = function(p){ var d = new Date(p.date + 'T12:00:00'); return isNaN(d) ? ['', ''] : [d.getDate(), d.toLocaleDateString('en-GB', { weekday: 'short' })]; };
    var pk = dn(peak), booked = (window._drTrendMode === 'booked');
    return card(head({ title: pts.length + ' days', sub: booked ? 'BY BOOKING DATE' : 'BY TRAVEL DATE', nums: [[M.pax.tot, 'THIS DAY'], [Math.round(sum / pts.length), 'AVERAGE'], [n(peak.tot), 'PEAK · ' + pk[0] + ' ' + String(pk[1]).toUpperCase()]],
        prog: { l: 'This day vs peak', v: Math.round(pct(M.pax.tot, n(peak.tot))) + '%', p: pct(M.pax.tot, n(peak.tot)), c: NAVY, pills: [] } })
      + '<div style="padding:26px 0 0"><div class="cols">' + pts.map(function(p){ return '<div class="' + (p.today ? 'now' : '') + '" title="' + esc(p.date) + ' · ' + n(p.tot) + ' pax">' + n(p.tot) + '<i style="height:' + (mx > 0 ? n(p.tot) / mx * 210 : 0) + 'px"></i></div>'; }).join('')
      + '</div><div class="colx">' + pts.map(function(p){ var x = dn(p); return '<span class="' + (p.today ? 'now' : '') + '">' + x[0] + '<br>' + x[1] + '</span>'; }).join('') + '</div></div>');
  }

  /* §drScope · these rules used to start with a bare .dk, and this <style> stays in the page after the report is left, so they also hit other things with class dk (Users & Access popup: + เพิ่มผู้ใช้ / ✕ stacked in a bordered column; Boat Operation ⚓). :where(.dr-wrap) keeps them on the report (and the Fleet deck, which is .dr-wrap too) without changing their weight. */
  function css(){ return ".dk:where(.dr-wrap) b{font-weight:800}.dk:where(.dr-wrap) .top{display:flex;align-items:center;gap:9px;margin-bottom:12px}.dk:where(.dr-wrap) .dbar{flex:1;display:flex;align-items:center;gap:9px}.dk:where(.dr-wrap) .arw{width:27px;height:27px;border:1px solid rgba(0,0,0,.13);background:#fff;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;color:#7d7a74}.dk:where(.dr-wrap) .dnum{font-size:32px;font-weight:800;letter-spacing:-1px;color:#000F4C;line-height:1;min-width:43px;text-align:center}.dk:where(.dr-wrap) .dwk{display:block;font-size:15px;font-weight:800;line-height:1.05}.dk:where(.dr-wrap) .dmo{display:block;font-size:9px;font-weight:800;letter-spacing:.13em;color:#8d8880}.dk:where(.dr-wrap) .today{padding:5px 13px;font-size:11px;font-weight:700;background:#000F4C;color:#fff;border-radius:999px}.dk:where(.dr-wrap) .mid{text-align:center}.dk:where(.dr-wrap) .mid span{display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#8d8880}.dk:where(.dr-wrap) .mid b{display:block;font-size:20px;letter-spacing:.46em;padding-left:.46em;color:#000F4C}.dk:where(.dr-wrap) .mid b:after{content:\"\";display:block;height:2px;width:46%;margin:5px auto 0;background:#00BCDF;border-radius:2px}.dk:where(.dr-wrap) .chips{flex:1;display:flex;justify-content:flex-end;gap:8px}.dk:where(.dr-wrap) .chip{height:26px;padding:0 12px;border-radius:13px;display:inline-flex;align-items:center;gap:6px;font-size:11.5px;background:#fff;color:#3C3B37;border:1px solid #DFE3E9;white-space:nowrap}.dk:where(.dr-wrap) .chip.g{background:#D8F4E8;color:#0C6B47;border-color:transparent}.dk:where(.dr-wrap) .chip.r{background:#FBE0DD;color:#A8362B;border-color:transparent}.dk:where(.dr-wrap) .chip.nv{background:#000F4C;color:#fff;border-color:#000F4C;font-weight:700}.dk:where(.dr-wrap) .two{display:flex;gap:16px;align-items:flex-start}.dk:where(.dr-wrap) .det{flex:1;min-width:0}.dk:where(.dr-wrap) .list{flex:none;width:284px;background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -8px rgba(0,15,76,.18);padding:8px}.dk:where(.dr-wrap) .lih{display:flex;justify-content:space-between;padding:2px 4px 8px;font-size:10px;font-weight:800;letter-spacing:.1em;color:#8d8880}.dk:where(.dr-wrap) .lih b{color:#000F4C;font-size:12px;letter-spacing:0}.dk:where(.dr-wrap) .lipg{height:5px;border-radius:3px;background:#EDF0F4;margin:0 4px 6px;overflow:hidden}.dk:where(.dr-wrap) .lipg i{display:block;height:100%;background:#18A66A}.dk:where(.dr-wrap) .lib{display:flex;align-items:baseline;gap:7px;background:#000F4C;color:#fff;border-radius:8px;padding:6px 11px;margin:10px 0 6px;font-size:12px;font-weight:800;letter-spacing:.12em}.dk:where(.dr-wrap) .lib.b{background:#00BCDF;color:#000F4C}.dk:where(.dr-wrap) .lib i{font-style:normal;margin-left:auto;font-size:10.5px;font-weight:600;letter-spacing:0;opacity:.8}.dk:where(.dr-wrap) .li{display:flex;align-items:stretch;border:1px solid #E3E8EF;background:#fff;border-radius:10px;margin-bottom:5px;overflow:hidden}.dk:where(.dr-wrap) .li.on{border-color:#000F4C;box-shadow:0 0 0 1px #000F4C,0 6px 16px -8px rgba(0,15,76,.45);background:#F3F6FB}.dk:where(.dr-wrap) .li u{width:5px;flex:none}.dk:where(.dr-wrap) .li div{flex:1;padding:8px 10px;min-width:0}.dk:where(.dr-wrap) .li b{display:block;font-size:13px;color:#000F4C}.dk:where(.dr-wrap) .li small{display:block;font-size:11px;color:#8A91A3;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk:where(.dr-wrap) .li em{font-style:normal;align-self:center;margin-right:9px;font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 8px;background:#D8F4E8;color:#0C6B47}.dk:where(.dr-wrap) .li em.r{background:#FBE0DD;color:#A8362B}.dk:where(.dr-wrap) .li em.a{background:#FDEBD3;color:#9A5B00}.dk:where(.dr-wrap) .card{background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2);overflow:hidden;margin-bottom:16px}.dk:where(.dr-wrap) .hd{display:flex;align-items:stretch;border-bottom:1px solid #E3E8EF}.dk:where(.dr-wrap) .blk{width:210px;padding:16px 18px;display:flex;flex-direction:column;justify-content:center}.dk:where(.dr-wrap) .blk b{font-size:19px;line-height:1.2}.dk:where(.dr-wrap) .blk span{font-size:10.5px;font-weight:800;letter-spacing:.1em;opacity:.8;margin-top:3px}.dk:where(.dr-wrap) .nm{padding:14px 18px;border-right:1px solid #EEF1F6;text-align:center;display:flex;flex-direction:column;justify-content:center;min-width:92px}.dk:where(.dr-wrap) .nm b{font-size:27px;color:#000F4C;line-height:1.1;font-variant-numeric:tabular-nums}.dk:where(.dr-wrap) .nm span{font-size:9.5px;font-weight:800;letter-spacing:.12em;color:#8A91A3;margin-top:3px}.dk:where(.dr-wrap) .nm.hero{min-width:170px;padding:14px 26px}.dk:where(.dr-wrap) .nm.hero b{color:#00A9CC;font-size:42px}.dk:where(.dr-wrap) .nm.hero span{color:#000F4C}.dk:where(.dr-wrap) .nm.op b{font-size:26px;color:#000F4C}.dk:where(.dr-wrap) .nm.mo b{color:#0C8A5B;font-size:26px}.dk:where(.dr-wrap) .nm.mo b small{font-size:15px;font-weight:700;opacity:.8;margin:0 1px}.dk:where(.dr-wrap) .pg{flex:1;padding:16px 22px;display:flex;flex-direction:column;justify-content:center;gap:8px;min-width:0}.dk:where(.dr-wrap) .pgt{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#5B6478}.dk:where(.dr-wrap) .pgt b{color:#000F4C;font-size:15px}.dk:where(.dr-wrap) .pg .bar{width:100%;height:6px}.dk:where(.dr-wrap) .rt{padding:14px 18px;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;gap:7px;border-left:1px solid #EEF1F6}.dk:where(.dr-wrap) .btn{padding:7px 16px;border-radius:9px;font-size:12px;font-weight:700;background:#1583C9;color:#fff}.dk:where(.dr-wrap) .btn.o{background:#fff;color:#1583C9;border:1px solid #CBD5E1}.dk:where(.dr-wrap) .bar{display:inline-block;height:8px;background:#E9EDF3;border-radius:6px;overflow:hidden;vertical-align:middle}.dk:where(.dr-wrap) .bar i{display:block;height:100%;border-radius:6px}.dk:where(.dr-wrap) .pill{display:inline-block;padding:3px 11px;border-radius:999px;font-size:11px;font-weight:700;background:#EEF1F6;color:#5B6478;white-space:nowrap}.dk:where(.dr-wrap) .pill.g{background:#0F6E56;color:#fff}.dk:where(.dr-wrap) .pill.r{background:#C7401F;color:#fff}.dk:where(.dr-wrap) .pill.a{background:#FDEBD3;color:#9A5B00}.dk:where(.dr-wrap) .pill.v{background:#E7E5FB;color:#4B3FB0}.dk:where(.dr-wrap) .pill.sr{background:#FBE0DD;color:#A8362B}.dk:where(.dr-wrap) .pill.sg{background:#D8F4E8;color:#0C6B47}.dk:where(.dr-wrap) .t{width:100%;border-collapse:collapse}.dk:where(.dr-wrap) .t th{font-size:10px;font-weight:800;letter-spacing:.1em;color:#6B7285;text-transform:uppercase;text-align:left;padding:11px 14px;background:#F3F5F9;border-bottom:2px solid #000F4C}.dk:where(.dr-wrap) .t td{padding:11px 14px;border-bottom:1px solid #EEF1F6;vertical-align:middle;font-variant-numeric:tabular-nums}.dk:where(.dr-wrap) .t tr:last-child td{border-bottom:none}.dk:where(.dr-wrap) .t td small{display:block;font-size:11px;color:#8A91A3;margin-top:1px}.dk:where(.dr-wrap) .t td b{color:#000F4C}.dk:where(.dr-wrap) .band td{background:#E3F1F6;color:#0E7C9A;font-size:13px;padding:9px 14px;border-left:4px solid #0E7C9A}.dk:where(.dr-wrap) .band td b{color:#0E7C9A;font-size:14px}.dk:where(.dr-wrap) .ptag{display:inline-block;padding:3px 11px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:.08em}.dk:where(.dr-wrap) .g2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dk:where(.dr-wrap) .g3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:16px}.dk:where(.dr-wrap) .g2 .card,.dk:where(.dr-wrap) .g3 .card{margin-bottom:0}.dk:where(.dr-wrap) .ct{padding:13px 16px;font-size:14px;font-weight:800;color:#000F4C;border-bottom:1px solid #E3E8EF;display:flex;justify-content:space-between;align-items:center}.dk:where(.dr-wrap) .ct span{font-size:11.5px;font-weight:600;color:#8A91A3}.dk:where(.dr-wrap) .mut{color:#8A91A3}.dk:where(.dr-wrap) .ag{display:flex;align-items:center;gap:10px}.dk:where(.dr-wrap) .ag i{display:block;width:5px;height:24px;border-radius:3px;flex:none;box-shadow:inset 0 0 0 1px rgba(0,15,76,.12)}.dk:where(.dr-wrap) .lgd{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.dk:where(.dr-wrap) .rch{display:flex;align-items:flex-end;gap:22px;height:240px;padding:0 30px;border-bottom:1px solid #C9D2DF;margin-top:6px}.dk:where(.dr-wrap) .rc1{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.dk:where(.dr-wrap) .rc1 b{font-size:17px;color:#000F4C;margin-bottom:5px}.dk:where(.dr-wrap) .rc1 i{display:block;width:100%;max-width:74px;border-radius:5px 5px 0 0}.dk:where(.dr-wrap) .rcx{display:flex;gap:22px;padding:9px 30px 20px}.dk:where(.dr-wrap) .rcx span{flex:1;text-align:center;min-width:0}.dk:where(.dr-wrap) .rcx b{display:block;font-size:12px;color:#000F4C;line-height:1.3;font-weight:700}.dk:where(.dr-wrap) .rcx small{display:block;font-size:10.5px;color:#8A91A3;margin-top:3px}.dk:where(.dr-wrap) .fin{display:flex;gap:26px;padding:14px 22px 6px}.dk:where(.dr-wrap) .fg{min-width:0}.dk:where(.dr-wrap) .fg+.fg{border-left:1px dashed #C9D2DF;padding-left:26px}.dk:where(.dr-wrap) .fh{display:flex;align-items:center;gap:10px;font-size:12px;color:#5B6478;margin-bottom:6px}.dk:where(.dr-wrap) .fh b{color:#000F4C}.dk:where(.dr-wrap) .cC{display:flex;align-items:flex-end;gap:14px;height:255px;padding:0 6px;border-bottom:1px solid #C9D2DF}.dk:where(.dr-wrap) .cC div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.dk:where(.dr-wrap) .cC b{font-size:17px;color:#000F4C;margin-bottom:4px}.dk:where(.dr-wrap) .cC u{display:flex;flex-direction:column;justify-content:flex-end;width:34px;background:#E9EDF3;border-radius:17px;overflow:hidden;text-decoration:none}.dk:where(.dr-wrap) .cC u i{display:block;width:100%;border-radius:17px}.dk:where(.dr-wrap) .cC em{font-style:normal;font-size:11px;color:#8A91A3;margin:4px 0 6px}.dk:where(.dr-wrap) .xA{display:flex;gap:14px;padding:9px 6px 14px}.dk:where(.dr-wrap) .xA span{flex:1;text-align:center;font-size:11.5px;font-weight:700;color:#000F4C;line-height:1.3;min-width:0}.dk:where(.dr-wrap) .xA span i{display:block;width:18px;height:4px;border-radius:2px;margin:0 auto 5px}.dk:where(.dr-wrap) .pb{padding:22px 24px}.dk:where(.dr-wrap) .pbt{font-size:11px;font-weight:800;letter-spacing:.1em;color:#8A91A3;margin-bottom:12px}.dk:where(.dr-wrap) .pbt b{font-size:30px;color:#000F4C;letter-spacing:0;margin-right:4px}.dk:where(.dr-wrap) .pbar{display:flex;gap:3px;height:44px;margin-bottom:12px}.dk:where(.dr-wrap) .pbar i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px;font-weight:800;color:#fff;border-radius:6px;min-width:6px}.dk:where(.dr-wrap) .dn{display:flex;align-items:center;gap:26px;padding:22px 24px}.dk:where(.dr-wrap) .dlg{flex:1;min-width:0}.dk:where(.dr-wrap) .dlg div{display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #EEF1F6}.dk:where(.dr-wrap) .dlg div:last-child{border:none}.dk:where(.dr-wrap) .dlg u{width:11px;height:11px;border-radius:3px;flex:none}.dk:where(.dr-wrap) .dlg span{flex:1;min-width:0}.dk:where(.dr-wrap) .dlg b{font-size:13px;color:#000F4C}.dk:where(.dr-wrap) .dlg small{display:block;font-size:10.5px;color:#8A91A3}.dk:where(.dr-wrap) .dlg em{font-style:normal;font-weight:800;color:#000F4C;width:38px;text-align:right;font-variant-numeric:tabular-nums}.dk:where(.dr-wrap) .dlg em.p{font-weight:600;color:#5B6478}.dk:where(.dr-wrap) .dlg em.r{font-weight:600;color:#5B6478;width:70px}.dk:where(.dr-wrap) .cols{display:flex;align-items:flex-end;gap:14px;height:260px;border-bottom:1px solid #C9D2DF;padding:0 26px}.dk:where(.dr-wrap) .cols div{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;font-size:13px;font-weight:700;color:#5B6478}.dk:where(.dr-wrap) .cols i{display:block;width:100%;border-radius:5px 5px 0 0;background:#C9D4EC;margin-top:5px}.dk:where(.dr-wrap) .cols .now i{background:#000F4C}.dk:where(.dr-wrap) .cols .now{color:#000F4C;font-weight:800}.dk:where(.dr-wrap) .colx{display:flex;gap:14px;font-size:12px;color:#8A91A3;padding:7px 26px 18px}.dk:where(.dr-wrap) .colx span{flex:1;text-align:center}.dk:where(.dr-wrap) .colx .now{color:#000F4C;font-weight:800}#view-dailyreport{background:#F6F8FB}.dk:where(.dr-wrap){font-family:Inter,system-ui,sans-serif;color:#1F2A44;font-size:13px;background:#F6F8FB;padding:6px 4px 30px;max-width:none}.dk:where(.dr-wrap) *{box-sizing:border-box}.dk:where(.dr-wrap) button{font-family:inherit;cursor:pointer}.dk:where(.dr-wrap) button.arw{padding:0;font-size:14px}.dk:where(.dr-wrap) button.today{border:none}.dk:where(.dr-wrap) button.chip{font-family:inherit}.dk:where(.dr-wrap) button.chip:hover{border-color:#000F4C}.dk:where(.dr-wrap) .dgrp{display:inline-block}.dk:where(.dr-wrap) .dmo{position:relative;cursor:pointer}.dk:where(.dr-wrap) .dmo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.dk:where(.dr-wrap) button.li{width:100%;text-align:left;padding:0;font-family:inherit;cursor:pointer;transition:transform .12s}.dk:where(.dr-wrap) button.li:hover{transform:translateX(2px);border-color:#C9D2DF}.dk:where(.dr-wrap) .list{position:sticky;top:8px}.dk:where(.dr-wrap) .li em{white-space:nowrap}.dk:where(.dr-wrap) .dk-empty{padding:34px 16px;text-align:center;color:#8A91A3;font-size:13px}.dk:where(.dr-wrap) .t td small{white-space:normal}.dk:where(.dr-wrap) .ag span b+small{display:block}.dk:where(.dr-wrap) .dk-leg .dr-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.dk:where(.dr-wrap) .dk-leg .dr-tbl th{font-size:10px;font-weight:800;letter-spacing:.1em;color:#6B7285;text-transform:uppercase;text-align:left;padding:11px 12px;background:#F3F5F9;border-bottom:2px solid #000F4C;white-space:nowrap}.dk:where(.dr-wrap) .dk-leg .dr-tbl td{padding:9px 12px;border-bottom:1px solid #EEF1F6;vertical-align:middle}.dk:where(.dr-wrap) .dk-leg .dr-tbl th.c,.dk:where(.dr-wrap) .dk-leg .dr-tbl td.c{text-align:center}.dk:where(.dr-wrap) .dk-leg .dr-tbl th.r,.dk:where(.dr-wrap) .dk-leg .dr-tbl td.r{text-align:right}.dk:where(.dr-wrap) .dk-leg .dr-sum{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:12px 16px;border-top:1px solid #E3E8EF;font-size:12px;color:#5B6478;background:#F8FAFC}.dk:where(.dr-wrap) .dk-leg .dr-sum .l{display:flex;gap:14px;flex-wrap:wrap}.dk:where(.dr-wrap) .dk-leg .dr-sum b{color:#000F4C}.dk:where(.dr-wrap) .card{padding:0}.dk:where(.dr-wrap) .top{margin:0 0 12px;padding:0;position:static;height:auto;background:none;border:none;box-shadow:none}.dk:where(.dr-wrap) .chips{padding-right:46px;flex-wrap:wrap;row-gap:6px}.dk:where(.dr-wrap) .mid{flex:none}.dk:where(.dr-wrap) .dbar{flex:1 1 0;min-width:0}.dk:where(.dr-wrap) .chips{flex:1 1 0;min-width:0}.dk:where(.dr-wrap) .pgt{flex-wrap:wrap;row-gap:4px}.dk:where(.dr-wrap) .ptag{white-space:nowrap}.dk:where(.dr-wrap) .fh span{white-space:nowrap}.dk:where(.dr-wrap) .fh{flex-wrap:wrap}.dk:where(.dr-wrap) .pgt{gap:10px}.dk:where(.dr-wrap) .pgt>span:first-child{white-space:nowrap}.dk:where(.dr-wrap) .t{margin:0}.dk:where(.dr-wrap) .list{padding:8px}.dk:where(.dr-wrap) .hd{margin:0;padding:0}.dk:where(.dr-wrap) .pill{line-height:1.5}@media (max-width:1100px){.dk:where(.dr-wrap) .two{display:block}.dk:where(.dr-wrap) .list{position:static;width:auto;margin-bottom:12px}.dk:where(.dr-wrap) .g2,.dk:where(.dr-wrap) .g3{grid-template-columns:1fr}.dk:where(.dr-wrap) .hd{flex-wrap:wrap}.dk:where(.dr-wrap) .fin{display:block}.dk:where(.dr-wrap) .fg+.fg{border-left:none;padding-left:0;margin-top:14px}.dk:where(.dr-wrap) .top{flex-wrap:wrap}}#dailyreport-host .dr-wrap.dk{max-width:none;margin:0;display:block}.dk:where(.dr-wrap) .fin{align-items:stretch}.dk:where(.dr-wrap) .fg{display:flex;flex-direction:column}.dk:where(.dr-wrap) .fh{flex:1 0 auto;align-content:flex-start}.dk:where(.dr-wrap)[data-dr-deck=ov] .ag b{white-space:nowrap}.dk:where(.dr-wrap) .top.rc-chrome{position:sticky;top:var(--rc-top,6px);z-index:40;background:#F6F8FB;padding:calc(var(--rc-pull,0px) + var(--dk-pull,22px) + 10px) calc(var(--rc-side,0px) + 4px) 12px;margin:calc(var(--rc-pull,0px) * -1 - var(--dk-pull,22px) - 6px) calc(var(--rc-side,0px) * -1 - 4px) 0}.dk:where(.dr-wrap) .top.rc-chrome::before{content:\"\";position:absolute;left:0;right:0;bottom:100%;height:var(--rc-top,6px);background:var(--rc-gap,#F6F8FB);pointer-events:none}.dk:where(.dr-wrap) .list{top:var(--rc-hd,96px);max-height:calc(100vh - var(--rc-hd,96px) - 16px);overflow-y:auto}.dk:where(.dr-wrap) .fg{min-width:150px}.dk:where(.dr-wrap) .cC{height:calc(var(--cap,190px) + 95px)}.dk:where(.dr-wrap) .det.wait{opacity:.45;pointer-events:none;transition:opacity .12s}.dk:where(.dr-wrap)[data-dr-deck=ov] .card{margin-bottom:12px}.dk:where(.dr-wrap)[data-dr-deck=ov] .g2{gap:12px}.dk:where(.dr-wrap)[data-dr-deck=ov] .g2 .card{margin-bottom:0}.dk:where(.dr-wrap)[data-dr-deck=ov] .nm{padding:8px 16px}.dk:where(.dr-wrap)[data-dr-deck=ov] .nm.hero{padding:8px 24px}.dk:where(.dr-wrap)[data-dr-deck=ov] .nm.hero b{font-size:36px}.dk:where(.dr-wrap)[data-dr-deck=ov] .pg{padding:8px 22px}.dk:where(.dr-wrap)[data-dr-deck=ov] .ct{padding:9px 16px}.dk:where(.dr-wrap)[data-dr-deck=ov] .fin{padding:6px 22px 0}.dk:where(.dr-wrap)[data-dr-deck=ov] .xA{padding:7px 6px 8px}.dk:where(.dr-wrap)[data-dr-deck=ov] .pb{padding:10px 20px 8px}.dk:where(.dr-wrap)[data-dr-deck=ov] .pbt{margin-bottom:6px}.dk:where(.dr-wrap)[data-dr-deck=ov] .pbt b{font-size:24px}.dk:where(.dr-wrap)[data-dr-deck=ov] .pbar{height:28px;margin-bottom:4px}.dk:where(.dr-wrap)[data-dr-deck=ov] .dlg div{padding:5px 0}.dk:where(.dr-wrap)[data-dr-deck=ov] .t th{padding:7px 14px}.dk:where(.dr-wrap)[data-dr-deck=ov] .t td{padding:5px 14px}.dk:where(.dr-wrap)[data-dr-deck=ov] .ag i{height:18px}.dk:where(.dr-wrap)[data-dr-deck=ov] .pg{flex:1 1 200px;min-width:200px}.dk:where(.dr-wrap)[data-dr-deck=ov] .xA span{font-size:11px;line-height:1.25}.dk:where(.dr-wrap)[data-dr-deck=ov] .g2 .card{display:flex;flex-direction:column;max-height:var(--bh,none)}.dk:where(.dr-wrap)[data-dr-deck=ov] .g2 .ct{flex:none}.dk:where(.dr-wrap)[data-dr-deck=ov] .sc{flex:1;min-height:0;overflow-y:auto}.dk:where(.dr-wrap)[data-dr-deck=ov] .sc .t th{position:sticky;top:0;z-index:1}.dk:where(.dr-wrap)[data-dr-deck=ov]{padding-bottom:6px}#view-dailyreport:has(.dk:where(.dr-wrap)[data-dr-deck=ov]){padding-bottom:0}#dailyreport-host:has(.dk:where(.dr-wrap)[data-dr-deck=ov]){padding-bottom:0}.dk:where(.dr-wrap)[data-dr-deck=ov] .g2 .card{margin-bottom:0}.dk:where(.dr-wrap) .cC u.chr{margin-bottom:3px;background:repeating-linear-gradient(135deg,var(--c) 0 5px,rgba(255,255,255,.55) 5px 8px),var(--c)}.dk:where(.dr-wrap) .cC em.chn{margin:-4px 0 6px;font-size:10.5px;font-weight:700;color:#000F4C;white-space:nowrap}.dk:where(.dr-wrap) .hd{flex-wrap:wrap}.dk:where(.dr-wrap) .pg{flex:1 1 280px;min-width:280px}.dk:where(.dr-wrap) .fh{flex-wrap:wrap;row-gap:4px}.dk:where(.dr-wrap)[data-dr-deck=bt] .nm b small{font-size:14px;font-weight:700;color:#8A91A3;margin-left:2px}.dk:where(.dr-wrap) .nm.wn b{color:#B7791F;font-size:26px}.dk:where(.dr-wrap)[data-dr-deck=bt] .card{margin-bottom:12px}.dk:where(.dr-wrap)[data-dr-deck=bt] .nm{padding:9px 18px}.dk:where(.dr-wrap)[data-dr-deck=bt] .nm.hero{min-width:120px}.dk:where(.dr-wrap)[data-dr-deck=bt] .nm.hero b{font-size:36px}.dk:where(.dr-wrap)[data-dr-deck=bt] .pg{padding:9px 22px}.dk:where(.dr-wrap) .bph{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:11px 16px;font-size:12.5px;color:#5B6478;border-bottom:1px solid #EEF1F6}.dk:where(.dr-wrap) .bph b{color:#000F4C}.dk:where(.dr-wrap) .bph b.fr{color:#0C8A5B}.dk:where(.dr-wrap) .bph .bpp{margin-left:auto}.dk:where(.dr-wrap) .bxg{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:10px;padding:12px 14px 14px}.dk:where(.dr-wrap) .bx{border:1px solid #E3E8EF;border-top:3px solid var(--c);border-radius:10px;background:#fff;padding:9px 12px 9px;min-width:0}.dk:where(.dr-wrap) .bxh{display:flex;justify-content:space-between;align-items:center}.dk:where(.dr-wrap) .bxh b{font-size:13px;color:#5B6478;font-variant-numeric:tabular-nums}.dk:where(.dr-wrap) .bxh em{font-style:normal;font-size:10px;font-weight:800;border-radius:999px;padding:1px 8px}.dk:where(.dr-wrap) .bxh em.g{background:#0F6E56;color:#fff}.dk:where(.dr-wrap) .bxh em.a{background:#FDEBD3;color:#9A5B00}.dk:where(.dr-wrap) .bxh em.r{background:#C7401F;color:#fff}.dk:where(.dr-wrap) .bxh em.c{background:#fff;color:#000F4C;box-shadow:inset 0 0 0 1.5px #000F4C}.dk:where(.dr-wrap) .bxn{font-size:15px;font-weight:800;color:#000F4C;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dk:where(.dr-wrap) .bxp{font-size:11px;color:#5B6478;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}.dk:where(.dr-wrap) .bxp i{display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--c);margin-right:5px}.dk:where(.dr-wrap) .bxs{display:flex;align-items:baseline;margin-top:7px}.dk:where(.dr-wrap) .bxs>b{font-size:24px;color:#00A9CC;line-height:1;font-variant-numeric:tabular-nums}.dk:where(.dr-wrap) .bxs>b.a{color:#B7791F}.dk:where(.dr-wrap) .bxs>b.r{color:#C7401F}.dk:where(.dr-wrap) .bxs span{font-size:12px;color:#8A91A3;margin-left:3px}.dk:where(.dr-wrap) .bxs u{margin-left:auto;text-decoration:none;font-size:11px;color:#8A91A3}.dk:where(.dr-wrap) .bxs u b{color:#0C8A5B;font-size:13px}.dk:where(.dr-wrap) .bxb{height:6px;border-radius:4px;background:#E9EDF3;overflow:hidden;margin-top:6px}.dk:where(.dr-wrap) .bxb i{display:block;height:100%;border-radius:4px}.dk:where(.dr-wrap) .chr .bxb i,.dk:where(.dr-wrap) .bxb.chr i{background:repeating-linear-gradient(135deg,var(--c) 0 5px,rgba(255,255,255,.55) 5px 8px),var(--c)}.dk:where(.dr-wrap) .bxf{display:flex;justify-content:space-between;gap:8px;font-size:10.5px;color:#8A91A3;margin-top:6px;white-space:nowrap;overflow:hidden}.dk:where(.dr-wrap) .bxf span:first-child{overflow:hidden;text-overflow:ellipsis}.dk:where(.dr-wrap) .fq{display:flex;align-items:center;gap:10px}.dk:where(.dr-wrap) .fq>b{flex:none;width:52px;text-align:right;font-size:17px;font-variant-numeric:tabular-nums}.dk:where(.dr-wrap) .pc{font-style:normal;font-size:.62em;font-weight:700;margin-left:1px}.dk:where(.dr-wrap)[data-dr-deck=bt] .pg{flex:1 1 190px;min-width:190px;padding:9px 16px}.dk:where(.dr-wrap)[data-dr-deck=bt] .pgt{font-size:11.5px}.dk:where(.dr-wrap)[data-dr-deck=bt] .nm{padding:9px 13px;min-width:0}.dk:where(.dr-wrap)[data-dr-deck=bt] .nm.hero{padding:9px 18px}.dk:where(.dr-wrap) .fq .bxb{flex:1;margin-top:0;height:8px}.dk:where(.dr-wrap) .fql{display:flex;gap:12px;font-size:10.5px;color:#8A91A3}.dk:where(.dr-wrap) .fql i{display:inline-block;width:14px;height:6px;border-radius:3px;margin-right:4px}.dk:where(.dr-wrap)[data-dr-deck=bt] .pg{gap:5px}.dk:where(.dr-wrap) .pdot{display:inline-block;width:5px;height:16px;border-radius:3px;margin-right:8px;vertical-align:-3px;box-shadow:inset 0 0 0 1px rgba(0,15,76,.12)}.dk:where(.dr-wrap) .pgc{display:flex;align-items:center;min-width:0}.dk:where(.dr-wrap) .pgc>span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis}.dk:where(.dr-wrap) .chc{flex:none;display:inline-block;margin-left:6px;padding:0 7px;border-radius:999px;font-size:10.5px;font-weight:800;color:#4B3FB0;background:#E7E5FB;vertical-align:1px}.dk:where(.dr-wrap) .btc .t th{padding:7px 12px}.dk:where(.dr-wrap) .btc .t td{padding:3px 12px;white-space:nowrap;line-height:1.25}.dk:where(.dr-wrap) .btc .pill{padding:1px 10px}.dk:where(.dr-wrap) .btc .ag i{height:18px}.dk:where(.dr-wrap) .btc .t{table-layout:fixed}.dk:where(.dr-wrap) .btc .t td{overflow:hidden;text-overflow:ellipsis}.dk:where(.dr-wrap) .btc .ag{min-width:0}.dk:where(.dr-wrap) .btc .ag>span{overflow:hidden;text-overflow:ellipsis}@media (max-width:1100px){.dk:where(.dr-wrap) .list{max-height:none;overflow:visible}.dk:where(.dr-wrap) .top.rc-chrome{position:static}}@media print{.dk:where(.dr-wrap) .top.rc-chrome{position:static}.dk:where(.dr-wrap) .list{max-height:none}}@media print{.dk:where(.dr-wrap) .list{display:none}.dk:where(.dr-wrap) .card{box-shadow:none;break-inside:avoid}}body.dr-printing .dk:where(.dr-wrap) .list{display:none}"; }
  function shell(date, tab, chips, sideHtml, body){
    return '<style id="dr-style">' + (typeof window.drCSS === 'function' ? window.drCSS() : '') + css() + '</style>'
      + '<div class="dr-wrap dk" data-ops-dr="1" data-dr-deck="' + tab + '">' + top(date, chips) + '<div class="two">' + sideHtml + '<div class="det">' + body + '</div></div></div><div id="dr-mail-host"></div>';
  }
  /* error / empty frame: the same header and list, no figures */
  function frame(date, tab, pane){ return shell(date, tab, '', side(tab, null, null), '<div class="card">' + pane + '</div>'); }
  function html(date, tab, M, x, legacy){
    M._chr = {}; ((x && x.dep) || []).forEach(function(d){ if(d && d.chartered) M._chr[d.boat_id + '|' + d.route_id] = { agent: d.charter_agent || '' }; });
    var F = facts(M), ops = M.ops || {};
    var at = F.attn.length ? '<span class="chip r" title="' + esc(F.attn.join('\n')) + '">&#9888; Attention<b>' + F.attn.length + '</b></span>' : '';
    /* the header keeps one chip: what needs a look on this topic (the figures are in the page and the left list) */
    var warn = function(l, v){ return '<span class="chip r">&#9888; ' + l + '<b>' + v + '</b></span>'; };
    var chips = { ov: at,
      bt: F.low ? warn('Low load', F.low) : '',
      pg: '',
      px: F.allergy ? warn('Food allergy', F.allergy) : '',
      vn: F.over.length ? warn('Over capacity', F.over.length) : '',
      ag: F.docs ? warn('Docs pending', F.docs) : '',
      fi: '<span class="chip ' + (M.due > 0 ? 'r' : 'g') + '">Outstanding<b>' + B(M.due) + '</b></span>',
      tr: '' };
    var body = tab === 'bt' ? pageBt(M) : tab === 'pg' ? pagePg(M) : tab === 'px' ? pagePx(M, legacy) : tab === 'vn' ? pageVn(M, F, legacy)
             : tab === 'ag' ? pageAg(M) : tab === 'fi' ? pageFi(M) : tab === 'tr' ? pageTr(M, x && x.trend) : pageOv(M, F);
    return shell(date, tab, has(chips[tab]) ? chips[tab] : chips.ov, side(tab, M, F), body);
  }
  /* §drDeckFit: full width, header and topic list pinned with Re-confirm's own measuring (rcSyncSticky reads .rc-chrome) */
  /* §drDeckMail · the Overview as an e-mail to copy and paste: tables and inline styles only (Gmail / Outlook keep those), 700px */
  function mail(date, M, x, note){
    M._chr = {}; ((x && x.dep) || []).forEach(function(d){ if(d && d.chartered) M._chr[d.boat_id + '|' + d.route_id] = { agent: d.charter_agent || '' }; });
    var INK = '#1F2A44', MUT = '#5B6478', FAINT = '#8A91A3', LINE = '#E3E8EF', SNOW = '#F6F8FB', TRK = '#E9EDF3', FF = 'font-family:Arial,Helvetica,sans-serif;';
    var T = function(inner, a){ return '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"' + (a || '') + '>' + inner + '</table>'; };
    var Z = 'font-size:0;line-height:0';
    var d; try{ d = new Date(date + 'T12:00:00'); if(isNaN(d)) d = new Date(); }catch(_){ d = new Date(); }
    var wk = d.toLocaleDateString('en-GB', { weekday: 'long' }), mo = d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }).toUpperCase(), full = d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var bt = M.bt, tot = M.pax.tot, J = joinOf(M), sp = J.q;
    var nm = function(v, l, col, size, w, last){ return '<td align="center" valign="middle" width="' + w + '" style="' + FF + 'padding:14px 4px;' + (last ? '' : 'border-right:1px solid #EEF1F6') + '"><div style="font-size:' + size + 'px;font-weight:bold;color:' + col + ';line-height:1.1">' + v + '</div><div style="font-size:9px;font-weight:bold;letter-spacing:.1em;color:' + FAINT + ';padding-top:4px">' + l + '</div></td>'; };
    var sm = function(t){ return '<span style="font-size:13px">' + t + '</span>'; };
    var strip = T('<tr>' + nm(tot, 'PASSENGERS', '#00A9CC', 36, '22%') + nm(M.bookings, 'BOOKINGS', NAVY, 22, '14%') + nm(bt ? bt.order.length : '—', 'BOATS', NAVY, 22, '12%') + nm(M.nVan, 'VANS', NAVY, 22, '12%')
      + nm(M.rev >= 1e6 ? sm('฿') + (M.rev / 1e6).toFixed(2) + sm('M') : sm('฿') + Math.round(M.rev).toLocaleString('en-US'), 'REVENUE', '#0C8A5B', 22, '20%')
      + nm(sm('฿') + Math.round(M.perPax).toLocaleString('en-US'), 'PER PAX', '#0C8A5B', 22, '20%', 1) + '</tr>');
    var seats = bt ? T('<tr><td style="' + FF + 'font-size:13px;color:' + MUT + ';padding:12px 18px 6px">Join seats <b style="color:' + NAVY + ';font-size:15px">' + J.jp + '/' + J.jc + ' · ' + sp + '%</b>' + (J.cn ? ' &nbsp;·&nbsp; charter ' + J.cn + ' boat' + (J.cn > 1 ? 's' : '') + ' ' + J.cp + ' pax' : '') + '</td><td align="right" style="' + FF + 'font-size:11px;color:' + MUT + ';padding:12px 18px 6px">Free <b style="color:' + NAVY + '">' + J.free + '</b></td></tr><tr><td colspan="2" style="padding:0 18px 14px">'
      + T('<tr>' + (sp > 0 ? '<td width="' + Math.min(100, sp) + '%" height="6" bgcolor="' + NAVY + '" style="' + Z + '">&nbsp;</td>' : '') + (sp < 100 ? '<td height="6" bgcolor="' + TRK + '" style="' + Z + '">&nbsp;</td>' : '') + '</tr>') + '</td></tr>') : '';
    /* capsules: one cell per programme, bottom aligned; grey = free join seats, colour = join pax, pale colour block on top = charter boat */
    var R = routesOf(M), cmax = R.reduce(function(a, r){ return Math.max(a, r.cap, r.pax); }, 0), H = 130;
    var px = function(c){ return cmax > 0 ? Math.round(c / cmax * H) : 0; };
    var tint = function(c){ var m = /^#?([0-9a-f]{6})$/i.exec(String(c || '')); if(!m) return '#E7EEF5'; var v = parseInt(m[1], 16), f = function(x){ return Math.round(x + (255 - x) * .55); }; return '#' + [f(v >> 16 & 255), f(v >> 8 & 255), f(v & 255)].map(function(x){ return ('0' + x.toString(16)).slice(-2); }).join(''); };
    var cell = function(h, bg, rad, extra){ return '<tr><td height="' + h + '" bgcolor="' + bg + '" style="' + Z + ';border-radius:' + rad + (extra || '') + '">&nbsp;</td></tr>'; };
    var capsule = function(r){
      var ch = r.ch && r.ch.n ? r.ch : null, rows = '';
      /* owner 2026-12-12: the e-mail's charter capsule is the page's: a striped capsule in the route colour, as tall as the chartered boat's seats.
         Stripes are a gradient; a mail client without gradients shows the pale route colour instead. */
      if(ch){ var hh = Math.max(16, px(ch.cap)); rows += cell(hh, tint(r.color), '13px', ';background-image:repeating-linear-gradient(135deg,' + r.color + ' 0,' + r.color + ' 5px,' + tint(r.color) + ' 5px,' + tint(r.color) + ' 8px)') + cell(3, '#ffffff', '0'); }
      if(r.jc > 0 || !ch){ var th = Math.max(16, px(r.jc)), fh = Math.max(10, Math.round(th * Math.min(100, r.q) / 100)), eh = th - fh;
        if(eh > 0) rows += cell(eh, TRK, '13px 13px 0 0'); rows += cell(fh, r.color, '13px'); }
      return '<td align="center" valign="bottom" style="' + FF + 'padding:0 2px"><div style="font-size:15px;font-weight:bold;color:' + NAVY + ';padding-bottom:4px">' + r.pax + '</div><table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" width="26">' + rows + '</table>'
        + '<div style="font-size:10px;color:' + FAINT + ';padding-top:4px">' + (r.jc ? r.q + '%' : ch ? 'Charter' : '—') + '</div><div style="font-size:9.5px;font-weight:bold;color:' + NAVY + ';line-height:1.3">' + (ch ? ch.pax + ' charter' : '&nbsp;') + '</div></td>'; };
    var groups = []; R.forEach(function(r){ if(groups.indexOf(r.pier) < 0) groups.push(r.pier); });
    groups.sort(function(a, c){ var o = ['tublamu', 'panwa', 'ranong']; return (o.indexOf(a) < 0 ? 9 : o.indexOf(a)) - (o.indexOf(c) < 0 ? 9 : o.indexOf(c)); });
    /* §drDeckMail2 · one table for every pier: captions, capsules and names share three rows, so the base lines stay level in Gmail */
    var G = groups.map(function(p){ var list = R.filter(function(r){ return r.pier === p; }).sort(function(a, c){ return a.so - c.so; });
      return { p: p, list: list, jp: list.reduce(function(s, r){ return s + r.jp; }, 0), jc: list.reduce(function(s, r){ return s + r.jc; }, 0), cx: list.reduce(function(s, r){ return s + (r.ch ? r.ch.pax : 0); }, 0) }; });
    var rtot = R.length || 1, wsum = 0;
    G.forEach(function(g){ g.w = Math.max(18, Math.round(g.list.length / rtot * 100)); wsum += g.w; });
    G.forEach(function(g){ g.w = Math.round(g.w / wsum * 100); });
    var gtd = function(g, i, va, inner){ return '<td width="' + g.w + '%" valign="' + va + '" style="padding:0 ' + (i < G.length - 1 ? 10 : 0) + 'px 0 ' + (i ? 10 : 0) + 'px;' + (i ? 'border-left:1px dashed #C9D2DF' : '') + '">' + inner + '</td>'; };
    var routes = R.length ? T(
        '<tr>' + G.map(function(g, i){ var c = PCI[g.p] || ['#EEF1F6', MUT];
          return gtd(g, i, 'top', '<div style="' + FF + 'font-size:11.5px;color:' + MUT + ';padding:0 0 10px"><span style="background:' + c[0] + ';color:' + c[1] + ';font-size:10px;font-weight:bold;letter-spacing:.08em;padding:3px 10px;border-radius:10px;white-space:nowrap">' + esc(PIER[g.p] || g.p || '—') + '</span><div style="padding-top:7px">' + g.list.length + ' programme' + (g.list.length > 1 ? 's' : '') + ' · <b style="color:' + NAVY + '">' + g.jp + '</b>' + (g.jc ? ' / ' + g.jc + ' seats · ' + Math.round(g.jp / g.jc * 100) + '%' : ' pax') + (g.cx ? ' · charter <b style="color:' + NAVY + '">' + g.cx + '</b> pax' : '') + '</div></div>'); }).join('') + '</tr>'
      + '<tr>' + G.map(function(g, i){ return gtd(g, i, 'bottom', T('<tr>' + g.list.map(function(r){ return capsule(r).replace('<td align=', '<td width="' + Math.floor(100 / g.list.length) + '%" align='); }).join('') + '</tr>')); }).join('') + '</tr>'
      + '<tr>' + G.map(function(g, i){ var w = Math.floor(100 / g.list.length);
          return gtd(g, i, 'top', T('<tr>' + g.list.map(function(r){ return '<td width="' + w + '%" align="center" valign="top" style="' + FF + 'font-size:10px;font-weight:bold;color:' + NAVY + ';line-height:1.3;padding:6px 2px 0;border-top:1px solid #C9D2DF"><div style="width:16px;height:3px;background:' + r.color + ';margin:0 auto 4px;' + Z + '">&nbsp;</div>' + esc(r.name) + '</td>'; }).join('') + '</tr>')); }).join('') + '</tr>')
      : '<div style="' + FF + 'font-size:12px;color:' + FAINT + ';padding:10px 0">No programmes on this day</div>';
    var hasCh = R.some(function(r){ return r.ch && r.ch.n; });
    /* market proportion bar */
    var mk = M.mkts.slice().sort(function(a, c){ return c.pax - a.pax; }), topM = mk.slice(0, 5), rest = mk.slice(5);
    var S = topM.map(function(m){ return [m.name, m.pax, m.rev, '']; });
    if(rest.length) S.push(['Other (' + rest.length + ' market' + (rest.length > 1 ? 's' : '') + ')', rest.reduce(function(s, m){ return s + m.pax; }, 0), rest.reduce(function(s, m){ return s + m.rev; }, 0), rest.map(function(m){ return m.name + ' ' + m.pax; }).join(' · ')]);
    var bd = 'border-bottom:1px solid #EEF1F6';
    var market = (tot > 0 && S.length) ? '<div style="' + FF + 'font-size:10px;font-weight:bold;letter-spacing:.1em;color:' + FAINT + ';padding-bottom:8px"><span style="font-size:26px;color:' + NAVY + ';letter-spacing:0">' + tot + '</span> PAX</div>'
      + T('<tr>' + S.map(function(v, i){ var q = Math.round(v[1] / tot * 100); return v[1] > 0 ? '<td width="' + Math.max(1, q) + '%" height="34" align="center" bgcolor="' + MK[i] + '" style="' + FF + 'font-size:11px;font-weight:bold;color:#ffffff;border-right:2px solid #ffffff">' + (v[1] / tot > .08 ? q + '%' : '&nbsp;') + '</td>' : ''; }).join('') + '</tr>')
      + T(S.map(function(v, i){ return '<tr><td width="18" style="padding:7px 0;' + bd + '"><div style="width:10px;height:10px;background:' + MK[i] + ';' + Z + '">&nbsp;</div></td><td style="' + FF + 'font-size:12.5px;font-weight:bold;color:' + NAVY + ';padding:7px 0;' + bd + '">' + esc(v[0]) + (v[3] ? '<div style="font-size:10px;font-weight:normal;color:' + FAINT + '">' + esc(v[3]) + '</div>' : '') + '</td><td align="right" width="40" style="' + FF + 'font-size:12.5px;font-weight:bold;color:' + NAVY + ';' + bd + '">' + v[1] + '</td><td align="right" width="44" style="' + FF + 'font-size:12px;color:' + MUT + ';' + bd + '">' + Math.round(v[1] / tot * 100) + '%</td><td align="right" width="70" style="' + FF + 'font-size:12px;color:' + MUT + ';' + bd + '">' + K(v[2]) + '</td></tr>'; }).join(''), ' style="margin-top:8px"')
      : '<div style="' + FF + 'font-size:12px;color:' + FAINT + ';padding:10px 0">No passengers on this day</div>';
    /* top agents */
    var ags = M.agents.slice().sort(function(a, c){ return n(c.revenue) - n(a.revenue); }).slice(0, 10), amax = ags.length ? n(ags[0].revenue) : 0;
    var th = function(t, a, w){ return '<td align="' + (a || 'left') + '"' + (w ? ' width="' + w + '"' : '') + ' bgcolor="#F3F5F9" style="' + FF + 'font-size:9.5px;font-weight:bold;letter-spacing:.1em;color:#6B7285;padding:9px 10px;border-bottom:2px solid ' + NAVY + '">' + t + '</td>'; };
    var agents = ags.length ? T('<tr>' + th('AGENT') + th('PAX', 'right', 44) + th('', 'left', 120) + th('REVENUE', 'right', 80) + '</tr>' + ags.map(function(a){ var w = amax > 0 ? Math.max(2, Math.round(n(a.revenue) / amax * 100)) : 2;
        return '<tr><td style="' + FF + 'font-size:12.5px;font-weight:bold;color:' + NAVY + ';padding:8px 10px;' + bd + '"><span style="display:inline-block;width:4px;height:16px;background:' + agentColor(a.agent_id) + ';vertical-align:middle;margin-right:8px;font-size:0">&nbsp;</span>' + esc(a.name || a.agent_id || '—') + '</td><td align="right" style="' + FF + 'font-size:12.5px;font-weight:bold;color:' + NAVY + ';padding:8px 10px;' + bd + '">' + n(a.pax) + '</td><td style="padding:8px 10px;' + bd + '">'
          + T('<tr><td width="' + w + '%" height="7" bgcolor="' + NAVY + '" style="' + Z + '">&nbsp;</td>' + (w < 100 ? '<td height="7" bgcolor="' + TRK + '" style="' + Z + '">&nbsp;</td>' : '') + '</tr>') + '</td><td align="right" style="' + FF + 'font-size:12px;color:' + INK + ';padding:8px 10px;' + bd + '">' + K(a.revenue) + '</td></tr>'; }).join(''))
      : '<div style="' + FF + 'font-size:12px;color:' + FAINT + ';padding:10px 18px">No agents on this day</div>';
    var cardHd = function(t, r){ return '<tr><td style="' + FF + 'font-size:14px;font-weight:bold;color:' + NAVY + ';padding:14px 18px 10px">' + t + '</td><td align="right" style="' + FF + 'font-size:10.5px;color:' + FAINT + ';padding:14px 18px 10px">' + (r || '') + '</td></tr>'; };
    var cardT = function(inner){ return '<tr><td style="padding:0 0 12px">' + T(inner, ' bgcolor="#ffffff" style="border:1px solid ' + LINE + ';border-radius:10px"') + '</td></tr>'; };
    /* owner 2026-12-12: no intro note box in the mail body (the dialog's note still goes into the plain-text version) */
    return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:' + SNOW + '">'
      + '<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="' + SNOW + '"><tr><td align="center" style="padding:16px 8px"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:700px">'
      + '<tr><td style="padding:0 0 12px">' + T('<tr><td valign="middle" style="' + FF + '"><span style="font-size:30px;font-weight:bold;color:' + NAVY + ';vertical-align:middle">' + d.getDate() + '</span> <span style="display:inline-block;vertical-align:middle;padding-left:6px"><span style="display:block;font-size:14px;font-weight:bold;color:' + INK + ';line-height:1.1">' + wk + '</span><span style="display:block;font-size:9px;font-weight:bold;letter-spacing:.13em;color:' + FAINT + '">' + mo + '</span></span></td>'
        + '<td align="right" valign="middle" style="' + FF + '"><div style="font-size:9px;font-weight:bold;letter-spacing:.34em;color:' + FAINT + '">LOVE ANDAMAN</div><div style="font-size:18px;font-weight:bold;letter-spacing:.3em;color:' + NAVY + ';padding-top:2px">DAILY REPORT</div><div style="width:70px;height:2px;background:' + CYAN + ';' + Z + ';margin-top:5px;margin-left:auto">&nbsp;</div></td></tr>') + '</td></tr>'
      + cardT('<tr><td colspan="2"' + (seats ? ' style="border-bottom:1px solid ' + LINE + '"' : '') + '>' + strip + '</td></tr>' + (seats ? '<tr><td colspan="2">' + seats + '</td></tr>' : ''))
      + cardT(cardHd('Passengers by route', 'Capsule height = seats · filled = passengers' + (hasCh ? ' · striped = charter boat' : '')) + '<tr><td colspan="2" style="padding:2px 18px 16px">' + routes + '</td></tr>')
      + cardT(cardHd('Market', mk.length + ' groups · ' + tot + ' pax') + '<tr><td colspan="2" style="padding:0 18px 12px">' + market + '</td></tr>')
      + cardT(cardHd('Top ' + ags.length + ' Agents', 'of ' + M.agents.length) + '<tr><td colspan="2" style="padding:0 0 6px">' + agents + '</td></tr>')
      + '<tr><td style="' + FF + 'font-size:10.5px;color:' + FAINT + ';padding:4px 4px 0;line-height:1.6">LOVE Andaman Operation · Daily Report for ' + full + '</td></tr></table></td></tr></table></body></html>';
  }
  /* §drDeckFast · owner "ตรวจดูการกด จะหน่วง": the pressed topic is marked and the page dims the moment it is clicked, before the figures arrive */
  function pending(host, tab){
    try{ var dk = host && host.querySelector('.dk'); if(!dk) return;
      [].forEach.call(dk.querySelectorAll('.list .li'), function(b){ var on = (b.getAttribute('onclick') || '').indexOf("'" + tab + "'") >= 0; if(on) b.classList.add('on'); else b.classList.remove('on'); });
      var det = dk.querySelector('.det'); if(det) det.classList.add('wait');
    }catch(_){} }
  /* §drDeckSteady · the header and the list rest exactly where they pin (host padding measured, no gap under the header), so nothing slides when the scroll starts */
  function fit(host){ if(!host) return;
    try{ var p = Math.round(parseFloat(getComputedStyle(host).paddingTop) || 0); if(p >= 0 && p <= 80) host.style.setProperty('--dk-pull', p + 'px'); }catch(_){}
    if(typeof window.rcSyncSticky === 'function') window.rcSyncSticky(host);
    fitOv(host); setTimeout(function(){ fitOv(host); }, 350); setTimeout(function(){ fitOv(host); }, 1300);
    if(!fit.on){ fit.on = true; window.addEventListener('resize', function(){ var h = document.getElementById('dailyreport-host'); if(h) fitOv(h); }); } }
  /* §drDeckFitOv · owner "ปรับรายละเอียดให้พอดีกับหน้าจอ": the Overview ends at the bottom of the window; the capsule chart gives up the height (90 to 190px) */
  function fitOv(host){
    try{ var dk = host.querySelector('.dk[data-dr-deck="ov"]'), det = dk && dk.querySelector('.det'), g2 = det && det.querySelector('.g2'); if(!det) return;
      dk.style.setProperty('--cap', '190px'); dk.style.removeProperty('--bh');
      if(window.innerWidth <= 1100) return;
      var hd = parseFloat(host.style.getPropertyValue('--rc-hd')) || det.getBoundingClientRect().top;
      var over = det.offsetHeight - (window.innerHeight - hd - 12); if(over <= 0) return;
      var cap = Math.max(90, 190 - Math.round(over)); dk.style.setProperty('--cap', cap + 'px');
      over = det.offsetHeight - (window.innerHeight - hd - 12);
      /* still too tall (a laptop screen): Market and Top Agents keep their place and scroll inside their own cards */
      if(over > 0 && g2) dk.style.setProperty('--bh', Math.max(190, g2.offsetHeight - Math.round(over)) + 'px');
    }catch(_){} }
  window.drDeck = { tabs: TABS.map(function(t){ return t[0]; }), html: html, frame: frame, css: css, fit: fit, mail: mail, pending: pending };
})();
