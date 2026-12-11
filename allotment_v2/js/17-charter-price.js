/* ══ §chPrice (2026-12-11) · CHARTER PRICE · เครื่องคำนวณราคาเหมาลำ / กรุ๊ป ═══════════════════════
   owner: "ตอนนี้เรามี Cost & BEP แล้ว แต่จะทำเป็นไอเดีย ให้ User นำไปควรเอง คล้ายๆเหมือนเครื่องมือคำนวณ Charter
           User เลือก โปรแกรม เรือ ใส่จำนวน ใส่สัญชาติ แล้วระบบประมาณ ราคาต้นทุน ราคาขายควรเท่าไหร่ ถ้าอยากได้กำไร เท่านี้ๆๆ"

   หน้านี้ไม่มีสูตรต้นทุนของตัวเอง · เอาแผนของหน้า ต้นทุน & จุดคุ้มทุน (ctPlans) มาโคลน แล้วเปลี่ยนเรือ
   จำนวนคน และของเสริมบนตัวโคลน ส่งเข้า ctCalc ตัวเดิม · ตัวเลขต้นทุนจึงเป็นชุดเดียวกับหน้านั้นเสมอ
   ไม่เขียนอะไรกลับ: ไม่มี ctPlansSave / ctWrite ในไฟล์นี้ (แผนจริงไม่ถูกแตะ)

   ราคาขาย · กำไร % คิดบนรายได้สุทธิ (หลังหัก VAT ขายและค่าคอม agent) แบบเดียวกับ ctProfitAt
     รายได้สุทธิ = ราคาขาย × (1 − VAT) × (1 − คอม)        กำไร = รายได้สุทธิ − ต้นทุนสุทธิ
     ราคาขายที่ให้กำไร m%  = ต้นทุนสุทธิ ÷ (1 − m) ÷ ((1 − VAT) × (1 − คอม))
   ราคาแนะนำปัดขึ้นเป็นหลักสิบ · กำไรที่แสดงคิดจากราคาที่ปัดแล้ว

   มุมมอง · คนที่มีสิทธิ์หน้า ต้นทุน & จุดคุ้มทุน (costing) เห็นแบบเต็ม (ต้นทุนแยกก้อน จุดคุ้มทุน)
            คนอื่นเห็นแบบ Sales: ราคาขั้นต่ำ ราคาแนะนำ และช่องคิดย้อนกลับ
   กำไรขั้นต่ำ 15% · owner เลือกบนการ์ด 2026-12-11 · ยังเป็นค่าคงที่ในไฟล์นี้ (CHP_MIN)
   โหลดหลัง 08-app.js · classic script · ฟังก์ชันขึ้นต้น chp ทั้งหมด
   ═════════════════════════════════════════════════════════════════════════════════════════ */
var CHP_MIN = 15;                 /* กำไรขั้นต่ำ % ที่ขายได้โดยไม่ต้องขออนุมัติ */
var CHP_TIERS = [15, 25, 35];
var _chp = { pid:'', boatId:'', date:'', adFR:0, chFR:0, adTH:0, chTH:0, off:{}, comm:0, fuel:'',
             own:'', mode:'pct', target:25, thb:'', offer:'', view:'', pier:'', mtab:'in', ready:false, touched:false };

