/* ════════════════════════════════════════════════════════════════════════════════════════════
   §chpDeal (2026-12-26) · Charter Price · ราคาที่สรุป: Net Rate ให้เอเจนต์ + Selling Price แนะนำ · ใบสรุปเป็นรูป
   owner (ภาพหน้าจริง): "คุณมีราคาแนะนำให้แล้ว แต่เราต้องมีราคาที่เราสรุปให้ เอเจ้น Net Rate
     และราคา Selling Price สำหรับ แนะนำ อาจกำหนดเป็น % และ เราปรับตัวเลขให้ลงตัว
     Copy line อาจเป็น Copy เป็นรูปใบสรุปรายละเอียดพร้อมราคา"

   · Net Rate = เงินที่เราได้จากเอเจนต์ · ตั้งต้น = ราคาแนะนำ (หักค่าคอมถ้าใส่ไว้) ปัดขึ้นให้ลงตัว · พิมพ์ทับได้ (_chp.net)
   · Selling Price = Net Rate + กี่ % (_chp.mk · ตั้งต้น CHP_DEAL_MK) ปัดขึ้นให้ลงตัว · พิมพ์ทับได้ (_chp.sell)
   · ปัดขึ้นเป็นหลัก 100 / 500 / 1,000 (_chp.rnd) · ตัวเลขที่พิมพ์ทับไม่ถูกปัด
   · ใบสรุป (ข้อความ LINE และรูป) เลือกได้ว่าส่งให้เอเจนต์ (Net + Selling) หรือลูกค้า (Selling อย่างเดียว) · _chp.aud
   · รูป = วาดบน canvas เอง ไม่พึ่งไลบรารี · คัดลอกลงคลิปบอร์ด ไม่ได้ก็ให้ดาวน์โหลด
   ไฟล์นี้โหลดหลัง 17-charter-price.js · ไม่เขียนข้อมูล
   ════════════════════════════════════════════════════════════════════════════════════════════ */
