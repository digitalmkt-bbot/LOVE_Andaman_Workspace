/* ════════════════════════════════════════════════════════════════════════
   §towelMail (2026-12-31) · pier equipment page, header · "อีเมลผ้าเช็ดตัว"
   Staff typed the day's towel income e-mail by hand. The money is what the sign-out sheets keep back: the "หัก ฿" column of a row
   that took towels. Checked against the owner's own mail of 17 Dec 2026 (Tub Lamu): guests 2 towels 200, guides 5 towels 50.
     guests (a booking row)        → รายได้ผ้าเช็ดตัว
     guides / staff (added rows)   → รายได้ซักผ้าเช็ดตัว · an added row at 100 baht a towel or more is a guest without a booking
   A sheet row knows how many towels, not which kind: the kind is named only when one kind on that boat's sheet can cover the row.
   Read when the window opens: the day's boats (the page's own read when it has one, §towelFast), then the sheets that kept money back. Nothing is sent or saved. The look and
   the copy are the cash e-mail's (59d §cashMail, laOps.cashMail.kit). Classic script · after 59d and 48.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O || !O.cashMail || !O.cashMail.kit) return;
  var K = O.cashMail.kit, esc = K.esc, num = K.num, GUEST_PRICE = 100;
  function n(v){ return Number.isFinite(+v) ? +v : 0; }
  function list(v){ return Array.isArray(v) ? v : []; }

  /* boats = [{ name, sheet }] · towels = { itemId: label } → the two groups, the source rows and what was kept back for other gear */
  function sumUp(boats, towels){
    var G = { guest: { qty: 0, amt: 0, kinds: {} }, wash: { qty: 0, amt: 0, kinds: {} } }, src = [], other = 0, lost = [];
    boats.forEach(function(b){
      var sheet = b.sheet || {}, split = (sheet.split || {}).issued || {};
      list(sheet.lines).forEach(function(l){
        var cut = n(l.deduction_a) + n(l.deduction_b); if(!(cut > 0)) return;
        var iss = (l.qty || {}).issued || {}, ret = (l.qty || {}).returned || {}, q = n(iss.towel);
        if(!q){ other += cut; return; }
        var g = l.booking_id || cut / q >= GUEST_PRICE ? 'guest' : 'wash';
        var can = Object.keys(towels).filter(function(id){ return n(split[id]) >= q; });
        var kind = can.length === 1 ? towels[can[0]] : 'ผ้าเช็ดตัว';
        var X = G[g], k = X.kinds[kind] = X.kinds[kind] || { name: kind, qty: 0, amt: 0 };
        X.qty += q; X.amt += cut; k.qty += q; k.amt += cut;
        var who = l.label || l.agent_code || '-';
        src.push({ g: g, boat: b.name, who: who, qty: q, amt: cut });
        if(Object.keys(iss).some(function(x){ return n(ret[x]) < n(iss[x]); })) lost.push(b.name + ' · ' + who);
      });
    });
    ['guest', 'wash'].forEach(function(g){ G[g].kinds = Object.keys(G[g].kinds).map(function(k){ return G[g].kinds[k]; }).sort(function(a, b){ return b.amt - a.amt; }); });
    return { guest: G.guest, wash: G.wash, total: G.guest.amt + G.wash.amt, src: src, other: other, lost: lost };
  }

  function build(o){
    var S = o.sum, name = K.pierName(o.pier), cyan = 'background:#00BCDF;color:#000F4C;', h = '', i = 0;
    function row(a, q, v, s){ return '<tr>' + K.td(a, s) + K.td(q, 'text-align:right;white-space:nowrap;' + (s || '')) + K.td(v, 'text-align:right;white-space:nowrap;' + (s || '')) + '</tr>'; }
    function wide(x){ return x.replace('colspan="2"', 'colspan="3"'); }
    function group(title, g, t){
      if(!g.qty) return;
      i++;
      h += (h ? wide(K.gap()) : '') + wide(K.head('<b>' + i + '. ' + title + '</b>', t));
      g.kinds.forEach(function(k){ h += row(esc(k.name), num(k.qty) + ' ผืน', num(k.amt), 'padding-left:20px;'); });
      h += row('ยอดรวม', num(g.qty) + ' ผืน', num(g.amt), 'background:' + t[2] + ';font-weight:bold;');
    }
    group('รายได้ผ้าเช็ดตัว', S.guest, K.TINT.vat);
    group('รายได้ซักผ้าเช็ดตัว', S.wash, K.TINT.novat);
    var p = function(t, s){ return '<p style="' + K.FONT + 'font-size:15px;color:#111111;margin:0 0 14px;' + (s || '') + '">' + t + '</p>'; };
    return {
      subject: 'รายได้ผ้าเช็ดตัวและรายได้ซักผ้าเช็ดตัว ' + name + ' ' + K.shortDate(o.date) + ' รวม ' + num(S.total) + ' บาท', empty: !h,
      html: p('เรียน') + p('รายได้ผ้าเช็ดตัวและรายได้ซักผ้าเช็ดตัว <b>ท่า' + esc(name) + '</b> ' + K.longDate(o.date) + (h ? ' มีรายการดังนี้' : ' ไม่มีรายได้'))
        + (h ? K.table('<tr>' + K.th('รายการ', 'left', cyan) + K.th('จำนวน', 'right', cyan + 'width:110px;') + K.th('บาท', 'right', cyan + 'width:130px;') + '</tr>' + h + wide(K.gap())
          + row('รวมทั้งหมด', num(S.guest.qty + S.wash.qty) + ' ผืน', num(S.total) + ' บาท', cyan + 'font-weight:bold;font-size:17px;padding-top:9px;padding-bottom:9px;')) : '')
        + p('<i>Love Island Co.,Ltd. (Love Andaman)</i>', 'margin:22px 0 0;font-size:14px;')
    };
  }
  /* day = the day's boats answer */
  function warnings(day, S){
    var L = list(day.boats), names = function(f){ return L.filter(f).map(function(b){ return b.boat_name || b.boat_id; }); }, W = [];
    var none = names(function(b){ return !b.sheet_status; }), draft = names(function(b){ return b.sheet_status === 'draft'; }), open = names(function(b){ return n(b.deposits && b.deposits.rows_open) > 0; });
    if(none.length) W.push('ยังไม่มีใบเบิก-คืน: ' + none.join(', '));
    if(draft.length) W.push('ใบเบิก-คืนยังเป็นร่าง: ' + draft.join(', '));
    if(open.length) W.push('ยังปิดเงินมัดจำไม่ครบ ยอดอาจเพิ่ม: ' + open.join(', '));
    if(S.lost.length) W.push('แถวที่คืนของไม่ครบ ยอดหักอาจมีค่าของหายปน: ' + S.lost.join(', '));
    if(S.other) W.push('มียอดหักของแถวที่ไม่ได้เบิกผ้า ' + num(S.other) + ' บาท ไม่อยู่ในอีเมล');
    return W;
  }

  /* ── the window ── */
  var W = null, seq = 0;
  function el(id){ return document.getElementById(id); }
  var CSS = K.CSS.replace(/#cashmail/g, '#towelmail')
    + '#towelmail .cm-src{margin-top:22px;padding-top:12px;border-top:1px dashed #cfd6e4;font-size:12.5px;color:#5a6479;line-height:1.7}#towelmail .cm-src b{color:#000F4C}';
  function close(){ seq++; W = null; var o = el('towelmail-ov'); if(o) o.remove(); document.removeEventListener('keydown', onKey); }
  function onKey(e){ if(e.key === 'Escape') close(); }
  function open(){
    if(!O.enabled()) return undefined;
    close();
    W = { date: window._poDate, pier: window._poPier };
    var o = document.createElement('div'); o.id = 'towelmail-ov';
    o.innerHTML = '<style>' + CSS + '</style><div id="towelmail" role="dialog" aria-modal="true" aria-label="อีเมลรายได้ผ้าเช็ดตัว"></div>';
    o.addEventListener('mousedown', function(e){ if(e.target === o) close(); });
    document.body.appendChild(o); document.addEventListener('keydown', onKey);
    return read();
  }
  /* §towelFast · the day's read is the slow one (every booking of the day, the pier's whole stock history: 2-7 s) and the page already
     holds it: start from that and read only the sheets that kept money back. A page read older than FRESH_MS is checked behind the
     mail on screen, and the mail is drawn again if another desk changed the day. No page read (just written) = read first, as before. */
  var FRESH_MS = 60000;
  function sign(day){ return list(day.boats).map(function(b){ var d = b.deposits || {}; return [b.boat_id, b.sheet_status || '', n(d.received), n(d.returned), n(d.deducted), n(d.rows_open)].join(':'); }).sort().join('|'); }
  function read(){
    if(!W) return undefined;
    var mine = ++seq, w = W, base = '/v1/pier-office/' + encodeURIComponent(w.pier) + '/days/' + encodeURIComponent(w.date);
    function askDay(){ return O.get(base + '/boats'); }
    function show(day){
      var cut = list(day.boats).filter(function(b){ return n(b.deposits && b.deposits.deducted) > 0; });
      return Promise.all(cut.map(function(b){ return O.get(base + '/sheets/' + encodeURIComponent(b.boat_id)).then(function(s){ return { name: b.boat_name || b.boat_id, sheet: s }; }); }))
        .then(function(boats){
          if(mine !== seq) return;
          var towels = {}; list(window.poItemsAll(w.pier)).forEach(function(i){ if(i.kind === 'towel') towels[i.id] = i.label || 'ผ้าเช็ดตัว'; });
          w.sum = sumUp(boats, towels); w.warn = warnings(day, w.sum); w.mail = build({ date: w.date, pier: w.pier, sum: w.sum }); draw();
        });
    }
    w.mail = null; w.error = ''; w.note = ''; draw();
    var held = O.pierDayRead ? O.pierDayRead(w.pier, w.date) : null;
    if(held && !held.boats.length) held = null;
    var old = held && Date.now() - held.at > FRESH_MS;
    return (held ? Promise.resolve(held) : askDay()).then(function(day){
      if(old) w.note = 'กำลังเช็กยอดล่าสุด…';
      return show(day);
    }).then(function(){
      if(!old || mine !== seq) return undefined;
      return askDay().then(function(day){
        if(mine !== seq) return undefined;
        if(sign(day) === sign(held)){ w.note = ''; note(); return undefined; }
        w.note = 'มีการแก้ใบเบิก-คืน กำลังอัปเดตยอด…'; note();
        return show(day).then(function(){ if(mine !== seq) return; w.note = 'ยอดเพิ่งอัปเดต ถ้าคัดลอกไปแล้วให้คัดลอกใหม่'; note(); });
      }).then(null, function(){ if(mine !== seq) return; w.note = 'เช็กยอดล่าสุดไม่สำเร็จ ยอดนี้อาจไม่ใช่ล่าสุด'; note(); });
    }).then(null, function(e){ if(mine !== seq) return; w.error = (e && e.message) || 'error'; draw(); });
  }
  function note(){ var x = el('towelmail-note'); if(x && W){ x.textContent = W.note || ''; x.style.display = W.note ? '' : 'none'; } }
  function draw(){
    var box = el('towelmail'); if(!box || !W) return;
    var M = W.mail, off = M ? '' : ' disabled';
    box.innerHTML = '<div class="cm-h"><b>อีเมลรายได้ผ้าเช็ดตัว · ' + esc(K.pierName(W.pier)) + ' · ' + esc(K.shortDate(W.date)) + '</b>'
      + '<button type="button" onclick="laOps.towelMail.close()" aria-label="ปิด">✕</button></div>'
      + '<div class="cm-b"><button type="button" class="go" onclick="laOps.towelMail.copy(\'body\')"' + off + '>คัดลอกเนื้อหาอีเมล</button>'
      + '<button type="button" onclick="laOps.towelMail.copy(\'subject\')"' + off + '>คัดลอกหัวข้อ</button><span id="towelmail-msg" role="status" style="font-size:13px;font-weight:600"></span></div>'
      + '<div id="towelmail-note" class="cm-w" role="status"' + (M && W.note ? '' : ' style="display:none"') + '>' + esc(W.note || '') + '</div>'
      + (M ? W.warn.map(function(t){ return '<div class="cm-w">' + esc(t) + '</div>'; }).join('')
        + '<div class="cm-s"><i>หัวข้อ: </i><b id="towelmail-subject">' + esc(M.subject) + '</b></div><div class="cm-m"><div id="towelmail-body">' + M.html + '</div>'
        + (W.sum.src.length ? '<div class="cm-src"><b>ที่มาของยอด</b> (ไม่อยู่ในอีเมล) · ช่อง "หัก ฿" ในใบเบิก-คืน<br>'
          + W.sum.src.map(function(r){ return esc(r.boat) + ' · ' + esc(r.who) + ' · ' + num(r.qty) + ' ผืน · ' + num(r.amt) + ' บาท' + (r.g === 'wash' ? ' (ค่าซัก)' : ''); }).join('<br>') + '</div>' : '') + '</div>'
        : '<div class="cm-m">' + (W.error ? 'โหลดยอดไม่สำเร็จ · ' + esc(W.error) + ' <button type="button" onclick="laOps.towelMail.read()">ลองใหม่</button>' : 'กำลังโหลดยอด…') + '</div>');
  }
  /* a selection copy keeps the table and the colours, as the cash e-mail */
  function copy(what){
    var node = el('towelmail-' + what), msg = el('towelmail-msg'), ok = false; if(!node) return;
    var s = window.getSelection(), r = document.createRange(); r.selectNodeContents(node); s.removeAllRanges(); s.addRange(r);
    try{ ok = document.execCommand('copy'); }catch(_){}
    if(ok) s.removeAllRanges();
    if(msg) msg.textContent = ok ? (what === 'body' ? 'คัดลอกเนื้อหาแล้ว วางในเมลได้เลย' : 'คัดลอกหัวข้อแล้ว') : 'เลือกไว้ให้แล้ว กด Ctrl+C หรือ ⌘C';
  }

  /* the button stands in the page header, before "ปิดวัน": the money comes from the same day's sheets */
  var bar0 = window.poDayCloseBar;
  if(typeof bar0 === 'function') window.poDayCloseBar = function(boats){
    var h = bar0.apply(this, arguments);
    return O.enabled() && list(boats).length ? '<button type="button" class="pod-chip" onclick="laOps.towelMail.open()" title="อีเมลรายได้ผ้าเช็ดตัวของวันที่เลือก พร้อมคัดลอกไปวางในเมล">✉ อีเมลผ้าเช็ดตัว</button>' + h : h;
  };
  O.towelMail = { open: open, close: close, read: read, copy: copy, build: build, sumUp: sumUp, warnings: warnings };
})();
