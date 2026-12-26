/* ══ §chpHist (2026-12-23) · ประวัติการคิดราคาของหน้า Charter Price ═══════════════════════════════
   owner: "หน้านี้ มันน่าจะมีประวัติการคิดราคาให้ด้วยนะ เวลาจะกดกลับไปดู ไปดูได้"

   เก็บเมื่อไหร่ · กด "คัดลอกสรุปราคาไป LINE" (เก็บให้เอง) หรือกด "บันทึกราคา" (ใส่ชื่อลูกค้าได้) · ค่าเดิมกดซ้ำไม่เก็บซ้ำ
   เก็บอะไร    · ตัวเลขที่จอแสดงตอนนั้น (ไม่คิดใหม่ตอนเปิดดู) + ค่าที่กรอก (ไว้เปิดกลับมาคิดต่อ)
   เก็บที่ไหน  · operation-backend GET|POST /v1/charter-quotes · PATCH|DELETE /v1/charter-quotes/{id} · ทุกคนในออฟฟิศเห็นชุดเดียวกัน
                 ฝั่งต้นทุน (cost) server ส่งให้เฉพาะบัญชีที่เปิดหน้า ต้นทุน & จุดคุ้มทุน ได้
   เปิดกลับมา  · เติมค่าที่กรอกไว้ลงเครื่องคิดเลข แล้วขึ้นแถบเทียบ ราคาตอนนั้น กับ ราคาที่คิดด้วยต้นทุนวันนี้
   โหลดหลัง 17-charter-price.js · classic script · ฟังก์ชันขึ้นต้น chpH
   ═════════════════════════════════════════════════════════════════════════════════════════ */
var _chpH = { open:false, rows:[], more:false, q:'', mine:false, sel:'', loading:false, err:'', seq:0, timer:null, sig:'', savedId:'', from:null, naming:null, del:false };

function chpHOn(){ var O = window.laOps; return !!(O && typeof O.enabled === 'function' && O.enabled()) && !window.__laEmbedToken; }
function chpHCall(m, p, b){ var O = window.laOps; return m === 'GET' ? O.get(p) : O.queue(function(){ return O.call(m, p, b); }); }
function chpHToast(t, sub){ if(typeof laSaveToast === 'function') laSaveToast({ kind:'success', title:t, status:'OK', sub:sub || '', dur:3500 }); }
function chpHFail(t, e){ if(window.laOps && laOps.fail) laOps.fail(t, e); }
function chpHPath(id){ return '/v1/charter-quotes/' + encodeURIComponent(id); }

/* ── เก็บ ─────────────────────────────────────────────────────────────────────────────────── */
/* ค่าที่กรอก · ค่าที่ระบบเลือกให้ (ประเภทเรือ ของเสริม โซนรถ) เก็บเป็นค่าจริง ค่าตั้งต้นเปลี่ยนวันหลังก็เปิดกลับมาได้เหมือนเดิม
   ราคาน้ำมัน / จำนวนคัน / ราคารถ เก็บเฉพาะที่ผู้ใช้แก้เอง */
