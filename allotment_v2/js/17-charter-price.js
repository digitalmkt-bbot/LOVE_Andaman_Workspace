/* ══ §chPrice (2026-12-11) · CHARTER PRICE · เครื่องคำนวณราคาเหมาลำ / กรุ๊ป ═══════════════════════
   owner: "ตอนนี้เรามี Cost & BEP แล้ว แต่จะทำเป็นไอเดีย ให้ User นำไปควรเอง คล้ายๆเหมือนเครื่องมือคำนวณ Charter
           User เลือก โปรแกรม เรือ ใส่จำนวน ใส่สัญชาติ แล้วระบบประมาณ ราคาต้นทุน ราคาขายควรเท่าไหร่ ถ้า' + chpL('อยากได้กำไร', 'Target profit') + ' เท่านี้ๆๆ"

   หน้านี้ไม่มีสูตรต้นทุนของตัวเอง · เอาแผนของหน้า ต้นทุน & จุดคุ้มทุน (ctPlans) มาโคลน แล้วเปลี่ยนเรือ
   จำนวนคน และของเสริมบนตัวโคลน ส่งเข้า ctCalc ตัวเดิม · ตัวเลขต้นทุนจึงเป็นชุดเดียวกับหน้านั้นเสมอ
   ไม่เขียนอะไรกลับ: ไม่มี ctPlansSave / ctWrite ในไฟล์นี้ (แผนจริงไม่ถูกแตะ)

   ราคาขาย · ' + chpL('กำไร ', 'Profit ') + '% คิดบนรายได้สุทธิ (หลังหัก VAT ขายและค่าคอม agent) แบบเดียวกับ ctProfitAt
     รายได้สุทธิ = ราคาขาย × (1 − VAT) × (1 − คอม)        ' + chpL('กำไร ', 'Profit ') + '= รายได้สุทธิ − ต้นทุนสุทธิ
     ราคาขายที่ให้' + chpL('กำไร ', 'Profit ') + 'm%  = ต้นทุนสุทธิ ÷ (1 − m) ÷ ((1 − VAT) × (1 − คอม))
   ราคาแนะนำปัดขึ้นเป็นหลักสิบ · กำไรที่แสดงคิดจากราคาที่ปัดแล้ว

   มุมมอง · คนที่มีสิทธิ์หน้า ต้นทุน & จุดคุ้มทุน (costing) เห็นแบบเต็ม (ต้นทุนแยกก้อน จุดคุ้มทุน)
            คนอื่นเห็นแบบ Sales: ราคาขั้นต่ำ ราคาแนะนำ และช่องคิดย้อนกลับ
   กำไรขั้นต่ำ 15% · owner เลือกบนการ์ด 2026-12-11 · ยังเป็นค่าคงที่ในไฟล์นี้ (CHP_MIN)
   โหลดหลัง 08-app.js · classic script · ฟังก์ชันขึ้นต้น chp ทั้งหมด
   ═════════════════════════════════════════════════════════════════════════════════════════ */
var CHP_MIN = 15;                 /* กำไรขั้นต่ำ % ที่ขายได้โดยไม่ต้องขออนุมัติ */
var CHP_TIERS = [15, 25, 35];
var _chp = { pid:'', boatId:'', pick:'', date:'', adFR:0, chFR:0, adTH:0, chTH:0, off:{}, au:{}, aed:'', comm:0, fuel:'',
             own:'', bcls:'', vz:'', vn:'', vr:'', mode:'pct', target:25, thb:'', offer:'', net:'', sell:'', mk:'', rnd:'', aud:'', view:'', pier:'', mtab:'in', ready:false, touched:false };

function chpE(s){ return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function chpN(n){ return Math.round(+n || 0).toLocaleString('en-US'); }
function chpUp10(n){ return Math.ceil((+n || 0) / 10 - 1e-9) * 10; }
function chpToday(){ var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
/* §chpEN (2026-12-11) · owner: "ต้องมี Version English สำหรับ User" · ภาษาตามปุ่ม TH/EN ของระบบ (laLangGet) + ปุ่มบนหัวหน้านี้
   chpL(ไทย, อังกฤษ) · ชื่อโปรแกรม ชื่อเรือ เป็นข้อมูล ไม่แปล · ชื่อหมวดต้นทุน / ของเสริมชุดตั้งต้นแปลผ่าน CHP_EN (ไม่รู้จัก = คงไทย) */
function chpEn(){ return (typeof laLangGet === 'function') && laLangGet() === 'en'; }
function chpL(th, en){ return chpEn() ? en : th; }
var CHP_EN = { 'ค่าเชื้อเพลิง':'Fuel', 'ค่าอาหารและเครื่องดื่ม':'Food & beverage', 'ค่าธรรมเนียมอุทยานแห่งชาติ':'National park fees', 'ค่าตอบแทนลูกเรือและไกด์':'Crew & guides',
  'ค่าใช้จ่ายดำเนินงานอื่น':'Other operating costs', 'ค่ารถรับส่ง':'Hotel transfer', 'ค่าธรรมเนียมท่าเทียบเรือ':'Pier fees', 'ค่าเรือหางยาว':'Longtail boat', 'ค่าเช่าเรือ':'Boat rental', 'อื่นๆ':'Other', 'ค่าขึ้นเกาะ':'Landing fees',
  'รถรับส่งโรงแรม':'Hotel transfer', 'ค่าอาหารบนเกาะ':'Lunch on the island', 'ไกด์ต่างชาติ':'Foreign-language guide', 'หางยาว · จอย (ต่อหัว)':'Longtail · join (per head)', 'หางยาว · เหมา (ต่อลำ)':'Longtail · private (per boat)',
  'ไกด์':'Guide', 'เด็กเรือ':'Boat crew', 'กัปตัน':'Captain' };
function chpD(t){ if(!chpEn()) return t; var k = String(t || '').trim(); return CHP_EN[k] || ((typeof laT === 'function') ? laT(k) : k); }
function chpPN(k){ return k ? ctPierName(k) : chpL('ยังไม่ระบุท่า', 'No pier set'); }
function chpLang(){ if(typeof laLangToggle === 'function') laLangToggle(); else chpRender(); }
function chpDateTH(ymd){
  if(chpEn()){ var mE = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || ''); return mE ? (+mE[3]) + ' ' + ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+mE[2] - 1] + ' ' + mE[1] : (ymd || ''); }
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd || ''); if(!m) return '';
  var MO = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  return (+m[3]) + ' ' + MO[+m[2] - 1] + ' ' + String(+m[1] + 543).slice(2);
}
function chpCanFull(){ return (typeof laAllowed !== 'function') || !!laAllowed('costing'); }
function chpFull(){ return chpCanFull() && _chp.view !== 'sales'; }
/* §chpRoute · ท่าของแผน · แผนชั่วคราวของโหมดจัดเส้นทางเองรู้ท่าของตัวเอง (pl.pier) ไม่ได้ผูกโปรแกรม */
function chpPlPier(pl){ return (pl && pl.custom) ? (pl.pier || '') : ctPlanPier(pl); }
function chpPlansView(){
  var P = ctPlans();
  if(!_chp.pier) return P;
  return P.filter(function(p){ return chpPlPier(p) === _chp.pier; });
}
function chpPlan(){
  if(typeof chrOn === 'function' && chrOn()) return chrPlan();   /* §chpRoute */
  var P = chpPlansView(); if(!P.length) return null;
  return P.filter(function(p){ return p.id === _chp.pid; })[0] || P[0];
}
function chpBoat(pl){
  var id = _chp.boatId || (pl && pl.boatId) || '';
  return (id && typeof getBoat === 'function') ? (getBoat(id) || null) : null;
}
/* §chpBoatAt (2026-12-11) · owner: "จะกรองตามเรือที่อยู่ที่ท่าเรือไหม และดึงตามเรือที่วาง ที่ถูกเซ็ตไว้ด้วยไหม"
   เรือที่เลือกได้ = ลำที่ "' + chpL('วันเดินทาง', 'Travel date') + '" อยู่ท่าเดียวกับโปรแกรม (getBoatCurrentPier: ใบย้ายท่า / ' + chpL('สถานะ', 'Status') + ' / ท่าประจำ) · ลำที่อยู่อู่ไม่ขึ้น
   _chp.allPier = ดูเรือทุกท่า · เรือที่เลิกใช้ไม่ขึ้น · แผนที่ยังไม่ผูกเส้นทาง (ไม่รู้ท่า) = ขึ้นทุกลำ */
/* §chpCapDay (2026-12-25) · owner: "ความจุของ ALu2 ไม่อัพเดท ในหน้า Charter Price ด้วย"
   ความจุ = ที่นั่งของวันเดินทาง (ปรับเฉพาะวัน › ช่วงวันที่ › ค่าตั้งต้น) ตัวเดียวกับ Boat Operation · ไม่อ่าน b.cap ตรง ๆ */
function chpCap(b){ return (typeof laCapOn === 'function') ? laCapOn(b, _chp.date || chpToday()) : (+(b && b.cap) || 0); }
function chpBoatPier(b){ return (typeof getBoatCurrentPier === 'function') ? getBoatCurrentPier(b, _chp.date || chpToday()) : (b.pier || ''); }
/* §chpBoatAt · ทริปที่ลำนี้ถูกวางไว้แล้วในวันเดินทาง (หน้า Boats running) · null = ยังว่าง */
function chpBoatTrip(b){
  var T = (typeof TRIPS !== 'undefined' && TRIPS) ? TRIPS[_chp.date || chpToday()] : null, t = (T && b) ? T[b.id] : null;
  if(!t || !t.route) return null;
  var r = (typeof getRoute === 'function') ? getRoute(t.route) : null;
  return { route: t.route, name: (r && r.name) || t.route, charter: t.type === 'charter' };
}
/* §chpBoatFree (2026-12-28) · owner: "เรือมันไม่ได้ขึ้นว่าว่างไหม" · "Farung01 ไม่ได้มีสเตตัสนะ"
   เดิม ว่าง = ยังไม่ถูกวางทริป อย่างเดียว · ไม่ได้ดูสถานะเรือ · เรือเช่าที่ไม่ได้เปิดเช่าวันนั้น และเรือที่ซ่อมอยู่ จึงขึ้นว่าว่าง
   ตอนนี้ถามสถานะของวันเดินทางด้วย (boatEffStatus ตัวเดียวกับ Boat Operation):
     trip = วางทริปแล้ว · none = เรือเช่าที่ไม่มีสถานะวันนั้น · off = ซ่อม / ไม่พร้อม / ยกเลิกเช่า / ค้างคืนกับทริปอื่น · free = ว่างจริง
   ทุกกลุ่มยังกดคิดราคาได้ (เรือเช่าที่ยังไม่มีสถานะ อาจเช่ามาเพื่องานนี้) */
