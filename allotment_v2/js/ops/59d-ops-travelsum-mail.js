/* ════════════════════════════════════════════════════════════════════════
   §cashMail (2026-12-24) · Travel Summary section 03 · "คัดลอกอีเมล"
   Staff typed the pier's cash e-mail by hand every day and pasted a screenshot of this screen into it. The button opens the
   ready e-mail of one pier and day: money received, VAT and no-VAT groups, per programme, per agent (agent colour), per voucher.
   Every total is the server's (GET /v1/reports/travel-summary with pier + vat), read fresh each time the window opens; the voucher
   lines are its collect_rows. When the lines do not add up to the server's total the window says so instead of hiding it.
   Nothing is sent or saved on the server: the person copies the e-mail into their own mail program.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var VAT_ACC = 'บจก.เลิฟ ไอแลนด์', ACC_KEY = 'la_cashmail_novat_acc';
  var PIER = { panwa: 'พันวา', tublamu: 'ทับละมุ', ranong: 'ระนอง', rawai: 'ราไวย์', other: 'อื่นๆ' };
  var FONT = 'font-family:Tahoma,Arial,sans-serif;';

  function text(v){ return v == null ? '' : String(v); }
  function esc(v){ return text(v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function n(v){ return Number.isFinite(+v) ? +v : 0; }
  function num(v){ return n(v).toLocaleString('en-US'); }
  function dash(v){ return n(v) ? num(v) : '-'; }
  function call(name, args, dflt){ var f = window[name]; try{ return typeof f === 'function' ? f.apply(null, args || []) : dflt; }catch(_){ return dflt; } }
  function sortAZ(a, b){ return text(a).localeCompare(text(b), 'en', { numeric: true, sensitivity: 'base' }); }
  function pierName(p){ return PIER[p] || call('tsPierName', [p], p); }
  function shortDate(d){ var p = d.split('-'); return p[2] + '/' + p[1] + '/' + p[0].slice(2); }
  function longDate(d){
    var p = d.split('-').map(Number), D = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'],
      M = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
    return 'วัน' + D[new Date(p[0], p[1] - 1, p[2]).getDay()] + 'ที่ ' + p[2] + ' ' + M[p[1] - 1] + ' ' + (p[0] + 543);
  }
  function agentOf(id){
    var a = id ? call('sbGetAgent', [id], null) : null, col = id ? call('bookingV2AgentColor', [id], '') : '';
    if(!/^#[0-9a-f]{6}$/i.test(text(col))) col = '#64748B';
    return { name: a ? (a.name || a.code || id) : (id || 'Walk-in'), color: col, ink: call('bookingV2ContrastInk', [col], '#fff') };
  }

  /* One VAT group out of the server's answer for that pier and VAT choice. */
  function groupOf(S){
    var who = {}, prog = {}, m = S.money || {}, sum = [0, 0, 0], due = 0;
    (S.cancelled_rows || []).concat(S.rows || []).forEach(function(r){ if(r && r.booking_id) who[r.booking_id] = r; });
    (S.collect_rows || []).forEach(function(c){
      if(c.management_closed === true) return;                       // settled outside this summary, as section 03
      if(!c.not_counted) due += n(c.due);
      due += n(c.sales && c.sales.due);
      var rc = c.received || {}, amt = [n(rc.cash), n(rc.transfer), n(rc.card)];
      if(!(amt[0] + amt[1] + amt[2])) return;
      var w = who[c.booking_id] || {}, ag = text(w.agent_id), P = prog[c.route_id] = prog[c.route_id] || { name: call('tsRouteName', [c.route_id], c.route_id || '—'), sum: [0, 0, 0], agents: {} };
      var A = P.agents[ag] = P.agents[ag] || { a: agentOf(ag), sum: 0, rows: [] };
      var vc = text(c.voucher_ref || w.voucher_ref).trim(), lead = text(w.lead_pax).trim();
      if(vc && vc === lead) vc = '';                                 // walk-in keyed with the name as the voucher: once is enough
      A.rows.push({ vc: vc, lead: lead, amt: amt });
      amt.forEach(function(v, i){ sum[i] += v; P.sum[i] += v; A.sum += v; });
    });
    var progs = Object.keys(prog).map(function(k){
      var P = prog[k];
      P.agents = Object.keys(P.agents).map(function(x){ var A = P.agents[x]; A.rows.sort(function(p, q){ return sortAZ(p.vc || p.lead, q.vc || q.lead); }); return A; })
        .sort(function(p, q){ return sortAZ(p.a.name, q.a.name); });
      return P;
    }).sort(function(p, q){ return sortAZ(p.name, q.name); });
    var got = [n(m.cash), n(m.transfer), n(m.card)], cot = S.management || S.cot || {};
    return { progs: progs, got: got, total: got[0] + got[1] + got[2], lines: sum[0] + sum[1] + sum[2], out: n(cot.payout), due: due, undecided: n(cot.undecided_bookings) };
  }

  /* Stop charges the pier collected (§vsPay): counted in section 03, not part of any booking. tsStopPays follows the screen's
     chips, so they are set to this pier for the one (synchronous) read. */
  function stopsOf(date, pier){
    var p0 = window._tsPier, r0 = window._tsRoute, L;
    window._tsPier = pier; window._tsRoute = '';
    try{ L = call('tsStopPays', [date], []); } finally { window._tsPier = p0; window._tsRoute = r0; }
    return (Array.isArray(L) ? L : []).filter(function(x){ return x.who === 'pier'; });
  }

  function td(h, s, a){ return '<td ' + (a || '') + ' style="' + FONT + 'padding:7px 10px;border-bottom:1px solid #e3e7ef;' + (s || '') + '">' + h + '</td>'; }
  function nums(v, s){ return v.concat([v[0] + v[1] + v[2]]).map(function(x){ return td(dash(x), 'text-align:right;white-space:nowrap;' + (s || '')); }).join(''); }
  function head(h){ return '<tr>' + td(h, 'background:#e6f7fb;color:#000F4C;padding-top:9px;padding-bottom:9px;', 'colspan="5"') + '</tr>'; }

  /* The e-mail · tables and inline styles only: a mail program drops everything else. */
  function build(o){
    var h = '', total = 0, out = 0, k = 0, stop = [0, 0, 0];
    o.groups.forEach(function(g){
      if(!g.total && !g.out) return;
      total += g.total; out += g.out; k++;
      h += head('<b>' + k + '. ' + g.label + '</b>' + (g.acc ? ' &nbsp;เข้าบัญชี <b>' + esc(g.acc) + '</b>' : ''));
      g.progs.forEach(function(P){
        var s0 = 'border-bottom:0;padding-bottom:2px;';
        h += '<tr>' + td('<b>' + esc(P.name) + '</b>', s0) + nums(P.sum, s0 + 'font-weight:bold;') + '</tr>';
        P.agents.forEach(function(A, ai){
          h += '<tr>' + td('<span style="' + FONT + 'display:inline-block;background-color:' + A.a.color + ';color:' + esc(A.a.ink) + ';font-size:13px;font-weight:bold;padding:3px 10px;border-radius:6px">' + esc(A.a.name) + '</span>',
              'border-bottom:0;padding:7px 10px 3px 20px;', 'colspan="4"')
            + td(num(A.sum), 'border-bottom:0;text-align:right;font-weight:bold;color:#3b4458;padding-top:7px;padding-bottom:3px;') + '</tr>';
          A.rows.forEach(function(r, ri){
            var c = 'font-size:14px;color:#3b4458;padding-top:2px;' + (ai === P.agents.length - 1 && ri === A.rows.length - 1 ? 'padding-bottom:10px;' : 'padding-bottom:2px;border-bottom:0;');
            h += '<tr>' + td((r.vc ? '<b>' + esc(r.vc) + '</b> &nbsp;' : '') + esc(r.lead || (r.vc ? '' : '—')), c + 'padding-left:32px;')
              + r.amt.map(function(v){ return td(v ? num(v) : '', c + 'text-align:right;'); }).join('') + td('', c) + '</tr>';
          });
        });
      });
      h += '<tr>' + td('รวม' + g.label, 'font-weight:bold;background:#f6f8fb;') + nums(g.got, 'font-weight:bold;background:#f6f8fb;') + '</tr>';
      if(g.out) h += '<tr>' + td('หัก โอนคืนเอเจนต์ (COT)', 'color:#c0392b;', 'colspan="4"') + td('-' + num(g.out), 'color:#c0392b;text-align:right;') + '</tr>'
        + '<tr>' + td('เหลือเข้าบัญชี', 'font-weight:bold;', 'colspan="4"') + td(num(g.total - g.out), 'font-weight:bold;text-align:right;') + '</tr>';
    });
    var got = o.stops.filter(function(x){ return x.got; });
    if(got.length){
      k++; h += head('<b>' + k + '. เงินจากจุดแวะ</b> (ไม่ใช่ลูกค้า)');
      got.forEach(function(x){
        var a = x.method === 'transfer' ? [0, x.amt, 0] : [x.amt, 0, 0]; a.forEach(function(v, i){ stop[i] += v; });
        h += '<tr>' + td(esc((x.s && x.s.label) || 'จุดแวะ')) + nums(a) + '</tr>';
      });
      total += stop[0] + stop[1];
    }
    var net = total - out, name = pierName(o.pier), th = function(t, a){ return '<th style="' + FONT + 'background:#000F4C;color:#ffffff;padding:8px 10px;font-size:14px;text-align:' + a + ';white-space:nowrap">' + t + '</th>'; };
    var p = function(t){ return '<p style="' + FONT + 'font-size:15px;color:#111111;margin:0 0 14px">' + t + '</p>'; };
    var T = 'font-weight:bold;font-size:17px;background:#000F4C;color:#ffffff;';
    return {
      subject: 'สรุปเงินหน้าท่า ' + name + ' ' + shortDate(o.date) + ' ยอดรวม ' + num(net) + ' บาท', net: net, empty: !k,
      html: p('เรียน') + p('สรุปเงินหน้าท่า (Cash on Tour) <b>ท่า' + esc(name) + '</b> ' + longDate(o.date) + (k ? ' มีรายการดังนี้' : ' ไม่มีรายการรับเงิน'))
        + (k ? '<table cellpadding="0" cellspacing="0" width="720" style="border-collapse:collapse;width:720px;font-size:15px;color:#111111;border:1px solid #cfd6e4"><tr>'
          + th('รายการ', 'left') + th('เงินสด', 'right') + th('โอน', 'right') + th('บัตร', 'right') + th('รวม (บาท)', 'right') + '</tr>' + h
          + '<tr>' + td(out ? 'ยอดรวมเข้าบริษัท (หลังหักโอนคืน)' : 'ยอดรวมทั้งหมด', T, 'colspan="3"') + td(num(net) + ' บาท', T + 'text-align:right;white-space:nowrap;', 'colspan="2"') + '</tr></table>' : '')
        + '<p style="' + FONT + 'font-size:14px;color:#111111;margin:22px 0 0"><i>Love Island Co.,Ltd. (Love Andaman)</i></p>'
    };
  }
  /* What the person should settle before sending. */
  function warnings(o){
    var W = [], due = 0, und = 0, off = 0;
    o.groups.forEach(function(g){ due += g.due; und += g.undecided; off += g.total - g.lines; });
    o.stops.forEach(function(x){ if(!x.got) due += n(x.amt); });
    if(due) W.push('ยังมีเงินรอเก็บ ' + num(due) + ' บาท ยอดนี้ไม่อยู่ในอีเมล');
    if(und) W.push('ยังไม่ตัดสิน COT ' + und + ' ใบ ยอดโอนคืนเอเจนต์อาจเปลี่ยน');
    if(off) W.push('รายการในอีเมลรวมไม่ตรงกับยอดของระบบ ต่างกัน ' + num(off) + ' บาท ตรวจหัวข้อ 03 ก่อนส่ง');
    return W;
  }

  /* ── the window ── */
  var W = null, seq = 0;                           // { date, pier, piers, answers }
  function el(id){ return document.getElementById(id); }
  function savedAcc(){ try{ return localStorage.getItem(ACC_KEY) || ''; }catch(_){ return ''; } }
  var CSS = '#cashmail-ov{position:fixed;inset:0;z-index:100000;background:rgba(0,15,76,.45);display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit}'
    + '#cashmail{background:#F6F8FB;border-radius:14px;width:820px;max-width:100%;max-height:100%;display:flex;flex-direction:column;overflow:hidden;color:#000F4C;box-shadow:0 18px 50px rgba(0,15,76,.3)}'
    + '#cashmail .cm-h{background:#000F4C;color:#fff;padding:12px 18px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}#cashmail .cm-h b{font-size:16px;margin-right:auto}'
    + '#cashmail button{font:inherit;font-size:13px;font-weight:700;min-height:36px;padding:0 14px;border-radius:8px;border:1px solid #cfd6e4;background:#fff;color:#000F4C;cursor:pointer}#cashmail button:disabled{opacity:.45;cursor:default}'
    + '#cashmail .cm-h button{background:transparent;color:#fff;border-color:#5a689c}#cashmail .cm-h button[aria-pressed=true]{background:#fff;color:#000F4C}'
    + '#cashmail .cm-b{padding:12px 18px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;border-bottom:1px solid #dfe4ee}#cashmail .cm-b .go{background:#00BCDF;border-color:#00BCDF}'
    + '#cashmail label{font-size:12.5px;display:flex;align-items:center;gap:7px;margin-left:auto}#cashmail input{font:inherit;font-size:13px;height:36px;width:190px;border:1px solid #cfd6e4;border-radius:8px;padding:0 10px;background:#fff;color:#000F4C}'
    + '#cashmail .cm-w{padding:9px 18px;background:#FBE7CC;color:#8A4B0A;font-size:13px;font-weight:600}#cashmail .cm-s{padding:11px 22px;background:#fff;border-bottom:1px solid #dfe4ee;font-size:14px}#cashmail .cm-s i{font-style:normal;color:#667}'
    + '#cashmail .cm-m{background:#fff;overflow:auto;padding:18px 22px;flex:1;min-height:120px}#cashmail-msg{font-size:13px;font-weight:600}';
  function close(){ seq++; W = null; var o = el('cashmail-ov'); if(o) o.remove(); document.removeEventListener('keydown', onKey); }
  function onKey(e){ if(e.key === 'Escape') close(); }
  function open(date, piers){
    if(!O.enabled()) return;
    close();
    var P = text(piers).split(',').filter(Boolean), cur = text(window._tsPier);
    if(cur && P.indexOf(cur) < 0) P.unshift(cur);
    if(!P.length) P = ['panwa', 'tublamu'];
    W = { date: date, piers: P, pier: cur || P[0], mail: null };
    var o = document.createElement('div'); o.id = 'cashmail-ov';
    o.innerHTML = '<style>' + CSS + '</style><div id="cashmail" role="dialog" aria-modal="true" aria-label="อีเมลสรุปเงินหน้าท่า"></div>';
    o.addEventListener('mousedown', function(e){ if(e.target === o) close(); });
    document.body.appendChild(o); document.addEventListener('keydown', onKey);
    read();
  }
  function pick(p){ if(W){ W.pier = p; read(); } }
  function read(){
    var mine = ++seq, w = W; w.data = null; w.error = ''; draw();
    var ask = function(v){ return O.get('/v1/reports/travel-summary', { date: w.date, pier: w.pier, vat: v }); };
    return Promise.all([ask('vat'), ask('novat')]).then(function(x){
      if(mine !== seq) return;
      w.data = x.map(groupOf); draw();
    }).then(null, function(e){ if(mine !== seq) return; w.error = (e && e.message) || 'error'; draw(); });
  }
  function compose(){
    var G = W.data, o = { date: W.date, pier: W.pier, stops: stopsOf(W.date, W.pier), groups: [
      Object.assign({}, G[0], { label: 'มี VAT', acc: VAT_ACC }), Object.assign({}, G[1], { label: 'ไม่มี VAT', acc: savedAcc().trim() })] };
    W.mail = build(o); W.warn = warnings(o);
  }
  function draw(){
    var box = el('cashmail'); if(!box || !W) return;
    W.mail = null; W.warn = [];
    if(W.data) compose();
    var M = W.mail, off = M ? '' : ' disabled';
    box.innerHTML = '<div class="cm-h"><b>อีเมลสรุปเงินหน้าท่า · ' + esc(shortDate(W.date)) + '</b>'
      + W.piers.map(function(p){ return '<button type="button" aria-pressed="' + (p === W.pier) + '" onclick="laOps.cashMail.pick(\'' + p.replace(/[^\w-]/g, '') + '\')">' + esc(pierName(p)) + '</button>'; }).join('')
      + '<button type="button" onclick="laOps.cashMail.close()" aria-label="ปิด">✕</button></div>'
      + '<div class="cm-b"><button type="button" class="go" id="cashmail-body-btn" onclick="laOps.cashMail.copy(\'body\')"' + off + '>คัดลอกเนื้อหาอีเมล</button>'
      + '<button type="button" onclick="laOps.cashMail.copy(\'subject\')"' + off + '>คัดลอกหัวข้อ</button><span id="cashmail-msg" role="status"></span>'
      + '<label>บัญชียอดไม่มี VAT <input id="cashmail-acc" value="' + esc(savedAcc()) + '" placeholder="พิมพ์ชื่อบัญชี" oninput="laOps.cashMail.acc(this.value)"></label></div>'
      + W.warn.map(function(t){ return '<div class="cm-w">' + esc(t) + '</div>'; }).join('')
      + (M ? '<div class="cm-s"><i>หัวข้อ: </i><b id="cashmail-subject">' + esc(M.subject) + '</b></div><div class="cm-m"><div id="cashmail-body">' + M.html + '</div></div>'
        : '<div class="cm-m">' + (W.error ? 'โหลดยอดไม่สำเร็จ · ' + esc(W.error) + ' <button type="button" onclick="laOps.cashMail.pick(\'' + W.pier.replace(/[^\w-]/g, '') + '\')">ลองใหม่</button>' : 'กำลังโหลดยอด…') + '</div>');
  }
  /* The account name of the no-VAT money is not in the system: typed once, kept in this browser. Only the mail is redrawn, so the box keeps its cursor. */
  function acc(v){
    try{ localStorage.setItem(ACC_KEY, text(v)); }catch(_){}
    if(!W || !W.data) return; compose(); var b = el('cashmail-body'); if(b) b.innerHTML = W.mail.html;
  }
  /* A selection copy keeps the table and the colours; writeText would paste bare text. */
  function copy(what){
    var node = el('cashmail-' + what), msg = el('cashmail-msg'), ok = false; if(!node) return;
    var s = window.getSelection(), r = document.createRange(); r.selectNodeContents(node); s.removeAllRanges(); s.addRange(r);
    try{ ok = document.execCommand('copy'); }catch(_){}
    if(ok) s.removeAllRanges();
    if(msg) msg.textContent = ok ? (what === 'body' ? 'คัดลอกเนื้อหาแล้ว วางในเมลได้เลย' : 'คัดลอกหัวข้อแล้ว') : 'เลือกไว้ให้แล้ว กด Ctrl+C หรือ ⌘C';
  }
  /* The button of section 03 · piers = the day's piers that have money rows. */
  function button(S){
    var seen = {}, L = [];
    (S.collect_rows || []).forEach(function(c){ var p = call('tsPierOf', [c.route_id], 'other'); if(!seen[p]){ seen[p] = 1; L.push(p); } });
    var my = call('laMyPier', [], ''); if(my) L = [my];
    var ORD = ['panwa', 'tublamu', 'ranong', 'rawai', 'other']; L.sort(function(a, b){ return ORD.indexOf(a) - ORD.indexOf(b); });
    var q = function(v){ return text(v).replace(/[^\w,-]/g, ''); };
    return '<button type="button" class="ts-scr ts-noprint" data-ops-cashmail="1" onclick="laOps.cashMail.open(\'' + q(S.date) + '\',\'' + q(L.join(',')) + '\')" title="อีเมลสรุปเงินหน้าท่า พร้อมคัดลอกไปวางในเมล"'
      + ' style="border:0;border-radius:999px;background:#000F4C;color:#fff;font-family:inherit;font-size:12px;font-weight:700;padding:6px 14px;cursor:pointer;white-space:nowrap">✉ คัดลอกอีเมล</button>';
  }
  O.cashMail = { open: open, close: close, pick: pick, copy: copy, acc: acc, button: button, build: build, groupOf: groupOf, warnings: warnings };
})();
