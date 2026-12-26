/* ══ §chpRoute (2026-12-26) · CHARTER PRICE · จัดเส้นทางเอง ═══════════════════════════════════════
   owner: "ในหน้านี้ ตอนนี้มันต้องวาง Cost ก่อนใช่ไหม ... เราจะทำยังไงได้บ้าง ให้สามารถคำนวณเส้นทางให้มากกว่านี้ได้
           เพราะมันมีเส้นทางอื่นๆอีกมากเลย"

   เส้นทางที่ไม่มีแผนต้นทุน · ผู้ใช้เลือกท่าเรือและจุดแวะตามลำดับ หน้านี้สร้าง "แผนชั่วคราว" จากสูตรกลาง
   แล้วส่งเข้า ctCalc ตัวเดิม (chpCompute ไม่รู้ว่าแผนมาจากไหน) · ไม่บันทึกอะไร ไม่มี ctPlansSave / ctWrite
   เส้นทางต่างจากแผนปกติแค่สี่อย่าง ที่เหลือเป็นสูตรกลางทั้งหมด
     น้ำมัน     ลิตร = (ระยะทางรวม กม. + CHR_FIX_KM) × ลิตรต่อกม.ของเรือ
                owner 2026-12-26 "โอเค แบบ B" · เทียบกับใบงานน้ำมันเรือ ก.ค. ถึง ธ.ค. 2026 (23 คู่เรือกับเส้นทาง)
                แบบนี้คลาดเฉลี่ย 7% · กม. × อัตรา ล้วน ๆ คลาด 11% เพราะทริปสั้นกินน้ำมันต่อกม.มากกว่า
     อุทยาน     อุทยานละครั้งต่อวัน รวมทุกอุทยานที่เส้นทางผ่าน (4 ราคา: ผู้ใหญ่/เด็ก × ต่างชาติ/ไทย)
     ค่าขึ้นเกาะ owner: "พอเป็นจุดแวะ ให้มีช่องให้ User ใส่ค่าขึ้นแต่ล่ะเกาะ ไม่มีก็กดปิด" · ราคาต่างชาติ / ไทย ต่อคน
     รถรับส่ง   ต่อคัน ตามท่าเรือ × โซนรับ (CHR_VAN) · owner: "Khaolak ไป Panwa ใช้ 3000" · "รถ Khaolak ไป Tub Lamu 3,000"
   ค่าเรือเทียบท่า · owner: "ไม่คิดค่าเทียบ" อ่านว่าเป็นของท่า Tub Lamu (ท่า Panwa ยังคิดตามสูตรกลาง)
   บรรทัดของทริปค้างคืน (ที่พักไกด์ ค่าเทียบท่าอ่าวต้นไทร Hotel) ปิดไว้ เหมือนแผนไปกลับวันเดียวทุกแผน

   ตารางในไฟล์นี้เป็นค่าตั้งต้นที่ยังต้องให้ทีมเรือตรวจ: ตำแหน่งและระยะทางเป็นเส้นตรงบนแผนที่ ไม่ใช่เส้นที่กัปตันวิ่งจริง
   ผู้ใช้แก้ระยะทางรวมของใบเสนอราคาได้เองบนหน้าจอ (_chp.cr.km)
   โหลดหลัง 17-charter-price.js · classic script · ฟังก์ชันขึ้นต้น chr ทั้งหมด
   ═════════════════════════════════════════════════════════════════════════════════════════ */
/* §chrSafe (2026-12-26) · owner เลือก "ใส่ค่าอุทยาน + เผื่อน้ำมัน 10%" หลังตรวจต้นทุนเทียบแผนและ Trip P&L
   ระยะทางเป็นเส้นตรง อ่านต่ำในเส้นทางที่ต้องอ้อมเกาะ (กระบี่ + พังงา ต่ำกว่าแผน 20%) · เผื่อลิตรไว้ CHR_FUEL_SAFE % */