function chpHInputs(X){
  var off = {}; chpAddons(X.pl, X.T).forEach(function(a){ off[a.id] = a.on ? 0 : 1; });
  var I = { pid:X.pl.id, date:_chp.date, adFR:X.px.adFR, chFR:X.px.chFR, adTH:X.px.adTH, chTH:X.px.chTH, off:off, comm:+_chp.comm || 0, fuel:_chp.fuel,
    own:chpOwn(X.pl), bcls:X.cls ? X.cls.key : '', pick:X.picked ? X.picked.id : '', vz:chpVanZone(), vn:_chp.vn, vr:_chp.vr,
    mode:_chp.mode, target:_chp.target, thb:_chp.thb, offer:_chp.offer };
  ['net','sell','mk','rnd','aud'].forEach(function(k){ if(_chp[k] !== '' && _chp[k] != null) I[k] = _chp[k]; });   /* §chpDeal · ราคาที่สรุป (เฉพาะที่ตั้งเอง) */
  if(Object.keys(_chp.au || {}).length) I.au = Object.assign({}, _chp.au);   /* §chpAddPrice · ราคาของเสริมที่แก้เอง */
  if(X.pl.custom) I.cr = JSON.parse(JSON.stringify(chrSt()));   /* §chpRoute · เส้นทางที่จัดเอง */
  return I;
}
function chpHBody(X, source, customer){
  var A = chpAddons(X.pl, X.T, X.zero), r2 = function(n){ return Math.round((+n || 0) * 100) / 100; };
  var pr = function(x){ return x ? { price:r2(x.price), profit:r2(x.profit), pct:Math.round((+x.pct || 0) * 10) / 10 } : null; };
  return { source:source, customer:customer || null, plan_id:String(X.pl.id), programme:String(X.pl.name || X.pl.id).trim() || String(X.pl.id), travel_date:_chp.date || chpToday(), pax:X.px.n, price:r2(X.tgt.price),
    inputs:chpHInputs(X),
    shown:{ pier:chpPlPier(X.pl) || '', color:ctPlanCol(X.pl) || '', px:{ adFR:X.px.adFR, chFR:X.px.chFR, adTH:X.px.adTH, chTH:X.px.chTH },
      boat:X.cls ? { type:X.cls.type, eng:X.cls.eng, name:X.picked ? X.picked.name : '', cap:X.cap, own:chpOwn(X.pl) } : (X.boat ? { type:'', eng:0, name:X.boat.name, cap:X.cap, own:'' } : null),
      on:A.filter(function(a){ return a.on; }).map(function(a){ return a.l; }), off:A.filter(function(a){ return !a.on; }).map(function(a){ return a.l; }),
      van:X.van ? { zone:X.van.zone, vans:X.van.vans } : null, comm:Math.round(X.comm * 1000) / 10, mode:_chp.mode, target:_chp.mode === 'thb' ? +_chp.thb || 0 : +_chp.target || 0,
      min:pr(X.min), tgt:pr(X.tgt), offer:pr(X.offer), minPct:CHP_MIN, line:chpLineText(X) },
    cost:{ total:r2(X.cost), be:r2(X.be.price), fuel:+X.ctx.fuel || 0, boat:X.boat ? X.boat.name : '', groups:X.groups.map(function(g){ return { g:g.g, net:r2(g.net) }; }) } };
}
function chpHSig(b){ return JSON.stringify([b.inputs, b.price, b.cost.total]); }
/* คืน promise ของแถวที่เก็บ · ค่าเดียวกับที่เพิ่งเก็บ = ไม่เก็บซ้ำ (ใส่ชื่อลูกค้าให้แถวเดิมแทน) */
function chpHKeep(source, customer){
  if(!chpHOn()) return Promise.resolve(null);
  var X = chpCompute(); if(!X) return Promise.resolve(null);
  var b = chpHBody(X, source, customer), sig = chpHSig(b), S = _chpH;
  if(S.sig === sig && S.saving) return S.saving.then(function(r){ return (r && customer) ? chpHCall('PATCH', chpHPath(r.id), { customer:customer }) : r; });
  S.sig = sig;
  var p = S.saving = chpHCall('POST', '/v1/charter-quotes', b);
  p.catch(function(){ if(S.saving === p){ S.sig = ''; S.saving = null; } });   /* เก็บไม่สำเร็จ · กดใหม่ต้องเก็บใหม่ */
  return p;
}
function chpHCopied(){
  if(!chpHOn()) return;
  chpHKeep('line', '').then(function(r){ if(r) chpHToast(chpL('คัดลอกแล้ว · เก็บในประวัติแล้ว', 'Copied and kept in the history')); }, function(e){ chpHFail(chpL('คัดลอกแล้ว แต่เก็บประวัติไม่สำเร็จ', 'Copied, but not kept in the history'), e); });
}
function chpHSaveAsk(){ _chpH.naming = { id:'', v:'' }; chpHPaint(); }
function chpHNameAsk(id){ var r = chpHRow(id); if(!r) return; _chpH.naming = { id:id, v:r.customer || '' }; chpHPaint(); }
function chpHNameCancel(){ _chpH.naming = null; chpHPaint(); }
function chpHNameOk(){
  var N = _chpH.naming, el = document.getElementById('chph-name'); if(!N || N.busy) return;
  var v = N.v = String(el ? el.value : '').trim(); N.busy = true; chpHPaint();
  (N.id ? chpHCall('PATCH', chpHPath(N.id), { customer:v || null }) : chpHKeep('save', v)).then(function(r){
    if(N.id && r) _chpH.rows = _chpH.rows.map(function(x){ return x.id === r.id ? r : x; });
    _chpH.naming = null; chpHPaint();
    chpHToast(N.id ? chpL('บันทึกชื่อลูกค้าแล้ว', 'Customer name saved') : chpL('เก็บราคาในประวัติแล้ว', 'Price kept in the history'));
  }, function(e){ N.busy = false; chpHPaint(); chpHFail(chpL('บันทึกไม่สำเร็จ', 'Not saved'), e); });
}