function chpE(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function chpN(n){ return Math.round(+n || 0).toLocaleString('en-US'); }
function chpUp10(n){ return Math.ceil((+n || 0) / 10 - 1e-9) * 10; }
function chpToday(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function chpDateTH(ymd){
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || ''); if(!m) return '';
  var MO = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  return (+m[3]) + ' ' + MO[+m[2] - 1] + ' ' + String(+m[1] + 543).slice(2);
}
function chpCanFull(){ return (typeof laAllowed !== 'function') || !!laAllowed('costing'); }
function chpFull(){ return chpCanFull() && _chp.view !== 'sales'; }
function chpPlansView(){
  var P = ctPlans();
  if(!_chp.pier) return P;
  return P.filter(function(p){ return ctPlanPier(p) === _chp.pier; });
}
function chpPlan(){
  var P = chpPlansView(); if(!P.length) return null;
  return P.filter(function(p){ return p.id === _chp.pid; })[0] || P[0];
}
function chpBoat(pl){
  var id = _chp.boatId || (pl && pl.boatId) || '';
  return (id && typeof getBoat === 'function') ? (getBoat(id) || null) : null;
}
/* §chpBoatAt (2026-12-11) · owner: "จะกรองตามเรือที่อยู่ที่ท่าเรือไหม และดึงตามเรือที่วาง ที่ถูกเซ็ตไว้ด้วยไหม"
   เรือที่เลือกได้ = ลำที่ "วันเดินทาง" อยู่ท่าเดียวกับโปรแกรม (getBoatCurrentPier: ใบย้ายท่า / สถานะ / ท่าประจำ) · ลำที่อยู่อู่ไม่ขึ้น
   _chp.allPier = ดูเรือทุกท่า · เรือที่เลิกใช้ไม่ขึ้น · แผนที่ยังไม่ผูกเส้นทาง (ไม่รู้ท่า) = ขึ้นทุกลำ */
function chpBoatPier(b){ return (typeof getBoatCurrentPier === 'function') ? getBoatCurrentPier(b, _chp.date || chpToday()) : (b.pier || ''); }
/* §chpBoatAt · ทริปที่ลำนี้ถูกวางไว้แล้วในวันเดินทาง (หน้า Boats running) · null = ยังว่าง */
function chpBoatTrip(b){
  var T = (typeof TRIPS !== 'undefined' && TRIPS) ? TRIPS[_chp.date || chpToday()] : null, t = (T && b) ? T[b.id] : null;
  if(!t || !t.route) return null;
  var r = (typeof getRoute === 'function') ? getRoute(t.route) : null;
  return { route: t.route, name: (r && r.name) || t.route, charter: t.type === 'charter' };
}
function chpBoats(pl){
  var pier = pl ? ctPlanPier(pl) : null, st = { pier: pier || '', shop: 0, other: 0 };
  var L = (typeof BOATS !== 'undefined' ? BOATS : []).filter(function(b){ return b && b.id && b.active !== false && !b.retired && +b.cap > 0; });
  L = L.filter(function(b){
    if(b.id === _chp.boatId) return true;                 /* ลำที่เลือกอยู่ไม่หายจากรายการ */
    var at = chpBoatPier(b);
    if(at === 'shop'){ st.shop++; return false; }
    if(pier && at !== pier){ st.other++; return !!_chp.allPier; }
    return true;
  });
  chpBoats.st = st;
  return L.sort(function(a, b){
    var pa = (pier && chpBoatPier(a) === pier) ? 0 : 1, pb = (pier && chpBoatPier(b) === pier) ? 0 : 1;
    return (pa - pb) || String(a.name || '').localeCompare(String(b.name || ''));
  });
}
/* §chpBoatPick · เรือเช่า = ลำที่ลงทะเบียนเป็นเรือเช่า (ownership 'charter') หรือมีดีลค่าเช่าที่ใช้ได้ในวันเดินทาง */
function chpIsRent(b, pl){
  if(!b) return false;
  if(b.ownership === 'charter') return true;
  var r = ctRentFor(b.id, _chp.date || '', (pl && pl.famId) || '');
  return !!(r && r.perTrip > 0);
}
function chpBoatEng(b){ return (+b.engineCount >= 4) ? 4 : 3; }
/* แท็บที่เปิดอยู่ · ยังไม่เคยกด = ตามเรือที่เลือกอยู่ (หรือเรือของแผน) · ไม่มีเรือ = เรือ Love */
function chpOwn(pl){
  if(_chp.own) return _chp.own;
  var b = chpBoat(pl);
  return (b && chpIsRent(b, pl)) ? 'rent' : 'love';
}
/* §chpBoatLayer (2026-12-11) · owner ส่งภาพรายการเรือที่กางอยู่: "หมายถึงตอนขึ้นแบบนี้ แยก Layer · ประเภทเรือ → ประเภทเครื่องยนต์กี่เครื่องยนต์"
   รายการในช่องเลือกเป็นสามชั้น: ประเภทเรือ (หัวกลุ่ม) → จำนวนเครื่องยนต์ (หัวย่อย) → ลำ (เยื้องเข้า)
   <select> ซ้อน optgroup ไม่ได้ · หัวย่อยจึงเป็น option ที่กดไม่ได้ และชื่อลำเยื้องด้วยช่องว่างแบบไม่ตัดคำ
   กลุ่มที่ไม่มีเรือไม่ขึ้น */
/* ป้ายท้ายชื่อเรือในรายการ · วางทริปแล้ววันนั้น / อยู่ท่าอื่น */
function chpBoatTag(b, pier){
  var t = chpBoatTrip(b), at = chpBoatPier(b), x = '';
  if(pier && at && at !== pier) x += ' · อยู่' + (at === 'shop' ? 'อู่' : 'ท่า ' + chpE(ctPierName(at)));
  if(t) x += ' · ' + (t.charter ? 'ติด Charter' : 'วางแล้ว') + ': ' + chpE(t.name);
  return x;
}
function chpBoatType(b){ var t = String((b && b.type) || '').toLowerCase(); return /cat/.test(t) ? 'cat' : (/speed/.test(t) ? 'sp' : 'oth'); }
function chpBoatGroups(pl, own){
  var G = [{ k:'cat', label:'Catamaran', engs:[] }, { k:'sp', label:'Speedboat', engs:[] }, { k:'oth', label:'ประเภทอื่น', engs:[] }];
  G.forEach(function(g){ g.engs = [{ k:4, label:'4 EN', boats:[] }, { k:3, label:'3 EN', boats:[] }]; g.n = 0; });
  chpBoats(pl).forEach(function(b){
    if(chpIsRent(b, pl) !== (own === 'rent')) return;
    var g = G.filter(function(x){ return x.k === chpBoatType(b); })[0];
    g.engs.filter(function(x){ return x.k === chpBoatEng(b); })[0].boats.push(b); g.n++;
  });
  G.forEach(function(g){ g.engs = g.engs.filter(function(x){ return x.boats.length; }); });
  return G.filter(function(g){ return g.n; });
}
/* บรรทัดที่ถือเป็น "ของเสริม" ให้ติ๊กเอาเข้า/ออก · ของที่ลูกค้าสั่งเพิ่ม (od) + อาหารกลางวัน + ไกด์ภาษาที่ 3 */
function chpIsAddon(ln){
  if(!ln) return false;
  if(ln.od) return true;
  if(ln.id === 'meal' || (typeof CT_OD_SEED !== 'undefined' && (ln.id in CT_OD_SEED))) return true;   /* รถรับส่ง หางยาว · สูตรที่ยังไม่เคยบันทึกจะยังไม่มีธง od */
  return /อาหารบนเกาะ|อาหารกลางวัน|ไกด์ต่างชาติ|ภาษาที่|ช่างภาพ|โดรน/.test(String(ln.l || ''));
}
function chpAddons(pl, T, zero){
  var out = [];
  ctLinesByGroup(T).forEach(function(x){
    var ln = x.ln; if(!chpIsAddon(ln)) return;
    if(ctGrpCfg(pl, ln.g || 'อื่นๆ').off) return;
    var planOff = !!(((pl.ovr || {})[ln.id] || {}).off);
    var on = (_chp.off[ln.id] != null) ? !_chp.off[ln.id] : !planOff;
    if(zero && zero[ln.id]) return;                       /* เปิดแล้วก็ยังเป็น 0 บาท (เช่น หางยาวของเส้นทางที่ไม่ใช้) · ไม่ต้องให้ติ๊ก */
    out.push({ id:ln.id, l:String(ln.l || '').trim(), on:on, planOff:planOff });
  });
  return out;
}
/* แผนโคลนสำหรับคิดครั้งนี้ · ไม่ถูกบันทึก */
function chpWorkPlan(pl, T){
  var w = JSON.parse(JSON.stringify(pl));
  delete w._asOf;
  w.boats = 1;
  if(_chp.boatId) w.boatId = _chp.boatId;
  if(_chp.boatId && _chp.boatId !== (pl.boatId || '')) w.rentOff = 0;      /* §rentOffPlan เป็นของลำที่ปักไว้กับแผนเท่านั้น */
  if(_chp.fuel !== '' && +_chp.fuel > 0) w.fuel = +_chp.fuel;
  w.ovr = w.ovr || {};
  chpAddons(pl, T).forEach(function(a){
    var o = w.ovr[a.id] = w.ovr[a.id] || {};
    o.off = a.on ? 0 : 1;
  });
  return w;
}
function chpPax(){
  var a = Math.max(0, Math.round(+_chp.adFR || 0)), b = Math.max(0, Math.round(+_chp.chFR || 0)),
      c = Math.max(0, Math.round(+_chp.adTH || 0)), d = Math.max(0, Math.round(+_chp.chTH || 0));
  return { adFR:a, chFR:b, adTH:c, chTH:d, n:a + b + c + d, ad:a + c, ch:b + d, th:c + d, fr:a + b };
}
function chpCtx(w, boat, px, n){
  var extra = Math.max(0, (n == null ? px.n : n) - px.n);
  var eng = w.eng;
  if(boat && +boat.engineCount > 0) eng = (+boat.engineCount >= 4) ? '4EN' : '3EN';
  return { eng:eng, boats:1, fuel:+w.fuel || 0, boatId:(w.boatId || ''), routeId:(w.famId || ''),
           ownCalc:(w.rentOff ? 1 : 0), date:(_chp.date || ''),
           pax:px.n + extra, paxTH:px.th, paxFR:px.fr + extra, paxCh:px.ch, paxChTH:px.chTH };
}
/* ผลทั้งหมดของหน้าจอ · คิดครั้งเดียวต่อการวาด */
function chpCompute(){
  var T = ctTpl(), pl = chpPlan(); if(!pl) return null;
  var w = chpWorkPlan(pl, T), boat = chpBoat(pl), px = chpPax();
  var cap = (boat && +boat.cap > 0) ? +boat.cap : Math.max(1, +pl.cap || 0);
  var ctx = chpCtx(w, boat, px);
  var C = ctCalc(w, ctx, T), R = ctVatR(T);
  /* ของเสริมที่เปิดแล้วไม่มีเงิน · คิดอีกรอบโดยเปิดทุกตัว แล้วดูว่าตัวไหนยังเป็น 0 */
  var zero = {};
  if(px.n > 0){
    var wAll = JSON.parse(JSON.stringify(w));
    chpAddons(pl, T).forEach(function(a){ (wAll.ovr[a.id] = wAll.ovr[a.id] || {}).off = 0; });
    var amt = {}; ctCalc(wAll, ctx, T).rows.forEach(function(r){ amt[r.id] = r.net; });
    chpAddons(pl, T).forEach(function(a){ if(!(amt[a.id] > 0)) zero[a.id] = 1; });
  }
  var comm = Math.min(90, Math.max(0, +_chp.comm || 0)) / 100;
  var keep = (1 - R) * (1 - comm);                       /* ส่วนของราคาขายที่เหลือเป็นรายได้สุทธิ */
  var cost = C.net;
  function priceAt(m){ return chpUp10(cost / (1 - m / 100) / keep); }
  function at(price){
    var net = price * keep, p = net - cost;
    return { price:price, net:net, profit:p, pct:(net > 0 ? p / net * 100 : 0), head:(px.n ? price / px.n : 0) };
  }
  var tgtPrice;
  if(_chp.mode === 'thb') tgtPrice = chpUp10((cost + Math.max(0, +_chp.thb || 0)) / keep);
  else tgtPrice = priceAt(Math.min(95, Math.max(0, +_chp.target || 0)));
  /* ก้อนต้นทุน · รวมตามหมวด เรียงจากมากไปน้อย */
  var by = {}, groups = [];
  C.rows.forEach(function(r){
    if(!(r.net > 0)) return;
    if(!by[r.g]){ by[r.g] = { g:r.g, net:0 }; groups.push(by[r.g]); }
    by[r.g].net += r.net;
  });
  groups.sort(function(a, b){ return b.net - a.net; });
  /* ขั้นถัดไป · จำนวนคนที่ทำให้ต้นทุนแบบขั้น (ไกด์ เด็กเรือ ฯลฯ) ขยับ */
  var step = null;
  if(px.n > 0){
    var base = {}; C.rows.forEach(function(r){ base[r.id] = r.fix; });
    for(var n = px.n + 1; n <= cap && !step; n++){
      var C2 = ctCalc(w, chpCtx(w, boat, px, n), T), diff = [], add = 0;
      C2.rows.forEach(function(r){ var d = r.fix - (base[r.id] || 0); if(d > 0.5){ diff.push(String(r.l || '').trim()); add += d; } });
      if(diff.length) step = { n:n, lines:diff, add:add };
    }
  }
  var refFuel = (typeof ctRefFuel === 'function') ? ctRefFuel() : 0;
  return { T:T, pl:pl, w:w, boat:boat, px:px, cap:cap, ctx:ctx, C:C, R:R, comm:comm, keep:keep, cost:cost,
           groups:groups, step:step, refFuel:refFuel, zero:zero,
           be:at(chpUp10(cost / keep)), min:at(priceAt(CHP_MIN)), tgt:at(tgtPrice),
           tiers:CHP_TIERS.map(function(m){ var x = at(priceAt(m)); x.m = m; return x; }),
           offer:(+_chp.offer > 0 ? at(+_chp.offer) : null), at:at };
}

/* ── คำสั่งจากหน้าจอ ───────────────────────────────────────────────────────────────────────── */
function chpSet(k, v){
  if(k === 'pid'){ _chp.popen = false; _chp.pid = v; _chp.boatId = ''; _chp.own = ''; _chp.off = {}; _chp.fuel = ''; chpSeed(true); }
  else if(k === 'own'){ if(v !== chpOwn(chpPlan())) _chp.boatId = ''; _chp.own = v; }   /* §chpBoatPick · เปลี่ยนแท็บ = เลือกเรือใหม่ */
  else if(k === 'adFR' || k === 'chFR' || k === 'adTH' || k === 'chTH'){ _chp[k] = Math.max(0, Math.min(999, Math.round(+v || 0))); _chp.touched = true; }
  else if(k === 'target'){ _chp.target = Math.max(0, Math.min(95, +v || 0)); _chp.mode = 'pct'; }
  else if(k === 'thb'){ _chp.thb = Math.max(0, +String(v).replace(/,/g, '') || 0); _chp.mode = 'thb'; }
  else if(k === 'offer'){ var o = +String(v).replace(/,/g, '') || 0; _chp.offer = o > 0 ? o : ''; }
  else if(k === 'comm'){ _chp.comm = Math.max(0, Math.min(90, +v || 0)); }
  else if(k === 'fuel'){ _chp.fuel = (+v > 0) ? +v : ''; }
  else _chp[k] = v;
  chpRender();
}
function chpStep(k, d){ chpSet(k, (+_chp[k] || 0) + d); }
function chpAddon(id, on){ _chp.off[id] = on ? 0 : 1; chpRender(); }
function chpPier(k){ _chp.pier = k || ''; _chp.pid = ''; _chp.boatId = ''; _chp.own = ''; _chp.off = {}; _chp.fuel = ''; chpSeed(true); chpRender(); }
function chpMenu(on){ _chp.popen = (on == null) ? !_chp.popen : !!on; chpRender(); }
function chpTab(t){ _chp.mtab = t; chpRender(); var m = document.querySelector('.main'); if(m) m.scrollTop = 0; }
/* ค่าตั้งต้นของจำนวนคน · จากแผนที่เลือก (คนที่แผนคาดไว้ สัดส่วนไทย/เด็กของแผน) · ไม่ทับเลขที่ผู้ใช้กรอกเอง */
function chpSeed(force){
  if(_chp.touched && !force) return;
  var pl = chpPlan(); if(!pl) return;
  if(_chp.touched) return;
  var n = Math.max(1, Math.round(+pl.pax || 20)), ch = (typeof ctChdAt === 'function') ? ctChdAt(pl, n) : 0;
  var th = Math.min(n, Math.max(0, Math.round(+pl.paxTH || 0)));
  var chTH = n ? Math.round(ch * th / n) : 0;
  _chp.adTH = th - chTH; _chp.chTH = chTH; _chp.chFR = ch - chTH; _chp.adFR = Math.max(0, n - th - (ch - chTH));
}
function chpLineText(X){
  var L = [], px = X.px, on = chpAddons(X.pl, X.T, X.zero).filter(function(a){ return a.on; }).map(function(a){ return a.l; });
  L.push('ใบเสนอราคา Charter · LOVE ANDAMAN');
  L.push('โปรแกรม: ' + (X.pl.name || ''));
  if(_chp.date) L.push('วันเดินทาง: ' + chpDateTH(_chp.date));
  if(X.boat) L.push('เรือ: ' + X.boat.name + ' (จุ ' + X.cap + ' คน)');
  L.push('จำนวน: ' + px.n + ' คน (ผู้ใหญ่ ' + px.ad + (px.ch ? ' · เด็ก ' + px.ch : '') + ')');
  if(on.length) L.push('รวม: ' + on.join(', '));
  L.push('ราคาเหมาลำ: ' + chpN(X.tgt.price) + ' บาท (รวม VAT แล้ว)');
  if(px.n) L.push('เฉลี่ย ' + chpN(X.tgt.head) + ' บาท/คน');
  return L.join('\n');
}
function chpCopy(){
  var X = chpCompute(); if(!X) return;
  var txt = chpLineText(X);
  var done = function(){ if(typeof showToast === 'function') showToast('คัดลอกสรุปราคาแล้ว · วางใน LINE ได้เลย'); };
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done, function(){ chpCopyOld(txt); done(); }); return; }
  }catch(_){ }
  chpCopyOld(txt); done();
}
function chpCopyOld(txt){
  var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0';
  document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(_){ } document.body.removeChild(ta);
}