var CHP_DEAL_MK = 20;                     /* Selling = Net + 20% ถ้ายังไม่ได้ตั้ง */
var CHP_DEAL_RND = [100, 500, 1000];
function chpDealStep(){ var s = +_chp.rnd || 0; return CHP_DEAL_RND.indexOf(s) >= 0 ? s : 100; }
function chpDealUp(n){ var s = chpDealStep(); return Math.ceil((+n || 0) / s - 1e-9) * s; }
function chpDealMk(){ return (_chp.mk === '' || _chp.mk == null || !(+_chp.mk >= 0)) ? CHP_DEAL_MK : Math.min(300, +_chp.mk); }
function chpDeal(X){
  var netAuto = chpDealUp(X.tgt.price * (1 - X.comm)), net = (+_chp.net > 0) ? +_chp.net : netAuto;
  var mk = chpDealMk(), sellAuto = chpDealUp(net * (1 + mk / 100)), sell = (+_chp.sell > 0) ? +_chp.sell : sellAuto;
  var rev = net * (1 - X.R), profit = rev - X.cost, pct = rev > 0 ? profit / rev * 100 : 0, n = X.px.n;
  /* §chpDealGuard · ราคาที่พิมพ์ทับไม่ปรับตามต้นทุน · เทียบกับราคาคุ้มทุน/ขั้นต่ำทุกครั้ง (มุมมอง Sales ก็เห็นราคาขั้นต่ำอยู่แล้ว) */
  var got = net / Math.max(1e-9, 1 - X.comm), under = got < X.min.price - 0.5, lossP = got < X.be.price - 0.5;
  return { under:under, lossP:lossP, drift:((+_chp.net > 0) && Math.abs(net - netAuto) > 0.5), step:chpDealStep(), mk:mk, netAuto:netAuto, net:net, netMan:(+_chp.net > 0), sellAuto:sellAuto, sell:sell, sellMan:(+_chp.sell > 0),
           profit:profit, pct:pct, low:(pct < CHP_MIN - 1e-9), loss:(profit < 0),
           agent:sell - net, agentPct:(sell > 0 ? (sell - net) / sell * 100 : 0), netHead:(n ? net / n : 0), sellHead:(n ? sell / n : 0) };
}
function chpDealSet(k, v){
  var t = String(v == null ? '' : v).replace(/,/g, '').trim();
  if(k === 'net' || k === 'sell'){ _chp[k] = (+t > 0) ? Math.round(+t) : ''; if(k === 'net') _chp.sell = ''; }
  else if(k === 'mk'){ _chp.mk = (t === '' || !(+t >= 0)) ? '' : Math.min(300, +t); _chp.sell = ''; }
  else if(k === 'rnd'){ _chp.rnd = +t || 100; _chp.net = ''; _chp.sell = ''; }
  else if(k === 'aud'){ _chp.aud = (t === 'cu') ? 'cu' : ''; }
  else if(k === 'auto'){ _chp.net = ''; _chp.sell = ''; }
  chpRender();
}
function chpAud(){ return _chp.aud === 'cu' ? 'cu' : 'ag'; }
function chpDealCSS(){
  if(document.getElementById('chp-deal-css')) return;
  var H = '#view-charterprice ', st = document.createElement('style'); st.id = 'chp-deal-css';
  st.textContent = ''
    + H + '.chp-deal{margin-top:10px;border:1.5px solid #00BCDF;border-radius:12px;background:#F4FCFE;padding:9px 11px}'
    + H + '.chp-deal .hd{display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:800;letter-spacing:.12em;color:#006595;margin-bottom:6px}'
    + H + '.chp-deal .hd .chp-seg{margin-left:auto}' + H + '.chp-deal .hd .chp-seg button{height:24px;padding:0 8px;font-size:11.5px;letter-spacing:0}'
    + H + '.chp-deal .hd small{font-size:11px;font-weight:600;letter-spacing:0;color:#4D5A73}'
    + H + '.chp-dl{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:2px 8px;padding:4px 0}'
    + H + '.chp-dl + .chp-dl{border-top:1px dashed #BFE6F1}'
    + H + '.chp-dl .k{font-size:13.5px;font-weight:800;color:#000F4C;white-space:nowrap}' + H + '.chp-dl .k small{display:block;font-size:11px;font-weight:600;color:#4D5A73}'
    + H + '.chp-dl .mid{display:flex;align-items:center;gap:5px;justify-content:flex-end;font-size:12px;color:#4D5A73;white-space:nowrap}'
    + H + '.chp-dl .mid .chp-in{width:58px;height:30px;text-align:center;padding:0 4px}'
    + H + '.chp-dl .chp-in.big{width:112px;height:34px;font-size:16px;font-weight:800;color:#006595;text-align:right;padding:0 8px}'
    + H + '.chp-dl .chp-in.big.man{background:#FFF9E8;border-color:#E3B341}'
    + H + '.chp-dl .s{grid-column:1 / -1;font-size:11.5px;color:#4D5A73;text-align:right;line-height:1.25}'
    + H + '.chp-dl .s.ok{color:#11824B;font-weight:700}' + H + '.chp-dl .s.bad{color:#C0392B;font-weight:700}'
    + H + '.chp-dl .s a{color:#006595;text-decoration:underline;cursor:pointer;margin-left:6px;font-weight:600}'
    + H + '.chp-sp2{margin-top:10px;padding:9px 13px;border-radius:11px;background:#F1F5FA}'
    + H + '.chp-sp2 div{display:flex;align-items:baseline;gap:8px}' + H + '.chp-sp2 div + div{margin-top:3px;padding-top:4px;border-top:1px dashed #CBD3E0}'
    + H + '.chp-sp2 span{font-size:12.5px;color:#4D5A73;font-weight:600}' + H + '.chp-sp2 b{margin-left:auto;font-size:19px;font-weight:800;color:#006595}'
    + H + '.chp-sp2 .n b{font-size:16px;color:#000F4C}' + H + '.chp-sp2 small{display:block;text-align:right;font-size:11.5px;color:#4D5A73}'
    + H + '.chp-aud{display:flex;align-items:center;gap:7px;font-size:12px;color:#4D5A73;margin-right:auto}' + H + '.chp-aud .chp-seg button{height:30px;padding:0 10px;font-size:12px}'
    + H + '.chp-btn.img{background:#000F4C;color:#fff;border-color:#000F4C}'
    + H + '.chp-aud-w{color:#C0392B;font-size:11.5px;white-space:nowrap}' + H + '.chp-dl .s b{color:#006595}'
    + H + '.chp-foot{flex-wrap:nowrap;align-items:center}' + H + '.chp-foot .chp-btn{padding:8px 11px;font-size:12.5px;white-space:nowrap}'
    + '\n@media (max-width:760px){' + H + '.chp-foot{flex-wrap:wrap;display:flex}}'
    + '#chp-sheet{position:fixed;inset:0;z-index:99990;background:rgba(0,15,76,.55);display:flex;align-items:center;justify-content:center;padding:18px}'
    + '#chp-sheet .bx{background:#fff;border-radius:16px;padding:14px;max-width:560px;width:100%;max-height:100%;display:flex;flex-direction:column;gap:10px;box-shadow:0 20px 60px rgba(0,0,0,.35)}'
    + '#chp-sheet .pv{overflow:auto;border:1px solid #D5DDE9;border-radius:10px;min-height:0}' + '#chp-sheet img{display:block;width:100%}'
    + '#chp-sheet .st{font-size:13px;font-weight:700;color:#11824B}' + '#chp-sheet .st.no{color:#B26A00}'
    + '#chp-sheet .ac{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}'
    + '#chp-sheet button{padding:9px 16px;border-radius:10px;font:700 13.5px inherit;font-family:inherit;border:1px solid #B4BFD0;background:#fff;color:#000F4C;cursor:pointer}'
    + '#chp-sheet button.p{background:#000F4C;color:#fff;border-color:#000F4C}';
  document.head.appendChild(st);
}
/* กล่อง "ราคาที่สรุป" ในการ์ดราคาขาย · full = เห็นกำไร */
function chpDealHtml(X, full){
  chpDealCSS();
  var D = chpDeal(X), px = X.px, e = chpE;
  var rb = function(s){ return '<button type="button" class="' + (D.step === s ? 'on' : '') + '" data-rnd="' + s + '" onclick="chpDealSet(\'rnd\',' + s + ')">' + chpN(s) + '</button>'; };
  var h = '<div class="chp-deal" id="chp-deal"><div class="hd">' + chpL('ราคาที่สรุป', 'FINAL PRICES') + '<small>' + chpL('ปัดขึ้นหลัก', 'round up to') + '</small><span class="chp-seg">' + CHP_DEAL_RND.map(rb).join('') + '</span></div>';
  var ns = '';
  if(full) ns = '<div class="s ' + (D.loss || D.low ? 'bad' : 'ok') + '">' + (D.loss ? chpL('ขาดทุน ', 'Loss ') : chpL('กำไร ', 'Profit ')) + chpN(Math.abs(D.profit)) + ' ฿ · ' + (Math.round(D.pct * 10) / 10) + '%'
    + (D.low && !D.loss ? chpL(' · ต่ำกว่าขั้นต่ำ ', ' · below minimum ') + CHP_MIN + '%' : '') + (px.n ? ' · ' + chpN(D.netHead) + chpL(' ฿/คน', ' ฿/pax') : '') + '</div>';
  else if(px.n) ns = '<div class="s">' + chpN(D.netHead) + chpL(' ฿/คน', ' ฿/pax') + '</div>';
  /* §chpDealGuard · เตือนทั้งสองมุมมอง · บอกราคาอัตโนมัติเมื่อพิมพ์ทับ */
  if(D.under) ns += '<div class="s bad" id="chp-deal-warn">⚠︎ ' + (D.lossP && full ? chpL('ต่ำกว่าราคาคุ้มทุน · ขาดทุน', 'Below break-even · loss') : chpL('ต่ำกว่าราคาขั้นต่ำ ', 'Below the minimum price ') + chpN(X.min.price * (1 - X.comm)) + chpL(' · ต้องขออนุมัติ', ' · needs approval')) + '</div>';
  if(D.drift) ns += '<div class="s" id="chp-deal-drift">' + chpL('พิมพ์เอง · ไม่ปรับตามต้นทุน · ราคาอัตโนมัติตอนนี้ ', 'Typed · does not follow cost · auto price now ') + '<b>' + chpN(D.netAuto) + '</b></div>';
  h += '<div class="chp-dl"><span class="k">Net Rate<small>' + chpL('ให้เอเจนต์', 'to agent') + '</small></span><span class="mid"></span>'
    + '<input id="chp-net" class="chp-in big' + (D.netMan ? ' man' : '') + '" type="text" inputmode="numeric" value="' + chpN(D.net) + '" onchange="chpDealSet(\'net\',this.value)">' + ns + '</div>';
  h += '<div class="chp-dl"><span class="k">Selling Price<small>' + chpL('แนะนำ', 'suggested') + '</small></span><span class="mid">Net +<input id="chp-mk" class="chp-in" type="number" min="0" max="300" step="1" value="' + D.mk + '" onchange="chpDealSet(\'mk\',this.value)">%</span>'
    + '<input id="chp-sell" class="chp-in big' + (D.sellMan ? ' man' : '') + '" type="text" inputmode="numeric" value="' + chpN(D.sell) + '" onchange="chpDealSet(\'sell\',this.value)">'
    + '<div class="s">' + chpL('เอเจนต์ได้ ', 'Agent keeps ') + chpN(D.agent) + ' ฿ (' + (Math.round(D.agentPct * 10) / 10) + '%)' + (px.n ? ' · ' + chpN(D.sellHead) + chpL(' ฿/คน', ' ฿/pax') : '')
    + ((D.netMan || D.sellMan) ? '<a id="chp-deal-auto" onclick="chpDealSet(\'auto\')">' + chpL('กลับเป็นอัตโนมัติ', 'Back to auto') + '</a>' : '') + '</div></div>';
  return h + '</div>';
}
/* ราคาท้ายการ์ดสรุปรายการทริป */
function chpDealSumHtml(X){
  chpDealCSS();
  var D = chpDeal(X), px = X.px;
  return '<div class="chp-sp2" id="chp-sp2"><div class="n"><span>Net Rate ' + chpL('(ให้เอเจนต์)', '(to agent)') + '</span><b>' + chpN(D.net) + ' ฿</b></div>'
    + '<div><span>Selling Price ' + chpL('(แนะนำ)', '(suggested)') + '</span><b>' + chpN(D.sell) + ' ฿</b></div>'
    + '<small>' + chpL('รวม VAT แล้ว', 'VAT included') + (px.n ? chpL(' · เฉลี่ย ', ' · average ') + chpN(D.sellHead) + chpL(' ฿/คน', ' ฿/pax') : '') + '</small></div>';
}
/* บรรทัดราคาของข้อความ LINE */
function chpDealLines(X){
  var D = chpDeal(X), L = [], vat = chpL(' บาท (รวม VAT แล้ว)', ' THB (VAT included)');
  if(chpAud() === 'cu'){
    L.push(chpL('ราคาเหมาลำ: ', 'Private charter price: ') + chpN(D.sell) + vat);
    if(X.px.n) L.push(chpL('เฉลี่ย ', 'Average ') + chpN(D.sellHead) + chpL(' บาท/คน', ' THB per person'));
  } else {
    L.push('Net Rate: ' + chpN(D.net) + vat);
    L.push(chpL('Selling Price แนะนำ: ', 'Suggested selling price: ') + chpN(D.sell) + chpL(' บาท', ' THB') + (X.px.n ? chpL(' (เฉลี่ย ', ' (average ') + chpN(D.sellHead) + chpL(' บาท/คน)', ' THB per person)') : ''));
  }
  return L;
}
function chpDealFootHtml(X){
  chpDealCSS();
  var D = X ? chpDeal(X) : null;
  var a = chpAud(), b = function(k, t){ return '<button type="button" class="' + (a === k ? 'on' : '') + '" data-aud="' + k + '" onclick="chpDealSet(\'aud\',\'' + k + '\')">' + t + '</button>'; };
  return '<span class="chp-aud" id="chp-aud">' + chpL('ส่งให้', 'For') + '<span class="chp-seg">' + b('ag', chpL('เอเจนต์', 'Agent')) + b('cu', chpL('ลูกค้า', 'Customer')) + '</span>'
    + ((D && D.under) ? '<b class="chp-aud-w" id="chp-foot-warn">⚠︎ ' + chpL('Net ต่ำกว่าขั้นต่ำ', 'Net below minimum') + '</b>' : '') + '</span>';
}

