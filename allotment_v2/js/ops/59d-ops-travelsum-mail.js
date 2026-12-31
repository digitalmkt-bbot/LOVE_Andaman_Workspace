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

  /* §cashMailBack (2026-12-24) · what goes back to the agent, per booking: the COT decisions of the day (GET /v1/after-trip). */
  function paybacks(res){
    var m = {};
    ((res && res.rows) || []).forEach(function(x){ var d = x && x.cot && x.cot.decision; if(d && d.mode !== 'nocol' && n(d.payout) > 0) m[x.booking_id] = n(d.payout); });
    return m;
  }
  /* One VAT group out of the server's answer for that pier and VAT choice. back = paybacks(): each is written under its own voucher;
     what the server's payout total has beyond those (outRest) stays a line of its own, so no money goes missing from the mail. */
  function groupOf(S, back){
    var who = {}, prog = {}, m = S.money || {}, sum = [0, 0, 0], due = 0, placed = 0;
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
      var bk = n(back && back[c.booking_id]); placed += bk;
      A.rows.push({ vc: vc, lead: lead, amt: amt, back: bk });
      amt.forEach(function(v, i){ sum[i] += v; P.sum[i] += v; A.sum += v; });
    });
    var progs = Object.keys(prog).map(function(k){
      var P = prog[k];
      P.agents = Object.keys(P.agents).map(function(x){ var A = P.agents[x]; A.rows.sort(function(p, q){ return sortAZ(p.vc || p.lead, q.vc || q.lead); }); return A; })
        .sort(function(p, q){ return sortAZ(p.a.name, q.a.name); });
      return P;
    }).sort(function(p, q){ return sortAZ(p.name, q.name); });
    var got = [n(m.cash), n(m.transfer), n(m.card)], cot = S.management || S.cot || {};
    return { progs: progs, got: got, total: got[0] + got[1] + got[2], lines: sum[0] + sum[1] + sum[2], out: n(cot.payout), outRest: n(cot.payout) - placed, due: due, undecided: n(cot.undecided_bookings) };
  }

  /* Stop charges the pier collected (§vsPay): counted in section 03, not part of any booking. tsStopPays follows the screen's
     chips, so they are set to this pier for the one (synchronous) read. */
  function stopsOf(date, pier){
    var p0 = window._tsPier, r0 = window._tsRoute, L;
    window._tsPier = pier; window._tsRoute = '';
    try{ L = call('tsStopPays', [date], []); } finally { window._tsPier = p0; window._tsRoute = r0; }
    return (Array.isArray(L) ? L : []).filter(function(x){ return x.who === 'pier'; });
  }

  /* Column lines only (owner 2026-12-24): every cell draws its left and right edge, and switches off the row line the app's own table CSS adds. */
  function td(h, s, a){ return '<td ' + (a || '') + ' style="' + FONT + 'padding:6px 10px;border-top:0;border-bottom:0;border-left:1px solid #c3cbdb;border-right:1px solid #c3cbdb;' + (s || '') + '">' + h + '</td>'; }
  function line(h, v, s, sv){ return '<tr>' + td(h, s) + td(v, 'text-align:right;white-space:nowrap;' + (s || '') + (sv || '')) + '</tr>'; }
  /* Each heading has its own colour, its sum row the light shade of it, and an empty row stands before the next one (owner 2026-12-24). */
  var TINT = { vat: ['#cdeef7', '#000F4C', '#eef9fc'], novat: ['#fde3c0', '#6b3a00', '#fef6ea'], stop: ['#e4dff5', '#38276b', '#f6f4fc'] };
  function head(h, t){ return '<tr>' + td(h, 'background:' + t[0] + ';color:' + t[1] + ';padding-top:10px;padding-bottom:10px;', 'colspan="2"') + '</tr>'; }
  function gap(){ return '<tr>' + td('&nbsp;', 'background:#ffffff;height:18px;line-height:18px;font-size:10px;padding-top:0;padding-bottom:0;', 'colspan="2"') + '</tr>'; }
  function card(a){ return '<span style="' + FONT + 'display:inline-block;background-color:' + a.color + ';color:' + esc(a.ink) + ';font-size:13px;font-weight:bold;padding:3px 10px;border-radius:6px">' + esc(a.name) + '</span>'; }
  function whoOf(r){ return (r.vc ? '<b>' + esc(r.vc) + '</b> &nbsp;' : '') + esc(r.lead || (r.vc ? '' : '—')); }
  function table(h){ return '<table cellpadding="0" cellspacing="0" width="720" style="border-collapse:collapse;width:720px;font-size:15px;color:#111111;border:1px solid #c3cbdb">' + h + '</table>'; }
  function th(t, a, s){ return '<th style="' + FONT + 'padding:8px 10px;font-size:14px;text-align:' + a + ';white-space:nowrap;' + s + '">' + t + '</th>'; }

  /* §cashMailCash (owner 2026-12-24: the mail is about the cash) · first table = cash only. Money going back to an agent came in as cash and
     is then transferred out (owner), so it stands under its voucher there and lowers the cash. Transfers and cards are a small table under
     it, then one line ties both to the whole. A payout on a booking that paid no cash stays in the small table and leaves the cash alone. Tables and inline styles only: a mail program drops everything else. */
  function build(o){
    var h = '', x = '', k = 0, sum = [0, 0, 0], out = 0, cashOut = 0, RED = 'color:#c0392b;', top = 'border-top:1px solid #e3e7ef;', sub = function(t){ return 'background:' + t[2] + ';font-weight:bold;'; };
    function other(t, kind, v, red){
      var s = 'font-size:14px;' + top, c = red ? RED : '';
      x += '<tr>' + td(t, s) + td(kind, s + c + 'white-space:nowrap;') + td(num(v), s + c + 'text-align:right;white-space:nowrap;') + '</tr>';
    }
    o.groups.forEach(function(g){
      g.got.forEach(function(v, i){ sum[i] += v; }); out += g.out;
      var into = g.label + (g.acc ? '<br><span style="font-size:12.5px;color:#5a6479">' + esc(g.acc) + '</span>' : '');
      var gOut = 0;
      if(g.got[0]){
        k++;
        var t = TINT[g.key] || TINT.vat;
        h += (h ? gap() : '') + head('<b>' + k + '. ' + g.label + '</b>' + (g.acc ? ' &nbsp;เข้าบัญชี <b>' + esc(g.acc) + '</b>' : ''), t);
        g.progs.forEach(function(P){
          if(!P.sum[0]) return;
          h += line('<b>' + esc(P.name) + '</b>', '', top);   // a heading only: a third level of sums confused the reader (owner 2026-12-24)
          P.agents.forEach(function(A){
            var L = A.rows.filter(function(r){ return r.amt[0]; }); if(!L.length) return;
            h += line(card(A.a), num(L.reduce(function(t, r){ return t + r.amt[0] - n(r.back); }, 0)), 'padding-left:20px;', 'font-weight:bold;color:#3b4458;');   // what is left of the agent's cash after the payout (owner 2026-12-24)
            L.forEach(function(r){ h += line(whoOf(r), num(r.amt[0]), 'padding:2px 10px 4px 32px;font-size:14px;color:#3b4458;', 'padding-right:90px;padding-left:10px;');
              if(r.back){ gOut += r.back; h += line('หัก โอนคืนเอเจนต์', '-' + num(r.back), 'padding:2px 10px 4px 32px;font-size:14px;' + RED, 'padding-right:90px;padding-left:10px;'); } });
          });
        });
        h += line('รวมเงินสด ' + g.label + (gOut || g.outRest ? ' (ก่อนหักโอนคืน)' : ''), num(g.got[0]), sub(t));
        if(g.outRest){ gOut += g.outRest; h += line('หัก โอนคืนเอเจนต์ (COT)', num(-g.outRest), RED); }
        if(gOut) h += line('เหลือเข้าบัญชี (หลังหักโอนคืน ' + num(gOut) + ')', num(g.got[0] - gOut), sub(t));
        cashOut += gOut;
      }
      g.progs.forEach(function(P){ P.agents.forEach(function(A){ A.rows.forEach(function(r){
        var t = card(A.a) + ' &nbsp;' + whoOf(r);
        if(r.amt[1]) other(t, 'โอน · ' + into, r.amt[1]);
        if(r.amt[2]) other(t, 'บัตร · ' + into, r.amt[2]);
        if(r.back && !r.amt[0]) other(t, 'โอนคืนเอเจนต์', -r.back, true);
      }); }); });
      if(g.outRest && !g.got[0]) other('โอนคืนเอเจนต์ (COT) · ' + g.label, 'โอนคืนเอเจนต์', -g.outRest, true);
    });
    var stop = 0, S = '';
    o.stops.filter(function(q){ return q.got; }).forEach(function(q){
      var t = esc((q.s && q.s.label) || 'จุดแวะ'), v = n(q.amt);
      if(q.method === 'transfer'){ sum[1] += v; other(t, 'โอน · จุดแวะ', v); }
      else { sum[0] += v; stop += v; S += line(t, num(v), top); }
    });
    if(S){ k++; h += (h ? gap() : '') + head('<b>' + k + '. เงินสดจากจุดแวะ</b> (ไม่ใช่ลูกค้า)', TINT.stop) + S + line('รวมเงินสดจุดแวะ', num(stop), sub(TINT.stop)); }
    var all = sum[0] + sum[1] + sum[2], net = all - out, cash = sum[0] - cashOut, name = pierName(o.pier), cyan = 'background:#00BCDF;color:#000F4C;', grey = 'background:#e9edf4;color:#3b4458;';
    var p = function(t, s){ return '<p style="' + FONT + 'font-size:15px;color:#111111;margin:0 0 14px;' + (s || '') + '">' + t + '</p>'; };
    var bits = ['เงินสด ' + num(sum[0])]; if(sum[1]) bits.push('โอน ' + num(sum[1])); if(sum[2]) bits.push('บัตร ' + num(sum[2]));
    return {
      subject: 'สรุปเงินหน้าท่า ' + name + ' ' + shortDate(o.date) + ' เงินสด ' + num(cash) + ' บาท', cash: cash, net: net, empty: !h && !x,
      html: p('เรียน') + p('สรุปเงินหน้าท่า (Cash on Tour) <b>ท่า' + esc(name) + '</b> ' + longDate(o.date) + (h ? ' มีรายการดังนี้' : x ? ' ไม่มีเงินสด' : ' ไม่มีรายการรับเงิน'))
        + (h ? table('<tr>' + th('เงินสด', 'left', cyan) + th('บาท', 'right', cyan + 'width:150px;') + '</tr>' + h + gap()
          + (cashOut ? line('รวมเงินสดรับ', num(sum[0]), 'font-weight:bold;' + top) + line('หัก โอนคืนเอเจนต์', '-' + num(cashOut), RED) : '')
          + line(cashOut ? 'เงินสดสุทธิ (หลังหักโอนคืน)' : 'รวมเงินสดนำส่ง', num(cash) + ' บาท', cyan + 'font-weight:bold;font-size:17px;padding-top:9px;padding-bottom:9px;')) : '')
        + (x ? p('<b>ไม่ใช่เงินสด</b> (แจ้งเพื่อทราบ)', 'margin:22px 0 6px;color:#3b4458;')
          + table('<tr>' + th('รายการ', 'left', grey) + th('ประเภท', 'left', grey) + th('บาท', 'right', grey) + '</tr>' + x)
          + p('รับทั้งหมด ' + num(all) + (bits.length > 1 ? ' = ' + bits.join(' + ') : '') + (out ? ' &nbsp;·&nbsp; หลังหักโอนคืนเอเจนต์ ' + num(net) : '') + ' บาท', 'margin:10px 0 0;font-size:14px;color:#3b4458;') : '')
        + p('<i>Love Island Co.,Ltd. (Love Andaman)</i>', 'margin:22px 0 0;font-size:14px;')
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
    var back = O.get('/v1/after-trip', { date: w.date }).then(paybacks, function(){ return {}; });   // without it the payout stays one line per group
    return Promise.all([ask('vat'), ask('novat'), back]).then(function(x){
      if(mine !== seq) return;
      w.data = [groupOf(x[0], x[2]), groupOf(x[1], x[2])]; draw();
    }).then(null, function(e){ if(mine !== seq) return; w.error = (e && e.message) || 'error'; draw(); });
  }
  function compose(){
    var G = W.data, o = { date: W.date, pier: W.pier, stops: stopsOf(W.date, W.pier), groups: [
      Object.assign({}, G[0], { key: 'vat', label: 'มี VAT', acc: VAT_ACC }), Object.assign({}, G[1], { key: 'novat', label: 'ไม่มี VAT', acc: savedAcc().trim() })] };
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
  O.cashMail = { open: open, close: close, pick: pick, copy: copy, acc: acc, button: button, build: build, groupOf: groupOf, paybacks: paybacks, warnings: warnings,
    // the mail's look, shared with the towel income mail (85-ops-pier-towel-mail.js §towelMail)
    kit: { esc: esc, num: num, pierName: pierName, shortDate: shortDate, longDate: longDate, td: td, head: head, gap: gap, table: table, th: th, TINT: TINT, FONT: FONT, CSS: CSS } };
})();