function chpBoatState(b){
  if(chpBoatTrip(b)) return 'trip';
  var d = _chp.date || chpToday(), s = (typeof boatEffStatus === 'function') ? boatEffStatus(b, d) : null;
  if(s && s.noCharter) return 'none';
  if(s && s.s && s.s !== 'available') return 'off';
  if(typeof bkOvnHoldOn === 'function' && bkOvnHoldOn(b.id, d)) return 'off';
  return 'free';
}
/* เหตุผลสั้น ๆ ของลำที่ไม่พร้อม (ป้ายข้างชื่อเรือ) */
function chpBoatWhy(b){
  var s = (typeof boatEffStatus === 'function') ? boatEffStatus(b, _chp.date || chpToday()) : null;
  if(typeof chCxlIs === 'function' && chCxlIs(s)) return chpL('ยกเลิกเช่า', 'rental cancelled');
  if(s && s.s === 'fixing') return chpL('ซ่อม', 'fixing');
  if(s && s.s === 'available') return chpL('ค้างคืน', 'overnight trip');
  return chpL('ไม่พร้อม', 'unavailable');
}
/* §chpBoatSet (2026-12-11) · owner: "เอาแต่เรือวางขึ้นมา" · เรือที่วาง = ลำที่ถูกวางบนกระดาน Boat Operation ของวันนั้น (มีช่องใน TRIPS[วัน] · ยังไม่ใส่โปรแกรมก็นับ) */
function chpBoatSet(b){
  var T = (typeof TRIPS !== 'undefined' && TRIPS) ? TRIPS[_chp.date || chpToday()] : null, t = (T && b) ? T[b.id] : null;
  if(!t) return null;
  var r = (t.route && typeof getRoute === 'function') ? getRoute(t.route) : null;
  return { route: t.route || '', name: (r && r.name) || t.route || '', charter: t.type === 'charter' };
}
function chpBoats(pl){
  var pier = pl ? chpPlPier(pl) : null, st = { pier: pier || '', shop: 0, other: 0 };
  var L = (typeof BOATS !== 'undefined' ? BOATS : []).filter(function(b){ return b && b.id && b.active !== false && !b.retired && !b.serviceBoat && chpCap(b) > 0; });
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
/* §chrRent · เส้นทางที่จัดเองไม่มีรหัสโปรแกรม · ส่ง '_custom' ให้ ctRentFor (ดู 17c) */
function chpRid(pl){ return (pl && pl.custom) ? '_custom' : ((pl && pl.famId) || ''); }
function chpIsRent(b, pl){
  if(!b) return false;
  if(b.ownership === 'charter') return true;
  var r = ctRentFor(b.id, _chp.date || '', chpRid(pl));
  return !!(r && r.perTrip > 0);
}
/* §chpEng2 (2026-12-26) · owner: "บางลำมีเป็น 2 เครื่องด้วยนะ ใบสรุป จะสรุปผิด" · เดิมลำที่ไม่ถึง 4 เครื่องถูกเรียกว่า 3 EN ทั้งหมด (Choksomboon29 มี 2 เครื่อง)
   ป้ายและใบสรุปใช้จำนวนเครื่องจริงของลำ · ไม่ได้กรอกจำนวนเครื่อง = 0 · ไม่พิมพ์จำนวนเครื่อง (กลุ่ม "ไม่ระบุเครื่อง") ดีกว่าเดาว่า 3 · ต้นทุนยังคิดสองแบบตามสูตรกลาง (4EN กับที่เหลือ) */
function chpBoatEng(b){ var n = Math.round(+(b && b.engineCount) || 0); return n >= 4 ? 4 : (n >= 1 ? n : 0); }
function chpEngTxt(k, sep){ return k > 0 ? (sep || '') + k + ' EN' : ''; }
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
  if(pier && at && at !== pier) x += (at === 'shop') ? chpL(' · อยู่อู่', ' · in workshop') : chpL(' · อยู่ท่า ', ' · at ') + chpE(chpPN(at));
  if(t) x += ' · ' + (t.charter ? chpL('ติด Charter', 'On charter') : chpL('วางแล้ว', 'Assigned')) + ': ' + chpE(t.name);
  return x;
}
function chpBoatType(b){ var t = String((b && b.type) || '').toLowerCase(); return /cat/.test(t) ? 'cat' : (/speed/.test(t) ? 'sp' : 'oth'); }
function chpBoatGroups(pl, own){
  var G = [{ k:'cat', label:'Catamaran', engs:[] }, { k:'sp', label:'Speedboat', engs:[] }, { k:'oth', label:chpL('ประเภทอื่น', 'Other'), engs:[] }];
  G.forEach(function(g){ g.engs = [4, 3, 2, 1, 0].map(function(k){ return { k:k, label:k ? k + ' EN' : chpL('ไม่ระบุเครื่อง', 'engines not set'), boats:[] }; }); g.n = 0; });
  chpBoats(pl).forEach(function(b){
    if(chpIsRent(b, pl) !== (own === 'rent')) return;
    var g = G.filter(function(x){ return x.k === chpBoatType(b); })[0];
    g.engs.filter(function(x){ return x.k === chpBoatEng(b); })[0].boats.push(b); g.n++;
  });
  G.forEach(function(g){ g.engs = g.engs.filter(function(x){ return x.boats.length; }); });
  return G.filter(function(g){ return g.n; });
}
/* §chpBoatClass (2026-12-11) · owner (ภาพรายการเรือที่มีชื่อลำ): "อันนี้ไม่ต้องขึ้นชื่อเรือไหม แยกประเภทเรือก็พอ จะได้เสนอราคาก่อน และจะใช้เรือลำไหน ก็ค่อยแจ้งทีหลัง"
   เลือกแค่ "ประเภทเรือ + จำนวนเครื่องยนต์" (_chp.bcls เช่น 'cat4', 'sp3') · ไม่เลือกลำ
   ต้นทุนคิดจากลำในกลุ่มที่ต้นทุนสูงสุด (ราคาที่เสนอจึงพอสำหรับทุกลำในกลุ่ม) · ความจุ = ลำที่ใหญ่สุด และเตือนเมื่อคนเกินลำที่เล็กสุด
   ว่าง = ลำที่อยู่ท่าของโปรแกรมในวันเดินทาง สถานะพร้อมใช้ และยังไม่ถูกวางทริป (§chpBoatFree) */
function chpClasses(pl, own){
  var out = [];
  chpBoatGroups(pl, own).forEach(function(g){ g.engs.forEach(function(x){
    var caps = x.boats.map(chpCap);
    out.push({ key:g.k + x.k, label:g.label + ' · ' + x.label, type:g.label, eng:x.k, boats:x.boats, min:Math.min.apply(null, caps), max:Math.max.apply(null, caps),
               /* owner 2026-12-11 15:11: "ให้ขึ้นเรือที่ว่างหรือเปล่า" · ว่าง = อยู่ท่าของโปรแกรมในวันเดินทาง และยังไม่ถูกวางทริป (ไม่มีโปรแกรมใน TRIPS ของวันนั้น) */
               free:x.boats.filter(function(b){ return chpBoatState(b) === 'free'; }) });   /* §chpBoatFree · และสถานะวันนั้นพร้อมใช้ */
  }); });
  return out;
}
/* §chpBoatChip (2026-12-11) · owner: "เรือ ให้เป็น ชิป 3 อัน เรียงกัน เอาตามแผนต้นทุนออก พอกดเรือให้ขึ้นว่าเรือไหนว่าง ของวันนั้น"
   ต้องมีประเภทที่เลือกอยู่เสมอ · ยังไม่เคยกด = ประเภทของเรือที่ปักไว้กับแผน → จำนวนเครื่องของแผน → ตัวแรก
   ไม่มีเรือให้เลือกเลย (ท่านั้นไม่มีเรือในวันนั้น) = null → คิดตามแผนต้นทุน */
function chpClass(pl){
  var CL = chpClasses(pl, chpOwn(pl)); if(!CL.length) return null;
  var hit = CL.filter(function(c){ return c.key === _chp.bcls; })[0]; if(hit) return hit;
  var pb = (pl.boatId && typeof getBoat === 'function') ? getBoat(pl.boatId) : null;
  if(pb){ hit = CL.filter(function(c){ return c.key === chpBoatType(pb) + chpBoatEng(pb); })[0]; if(hit) return hit; }
  var en = (pl.eng === '4EN') ? 4 : 3;
  return CL.filter(function(c){ return c.eng === en; })[0] || CL.filter(function(c){ return (c.eng >= 4) === (en === 4); })[0] || CL[0];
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
/* §chpAddPrice (2026-12-26) · owner (ภาพของเสริม): "ต้องมี ปรับ ให้ด้วย · Lunch ควรเห็นราคา ว่าเท่าไหร่ คนละเท่าไหร่ ต้องสามารถแก้ราคาได้ด้วย"
   ของเสริมที่คิดจากราคาต่อหน่วยตัวเดียว (ต่อคน / ต่อครั้ง / ต่อไกด์) · โชว์ "กี่หน่วย × ราคา" และแก้ราคาต่อหน่วยของใบนี้ได้ (_chp.au[id]) · ไม่แตะแผนหรือสูตรกลาง
   บรรทัดที่มีหลายส่วนประกอบ หรือคิดจากน้ำมัน = ไม่ให้แก้ที่นี่ · รถรับส่งมีปุ่มแก้ของตัวเองอยู่แล้ว (§chpVanRow) */
function chpAddUnit(pl, T, id){
  if(id === 'van' && chpVanZone() !== 'plan') return null;
  var ln = (T.lines || []).filter(function(l){ return l.id === id; })[0]; if(!ln) return null;
  var L = ctEffLine(ln, pl); if(L.parts.length !== 1) return null;
  var p = L.parts[0]; if(p.fuel || !/^(var|fix|step)$/.test(p.k || '')) return null;
  var base = +p.u || 0, kind = ln.od ? 'od' : p.k;
  var mixed = (kind === 'var') && ['uTH','uCh','uChTH'].some(function(k){ return p[k] != null && p[k] !== '' && (+p[k] || 0) !== base; });
  var man = (_chp.au[id] != null && _chp.au[id] !== '');
  return { kind:kind, base:base, u:man ? +_chp.au[id] : base, man:man, mixed:mixed && !man };
}
function chpAddPrice(id, v){
  var t = String(v == null ? '' : v).replace(/,/g, '').trim();
  if(t === '' || !(+t >= 0)) delete _chp.au[id]; else _chp.au[id] = Math.round(+t * 100) / 100;
  chpRender();
}
function chpAddEdit(id){ _chp.aed = (_chp.aed === id) ? '' : id; chpRender(); }
function chpAddAuto(id){ delete _chp.au[id]; _chp.aed = ''; chpRender(); }
/* แผนโคลนสำหรับคิดครั้งนี้ · ไม่ถูกบันทึก */
/* §chpVanZone (2026-12-11) · owner: "รถต้องมีระบุ Phuket Khaolak ด้วย เพราะราคาต่างกันนะ"
   ค่ารถของหน้านี้คิดเป็น "จำนวนคัน × ราคาต่อคันของโซน" จากตารางราคารถของหน้า ราคาจริง (vanRate · PK = ภูเก็ต, KL = เขาหลัก)
   แทนบรรทัดรถต่อหัวของแผน · _chp.vz = 'PK' | 'KL' | 'plan' (' + chpL('ต่อหัวตามแผน', 'Per head (plan)') + 'เหมือนหน้าต้นทุน) · ยังไม่เลือก = PK
   จำนวนคัน = คน ÷ ที่นั่งต่อคัน (ค่ากลางของรถตู้ในทะเบียน ไม่มี = 10) ปัดขึ้น · แก้เองได้ (_chp.vn)
   ราคาต่อคัน = ราคาที่กลุ่มรถส่วนใหญ่ใช้กับเส้นทางและโซนนั้น (นับตามจำนวนคันในกลุ่ม) · ผู้จัดการแก้เองได้ (_chp.vr) */
function chpVanSeat(){
  var c = (typeof SB_VEHICLES !== 'undefined' ? SB_VEHICLES : []).filter(function(v){ return v && v.active !== false && (!v.type || v.type === 'van') && +v.capacity > 0; })
            .map(function(v){ return +v.capacity; }).sort(function(a, b){ return a - b; });
  return c.length ? c[Math.floor((c.length - 1) / 2)] : 10;
}
function chpVanRate(pl, zone){
  if(pl && pl.custom) return chrVanRate(pl.pier, zone);   /* §chpRoute · ท่าเรือ × โซน */
  if(typeof vanRate !== 'function') return 0;
  var G = (typeof vanGroups === 'function') ? vanGroups() : [], by = {}, best = null;
  G.forEach(function(g){ var r = vanRate(g.key, pl.famId || '', zone); by[r] = (by[r] || 0) + g.vans.length; });
  Object.keys(by).forEach(function(r){ if(best == null || by[r] > by[best] || (by[r] === by[best] && +r > +best)) best = r; });
  return (best != null) ? +best : vanRate('p:—', pl.famId || '', zone);
}
function chpVanZone(){ return (_chp.vz === 'KL' || _chp.vz === 'plan') ? _chp.vz : 'PK'; }
function chpVan(pl, T, n){
  var z = chpVanZone(); if(z === 'plan') return null;
  if(!(T.lines || []).some(function(l){ return l.id === 'van'; })) return null;
  var seat = chpVanSeat(), auto = n > 0 ? Math.ceil(n / seat) : 0, table = chpVanRate(pl, z);
  var vans = (_chp.vn !== '' && +_chp.vn >= 0) ? Math.round(+_chp.vn) : auto;
  var rate = (_chp.vr !== '' && +_chp.vr >= 0) ? +_chp.vr : table;
  return { zone:z, seat:seat, auto:auto, vans:vans, table:table, rate:rate, amt:vans * rate };
}
function chpWorkPlan(pl, T, n, bid){
  if(bid == null) bid = _chp.boatId;
  var w = JSON.parse(JSON.stringify(pl));
  delete w._asOf;
  w.boats = 1;
  if(bid) w.boatId = bid;
  if(bid && bid !== (pl.boatId || '')) w.rentOff = 0;      /* §rentOffPlan เป็นของลำที่ปักไว้กับแผนเท่านั้น */
  if(_chp.fuel !== '' && +_chp.fuel > 0) w.fuel = +_chp.fuel;
  w.ovr = w.ovr || {};
  if(pl.custom) chrApply(w, T, bid);   /* §chpRoute · ลิตรน้ำมันตามระยะทางและลำ */
  chpAddons(pl, T).forEach(function(a){
    var o = w.ovr[a.id] = w.ovr[a.id] || {};
    o.off = a.on ? 0 : 1;
    var U = a.on ? chpAddUnit(pl, T, a.id) : null;   /* §chpAddPrice */
    if(U && U.man){
      var q = { u:U.u, u4:U.u };
      if(U.kind === 'var'){ q.uTH = U.u; q.uCh = U.u; q.uChTH = U.u; }
      o.p = (o.p || []).slice(); o.p[0] = Object.assign({}, o.p[0] || {}, q);
    }
  });
  var V = chpVan(pl, T, (n == null) ? chpPax().n : n);
  if(V){ var ov = w.ovr.van = w.ovr.van || {}; ov.p = [{ k:'fix', per:'', q:V.vans, q4:V.vans, u:V.rate, u4:V.rate, uTH:'', uCh:'', uChTH:'' }]; }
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
  var ctx = { eng:eng, boats:1, fuel:+w.fuel || 0, boatId:(w.boatId || ''), routeId:chpRid(w),
           ownCalc:(w.rentOff ? 1 : 0), date:(_chp.date || ''),
           pax:px.n + extra, paxTH:px.th, paxFR:px.fr + extra, paxCh:px.ch, paxChTH:px.chTH };
  /* §chpVanZone · บรรทัดรถที่เป็น "ของสั่งเพิ่ม" (§ctOd) คิด ราคาต่อหน่วย × จำนวนที่สั่ง · จำนวนที่สั่ง = จำนวนคัน */
  var V = chpVan(w, ctTpl(), px.n + extra);
  if(V) ctx.odQty = { van:V.vans };
  return ctx;
}
/* ผลทั้งหมดของหน้าจอ · คิดครั้งเดียวต่อการวาด */
function chpCompute(){
  var pl = chpPlan(); if(!pl) return null;
  var T = pl.custom ? chrTpl(ctTpl()) : ctTpl();   /* §chpRoute · + บรรทัดค่าขึ้นเกาะ */
  var boat = chpBoat(pl), px = chpPax(), cls = _chp.boatId ? null : chpClass(pl), bid = _chp.boatId || '';
  /* §chpPickBoat (2026-12-18) · owner: "ค่าเช่าเรือ 52000 เอามาจากไหน และเรือที่เราเช่ารายเดือนมา ทำไมไม่มี" → เลือก "กดชื่อลำเพื่อคิดราคาลำนั้น"
     ไม่ได้กด = ลำที่ต้นทุนสูงสุดของประเภท (เหมือนเดิม) · กดแล้ว (_chp.pick) = คิดจากลำนั้น ทั้งลำว่างและลำที่วางทริปแล้ว */
  var picked = null;
  if(cls){
    var top = -1;
    cls.cost = {};
    cls.boats.forEach(function(b){ var wb = chpWorkPlan(pl, T, null, b.id), cb = ctCalc(wb, chpCtx(wb, b, px), T).net; cls.cost[b.id] = cb; if(cb > top){ top = cb; boat = b; } });
    cls.top = boat.id;
    picked = _chp.pick ? cls.boats.filter(function(b){ return b.id === _chp.pick; })[0] || null : null;
    if(picked) boat = picked;
    bid = boat.id;
  }
  var w = chpWorkPlan(pl, T, null, bid);
  var cap = picked ? Math.max(1, chpCap(picked)) : cls ? cls.max : ((boat && chpCap(boat) > 0) ? chpCap(boat) : Math.max(1, +pl.cap || 0));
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
      var w2 = chpWorkPlan(pl, T, n, bid), C2 = ctCalc(w2, chpCtx(w2, boat, px, n), T), diff = [], add = 0;
      C2.rows.forEach(function(r){ var d = r.fix - (base[r.id] || 0); if(d > 0.5){ diff.push(String(r.l || '').trim()); add += d; } });
      if(diff.length) step = { n:n, lines:diff, add:add };
    }
  }
  var refFuel = (typeof ctRefFuel === 'function') ? ctRefFuel() : 0;
  return { T:T, pl:pl, w:w, boat:boat, px:px, cap:cap, ctx:ctx, C:C, R:R, comm:comm, keep:keep, cost:cost,
           groups:groups, step:step, refFuel:refFuel, zero:zero, van:chpVan(pl, T, px.n), cls:cls, picked:picked,
           be:at(chpUp10(cost / keep)), min:at(priceAt(CHP_MIN)), tgt:at(tgtPrice),
           tiers:CHP_TIERS.map(function(m){ var x = at(priceAt(m)); x.m = m; return x; }),
           offer:(+_chp.offer > 0 ? at(+_chp.offer) : null), at:at };
}