/* ── ใบสรุปเป็นรูป ─────────────────────────────────────────────────────────────────────────── */
/* ข้อมูลของใบสรุป · แยกจากการวาด */
function chpSheetData(X){
  var px = X.px, pk = chpPlPier(X.pl), nm = String(X.pl.name || '').trim(), stops = null;
  var A = chpAddons(X.pl, X.T, X.zero), t = function(a){ return chpD(a.l) + ((a.id === 'van' && X.van && X.van.zone !== 'plan') ? ' (' + (X.van.zone === 'KL' ? 'Khaolak' : 'Phuket') + ')' : ''); };
  var mealOn = A.some(function(a){ return a.id === 'meal' && a.on; }), van = A.filter(function(a){ return a.id === 'van'; })[0];
  if(X.pl.custom && typeof chrSt === 'function') stops = chrSt().stops.map(function(x){ var d = chrStop(x.id); return { t:chrNm(d), lunch:!!(d.lunch && mealOn), land:!!x.lf }; });
  var boat = X.cls ? X.cls.type : (X.boat ? X.boat.name : ''), eng = (X.cls && X.cls.eng) ? X.cls.eng + chpL(' เครื่อง · ', ' engines · ') : '';
  var g = [];
  if(px.adFR) g.push(chpL('ต่างชาติ ผู้ใหญ่ ', 'Foreign adults ') + px.adFR);
  if(px.chFR) g.push(chpL('ต่างชาติ เด็ก ', 'Foreign children ') + px.chFR);
  if(px.adTH) g.push(chpL('ไทย ผู้ใหญ่ ', 'Thai adults ') + px.adTH);
  if(px.chTH) g.push(chpL('ไทย เด็ก ', 'Thai children ') + px.chTH);
  /* ของที่รวมอยู่ในราคาเหมาลำอยู่แล้ว · ดูจากบรรทัดต้นทุนที่มียอด (เรือ กัปตัน ลูกเรือ น้ำมัน = มีเสมอ) */
  var has = {}; X.C.rows.forEach(function(r){ if(r.amt > 0) has[r.id] = 1; });
  var base = [chpL('เรือเหมาลำ กัปตัน ลูกเรือ และน้ำมัน', 'Private boat, captain, crew and fuel')];
  if(has.guide) base.push(chpL('ไกด์ประจำเรือ', 'Tour guide'));
  if(has.park) base.push(chpL('ค่าธรรมเนียมอุทยาน', 'National park fees'));
  if(stops && stops.some(function(x){ return x.land; })) base.push(chpL('ค่าขึ้นเกาะ', 'Island landing fees'));
  if(has.ins) base.push(chpL('ประกันอุบัติเหตุ', 'Accident insurance'));
  if(has.gear) base.push(chpL('หน้ากากดำน้ำ', 'Snorkel mask'));
  if(has.ob || has.snk) base.push(chpL('เครื่องดื่มและของว่างบนเรือ', 'Drinks and snacks on board'));
  var tr = '';
  if(van) tr = van.on ? ((X.van && X.van.zone !== 'plan') ? (X.van.zone === 'KL' ? 'Khaolak' : 'Phuket') + ' · ' + X.van.vans + chpL(' คัน', X.van.vans === 1 ? ' van' : ' vans') : chpL('รวมรถรับส่ง', 'Included')) : chpL('ไม่รวม · ลูกค้าเดินทางมาท่าเรือเอง', 'Not included · guests come to the pier themselves');
  return { name:nm, custom:!!X.pl.custom, stops:stops, pier:pk ? chpPN(pk) : '', date:chpDateTH(_chp.date || chpToday()), boat:boat, eng:eng, cap:X.cap,
           pax:px.n, paxSub:g.join(' · '), transfer:tr,
           on:base.concat(A.filter(function(a){ return a.on; }).map(t)), off:A.filter(function(a){ return !a.on; }).map(t) };
}
function chpSheetWrap(g, txt, maxW){
  var out = [], cur = '', toks = String(txt).split(/(\s+)/).filter(function(s){ return s !== '' && s != null; });
  var push = function(){ if(cur.trim()) out.push(cur.trim()); cur = ''; };
  toks.forEach(function(tk){
    if(g.measureText(cur + tk).width <= maxW){ cur += tk; return; }
    push();
    if(g.measureText(tk).width <= maxW){ cur = tk.replace(/^\s+/, ''); return; }
    Array.from(tk).forEach(function(c){ if(g.measureText(cur + c).width > maxW) push(); cur += c; });
  });
  push();
  return out.length ? out : [''];
}
/* §chpSheetLook (2026-12-26) · owner: "ปรับหน้าตาหน่อย ให้สวยกว่านี้"
   การ์ดขาวมุมมนบนพื้นฟ้าอ่อน · หัวไล่สีกรมท่ามีคลื่น · เส้นทางเป็นจุดเรียงลำดับ · กล่องข้อมูล 3 ช่อง · ของที่รวมเป็นป้ายติ๊กถูก · กล่องราคาสีกรมท่า */