/* ── อ่าน ─────────────────────────────────────────────────────────────────────────────────── */
function chpHLoad(more){
  var S = _chpH, n = ++S.seq, last = more && S.rows.length ? S.rows[S.rows.length - 1].id : '';
  S.loading = true; S.err = ''; chpHPaint();
  var q = []; if(S.q) q.push('q=' + encodeURIComponent(S.q)); if(S.mine) q.push('mine=1'); if(last) q.push('before=' + encodeURIComponent(last));
  return chpHCall('GET', '/v1/charter-quotes' + (q.length ? '?' + q.join('&') : '')).then(function(r){
    if(n !== S.seq) return;                                   /* พิมพ์ค้นหาต่อแล้ว · คำตอบเก่าไม่ใช้ */
    S.loading = false; S.rows = (last ? S.rows : []).concat((r && r.quotes) || []); S.more = !!(r && r.more); chpHPaint();
  }, function(e){ if(n !== S.seq) return; S.loading = false; S.err = (e && e.message) || String(e); chpHPaint(); });
}
function chpHOpen(){ var S = _chpH; S.open = true; S.sel = ''; S.del = false; S.q = ''; S.rows = []; chpHLoad(); }
function chpHClose(){ _chpH.open = false; _chpH.sel = ''; _chpH.seq++; chpHPaint(); }
function chpHSearch(v){ var S = _chpH; S.q = String(v || '').trim(); clearTimeout(S.timer); S.timer = setTimeout(function(){ if(S.open) chpHLoad(); }, 300); }
function chpHMine(on){ _chpH.mine = !!on; chpHLoad(); }
function chpHSel(id){ _chpH.sel = id || ''; _chpH.del = false; chpHPaint(); }
function chpHRow(id){ return _chpH.rows.filter(function(r){ return r.id === id; })[0] || null; }
function chpHDel(id, sure){
  if(!sure){ _chpH.del = true; chpHPaint(); return; }
  chpHCall('DELETE', chpHPath(id)).then(function(){
    var S = _chpH; S.rows = S.rows.filter(function(r){ return r.id !== id; }); S.sel = ''; S.del = false; S.sig = ''; S.saving = null;
    if(S.from && S.from.id === id){ S.from = null; chpRender(); }
    chpHPaint(); chpHToast(chpL('ลบออกจากประวัติแล้ว', 'Deleted from the history'));
  }, function(e){ chpHFail(chpL('ลบไม่สำเร็จ', 'Not deleted'), e); });
}
function chpHCopyOld(id){
  var r = chpHRow(id), t = r && r.shown && r.shown.line; if(!t) return;
  var done = function(){ chpHToast(chpL('คัดลอกราคาเดิมแล้ว · วางใน LINE ได้เลย', 'Old price copied. Paste it in LINE.')); };
  if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function(){ chpCopyOld(t); done(); });
  else { chpCopyOld(t); done(); }
}
/* เปิดในเครื่องคิดเลข · เติมค่าที่กรอกไว้ แล้วคิดด้วยต้นทุนวันนี้ (แถบ chpHFromHtml บอกว่าต่างจากตอนนั้นเท่าไร) */
function chpHPlan(r){ if(String(r.plan_id) === '_custom') return (r.inputs && r.inputs.cr) ? { id:'_custom', custom:1 } : null;   /* §chpRoute */
  return ctPlans().filter(function(p){ return String(p.id) === String(r.plan_id); })[0] || null; }
function chpHUse(id){
  var r = chpHRow(id); if(!r || !chpHPlan(r)) return;
  var I = r.inputs || {};
  ['date','adFR','chFR','adTH','chTH','comm','fuel','own','bcls','pick','vz','vn','vr','mode','target','thb','offer'].forEach(function(k){ if(I[k] !== undefined) _chp[k] = I[k]; });
  _chp.cm = String(r.plan_id) === '_custom'; if(_chp.cm) _chp.cr = JSON.parse(JSON.stringify(I.cr)); else _chp.cr = null;   /* §chpRoute */
  _chp.pid = _chp.cm ? '' : r.plan_id; _chp.off = Object.assign({}, I.off || {}); _chp.au = Object.assign({}, I.au || {}); _chp.aed = ''; ['net','sell','mk','rnd','aud'].forEach(function(k){ _chp[k] = (I[k] !== undefined) ? I[k] : ''; }); _chp.boatId = ''; _chp.pier = ''; _chp.popen = false; _chp.vedit = false; _chp.touched = true; _chp.mtab = 'price';
  var X = chpCompute();
  _chpH.from = { id:r.id, at:r.made_at, by:r.made_by, customer:r.customer, price:r.price, sig:X ? JSON.stringify(chpHInputs(X)) : '' };
  chpHClose(); chpRender();
}
function chpHLeave(){ _chpH.from = null; chpRender(); }