var CHR_FUEL_SAFE = 10;
var CHR_FIX_KM = 50;              /* ส่วนคงที่ต่อทริป (ออกจากท่า เข้าออกจุดแวะ เดินเบา) คิดเป็นระยะทาง */
var CHR_PIERS = { panwa:{ lat:7.805, lon:98.405 }, tublamu:{ lat:8.572, lon:98.222 } };
/* ค่าอุทยานต่อคน · จากแผนต้นทุนที่มีอยู่ · chk = ยังต้องยืนยัน */
var CHR_PARKS = {
  pp:  { th:'นพรัตน์ธารา-พีพี', en:'Phi Phi NP',      u:400, uCh:200, uTH:40,  uChTH:20 },
  tb:  { th:'ธารโบกขรณี',        en:'Than Bok Khorani', u:300, uCh:150, uTH:40,  uChTH:20 },
  pn:  { th:'อ่าวพังงา',          en:'Phang Nga Bay',    u:300, uCh:150, uTH:40,  uChTH:20 },
  sml: { th:'หมู่เกาะสิมิลัน',    en:'Similan',          u:500, uCh:250, uTH:100, uChTH:50 },
  srn: { th:'หมู่เกาะสุรินทร์',   en:'Surin',            u:500, uCh:250, uTH:100, uChTH:50, chk:1 },
  lnt: { th:'หมู่เกาะลันตา',      en:'Lanta',            u:400, uCh:200, uTH:40,  uChTH:20 }
};
/* จุดแวะ · g = กลุ่ม · park = อุทยานของจุดนั้น · lunch = จัดอาหารกลางวันได้ · chk = อุทยานยังต้องยืนยัน */
var CHR_STOPS = [
  { id:'maya',    pier:'panwa', g:'พีพี',       th:'อ่าวมาหยา',            en:'Maya Bay',            lat:7.678, lon:98.766, park:'pp' },
  { id:'pileh',   pier:'panwa', g:'พีพี',       th:'ปิเละ ลากูน',          en:'Pileh Lagoon',        lat:7.683, lon:98.770, park:'pp' },
  { id:'viking',  pier:'panwa', g:'พีพี',       th:'ถ้ำไวกิ้ง',            en:'Viking Cave',         lat:7.690, lon:98.772, park:'pp' },
  { id:'monkey',  pier:'panwa', g:'พีพี',       th:'อ่าวลิง',              en:'Monkey Bay',          lat:7.745, lon:98.763, park:'pp' },
  { id:'ppdon',   pier:'panwa', g:'พีพี',       th:'พีพีดอน (ต้นไทร)',     en:'Phi Phi Don (Ton Sai)', lat:7.738, lon:98.772, park:'pp', lunch:1 },
  { id:'bamboo',  pier:'panwa', g:'พีพี',       th:'เกาะไม้ไผ่',           en:'Bamboo Island',       lat:7.815, lon:98.793, park:'pp' },
  { id:'railay',  pier:'panwa', g:'กระบี่',     th:'ไร่เลย์ / ถ้ำพระนาง',  en:'Railay / Phra Nang',  lat:8.012, lon:98.838, park:'pp', lunch:1 },
  { id:'poda',    pier:'panwa', g:'กระบี่',     th:'เกาะปอดะ',             en:'Poda Island',         lat:7.972, lon:98.808, park:'pp' },
  { id:'kai',     pier:'panwa', g:'กระบี่',     th:'เกาะไก่ / ทะเลแหวก',   en:'Chicken Island / Thale Waek', lat:7.957, lon:98.806, park:'pp' },
  { id:'hongkb',  pier:'panwa', g:'กระบี่',     th:'เกาะห้อง กระบี่',      en:'Koh Hong (Krabi)',    lat:8.080, lon:98.680, park:'tb' },
  { id:'jbond',   pier:'panwa', g:'พังงา',      th:'เขาตะปู (James Bond)', en:'James Bond Island',   lat:8.275, lon:98.501, park:'pn' },
  { id:'panyee',  pier:'panwa', g:'พังงา',      th:'เกาะปันหยี',           en:'Koh Panyee',          lat:8.336, lon:98.503, park:'', lunch:1 },
  { id:'hongpn',  pier:'panwa', g:'พังงา',      th:'เกาะห้อง พังงา',       en:'Koh Hong (Phang Nga)', lat:8.222, lon:98.500, park:'pn' },
  { id:'panak',   pier:'panwa', g:'พังงา',      th:'เกาะพนัก',             en:'Koh Panak',           lat:8.190, lon:98.490, park:'pn' },
  { id:'khainok', pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะไข่นอก',           en:'Khai Nok',            lat:7.893, lon:98.520, park:'' },
  { id:'khainai', pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะไข่ใน',            en:'Khai Nai',            lat:7.905, lon:98.515, park:'' },
  { id:'maiton',  pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะไม้ท่อน',          en:'Maiton Island',       lat:7.763, lon:98.478, park:'' },
  { id:'rangyai', pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะรังใหญ่',          en:'Rang Yai',            lat:7.955, lon:98.445, park:'', lunch:1 },
  { id:'naka',    pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะนาคาน้อย',         en:'Naka Noi',            lat:8.035, lon:98.465, park:'' },
  { id:'yaonoi',  pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะยาวน้อย',          en:'Koh Yao Noi',         lat:8.100, lon:98.610, park:'', lunch:1 },
  { id:'yaoyai',  pier:'panwa', g:'ใกล้ภูเก็ต', th:'เกาะยาวใหญ่',          en:'Koh Yao Yai',         lat:7.930, lon:98.570, park:'', lunch:1 },
  { id:'coral',   pier:'panwa', g:'ใต้ภูเก็ต',  th:'เกาะเฮ (Coral)',       en:'Coral Island (Koh He)', lat:7.745, lon:98.375, park:'', lunch:1 },
  { id:'rachayai',pier:'panwa', g:'ใต้ภูเก็ต',  th:'เกาะราชาใหญ่',         en:'Racha Yai',           lat:7.606, lon:98.366, park:'', lunch:1 },
  { id:'rachanoi',pier:'panwa', g:'ใต้ภูเก็ต',  th:'เกาะราชาน้อย',         en:'Racha Noi',           lat:7.500, lon:98.320, park:'' },
  { id:'rok',     pier:'panwa', g:'ลันตา',      th:'เกาะรอก',              en:'Koh Rok',             lat:7.214, lon:99.065, park:'lnt' },
  { id:'haa',     pier:'panwa', g:'ลันตา',      th:'เกาะห้า',              en:'Koh Haa',             lat:7.430, lon:98.890, park:'lnt' },
  { id:'sim4',    pier:'tublamu', g:'สิมิลัน',  th:'สิมิลัน เกาะ 4 (เมียง)',     en:'Similan No.4 (Miang)',   lat:8.572, lon:97.633, park:'sml', lunch:1 },
  { id:'sim7',    pier:'tublamu', g:'สิมิลัน',  th:'สิมิลัน เกาะ 7 (ปายู)',      en:'Similan No.7 (Payu)',    lat:8.590, lon:97.640, park:'sml' },
  { id:'sim8',    pier:'tublamu', g:'สิมิลัน',  th:'สิมิลัน เกาะ 8 (หินเรือใบ)', en:'Similan No.8 (Sail Rock)', lat:8.653, lon:97.641, park:'sml', lunch:1 },
  { id:'sim9',    pier:'tublamu', g:'สิมิลัน',  th:'สิมิลัน เกาะ 9 (บางู)',      en:'Similan No.9 (Bangu)',   lat:8.680, lon:97.650, park:'sml' },
  { id:'bon',     pier:'tublamu', g:'สิมิลัน',  th:'เกาะบอน',              en:'Koh Bon',             lat:8.830, lon:97.800, park:'sml' },
  { id:'tachai',  pier:'tublamu', g:'สิมิลัน',  th:'เกาะตาชัย',            en:'Koh Tachai',          lat:9.070, lon:97.810, park:'sml' },
  { id:'surin',   pier:'tublamu', g:'สุรินทร์', th:'สุรินทร์ ช่องขาด',      en:'Surin (Chong Khat)',  lat:9.420, lon:97.870, park:'srn', lunch:1 },
  { id:'moken',   pier:'tublamu', g:'สุรินทร์', th:'สุรินทร์ หมู่บ้านมอแกน', en:'Surin (Moken village)', lat:9.390, lon:97.870, park:'srn' }
];
/* ลิตรต่อกม.ของแต่ละลำ เมื่อคิดแบบ (กม. + 50) · จากใบงานน้ำมันเรือ ก.ค. ถึง ธ.ค. 2026
   ลำที่ไม่มีในตาราง (เรือใหม่ เรือเช่ารายวัน) ใช้ค่ากลางของประเภท CHR_RATE_CLS */
var CHR_RATE = { achilles:3.23, aluminous1:3.59, aluminous2:3.94, andamanryder:3.42, artemis:3.32, hermetis:3.64, irena:3.26, lkc66:2.91, lkc77:3.47,
                 oceanus:2.57, okeanos:3.28, romeo:2.36, tadeo:2.67, verona:2.37, zeus:2.53 };
var CHR_RATE_CLS = { cat:3.6, en4:3.35, en3:2.5 };
/* ค่ารถต่อคัน · ท่าเรือ × โซนรับ · PK = ภูเก็ต, KL = เขาหลัก */
var CHR_VAN = { panwa:{ PK:1800, KL:3000 }, tublamu:{ PK:3000, KL:3000 } };
var CHR_OFF_ID = { x1kx6i7:1, xomh1ym:1, xxlm0df:1 };   /* บรรทัดของทริปค้างคืนในสูตรกลาง */
var CHR_OFF_RE = /ที่พัก|ต้นไทร/;

function chrOn(){ return !!_chp.cm; }
function chrSt(){
  var s = _chp.cr;
  if(!s || typeof s !== 'object') s = _chp.cr = { pier:'', stops:[], km:'' };
  if(!CHR_PIERS[s.pier]) s.pier = CHR_PIERS[_chp.pier] ? _chp.pier : 'panwa';
  if(!Array.isArray(s.stops)) s.stops = [];
  s.stops = s.stops.filter(function(x){ var d = x && chrStop(x.id); return !!(d && d.pier === s.pier); });
  return s;
}
function chrStop(id){ return CHR_STOPS.filter(function(x){ return x.id === id; })[0] || null; }
function chrNm(d){ return chpEn() ? d.en : d.th; }
function chrDist(a, b){
  var R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r;
  var h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
/* ระยะแต่ละช่วง · ท่า → จุดแวะตามลำดับ → กลับท่า · legs[i] = ช่วงที่มาถึงจุดแวะ i · back = ช่วงกลับท่า */
function chrLegs(){
  var s = chrSt(), P = CHR_PIERS[s.pier], prev = P, legs = [], tot = 0;
  s.stops.forEach(function(x){ var d = chrStop(x.id), k = chrDist(prev, d); legs.push(k); tot += k; prev = d; });
  var back = s.stops.length ? chrDist(prev, P) : 0;
  return { legs:legs, back:back, auto:Math.round(tot + back) };
}
function chrKm(){ var s = chrSt(); return (s.km !== '' && +s.km >= 0) ? +s.km : chrLegs().auto; }
function chrRate(b){
  if(!b) return CHR_RATE_CLS.en3;
  var k = String(b.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if(CHR_RATE[k]) return CHR_RATE[k];
  if(chpBoatType(b) === 'cat') return CHR_RATE_CLS.cat;
  return chpBoatEng(b) === 4 ? CHR_RATE_CLS.en4 : CHR_RATE_CLS.en3;
}
function chrLitres(b){ var s = chrSt(); return s.stops.length ? Math.round((chrKm() + CHR_FIX_KM) * chrRate(b) * (1 + CHR_FUEL_SAFE / 100)) : 0; }
/* อุทยานที่เส้นทางผ่าน · ไม่ซ้ำ · ตามลำดับที่เจอ */
function chrParks(){
  var seen = {}, out = [];
  chrSt().stops.forEach(function(x){ var d = chrStop(x.id); if(d.park && !x.np && !seen[d.park] && CHR_PARKS[d.park]){   /* §chrParkOff · x.np = ปิดค่าอุทยานของจุดนี้ */ seen[d.park] = 1; out.push(Object.assign({ k:d.park }, CHR_PARKS[d.park])); } });
  return out;
}
function chrLand(){
  var fr = 0, th = 0;
  chrSt().stops.forEach(function(x){ if(!x.lf) return; var a = Math.max(0, +x.fr || 0); fr += a; th += (x.th === '' || x.th == null) ? a : Math.max(0, +x.th || 0); });
  return { fr:fr, th:th };
}
function chrFuelPrice(){
  var by = {}, best = 0;
  try{ ctPlans().forEach(function(p){ var f = +p.fuel || 0; if(f > 0) by[f] = (by[f] || 0) + 1; }); }catch(_){ }
  Object.keys(by).forEach(function(f){ if(!best || by[f] > by[best]) best = f; });
  return +best || ((typeof ctRefFuel === 'function') ? ctRefFuel() : 0) || 40;
}
function chrName(){
  var s = chrSt(), n = s.stops.map(function(x){ return chrNm(chrStop(x.id)); });
  return chpL('จัดเส้นทางเอง', 'Custom route') + (n.length ? ' · ' + n.join(' → ') : '');
}
/* แผนชั่วคราว · หน้าตาเดียวกับแผนของหน้า ต้นทุน & จุดคุ้มทุน · ลิตรน้ำมันใส่ทีหลังตามลำ (chrApply) */
function chrPlan(){
  var s = chrSt(), T = ctTpl(), ovr = {}, PK = chrParks();
  (T.lines || []).forEach(function(ln){
    if(CHR_OFF_ID[ln.id] || (!ln.od && CHR_OFF_RE.test(String(ln.l || '')))) ovr[ln.id] = { off:1 };
  });
  var sum = { u:0, uTH:0, uCh:0, uChTH:0 };
  PK.forEach(function(p){ sum.u += p.u; sum.uTH += p.uTH; sum.uCh += p.uCh; sum.uChTH += p.uChTH; });
  var park = (T.lines || []).filter(function(l){ return l.id === 'park'; })[0];
  if(park){
    if(sum.u > 0) ovr.park = { off:0, p:(park.parts || []).map(function(p, i){ return i ? { u:0, uTH:0, uCh:0, uChTH:0 } : sum; }) };
    else ovr.park = { off:1 };
  }
  if(s.pier === 'tublamu') ovr.pier = { off:1 };
  if(!s.stops.some(function(x){ return chrStop(x.id).lunch; })) ovr.meal = { off:1 };
  return { id:'_custom', custom:1, pier:s.pier, name:chrName(), famId:'', note:'', eng:'3EN', boats:1, cap:65, pax:20, paxTH:0,
           price:0, priceCh:'', chPct:0, comm:0, fuel:chrFuelPrice(), ovr:ovr };
}
/* สูตรกลาง + บรรทัดค่าขึ้นเกาะของใบเสนอราคานี้ (สำเนา ไม่แตะสูตรจริง) */
function chrTpl(T){
  var L = chrLand(); if(!(L.fr > 0 || L.th > 0)) return T;
  var t = JSON.parse(JSON.stringify(T));
  t.lines.push({ id:'chr_land', g:'ค่าขึ้นเกาะ', l:'ค่าขึ้นเกาะ', vat:false, parts:[{ k:'var', u:L.fr, uTH:L.th }] });
  return t;
}
/* ลิตรน้ำมันของลำที่กำลังคิด · ใส่ที่ส่วนประกอบน้ำมันตัวแรก ตัวอื่นเป็น 0 · หารตัวคูณน้ำมันของลำออก (อัตราของลำมาจากลิตรจริงอยู่แล้ว) */
function chrApply(w, T, bid){
  var b = (bid && typeof getBoat === 'function') ? getBoat(bid) : null, L = chrLitres(b);
  var fm = (bid && typeof ctBoatFuelMul === 'function') ? (+ctBoatFuelMul(bid) || 1) : 1, first = true;
  (T.lines || []).forEach(function(ln){
    if(!(ln.parts || []).some(function(p){ return p.fuel; })) return;
    var o = w.ovr[ln.id] = w.ovr[ln.id] || {};
    o.p = (ln.parts || []).map(function(p){
      if(!p.fuel) return {};
      var q = first ? L / fm : 0; first = false;
      return (p.k === 'fix') ? { q:q, q4:q } : { k:'fix', per:'boat', q:q, q4:q };
    });
  });
}
function chrVanRate(pier, zone){ return ((CHR_VAN[pier] || {})[zone === 'KL' ? 'KL' : 'PK']) || 0; }

/* ── คำสั่งจากหน้าจอ ───────────────────────────────────────────────────────────────────────── */
function chrClear(){ ['pid','pick','bcls','vr','vn','boatId','own','fuel'].forEach(function(k){ _chp[k] = ''; }); _chp.off = {}; _chp.au = {}; _chp.aed = ''; _chp.net = ''; _chp.sell = ''; _chp.popen = false; }
function chrMode(on){
  on = !!on; if(on === chrOn()){ return; }
  _chp.cm = on; chrClear();
  if(on){ chrSt(); _chp.vz = _chp.vz === 'plan' ? '' : _chp.vz; }
  if(typeof _chpH !== 'undefined') _chpH.from = null;
  chpRender();
}
function chrPier(k){ var s = chrSt(); if(!CHR_PIERS[k] || k === s.pier) return; s.pier = k; s.stops = []; s.km = ''; chrClear(); chpRender(); }
function chrAdd(id){ var s = chrSt(), d = chrStop(id); if(!d || d.pier !== s.pier) return; s.stops.push({ id:id, lf:0, fr:'', th:'' }); s.km = ''; chpRender(); }
function chrDel(i){ var s = chrSt(); s.stops.splice(i, 1); s.km = ''; chpRender(); }
function chrMove(i, d){ var s = chrSt(), j = i + d; if(j < 0 || j >= s.stops.length) return; var x = s.stops[i]; s.stops[i] = s.stops[j]; s.stops[j] = x; s.km = ''; chpRender(); }
function chrLf(i, on){ var x = chrSt().stops[i]; if(!x) return; x.lf = on ? 1 : 0; chpRender(); }
function chrLfSet(i, k, v){ var x = chrSt().stops[i]; if(!x) return; x[k] = (String(v).trim() === '' || !(+v >= 0)) ? '' : +v; chpRender(); }
function chrKmSet(v){ var s = chrSt(); s.km = (String(v).trim() === '' || !(+v >= 0)) ? '' : Math.round(+v); _chp.kedit = false; chpRender(); }
function chrKmEdit(on){ _chp.kedit = !!on; if(!on) chrSt().km = ''; chpRender(); }

/* ── วาด ──────────────────────────────────────────────────────────────────────────────────── */
/* §chrLine (2026-12-26) · owner ส่งภาพ Mock up แรก: "Mock up แรกเป็นแบบนี้ไหม" · หน้าจอจริงทำตามภาพนั้น
   เส้นลำดับ ท่า → จุดแวะ (วงกลมเลข) → กลับท่า · ป้าย อุทยาน / มื้อเที่ยง · สวิตช์ค่าขึ้นเกาะ · ชิปเพิ่มจุดแวะ (เกิน CHR_CHIPS ตัว = + อื่นๆ) */
var CHR_CHIPS = 10;
function chrCSS(){
  if(document.getElementById('chr-css')) return;
  var H = '#view-charterprice ';
  var css = ''
    + H + '.chr-mode{display:flex;width:100%}' + H + '.chr-mode button{flex:1;height:34px}'
    + H + '.chr-list{position:relative;padding:2px 0 0}'
    + H + '.chr-row{position:relative;padding:0 0 12px 40px}'
    + H + '.chr-row::before{content:"";position:absolute;left:12px;top:22px;bottom:-4px;width:2px;background:#BFE6F1}'
    + H + '.chr-row.end{padding-bottom:6px}' + H + '.chr-row.end::before{display:none}'
    + H + '.chr-r1{display:flex;align-items:center;gap:8px;min-height:26px}'
    + H + '.chr-n{position:absolute;left:0;top:0;width:26px;height:26px;border-radius:50%;background:#4BB4D6;color:#fff;font-size:12.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;z-index:1}'
    + H + '.chr-n.p{background:#000F4C}' + H + '.chr-n.p::after{content:"";width:7px;height:7px;border-radius:50%;background:#fff}'
    + H + '.chr-nm{font-weight:700;flex:1 1 auto;min-width:40px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + H + '.chr-tags{display:inline-flex;gap:5px;flex:none;margin-left:auto;font-style:normal}'
    + H + '.chr-km{flex:none;margin-left:auto;font-size:13px;font-weight:600;color:#4D5A73;font-variant-numeric:tabular-nums}'
    + H + '.chr-b{flex:none;width:20px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:#A9B6CB;font-size:10px;line-height:1;cursor:pointer}'
    + H + '.chr-b:hover{background:#EEF1F6;color:#27344F}' + H + '.chr-b:disabled{opacity:.3;cursor:default;background:transparent}' + H + '.chr-b.x{font-size:13px}' + H + '.chr-b.x:hover{color:#9A1F19}'
    + H + '.chr-r2{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:5px;font-size:12.5px;color:#6B7890}'
    + H + '.chr-pk{flex:none;display:inline-block;padding:2px 9px;border-radius:999px;background:#E4F5EA;color:#1F7A45;font-weight:700;font-size:11.5px;white-space:nowrap}'
    + H + 'button.chr-pk{border:0;font-family:inherit;cursor:pointer}' + H + 'button.chr-pk:hover{filter:brightness(.95)}'
    + H + '.chr-pk.dup{background:#EEF1F6;color:#6B7890;font-weight:600}' + H + '.chr-pk.off{background:#EEF1F6;color:#8A96AB;font-weight:600;text-decoration:line-through}'
    + H + '.chr-pk.q{background:#FFF5E0;color:#7A4B00}' + H + '.chr-pk.lu{background:#FDEBDD;color:#B4561B}'
    + H + '.chr-sw{display:inline-flex;align-items:center;gap:7px;cursor:pointer;color:#6B7890;font-style:italic}'
    + H + '.chr-sw input{position:absolute;opacity:0;width:0;height:0}'
    + H + '.chr-sw i{flex:none;width:32px;height:18px;border-radius:999px;background:#C9D2DF;position:relative;transition:background .15s}'
    + H + '.chr-sw i::after{content:"";position:absolute;left:2px;top:2px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}'
    + H + '.chr-sw input:checked + i{background:#4BB4D6}' + H + '.chr-sw input:checked + i::after{left:16px}'
    + H + '.chr-sw input:focus-visible + i{box-shadow:0 0 0 3px rgba(0,188,223,.25)}'
    + H + '.chr-lfg{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:#27344F}'
    + H + '.chr-lf{display:inline-flex;align-items:center;gap:4px}'
    + H + '.chr-lf input{width:52px;height:26px;border:1.5px solid #4BB4D6;border-radius:8px;padding:0 6px;text-align:center;font:700 13px inherit;font-family:inherit;color:#000F4C;outline:0;background:#fff}'
    + H + '.chr-emp{padding:0 0 12px 40px;color:#6B7890;font-size:13px}'
    + H + '.chr-tot{display:flex;align-items:center;gap:8px;padding:10px 0 2px;border-top:1px dashed #CBD3E0;font-size:13.5px;font-weight:700}'
    + H + '.chr-tot .sp{flex:1}' + H + '.chr-tot b{font-size:14.5px}'
    + H + '.chr-tot input{width:74px;height:30px;border:1px solid #B4BFD0;border-radius:7px;padding:0 7px;text-align:right;font:600 13.5px inherit;font-family:inherit;color:#000F4C;outline:0}'
    + H + '.chr-addbox{margin-top:10px;padding:10px 12px 8px;border:1px solid #BFE6F1;border-radius:11px;background:#F1FAFC}'
    + H + '.chr-addbox .hd{font-size:12.5px;font-weight:700;color:#006595;margin-bottom:7px}'
    + H + '.chr-addbox .gp{font-size:11.5px;color:#6B7890;margin:4px 0 5px}'
    + H + '.chr-chip{display:inline-block;margin:0 5px 6px 0;height:28px;padding:0 12px;border-radius:999px;border:1px solid #B4BFD0;background:#fff;color:#27344F;font:600 12.5px inherit;font-family:inherit;cursor:pointer}'
    + H + '.chr-chip:hover{border-color:#4BB4D6;color:#006595}' + H + '.chr-chip.more{border-style:dashed;color:#006595}'
    + H + '.chr-rent{display:flex;align-items:center;gap:8px;margin-top:10px;padding:9px 12px;border:1px solid #F2D9A6;border-radius:11px;background:#FFF9EC;font-size:13px}'
    + H + '.chr-rent .l{font-weight:700;white-space:nowrap}' + H + '.chr-rent .h{flex:1;min-width:0;font-size:12px;color:#6B7890;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + H + '.chr-rent .chr-need{color:#9A1F19;font-weight:600}'
    + H + '.chr-rent input{width:92px;height:30px;border:1px solid #B4BFD0;border-radius:7px;padding:0 7px;text-align:right;font:600 13.5px inherit;font-family:inherit;color:#000F4C;outline:0;background:#fff}'
    + '@media (min-width:1101px){'
      + H + '.chp-wrap.cm3{grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.08fr);grid-template-rows:auto auto minmax(0,1fr);gap:10px 12px}'
      + H + '.chp-wrap.cm3 > .chp-card.chp-inp:not(.chr-c2){grid-column:1;grid-row:1 / span 3}'
      + H + '.chp-wrap.cm3 > .chr-c2{grid-column:2;grid-row:1 / span 2;max-height:none;overflow:visible}'
      + H + '.chp-wrap.cm3 > .chr-c2 > .chp-sec.gap:first-child{margin-top:0}'
      + H + '.chp-wrap.cm3 .chp-vrow{flex-wrap:wrap}'
      + H + '.chp-wrap.cm3 .chp-cls{gap:5px}' + H + '.chp-wrap.cm3 .chp-cls button{min-width:0;overflow:hidden;padding:5px 6px}' + H + '.chp-wrap.cm3 .chp-cls button b{font-size:11.5px;letter-spacing:-.01em}' + H + '.chp-wrap.cm3 .chp-cls button small{font-size:11px}'
      + H + '.chp-wrap.cm3 .chp-out,' + H + '.chp-wrap.cm3 .chp-row2{display:contents}'
      + H + '.chp-wrap.cm3 .chp-kpis{grid-column:3;grid-row:1;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-self:start}'
      + H + '.chp-wrap.cm3 .chp-kpis.two{grid-template-columns:1fr 1fr}'
      + H + '.chp-wrap.cm3 .chp-row2 > .chp-col:first-child{grid-column:2;grid-row:3;gap:10px;min-height:0;overflow-y:auto;overscroll-behavior:contain}'
      + H + '.chp-wrap.cm3 .chp-row2 > .chp-col:last-child{grid-column:3;grid-row:2 / span 2;gap:10px;min-height:0}'
      + H + '.chp-wrap.cm3 .chp-col:first-child > .chp-card:last-child{flex:none;overflow:visible}' + H + '.chp-wrap.cm3 .chp-col > .chp-sum{flex:1 1 0;min-height:90px;overflow-y:auto;overscroll-behavior:contain}'
      + H + '.chp-wrap.cm3 .chp-col > *{flex:none}'
      + H + '.chp-wrap.cm3 .chp-card{padding:12px 14px}'
      + H + '.chp-wrap.cm3 .chp-fld{margin-bottom:8px}'
      + H + '.chp-wrap.cm3 .chr-row{padding-bottom:7px}'
      + H + '.chp-wrap.cm3 .chr-addbox{margin-top:6px;padding:8px 10px 4px}'
      + H + '.chp-wrap.cm3 .chr-chip{height:26px;padding:0 10px;margin:0 4px 5px 0}'
      + H + '.chp-wrap.cm3 .chp-sec.gap{margin-top:10px}'
      + H + '.chp-wrap.cm3 .chr-tot{padding-top:7px}'
      + H + '.chp-wrap.cm3 .chp-kpi{padding:8px 10px}' + H + '.chp-wrap.cm3 .chp-kpi .v{font-size:19px}'
      + H + '.chp-wrap.cm3 .chp-kpi .k,' + H + '.chp-wrap.cm3 .chp-kpi .s{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + H + '.chp-wrap.cm3 .chp-bk{padding:5px 0;font-size:13px}'
      + H + '.chp-wrap.cm3 .chp-tiers{gap:7px;margin-top:8px}' + H + '.chp-wrap.cm3 .chp-tier{padding:8px 10px}' + H + '.chp-wrap.cm3 .chp-tier .big{font-size:19px}'
      + H + '.chp-wrap.cm3 .chp-tier .m,' + H + '.chp-wrap.cm3 .chp-tier .ph,' + H + '.chp-wrap.cm3 .chp-tier .pf{font-size:12px}'
      /* §chrTight (2026-12-26) · owner: "ส่วนอื่น สามารถปรับให้กระชับได้อีกนะ" · คอลัมน์สองและสามบีบให้เห็นครบในจอ 1440 × 900 */
      + H + '.chp-wrap.cm3 .chp-card{padding:10px 13px}' + H + '.chp-wrap.cm3 .chp-sec{margin:0 0 6px;font-size:11.5px}' + H + '.chp-wrap.cm3 .chp-sec.gap{margin-top:9px}'
      + H + '.chp-wrap.cm3 .chp-in{height:32px}' + H + '.chp-wrap.cm3 .chp-lb{margin-bottom:3px;font-size:12.5px}'
      + H + '.chp-wrap.cm3 .chp-pax{gap:4px 6px}' + H + '.chp-wrap.cm3 .chp-num{padding:2px}' + H + '.chp-wrap.cm3 .chp-num button{width:25px;height:25px;font-size:14px}' + H + '.chp-wrap.cm3 .chp-num input{font-size:13.5px}' + H + '.chp-wrap.cm3 .chp-tot{margin-top:5px;font-size:12.5px}'
      + H + '.chp-wrap.cm3 .chp-add{padding:5px 0;font-size:13px;gap:8px}' + H + '.chp-wrap.cm3 .chp-add input{width:15px;height:15px}' + H + '.chp-wrap.cm3 .chp-van{margin:0 0 5px 23px;padding:6px 8px}' + H + '.chp-wrap.cm3 .chp-vr{margin-top:5px}'
      + H + '.chp-wrap.cm3 .chr-c2 .chp-fld:has(#chp-comm){display:flex;align-items:center;gap:8px;margin-bottom:5px}' + H + '.chp-wrap.cm3 .chr-c2 .chp-fld:has(#chp-comm) .chp-lb{flex:1;margin:0}' + H + '.chp-wrap.cm3 #chp-comm{width:74px;flex:none;text-align:center}'
      + H + '.chp-wrap.cm3 .chp-note{font-size:11.5px;line-height:1.4}'
      + H + '.chp-wrap.cm3 .chp-bk{grid-template-columns:minmax(0,1fr) 70px 78px 38px;padding:4px 0;font-size:13px}' + H + '.chp-wrap.cm3 .chp-bk > span:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' + H + '.chp-wrap.cm3 .chp-bk .bar{height:7px}'
      + H + '.chp-wrap.cm3 .chp-warn{padding:6px 9px;font-size:12.5px;line-height:1.4;gap:7px;margin-top:5px}'
      + H + '.chp-wrap.cm3 .chp-tgt{gap:7px}' + H + '.chp-wrap.cm3 .chp-tgt .chp-in{width:80px}' + H + '.chp-wrap.cm3 .chp-seg button{height:30px}'
      + H + '.chp-wrap.cm3 .chp-tiers{gap:6px;margin-top:7px}' + H + '.chp-wrap.cm3 .chp-tier{padding:6px 9px}' + H + '.chp-wrap.cm3 .chp-tier .big{font-size:18px;margin:2px 0 0}' + H + '.chp-wrap.cm3 .chp-tier .pf{margin-top:2px}'
      + H + '.chp-wrap.cm3 #chp-offer{width:150px !important}'
      + H + '.chp-wrap.cm3 .chp-sr{padding:4px 0;font-size:12.5px;grid-template-columns:92px 1fr}'
      + H + '.chp-wrap.cm3 .chp-kpi{padding:7px 10px}' + H + '.chp-wrap.cm3 .chp-btn{padding:8px 16px}'
      + H + '.chp-wrap.cm3 .chr-rent{margin-top:7px;padding:7px 10px}'
    + '}'
    + H + '.chr-pvh{font-size:11.5px;font-weight:700;color:#4D5A73;margin:0 0 5px}' + H + '.chr-pvh.ln{border-top:1px solid #BFE6F1;margin-top:3px;padding-top:6px}'
    + H + '.chr-lnk{border:0;background:transparent;color:#006595;font:600 12.5px inherit;font-family:inherit;cursor:pointer;padding:0;text-decoration:underline}';
  var st = document.createElement('style'); st.id = 'chr-css'; st.textContent = css; document.head.appendChild(st);
}
/* §chrCols (2026-12-26) · owner: "ต้องแบ่งหน้า คอลัมน์แรกเป็นการเลือกทริปเรือ สองเป็นรายละเอียดอื่นๆ ที่มีในทริป · อยากให้จบในหน้าเดียว ไม่อยากเลื่อน"
   แล้วต่อด้วย "วันที่ เรือ ค่าเช่า เอาไปอยู่กับคอลัมน์แรก · ทั้งหมดในหน้ามันควรมีแค่ 3 คอลัมน์"
   โหมดจัดเส้นทางเอง 3 คอลัมน์: 1 ทริปเรือ (เส้นทาง วัน เรือ ค่าเช่า) · 2 รายละเอียดทริป (ลูกค้า ของเสริม ช่องทางขาย) + ต้นทุนแยกก้อน
   · 3 ราคา (การ์ดตัวเลข ราคาขาย สรุป) · ฝั่งผลลัพธ์ใช้ display:contents ให้ลูกของ .chp-out ลงตารางเดียวกับการ์ดกรอกข้อมูล
   โหมดโปรแกรมที่มีไม่ถูกแตะ */
function chrSplitHtml(){
  return '</div><div class="chp-card chp-inp chr-c2" id="chr-c2">';
}
function chrAddOpen(on){ _chp.cadd = on ? 1 : 0; _chp.cmore = false; chpRender(); }
function chrModeHtml(){
  chrCSS();
  return '<div class="chp-fld"><div class="chp-seg chr-mode" id="chr-mode"><button type="button" class="' + (chrOn() ? '' : 'on') + '" onclick="chrMode(0)">' + chpL('โปรแกรมที่มี', 'Programmes')
    + '</button><button type="button" class="' + (chrOn() ? 'on' : '') + '" onclick="chrMode(1)">' + chpL('จัดเส้นทางเอง', 'Custom route') + '</button></div></div>';
}
/* §chrParkOff (2026-12-26) · owner ส่งภาพ James Bond + Koh Panak ขึ้น "Park 300" ทั้งคู่: "panak jambond ที่เดียวกัน มันต้องสามารถปิดได้"
   ระบบคิดอุทยานละครั้งอยู่แล้ว แต่ป้ายขึ้นทุกจุดจึงดูเหมือนคิดซ้ำ · จุดที่สองของอุทยานเดียวกันขึ้นป้ายเทา "อุทยานเดียวกัน"
   กดป้าย = ปิด / เปิดค่าอุทยานของจุดนั้น (ปิดครบทุกจุดของอุทยานนั้น = ไม่คิดค่าอุทยานนั้น) */
function chrParkTog(i){ var x = chrSt().stops[i]; if(!x) return; x.np = x.np ? 0 : 1; chpRender(); }
function chrParkChip(d, x, i, dup){
  var t = '', tip = chpL('กดเพื่อปิด / เปิดค่าอุทยานของจุดนี้', 'Click to switch this stop’s park fee off / on');
  var btn = function(cls, txt, ttl){ return '<button type="button" class="chr-pk' + cls + '" data-pk="' + i + '" title="' + chpE(ttl || tip) + '" onclick="chrParkTog(' + i + ')">' + txt + '</button>'; };
  if(d.park && CHR_PARKS[d.park]){ var p = CHR_PARKS[d.park], nm = chpEn() ? p.en : p.th;
    if(x && x.np) t = btn(' off', chpL('ไม่คิดอุทยาน', 'No park fee'));
    else if(dup) t = btn(' dup', chpL('อุทยานเดียวกัน', 'Same park'), nm + chpL(' · คิดแล้วที่จุดก่อนหน้า · ', ' · already counted · ') + tip);
    else if(!(p.u > 0)) t = '<span class="chr-pk q" title="' + chpE(nm) + '">' + chpL('อุทยาน ยังไม่มีราคา', 'Park: no fee set') + '</span>';
    else t = btn(p.chk ? ' q' : '', chpL('อุทยาน ', 'Park ') + chpN(p.u), nm + chpL(' · ต่างชาติ ', ' · foreign ') + chpN(p.u) + chpL(' · ไทย ', ' · Thai ') + chpN(p.uTH) + ' · ' + tip); }
  else if(d.chk) t = '<span class="chr-pk q">' + chpL('อุทยาน ต้องยืนยัน', 'Park to confirm') + '</span>';
  if(d.lunch) t += '<span class="chr-pk lu">' + chpL('มื้อเที่ยง', 'Lunch') + '</span>';
  return t;
}
function chrMore(on){ _chp.cmore = !!on; chpRender(); }
var CHR_PROV = { pk:{ th:'ภูเก็ต', en:'Phuket' }, kb:{ th:'กระบี่', en:'Krabi' }, pn:{ th:'พังงา', en:'Phang Nga' } };
var CHR_PROV_ORD = ['pk', 'kb', 'pn'];
/* จังหวัดของแต่ละโซน · เกาะไข่ และเกาะยาว ขึ้นกับ อ.เกาะยาว จ.พังงา (รายจุดใน CHR_PROV_ID ชนะรายโซน) */
var CHR_PROV_G = { 'พีพี':'kb', 'กระบี่':'kb', 'ลันตา':'kb', 'พังงา':'pn', 'ใกล้ภูเก็ต':'pk', 'ใต้ภูเก็ต':'pk', 'สิมิลัน':'pn', 'สุรินทร์':'pn' };
var CHR_PROV_ID = { khainok:'pn', khainai:'pn', yaonoi:'pn', yaoyai:'pn' };
var CHR_G_EN = { 'พีพี':'Phi Phi', 'กระบี่':'Krabi coast', 'ลันตา':'Lanta', 'พังงา':'Phang Nga Bay', 'ใกล้ภูเก็ต':'Near Phuket', 'ใต้ภูเก็ต':'South of Phuket', 'สิมิลัน':'Similan', 'สุรินทร์':'Surin' };
function chrProv(d){ return CHR_PROV_ID[d.id] || CHR_PROV_G[d.g] || 'pk'; }

/* กล่องจัดเส้นทาง · แทนช่อง ท่าเรือ + โปรแกรม ของโหมดปกติ */
function chrBuilderHtml(X, full){
  var e = chpE, s = chrSt(), G = chrLegs(), used = {}, pkSeen = {}, h = '';
  var pill = function(k){ return '<button type="button" data-p="' + k + '" class="chp-pill' + (s.pier === k ? ' on' : '') + '" onclick="chrPier(\'' + k + '\')">' + e(chpPN(k)) + '</button>'; };
  h += '<div class="chp-fld"><div class="chp-lb">' + chpL('ออกจากท่า', 'Departs from') + '</div><div class="chp-pills in">' + Object.keys(CHR_PIERS).map(pill).join('') + '</div></div>';
  h += '<div class="chp-fld"><div class="chp-lb">' + chpL('จุดแวะ · เรียงตามลำดับ', 'Stops · in order') + '</div><div class="chr-list" id="chr-list">';
  h += '<div class="chr-row"><span class="chr-n p"></span><div class="chr-r1"><span class="chr-nm">' + chpL('ท่า ', '') + e(chpPN(s.pier)) + '</span></div></div>';
  if(!s.stops.length) h += '<div class="chr-emp">' + chpL('ยังไม่มีจุดแวะ · กดเลือกจากด้านล่าง', 'No stops yet. Pick from below.') + '</div>';
  s.stops.forEach(function(x, i){
    var d = chrStop(x.id); used[x.id] = 1;
    var dup = !!(d.park && pkSeen[d.park]); if(d.park && !x.np) pkSeen[d.park] = 1;
    h += '<div class="chr-row" data-s="' + e(x.id) + '"><span class="chr-n">' + (i + 1) + '</span><div class="chr-r1"><span class="chr-nm">' + e(chrNm(d)) + '</span>'
      + '<span class="chr-km">' + Math.round(G.legs[i]) + chpL(' กม.', ' km') + '</span>'
      + '<button type="button" class="chr-b" title="' + chpL('เลื่อนขึ้น', 'Move up') + '"' + (i ? '' : ' disabled') + ' onclick="chrMove(' + i + ',-1)">&#9650;</button>'
      + '<button type="button" class="chr-b" title="' + chpL('เลื่อนลง', 'Move down') + '"' + (i < s.stops.length - 1 ? '' : ' disabled') + ' onclick="chrMove(' + i + ',1)">&#9660;</button>'
      + '<button type="button" class="chr-b x" title="' + chpL('เอาออก', 'Remove') + '" onclick="chrDel(' + i + ')">&#10005;</button></div>'
      + '<div class="chr-r2"><label class="chr-sw"><input type="checkbox"' + (x.lf ? ' checked' : '') + ' onchange="chrLf(' + i + ',this.checked)"><i></i>' + chpL('ค่าขึ้นเกาะ', 'Landing fee') + '</label>'
      + (x.lf ? '<span class="chr-lfg"><span class="chr-lf">' + chpL('ตช.', 'F') + '<input id="chr-fr-' + i + '" type="number" min="0" step="10" value="' + e(x.fr) + '" placeholder="0" onchange="chrLfSet(' + i + ',\'fr\',this.value)"></span>'
              + '<span class="chr-lf">' + chpL('ไทย', 'Thai') + '<input id="chr-th-' + i + '" type="number" min="0" step="10" value="' + e(x.th) + '" placeholder="' + e(x.fr === '' ? 0 : x.fr) + '" onchange="chrLfSet(' + i + ',\'th\',this.value)"></span>'
              + '<span>' + chpL('฿/คน', '฿/pax') + '</span></span>' : '<span>' + chpL('ไม่มี', 'None') + '</span>')
      + '<span class="chr-tags">' + chrParkChip(d, x, i, dup) + '</span></div></div>';
  });
  h += '<div class="chr-row end"><span class="chr-n p"></span><div class="chr-r1"><span class="chr-nm">' + chpL('กลับท่า', 'Back to pier') + '</span>' + (s.stops.length ? '<span class="chr-km">' + Math.round(G.back) + chpL(' กม.', ' km') + '</span>' : '') + '</div></div>';
  if(s.stops.length){
    var man = s.km !== '';
    h += '<div class="chr-tot"><span>' + chpL('ระยะทางรวม', 'Total distance') + '</span>'
      + ((_chp.kedit || man)
          ? '<span class="sp"></span><button type="button" class="chr-lnk" onclick="chrKmEdit(0)">' + chpL('กลับเป็น ' + G.auto + ' กม.', 'Back to ' + G.auto + ' km') + '</button><input id="chr-km" type="number" min="0" step="1" value="' + chrKm() + '" onchange="chrKmSet(this.value)"><span>' + chpL('กม.', 'km') + '</span>'
          : '<span class="sp"></span><button type="button" class="chr-lnk" onclick="chrKmEdit(1)">' + chpL('แก้ระยะ', 'Edit') + '</button><b id="chr-kmv">' + chrKm() + chpL(' กม.', ' km') + '</b>')
      + '</div>';
  }
  h += '</div>';
  var left = CHR_STOPS.filter(function(d){ return d.pier === s.pier && !used[d.id]; });
  var chip = function(d){ return '<button type="button" class="chr-chip" data-add="' + e(d.id) + '" onclick="chrAdd(\'' + e(d.id) + '\')">' + e(chrNm(d)) + '</button>'; };
  if(left.length && s.stops.length && !_chp.cadd){
    h += '<div style="margin-top:6px"><button type="button" class="chr-chip more" id="chr-add-open" onclick="chrAddOpen(1)">' + chpL('+ เพิ่มจุดแวะ', '+ Add a stop') + '</button></div>';
  } else if(left.length){
    h += '<div class="chr-addbox" id="chr-add"><div class="hd">' + chpL('+ เพิ่มจุดแวะ', '+ Add a stop') + (s.stops.length ? '<button type="button" class="chr-lnk" style="float:right" onclick="chrAddOpen(0)">' + chpL('เสร็จ', 'Done') + '</button>' : '') + '</div>';
    /* §chrProv (2026-12-26) · owner ส่งภาพชิปเรียงรวมกัน: "แยกจังหวัดให้หน่อย" · ชิปเรียงตามจังหวัด */
    var pvs = [], byP = {}; left.forEach(function(d){ var k = chrProv(d); if(!byP[k]){ byP[k] = []; pvs.push(k); } byP[k].push(d); });
    pvs.sort(function(a, b){ return CHR_PROV_ORD.indexOf(a) - CHR_PROV_ORD.indexOf(b); });
    /* owner 15:30 "ไม่ต้องทำเป็นชิปกด เพียงแต่คุณขีดเส้นแยกไว้หน่อยก็ได้" · ไม่มีแท็บ · ทุกจุดขึ้นพร้อมกัน คั่นด้วยเส้นและชื่อจังหวัด */
    h += pvs.map(function(k, n){
      return (pvs.length > 1 ? '<div class="chr-pvh' + (n ? ' ln' : '') + '" data-pv="' + k + '">' + e(chpEn() ? CHR_PROV[k].en : CHR_PROV[k].th) + '</div>' : '') + byP[k].map(chip).join('');
    }).join('');
    h += '</div>';
  }
  h += '</div>';
  return h;
}
/* §chrRent (2026-12-26) · owner ส่งภาพ Choksomboon29: "อันนี้เป็นเรือเช่า ทำไมไม่เอาราคาเรือเช่าขึ้น แล้วทำไมมีค่าน้ำมัน"
   ลำนั้นมีแต่ค่าเช่าเหมารายวัน "ตามโปรแกรม" (r10 = 20,000) ไม่มีราคาตั้งต้นของลำ · เส้นทางที่จัดเองไม่มีรหัสโปรแกรม
   ctRentFor จึงคืน null แล้วคิดแบบเรือบริษัท (น้ำมัน กัปตัน เด็กเรือ ค่าเสื่อม) ทั้งที่เจ้าของเรือเป็นคนจ่าย
   ลำดับ: ค่าที่ผู้ใช้พิมพ์ → ดีลตั้งต้นของลำ (รายเดือน / รายวัน) → ราคาตามโปรแกรมตัวที่แพงสุดของลำ → ไม่มี = เตือนให้ใส่
   ตัวห่อทำงานเฉพาะ routeId '_custom' (chpRid) · ที่อื่นทั้งแอปได้ ctRentFor ตัวเดิม */
var _chrRentFor0 = ctRentFor;
function chrRentPick(boatId, ymd){
  var base = _chrRentFor0(boatId, ymd, '');
  if(base && base.perTrip > 0) return { RN:base, src:'base' };
  var R = (typeof ctRentRaw === 'function') ? ctRentRaw(boatId) : null, rt = (R && R.on && R.day && R.day.on && R.day.rt) || {}, top = '', amt = 0;
  Object.keys(rt).forEach(function(k){ if(+rt[k] > amt){ amt = +rt[k]; top = k; } });
  var r = top ? _chrRentFor0(boatId, ymd, top) : null;
  if(r && r.perTrip > 0) return { RN:r, src:'route' };
  return null;
}
/* ค่าที่พิมพ์ผูกกับลำ · เปลี่ยนลำแล้วกลับไปใช้ค่าตั้งต้นของลำใหม่ */
function chrRentTyped(boatId){ var s = chrSt(), v = s.rent; return (v === '' || v == null || !(+v >= 0) || s.rentB !== boatId) ? null : +v; }
ctRentFor = function(boatId, ymd, routeId){
  if(routeId !== '_custom') return _chrRentFor0(boatId, ymd, routeId);
  if(!boatId) return null;
  var P = chrRentPick(boatId, ymd), t = chrRentTyped(boatId);
  if(t == null) return P ? P.RN : null;
  if(!(t > 0)) return null;                                 /* พิมพ์ 0 = คิดแบบเรือบริษัท */
  var b = (typeof getBoat === 'function') ? (getBoat(boatId) || {}) : {};
  var o = P ? JSON.parse(JSON.stringify(P.RN)) : { boatId:boatId, name:b.name || boatId, mode:'day', day:1, trips:1, vat:false, from:'', to:'',
            ex:{ fuel:1, cap:1, crew:1, dep:1 }, inc:(typeof CT_RENT_DAY_EX !== 'undefined' ? CT_RENT_DAY_EX.map(function(e){ return e.l; }) : []) };
  o.amt = t; o.perTrip = t; o.perDay = t; o.typed = 1;
  return o;
};
function chrRentSet(boatId, v){ var s = chrSt(); s.rent = (v === '' || !(+v >= 0)) ? '' : Math.round(+v); s.rentB = boatId; chpRender(); }
/* ช่องค่าเช่าเรือ · ขึ้นเมื่อลำที่คิดเป็นเรือเช่า */
function chrRentHtml(X){
  var b = X.boat; if(!b) return '';
  var P = chrRentPick(b.id, _chp.date || ''), t = chrRentTyped(b.id), isRent = !!P || b.ownership === 'charter' || t != null;
  if(!isRent) return '';
  var cur = (X.C.rent && X.C.rent.perTrip > 0) ? Math.round(X.C.rent.perTrip) : '';
  var hint = t != null ? '<button type="button" class="chr-lnk" onclick="chrRentSet(\'' + chpE(b.id) + '\',\'\')">' + chpL('ใช้ค่าตั้งต้น', 'Use default') + '</button>'
    : P ? '<span>' + (P.src === 'route' ? chpL('จากราคา ', 'From ') + chpE(P.RN.routeName || chpL('ตามโปรแกรม', 'a programme')) : chpL('ตามสัญญาของลำ', 'From the boat deal')) + '</span>'
    : '<span class="chr-need">' + chpL('ยังไม่มีค่าเช่า · ใส่ที่นี่', 'No rent yet. Enter it here.') + '</span>';
  return '<div class="chr-rent" id="chr-rent"><span class="l">' + chpL('ค่าเช่าเรือ · ', 'Boat rent · ') + chpE(b.name) + '</span><span class="h">' + hint + '</span>'
    + '<input id="chr-rent-in" type="number" min="0" step="500" value="' + cur + '" placeholder="0" onchange="chrRentSet(\'' + chpE(b.id) + '\',this.value)"><span>' + chpL('฿/ทริป', '฿/trip') + '</span></div>';
}
/* ข้อควรรู้ของโหมดนี้ · ต่อท้ายรายการของ chpNotesHtml */
function chrNotes(X, full, W){
  var s = chrSt(), L = chpL, e = chpE;
  if(!s.stops.length){ W.unshift(['w1', '⚠︎', L('<b>ยังไม่ได้เลือกจุดแวะ</b> · ราคานี้ยังไม่มีน้ำมันและค่าอุทยาน', '<b>No stops chosen yet.</b> This price has no fuel or park fees.')]); return; }
  var RN = X.C.rent && X.C.rent.perTrip > 0 ? X.C.rent : null;
  if(full && X.boat && !(RN && RN.ex && RN.ex.fuel)){
    var km = chrKm(), r = chrRate(X.boat), lit = chrLitres(X.boat), known = !!CHR_RATE[String(X.boat.name || '').toLowerCase().replace(/[^a-z0-9]/g, '')];
    W.push(['w2', 'ⓘ', L('<b>น้ำมัน ' + chpN(lit) + ' ลิตร</b> = (' + km + ' กม. + ' + CHR_FIX_KM + ') × ' + r + ' ลิตร/กม. ของ ' + e(X.boat.name) + (CHR_FUEL_SAFE ? ' + เผื่อ ' + CHR_FUEL_SAFE + '%' : '') + (known ? '' : ' (ค่ากลางของประเภทเรือ ลำนี้ยังไม่มีสถิติ)'),
      '<b>Fuel ' + chpN(lit) + ' litres</b> = (' + km + ' km + ' + CHR_FIX_KM + ') × ' + r + ' L/km for ' + e(X.boat.name) + (CHR_FUEL_SAFE ? ' + ' + CHR_FUEL_SAFE + '% margin' : '') + (known ? '' : ' (class average, no log for this boat yet)'))]);
  }
  var q = [];
  s.stops.forEach(function(x){ var d = chrStop(x.id), p = d.park ? CHR_PARKS[d.park] : null; if(d.chk || (p && (p.chk || !(p.u > 0)))) q.push(chrNm(d)); });
  if(q.length) W.push(['w1', '⚠︎', L('<b>ค่าอุทยานยังต้องยืนยัน:</b> ' + e(q.join(', ')) + ' · ถ้ามีค่าใช้จ่าย ใส่ในช่องค่าขึ้นเกาะของจุดนั้น', '<b>Park fee to confirm:</b> ' + e(q.join(', ')) + '. If there is a charge, enter it as that stop\'s landing fee.')]);
  if(full && X.boat){
    var RP = chrRentPick(X.boat.id, _chp.date || '');
    if(RN && !RN.typed && RP && RP.src === 'route') W.push(['w1', '⚠︎', L('<b>ค่าเช่าเรือ ' + chpN(RN.perTrip) + ' ฿</b> ใช้ราคาเหมาของ ' + e(RN.routeName || 'โปรแกรมที่แพงสุดของลำ') + ' · เส้นทางนี้ราคาอื่น แก้ได้ในช่องค่าเช่าเรือ', '<b>Boat rent ' + chpN(RN.perTrip) + ' ฿</b> is the day price of ' + e(RN.routeName || 'the dearest programme of this boat') + '. Change it in the boat rent box.')]);
    if(!RN && X.boat.ownership === 'charter') W.unshift(['w1', '⚠︎', L('<b>' + e(X.boat.name) + ' เป็นเรือเช่า แต่ยังไม่มีค่าเช่า</b> · ตอนนี้คิดเหมือนเรือบริษัท ใส่ค่าเช่าในช่องค่าเช่าเรือ', '<b>' + e(X.boat.name) + ' is a rented boat with no rent yet.</b> It is priced like a company boat. Enter the rent in the boat rent box.')]);
  }
  if(X.px && !(X.px.n > 0)) W.unshift(['w1', '⚠︎', L('<b>ยังไม่ได้ใส่จำนวนลูกค้า</b> · ค่าอาหาร ค่าอุทยาน และต้นทุนต่อหัวยังเป็น 0', '<b>No guests entered yet.</b> Meals, park fees and per-head costs are still 0.')]);
  if(full && s.pier === 'tublamu') W.push(['w2', 'ⓘ', L('ท่า Tub Lamu ไม่คิดค่าเรือเทียบท่า', 'No pier fee is charged at Tub Lamu.')]);
}