/* ── วาด ──────────────────────────────────────────────────────────────────────────────────── */
function chpCSS(){
  if(document.getElementById('chp-css')) return;
  var H = '#view-charterprice ';
  var css = ''
    + H + '.chp{background:#F6F8FB;color:#000F4C;font-family:Inter,"Noto Sans Thai","IBM Plex Sans Thai",sans-serif;font-size:14px;border-radius:16px;padding:6px 6px 18px;min-height:calc(100vh - 110px)}'
    + H + '.chp *{box-sizing:border-box}'
    + H + '.chp-hd{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:16px 14px 10px}'
    + H + '.chp-pills{display:flex;gap:6px;flex-wrap:wrap}'
    + H + '.chp-pill{padding:6px 14px;border-radius:999px;border:1px solid #B4BFD0;font:600 13px inherit;font-family:inherit;color:#27344F;background:#fff;cursor:pointer}'
    + H + '.chp-pill.on{background:#000F4C;color:#fff;border-color:#000F4C}'
    + H + '.chp-mid{text-align:center;white-space:nowrap}'
    + H + '.chp-brand{display:block;font-size:11px;font-weight:700;letter-spacing:.34em;color:#8d8880;margin-bottom:5px}'
    + H + '.chp-page{display:block;font-size:24px;font-weight:800;letter-spacing:.40em;padding-left:.40em;color:#000F4C}'
    + H + '.chp-page::after{content:"";display:block;height:3px;width:46%;margin:7px auto 0;background:#00BCDF;border-radius:3px}'
    + H + '.chp-chips{display:flex;gap:6px;justify-content:flex-end;align-items:center;flex-wrap:wrap}'
    + H + '.chp-chip{padding:5px 11px;border-radius:8px;background:#E8F4FA;color:#00546A;font-weight:600;font-size:13px;display:inline-flex;align-items:center;gap:6px}'
    + H + '.chp-chip input{border:0;background:transparent;font:inherit;color:inherit;font-family:inherit;padding:0;outline:0}'
    + H + '.chp-seg{display:inline-flex;border:1px solid #B4BFD0;border-radius:9px;overflow:hidden;background:#fff}'
    + H + '.chp-seg button{padding:6px 13px;border:0;background:transparent;font:600 13px inherit;font-family:inherit;color:#27344F;cursor:pointer}'
    + H + '.chp-seg button.on{background:#00BCDF;color:#fff}'
    + H + '.chp-wrap{display:grid;grid-template-columns:minmax(340px,440px) 1fr;gap:16px;padding:8px 14px 0;align-items:start}'
    + H + '.chp-card{background:#fff;border:1px solid #CBD3E0;border-radius:14px;padding:16px 18px}'
    + H + '.chp-sec{font-size:12px;letter-spacing:.14em;font-weight:700;color:#4D5A73;margin:2px 0 9px}'
    + H + '.chp-sec.gap{margin-top:16px}'
    + H + '.chp-lb{font-size:13px;color:#27344F;margin-bottom:4px;font-weight:500}'
    + H + '.chp-fld{margin-bottom:11px}'
    + H + '.chp-in,' + H + '.chp-sel{width:100%;height:38px;border:1px solid #B4BFD0;border-radius:9px;padding:0 11px;font:600 14px inherit;font-family:inherit;color:#000F4C;background:#fff;outline:0}'
    + H + '.chp-in:focus,' + H + '.chp-sel:focus{border-color:#00BCDF;box-shadow:0 0 0 3px rgba(0,188,223,.18)}'
    + H + '.chp-own{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid #B4BFD0;border-radius:9px;overflow:hidden;margin-bottom:7px;background:#fff}'
    + H + '.chp-own button{height:36px;border:0;background:transparent;font:600 13.5px inherit;font-family:inherit;color:#27344F;cursor:pointer}'
    + H + '.chp-own button.on{background:#000F4C;color:#fff}'
    + H + '.chp-sel option.chp-oh{font-weight:700;color:#00546A}'
    + H + '.chp-at{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;font-size:12px;color:#5B6780;line-height:1.35}'
    + H + '.chp-at b{color:#000F4C}'
    + H + '.chp-at button{flex:none;border:1px solid #B4BFD0;background:#fff;border-radius:999px;height:26px;padding:0 10px;font:600 12px inherit;font-family:inherit;color:#00546A;cursor:pointer}'
    + H + '.chp-pk{position:relative}'
    + H + '.chp-pkb{width:100%;min-height:42px;display:flex;align-items:center;gap:9px;border:1px solid #B4BFD0;border-left:5px solid var(--pc);border-radius:9px;padding:5px 11px 5px 9px;background:#fff;font:600 14px inherit;font-family:inherit;color:#000F4C;cursor:pointer;text-align:left}'
    + H + '.chp-pk.open .chp-pkb{border-color:#00BCDF;border-left-color:var(--pc);box-shadow:0 0 0 3px rgba(0,188,223,.18)}'
    + H + '.chp-pk .dot{flex:none;width:12px;height:12px;border-radius:50%;background:var(--pc);box-shadow:0 0 0 1px rgba(0,15,76,.18)}'
    + H + '.chp-pk .nm{flex:1;min-width:0;line-height:1.3}'
    + H + '.chp-pk .pr{flex:none;font-size:11px;font-weight:700;color:var(--qc);border:1px solid var(--qc);border-radius:999px;padding:1px 8px;white-space:nowrap}'
    + H + '.chp-pk .car{flex:none;color:#5B6780;font-size:11px}'
    + H + '.chp-pkbg{position:fixed;inset:0;z-index:40}'
    + H + '.chp-pkm{position:absolute;z-index:41;left:0;right:0;top:calc(100% + 4px);max-height:min(430px,60vh);overflow:auto;background:#fff;border:1px solid #B4BFD0;border-radius:11px;box-shadow:0 14px 34px rgba(0,15,76,.18);padding:4px 0 6px}'
    + H + '.chp-pkh{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;padding:7px 12px 6px;background:#F6F8FB;border-left:5px solid var(--qc);border-bottom:1px solid #E3E8F0;font-size:12px;color:#5B6780;letter-spacing:.04em}'
    + H + '.chp-pkh b{color:var(--qc);font-size:12.5px;text-transform:uppercase}'
    + H + '.chp-pki{width:100%;display:flex;align-items:center;gap:9px;border:0;background:#fff;padding:8px 12px 8px 17px;font:500 13.5px inherit;font-family:inherit;color:#18233D;cursor:pointer;text-align:left}'
    + H + '.chp-pki:hover{background:#F1F6FB}'
    + H + '.chp-pki.on{background:color-mix(in srgb,var(--pc) 13%,#fff);font-weight:700;color:#000F4C}'
    + H + '.chp-pki .ck{flex:none;color:#000F4C;font-weight:700}'
    + H + '.chp-sub{font-size:12.5px;color:#4D5A73;margin-top:5px;display:flex;justify-content:space-between;gap:8px}'
    + H + '.chp-cap{height:7px;border-radius:9px;background:#E6EAF0;margin-top:7px;overflow:hidden}'
    + H + '.chp-cap i{display:block;height:100%;background:#00BCDF;border-radius:9px}'
    + H + '.chp-cap.over i{background:#D63A32}'
    + H + '.chp-pax{display:grid;grid-template-columns:84px 1fr 1fr;gap:7px 8px;align-items:center}'
    + H + '.chp-pax .h{font-size:12.5px;color:#4D5A73;font-weight:600;text-align:center}'
    + H + '.chp-pax .r{font-weight:600;font-size:13.5px}'
    + H + '.chp-num{border:1px solid #B4BFD0;border-radius:9px;display:flex;align-items:center;padding:3px;background:#fff}'
    + H + '.chp-num button{width:30px;height:30px;border:0;border-radius:7px;background:#EEF1F6;color:#27344F;font:700 16px inherit;cursor:pointer;flex:none}'
    + H + '.chp-num input{flex:1;min-width:0;width:100%;border:0;text-align:center;font:700 15px inherit;font-family:inherit;color:#000F4C;outline:0;background:transparent;-moz-appearance:textfield}'
    + H + '.chp-num input::-webkit-outer-spin-button,' + H + '.chp-num input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}'
    + H + '.chp-tot{margin-top:9px;font-size:13px;color:#27344F;display:flex;justify-content:space-between;gap:8px}'
    + H + '.chp-tot b{color:#000F4C}'
    + H + '.chp-add{display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px dashed #CBD3E0;font-weight:500;cursor:pointer}'
    + H + '.chp-add:first-of-type{border-top:0}'
    + H + '.chp-add input{width:17px;height:17px;accent-color:#00BCDF;flex:none}'
    + H + '.chp-add .v{margin-left:auto;color:#4D5A73;font-size:13px;white-space:nowrap}'
    + H + '.chp-g2{display:grid;grid-template-columns:1fr 1fr;gap:10px}'
    + H + '.chp-note{font-size:12.5px;color:#4D5A73;line-height:1.5}'
    + H + '.chp-out{display:flex;flex-direction:column;gap:14px;min-width:0}'
    + H + '.chp-kpis{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}'
    + H + '.chp-kpis.two{grid-template-columns:1fr 1fr}'
    + H + '.chp-kpi{background:#fff;border:1px solid #CBD3E0;border-radius:14px;padding:13px 16px;min-width:0}'
    + H + '.chp-kpi .k{font-size:12.5px;color:#4D5A73;font-weight:600}'
    + H + '.chp-kpi .v{font-size:27px;font-weight:800;margin-top:3px;letter-spacing:-.01em;font-variant-numeric:tabular-nums}'
    + H + '.chp-kpi .s{font-size:13px;color:#27344F;margin-top:1px}'
    + H + '.chp-kpi.hi{background:#000F4C;border-color:#000F4C;color:#fff}'
    + H + '.chp-kpi.hi .k,' + H + '.chp-kpi.hi .s{color:#A9BCE0}'
    + H + '.chp-row2{display:grid;grid-template-columns:1fr 1.15fr;gap:14px;align-items:start}'
    + H + '.chp-row2.one{grid-template-columns:1fr}'
    + H + '.chp-bk{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(48px,1fr) 78px 40px;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #EDF0F5}'
    + H + '.chp-bk:last-of-type{border-bottom:0}'
    + H + '.chp-bk .bar{display:block;height:9px;border-radius:9px;background:#E6EAF0;overflow:hidden}'
    + H + '.chp-bk .bar i{display:block;height:100%;border-radius:9px}'
    + H + '.chp-bk .a{text-align:right;font-weight:700;font-variant-numeric:tabular-nums}'
    + H + '.chp-bk .p{text-align:right;color:#4D5A73;font-size:13px}'
    + H + '.chp-tgt{display:flex;align-items:center;gap:10px;flex-wrap:wrap}'
    + H + '.chp-tgt .chp-in{width:110px}'
    + H + '.chp-tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:11px}'
    + H + '.chp-tier{border:1.5px solid #CBD3E0;border-radius:12px;padding:11px 13px;background:#fff;text-align:left;cursor:pointer;font-family:inherit;color:inherit}'
    + H + '.chp-tier .m{font-size:13px;font-weight:700;color:#27344F}'
    + H + '.chp-tier .big{font-size:23px;font-weight:800;margin:4px 0 1px;font-variant-numeric:tabular-nums}'
    + H + '.chp-tier .ph{font-size:13px;color:#27344F}'
    + H + '.chp-tier .pf{font-size:13px;margin-top:6px;color:#0A8F5A;font-weight:600}'
    + H + '.chp-tier.on{border-color:#00BCDF;background:#F0FBFE;box-shadow:0 0 0 3px rgba(0,188,223,.15)}'
    + H + '.chp-tier.min{border-style:dashed}'
    + H + '.chp-rev{display:grid;grid-template-columns:1fr 1fr 1.2fr;gap:10px;margin-top:10px}'
    + H + '.chp-rv{border-radius:11px;padding:10px 12px;background:#F2F5F9}'
    + H + '.chp-rv .k{font-size:12.5px;color:#4D5A73;font-weight:600}'
    + H + '.chp-rv .v{font-size:19px;font-weight:800;margin-top:2px;font-variant-numeric:tabular-nums}'
    + H + '.chp-rv .v.sm{font-size:14.5px;line-height:1.35}'
    + H + '.chp-rv.bad{background:#FFEFED}' + H + '.chp-rv.bad .v{color:#C8322B}'
    + H + '.chp-rv.ok{background:#EAF8F1}' + H + '.chp-rv.ok .v{color:#0A7A4D}'
    + H + '.chp-rv.mid{background:#FFF5E0}' + H + '.chp-rv.mid .v{color:#8A5300}'
    + H + '.chp-warn{display:flex;gap:9px;align-items:flex-start;padding:8px 11px;border-radius:9px;margin-top:6px;font-size:13.5px;line-height:1.45}'
    + H + '.chp-warn:first-of-type{margin-top:0}'
    + H + '.chp-warn.w1{background:#FFF5E0;color:#7A4B00}' + H + '.chp-warn.w2{background:#E8F4FA;color:#00546A}' + H + '.chp-warn.w3{background:#FFEFED;color:#9A1F19}'
    + H + '.chp-foot{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}'
    + H + '.chp-btn{padding:10px 18px;border-radius:10px;font:700 13.5px inherit;font-family:inherit;border:1px solid #B4BFD0;background:#fff;color:#000F4C;cursor:pointer}'
    + H + '.chp-btn.l{background:#06C755;color:#fff;border-color:#06C755}'
    + H + '.chp-empty{padding:40px 20px;text-align:center;color:#4D5A73}'
    + H + '.chp-mtabs,' + H + '.chp-stk{display:none}'
    + '@media (max-width:1180px){' + H + '.chp-kpis{grid-template-columns:1fr 1fr}' + H + '.chp-row2{grid-template-columns:1fr}'
      + H + '.chp-hd{grid-template-columns:1fr;justify-items:center}' + H + '.chp-chips{justify-content:center}' + H + '.chp-mid{order:-1}}'
    /* โทรศัพท์ · สามแท็บ + แถบราคาแนะนำติดล่าง */
    + '@media (max-width:760px){'
      + H + '.chp{padding:0 0 86px;border-radius:0;margin:0 -8px}'
      + H + '.chp-hd{padding:14px 12px 8px;gap:9px}' + H + '.chp-page{font-size:19px;letter-spacing:.3em;padding-left:.3em}' + H + '.chp-brand{font-size:10px}'
      + H + '.chp-mtabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#fff;border-top:1px solid #CBD3E0;border-bottom:1px solid #CBD3E0;position:sticky;top:0;z-index:5}'
      + H + '.chp-mtabs button{padding:11px 0;border:0;background:transparent;font:600 14px inherit;font-family:inherit;color:#4D5A73;border-bottom:3px solid transparent;cursor:pointer}'
      + H + '.chp-mtabs button.on{color:#000F4C;border-bottom-color:#00BCDF}'
      + H + '.chp-wrap{grid-template-columns:1fr;padding:12px 12px 0;gap:10px}'
      + H + '.chp-card{padding:13px 14px}' + H + '.chp-out{gap:10px}'
      + H + '.chp-kpis,' + H + '.chp-kpis.two{grid-template-columns:1fr 1fr;gap:8px}' + H + '.chp-kpi{padding:10px 12px}' + H + '.chp-kpi .v{font-size:21px}'
      + H + '.chp-tiers{grid-template-columns:1fr;gap:7px}'
      + H + '.chp-tier{display:grid;grid-template-columns:1fr auto;align-items:center;column-gap:10px;padding:9px 12px}'
      + H + '.chp-tier .big{grid-column:2;grid-row:1;margin:0;font-size:20px;text-align:right}' + H + '.chp-tier .ph{grid-column:2;grid-row:2;text-align:right}'
      + H + '.chp-tier .m{grid-column:1;grid-row:1}' + H + '.chp-tier .pf{grid-column:1;grid-row:2;margin:2px 0 0}'
      + H + '.chp-rev{grid-template-columns:1fr 1fr}' + H + '.chp-rev .chp-rv:last-child{grid-column:1 / -1}'
      + H + '.chp-bk{grid-template-columns:112px 1fr 66px 38px;gap:6px}'
      + H + '.chp-foot{display:grid;grid-template-columns:1fr}'
      + H + '.chp-stk{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:40;background:#000F4C;color:#fff;padding:10px 16px calc(12px + env(safe-area-inset-bottom));justify-content:space-between;align-items:center;gap:10px}'
      + H + '.chp-stk .k{font-size:12px;color:#A9BCE0;font-weight:600}' + H + '.chp-stk .v{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}'
      + H + '.chp-stk button{background:#00BCDF;color:#fff;border:0;border-radius:10px;padding:11px 16px;font:700 14px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}'
      + H + '.chp.m-in .chp-out,' + H + '.chp.m-price .chp-inp,' + H + '.chp.m-cost .chp-inp{display:none}'
      + H + '.chp.m-price .chp-costonly,' + H + '.chp.m-cost .chp-priceonly{display:none}'
    + '}';
  var st = document.createElement('style'); st.id = 'chp-css'; st.textContent = css; document.head.appendChild(st);
}
function chpNumHtml(k){
  return '<span class="chp-num"><button type="button" onclick="chpStep(\'' + k + '\',-1)" aria-label="ลด">&minus;</button>'
    + '<input id="chp-' + k + '" type="number" inputmode="numeric" min="0" value="' + (+_chp[k] || 0) + '" onchange="chpSet(\'' + k + '\',this.value)" onfocus="this.select()">'
    + '<button type="button" onclick="chpStep(\'' + k + '\',1)" aria-label="เพิ่ม">+</button></span>';
}
function chpInputsHtml(X, full){
  var e = chpE, pl = X.pl, P = chpPlansView(), px = X.px, boat = X.boat;
  var rent = boat ? ctRentFor(boat.id, _chp.date || '', pl.famId || '') : null;
  if(rent && !(rent.perTrip > 0)) rent = null;
  var over = px.n > X.cap, pct = Math.min(100, X.cap ? Math.round(px.n / X.cap * 100) : 0);
  var h = '<div class="chp-card chp-inp">';
  h += '<div class="chp-sec">1 · โปรแกรมและเรือ</div>';
  /* §chpProgPick (2026-12-11) · owner: "โปรแกรม แยกตาม ท่าเรือหน่อย และดึงสีแต่ล่ะโปรแกรมมาใช้ด้วย"
     รายการเป็นกลุ่มตามท่า (ลำดับ PO_PIERS · ยังไม่ผูกเส้นทางอยู่ท้าย) · จุดสี = สีของโปรแกรม (ROUTES.color ผ่าน ctPlanCol)
     ไม่ใช้ <select> เพราะ option ใส่สีไม่ได้บน macOS / iOS */
  var ord = (typeof PO_PIERS !== 'undefined') ? PO_PIERS.map(function(p){ return p.k; }) : ['panwa','tublamu','ranong'];
  var PG = [], pgBy = {};
  P.forEach(function(p){ var k = ctPlanPier(p) || ''; if(!pgBy[k]){ pgBy[k] = { k:k, plans:[] }; PG.push(pgBy[k]); } pgBy[k].plans.push(p); });
  PG.sort(function(a, b){ var ia = ord.indexOf(a.k), ib = ord.indexOf(b.k); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  var plPier = ctPlanPier(pl) || '';
  h += '<div class="chp-fld"><div class="chp-lb">โปรแกรม</div><div class="chp-pk' + (_chp.popen ? ' open' : '') + '" style="--pc:' + e(ctPlanCol(pl)) + '">'
    + '<button type="button" id="chp-pid" class="chp-pkb" data-id="' + e(pl.id) + '" onclick="chpMenu()"><i class="dot"></i><span class="nm">' + e(pl.name || pl.id) + '</span>'
    + '<span class="pr" style="--qc:' + ctPierCol(plPier) + '">' + e(ctPierName(plPier)) + '</span><span class="car">&#9662;</span></button>';
  if(_chp.popen){
    h += '<div class="chp-pkbg" onclick="chpMenu(false)"></div><div class="chp-pkm" id="chp-pkm">'
      + PG.map(function(g){
          return '<div class="chp-pkh" style="--qc:' + ctPierCol(g.k) + '"><b>' + e(ctPierName(g.k)) + '</b><span>' + g.plans.length + ' โปรแกรม</span></div>'
            + g.plans.map(function(p){
                return '<button type="button" class="chp-pki' + (p.id === pl.id ? ' on' : '') + '" data-id="' + e(p.id) + '" style="--pc:' + e(ctPlanCol(p)) + '" onclick="chpSet(\'pid\',this.getAttribute(\'data-id\'))"><i class="dot"></i><span class="nm">' + e(p.name || p.id) + '</span>'
                  + (p.id === pl.id ? '<span class="ck">&#10003;</span>' : '') + '</button>';
              }).join('');
        }).join('') + '</div>';
  }
  h += '</div></div>';
  /* §chpBoatPick (2026-12-11) · owner: "เรือ ให้มีเลือกก่อน ว่า เรือ Love หรือเช่า แล้วพอขึ้น ก็แยกประเภทเรืออีกที Catamaran Speedboat 4 EN 3 EN" */
  var own = chpOwn(pl), G = chpBoatGroups(pl, own), BS = chpBoats.st || { pier:'', shop:0, other:0 };
  h += '<div class="chp-fld"><div class="chp-lb">เรือ</div>'
    + '<div class="chp-own"><button type="button" class="' + (own === 'love' ? 'on' : '') + '" onclick="chpSet(\'own\',\'love\')">เรือ Love</button>'
    + '<button type="button" class="' + (own === 'rent' ? 'on' : '') + '" onclick="chpSet(\'own\',\'rent\')">เรือเช่า</button></div>'
    + '<select id="chp-boat" class="chp-sel" onchange="chpSet(\'boatId\',this.value)">'
    + '<option value="">' + (pl.boatId && getBoat(pl.boatId) ? 'ตามแผน · ' + e(getBoat(pl.boatId).name) : 'ยังไม่เลือกเรือ · ใช้ความจุของแผน (' + Math.max(1, +pl.cap || 0) + ' คน)') + '</option>'
    + G.map(function(g){
        return '<optgroup label="' + e(g.label) + ' · ' + g.n + ' ลำ">' + g.engs.map(function(x){
          return '<option disabled class="chp-oh" value="">\u00A0\u00A0' + x.label + ' · ' + x.boats.length + ' ลำ</option>'
            + x.boats.map(function(b){
                return '<option value="' + e(b.id) + '"' + (_chp.boatId === b.id ? ' selected' : '') + '>\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0' + e(b.name) + ' · จุ ' + (+b.cap) + chpBoatTag(b, BS.pier) + '</option>';
              }).join('');
        }).join('') + '</optgroup>';
      }).join('') + '</select>'
    + (G.length ? '' : '<div class="chp-sub"><span>' + (own === 'rent' ? 'ไม่มีเรือเช่า' : 'ไม่มีเรือ Love') + (BS.pier && !_chp.allPier ? 'ที่ท่า ' + e(ctPierName(BS.pier)) + ' ในวันนี้' : 'ให้เลือก') + '</span></div>');
  if(BS.pier) h += '<div class="chp-at"><span>' + (_chp.allPier ? 'แสดงเรือทุกท่า' : 'เฉพาะเรือที่อยู่ท่า <b>' + e(ctPierName(BS.pier)) + '</b> วันที่ ' + e(chpDateTH(_chp.date)))
    + (BS.shop ? ' · อยู่อู่ ' + BS.shop + ' ลำ ไม่แสดง' : '') + '</span>'
    + ((BS.other || _chp.allPier) ? '<button type="button" id="chp-allpier" onclick="chpSet(\'allPier\',' + (_chp.allPier ? 'false' : 'true') + ')">' + (_chp.allPier ? 'เฉพาะท่านี้' : 'ดูทุกท่า (+' + BS.other + ')') + '</button>' : '') + '</div>';
  h += '<div class="chp-cap' + (over ? ' over' : '') + '"><i style="width:' + pct + '%"></i></div>';
  h += '<div class="chp-sub"><span>ใช้ที่นั่ง ' + px.n + ' / ' + X.cap + (boat ? ' · ' + (rent ? 'เรือเช่า' : 'เรือบริษัท') + ' · ' + (X.ctx.eng === '4EN' ? '4' : '3') + ' เครื่อง' : '') + '</span>'
    + '<span>' + (over ? '<b style="color:#C8322B">เกิน ' + (px.n - X.cap) + '</b>' : 'เหลือ ' + (X.cap - px.n)) + '</span></div></div>';
  h += '<div class="chp-g2"><div class="chp-fld"><div class="chp-lb">วันเดินทาง</div><input id="chp-date" class="chp-in" type="date" value="' + e(_chp.date) + '" onchange="chpSet(\'date\',this.value)"></div>';
  if(full) h += '<div class="chp-fld"><div class="chp-lb">ราคาน้ำมัน ฿/ลิตร</div><input id="chp-fuel" class="chp-in" type="number" step="0.01" min="0" value="' + e(X.ctx.fuel) + '" onchange="chpSet(\'fuel\',this.value)"></div>';
  h += '</div>';
  h += '<div class="chp-sec gap">2 · จำนวนลูกค้า</div><div class="chp-pax"><span></span><span class="h">ผู้ใหญ่</span><span class="h">เด็ก</span>'
    + '<span class="r">ต่างชาติ</span>' + chpNumHtml('adFR') + chpNumHtml('chFR')
    + '<span class="r">ไทย</span>' + chpNumHtml('adTH') + chpNumHtml('chTH') + '</div>'
    + '<div class="chp-tot"><span>รวม</span><b>' + px.n + ' คน · ผู้ใหญ่ ' + px.ad + ' · เด็ก ' + px.ch + '</b></div>';
  var A = chpAddons(pl, X.T, X.zero), rowBy = {}; X.C.rows.forEach(function(r){ rowBy[r.id] = r; });
  if(A.length){
    h += '<div class="chp-sec gap">3 · ของเสริม</div>';
    A.forEach(function(a){
      var r = rowBy[a.id];
      h += '<label class="chp-add"><input type="checkbox"' + (a.on ? ' checked' : '') + ' onchange="chpAddon(\'' + e(a.id) + '\',this.checked)">' + e(a.l)
        + '<span class="v">' + (full ? (a.on ? (r ? chpN(r.net) + ' ฿' : '0 ฿') : 'ไม่รวม') : (a.on ? 'รวมในราคา' : 'ไม่รวม')) + '</span></label>';
    });
  }
  h += '<div class="chp-sec gap">' + (A.length ? '4' : '3') + ' · ช่องทางขาย</div>'
    + '<div class="chp-fld"><div class="chp-lb">ค่าคอม agent (%) · ขายตรงใส่ 0</div><input id="chp-comm" class="chp-in" type="number" min="0" max="90" step="0.5" value="' + (+_chp.comm || 0) + '" onchange="chpSet(\'comm\',this.value)"></div>'
    + '<div class="chp-note">ราคาที่แสดงรวม VAT ' + chpE(X.T.vatRate || 0) + '% แล้ว · กำไร % คิดจากรายได้หลังหัก VAT และค่าคอม</div>';
  return h + '</div>';
}
function chpNotesHtml(X, full){
  var W = [], px = X.px;
  if(px.n > X.cap) W.push(['w3', '✕', '<b>เกินความจุเรือ ' + (px.n - X.cap) + ' คน</b> · ' + (X.boat ? chpE(X.boat.name) + ' ' : 'แผนนี้') + 'จุ ' + X.cap + ' คน ต้องเปลี่ยนเรือหรือแบ่งเป็น 2 ลำ']);
  if(X.boat){
    var bt = chpBoatTrip(X.boat), bp = chpBoatPier(X.boat), pp = ctPlanPier(X.pl);
    if(bt) W.push(['w1', '⚠︎', '<b>' + chpE(X.boat.name) + ' ถูกวางทริปไว้แล้ว</b>ในวันที่ ' + chpE(chpDateTH(_chp.date)) + ' · ' + (bt.charter ? 'Charter ' : '') + chpE(bt.name) + ' · เช็กกับ Operation ก่อนยืนยันลูกค้า']);
    if(bp === 'shop') W.push(['w3', '✕', '<b>' + chpE(X.boat.name) + ' อยู่อู่</b>ในวันที่ ' + chpE(chpDateTH(_chp.date)) + ' ยังใช้ไม่ได้']);
    else if(pp && bp && bp !== pp) W.push(['w1', '⚠︎', '<b>' + chpE(X.boat.name) + ' อยู่ท่า ' + chpE(ctPierName(bp)) + '</b>ในวันนั้น ไม่ใช่ท่า ' + chpE(ctPierName(pp)) + ' ของโปรแกรม']);
  }
  if(X.step) W.push(['w2', 'ⓘ', 'ถ้าลูกค้าเพิ่มเป็น <b>' + X.step.n + ' คน</b> ต้องเพิ่ม ' + chpE(X.step.lines.join(', ')) + (full ? ' (+' + chpN(X.step.add) + ' ฿)' : '') + ' ราคาจะขยับ']);
  if(full){
    var rent = X.C.rent;
    if(rent && rent.perTrip > 0) W.push(['w2', 'ⓘ', '<b>' + chpE(rent.name) + ' เป็นเรือเช่า</b> · คิดค่าเช่า ' + chpN(rent.perTrip) + ' ฿/ทริป' + (rent.inc && rent.inc.length ? ' (รวม ' + chpE(rent.inc.join(', ')) + ' แล้ว)' : ' แทนค่าเสื่อม กัปตัน และเด็กเรือ')]);
    if(X.refFuel > 0 && X.ctx.fuel > 0 && Math.abs(X.refFuel - X.ctx.fuel) / X.refFuel > 0.05)
      W.push(['w1', '⚠︎', '<b>ราคาน้ำมันที่ใช้คิด ' + X.ctx.fuel + ' ฿/ลิตร</b> ต่างจากราคาล่าสุดที่บันทึกไว้ (' + X.refFuel + ' ฿/ลิตร) · แก้ได้ในช่องราคาน้ำมัน']);
    if(!X.pl.famId) W.push(['w1', '⚠︎', 'แผนต้นทุนนี้ยังไม่ได้ผูกกับโปรแกรมในระบบ · ค่าเช่าเรือรายวันตามเส้นทางจะไม่ถูกนำมาคิด']);
  }
  if(!W.length) return '';
  return '<div class="chp-card chp-priceonly"><div class="chp-sec">ข้อควรรู้</div>'
    + W.map(function(w){ return '<div class="chp-warn ' + w[0] + '"><span>' + w[1] + '</span><span>' + w[2] + '</span></div>'; }).join('') + '</div>';
}
function chpOutHtml(X, full){
  var px = X.px, h = '<div class="chp-out">';
  var head = function(x){ return px.n ? 'ต่อหัว ' + chpN(x.head) + ' ฿' : ''; };
  var pf = function(x){ return 'กำไร ' + chpN(x.profit) + ' ฿'; };
  var tgtLabel = (_chp.mode === 'thb') ? 'กำไร ' + chpN(+_chp.thb || 0) + ' ฿' : 'กำไร ' + (+_chp.target || 0) + '%';
  /* KPI */
  h += '<div class="chp-kpis' + (full ? '' : ' two') + '">';
  if(full){
    h += '<div class="chp-kpi chp-costonly"><div class="k">ต้นทุนรวมต่อทริป</div><div class="v">' + chpN(X.cost) + '</div><div class="s">' + (px.n ? 'ต่อหัว ' + chpN(X.cost / px.n) + ' ฿' : '') + '</div></div>';
    h += '<div class="chp-kpi chp-costonly"><div class="k">ราคาคุ้มทุน</div><div class="v">' + chpN(X.be.price) + '</div><div class="s">' + head(X.be) + '</div><div class="s">ต่ำกว่านี้ขาดทุน</div></div>';
  }
  h += '<div class="chp-kpi chp-priceonly"><div class="k">ราคาขั้นต่ำ · กำไร ' + CHP_MIN + '%</div><div class="v">' + chpN(X.min.price) + '</div><div class="s">' + head(X.min) + '</div><div class="s">' + pf(X.min) + '</div></div>';
  h += '<div class="chp-kpi hi chp-priceonly"><div class="k">ราคาแนะนำ · ' + tgtLabel + '</div><div class="v">' + chpN(X.tgt.price) + '</div><div class="s">' + head(X.tgt) + '</div><div class="s">' + pf(X.tgt) + '</div></div>';
  h += '</div>';
  h += '<div class="chp-row2' + (full ? '' : ' one') + '">';
  /* ต้นทุนแยกก้อน */
  if(full){
    var COL = ['#000F4C','#2A4BA0','#00BCDF','#3FA7C6','#7FA3D6','#F2A33A','#A9B6CB','#C9D2DF'];
    var mx = X.groups.length ? X.groups[0].net : 1;
    h += '<div class="chp-card chp-costonly"><div class="chp-sec">ต้นทุนแยกก้อน (ต่อทริป)</div>';
    X.groups.forEach(function(g, i){
      h += '<div class="chp-bk"><span>' + chpE(g.g) + '</span><span class="bar"><i style="width:' + Math.max(2, Math.round(g.net / mx * 100)) + '%;background:' + COL[Math.min(i, COL.length - 1)] + '"></i></span>'
        + '<span class="a">' + chpN(g.net) + '</span><span class="p">' + (X.cost > 0 ? Math.round(g.net / X.cost * 100) : 0) + '%</span></div>';
    });
    h += '<div class="chp-tot"><span>ต้นทุนหลังหัก VAT ซื้อ · ยังไม่รวมค่าคอม</span><b>' + chpN(X.cost) + ' ฿</b></div></div>';
  }
  /* ราคาขาย */
  h += '<div class="chp-card chp-priceonly"><div class="chp-sec">ราคาขายที่ควรตั้ง</div>';
  h += '<div class="chp-tgt"><span class="chp-lb" style="margin:0">อยากได้กำไร</span>'
    + '<span class="chp-seg"><button type="button" class="' + (_chp.mode !== 'thb' ? 'on' : '') + '" onclick="chpSet(\'mode\',\'pct\')">%</button><button type="button" class="' + (_chp.mode === 'thb' ? 'on' : '') + '" onclick="chpSet(\'mode\',\'thb\')">บาท</button></span>'
    + (_chp.mode === 'thb'
        ? '<input id="chp-thb" class="chp-in" type="number" min="0" step="100" value="' + (+_chp.thb || 0) + '" onchange="chpSet(\'thb\',this.value)">'
        : '<input id="chp-target" class="chp-in" type="number" min="0" max="95" step="1" value="' + (+_chp.target || 0) + '" onchange="chpSet(\'target\',this.value)">')
    + '<span class="chp-note">หรือเลือกจากระดับด้านล่าง</span></div>';
  h += '<div class="chp-tiers">';
  X.tiers.forEach(function(t){
    var on = (_chp.mode !== 'thb' && +_chp.target === t.m);
    h += '<button type="button" class="chp-tier' + (on ? ' on' : '') + (t.m <= CHP_MIN ? ' min' : '') + '" onclick="chpSet(\'target\',' + t.m + ')">'
      + '<div class="m">' + t.m + '%' + (t.m === CHP_MIN ? ' · ขั้นต่ำ' : (t.m === 25 ? ' · แนะนำ' : '')) + '</div>'
      + '<div class="big">' + chpN(t.price) + '</div><div class="ph">' + (px.n ? chpN(t.head) + ' ฿/คน' : '') + '</div>'
      + '<div class="pf">กำไร ' + chpN(t.profit) + ' ฿</div></button>';
  });
  h += '</div>';
  h += '<div class="chp-sec gap">ลูกค้าต่อราคามา</div><div class="chp-tgt"><input id="chp-offer" class="chp-in" style="width:170px" type="number" min="0" step="100" placeholder="ใส่ราคาที่ลูกค้าเสนอ" value="' + chpE(_chp.offer) + '" onchange="chpSet(\'offer\',this.value)">'
    + '<span class="chp-note">' + (X.offer && px.n ? '= ' + chpN(X.offer.head) + ' ฿/คน' : 'บาท ทั้งลำ รวม VAT') + '</span></div>';
  if(X.offer){
    var o = X.offer, cls, txt;
    if(o.profit < 0){ cls = 'bad'; txt = 'ขาดทุน · ห้ามขาย'; }
    else if(o.pct < CHP_MIN - 1e-9){ cls = 'bad'; txt = 'ต่ำกว่าขั้นต่ำ ' + CHP_MIN + '% · ต้องขออนุมัติ'; }
    else if(o.price < X.tgt.price){ cls = 'mid'; txt = 'ขายได้ · ต่ำกว่าราคาแนะนำ ' + chpN(X.tgt.price - o.price) + ' ฿'; }
    else { cls = 'ok'; txt = 'ขายได้ · ถึงราคาแนะนำ'; }
    h += '<div class="chp-rev"><div class="chp-rv ' + (o.profit < 0 ? 'bad' : '') + '"><div class="k">กำไรที่เหลือ</div><div class="v">' + chpN(o.profit) + ' ฿</div></div>'
      + '<div class="chp-rv ' + cls + '"><div class="k">กำไร %</div><div class="v">' + (Math.round(o.pct * 10) / 10) + '%</div></div>'
      + '<div class="chp-rv ' + cls + '"><div class="k">สถานะ</div><div class="v sm">' + txt + '</div></div></div>';
  }
  h += '</div></div>';
  h += chpNotesHtml(X, full);
  h += '<div class="chp-foot chp-priceonly"><button type="button" class="chp-btn l" onclick="chpCopy()">คัดลอกสรุปราคาไป LINE</button></div>';
  return h + '</div>';
}
function chpDraw(){
  chpCSS();
  var host = document.getElementById('chp-host'); if(!host) return;
  var full = chpFull(), canFull = chpCanFull();
  if(!_chp.date) _chp.date = chpToday();
  if(!full && _chp.mtab === 'cost') _chp.mtab = 'price';
  chpSeed(false);
  /* §chpBoatAt · วันเดินทางที่อยู่นอกช่วงที่โหลดไว้: ขอเรือที่วางของเดือนนั้นจาก server แล้ววาดใหม่ (ขอเดือนละครั้ง) */
  try{
    var D = window.laOps && window.laOps.deployments, pr = (D && typeof D.ensureDays === 'function') ? D.ensureDays([_chp.date]) : null;
    if(pr && typeof pr.then === 'function') pr.then(function(){ var v = document.getElementById('view-charterprice'); if(v && v.classList.contains('active')) chpDraw(); });
  }catch(_){ }
  var ord = (typeof PO_PIERS !== 'undefined') ? PO_PIERS.map(function(p){ return p.k; }) : ['panwa','tublamu','ranong'];
  var pill = function(k, t){ return '<button type="button" class="chp-pill' + (_chp.pier === k ? ' on' : '') + '" onclick="chpPier(\'' + k + '\')">' + chpE(t) + '</button>'; };
  var h = '<div class="chp m-' + _chp.mtab + '">';
  h += '<div class="chp-hd"><div class="chp-pills">' + pill('', 'ทุกท่า') + ord.map(function(k){ return pill(k, ctPierName(k)); }).join('') + '</div>'
    + '<div class="chp-mid"><span class="chp-brand">LOVE ANDAMAN</span><span class="chp-page">CHARTER PRICE</span></div>'
    + '<div class="chp-chips">'
    + (canFull ? '<span class="chp-seg"><button type="button" class="' + (full ? '' : 'on') + '" onclick="chpSet(\'view\',\'sales\')">Sales</button><button type="button" class="' + (full ? 'on' : '') + '" onclick="chpSet(\'view\',\'\')">ผู้จัดการ</button></span>' : '')
    + '</div></div>';
  var X = chpCompute();
  if(!X){
    h += '<div class="chp-card chp-empty" style="margin:8px 14px">ยังไม่มีแผนต้นทุนของท่านี้ · สร้างแผนในหน้า ต้นทุน &amp; จุดคุ้มทุน ก่อน แล้วโปรแกรมจะขึ้นให้เลือกที่นี่</div></div>';
    host.innerHTML = h; return;
  }
  h += '<div class="chp-mtabs"><button type="button" class="' + (_chp.mtab === 'in' ? 'on' : '') + '" onclick="chpTab(\'in\')">กรอก</button>'
    + '<button type="button" class="' + (_chp.mtab === 'price' ? 'on' : '') + '" onclick="chpTab(\'price\')">ราคา</button>'
    + (full ? '<button type="button" class="' + (_chp.mtab === 'cost' ? 'on' : '') + '" onclick="chpTab(\'cost\')">ต้นทุน</button>' : '') + '</div>';
  h += '<div class="chp-wrap">' + chpInputsHtml(X, full) + chpOutHtml(X, full) + '</div>';
  h += '<div class="chp-stk"><div><div class="k">ราคาแนะนำ · ' + ((_chp.mode === 'thb') ? 'กำไร ' + chpN(+_chp.thb || 0) + ' ฿' : 'กำไร ' + (+_chp.target || 0) + '%') + '</div><div class="v">' + chpN(X.tgt.price) + ' ฿</div></div>'
    + (_chp.mtab === 'price' ? '<button type="button" onclick="chpCopy()">คัดลอกไป LINE</button>' : '<button type="button" onclick="chpTab(\'price\')">ดูราคา &rsaquo;</button>') + '</div>';
  h += '</div>';
  /* วาดใหม่ทั้งก้อน · คืนโฟกัสให้ช่องที่กำลังพิมพ์อยู่ */
  var act = document.activeElement, fid = (act && host.contains(act)) ? act.id : '';
  host.innerHTML = h;
  if(fid){ var el = document.getElementById(fid); if(el && el.tagName !== 'SELECT'){ try{ el.focus({ preventScroll:true }); }catch(_){ } } }
}
/* เข้าหน้า · โหมด operation-backend ต้องรอแผนต้นทุนจาก server ก่อน
   (ctPlans() ตอน cache ยังว่างจะสร้าง "เส้นทางที่ 1" แล้วบันทึกขึ้น server — ห้ามเรียกก่อนโหลดเสร็จ) */
function chpRender(){
  var host = document.getElementById('chp-host'); if(!host) return;
  var O = window.laOps, ops = !!(O && typeof O.enabled === 'function' && O.enabled());
  if(!ops || _chp.ready){ chpDraw(); return; }
  var C = O.costingPL;
  if(!C || typeof C.loadCosting !== 'function'){ host.innerHTML = '<div style="padding:32px;text-align:center;color:#A32D2D">หน้านี้ต้องใช้ข้อมูลต้นทุนจาก operation-backend</div>'; return; }
  host.innerHTML = (typeof O.loadingHtml === 'function') ? O.loadingHtml('กำลังโหลดข้อมูลต้นทุน...') : '<div style="padding:32px;text-align:center">กำลังโหลด...</div>';
  C.loadCosting().then(function(){ _chp.ready = true; chpDraw(); }, function(e){
    var msg = (e && e.statusCode === 403) ? 'บัญชีนี้ยังไม่มีสิทธิ์อ่านข้อมูลต้นทุนจาก server · แจ้งผู้ดูแลระบบ' : 'โหลดข้อมูลต้นทุนจาก operation-backend ไม่สำเร็จ ลองใหม่อีกครั้ง';
    host.innerHTML = '<div style="padding:32px;text-align:center;color:#A32D2D">' + msg + '</div>';
  });
}