/* ── วาด ──────────────────────────────────────────────────────────────────────────────────── */
function chpHYmd(iso){ var d = new Date(iso); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function chpHTime(iso){ var d = new Date(iso); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function chpHDayName(ymd){
  var y = new Date(); y.setDate(y.getDate() - 1);
  return ymd === chpToday() ? chpL('วันนี้', 'Today') : ymd === chpHYmd(y.toISOString()) ? chpL('เมื่อวาน', 'Yesterday') : chpDateTH(ymd);
}
function chpHBoat(b){ return !b ? '' : (b.type ? b.type + (+b.eng > 0 ? ' · ' + b.eng + ' EN' : '') + (b.name ? ' · ' + b.name : '') : b.name || ''); }
function chpHCol(r){ var p = chpHPlan(r), c = String((p ? ctPlanCol(p) : (r.shown || {}).color) || ''); return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#A9B6CB'; }
/* §chpHBtnCss (2026-12-26) · owner: "ทำไม ประวัติ ขึ้นแบบนี้" · หน้าตาของปุ่มเคยถูกใส่ตอนเปิดลิ้นชักครั้งแรกเท่านั้น ก่อนนั้นปุ่มเป็นปุ่มเปล่าของเบราว์เซอร์ */
function chpHBtnHtml(){ if(chpHOn()) chpHCSS(); return chpHOn() ? '<button type="button" class="chph-btn" id="chph-btn" onclick="chpHOpen()" title="' + chpL('ราคาที่เคยคิดไว้', 'Prices worked out before') + '"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7.5V12l3 2"/></svg>' + chpL('ประวัติ', 'History') + '</button>' : ''; }
function chpHSaveHtml(){ return chpHOn() ? '<button type="button" class="chp-btn" id="chph-save" onclick="chpHSaveAsk()">' + chpL('บันทึกราคา', 'Save price') + '</button>' : ''; }
function chpHFromHtml(X){
  var F = _chpH.from; if(!F) return '';
  var same = JSON.stringify(chpHInputs(X)) === F.sig, d = Math.round(X.tgt.price - F.price), txt;
  if(!same) txt = '<span>' + chpL('แก้ค่าแล้ว · ราคาใหม่ ', 'Changed · new price ') + '<b>' + chpN(X.tgt.price) + ' ฿</b></span>';
  else if(!d) txt = '<span class="ok">' + chpL('คิดด้วยต้นทุนวันนี้ได้เท่าเดิม', 'Same price with today\'s costs') + '</span>';
  else txt = '<span class="' + (d > 0 ? 'up' : 'dn') + '">' + chpL('คิดด้วยต้นทุนวันนี้ ', 'With today\'s costs ') + '<b>' + chpN(X.tgt.price) + ' ฿</b> (' + (d > 0 ? '+' : '−') + chpN(Math.abs(d)) + ')</span>';
  return '<div class="chph-from" id="chph-from"><span class="t">' + chpL('เปิดจากประวัติ', 'From history') + '</span><span>' + chpE(chpDateTH(chpHYmd(F.at)) + ' ' + chpHTime(F.at)) + (F.by ? ' · ' + chpE(F.by) : '') + (F.customer ? ' · <b>' + chpE(F.customer) + '</b>' : '') + '</span>'
    + '<span>' + chpL('ราคาตอนนั้น ', 'Price then ') + '<b>' + chpN(F.price) + ' ฿</b></span>' + txt + '<button type="button" onclick="chpHLeave()" aria-label="' + chpL('ปิดแถบนี้', 'Close') + '">✕</button></div>';
}
function chpHCardHtml(r){
  var s = r.shown || {}, e = chpE, t = s.tgt || {};
  return '<button type="button" class="chph-it" data-id="' + e(r.id) + '" style="--pc:' + e(chpHCol(r)) + '" onclick="chpHSel(this.getAttribute(\'data-id\'))">'
    + '<span class="a"><b>' + e(r.programme) + '</b><strong>' + chpN(r.price) + ' ฿</strong></span>'
    + '<span class="b"><span>' + chpL('เดินทาง ', 'Travel ') + e(chpDateTH(r.travel_date)) + ' · ' + r.pax + chpL(' คน', ' pax') + '</span><span>' + (t.pct != null ? chpL('กำไร ', 'Profit ') + t.pct + '%' : '') + '</span></span>'
    + '<span class="b"><span>' + e(chpHBoat(s.boat)) + '</span></span>'
    + '<span class="c">' + (r.customer ? '<i>' + e(r.customer) + '</i>' : '<span></span>') + '<span>' + chpHTime(r.made_at) + (r.made_by ? ' · ' + e(r.made_by) : '') + '</span></span></button>';
}
function chpHListHtml(){
  var S = _chpH, h = '', day = '';
  if(S.err) return '<div class="chph-msg bad">' + chpL('โหลดประวัติไม่สำเร็จ', 'The history did not load') + '<small>' + chpE(S.err) + '</small><button type="button" class="chp-btn" onclick="chpHLoad()">' + chpL('ลองใหม่', 'Try again') + '</button></div>';
  if(!S.rows.length) return '<div class="chph-msg">' + (S.loading ? chpL('กำลังโหลด...', 'Loading...') : (S.q || S.mine) ? chpL('ไม่พบราคาที่ตรงกับที่ค้นหา', 'No price matches') : chpL('ยังไม่มีประวัติ', 'Nothing here yet') + '<small>' + chpL('ราคาจะเก็บที่นี่เมื่อกด "คัดลอกสรุปราคาไป LINE" หรือ "บันทึกราคา"', 'A price is kept here when you copy it for LINE or press Save price') + '</small>') + '</div>';
  S.rows.forEach(function(r){ var d = chpHYmd(r.made_at); if(d !== day){ day = d; h += '<div class="chph-day">' + chpE(chpHDayName(d)) + '</div>'; } h += chpHCardHtml(r); });
  if(S.more) h += '<button type="button" class="chp-btn chph-more"' + (S.loading ? ' disabled' : '') + ' onclick="chpHLoad(true)">' + (S.loading ? chpL('กำลังโหลด...', 'Loading...') : chpL('ดูเก่ากว่านี้', 'Older prices')) + '</button>';
  return h;
}
function chpHDetailHtml(r){
  var s = r.shown || {}, c = r.cost, p = s.px || {}, e = chpE, h = '', id = e(r.id), pl = chpHPlan(r);
  var row = function(k, v){ h += '<div class="chp-sr"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; };
  var tag = function(l, on){ var v = s.van && s.van.zone !== 'plan' && CHP_EN[l] === 'Hotel transfer' ? ' (' + (s.van.zone === 'KL' ? 'Khaolak' : 'Phuket') + ' · ' + s.van.vans + chpL(' คัน', ' vans') + ')' : '';
    return '<span class="chp-st' + (on ? ' on' : '') + '">' + e(chpD(l)) + (on ? v : '') + '</span>'; };
  var goal = s.mode === 'thb' ? chpN(s.target) + ' ฿' : (s.target || 0) + '%';
  h += '<div class="chph-hero"><div class="k">' + chpL('ราคาที่ให้ไว้ · กำไร ', 'Price given · profit ') + goal + '</div><div class="v">' + chpN(r.price) + ' ฿</div><div class="s">' + (r.pax ? chpL('เฉลี่ย ', 'Average ') + chpN(r.price / r.pax) + chpL(' ฿/คน', ' ฿/pax') + ' · ' : '') + (s.tgt ? chpL('กำไร ', 'Profit ') + chpN(s.tgt.profit) + ' ฿' : '') + '</div></div>';
  row(chpL('ลูกค้า', 'Customer'), (r.customer ? '<b>' + e(r.customer) + '</b>' : '<small style="margin:0">' + chpL('ยังไม่ใส่ชื่อ', 'No name yet') + '</small>') + (r.can_change ? ' <button type="button" class="chph-lnk" onclick="chpHNameAsk(\'' + id + '\')">' + (r.customer ? chpL('แก้', 'Edit') : chpL('ใส่ชื่อ', 'Add name')) + '</button>' : ''));
  row(chpL('คิดเมื่อ', 'Made'), '<b>' + e(chpDateTH(chpHYmd(r.made_at))) + ' ' + chpHTime(r.made_at) + '</b>' + (r.made_by ? '<small>' + e(r.made_by) + '</small>' : ''));
  row(chpL('วันเดินทาง', 'Travel date'), '<b>' + e(chpDateTH(r.travel_date)) + '</b>');
  if(s.boat) row(chpL('เรือ', 'Boat'), '<b>' + e(chpHBoat(s.boat)) + '</b><small>' + chpL('จุได้ถึง ', 'up to ') + (+s.boat.cap || 0) + chpL(' คน', ' pax') + '</small>');
  var g = []; if(p.adFR || p.chFR) g.push(chpL('ต่างชาติ ', 'Foreign ') + (+p.adFR || 0) + (p.chFR ? ' + ' + chpL('เด็ก ', 'child ') + p.chFR : '')); if(p.adTH || p.chTH) g.push(chpL('ไทย ', 'Thai ') + (+p.adTH || 0) + (p.chTH ? ' + ' + chpL('เด็ก ', 'child ') + p.chTH : ''));
  row(chpL('จำนวนคน', 'Guests'), '<b>' + r.pax + chpL(' คน', ' pax') + '</b><small>' + g.join(' · ') + '</small>');
  if((s.on || []).length) row(chpL('ของเสริมที่รวม', 'Add-ons included'), s.on.map(function(l){ return tag(l, true); }).join(''));
  if((s.off || []).length) row(chpL('ไม่รวม', 'Not included'), s.off.map(function(l){ return tag(l, false); }).join(''));
  row(chpL('ช่องทางขาย', 'Sales channel'), '<b>' + (s.comm > 0 ? chpL('ผ่าน agent · คอม ', 'Agent · commission ') + s.comm + '%' : chpL('ขายตรง', 'Direct sale')) + '</b>');
  if(s.min) row(chpL('ราคาขั้นต่ำ', 'Minimum price'), '<b>' + chpN(s.min.price) + ' ฿</b><small>' + chpL('กำไร ', 'profit ') + (s.minPct || 15) + '%</small>');
  if(s.offer) row(chpL('ลูกค้าต่อมา', 'Counter-offer'), '<b>' + chpN(s.offer.price) + ' ฿</b><small>' + chpL('กำไร ', 'profit ') + s.offer.pct + '%</small>');
  if(c && chpFull()){
    h += '<div class="chp-sec gap">' + chpL('ต้นทุนตอนนั้น', 'Cost at that time') + '</div>';
    (c.groups || []).forEach(function(x){ h += '<div class="chph-c"><span>' + e(chpD(x.g)) + '</span><span>' + chpN(x.net) + '</span></div>'; });
    h += '<div class="chph-c t"><span>' + chpL('ต้นทุนรวม', 'Total cost') + '</span><span>' + chpN(c.total) + ' ฿</span></div><div class="chph-c"><span>' + chpL('ราคาคุ้มทุน', 'Break-even price') + '</span><span>' + chpN(c.be) + ' ฿</span></div>'
      + '<div class="chph-c"><span>' + chpL('ราคาน้ำมันที่ใช้', 'Fuel price used') + '</span><span>' + c.fuel + chpL(' ฿/ลิตร', ' ฿/litre') + '</span></div>';
  }
  var f = '<div class="chph-ft">' + (pl ? '' : '<div class="chp-note">' + chpL('โปรแกรมนี้ไม่อยู่ในแผนต้นทุนแล้ว จึงดูได้อย่างเดียว', 'This programme is no longer in the cost plans, so it can only be viewed') + '</div>');
  if(_chpH.del) f += '<div class="chph-del"><span>' + chpL('ลบราคานี้ออกจากประวัติถาวร?', 'Delete this price for good?') + '</span><button type="button" class="chp-btn" onclick="chpHSel(\'' + id + '\')">' + chpL('ไม่ลบ', 'Keep') + '</button><button type="button" class="chp-btn r" onclick="chpHDel(\'' + id + '\',true)">' + chpL('ลบ', 'Delete') + '</button></div>';
  else f += '<div class="chph-acts">' + (r.can_change ? '<button type="button" class="chph-lnk r" onclick="chpHDel(\'' + id + '\')">' + chpL('ลบ', 'Delete') + '</button>' : '') + '<button type="button" class="chp-btn l" onclick="chpHCopyOld(\'' + id + '\')">' + chpL('คัดลอกไป LINE', 'Copy for LINE') + '</button>'
    + '<button type="button" class="chp-btn p" id="chph-use"' + (pl ? '' : ' disabled') + ' onclick="chpHUse(\'' + id + '\')">' + chpL('เปิดกลับมาคิดต่อ', 'Open in calculator') + '</button></div>';
  return { h:h, f:f + '</div>' };
}
function chpHCSS(){
  if(document.getElementById('chph-css')) return;
  var H = '#view-charterprice ', st = document.createElement('style'); st.id = 'chph-css';
  st.textContent = [
    '.chph-btn{height:28px;padding:0 13px;display:inline-flex;align-items:center;gap:6px;border:1px solid #000F4C;border-radius:999px;background:#fff;color:#000F4C;font:700 11.5px inherit;font-family:inherit;cursor:pointer}',
    '.chph-btn:hover{background:#000F4C;color:#fff}',
    '.chph-from{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:9px 12px 9px 14px;border:1px solid #9ADFEC;border-left:4px solid #00BCDF;border-radius:11px;background:#EFFAFD;font-size:13px;color:#27344F}',
    '.chph-from .t{font-weight:700;color:#00546A}', '.chph-from b{color:#000F4C}', '.chph-from .up b,.chph-from .up{color:#B4541A}', '.chph-from .dn b,.chph-from .dn,.chph-from .ok{color:#0A7A4D}',
    '.chph-from button{margin-left:auto;width:26px;height:26px;border:0;border-radius:7px;background:transparent;color:#4D5A73;cursor:pointer;font-size:13px}', '.chph-from button:hover{background:#D9F2F8}',
    '.chph-bg{position:fixed;inset:0;z-index:9000;background:rgba(0,15,76,.28)}',
    '.chph-dr{position:fixed;z-index:9001;top:0;right:0;bottom:0;width:min(460px,100vw);display:flex;flex-direction:column;background:#F6F8FB;color:#000F4C;font-family:Inter,"Noto Sans Thai","IBM Plex Sans Thai",sans-serif;font-size:14px;box-shadow:-14px 0 40px rgba(0,15,76,.2)}',
    '.chph-dr *,.chph-nm *{box-sizing:border-box}',
    '.chph-hd{flex:none;display:flex;align-items:center;gap:8px;padding:15px 14px 11px 18px}', '.chph-hd h3{margin:0;flex:1;min-width:0;font-size:17px;font-weight:800;line-height:1.3;color:#000F4C}',
    '.chph-x{flex:none;width:32px;height:32px;border:1px solid #CBD3E0;border-radius:9px;background:#fff;color:#27344F;font-size:14px;cursor:pointer}',
    '.chph-tl{flex:none;display:flex;gap:8px;padding:0 18px 11px}', '.chph-tl .chp-in{flex:1;min-width:0;font-weight:500}', '.chph-tl .chp-seg button{white-space:nowrap}',
    '.chph-bd{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:0 18px 18px}', '.chph-bd.d{margin:0 14px;padding:14px 16px;background:#fff;border:1px solid #CBD3E0;border-radius:14px}',
    '.chph-day{position:sticky;top:0;z-index:1;padding:9px 0 6px;background:#F6F8FB;font-size:12px;font-weight:700;color:#4D5A73}',
    '.chph-it{display:block;width:100%;margin-bottom:8px;padding:10px 13px;border:1px solid #CBD3E0;border-left:5px solid var(--pc);border-radius:12px;background:#fff;text-align:left;font-family:inherit;color:#27344F;cursor:pointer}', '.chph-it:hover{border-color:#00BCDF;border-left-color:var(--pc);background:#FBFEFF}',
    '.chph-it>span{display:flex;justify-content:space-between;gap:10px}', '.chph-it .a b{min-width:0;font-size:14px;font-weight:700;color:#000F4C;line-height:1.35}', '.chph-it .a strong{flex:none;font-size:16px;font-weight:800;color:#006595;font-variant-numeric:tabular-nums}',
    '.chph-it .b{margin-top:2px;font-size:12.5px}', '.chph-it .c{align-items:center;margin-top:6px;font-size:12px;color:#5B6780}', '.chph-it .c i{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal;font-weight:600;color:#00546A;background:#E3F7FB;border-radius:999px;padding:1px 9px}',
    '.chph-msg{padding:46px 20px;text-align:center;font-weight:600;color:#27344F}', '.chph-msg small{display:block;margin:6px 0 14px;font-size:12.5px;font-weight:500;line-height:1.5;color:#5B6780}', '.chph-msg.bad{color:#9A1F19}', '.chph-more{width:100%}',
    '.chph-hero{margin-bottom:8px;padding:12px 15px;border-radius:12px;background:linear-gradient(135deg,#00A9CC,#006595);color:#fff}', '.chph-hero .k,.chph-hero .s{font-size:12.5px;font-weight:600;color:#DDF4FA}', '.chph-hero .v{font-size:27px;font-weight:800;font-variant-numeric:tabular-nums}',
    '.chph-hero+.chp-sr{border-top:0}', '.chph-c{display:flex;justify-content:space-between;gap:10px;padding:4px 0;font-size:13px;color:#27344F;font-variant-numeric:tabular-nums}', '.chph-c.t{margin-top:3px;padding-top:7px;border-top:1px solid #CBD3E0;font-weight:700;color:#000F4C}',
    '.chph-lnk{padding:0 4px;border:0;background:none;font:600 12.5px inherit;font-family:inherit;color:#006595;text-decoration:underline;cursor:pointer}', '.chph-lnk.r{color:#B3261E}',
    '.chph-ft{flex:none;padding:12px 18px calc(14px + env(safe-area-inset-bottom))}', '.chph-acts,.chph-del{display:flex;align-items:center;justify-content:flex-end;gap:8px}', '.chph-acts .chph-lnk{margin-right:auto}', '.chph-del span{margin-right:auto;font-size:13px;font-weight:600;color:#9A1F19}', '.chph-ft .chp-note{margin-bottom:8px}',
    '.chp-btn.p{background:#000F4C;color:#fff;border-color:#000F4C}', '.chp-btn.r{background:#C8322B;color:#fff;border-color:#C8322B}', '.chp-btn:disabled{opacity:.45;cursor:default}',
    '.chph-nm{position:fixed;z-index:9003;top:50%;left:50%;transform:translate(-50%,-50%);width:min(380px,calc(100vw - 32px));padding:18px;border-radius:14px;background:#fff;color:#000F4C;font-family:Inter,"Noto Sans Thai","IBM Plex Sans Thai",sans-serif;box-shadow:0 20px 60px rgba(0,15,76,.3)}', '.chph-nm h4{margin:0 0 3px;font-size:16px;font-weight:800}', '.chph-nm p{margin:0 0 12px;font-size:12.5px;color:#4D5A73}', '.chph-nm .r2{display:flex;justify-content:flex-end;gap:8px;margin-top:14px}', '.chph-bg.n{z-index:9002}'
  ].map(function(x){ var i = x.indexOf('{'); return x.slice(0, i).split(',').map(function(q){ return H + q; }).join(',') + x.slice(i); }).join('\n')
    + '\n@media (max-width:760px){' + H + '.chph-acts .chp-btn{padding:10px 12px}}';
  document.head.appendChild(st);
}
/* ลิ้นชักอยู่นอก #chp-host · หน้าเครื่องคิดเลขวาดใหม่แล้วลิ้นชักไม่หาย · ช่องค้นหาไม่ถูกสร้างใหม่ระหว่างพิมพ์ */
function chpHPaint(){
  var v = document.getElementById('view-charterprice'); if(!v) return;
  chpCSS(); chpHCSS();
  var box = document.getElementById('chph-host'); if(!box){ box = document.createElement('div'); box.id = 'chph-host'; box.innerHTML = '<div id="chph-a"></div><div id="chph-b"></div>'; v.appendChild(box); }
  var A = document.getElementById('chph-a'), B = document.getElementById('chph-b'), S = _chpH, r = S.sel ? chpHRow(S.sel) : null;
  if(!S.open) A.innerHTML = '';
  else if(r){
    var D = chpHDetailHtml(r);
    A.innerHTML = '<div class="chph-bg" onclick="chpHClose()"></div><div class="chph-dr" role="dialog"><div class="chph-hd"><button type="button" class="chph-x" id="chph-back" onclick="chpHSel(\'\')" aria-label="' + chpL('กลับ', 'Back') + '">‹</button><h3>' + chpE(r.programme) + '</h3><button type="button" class="chph-x" onclick="chpHClose()" aria-label="' + chpL('ปิด', 'Close') + '">✕</button></div>'
      + '<div class="chph-bd d">' + D.h + '</div>' + D.f + '</div>';
  }else{
    var L = document.getElementById('chph-list');
    if(!L){
      A.innerHTML = '<div class="chph-bg" onclick="chpHClose()"></div><div class="chph-dr" role="dialog"><div class="chph-hd"><h3>' + chpL('ประวัติการคิดราคา', 'Price history') + '</h3><button type="button" class="chph-x" onclick="chpHClose()" aria-label="' + chpL('ปิด', 'Close') + '">✕</button></div>'
        + '<div class="chph-tl"><input id="chph-q" class="chp-in" type="search" placeholder="' + chpL('ค้นหา ลูกค้า โปรแกรม คนคิด', 'Search customer, programme, staff') + '" value="' + chpE(S.q) + '" oninput="chpHSearch(this.value)"><span class="chp-seg" id="chph-mine"><button type="button" onclick="chpHMine(0)">' + chpL('ทุกคน', 'All') + '</button><button type="button" onclick="chpHMine(1)">' + chpL('ของฉัน', 'Mine') + '</button></span></div>'
        + '<div class="chph-bd" id="chph-list"></div></div>';
      L = document.getElementById('chph-list'); S.keepY = S.y || 0;
      L.addEventListener('scroll', function(){ S.y = L.scrollTop; });
    }
    [].forEach.call(document.querySelectorAll('#chph-mine button'), function(b, i){ b.className = (i === 1) === S.mine ? 'on' : ''; });
    L.innerHTML = chpHListHtml(); if(S.keepY){ L.scrollTop = S.keepY; S.keepY = 0; }
  }
  var N = S.naming, had = document.getElementById('chph-name');
  if(!N) B.innerHTML = '';
  else{
    var val = had ? had.value : N.v;
    B.innerHTML = '<div class="chph-bg n" onclick="chpHNameCancel()"></div><form class="chph-nm" onsubmit="chpHNameOk();return false"><h4>' + (N.id ? chpL('ชื่อลูกค้า', 'Customer name') : chpL('บันทึกราคานี้ในประวัติ', 'Keep this price in the history')) + '</h4><p>' + chpL('ใส่ชื่อลูกค้าหรือ agent จะได้ค้นหาง่าย · เว้นว่างได้', 'A customer or agent name makes it easy to find. It can be left empty.') + '</p>'
      + '<input id="chph-name" class="chp-in" maxlength="120" autocomplete="off" value="' + chpE(val) + '" placeholder="' + chpL('เช่น คุณแอน / Club Horizon', 'e.g. Ann / Club Horizon') + '"><div class="r2"><button type="button" class="chp-btn" onclick="chpHNameCancel()">' + chpL('ยกเลิก', 'Cancel') + '</button><button type="submit" class="chp-btn p"' + (N.busy ? ' disabled' : '') + '>' + (N.busy ? chpL('กำลังบันทึก...', 'Saving...') : chpL('บันทึก', 'Save')) + '</button></div></form>';
    if(!N.busy) document.getElementById('chph-name').focus();
  }
}
document.addEventListener('keydown', function(ev){ if(ev.key !== 'Escape') return; if(_chpH.naming) chpHNameCancel(); else if(_chpH.open) chpHClose(); });