function chpSheetCanvas(X){
  var D = chpDeal(X), S = chpSheetData(X), cu = chpAud() === 'cu', W = 1080, M = 36, P = 84, FF = (getComputedStyle(document.body).fontFamily || 'sans-serif');
  var cv = document.createElement('canvas'), IW = W - 2 * P;
  var f = function(g, w, s){ g.font = w + ' ' + s + 'px ' + FF; };
  var ls = function(g, v){ try{ g.letterSpacing = v + 'px'; }catch(_){ } };
  var rr = function(g, x, y, w, h, r){ g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  var cap = function(g, t, x, y){ g.textAlign = 'left'; g.fillStyle = '#7C8AA3'; f(g, 700, 21); ls(g, 3); g.fillText(t, x, y); ls(g, 0); };
  var draw = function(g){
    var H = cv.height;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#E9F1F8'; g.fillRect(0, 0, W, H);
    /* การ์ด */
    g.save(); g.shadowColor = 'rgba(0,15,76,.16)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = '#FFFFFF'; rr(g, M, M, W - 2 * M, H - 2 * M, 40); g.fill(); g.restore();
    /* หัว */
    var HH = 268;
    g.save(); rr(g, M, M, W - 2 * M, H - 2 * M, 40); g.clip();
    var gr = g.createLinearGradient(M, M, W - M, M + HH); gr.addColorStop(0, '#000F4C'); gr.addColorStop(.6, '#0B3D91'); gr.addColorStop(1, '#0096C7');
    g.fillStyle = gr; g.fillRect(M, M, W - 2 * M, HH);
    var wave = function(y0, a, ph, col){ g.fillStyle = col; g.beginPath(); g.moveTo(M, M + HH);
      for(var x = M; x <= W - M; x += 8) g.lineTo(x, y0 + Math.sin((x / 150) + ph) * a + Math.sin((x / 61) + ph * 2) * a * .35);
      g.lineTo(W - M, M + HH); g.closePath(); g.fill(); };
    wave(M + HH - 62, 14, 0.4, 'rgba(255,255,255,.10)'); wave(M + HH - 40, 12, 2.1, 'rgba(255,255,255,.16)'); wave(M + HH - 16, 8, 4.0, '#FFFFFF');
    g.restore();
    g.fillStyle = '#8FE3F5'; f(g, 700, 23); ls(g, 9); g.fillText('LOVE ANDAMAN', P, M + 72); ls(g, 0);
    g.fillStyle = '#FFFFFF'; f(g, 800, 64); g.fillText('Private Charter', P, M + 146);
    g.fillStyle = 'rgba(255,255,255,.82)'; f(g, 500, 27); g.fillText(chpL('ใบเสนอราคาเหมาลำ', 'Quotation'), P, M + 190);
    /* ป้ายวันเดินทางมุมขวา */
    var qd = chpDateTH(chpToday()); f(g, 700, 26); var dw = g.measureText(qd).width + 56;
    g.fillStyle = 'rgba(255,255,255,.16)'; rr(g, W - P - dw, M + 52, dw, 62, 31); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; rr(g, W - P - dw, M + 52, dw, 62, 31); g.stroke();
    g.fillStyle = '#FFFFFF'; g.textAlign = 'center'; g.fillText(qd, W - P - dw / 2, M + 92);
    g.fillStyle = 'rgba(255,255,255,.75)'; f(g, 600, 20); g.fillText(chpL('วันที่เสนอราคา', 'Quoted on'), W - P - dw / 2, M + 142);
    g.textAlign = 'left';
    var y = M + HH + 50;
    /* หัวข้อ */
    var head = function(t){ g.fillStyle = '#00BCDF'; rr(g, P, y - 30, 8, 38, 4); g.fill(); g.fillStyle = '#000F4C'; f(g, 800, 33); g.textAlign = 'left'; g.fillText(t, P + 24, y); y += 40; };
    head(chpL('สรุปรายละเอียดการเดินทาง', 'Trip summary'));
    /* กล่องข้อมูลหลัก 3 ช่อง: วันเดินทาง · จำนวนลูกค้า · เรือ */
    var gap = 16, tw = (IW - 2 * gap) / 3, th = 132;
    var tile = function(n, k, v, s){
      var x = P + n * (tw + gap);
      g.fillStyle = '#F3F7FB'; rr(g, x, y, tw, th, 20); g.fill();
      cap(g, k, x + 22, y + 40);
      g.fillStyle = '#000F4C'; f(g, 800, 30); if(g.measureText(v).width > tw - 44) f(g, 800, 25); g.fillText(chpSheetWrap(g, v, tw - 44)[0], x + 22, y + 84);
      g.fillStyle = '#4D5A73'; f(g, 500, 21); g.fillText(chpSheetWrap(g, s, tw - 44)[0], x + 22, y + 114);
    };
    tile(0, chpL('วันเดินทาง', 'TRAVEL DATE'), S.date, chpL('ทริป 1 วัน', 'Day trip'));
    tile(1, chpL('จำนวนลูกค้า', 'GUESTS'), S.pax + chpL(' คน', ' pax'), chpL('เหมาลำ ไม่รวมกับกรุ๊ปอื่น', 'Private, not shared'));
    tile(2, chpL('เรือ', 'BOAT'), S.boat, S.eng + chpL('จุ ', 'up to ') + S.cap + chpL(' คน', ' pax'));
    y += th + 30;
    /* ตารางรายละเอียด */
    var row = function(k, v){
      if(!v) return;
      f(g, 700, 27); var L = chpSheetWrap(g, v, IW - 250);
      g.fillStyle = '#6B7890'; f(g, 600, 24); g.fillText(k, P, y + 30);
      g.fillStyle = '#000F4C'; f(g, 700, 27); L.forEach(function(l, i){ g.fillText(l, P + 250, y + 30 + i * 38); });
      y += 30 + (L.length - 1) * 38 + 22;
      g.strokeStyle = '#E4EAF2'; g.lineWidth = 2; g.beginPath(); g.moveTo(P, y); g.lineTo(P + IW, y); g.stroke();
      y += 8;
    };
    g.strokeStyle = '#E4EAF2'; g.lineWidth = 2; g.beginPath(); g.moveTo(P, y); g.lineTo(P + IW, y); g.stroke(); y += 8;
    row(chpL('โปรแกรม', 'Programme'), S.custom ? chpL('Private Charter · จัดเส้นทางตามที่ลูกค้าต้องการ', 'Private Charter · custom route') : S.name);
    row(chpL('ออกจากท่าเรือ', 'Departs from'), S.pier);
    row(chpL('ลูกค้า', 'Guests'), S.pax + chpL(' คน', ' pax') + (S.paxSub ? ' · ' + S.paxSub : ''));
    row(chpL('รถรับส่งโรงแรม', 'Hotel transfer'), S.transfer);
    y += 66;
    /* เส้นทาง · จุดเรียงลำดับ */
    if(S.stops && S.stops.length){
      head(chpL('เส้นทาง', 'Route'));
      y += 14;
      var pts = [{ t:S.pier || chpL('ท่าเรือ', 'Pier'), end:1 }].concat(S.stops.map(function(x, i){ return { t:x.t, n:i + 1, lunch:x.lunch }; })).concat([{ t:chpL('กลับท่าเรือ', 'Back to pier'), end:1 }]);
      var cx = P + 22, step = 58;
      g.strokeStyle = '#BFE6F1'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, y); g.lineTo(cx, y + step * (pts.length - 1)); g.stroke();
      pts.forEach(function(p, i){
        var cy = y + step * i;
        if(p.end){ g.fillStyle = '#000F4C'; g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill(); g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(cx, cy, 5.5, 0, Math.PI * 2); g.fill(); }
        else { g.fillStyle = '#00A9CE'; g.beginPath(); g.arc(cx, cy, 20, 0, Math.PI * 2); g.fill(); g.fillStyle = '#FFFFFF'; f(g, 800, 22); g.textAlign = 'center'; g.fillText(String(p.n), cx, cy + 8); g.textAlign = 'left'; }
        g.fillStyle = p.end ? '#4D5A73' : '#000F4C'; f(g, p.end ? 600 : 800, p.end ? 26 : 30);
        var nm = chpSheetWrap(g, p.t, IW - 260)[0]; g.fillText(nm, P + 66, cy + 10);
        if(p.lunch){
          var lx = P + 66 + g.measureText(nm).width + 18, lt = chpL('มื้อเที่ยง', 'Lunch'); f(g, 700, 21); var lw = g.measureText(lt).width + 30;
          g.fillStyle = '#FFF1DD'; rr(g, lx, cy - 18, lw, 36, 18); g.fill(); g.fillStyle = '#B45F06'; g.fillText(lt, lx + 15, cy + 8);
        }
      });
      y += step * (pts.length - 1) + 84;
    }
    head(chpL('ราคานี้รวมอะไรบ้าง', 'What is included'));
    y -= 6;
    /* ป้ายของที่รวม / ไม่รวม */
    var pills = function(title, arr, on){
      if(!arr.length) return;
      if(title){ cap(g, title, P, y); y += 22; }
      var x = P, ph = 54;
      f(g, 700, 25);
      arr.forEach(function(t){
        var w = Math.min(IW, g.measureText(t).width + 78);
        if(x + w > P + IW + 1){ x = P; y += ph + 12; }
        g.fillStyle = on ? '#E6F8EE' : '#F1F3F7'; rr(g, x, y, w, ph, 27); g.fill();
        g.fillStyle = on ? '#12A150' : '#A3ADBF'; g.beginPath(); g.arc(x + 29, y + ph / 2, 13, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#FFFFFF'; g.lineWidth = 3.5; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
        if(on){ g.moveTo(x + 23, y + ph / 2 + 1); g.lineTo(x + 27.5, y + ph / 2 + 5.5); g.lineTo(x + 35.5, y + ph / 2 - 4.5); }
        else { g.moveTo(x + 24, y + ph / 2 - 5); g.lineTo(x + 34, y + ph / 2 + 5); g.moveTo(x + 34, y + ph / 2 - 5); g.lineTo(x + 24, y + ph / 2 + 5); }
        g.stroke();
        g.fillStyle = on ? '#0B5F33' : '#6B7890'; f(g, 700, 25); g.fillText(chpSheetWrap(g, t, IW - 78)[0], x + 52, y + 36);
        x += w + 12;
      });
      y += ph + 40;
    };
    pills('', S.on, true);
    pills(chpL('ไม่รวม', 'NOT INCLUDED'), S.off, false);
    y += 4;
    /* กล่องราคา */
    var bh = cu ? 216 : 300, bx = P + 40, rx = W - P - 40;
    var pg = g.createLinearGradient(P, y, W - P, y + bh); pg.addColorStop(0, '#000F4C'); pg.addColorStop(1, '#0B3D91');
    g.save(); g.shadowColor = 'rgba(0,15,76,.28)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = pg; rr(g, P, y, IW, bh, 30); g.fill(); g.restore();
    g.save(); rr(g, P, y, IW, bh, 30); g.clip(); g.fillStyle = 'rgba(0,188,223,.20)'; g.beginPath(); g.arc(W - P - 30, y - 10, 150, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,.05)'; g.beginPath(); g.arc(P + 60, y + bh + 30, 130, 0, Math.PI * 2); g.fill(); g.restore();
    var vat = chpL('รวม VAT แล้ว', 'VAT included');
    if(cu){
      g.textAlign = 'left'; g.fillStyle = '#8FE3F5'; f(g, 700, 23); ls(g, 4); g.fillText(chpL('ราคาเหมาลำ', 'CHARTER PRICE'), bx, y + 64); ls(g, 0);
      g.fillStyle = 'rgba(255,255,255,.75)'; f(g, 500, 24); g.fillText(vat, bx, y + 104);
      g.textAlign = 'right'; g.fillStyle = '#FFFFFF'; f(g, 800, 84); g.fillText(chpN(D.sell), rx - 46, y + 118);
      f(g, 700, 40); g.fillStyle = '#8FE3F5'; g.fillText('฿', rx, y + 116);
      if(S.pax){ g.fillStyle = 'rgba(255,255,255,.80)'; f(g, 600, 26); g.fillText(chpL('เฉลี่ย ', 'Average ') + chpN(D.sellHead) + chpL(' บาท ต่อคน', ' THB per person'), rx, y + 172); }
    } else {
      g.textAlign = 'left'; g.fillStyle = '#8FE3F5'; f(g, 700, 23); ls(g, 4); g.fillText('NET RATE', bx, y + 64); ls(g, 0);
      g.fillStyle = 'rgba(255,255,255,.75)'; f(g, 500, 24); g.fillText(chpL('ราคาสำหรับเอเจนต์ · ', 'Agent price · ') + vat, bx, y + 104);
      g.textAlign = 'right'; g.fillStyle = '#FFFFFF'; f(g, 800, 84); g.fillText(chpN(D.net), rx - 46, y + 118);
      f(g, 700, 40); g.fillStyle = '#8FE3F5'; g.fillText('฿', rx, y + 116);
      g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(bx, y + 162); g.lineTo(rx, y + 162); g.stroke(); g.setLineDash([]);
      g.textAlign = 'left'; g.fillStyle = '#FFFFFF'; f(g, 700, 29); g.fillText(chpL('Selling Price แนะนำ', 'Suggested selling price'), bx, y + 218);
      if(S.pax){ g.fillStyle = 'rgba(255,255,255,.72)'; f(g, 500, 23); g.fillText(chpL('เฉลี่ย ', 'Average ') + chpN(D.sellHead) + chpL(' บาท ต่อคน', ' THB per person'), bx, y + 254); }
      g.textAlign = 'right'; g.fillStyle = '#8FE3F5'; f(g, 800, 50); g.fillText(chpN(D.sell) + ' ฿', rx, y + 236);
    }
    y += bh + 56;
    g.textAlign = 'center'; g.fillStyle = '#8A96AB'; f(g, 500, 21);
    g.fillText(chpL('ราคา ณ วันที่ ', 'Quoted on ') + chpDateTH(chpToday()) + chpL(' · ราคาอาจเปลี่ยนตามวันเดินทางและเรือที่ว่าง', ' · subject to travel date and boat availability'), W / 2, y);
    g.textAlign = 'left';
    return y + 40 + M;
  };
  cv.width = W; cv.height = 600;
  var h = draw(cv.getContext('2d'));
  cv.height = Math.ceil(h);
  draw(cv.getContext('2d'));
  return cv;
}
function chpSheetClose(){ var o = document.getElementById('chp-sheet'); if(o) o.remove(); }
function chpSheetName(X){ return 'charter-' + (_chp.date || chpToday()) + '-' + (chpAud() === 'cu' ? 'customer' : 'agent') + '.png'; }
function chpSheetSave(){
  var o = document.getElementById('chp-sheet'); if(!o) return;
  var a = document.createElement('a'); a.href = o.querySelector('img').src; a.download = o.getAttribute('data-name') || 'charter.png';
  document.body.appendChild(a); a.click(); a.remove();
}
function chpSheetCopy(cv){
  var set = function(ok){ var s = document.querySelector('#chp-sheet .st'); if(!s) return;
    s.className = 'st' + (ok ? '' : ' no');
    s.textContent = ok ? chpL('คัดลอกรูปแล้ว · วางใน LINE ได้เลย', 'Image copied. Paste it in LINE.') : chpL('เบราว์เซอร์นี้คัดลอกรูปไม่ได้ · กดดาวน์โหลดแทน', 'This browser cannot copy images. Use Download.'); };
  try{
    if(!(navigator.clipboard && navigator.clipboard.write && typeof ClipboardItem === 'function')){ set(false); return; }
    var blob = new Promise(function(res, rej){ cv.toBlob(function(b){ b ? res(b) : rej(new Error('no blob')); }, 'image/png'); });
    navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function(){ set(true); }, function(){ set(false); });
  }catch(_){ set(false); }
}
function chpSheet(){
  var X = chpCompute(); if(!X) return;
  chpDealCSS(); chpSheetClose();
  if(typeof chpHCopied === 'function') chpHCopied();   /* §chpHist · ราคาที่ส่งออก = เก็บในประวัติ */
  var cv = chpSheetCanvas(X), o = document.createElement('div'); o.id = 'chp-sheet'; o.setAttribute('data-name', chpSheetName(X));
  o.innerHTML = '<div class="bx"><div class="pv"><img alt=""></div><div class="st"></div><div class="ac">'
    + '<button type="button" onclick="chpSheetClose()">' + chpL('ปิด', 'Close') + '</button>'
    + '<button type="button" id="chp-sheet-dl" onclick="chpSheetSave()">' + chpL('ดาวน์โหลด', 'Download') + '</button>'
    + '<button type="button" class="p" id="chp-sheet-cp">' + chpL('คัดลอกรูปอีกครั้ง', 'Copy image again') + '</button></div></div>';
  o.querySelector('img').src = cv.toDataURL('image/png');
  o.addEventListener('click', function(ev){ if(ev.target === o) chpSheetClose(); });
  o.querySelector('#chp-sheet-cp').addEventListener('click', function(){ chpSheetCopy(cv); });
  document.body.appendChild(o);
  chpSheetCopy(cv);
}