/* ── คำสั่งจากหน้าจอ ───────────────────────────────────────────────────────────────────────── */
function chpSet(k, v){
  if(k === 'pid'){ _chp.popen = false; _chp.vr = ''; _chp.bcls = ''; _chp.pid = v; _chp.boatId = ''; _chp.pick = ''; _chp.own = ''; _chp.off = {}; _chp.au = {}; _chp.aed = ''; _chp.fuel = ''; _chp.net = ''; _chp.sell = ''; chpSeed(true); }
  else if(k === 'own'){ if(v !== chpOwn(chpPlan())){ _chp.boatId = ''; _chp.bcls = ''; _chp.pick = ''; } _chp.own = v; }
  else if(k === 'bcls'){ _chp.bcls = v || ''; _chp.boatId = ''; _chp.pick = ''; }
  /* §chpPickBoat · กดชื่อลำซ้ำ = กลับไปคิดจากลำที่แพงสุด */
  else if(k === 'pick'){ _chp.pick = (v && v !== _chp.pick) ? v : ''; }   /* §chpBoatPick · เปลี่ยนแท็บ = เลือกเรือใหม่ */
  else if(k === 'adFR' || k === 'chFR' || k === 'adTH' || k === 'chTH'){ _chp[k] = Math.max(0, Math.min(999, Math.round(+v || 0))); _chp.touched = true; }
  else if(k === 'target'){ _chp.target = Math.max(0, Math.min(95, +v || 0)); _chp.mode = 'pct'; }
  else if(k === 'thb'){ _chp.thb = Math.max(0, +String(v).replace(/,/g, '') || 0); _chp.mode = 'thb'; }
  else if(k === 'offer'){ var o = +String(v).replace(/,/g, '') || 0; _chp.offer = o > 0 ? o : ''; }
  else if(k === 'comm'){ _chp.comm = Math.max(0, Math.min(90, +v || 0)); }
  else if(k === 'date'){ _chp.date = /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : chpToday(); _chp.pick = ''; }
  else if(k === 'vz'){ _chp.vz = v; _chp.vr = ''; }
  else if(k === 'vedit'){ _chp.vedit = !!+v; }
  else if(k === 'vn'){ _chp.vn = (String(v).trim() === '' || !(+v >= 0)) ? '' : Math.min(99, Math.round(+v)); }
  else if(k === 'vr'){ _chp.vr = (String(v).trim() === '' || !(+v >= 0)) ? '' : +v; }
  else if(k === 'fuel'){ _chp.fuel = (+v > 0) ? +v : ''; }
  else _chp[k] = v;
  chpRender();
}
function chpVanAuto(){ _chp.vn = ''; _chp.vr = ''; _chp.vedit = false; chpRender(); }
function chpStep(k, d){ chpSet(k, (+_chp[k] || 0) + d); }
function chpAddon(id, on){ _chp.off[id] = on ? 0 : 1; chpRender(); }
/* §chpClear (2026-12-18) · owner "มีตัวล้างให้ใหม่" · เริ่มใบเสนอราคาใหม่: ลูกค้า 0, เรือ/ลำที่เลือก, ของเสริม, รถ, ค่าคอม, กำไรเป้า, ราคาที่ลูกค้าต่อ กลับค่าตั้งต้น · ท่า โปรแกรม วันที่ ภาษา มุมมอง คงเดิม */
function chpReset(){
  ['pick','boatId','own','bcls','fuel','vz','vn','vr','thb','offer','net','sell','mk'].forEach(function(k){ _chp[k] = ''; });
  _chp.off = {}; _chp.au = {}; _chp.aed = ''; _chp.comm = 0; _chp.mode = 'pct'; _chp.target = 25; _chp.vedit = false; _chp.touched = false; _chpH.from = null;
  chpSeed(true); chpRender();
}
function chpPier(k){ _chp.pier = k || ''; _chp.pid = ''; _chp.pick = ''; _chp.bcls = ''; _chp.vr = ''; _chp.boatId = ''; _chp.own = ''; _chp.off = {}; _chp.au = {}; _chp.aed = ''; _chp.fuel = ''; _chp.net = ''; _chp.sell = ''; chpSeed(true); chpRender(); }
function chpMenu(on){ _chp.popen = (on == null) ? !_chp.popen : !!on; chpRender(); }
function chpDay(d){
  var o = new Date((_chp.date || chpToday()) + 'T00:00:00'); if(isNaN(o)) o = new Date();
  o.setDate(o.getDate() + d);
  chpSet('date', o.getFullYear() + '-' + ('0' + (o.getMonth() + 1)).slice(-2) + '-' + ('0' + o.getDate()).slice(-2));
}
function chpTab(t){ _chp.mtab = t; chpRender(); var m = document.querySelector('.main'); if(m) m.scrollTop = 0; }
/* ค่าตั้งต้นของจำนวนคน · จากแผนที่เลือก (คนที่แผนคาดไว้ สัดส่วนไทย/เด็กของแผน) · ไม่ทับเลขที่ผู้ใช้กรอกเอง */
function chpSeed(force){
  if(_chp.touched && !force) return;
  var pl = chpPlan(); if(!pl) return;
  if(_chp.touched) return;
  /* owner 2026-12-18 "เวลาขึ้น ให้ขึ้น 0 ก่อน User ไปใส่คนเอง" · เปิดหน้า / เปลี่ยนโปรแกรม = ลูกค้า 0 ทุกช่อง (chpSeedPlan ยังเติมตามแผนได้ ใช้ในเทสต์) */
  _chp.adTH = 0; _chp.chTH = 0; _chp.chFR = 0; _chp.adFR = 0;
}
function chpSeedPlan(){
  var pl = chpPlan(); if(!pl) return;
  var n = Math.max(1, Math.round(+pl.pax || 20)), ch = (typeof ctChdAt === 'function') ? ctChdAt(pl, n) : 0;
  var th = Math.min(n, Math.max(0, Math.round(+pl.paxTH || 0)));
  var chTH = n ? Math.round(ch * th / n) : 0;
  _chp.adTH = th - chTH; _chp.chTH = chTH; _chp.chFR = ch - chTH; _chp.adFR = Math.max(0, n - th - (ch - chTH));
}
function chpLineText(X){
  var L = [], px = X.px, on = chpAddons(X.pl, X.T, X.zero).filter(function(a){ return a.on; }).map(function(a){
    return chpD(a.l) + ((a.id === 'van' && X.van) ? ' (' + (X.van.zone === 'KL' ? 'Khaolak' : 'Phuket') + ')' : ''); });
  L.push(chpL('ใบเสนอราคา Charter · LOVE ANDAMAN', 'Charter quotation · LOVE ANDAMAN'));
  L.push(chpL('โปรแกรม: ', 'Programme: ') + (X.pl.name || ''));
  if(_chp.date) L.push(chpL('วันเดินทาง: ', 'Travel date: ') + chpDateTH(_chp.date));
  if(X.cls) L.push(chpL('เรือ: ', 'Boat: ') + X.cls.type + (X.cls.eng ? ' ' + X.cls.eng + chpL(' เครื่องยนต์', ' engines') : '') + chpL(' (จุได้ถึง ', ' (up to ') + X.cap + chpL(' คน)', ' pax)'));
  else if(X.boat) L.push(chpL('เรือ: ', 'Boat: ') + X.boat.name + chpL(' (จุ ', ' (capacity ') + X.cap + chpL(' คน)', ' pax)'));
  L.push(chpL('จำนวน: ', 'Guests: ') + px.n + chpL(' คน (ผู้ใหญ่ ', ' pax (adults ') + px.ad + (px.ch ? chpL(' · เด็ก ', ' · children ') + px.ch : '') + ')');
  if(on.length) L.push(chpL('รวม: ', 'Includes: ') + on.join(', '));
  chpDealLines(X).forEach(function(t){ L.push(t); });   /* §chpDeal · Net Rate + Selling Price (เอเจนต์) หรือราคาเหมาลำ (ลูกค้า) */
  return L.join('\n');
}
function chpCopy(){
  var X = chpCompute(); if(!X) return;
  var txt = chpLineText(X);
  chpHCopied();   /* §chpHist · ราคาที่ส่งลูกค้า = เก็บในประวัติให้เอง */
  var done = function(){ if(typeof showToast === 'function') showToast(chpL('คัดลอกสรุปราคาแล้ว · วางใน LINE ได้เลย', 'Price summary copied. Paste it in LINE.')); };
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
    /* §chpHead (2026-12-11) · owner (ภาพหัวหน้า): "ไซส์นี้ น่าจะให้พอดีเท่ากับ Reconfirm และเพิ่มวันที่ให้หน่อย ตรึงหัวให้ด้วย"
       ขนาด / ระยะ ชุดเดียวกับหัวของ Re-Confirm แบบ snow (§dcSnow .dc-top) · ซ้าย = วันเดินทาง (‹ เลขวัน ชื่อวัน เดือน › Today)
       ตรึงด้วยตัวแปร --rc-top / --rc-pull / --rc-side ที่ rcSyncSticky วัดให้ (หัวมี class rc-chrome ให้ตัววัดหาเจอ) */
    + H + '.chp-hd{position:sticky;top:var(--rc-top,6px);z-index:40;background:#F6F8FB;display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:calc(var(--rc-pull,18px) + 12px) calc(var(--rc-side,18px) + 20px) 11px;margin:calc(var(--rc-pull,18px) * -1 - 6px) calc(var(--rc-side,18px) * -1 - 6px) 4px;border-radius:16px 16px 0 0}'
    + H + '.chp-hd::before{content:"";position:absolute;left:0;right:0;bottom:100%;height:var(--rc-top,6px);background:var(--rc-gap,#F5F2ED);pointer-events:none}'
    + H + '.chp-dbar{flex:1 1 0;display:flex;align-items:center;gap:9px}'
    + H + '.chp-arw{width:27px;height:27px;flex:none;padding:0;border:1px solid rgba(0,0,0,.13);background:#fff;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;color:#7d7a74;font-size:14px;font-weight:600;line-height:1;cursor:pointer}'
    + H + '.chp-arw:hover{background:#EEF1F6}'
    + H + '.chp-today{padding:5px 13px;font:700 11px inherit;font-family:inherit;background:#000F4C;color:#fff;border:1px solid #000F4C;border-radius:999px;flex:none;margin-left:2px;cursor:pointer}'
    + H + '.chp-dnum{font-size:32px;font-weight:800;letter-spacing:-1px;line-height:1;color:#000F4C;min-width:43px;text-align:center;font-variant-numeric:tabular-nums}'
    + H + '.chp-dgrp{line-height:1.15;display:inline-block}'
    + H + '.chp-dwk{display:block;font-size:15px;font-weight:800;color:#1F2A44;line-height:1.05}'
    + H + '.chp-dmo{position:relative;display:block;font-size:9px;font-weight:800;letter-spacing:.13em;color:#8d8880;text-transform:uppercase;cursor:pointer}'
    + H + '.chp-dmo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}'
    + H + '.chp-pills{display:flex;gap:6px;flex-wrap:wrap}'
    + H + '.chp-pill{padding:6px 14px;border-radius:999px;border:1px solid #B4BFD0;font:600 13px inherit;font-family:inherit;color:#27344F;background:#fff;cursor:pointer}'
    + H + '.chp-pill.on{background:#000F4C;color:#fff;border-color:#000F4C}'
    + H + '.chp-mid{flex:none;text-align:center;white-space:nowrap}'
    + H + '.chp-brand{display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#8d8880;margin-bottom:2px}'
    + H + '.chp-page{display:block;font-size:20px;font-weight:800;letter-spacing:.46em;padding-left:.46em;color:#000F4C}'
    + H + '.chp-page::after{content:"";display:block;height:2px;width:46%;margin:5px auto 0;background:#00BCDF;border-radius:2px}'
    + H + '.chp-chips{flex:1 1 0;display:flex;gap:9px;justify-content:flex-end;align-items:center;flex-wrap:wrap}'
    + H + '.chp-chips .chp-seg{border-radius:13px}' + H + '.chp-chips .chp-seg button{height:26px;padding:0 12px;font-size:11px;font-weight:700}'
    + H + '.chp-chip{padding:5px 11px;border-radius:8px;background:#E8F4FA;color:#00546A;font-weight:600;font-size:13px;display:inline-flex;align-items:center;gap:6px}'
    + H + '.chp-chip input{border:0;background:transparent;font:inherit;color:inherit;font-family:inherit;padding:0;outline:0}'
    + H + '.chp-seg{display:inline-flex;border:1px solid #B4BFD0;border-radius:9px;overflow:hidden;background:#fff}'
    + H + '.chp-seg button{padding:6px 13px;border:0;background:transparent;font:600 13px inherit;font-family:inherit;color:#27344F;cursor:pointer}'
    + H + '.chp-seg button.on{background:#00BCDF;color:#fff}'
    + H + '.chp-wrap{display:grid;grid-template-columns:minmax(340px,440px) 1fr;gap:16px;padding:8px 14px 0;align-items:start}'
    + H + '.chp-card{background:#fff;border:1px solid #CBD3E0;border-radius:14px;padding:16px 18px}'
    + H + '.chp-sec{font-size:12px;letter-spacing:.14em;font-weight:700;color:#4D5A73;margin:2px 0 9px}'
    + H + '.chp-sech{display:flex;align-items:center;justify-content:space-between;gap:8px}'
    + H + '.chp-clr{height:26px;padding:0 11px;border:1px solid #D5DCE6;border-radius:999px;background:#fff;font:600 12px inherit;font-family:inherit;letter-spacing:0;color:#27344F;cursor:pointer}'
    + H + '.chp-clr:hover{border-color:#00A9CC;color:#00708A}'
    + H + '.chp-sec.gap{margin-top:16px}'
    + H + '.chp-lb{font-size:13px;color:#27344F;margin-bottom:4px;font-weight:500}'
    + H + '.chp-fld{margin-bottom:11px}'
    + H + '.chp-in,' + H + '.chp-sel{width:100%;height:38px;border:1px solid #B4BFD0;border-radius:9px;padding:0 11px;font:600 14px inherit;font-family:inherit;color:#000F4C;background:#fff;outline:0}'
    + H + '.chp-in:focus,' + H + '.chp-sel:focus{border-color:#00BCDF;box-shadow:0 0 0 3px rgba(0,188,223,.18)}'
    + H + '.chp-lbr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}' + H + '.chp-lbr .chp-lb{margin:0}'
    + H + '.chp-own{display:inline-flex;gap:5px}'
    + H + '.chp-own button{height:26px;padding:0 12px;border:1px solid #B4BFD0;border-radius:999px;background:#fff;font:600 12px inherit;font-family:inherit;color:#5B6780;cursor:pointer}'
    + H + '.chp-own button.on{background:#E3F7FB;border-color:#00BCDF;color:#00546A}'
    + H + '.chp-cls{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}'
    + H + '.chp-cls button{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-height:48px;padding:6px 9px;border:1px solid #B4BFD0;border-radius:10px;background:#fff;font-family:inherit;cursor:pointer;text-align:left}'
    + H + '.chp-cls button b{font:700 12.5px inherit;white-space:nowrap;font-family:inherit;color:#000F4C}'
    + H + '.chp-cls button small{font:500 11px inherit;white-space:nowrap;font-family:inherit;color:#5B6780}'
    + H + '.chp-cls button.on{border-color:#00BCDF;background:#EAF9FC;box-shadow:inset 0 0 0 1px #00BCDF}'
    + H + '.chp-cls button.full small{color:#B4541A}'
    + H + '.chp-cls .en::before{content:" · "}'
    + H + '.chp-free{margin-top:7px;padding:8px 10px;border:1px solid #BFE9F3;border-radius:10px;background:#F3FBFD}'
    + H + '.chp-free .hd{font-size:11.5px;font-weight:700;color:#00546A;margin-bottom:5px}'
    + H + '.chp-free .rw{display:flex;gap:8px;align-items:flex-start;margin-top:4px}'
    + H + '.chp-free .k{flex:none;min-width:74px;font-size:11.5px;font-weight:700;padding-top:3px}'
    + H + '.chp-free .k.ok{color:#0C6B47}' + H + '.chp-free .k.bz{color:#B4541A}'
    + H + '.chp-free .v{display:flex;flex-wrap:wrap;gap:4px}'
    + H + '.chp-free .v i{font-style:normal;font-size:12px;font-weight:600;color:#000F4C;background:#fff;border:1px solid #CFE3D9;border-radius:999px;padding:2px 9px}'
    + H + '.chp-free .v i.bz{border-color:#F0D9C6;color:#6B4A2E}'
    + H + '.chp-free .v button{font:600 12px inherit;font-family:inherit;color:#000F4C;background:#fff;border:1px solid #CFE3D9;border-radius:999px;padding:2px 9px;cursor:pointer;white-space:nowrap}'
    + H + '.chp-free .v button:hover{border-color:#00A9CC}'
    + H + '.chp-free .v button.bz{border-color:#F0D9C6;color:#6B4A2E;background:#FFFBF7}'
    + H + '.chp-free .v button.on{background:#00A9CC;border-color:#00A9CC;color:#fff}' + H + '.chp-free .v button.on small{color:#E6F7FB}'
    + H + '.chp-free .hd.bz{color:#8A4A1E;margin:6px 0 4px}'
    + H + '.chp-free .v button.no:not(.on)' + ',' + H + '.chp-free .v button.of:not(.on){border-style:dashed;border-color:#B9C1CF;color:#5B6780;background:#F6F7FA}' + H + '.chp-free .hd.no' + ',' + H + '.chp-free .hd.of{color:#5B6780;margin:6px 0 4px}'
    + H + '.chp-free .ft{margin-top:5px;font-size:11px;color:#5B6780}'
    + H + '.chp-free .v small{font-weight:500;color:#5B6780}' + H + '.chp-free .v em{font-size:12px;color:#5B6780;font-style:normal}'
    + H + '.chp-pills.in{display:flex;flex-wrap:wrap;gap:6px}' + H + '.chp-pills.in .chp-pill{height:30px;padding:0 13px;font-size:12.5px}'
    + H + '.chp-sel option.chp-oh{font-weight:700;color:#00546A}'
    + H + '.chp-van{margin:0 0 8px 26px;padding:8px 10px;border:1px solid #D5DDE9;border-radius:10px;background:#F6F8FB}'
    + H + '.chp-vrow{cursor:default;flex-wrap:nowrap}' + H + '.chp-vrow .nm{cursor:pointer;white-space:nowrap}'
    + H + '.chp-vrow .v{display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}' + H + '.chp-vrow .v small{font-size:10.5px;color:#7A869C;font-weight:600}'
    + H + '.chp-vz{display:inline-flex;border:1px solid #B4BFD0;border-radius:7px;overflow:hidden;background:#fff;flex:none}'
    + H + '.chp-vz button{height:24px;padding:0 7px;border:0;background:transparent;font:600 11.5px inherit;font-family:inherit;color:#27344F;cursor:pointer}'
    + H + '.chp-ved{width:26px;height:26px;flex:none;border:1px solid #CBD3E0;border-radius:7px;background:#fff;color:#4D5A73;font-size:13px;cursor:pointer;padding:0}' + H + '.chp-ved.on{background:#E3F7FB;border-color:#00BCDF;color:#006595}'
    + H + '.chp-vauto{margin-left:auto;border:0;background:none;color:#006595;font:600 12px inherit;font-family:inherit;cursor:pointer;text-decoration:underline}'
    + H + '.chp-vz button.on{background:#00BCDF;color:#fff}'
    + H + '.chp-vr{display:flex;align-items:center;gap:7px;margin-top:8px;font-size:13px;color:#27344F}'
    + H + '.chp-vr .chp-in{width:62px;height:32px;padding:0 8px;text-align:center}'
    + H + '.chp-vr .chp-in.w{width:92px}'
    + H + '.chp-van .chp-note{margin-top:6px}'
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
    + H + '.chp-arow{cursor:default}' + H + '.chp-arow label{display:flex;align-items:center;gap:9px;cursor:pointer;min-width:0}' + H + '.chp-arow .v{display:flex;flex-direction:column;align-items:flex-end;line-height:1.15}' + H + '.chp-arow .v small{font-size:10.5px;color:#7A869C;font-weight:600}' + H + '.chp-aedit .chp-vr{margin-top:0}'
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
    + H + '.chp-kpi.hi{background:linear-gradient(135deg,#00A9CC,#006595);border-color:#0090B5;color:#fff}'
    + H + '.chp-kpi.hi .k,' + H + '.chp-kpi.hi .s{color:#DDF4FA}'
    + H + '.chp-row2{display:grid;grid-template-columns:1fr 1.15fr;gap:14px;align-items:stretch}'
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
    /* §chpSum */
    + H + '.chp-col{display:flex;flex-direction:column;gap:14px;min-width:0}'
    + H + '.chp-col .chp-foot{margin-top:auto}'
    + H + '.chp-sr{display:grid;grid-template-columns:104px 1fr;gap:10px;padding:6px 0;border-top:1px dashed #CBD3E0;align-items:baseline}'
    + H + '.chp-sec + .chp-sr{border-top:0}'
    + H + '.chp-sr .k{font-size:12.5px;color:#4D5A73;font-weight:600}'
    + H + '.chp-sr .v{font-size:13.5px;min-width:0}' + H + '.chp-sr .v b{font-weight:700;color:#000F4C}'
    + H + '.chp-sr .v small{font-size:12px;color:#4D5A73;margin-left:7px}'
    + H + '.chp-st{display:inline-block;font-size:12px;font-weight:600;padding:2px 9px;border-radius:999px;margin:0 5px 4px 0;background:#EEF1F6;color:#6B7890;text-decoration:line-through}'
    + H + '.chp-st.on{background:#E3F7FB;color:#006595;text-decoration:none}'
    + H + '.chp-sp{margin-top:10px;padding:11px 13px;border-radius:11px;background:#F1F5FA;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}'
    + H + '.chp-sp span{font-size:12.5px;color:#4D5A73;font-weight:600}' + H + '.chp-sp b{margin-left:auto;font-size:20px;font-weight:800;color:#006595}'
    + H + '.chp-sp small{flex:1 1 100%;text-align:right;font-size:12px;color:#4D5A73}'
    + H + '.chp-btn{padding:10px 18px;border-radius:10px;font:700 13.5px inherit;font-family:inherit;border:1px solid #B4BFD0;background:#fff;color:#000F4C;cursor:pointer}'
    + H + '.chp-btn.l{background:#06C755;color:#fff;border-color:#06C755}'
    + H + '.chp-empty{padding:40px 20px;text-align:center;color:#4D5A73}'
    + H + '.chp-mtabs,' + H + '.chp-stk{display:none}'
    + '@media (max-width:1180px){' + H + '.chp-kpis{grid-template-columns:1fr 1fr}' + H + '.chp-row2{grid-template-columns:1fr}'
      + '}'
    /* §chpScroll (2026-12-11) · owner (ภาพกล่องกรอกข้อมูล): "ขอให้เลื่อนได้ แค่อันนี้ดีไหม"
       จอกว้าง: สองคอลัมน์สูงเท่าจอใต้หัว · กล่องกรอกข้อมูลเลื่อนในตัวเอง ฝั่งราคาอยู่กับที่ (เลื่อนเองเฉพาะเมื่อจอเตี้ยจนไม่พอ) */
    + '@media (min-width:761px){'
      + H + '.chp{min-height:0;padding-bottom:6px}'
      + '#view-charterprice.view{padding-bottom:0;margin-bottom:0}'
      + H + '.chp-wrap{height:calc(100vh - var(--rc-hd,112px) - 44px);min-height:420px;align-items:stretch}'
      /* §chpEdge (2026-12-11) · owner: "หมายถึงขอบบนของข้อมูล ให้ตรงกับ Side bar" + "เอาให้เต็มหน้าจอ"
         แผงทั้งหน้า (.chp) ขยับขึ้นให้ขอบบนเสมอขอบบนของ Sidebar และยาวลงถึงขอบล่างของ Sidebar
         ค่าวัดจาก Sidebar จริงตอนวาด (chpFitEdge) · หัวหน้าตรึงที่ขอบเดียวกัน */
      + H + '.chp.fit{display:flex;flex-direction:column;margin-top:var(--chp-mt,0px);margin-bottom:var(--chp-mb,0px);height:var(--chp-h,auto)}'
      + H + '.chp.fit .chp-hd{top:var(--chp-top,6px)}'
      + H + '.chp.fit .chp-wrap{flex:1 1 0;height:auto;min-height:0}'
      + H + '.chp-inp{overflow-y:auto;max-height:100%;overscroll-behavior:contain}'
      + H + '.chp-out{overflow-y:auto;max-height:100%;padding:0 2px 2px 0}'
      + H + '.chp-out > *{flex:none}'
      /* §chpFit (2026-12-11) · owner (ภาพหน้าจริง ฝั่งขวาเลื่อนขึ้นไปเอง): "ปรับขอบบนให้ตรงกับฝั่งซ้าย แล้วเอาให้เต็มหน้าจอ"
         ฝั่งขวาพอดีจอเสมอ: แถวล่างกินที่ที่เหลือ · ถ้าเนื้อหายาวเกิน ให้เลื่อนในกล่อง "ข้อควรรู้" / "สรุปรายการทริป" แทนการเลื่อนทั้งฝั่ง */
      + H + '.chp-out > .chp-row2{flex:1 1 0;min-height:300px;grid-template-rows:minmax(0,1fr)}'
      + H + '.chp-col{min-height:0}'
      + H + '.chp-col > *{flex:none}'
      + H + '.chp-col:first-child > .chp-card:last-child,' + H + '.chp-col > .chp-sum{flex:1 1 0;min-height:110px;overflow-y:auto;overscroll-behavior:contain}'
      /* จอกว้างไม่ถึง 1480 (เช่น 1366): ฝั่งขวาแคบเกินสำหรับสองคอลัมน์ · เรียงเป็นคอลัมน์เดียว แล้วให้ฝั่งขวาเลื่อนในตัวเอง */
      + '}@media (min-width:761px) and (max-width:1480px){'
      + H + '.chp-out > .chp-row2{flex:none;grid-template-columns:1fr;grid-template-rows:none}'
      + H + '.chp-col:first-child > .chp-card:last-child,' + H + '.chp-col > .chp-sum{flex:none;overflow:visible;min-height:0}'
      + H + '.chp-col .chp-foot{margin-top:0}'
    + '}'
    /* โทรศัพท์ · สามแท็บ + แถบราคาแนะนำติดล่าง */
    + '@media (max-width:760px){'
      + H + '.chp{padding:0 0 86px;border-radius:0;margin:0 -8px}'
      + H + '.chp-hd{position:static;margin:0;padding:12px 12px 8px;border-radius:0}' + H + '.chp-hd::before{display:none}' + H + '.chp-dnum{font-size:26px;min-width:34px}' + H + '.chp-today{display:none}' + H + '.chp-cls button{padding:6px 8px}' + H + '.chp-cls button b{font-size:12px;line-height:1.2}' + H + '.chp-cls .en{display:block}' + H + '.chp-cls .en::before{content:""}' + H + '.chp-cls button small{font-size:10.5px}' + H + '.chp-mid{order:-1;flex:1 1 100%}' + H + '.chp-page{font-size:17px;letter-spacing:.3em;padding-left:.3em}'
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
      + H + '.chp-stk{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:40;background:linear-gradient(135deg,#00A9CC,#006595);color:#fff;padding:10px 16px calc(12px + env(safe-area-inset-bottom));justify-content:space-between;align-items:center;gap:10px}'
      + H + '.chp-stk .k{font-size:12px;color:#DDF4FA;font-weight:600}' + H + '.chp-stk .v{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}'
      + H + '.chp-stk button{background:#fff;color:#006595;border:0;border-radius:10px;padding:11px 16px;font:700 14px inherit;font-family:inherit;cursor:pointer;white-space:nowrap}'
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
  var rent = boat ? ctRentFor(boat.id, _chp.date || '', chpRid(pl)) : null;
  if(rent && !(rent.perTrip > 0)) rent = null;
  var over = px.n > X.cap, pct = Math.min(100, X.cap ? Math.round(px.n / X.cap * 100) : 0);
  var h = '<div class="chp-card chp-inp">';
  h += '<div class="chp-sec chp-sech"><span>' + (pl.custom ? chpL('1 · เส้นทาง', '1 · Route') : chpL('1 · โปรแกรมและเรือ', '1 · Programme & boat')) + '</span><button type="button" class="chp-clr" id="chp-clr" onclick="chpReset()" title="' + chpL('ล้างค่าทั้งหมด เริ่มใบเสนอราคาใหม่ (โปรแกรมและวันที่คงเดิม)', 'Clear everything for a new quote (programme and date stay)') + '">↺ ' + chpL('ล้าง', 'Clear') + '</button></div>';
  /* §chpPierPick · owner: "ฝั่งโปรแกรม ควรมีให้เลือกท่าเรือแยกด้วยไหม" · ปุ่มท่าเรือย้ายจากหัวหน้ามาอยู่เหนือช่องโปรแกรม */
  var cm = !!pl.custom;
  h += chrModeHtml();   /* §chpRoute */
  if(cm) h += chrBuilderHtml(X, full);
  if(!cm){
  var pOrd = (typeof PO_PIERS !== 'undefined') ? PO_PIERS.map(function(p){ return p.k; }) : ['panwa','tublamu','ranong'];
  var pPill = function(k, t){ return '<button type="button" data-p="' + k + '" class="chp-pill' + (_chp.pier === k ? ' on' : '') + '" onclick="chpPier(\'' + k + '\')">' + e(t) + '</button>'; };
  h += '<div class="chp-fld"><div class="chp-lb">' + chpL('ท่าเรือ', 'Pier') + '</div><div class="chp-pills in">' + pPill('', chpL('ทุกท่า', 'All piers')) + pOrd.map(function(k){ return pPill(k, chpPN(k)); }).join('') + '</div></div>';
  /* §chpProgPick (2026-12-11) · owner: "โปรแกรม แยกตาม ท่าเรือหน่อย และดึงสีแต่ล่ะโปรแกรมมาใช้ด้วย"
     รายการเป็นกลุ่มตามท่า (ลำดับ PO_PIERS · ยังไม่ผูกเส้นทางอยู่ท้าย) · จุดสี = สีของโปรแกรม (ROUTES.color ผ่าน ctPlanCol)
     ไม่ใช้ <select> เพราะ option ใส่สีไม่ได้บน macOS / iOS */
  var ord = (typeof PO_PIERS !== 'undefined') ? PO_PIERS.map(function(p){ return p.k; }) : ['panwa','tublamu','ranong'];
  var PG = [], pgBy = {};
  P.forEach(function(p){ var k = chpPlPier(p) || ''; if(!pgBy[k]){ pgBy[k] = { k:k, plans:[] }; PG.push(pgBy[k]); } pgBy[k].plans.push(p); });
  PG.sort(function(a, b){ var ia = ord.indexOf(a.k), ib = ord.indexOf(b.k); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
  var plPier = chpPlPier(pl) || '';
  h += '<div class="chp-fld"><div class="chp-lb">' + chpL('โปรแกรม', 'Programme') + '</div><div class="chp-pk' + (_chp.popen ? ' open' : '') + '" style="--pc:' + e(ctPlanCol(pl)) + '">'
    + '<button type="button" id="chp-pid" class="chp-pkb" data-id="' + e(pl.id) + '" onclick="chpMenu()"><i class="dot"></i><span class="nm">' + e(pl.name || pl.id) + '</span>'
    + '<span class="pr" style="--qc:' + ctPierCol(plPier) + '">' + e(chpPN(plPier)) + '</span><span class="car">&#9662;</span></button>';
  if(_chp.popen){
    h += '<div class="chp-pkbg" onclick="chpMenu(false)"></div><div class="chp-pkm" id="chp-pkm">'
      + PG.map(function(g){
          return '<div class="chp-pkh" style="--qc:' + ctPierCol(g.k) + '"><b>' + e(chpPN(g.k)) + '</b><span>' + g.plans.length + chpL(' โปรแกรม', ' programmes') + '</span></div>'
            + g.plans.map(function(p){
                return '<button type="button" class="chp-pki' + (p.id === pl.id ? ' on' : '') + '" data-id="' + e(p.id) + '" style="--pc:' + e(ctPlanCol(p)) + '" onclick="chpSet(\'pid\',this.getAttribute(\'data-id\'))"><i class="dot"></i><span class="nm">' + e(p.name || p.id) + '</span>'
                  + (p.id === pl.id ? '<span class="ck">&#10003;</span>' : '') + '</button>';
              }).join('');
        }).join('') + '</div>';
  }
  h += '</div></div>';
  }
  /* owner: "วันที่น่าจะต้องขยับไปใต้โปรแกรม" · เรือที่ว่างขึ้นกับวัน จึงเลือกวันก่อนเลือกเรือ */
  /* owner: "ราคาน้ำมัน เอาไปอยู่กับวันที่เลย" */
  h += '<div class="' + (full ? 'chp-g2' : '') + '">';
  h += '<div class="chp-fld"><div class="chp-lb">' + chpL('วันเดินทาง', 'Travel date') + '</div><input id="chp-date" class="chp-in" type="date" value="' + e(_chp.date) + '" onchange="chpSet(\'date\',this.value)"></div>';
  if(full) h += '<div class="chp-fld"><div class="chp-lb">' + chpL('ราคาน้ำมัน ฿/ลิตร', 'Fuel price ฿/litre') + '</div><input id="chp-fuel" class="chp-in" type="number" step="0.01" min="0" value="' + e(X.ctx.fuel) + '" onchange="chpSet(\'fuel\',this.value)"></div>';
  h += '</div>';
  /* §chpBoatPick → §chpBoatClass · ปุ่ม เรือ Love / เรือเช่า (เล็ก สีฟ้า) แล้วเลือกประเภทเรือ + เครื่องยนต์ · ไม่มีชื่อลำ */
  var own = chpOwn(pl), CL = chpClasses(pl, own), BS = chpBoats.st || { pier:'', shop:0, other:0 }, cur = X.cls ? X.cls.key : '';
  var planBoat = (pl.boatId && typeof getBoat === 'function') ? getBoat(pl.boatId) : null;
  h += '<div class="chp-fld"><div class="chp-lbr"><div class="chp-lb">' + chpL('เรือ', 'Boat') + '</div>'
    + '<div class="chp-own"><button type="button" class="' + (own === 'love' ? 'on' : '') + '" onclick="chpSet(\'own\',\'love\')">' + chpL('เรือ Love', 'Love boats') + '</button>'
    + '<button type="button" class="' + (own === 'rent' ? 'on' : '') + '" onclick="chpSet(\'own\',\'rent\')">' + chpL('เรือเช่า', 'Rented') + '</button></div></div>'
    + '<div class="chp-cls" id="chp-boat">'
    + CL.map(function(c){
        return '<button type="button" data-c="' + c.key + '" class="' + (cur === c.key ? 'on' : '') + '" onclick="chpSet(\'bcls\',\'' + c.key + '\')"><b>' + e(c.type) + '<span class="en">' + (c.eng ? c.eng + ' EN' : chpL('ไม่ระบุเครื่อง', 'engines not set')) + '</span></b><small>'
          + chpL('จุ ', 'cap ') + (c.min === c.max ? c.max : c.min + '–' + c.max) + ' · ' + chpL('ว่าง ', 'free ') + c.free.length + chpL(' ลำ', '') + '</small></button>';
      }).join('') + '</div>';
  if(X.cls){
    /* §chpPickBoat · ลำว่างก่อน แล้วลำที่วางทริปแล้ว · กดลำไหน คิดราคาจากลำนั้น · §chpBoatFree · แยกลำที่ไม่มีสถานะ / ไม่พร้อม ออกจากลำว่าง */
    var st = X.cls.free, by = function(k){ return X.cls.boats.filter(function(b){ return chpBoatState(b) === k; }); }, bz = by('trip'), no = by('none'), of = by('off'), useId = X.boat ? X.boat.id : '';
    var pb = function(b, cl){
      var r = ctRentFor(b.id, _chp.date || '', chpRid(pl)), t = cl === 'bz' ? chpBoatTrip(b) : null, on = b.id === useId;
      /* owner 2026-12-18 "ให้กระชับหน่อย" · ลำละบรรทัดเดียว: ชื่อ · จุ · ค่าเช่า (เดือน = รายเดือนต่อทริป, วัน = เหมารายวัน) · ทริปที่วางอยู่ไปอยู่ใน title */
      var rt = (full && r && r.perTrip > 0) ? ' · ' + chpN(r.perTrip) + (r.mode === 'day' ? chpL('/วัน', '/day') : chpL('/ทริป', '/trip')) : '';
      return '<button type="button" data-b="' + e(b.id) + '" class="' + cl + (on ? ' on' : '') + '"' + (t ? ' title="' + e(chpL('วางแล้ว: ', 'On: ') + t.name) + '"' : '') + ' onclick="chpSet(\'pick\',\'' + e(b.id) + '\')">'
        + (on ? '✓ ' : '') + e(b.name) + ' <small>' + chpCap(b) + rt + (cl === 'of' ? ' · ' + e(chpBoatWhy(b)) : '') + '</small></button>';
    };
    var grp = function(L, cl, t){ return L.length ? '<div class="hd ' + cl + '">' + t + '</div><div class="v">' + L.map(function(b){ return pb(b, cl); }).join('') + '</div>' : ''; };
    h += '<div class="chp-free" id="chp-free"><div class="hd">' + chpL('เรือที่ว่าง ', 'Free boats on ') + e(chpDateTH(_chp.date)) + ' · ' + e(X.cls.label) + '</div>'
      + '<div class="v">' + (st.length ? st.map(function(b){ return pb(b, ''); }).join('')
          : '<em>' + chpL('วันนี้ไม่มีลำว่างในประเภทนี้', 'No free boat of this type on this date') + '</em>') + '</div>'
      + grp(bz, 'bz', chpL('วางทริปแล้ว', 'On a trip')) + grp(no, 'no', chpL('ยังไม่มีสถานะวันนั้น', 'No status that day')) + grp(of, 'of', chpL('ไม่พร้อมใช้วันนั้น', 'Not available that day'))
      + '<div class="ft">' + (X.picked ? chpL('กดซ้ำ = กลับไปลำที่แพงสุด', 'Tap again = back to highest-cost boat') : chpL('กดชื่อลำเพื่อคิดราคาลำนั้น · ยังไม่กด = ลำที่แพงสุด', 'Tap a boat to price with it · none = highest-cost boat')) + '</div></div>';
  }
  h += ''
    + (CL.length ? '' : '<div class="chp-sub"><span>' + ((BS.pier && !_chp.allPier)
        ? chpL((own === 'rent' ? 'ไม่มีเรือเช่า' : 'ไม่มีเรือ Love') + 'ที่ท่า ' + e(chpPN(BS.pier)) + ' ในวันนี้', 'No ' + (own === 'rent' ? 'rented' : 'Love') + ' boat at ' + e(chpPN(BS.pier)) + ' on this date')
        : chpL((own === 'rent' ? 'ไม่มีเรือเช่า' : 'ไม่มีเรือ Love') + 'ให้เลือก', 'No ' + (own === 'rent' ? 'rented' : 'Love') + ' boat to choose')) + '</span></div>');
  h += '</div>';
  if(pl.custom && full) h += chrRentHtml(X);   /* §chrRent */
  if(pl.custom) h += chrSplitHtml();   /* §chrCols · ปิดการ์ดทริปเรือ เปิดการ์ดรายละเอียดทริป */
  h += '<div class="chp-sec gap">' + chpL('2 · จำนวนลูกค้า', '2 · Guests') + '</div><div class="chp-pax"><span></span><span class="h">' + chpL('ผู้ใหญ่', 'Adults') + '</span><span class="h">' + chpL('เด็ก', 'Children') + '</span>'
    + '<span class="r">' + chpL('ต่างชาติ', 'Foreign') + '</span>' + chpNumHtml('adFR') + chpNumHtml('chFR')
    + '<span class="r">' + chpL('ไทย', 'Thai') + '</span>' + chpNumHtml('adTH') + chpNumHtml('chTH') + '</div>'
    + '<div class="chp-tot"><span>' + chpL('รวม', 'Total') + '</span><b>' + px.n + chpL(' คน · ผู้ใหญ่ ', ' pax · adults ') + px.ad + chpL(' · เด็ก ', ' · children ') + px.ch + '</b></div>';
  var A = chpAddons(pl, X.T, X.zero), rowBy = {}; X.C.rows.forEach(function(r){ rowBy[r.id] = r; });
  if(A.length){
    h += '<div class="chp-sec gap">' + chpL('3 · ของเสริม', '3 · Add-ons') + '</div>';
    A.forEach(function(a){
      var r = rowBy[a.id];
      var amt = (full ? (a.on ? (r ? chpN(r.net) + ' ฿' : '0 ฿') : chpL('ไม่รวม', 'Not included')) : (a.on ? chpL('รวมในราคา', 'Included') : chpL('ไม่รวม', 'Not included')));
      if(a.id === 'van' && a.on){
        /* §chpVanRow (2026-12-11) · owner (ภาพกล่องค่ารถ): "ปรับให้กระชับได้ไหม ให้อยู่แถวเดียวกับรับโรงแรม ระบบ Auto ไว้ก่อน ถ้า User จะแก้ กดเอา"
           แถวเดียว: ติ๊ก · ชื่อ · โซน Phuket / Khaolak / ต่อหัว · จำนวนคันกับราคา · ปุ่มแก้ ✎ · ช่องแก้คันและราคาซ่อนไว้จนกดแก้ (_chp.vedit) หรือมีค่าที่แก้เองค้างอยู่ */
        var V = X.van, z = chpVanZone(), man = V && (_chp.vn !== '' || _chp.vr !== ''), ed = !!(_chp.vedit || man);
        var zb = function(k, t){ return '<button type="button" class="' + (z === k ? 'on' : '') + '" data-z="' + k + '" onclick="chpSet(\'vz\',\'' + k + '\')">' + t + '</button>'; };
        h += '<div class="chp-add chp-vrow"><input type="checkbox" checked onchange="chpAddon(\'' + e(a.id) + '\',this.checked)"><span class="nm" onclick="chpAddon(\'' + e(a.id) + '\',false)">' + e(chpD(a.l)) + '</span>'
          + '<span class="chp-vz">' + zb('PK', 'Phuket') + zb('KL', 'Khaolak') + zb('plan', chpL('ต่อหัว', 'Per head')) + '</span>'
          + '<span class="v">' + (V ? '<small>' + V.vans + chpL(' คัน', V.vans === 1 ? ' van' : ' vans') + (man ? '' : ' · auto') + '</small>' : '') + amt + '</span>'
          + (V ? '<button type="button" class="chp-ved' + (ed ? ' on' : '') + '" title="' + chpL('แก้จำนวนคัน / ราคา', 'Edit vans / rate') + '" onclick="chpSet(\'vedit\',' + (ed ? 0 : 1) + ')">✎</button>' : '') + '</div>';
        if(V && ed){
          h += '<div class="chp-van"><div class="chp-vr"><span>' + chpL('รถ', 'Vans') + '</span><input id="chp-vn" class="chp-in" type="number" min="0" max="99" value="' + V.vans + '" onchange="chpSet(\'vn\',this.value)"><span>' + chpL('คัน', 'vans') + '</span>'
            + (full ? '<span>×</span><input id="chp-vr" class="chp-in w" type="number" min="0" step="50" value="' + V.rate + '" onchange="chpSet(\'vr\',this.value)"><span>' + chpL('฿/คัน', '฿/van') + '</span>' : '')
            + (man ? '<button type="button" class="chp-vauto" onclick="chpVanAuto()">' + chpL('กลับเป็นอัตโนมัติ', 'Back to auto') + '</button>' : '')
            + '</div><div class="chp-note">' + chpL('คันละ ' + V.seat + ' ที่นั่ง · ' + px.n + ' คน ใช้ ' + V.auto + ' คัน', V.seat + ' seats per van · ' + px.n + ' pax need ' + V.auto)
            + (full ? chpL(' · ราคาตารางรับ ', ' · table rate ') + (V.zone === 'KL' ? 'Khaolak' : 'Phuket') + ' ' + chpN(V.table) + chpL(' ฿/คัน', ' ฿/van') + (_chp.vrFail ? chpL(' (โหลดตารางราคารถไม่ได้ ใช้ราคาตั้งต้น)', ' (van rate table did not load; default rate used)') : '') : '') + '</div></div>';
        }
        return;
      }
      /* §chpAddPrice · กี่หน่วย × ราคา ใต้ยอด · ปุ่ม ✎ เปิดช่องแก้ราคาต่อหน่วย (เฉพาะมุมมองผู้จัดการ ที่เห็นตัวเลข) */
      var U = (full && a.on) ? chpAddUnit(pl, X.T, a.id) : null, how = '';
      if(U){
        var un = (U.kind === 'var') ? chpL('คน', 'pax') : '', gross = r ? +r.amt || 0 : 0, k = (U.u > 0) ? gross / U.u : 0;
        if(U.kind === 'var' && !U.mixed) how = px.n + ' ' + un + ' × ' + chpN(U.u);
        else if(U.kind !== 'var' && k > 0 && Math.abs(k - Math.round(k)) < 1e-6) how = Math.round(k) + ' × ' + chpN(U.u);
        if(how && U.man) how += chpL(' · แก้เอง', ' · edited');
      }
      var aed = !!(U && _chp.aed === a.id);
      h += '<div class="chp-add chp-arow"><label><input type="checkbox"' + (a.on ? ' checked' : '') + ' onchange="chpAddon(\'' + e(a.id) + '\',this.checked)">' + e(chpD(a.l)) + '</label>'
        + '<span class="v">' + (how ? '<small>' + how + '</small>' : '') + amt + '</span>'
        + (U ? '<button type="button" class="chp-ved' + ((aed || U.man) ? ' on' : '') + '" data-ae="' + e(a.id) + '" title="' + chpL('แก้ราคา', 'Edit price') + '" onclick="chpAddEdit(\'' + e(a.id) + '\')">✎</button>' : '') + '</div>';
      if(U && aed){
        var ul = (U.kind === 'var') ? chpL('฿/คน', '฿/pax') : (U.kind === 'step' ? chpL('฿/ไกด์', '฿/guide') : chpL('฿/หน่วย', '฿/unit'));
        h += '<div class="chp-van chp-aedit"><div class="chp-vr"><span>' + chpL('ราคา', 'Price') + '</span><input class="chp-in w" data-au="' + e(a.id) + '" type="number" min="0" step="10" value="' + U.u + '" onchange="chpAddPrice(\'' + e(a.id) + '\',this.value)"><span>' + ul + '</span>'
          + (U.man ? '<button type="button" class="chp-vauto" onclick="chpAddAuto(\'' + e(a.id) + '\')">' + chpL('กลับเป็น ', 'Back to ') + chpN(U.base) + '</button>' : '')
          + '</div></div>';
      }
    });
  }
  h += '<div class="chp-sec gap">' + (A.length ? '4' : '3') + chpL(' · ช่องทางขาย', ' · Sales channel') + '</div>'
    + '<div class="chp-fld"><div class="chp-lb">' + chpL('ค่าคอม agent (%) · ขายตรงใส่ 0', 'Agent commission (%) · 0 for direct sales') + '</div><input id="chp-comm" class="chp-in" type="number" min="0" max="90" step="0.5" value="' + (+_chp.comm || 0) + '" onchange="chpSet(\'comm\',this.value)"></div>'
    + '<div class="chp-note">' + chpL('ราคาที่แสดงรวม VAT ', 'Prices shown include VAT ') + chpE(X.T.vatRate || 0) + chpL('% แล้ว · กำไร % คิดจากรายได้หลังหัก VAT และค่าคอม', '% · profit % is on revenue after VAT and commission') + '</div>';
  return h + '</div>';
}
function chpNotesHtml(X, full){
  var W = [], px = X.px, e = chpE, L = chpL, day = e(chpDateTH(_chp.date));
  if(px.n > X.cap) W.push(['w3', '✕', L('<b>เกินความจุเรือ ' + (px.n - X.cap) + ' คน</b> · ' + (X.boat ? e(X.boat.name) + ' ' : 'แผนนี้') + 'จุ ' + X.cap + ' คน ต้องเปลี่ยนเรือหรือแบ่งเป็น 2 ลำ',
    '<b>Over boat capacity by ' + (px.n - X.cap) + ' pax</b> · ' + (X.boat ? e(X.boat.name) : 'this plan') + ' takes ' + X.cap + ' pax. Change the boat or split into 2 boats.')]);
  if(X.boat && ((!X.cls && _chp.boatId) || X.picked)){
    var bt = chpBoatTrip(X.boat), bp = chpBoatPier(X.boat), pp = chpPlPier(X.pl);
    if(bt) W.push(['w1', '⚠︎', L('<b>' + e(X.boat.name) + ' ถูกวางทริปไว้แล้ว</b>ในวันที่ ' + day + ' · ' + (bt.charter ? 'Charter ' : '') + e(bt.name) + ' · เช็กกับ Operation ก่อนยืนยันลูกค้า',
      '<b>' + e(X.boat.name) + ' is already assigned</b> on ' + day + ' · ' + (bt.charter ? 'Charter ' : '') + e(bt.name) + ' · check with Operation before confirming.')]);
    var bs = chpBoatState(X.boat);   /* §chpBoatFree */
    if(bs === 'none') W.push(['w1', '⚠︎', L('<b>' + e(X.boat.name) + ' ยังไม่มีสถานะ</b>ในวันที่ ' + day + ' · เช็กกับเจ้าของเรือก่อนยืนยันลูกค้า',
      '<b>' + e(X.boat.name) + ' has no status</b> on ' + day + ' · check with the boat owner before confirming.')]);
    if(bs === 'off' && bp !== 'shop') W.push(['w3', '✕', L('<b>' + e(X.boat.name) + ' ไม่พร้อมใช้</b>ในวันที่ ' + day + ' (' + e(chpBoatWhy(X.boat)) + ') · ดูที่หน้า Boat Status', '<b>' + e(X.boat.name) + ' is not available</b> on ' + day + ' (' + e(chpBoatWhy(X.boat)) + ') · see Boat Status.')]);
    if(bp === 'shop') W.push(['w3', '✕', L('<b>' + e(X.boat.name) + ' อยู่อู่</b>ในวันที่ ' + day + ' ยังใช้ไม่ได้', '<b>' + e(X.boat.name) + ' is in the workshop</b> on ' + day + ' and cannot be used.')]);
    else if(pp && bp && bp !== pp) W.push(['w1', '⚠︎', L('<b>' + e(X.boat.name) + ' อยู่ท่า ' + e(chpPN(bp)) + '</b>ในวันนั้น ไม่ใช่ท่า ' + e(chpPN(pp)) + ' ของโปรแกรม',
      '<b>' + e(X.boat.name) + ' is at ' + e(chpPN(bp)) + '</b> that day, not at ' + e(chpPN(pp)) + ' where this programme departs.')]);
  }
  if(X.cls && !X.picked){ var c = X.cls;
    if(px.n > c.min && px.n <= c.max){ var fit = c.boats.filter(function(b){ return chpCap(b) >= px.n; }).map(function(b){ return b.name; });
      W.push(['w1', '⚠︎', L('<b>' + px.n + ' คน ลงได้เฉพาะบางลำ</b>ของ ' + e(c.label) + ' · ลำที่จุถึง: ' + e(fit.join(', ')), '<b>' + px.n + ' pax fit only some</b> ' + e(c.label) + ' boats: ' + e(fit.join(', ')))]); }
  }
  if(X.step){ var sl = e(X.step.lines.map(chpD).join(', '));
    W.push(['w2', 'ⓘ', L('ถ้าลูกค้าเพิ่มเป็น <b>' + X.step.n + ' คน</b> ต้องเพิ่ม ' + sl + (full ? ' (+' + chpN(X.step.add) + ' ฿)' : '') + ' ราคาจะขยับ',
      'At <b>' + X.step.n + ' pax</b> you need more: ' + sl + (full ? ' (+' + chpN(X.step.add) + ' ฿)' : '') + '. The price will go up.')]); }
  if(full){
    var rent = X.C.rent;
    if(rent && rent.perTrip > 0) W.push(['w2', 'ⓘ', L('<b>' + e(rent.name) + ' เป็นเรือเช่า</b> · คิดค่าเช่า ' + chpN(rent.perTrip) + ' ฿/ทริป' + (rent.inc && rent.inc.length ? ' (รวม ' + e(rent.inc.join(', ')) + ' แล้ว)' : ' แทนค่าเสื่อม กัปตัน และเด็กเรือ') + (X.cls ? (X.picked ? ' · ลำที่เลือก' : ' · คิดจากลำที่ต้นทุนสูงสุดของประเภทนี้') : ''),
      '<b>' + e(rent.name) + ' is a rented boat</b> · rent ' + chpN(rent.perTrip) + ' ฿/trip' + (rent.inc && rent.inc.length ? ' (includes ' + e(rent.inc.join(', ')) + ')' : ' instead of depreciation, captain and crew') + (X.cls ? (X.picked ? ' · picked boat' : ' · highest-cost boat of this type') : ''))]);
    if(X.refFuel > 0 && X.ctx.fuel > 0 && Math.abs(X.refFuel - X.ctx.fuel) / X.refFuel > 0.05)
      W.push(['w1', '⚠︎', L('<b>ราคาน้ำมันที่ใช้คิด ' + X.ctx.fuel + ' ฿/ลิตร</b> ต่างจากราคาล่าสุดที่บันทึกไว้ (' + X.refFuel + ' ฿/ลิตร) · แก้ได้ในช่องราคาน้ำมัน',
        '<b>Fuel price used: ' + X.ctx.fuel + ' ฿/litre</b>, different from the latest recorded price (' + X.refFuel + ' ฿/litre). Change it in the fuel price box.')]);
    if(!X.pl.famId && !X.pl.custom) W.push(['w1', '⚠︎', L('แผนต้นทุนนี้ยังไม่ได้ผูกกับโปรแกรมในระบบ · ค่าเช่าเรือรายวันตามเส้นทางจะไม่ถูกนำมาคิด', 'This cost plan is not linked to a programme yet, so per-route boat rent is not counted.')]);
  }
  if(X.pl.custom) chrNotes(X, full, W);   /* §chpRoute */
  if(!W.length) return '';
  return '<div class="chp-card chp-priceonly"><div class="chp-sec">' + L('ข้อควรรู้', 'Good to know') + '</div>'
    + W.map(function(w){ return '<div class="chp-warn ' + w[0] + '"><span>' + w[1] + '</span><span>' + w[2] + '</span></div>'; }).join('') + '</div>';
}
function chpSumHtml(X){
  var px = X.px, R = [], pk = chpPlPier(X.pl);
  var row = function(k, v){ R.push('<div class="chp-sr"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'); };
  row(chpL('โปรแกรม', 'Programme'), '<b>' + chpE(X.pl.name || '') + '</b>' + (pk ? '<small>' + chpE(chpPN(pk)) + '</small>' : ''));
  row(chpL('วันเดินทาง', 'Travel date'), '<b>' + chpE(chpDateTH(_chp.date || chpToday())) + '</b>');
  if(X.cls) row(chpL('เรือ', 'Boat'), '<b>' + chpE(X.cls.type) + chpEngTxt(X.cls.eng, ' · ') + (X.picked ? ' · ' + chpE(X.picked.name) : '') + '</b><small>' + chpL('จุได้ถึง ', 'up to ') + X.cap + chpL(' คน', ' pax') + ' · ' + (chpOwn(X.pl) === 'rent' ? chpL('เรือเช่า', 'rented boat') : chpL('เรือ Love', 'Love boat')) + '</small>');
  else if(X.boat) row(chpL('เรือ', 'Boat'), '<b>' + chpE(X.boat.name) + '</b><small>' + chpL('จุ ', 'capacity ') + X.cap + chpL(' คน', ' pax') + '</small>');
  var parts = [];
  if(px.fr) parts.push(chpL('ต่างชาติ ', 'Foreign ') + px.adFR + (px.chFR ? ' + ' + chpL('เด็ก ', 'child ') + px.chFR : ''));
  if(px.th) parts.push(chpL('ไทย ', 'Thai ') + px.adTH + (px.chTH ? ' + ' + chpL('เด็ก ', 'child ') + px.chTH : ''));
  row(chpL('ลูกค้า', 'Guests'), '<b>' + px.n + chpL(' คน', ' pax') + '</b><small>' + parts.join(' · ') + '</small>');
  var A = chpAddons(X.pl, X.T, X.zero), on = A.filter(function(a){ return a.on; }), off = A.filter(function(a){ return !a.on; });
  var nm = function(a){
    var t = chpE(chpD(a.l));
    if(a.id === 'van' && X.van && X.van.zone !== 'plan') t += ' (' + (X.van.zone === 'KL' ? 'Khaolak' : 'Phuket') + ' · ' + X.van.vans + chpL(' คัน', X.van.vans === 1 ? ' van' : ' vans') + ')';
    return t;
  };
  row(chpL('ของเสริมที่รวม', 'Add-ons included'), on.length ? on.map(function(a){ return '<span class="chp-st on">' + nm(a) + '</span>'; }).join('') : '<small>' + chpL('ไม่มี', 'None') + '</small>');
  if(off.length) row(chpL('ไม่รวม', 'Not included'), off.map(function(a){ return '<span class="chp-st">' + chpE(chpD(a.l)) + '</span>'; }).join(''));
  row(chpL('ช่องทางขาย', 'Sales channel'), '<b>' + (X.comm > 0 ? chpL('ผ่าน agent · คอม ', 'Agent · commission ') + (Math.round(X.comm * 1000) / 10) + '%' : chpL('ขายตรง', 'Direct sale')) + '</b>');
  return '<div class="chp-card chp-sum chp-priceonly"><div class="chp-sec">' + chpL('สรุปรายการทริป', 'Trip summary') + '</div>' + R.join('')
    + chpDealSumHtml(X) + '</div>';   /* §chpDeal */
}
function chpOutHtml(X, full){
  var px = X.px, h = '<div class="chp-out">' + chpHFromHtml(X);
  var head = function(x){ return px.n ? chpL('ต่อหัว ', 'Per head ') + chpN(x.head) + ' ฿' : ''; };
  var pf = function(x){ return chpL('กำไร ', 'Profit ') + chpN(x.profit) + ' ฿'; };
  var tgtLabel = (_chp.mode === 'thb') ? chpL('กำไร ', 'Profit ') + chpN(+_chp.thb || 0) + ' ฿' : chpL('กำไร ', 'Profit ') + (+_chp.target || 0) + '%';
  /* KPI */
  h += '<div class="chp-kpis' + (full ? '' : ' two') + '">';
  if(full){
    h += '<div class="chp-kpi chp-costonly"><div class="k">' + chpL('ต้นทุนรวมต่อทริป', 'Total cost per trip') + '</div><div class="v">' + chpN(X.cost) + '</div><div class="s">' + (px.n ? chpL('ต่อหัว ', 'Per head ') + chpN(X.cost / px.n) + ' ฿' : '') + '</div></div>';
    h += '<div class="chp-kpi chp-costonly"><div class="k">' + chpL('ราคาคุ้มทุน', 'Break-even price') + '</div><div class="v">' + chpN(X.be.price) + '</div><div class="s">' + head(X.be) + '</div><div class="s">' + chpL('ต่ำกว่านี้ขาดทุน', 'Below this is a loss') + '</div></div>';
  }
  h += '<div class="chp-kpi chp-priceonly"><div class="k">' + chpL('ราคาขั้นต่ำ · กำไร ', 'Minimum price · profit ') + CHP_MIN + '%</div><div class="v">' + chpN(X.min.price) + '</div><div class="s">' + head(X.min) + '</div><div class="s">' + pf(X.min) + '</div></div>';
  h += '<div class="chp-kpi hi chp-priceonly"><div class="k">' + chpL('ราคาแนะนำ · ', 'Suggested price · ') + tgtLabel + '</div><div class="v">' + chpN(X.tgt.price) + '</div><div class="s">' + head(X.tgt) + '</div><div class="s">' + pf(X.tgt) + '</div></div>';
  h += '</div>';
  /* §chpSum (2026-12-11) · owner (ภาพหน้าจริง): "ขยับขอบให้ตรงกับฝั่งซ้าย / ฝั่งรายละเอียด ขอเพิ่มข้อสรุป รายการทริป"
     สองคอลัมน์ยืดลงถึงขอบล่างของกล่องกรอกข้อมูล · ซ้าย = ต้นทุนแยกก้อน + ข้อควรรู้ · ขวา = ราคาขาย + สรุปรายการทริป + ปุ่มคัดลอก
     (มุมมอง Sales ไม่มีต้นทุน: ซ้าย = ราคาขาย + ข้อควรรู้ · ขวา = สรุปรายการทริป + ปุ่ม) */
  var _base = h, _cost = '', _price = ''; h = '';
  /* ต้นทุนแยกก้อน */
  if(full){
    var COL = ['#000F4C','#2A4BA0','#00BCDF','#3FA7C6','#7FA3D6','#F2A33A','#A9B6CB','#C9D2DF'];
    var mx = X.groups.length ? X.groups[0].net : 1;
    h += '<div class="chp-card chp-costonly"><div class="chp-sec">' + chpL('ต้นทุนแยกก้อน (ต่อทริป)', 'Cost breakdown (per trip)') + '</div>';
    X.groups.forEach(function(g, i){
      h += '<div class="chp-bk"><span>' + chpE(chpD(g.g)) + '</span><span class="bar"><i style="width:' + Math.max(2, Math.round(g.net / mx * 100)) + '%;background:' + COL[Math.min(i, COL.length - 1)] + '"></i></span>'
        + '<span class="a">' + chpN(g.net) + '</span><span class="p">' + (X.cost > 0 ? Math.round(g.net / X.cost * 100) : 0) + '%</span></div>';
    });
    h += '<div class="chp-tot"><span>' + chpL('ต้นทุนหลังหัก VAT ซื้อ · ยังไม่รวมค่าคอม', 'Cost net of input VAT · before commission') + '</span><b>' + chpN(X.cost) + ' ฿</b></div></div>';
  }
  _cost = h; h = '';
  /* ราคาขาย */
  h += '<div class="chp-card chp-priceonly"><div class="chp-sec">' + chpL('ราคาขายที่ควรตั้ง', 'Recommended selling price') + '</div>';
  h += '<div class="chp-tgt"><span class="chp-lb" style="margin:0">' + chpL('อยากได้กำไร', 'Target profit') + '</span>'
    + '<span class="chp-seg"><button type="button" class="' + (_chp.mode !== 'thb' ? 'on' : '') + '" onclick="chpSet(\'mode\',\'pct\')">%</button><button type="button" class="' + (_chp.mode === 'thb' ? 'on' : '') + '" onclick="chpSet(\'mode\',\'thb\')">' + chpL('บาท', 'THB') + '</button></span>'
    + (_chp.mode === 'thb'
        ? '<input id="chp-thb" class="chp-in" type="number" min="0" step="100" value="' + (+_chp.thb || 0) + '" onchange="chpSet(\'thb\',this.value)">'
        : '<input id="chp-target" class="chp-in" type="number" min="0" max="95" step="1" value="' + (+_chp.target || 0) + '" onchange="chpSet(\'target\',this.value)">')
    + '<span class="chp-note">' + chpL('หรือเลือกจากระดับด้านล่าง', 'or pick a level below') + '</span></div>';
  h += '<div class="chp-tiers">';
  X.tiers.forEach(function(t){
    var on = (_chp.mode !== 'thb' && +_chp.target === t.m);
    h += '<button type="button" class="chp-tier' + (on ? ' on' : '') + (t.m <= CHP_MIN ? ' min' : '') + '" onclick="chpSet(\'target\',' + t.m + ')">'
      + '<div class="m">' + t.m + '%' + (t.m === CHP_MIN ? chpL(' · ขั้นต่ำ', ' · minimum') : (t.m === 25 ? chpL(' · แนะนำ', ' · suggested') : '')) + '</div>'
      + '<div class="big">' + chpN(t.price) + '</div><div class="ph">' + (px.n ? chpN(t.head) + chpL(' ฿/คน', ' ฿/pax') : '') + '</div>'
      + '<div class="pf">' + chpL('กำไร ', 'Profit ') + chpN(t.profit) + ' ฿</div></button>';
  });
  h += '</div>';
  h += chpDealHtml(X, full);   /* §chpDeal · ราคาที่สรุป: Net Rate + Selling Price */
  h += '<div class="chp-sec gap">' + chpL('ลูกค้าต่อราคามา', 'Customer counter-offer') + '</div><div class="chp-tgt"><input id="chp-offer" class="chp-in" style="width:170px" type="number" min="0" step="100" placeholder="' + chpL('ใส่ราคาที่ลูกค้าเสนอ', 'Enter the offered price') + '" value="' + chpE(_chp.offer) + '" onchange="chpSet(\'offer\',this.value)">'
    + '<span class="chp-note">' + (X.offer && px.n ? '= ' + chpN(X.offer.head) + chpL(' ฿/คน', ' ฿/pax') : chpL('บาท ทั้งลำ รวม VAT', 'THB whole boat, VAT included')) + '</span></div>';
  if(X.offer){
    var o = X.offer, cls, txt;
    if(o.profit < 0){ cls = 'bad'; txt = chpL('ขาดทุน · ห้ามขาย', 'Loss · do not sell'); }
    else if(o.pct < CHP_MIN - 1e-9){ cls = 'bad'; txt = chpL('ต่ำกว่าขั้นต่ำ ', 'Below the minimum ') + CHP_MIN + chpL('% · ต้องขออนุมัติ', '% · needs approval'); }
    else if(o.price < X.tgt.price){ cls = 'mid'; txt = chpL('ขายได้ · ต่ำกว่าราคาแนะนำ ', 'OK to sell · below suggested by ') + chpN(X.tgt.price - o.price) + ' ฿'; }
    else { cls = 'ok'; txt = chpL('ขายได้ · ถึงราคาแนะนำ', 'OK to sell · at suggested price'); }
    h += '<div class="chp-rev"><div class="chp-rv ' + (o.profit < 0 ? 'bad' : '') + '"><div class="k">' + chpL('กำไรที่เหลือ', 'Profit left') + '</div><div class="v">' + chpN(o.profit) + ' ฿</div></div>'
      + '<div class="chp-rv ' + cls + '"><div class="k">' + chpL('กำไร %', 'Profit %') + '</div><div class="v">' + (Math.round(o.pct * 10) / 10) + '%</div></div>'
      + '<div class="chp-rv ' + cls + '"><div class="k">' + chpL('สถานะ', 'Status') + '</div><div class="v sm">' + txt + '</div></div></div>';
  }
  h += '</div>';
  _price = h;
  var _foot = '<div class="chp-foot chp-priceonly">' + chpDealFootHtml(X) + chpHSaveHtml()
    + '<button type="button" class="chp-btn l" id="chp-copy-txt" onclick="chpCopy()">' + chpL('คัดลอกข้อความ', 'Copy text') + '</button>'
    + '<button type="button" class="chp-btn img" id="chp-copy-img" onclick="chpSheet()">' + chpL('คัดลอกเป็นรูป', 'Copy as image') + '</button></div>';   /* §chpDeal */
  h = _base + '<div class="chp-row2">'
    + '<div class="chp-col">' + (full ? _cost : _price) + chpNotesHtml(X, full) + '</div>'
    + '<div class="chp-col">' + (full ? _price : '') + chpSumHtml(X) + _foot + '</div></div>';
  return h + '</div>';
}
/* §chpEdge · วัด Sidebar แล้วตั้งระยะให้แผง .chp · จอแคบ (มือถือ) ไม่ทำ */
function chpFitEdge(host){
  host = host || document.getElementById('chp-host'); if(!host) return;
  var c = host.querySelector('.chp'); if(!c) return;
  var sb = document.querySelector('.sidebar'), mn = host.closest ? host.closest('.main') : null;
  if(!sb || !mn || window.innerWidth <= 760 || getComputedStyle(sb).display === 'none'){ c.classList.remove('fit'); return; }
  var r = sb.getBoundingClientRect(), mt = mn.getBoundingClientRect().top + (parseFloat(getComputedStyle(mn).paddingTop) || 0);
  if(!(r.height > 200)){ c.classList.remove('fit'); return; }
  c.style.setProperty('--chp-mt', Math.round(r.top - mt) + 'px');
  c.style.setProperty('--chp-h', Math.round(r.height) + 'px');
  c.style.setProperty('--chp-top', Math.round(r.top) + 'px');
  c.style.setProperty('--chp-mb', Math.round((window.innerHeight - r.bottom) - (parseFloat(getComputedStyle(mn).paddingBottom) || 0)) + 'px');   /* หน้าไม่เกินจอ */
  c.classList.add('fit');
}
if(typeof window !== 'undefined' && !window.__chpFitRs){ window.__chpFitRs = 1; window.addEventListener('resize', function(){ var v = document.getElementById('view-charterprice'); if(v && v.classList.contains('active')) chpFitEdge(); }); }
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
  var dO = new Date(_chp.date + 'T00:00:00'); if(isNaN(dO)) dO = new Date();
  h += '<div class="chp-hd rc-chrome"><span class="chp-dbar" title="' + chpL('วันเดินทาง', 'Travel date') + '">'
    + '<span class="chp-dnum">' + dO.getDate() + '</span>'
    + '<span class="chp-dgrp"><span class="chp-dwk">' + dO.toLocaleDateString('en-GB', { weekday:'long' }) + '</span>'
    + '<span class="chp-dmo">' + dO.toLocaleDateString('en-GB', { month:'short', year:'numeric' }) + '<input id="chp-hdate" type="date" value="' + chpE(_chp.date) + '" onchange="chpSet(\'date\',this.value)"></span></span>'
    + '<button type="button" class="chp-today" onclick="chpSet(\'date\',chpToday())">Today</button></span>'
    + '<div class="chp-mid"><span class="chp-brand">LOVE ANDAMAN</span><span class="chp-page">CHARTER PRICE</span></div>'
    + '<div class="chp-chips">' + chpHBtnHtml()   /* §chpHist */
    + '<span class="chp-seg" id="chp-lang"><button type="button" class="' + (chpEn() ? '' : 'on') + '" onclick="if(chpEn())chpLang()">TH</button><button type="button" class="' + (chpEn() ? 'on' : '') + '" onclick="if(!chpEn())chpLang()">EN</button></span>'
    + (canFull ? '<span class="chp-seg"><button type="button" class="' + (full ? '' : 'on') + '" onclick="chpSet(\'view\',\'sales\')">Sales</button><button type="button" class="' + (full ? 'on' : '') + '" onclick="chpSet(\'view\',\'\')">' + chpL('ผู้จัดการ', 'Manager') + '</button></span>' : '')
    + '</div></div>';
  var X = chpCompute();
  if(!X){
    h += '<div style="margin:8px 14px;max-width:420px">' + chrModeHtml() + '</div>';
    h += '<div class="chp-card chp-empty" style="margin:8px 14px">' + chpL('ยังไม่มีแผนต้นทุนของท่านี้ · สร้างแผนในหน้า ต้นทุน &amp; จุดคุ้มทุน ก่อน แล้วโปรแกรมจะขึ้นให้เลือกที่นี่', 'No cost plan for this pier yet. Create one on the Cost &amp; Break-even page and the programme will appear here.') + '</div></div>';
    host.innerHTML = h; if(typeof rcSyncSticky === 'function') rcSyncSticky(host); chpFitEdge(host); return;
  }
  h += '<div class="chp-mtabs"><button type="button" class="' + (_chp.mtab === 'in' ? 'on' : '') + '" onclick="chpTab(\'in\')">' + chpL('กรอก', 'Input') + '</button>'
    + '<button type="button" class="' + (_chp.mtab === 'price' ? 'on' : '') + '" onclick="chpTab(\'price\')">' + chpL('ราคา', 'Price') + '</button>'
    + (full ? '<button type="button" class="' + (_chp.mtab === 'cost' ? 'on' : '') + '" onclick="chpTab(\'cost\')">' + chpL('ต้นทุน', 'Cost') + '</button>' : '') + '</div>';
  h += '<div class="chp-wrap' + (X.pl.custom ? ' cm3' : '') + '">' + chpInputsHtml(X, full) + chpOutHtml(X, full) + '</div>';
  h += '<div class="chp-stk"><div><div class="k">' + chpL('ราคาแนะนำ · ', 'Suggested price · ') + ((_chp.mode === 'thb') ? chpL('กำไร ', 'Profit ') + chpN(+_chp.thb || 0) + ' ฿' : chpL('กำไร ', 'Profit ') + (+_chp.target || 0) + '%') + '</div><div class="v">' + chpN(X.tgt.price) + ' ฿</div></div>'
    + (_chp.mtab === 'price' ? '<button type="button" onclick="chpCopy()">' + chpL('คัดลอกไป LINE', 'Copy for LINE') + '</button>' : '<button type="button" onclick="chpTab(\'price\')">' + chpL('ดูราคา &rsaquo;', 'See price &rsaquo;') + '</button>') + '</div>';
  h += '</div>';
  /* วาดใหม่ทั้งก้อน · คืนโฟกัสให้ช่องที่กำลังพิมพ์อยู่ */
  var act = document.activeElement, fid = (act && host.contains(act)) ? act.id : '';
  var sI = host.querySelector('.chp-inp'), sO = host.querySelector('.chp-out'), yI = sI ? sI.scrollTop : 0, yO = sO ? sO.scrollTop : 0;   /* §chpScroll · วาดใหม่แล้วกล่องไม่เด้งกลับขึ้นบน */
  host.innerHTML = h;
  sI = host.querySelector('.chp-inp'); sO = host.querySelector('.chp-out'); if(sI && yI) sI.scrollTop = yI; if(sO && yO) sO.scrollTop = yO;
  if(typeof rcSyncSticky === 'function') rcSyncSticky(host);
  chpFitEdge(host);
  if(fid){ var el = document.getElementById(fid); if(el && el.tagName !== 'SELECT'){ try{ el.focus({ preventScroll:true }); }catch(_){ } } }
}
/* เข้าหน้า · โหมด operation-backend ต้องรอแผนต้นทุนจาก server ก่อน
   (ctPlans() ตอน cache ยังว่างจะสร้าง "เส้นทางที่ 1" แล้วบันทึกขึ้น server — ห้ามเรียกก่อนโหลดเสร็จ) */
function chpRender(){
  var host = document.getElementById('chp-host'); if(!host) return;
  var O = window.laOps, ops = !!(O && typeof O.enabled === 'function' && O.enabled());
  if(!ops || _chp.ready){ chpDraw(); return; }
  var C = O.costingPL;
  if(!C || typeof C.loadCosting !== 'function'){ host.innerHTML = '<div style="padding:32px;text-align:center;color:#A32D2D">' + chpL('หน้านี้ต้องใช้ข้อมูลต้นทุนจาก operation-backend', 'This page needs costing data from operation-backend') + '</div>'; return; }
  host.innerHTML = (typeof O.loadingHtml === 'function') ? O.loadingHtml(chpL('กำลังโหลดข้อมูลต้นทุน...', 'Loading costing data...')) : '<div style="padding:32px;text-align:center">' + chpL('กำลังโหลด...', 'Loading...') + '</div>';
  var VR = O.vanRates, vrP = (VR && typeof VR.load === 'function') ? VR.load().then(function(){ _chp.vrFail = false; }, function(){ _chp.vrFail = true; }) : Promise.resolve();
  Promise.all([C.loadCosting(), vrP]).then(function(){ _chp.ready = true; chpDraw(); }, function(e){
    var msg = (e && e.statusCode === 403) ? chpL('บัญชีนี้ยังไม่มีสิทธิ์อ่านข้อมูลต้นทุนจาก server · แจ้งผู้ดูแลระบบ', 'This account cannot read costing data from the server. Contact the administrator.') : chpL('โหลดข้อมูลต้นทุนจาก operation-backend ไม่สำเร็จ ลองใหม่อีกครั้ง', 'Costing data did not load from operation-backend. Try again.');
    host.innerHTML = '<div style="padding:32px;text-align:center;color:#A32D2D">' + msg + '</div>';
  });
}
