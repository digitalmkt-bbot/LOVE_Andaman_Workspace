
// ══════════════════════════════════════
// DATA + localStorage
// ══════════════════════════════════════
const TODAY = new Date();
const TODAY_STR = fmt(TODAY);
/* local calendar day, as bookingV2LocalYMD · toISOString is UTC, so TODAY_STR was yesterday from 00:00 to 07:00 Thai time */
function fmt(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function addDays(d,n){const r=new Date(d);r.setDate(r.getDate()+n);return r;}
function dStr(n){return fmt(addDays(TODAY,n));}

const DEFAULT_ROUTES = [
  // ── TUB LAMU ──
  {id:'r1', name:'Early Tratato Similan Islands', islands:'เกาะ 5,6,7,8,9', times:['05:30'], color:'#1a7fa0', pier:'tublamu',
    seasons:[{id:'ss1',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss2',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss3',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
  {id:'r2', name:'Early Tiger Similan Islands', islands:'เกาะ 5,6,7,8,9', times:['07:00'], color:'#378ADD', pier:'tublamu',
    seasons:[{id:'ss4',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss5',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss6',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
  {id:'r3', name:'Similan Islands - PG', islands:'เกาะ 5,6,7,8,9', times:['08:00'], color:'#185fa5', pier:'tublamu',
    seasons:[{id:'ss7',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss8',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss9',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
  {id:'r4', name:'Similan Islands by Catamaran', islands:'เกาะ 5,6,7,8,9', times:['08:30'], color:'#4a90d9', pier:'tublamu',
    seasons:[{id:'ss10',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss11',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss12',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
  {id:'r5', name:'Similan Islands by Speedboat', islands:'เกาะ 5,6,7,8,9', times:['08:30'], color:'#6aaee0', pier:'tublamu',
    seasons:[{id:'ss13',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss14',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss15',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
  {id:'r6', name:'Surin Islands by Speedboat', islands:'เกาะสุรินทร์เหนือ-ใต้', times:['08:00'], color:'#3B6D11', pier:'tublamu',
    seasons:[{id:'ss16',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss17',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss18',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
  // ── VISIT PANWA ──
  {id:'r7', name:'Early OTA Phi Phi Bamboo', islands:'เกาะพีพี, ไม้ไผ่', times:['06:30'], color:'#c0392b', pier:'panwa',
    seasons:[{id:'ss19',type:'open',from:'2026-01-01',to:'2026-12-31'}]},
  {id:'r8', name:'Early SY Phi Phi Bamboo', islands:'เกาะพีพี, ไม้ไผ่', times:['06:30'], color:'#e74c3c', pier:'panwa',
    seasons:[{id:'ss20',type:'open',from:'2026-01-01',to:'2026-12-31'}]},
  {id:'r9', name:'Phi Phi Bamboo - FS', islands:'เกาะพีพี, ไม้ไผ่', times:['07:00'], color:'#e85d5d', pier:'panwa',
    seasons:[{id:'ss21',type:'open',from:'2026-01-01',to:'2026-12-31'}]},
  {id:'r10', name:'Phi Phi Bamboo by Speedboat', islands:'เกาะพีพี, ไม้ไผ่', times:['09:00'], color:'#f08080', pier:'panwa',
    seasons:[{id:'ss22',type:'open',from:'2026-01-01',to:'2026-12-31'}]},
  {id:'r11', name:'Early Krabi + Phang Nga', islands:'เกาะปอดะ, ทะเลแหวก, อ่าวพังงา', times:['06:30'], color:'#0F6E56', pier:'panwa',
    seasons:[{id:'ss23',type:'open',from:'2026-01-01',to:'2026-12-31'}]},
  {id:'r12', name:'Whale Shark Phi Phi Maiton Sunset', islands:'Whale Shark Point, พีพี, ไม้ตอน', times:['10:00'], color:'#BA7517', pier:'panwa',
    seasons:[{id:'ss24',type:'open',from:'2025-10-15',to:'2026-05-15'},{id:'ss25',type:'closed',from:'2026-05-16',to:'2026-10-14'},{id:'ss26',type:'open',from:'2026-10-15',to:'2027-05-15'}]},
];

/* ══ §routeKind · ชนิดของโปรแกรม ═══════════════════════════════════════════════════
   route.kind = 'marine' (ทริปเรือ) | 'land' (City Tour, Transfer, และที่จะตามมา)
   โปรแกรมบกไม่ต้องมีท่า · ช่อง pier จึงว่างได้ และเหลือไว้ใช้ตามความหมายจริง
   เช่น Private Transfer to Pier ที่วันหนึ่งจะอยากบอกว่าไปส่งท่าไหน

   เดิมใช้ pier='other' เป็นตัวบอกชนิด (§otherPier) ซึ่งเป็นทางลัด · migration 027
   แปลงให้แล้ว แต่ laIsLandRoute ยังถอยไปอ่าน pier ได้อยู่ เผื่อแถวที่ยังไม่ถูกแปลง
   หรือ client เก่าที่ยังไม่ได้รีเฟรช · ลบ fallback ได้เมื่อ prod ไม่มี pier='other' เหลือแล้ว

   จงใจไม่ให้โปรแกรมบกเข้าหน้าจอฝั่งเรือ (Boat Operation, Boat Status, Pier Office,
   Fleet, Engine) · ทัวร์บกไม่มีเรือ ไม่มีลูกเรือ ไม่มีของเบิกหน้าท่า
   ถ้าไปโผล่เป็นแท็บว่าง = บั๊ก ไม่ใช่ฟีเจอร์ · ทุกจุดถามผ่าน laIsLandRoute() จุดเดียว */
const KIND_LAND = 'land', KIND_MARINE = 'marine';
const LAND_PIER = 'other';                      /* §otherPier · ค่าเดิม · เหลือไว้เพื่อ fallback */
function laIsLandPier(p){ return p === LAND_PIER; }
function _laRouteOf(r){
  return (typeof r === 'string')
    ? ((typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)) ? ROUTES.find(x => x && x.id === r) : null)
    : r;
}
function laRouteKind(r){
  const rt = _laRouteOf(r);
  if(!rt) return KIND_MARINE;
  if(rt.kind) return rt.kind === KIND_LAND ? KIND_LAND : KIND_MARINE;
  return laIsLandPier(rt.pier) ? KIND_LAND : KIND_MARINE;   /* แถวเก่าที่ยังไม่มี kind */
}
function laIsLandRoute(r){ return laRouteKind(r) === KIND_LAND; }
/* §pierOne · ลำดับท่าเรือของทั้งระบบ · ตารางเดียว
   เดิมพิมพ์ไว้ในหน้ารายการโปรแกรมที่เดียว · พอมีที่สองก็จะเริ่มเพี้ยนกัน */
const LA_PIER_ORDER = ['tublamu','panwa','ranong', LAND_PIER];
/* §pierName · ชื่อท่าเรือสำหรับแสดงผล · ตามภาษาที่เลือกอยู่
   ⚠ นี่คือตารางใหม่ ยังไม่ได้เก็บของเก่า · วัดแล้วมีที่พิมพ์ชื่อท่าเองอยู่ 350 บรรทัดทั้งระบบ
   เขียนไม่เหมือนกันด้วย (Tub Lamu / Tuplamu Pier / ทับละมุ) · กวาดทั้งหมดมาใช้ตัวนี้เป็นงานของมันเอง
   ของใหม่ที่เขียนต่อจากนี้ ให้เรียกตัวนี้ อย่าพิมพ์เพิ่มชุดที่ 351 */
const LA_PIER_NAME = {
  tublamu:{ en:'Tub Lamu',    th:'ทับละมุ' },
  panwa:  { en:'Visit Panwa', th:'พันวา' },
  ranong: { en:'Ranong',      th:'ระนอง' },
  other:  { en:'Land programs', th:'โปรแกรมบก' }
};
function laPierName(p){
  const row = LA_PIER_NAME[p || LAND_PIER];
  if(!row) return String(p || '—');   /* ท่าที่ยังไม่รู้จัก · โชว์ค่าดิบ ดีกว่าขีดกลาง */
  return ((typeof laLangGet === 'function' && laLangGet() === 'en') ? row.en : row.th) || row.en;
}
function laPierRank(p){
  const i = LA_PIER_ORDER.indexOf(p || LAND_PIER);
  return i < 0 ? LA_PIER_ORDER.length : i;   /* ท่าที่ยังไม่รู้จัก ไปต่อท้าย ไม่หาย */
}
/* §routeOrd · ลำดับที่คนคาดหวังเวลาเห็นรายการโปรแกรม · ท่าก่อน แล้วตามลำดับที่ตั้งไว้ในหน้า Config
   ของเดิมช่องเลือกทริปเรียงตามลำดับแถวใน Programs sold หรือใน Rate Type ดิบ ๆ
   คือ "ใครเพิ่มทีหลังก็ไปท้าย" · ท่าจึงปนกัน คนคีย์ต้องกวาดตาทั้งรายการทุกครั้ง
   sort คือเลขลำดับของหน้า Program Config · ไม่มีก็ใช้ตำแหน่งใน ROUTES แทน (ลำดับเดียวกับที่หน้านั้นแสดง) */
function laRouteOrd(r){
  const rt = _laRouteOf(r);
  if(!rt) return [99, 1e9, 1e9];
  const list = (typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)) ? ROUTES : [];
  const idx = list.indexOf(rt);
  const s = (rt.sort == null || rt.sort === '') ? 1e9 : (Number(rt.sort) || 0);
  const pier = laIsLandRoute(rt) ? LAND_PIER : (rt.pier || LAND_PIER);
  return [ laPierRank(pier), s, idx < 0 ? 1e9 : idx ];
}
function laRouteOrdCmp(a, b){
  const x = laRouteOrd(a), y = laRouteOrd(b);
  return (x[0]-y[0]) || (x[1]-y[1]) || (x[2]-y[2]);
}
/* เส้นทางฝั่งเรือเท่านั้น · ใช้กรองหน้าจอที่พูดเรื่องเรือล้วน ๆ */
function laMarineRoutes(list){
  const src = list || ((typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)) ? ROUTES : []);
  return src.filter(r => !laIsLandRoute(r));
}


const DEFAULT_BOATS = [
  {id:'b1',name:'Aluminous1',type:'Catamaran',pier:'tublamu',cap:64,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'6051/0271/4',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:24.58,nt:16.72,dwt:null,loa:16.00,beam:4.60,depth:2.40,draft:null,lbp:14.00,bhp:186.50,
    licensePax:75,crew:5,fishcrew:null,totalcap:80,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2027-03-09'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2027-03-09'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2026-05-26',renewStatus:'processing'},
    ],
    log:[{id:'sl1',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b2',name:'Artemis',type:'Speedboat',pier:'tublamu',cap:65,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'6051/0199/6',callsign:'HSB7776',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:22.33,nt:15.18,dwt:null,loa:18.00,beam:4.20,depth:1.20,draft:null,lbp:16.00,bhp:186.50,
    licensePax:75,crew:5,fishcrew:null,totalcap:80,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/244 ซอยศักดิเดช 1 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมือง ฯ จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-12-17'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-12-17'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2026-05-26',renewStatus:'processing'},
      {name:'ใบอนุญาต สุรินทร์',exp:'2026-12-15'},
    ],
    log:[{id:'sl2',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b3',name:'Okeanos',type:'Speedboat',pier:'tublamu',cap:56,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'5951/0151/1',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:27.82,nt:18.92,dwt:null,loa:17.50,beam:3.85,depth:1.97,draft:null,lbp:null,bhp:186.50,
    licensePax:75,crew:4,fishcrew:null,totalcap:79,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2027-01-08'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2027-01-08'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2026-05-26',renewStatus:'processing'},
      {name:'ใบอนุญาต สุรินทร์',exp:'2026-12-15'},
    ],
    log:[{id:'sl3',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b4',name:'Irena',type:'Speedboat',pier:'tublamu',cap:56,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'6151/0060/9',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:21.22,nt:14.43,dwt:null,loa:17.50,beam:4.00,depth:1.05,draft:null,lbp:17.35,bhp:186.50,
    licensePax:70,crew:5,fishcrew:null,totalcap:75,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2027-03-09'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2027-03-09'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2027-01-15'},
    ],
    log:[{id:'sl4',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b5',name:'Andaman Ryder',type:'Speedboat',pier:'tublamu',cap:56,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'5951/0458/5',callsign:'HSB9188',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:30.28,nt:20.59,dwt:null,loa:17.66,beam:3.93,depth:2.12,draft:null,lbp:null,bhp:186.50,
    licensePax:70,crew:5,fishcrew:null,totalcap:75,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ ภูเก็ต',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-01-27'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-01-27'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2027-01-15'},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17',renewStatus:'processing'},
    ],
    log:[{id:'sl5',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b6',name:'Zeus',type:'Speedboat',pier:'tublamu',cap:40,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'5951/0127/8',callsign:'HSB7689',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:23.05,nt:15.68,dwt:null,loa:15.60,beam:3.72,depth:1.89,draft:null,lbp:null,bhp:186.50,
    licensePax:47,crew:3,fishcrew:null,totalcap:50,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-10-13'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-10-13'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2026-05-26',renewStatus:'processing'},
      {name:'ใบอนุญาต สุรินทร์',exp:'2027-01-27'},
    ],
    log:[{id:'sl6',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b7',name:'Verona',type:'Speedboat',pier:'tublamu',cap:34,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'5951/0064/6',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:18.19,nt:12.37,dwt:null,loa:14.30,beam:3.50,depth:1.70,draft:null,lbp:null,bhp:186.50,
    licensePax:45,crew:3,fishcrew:null,totalcap:48,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-10-26'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-10-26'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2027-01-15'},
      {name:'ใบอนุญาต สุรินทร์',exp:'2026-12-15'},
    ],
    log:[{id:'sl7',s:'available',from:'2026-04-01',to:null,loc:'Tub Lamu Pier',note:''}]},
  {id:'b8',name:'Tadeo',type:'Speedboat',pier:'tublamu',cap:38,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'6051/0074/6',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:15.98,nt:10.86,dwt:null,loa:14.72,beam:3.28,depth:1.52,draft:null,lbp:null,bhp:186.50,
    licensePax:47,crew:3,fishcrew:null,totalcap:50,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-12-17'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-12-17'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2027-02-24'},
      {name:'ใบอนุญาต สุรินทร์',exp:null,renewStatus:'processing'},
    ],
    log:[{id:'sl8',s:'unavailable',from:'2026-04-01',to:null,loc:'Ranong',note:'ย้ายไปปฏิบัติงานที่ Ranong'}]},
  {id:'b9',name:'Romeo',type:'Speedboat',pier:'tublamu',cap:34,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'5751/0366/6',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:18.19,nt:12.37,dwt:null,loa:14.30,beam:3.50,depth:1.70,draft:null,lbp:null,bhp:186.50,
    licensePax:45,crew:3,fishcrew:null,totalcap:48,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-10-13'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-10-13'},
      {name:'ใบอนุญาต สิมิลัน',exp:null,renewStatus:'processing'},
    ],
    log:[]},
  {id:'b10',name:'Aluminous2',type:'Catamaran',pier:'panwa',cap:44,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'6151/0073/3',callsign:'HSB7796',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:29.54,nt:20.09,dwt:null,loa:17.80,beam:4.60,depth:1.50,draft:null,lbp:null,bhp:242.45,
    licensePax:75,crew:5,fishcrew:null,totalcap:80,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ ภูเก็ต',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2025-11-18'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2025-11-18'},
      {name:'ใบอนุญาต สิมิลัน',exp:'2026-05-26',renewStatus:'processing'},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17',renewStatus:'processing'},
      {name:'ใบอนุญาต อ่าวพังงา',exp:'2025-02-11'},
    ],
    log:[{id:'sl10',s:'available',from:'2026-04-01',to:null,loc:'Visit Panwa',note:''}]},
  {id:'b11',name:'Achilles',type:'Speedboat',pier:'panwa',cap:65,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'6051/0245/5',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:22.33,nt:15.18,dwt:null,loa:18.00,beam:4.20,depth:1.20,draft:null,lbp:16.00,bhp:186.50,
    licensePax:75,crew:5,fishcrew:null,totalcap:80,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ ภูเก็ต',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2026-10-26'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2026-10-26'},
      {name:'ใบอนุญาต สิมิลัน',exp:null,renewStatus:'processing'},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17',renewStatus:'processing'},
    ],
    log:[{id:'sl11',s:'available',from:'2026-04-01',to:null,loc:'Visit Panwa',note:''}]},
  {id:'b12',name:'Hermetis',type:'Speedboat',pier:'panwa',cap:65,
    engineCount:4,use:'บรรทุกคนโดยสาร (เร็ว)',material:'อลูมิเนียม',
    reg:'6051/0244/7',callsign:'HSB7808',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:22.33,nt:15.18,dwt:null,loa:18.00,beam:4.20,depth:1.20,draft:null,lbp:16.00,bhp:186.50,
    licensePax:75,crew:5,fishcrew:null,totalcap:80,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ ภูเก็ต',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2025-11-18'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2025-11-18'},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17'},
      {name:'ใบอนุญาต อ่าวพังงา',exp:'2025-08-28'},
    ],
    log:[{id:'sl12',s:'available',from:'2026-04-01',to:null,loc:'Visit Panwa',note:''}]},
  {id:'b13',name:'Oceanus',type:'Speedboat',pier:'panwa',cap:38,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'6751/0097/8',callsign:'HSB9326',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:19.73,nt:13.41,dwt:null,loa:16.40,beam:3.60,depth:1.80,draft:null,lbp:14.40,bhp:186.50,
    licensePax:45,crew:3,fishcrew:null,totalcap:48,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ ภูเก็ต',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2027-01-08'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2027-01-08'},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17'},
      {name:'ใบอนุญาต อ่าวพังงา',exp:'2025-06-25'},
    ],
    log:[{id:'sl13',s:'available',from:'2026-04-01',to:null,loc:'Visit Panwa',note:''}]},
  {id:'b14',name:'Juliet',type:'Speedboat',pier:'panwa',cap:34,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'5751/0365/8',callsign:'',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:18.19,nt:12.37,dwt:null,loa:14.30,beam:3.50,depth:1.70,draft:null,lbp:null,bhp:186.50,
    licensePax:45,crew:3,fishcrew:null,totalcap:48,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ ภูเก็ต',ownerAddr:'9/239-240 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2025-08-18'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2025-08-18'},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17',renewStatus:'processing'},
    ],
    log:[{id:'sl14',s:'available',from:'2026-04-01',to:null,loc:'Visit Panwa',note:''}]},
  {id:'b15',name:'Rolanda',type:'Speedboat',pier:'panwa',cap:38,
    engineCount:3,use:'บรรทุกคนโดยสาร (เร็ว)',material:'ไฟเบอร์กลาส',
    reg:'5951/0442/2',callsign:'HSB7874',imo:'',year:'',homeportCity:'ภูเก็ต',
    gt:15.98,nt:10.86,dwt:null,loa:14.72,beam:3.28,depth:1.52,draft:null,lbp:null,bhp:186.50,
    licensePax:47,crew:3,fishcrew:null,totalcap:50,
    owner:'บริษัท เลิฟ ไอแลนด์ จำกัด',homeport:'ท่าการ พังงา',ownerAddr:'9/244 ถนนศักดิเดช ตำบลลาดเหนือ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต',
    docs:[
      {name:'ใบอนุญาตใช้เรือ',exp:'2025-11-18'},
      {name:'ใบสำคัญรับรองการตรวจเรือ',exp:'2025-11-18'},
      {name:'ใบอนุญาต สิมิลัน',exp:null},
      {name:'ใบอนุญาต พีพี',exp:'2025-02-17'},
    ],
    log:[{id:'sl15',s:'fixing',from:'2026-04-01',to:null,loc:'Thai Marine',note:'ซ่อมตัวเรือ'}]},
];

const LS_KEY = 'loveandaman_v2';
const DATA_VERSION = '2026o';

// ── load / save ──
function loadData(){
  try{
    const raw=localStorage.getItem(LS_KEY);
    if(raw){
      const d=JSON.parse(raw);
      // 2026-07-10 incident fix: a version-tag mismatch must NEVER reset boats/routes to DEFAULT.
      // boats/routes hold real edits synced from the cloud; a transient missing `version` scalar
      // (relational round-trip after a deploy/restart) used to reset them to seed here, then a save
      // pushed the seed over everyone's data. Always keep the loaded data; DEFAULT only when absent.
      // (A real schema migration, if ever needed, must be an explicit migration — not a blind wipe.)
      return {routes:laApplySort(d.routes||DEFAULT_ROUTES), boats:d.boats||DEFAULT_BOATS, trips:d.trips||{}};
    }
  }catch(e){}
  return {routes:DEFAULT_ROUTES, boats:DEFAULT_BOATS, trips:{}};
}

/* §edit-guard · save() เขียน routes/boats (config) + trips (operations) ปนกัน — guard ตัวเดียวไม่ได้
   จึงรับ area เป็นพารามิเตอร์: call ที่เป็น "user แก้" ส่ง area มา ('config' ตอนแก้โปรแกรม/เรือ ·
   'operations' ตอนจัด Boat Operation) → ถ้า view-only ของ area นั้น จะไม่ persist
   call ภายใน (seed · migration · โหลด) เรียก save() เปล่า → ไม่ถูก guard ทำงานตามปกติ */
function save(area){
  if(area && typeof window.laCanEditArea==='function' && !window.laCanEditArea(area)) return;
  // READ-MODIFY-WRITE: preserve fleet_* fields (managed by flSave) — do NOT clobber the whole key
  try{
    const d = JSON.parse(localStorage.getItem(LS_KEY)||'{}');
    d.version=DATA_VERSION; d.routes=ROUTES; d.boats=BOATS; d.trips=TRIPS;
    localStorage.setItem(LS_KEY, JSON.stringify(d));
  }
  catch(e){ console.warn('localStorage save failed',e); }
}

const _loaded = loadData();
let ROUTES = _loaded.routes;
let BOATS  = _loaded.boats;
let TRIPS  = _loaded.trips;

// Auto-cleanup: close any log entries with to=null (set to=from for single-day)
// EXCEPT: 'fixing' logs — keep them open (to=null is intentional for active repair)
// Available/unavailable logs CAN be auto-closed when there's a newer entry
BOATS.forEach(boat=>{
  if(!boat.log)return;
  // Sort by from ASC to find the "latest" open entry of each type
  const sorted=[...boat.log].sort((a,z)=>(a.from||'').localeCompare(z.from||''));
  // For each non-fixing entry: if there's a newer entry, close it before the next one
  sorted.forEach((e,idx)=>{
    if(e.from && !e.to){
      // FIXING entries: always keep open (to:null is intentional)
      if(e.s === 'fixing') return;
      // Available/unavailable: only close if there's a later entry to bound it
      const next = sorted.slice(idx+1).find(x => x.from && x.from > e.from);
      if(next){
        const p=next.from.split('-').map(Number);
        const d=new Date(p[0],p[1]-1,p[2]);
        d.setDate(d.getDate()-1);
        e.to = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
      }
      // If no next entry → keep open (current state extends to today)
    }
  });
});

// Seed operations (only if TRIPS is empty)
function seed(){
  // Demo trip seeder — randomly assigns trips to boats for the next ~17 days
  // DISABLED BY DEFAULT to prevent phantom data appearing in Calendar / Boat Operation
  // To re-enable: localStorage.setItem('_demo_trips_seed','1') then refresh
  if(localStorage.getItem('_demo_trips_seed') !== '1') return;
  if(Object.keys(TRIPS).length>0) return;
  const rnd=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
  for(let d=-3;d<14;d++){
    const ds=dStr(d);
    BOATS.forEach(boat=>{
      const cur=getCurStatus(boat,ds);
      if(cur.s!=='available') return;
      const rPier=ROUTES.filter(r=>r.pier===boat.pier);
      if(!rPier.length) return;
      if(Math.random()<0.25) return;
      if(!TRIPS[ds]) TRIPS[ds]={};
      const r=rPier[rnd(0,rPier.length-1)];
      const types=['early','normal','normal','normal'];
      const booked=rnd(Math.floor(boat.cap*.1),Math.floor(boat.cap*.85));
      TRIPS[ds][boat.id]={
        route:r.id,
        type:types[rnd(0,types.length-1)],
        booked:Math.min(booked,boat.cap)
      };
    });
  }
}
seed();

// ══════════════════════════════════════
// HELPERS
// ══════════════════════════════════════
/* ══ §mjDue (2026-11-19) · owner: "อันไหนที่กำหนดเสร็จ ก็ต้องยึดตามกำหนด · อันไหนยังไม่กำหนด ก็แบบเดิม" ══════════
   เคส Aluminous1 · MJ-361 ตั้งกำหนดเสร็จ 20 พ.ย. แต่กด Start แล้วระบบเขียนแถวซ่อมแบบไม่มีวันจบ
   และชั้นใบงาน (boatJobBlock) ก็กันไปจนกว่าจะปิดใบ · ปฏิทินเลยระบายซ่อมยาวถึงสิ้นปี
   ตอนนี้ · ใบที่กำลังทำ และมีกำหนดเสร็จ → กันเรือถึงวันกำหนดเสร็จเท่านั้น
            เลยกำหนดแล้วยังไม่ปิดใบ → กันต่อถึง "วันนี้" (ขยับตามวัน) เรือที่ยังซ่อมอยู่จะไม่หลุดไปว่างเอง
            ใบที่ไม่มีกำหนดเสร็จ → เหมือนเดิมทุกอย่าง (กันจนกว่าจะปิดใบ)
   คิดตอนอ่านอย่างเดียว · ไม่แก้แถวในตารางสถานะ และไม่แก้ใบงาน */
function laJobDueEnd(m){
  var d=String((m&&m.dueDate)||'').slice(0,10);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)) return '';
  var t=(typeof TODAY_STR!=='undefined')?String(TODAY_STR):'';
  return (t && d<t) ? t : d;
}
function laJobOverdue(m){ var d=String((m&&m.dueDate)||'').slice(0,10); return !!(m && m.status==='inprogress' && /^\d{4}-\d{2}-\d{2}$/.test(d) && typeof TODAY_STR!=='undefined' && d<String(TODAY_STR)); }
/* แถวสถานะที่มาจากใบซ่อม (note "Maintenance Job MJ-xxx" หรือ id sl_sync_<job id>) ยังไม่มีวันจบ และใบยังทำอยู่ → วันสุดท้ายที่นับ · ไม่เข้าเงื่อนไข = '' */
function laRowDueEnd(e){
  try{
    if(!e || (e.s||'available')==='available') return '';   /* §mjDueRow · แถวที่มีวันจบก็ถามได้ · คนเรียกเอาวันที่มาก่อน */
    if(typeof FL_MAINT==='undefined' || !Array.isArray(FL_MAINT)) return '';
    var mm=/Maintenance Job (MJ-\d+)/.exec(String(e.note||'')), no=mm?mm[1]:'', id=String(e.id||'');
    if(!no && id.indexOf('sl_sync_')!==0) return '';
    var jid=id.indexOf('sl_sync_')===0?id.slice(8).replace(/-\d+$/,''):'';
    var m=null;
    for(var i=0;i<FL_MAINT.length;i++){ var x=FL_MAINT[i]; if(x && ((no && x.no===no) || (jid && x.id===jid))){ m=x; break; } }
    if(!m || m.status!=='inprogress') return '';
    return laJobDueEnd(m);
  }catch(_){ return ''; }
}
function getStoredStatus(boat,ds){
  // §flBoatPersist · วันที่มีผลเท่ากัน ให้ entry ที่บันทึกทีหลังชนะ (ถือเป็นการแก้ไขล่าสุด)
  //   เดิมเรียงด้วย from อย่างเดียว · เสมอกันแล้ว sort คงลำดับเดิม → ของเก่าชนะ
  //   เคสจริง: เริ่มซ่อมวันนี้ แล้วเปลี่ยนเป็น Available วันเดียวกัน จะยังขึ้น Fixing
  const sorted=(boat.log||[]).map((e,i)=>({e,i}))
    .sort((a,b)=> b.e.from.localeCompare(a.e.from) || (b.i-a.i))
    .map(x=>x.e);
  /* §mjDue · แถวซ่อมที่ยังไม่มีวันจบ แต่ใบงานของมันตั้งกำหนดเสร็จไว้ → นับถึงวันกำหนดเสร็จ (ดู laJobDueEnd) */
  /* §mjDueRow (2026-11-26) · แถวซ่อมที่ระบบปิดวันจบให้เอง (วันก่อนแถว "พร้อม" ที่วางล่วงหน้า · §bsFuture) เคยไม่ขยับตาม Due
     เคสจริง MJ-412 Tadeo · Due 27 พ.ย. แต่แถว Fixing จบ 31 ธ.ค. → เรือขึ้นซ่อมทั้งเดือน ธ.ค.
     ตอนนี้แถวของใบซ่อมที่ยังทำอยู่ จบที่วันที่มาก่อนระหว่างวันจบของแถว กับ Due ของใบ */
  const hit=sorted.find(e=>{ if(e.from>ds) return false; if(e.to && e.to<ds) return false; const cap=laRowDueEnd(e); return !cap || cap>=ds; });
  if(hit) return hit;
  /* ══ §chWin · "ไม่มีรายการคลุมวันนั้น" แปลไม่เหมือนกันระหว่างเรือสองแบบ ═════════
     log สถานะถูกออกแบบเป็น "รายการข้อยกเว้น" ไม่ใช่ "ปฏิทินว่าเรือมีอยู่วันไหน"

     เรือบริษัท · เรือมีอยู่ตลอด · สิ่งที่ใส่ใน log คือวันที่ผิดปกติ (ซ่อม/ไม่พร้อม)
       วันที่ไม่ได้ใส่ = ปกติ → ตั้งต้นเป็น available ถูกแล้ว

     เรือเช่า · เรือไม่ได้มีอยู่ตลอด · สิ่งที่ใส่ใน log คือ "วันที่เรามีเรือ"
       วันที่ไม่ได้ใส่ = ไม่มีเรือ → ตั้งต้นเป็น available คือคำตอบที่ผิด
       เคสจริง: LKC66 เช่ามาวันเดียว (4 ก.ย.) แต่โผล่ให้เลือกในหน้าจัดเรือทุกวันตลอดไป
       เพราะทุกวันที่ไม่ใช่ 4 ก.ย. หา entry ไม่เจอ แล้วตกมาที่ค่าตั้งต้นนี้

     ไม่แตะเรือบริษัท 15 ลำ · ของเดิมยังตั้งต้นเป็น available เหมือนเดิมทุกประการ */
  if(String(boat&&boat.ownership||'')==='charter')
    return {s:'unavailable', loc:'-', noCharter:true};
  return {s:'available',loc:'-'};
}
function getBoat(id){return BOATS.find(b=>b.id===id);}
/* ══ §flAud (2026-11-11) · ใครสร้าง/แก้เรือและแถวสถานะ · เก็บใน fl_audit (ไม่แตะตาราง boats) ══════════ */
function flAudWho(){ try{ const m=window.LA_ME||{}; return String(m.name||m.username||'').trim()||'?'; }catch(_){ return '?'; } }
function flAudGet(){ try{ const d=(typeof laBlob==='function')?laBlob():JSON.parse(localStorage.getItem(LS_KEY)||'{}'); const v=d.fl_audit; return (typeof v==='string')?(JSON.parse(v)||{}):(v&&typeof v==='object'?v:{}); }catch(_){ return {}; } }
function flAudMark(ids, kind){   /* kind 'c' = สร้าง · 'u' = แก้ */
  try{
    if(typeof laBlob!=='function' || typeof laBlobSave!=='function') return;
    const d=laBlob(); let a={}; try{ a=(typeof d.fl_audit==='string')?(JSON.parse(d.fl_audit)||{}):{}; }catch(_){ a={}; }
    const w=flAudWho(), now=new Date().toISOString();
    (ids||[]).filter(Boolean).forEach(id=>{ const e=Object.assign({}, a[id]||{});
      if(kind==='c' && !e.cb){ e.cb=w; e.ca=now; } else { e.ub=w; e.ua=now; }
      a[id]=e; });
    d.fl_audit=JSON.stringify(a); laBlobSave();
  }catch(e){ console.warn('flAud', e); }
}
function flAudFmt(iso){ try{ const x=new Date(iso); return x.getDate()+' '+['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'][x.getMonth()]+' '+String(x.getHours()).padStart(2,'0')+':'+String(x.getMinutes()).padStart(2,'0'); }catch(_){ return ''; } }
function flAudEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
/* หัวเรือ · " · สร้างโดย X 11 พ.ย. 08:23 · แก้ล่าสุด Y …" · ไม่มีบันทึก (เรือก่อนมีระบบนี้) = ไม่ขึ้นอะไร */
function flAudBoatTxt(id){ const e=flAudGet()[id]; if(!e) return '';
  return (e.cb?(' · สร้างโดย <b>'+flAudEsc(e.cb)+'</b> '+flAudFmt(e.ca)):'')+(e.ub?(' · แก้ล่าสุด '+flAudEsc(e.ub)+' '+flAudFmt(e.ua)):''); }
function flAudLine(id){ const e=flAudGet()[id]; if(!e) return '';
  return '<div style="font-size:10.5px;color:#8A93A0;margin-top:2px">'+(e.cb?('บันทึกโดย '+flAudEsc(e.cb)+' · '+flAudFmt(e.ca)):'')+(e.ub?((e.cb?' · ':'')+'แก้โดย '+flAudEsc(e.ub)+' · '+flAudFmt(e.ua)):'')+'</div>'; }

/* ══ §boatEff · สถานะเรือ = อ่านสด ไม่ใช่ค่าที่เขียนค้างไว้ ═══════════════════
   ของเดิม สถานะเรือกับใบงานซ่อมเป็นข้อมูลคนละชุดที่ไม่ผูกกันเลย
   ตารางสถานะ (boat.log) เป็นตัวตัดสินคนเดียว ใครไปตั้งเป็น available ทั้งที่งานยังค้าง
   ระบบก็เชื่อทันที เรือที่ยังอยู่ในอู่จึงโผล่กลับเข้าตารางวิ่งได้แบบเงียบ ๆ
   เคสจริง · Okeanos ถูกตั้ง available 3 ก.ย. ทั้งที่ MJ-058 + PRJ-015 ยัง inprogress

   ตรรกะ "ปิดงานนี้แล้วยังมีงานอื่นค้าง ให้คงสถานะไว้" มีอยู่แล้วใน flMaintClose
   แต่มันทำงานแค่วินาทีที่กดปิด แล้วเขียนผลเป็นแถวนิ่ง ๆ · หลังจากนั้นไม่มีใครคิดใหม่
   ของใหม่จึงไม่เขียนทับ แต่คิดสดทุกครั้งที่อ่าน จาก 2 ชั้นแล้วเอาอันที่เข้มกว่า

     ชั้นคน  · boat.log ตามเดิม — พักตามฤดูกาล · เรือเช่า · ปลดระวาง · ท่า
               (ของพวกนี้ใบงานไม่รู้เรื่อง ต้องให้คนตั้งอยู่ดี)
     ชั้นงาน · คำนวณสดจาก MJ + PRJ ที่ยังเปิด และตัวใบงานเองระบุว่าเรือวิ่งไม่ได้

   ไม่แตะ getCurStatus เดิม (ถูกเรียก 69 จุดทั่วแอป) — ตัวนี้ห่อไว้อีกชั้น สลับทีละจุดได้ */
var _BOAT_RANK={available:0, fixing:1, unavailable:2, retired:3};
function _boatRank(x){ var v=_BOAT_RANK[x]; return (v==null)?0:v; }
/* งานที่ยังกันเรืออยู่ ณ วันที่ถาม · คืนสถานะที่เข้มที่สุด + รายการใบงาน */
/* §boatPlanAhead3 · ป้ายที่ใช้ทำเครื่องหมายว่าแถวนี้คือการวางเรือล่วงหน้า
   เก็บไว้ใน note เพราะฟิลด์ใหม่ไม่รอดชั้น sync (ดูหัวไฟล์แพตช์)
   note รอดแน่ · ของจริงบนเซิร์ฟเวอร์มีข้อความนี้พร้อมเลขใบครบอยู่แล้ว */
var LA_PLAN_MARK='วางล่วงหน้าทั้งที่ยังมีงานค้าง · ';
function laRowPlanJobs(row){
  if(!row) return null;
  if(Array.isArray(row.ovrJobs) && row.ovrJobs.length) return row.ovrJobs;   // ทางลัด ถ้าฟิลด์รอด
  var n=String(row.note||''); var i=n.indexOf(LA_PLAN_MARK);
  if(i<0) return null;
  var out=[];
  n.slice(i+LA_PLAN_MARK.length).split(' · ').forEach(function(t){
    t=String(t||'').trim();
    if(/^[A-Za-z]{2,6}-\d+$/.test(t)) out.push(t);   // MJ-038 · PRJ-014 · หยุดเมื่อเจอข้อความอื่น
  });
  return out.length?out:null;
}
/* ══ §planKeep (2026-10-10) · แถวที่ระบบเขียนเอง ห้ามลบแถวที่คนวางไว้ในอนาคต ═══════════
   เคสจริง · Okeanos · PRJ-015 ยังเปิด · คนตั้ง "พร้อมใช้" ล่วงหน้าผ่าน dialog §boatPlanAhead
   เพราะคาดว่างานจะเสร็จทัน จะได้เปิดที่นั่งขาย · แล้วพอปิด MJ-118 เรือกลับไป Unavailable
   สาเหตุ · flMaintClose / เริ่มงาน / self-heal เขียนแถว to:null แล้วเรียก autoClosePrevLog(b,วันนี้)
   ซึ่ง "ลบทุกแถวที่เริ่มตั้งแต่วันนี้เป็นต้นไป" (Case B) · แถววางล่วงหน้าจึงหายพร้อมเครื่องหมาย
   พอเครื่องหมายหาย boatJobBlock ก็ไม่ยกเว้น PRJ-015 อีก · เรือเลยถูกกันเหมือนไม่เคยวางแผน
   กติกาใหม่ · แถวที่ระบบเขียนเอง จบก่อนแถวถัดไปที่คนวางไว้หนึ่งวัน · แถวของคนอยู่ครบ */
function laDayBefore(ds){
  var p=String(ds||'').split('-').map(Number); if(p.length<3||!p[0]) return ds;
  var d=new Date(p[0],p[1]-1,p[2]); d.setDate(d.getDate()-1);
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
}
function laNextRowFrom(b, from){
  var n=null; ((b&&b.log)||[]).forEach(function(e){ if(e&&e.from&&e.from>from&&(!n||e.from<n)) n=e.from; });
  return n;
}
/* ปิดแถวเก่าเหมือน autoClosePrevLog(b,from) แต่ยกแถวอนาคตออกไปก่อนแล้วใส่คืน
   คืนค่า to ที่แถวใหม่ของระบบควรใช้ (วันก่อนแถวอนาคตแถวแรก · ไม่มี = null) */
function laAutoCloseKeepFuture(b, from){
  if(!b||!Array.isArray(b.log)) return null;
  var keep=b.log.filter(function(e){ return e&&e.from&&e.from>from; });
  if(keep.length) b.log=b.log.filter(function(e){ return keep.indexOf(e)<0; });
  if(typeof autoClosePrevLog==='function') autoClosePrevLog(b, from);
  if(keep.length){ keep.forEach(function(e){ b.log.push(e); }); return laDayBefore(keep.map(function(e){ return e.from; }).sort()[0]); }
  return null;
}
/* แถวที่คนวางล่วงหน้าไว้คลุมวันนี้ · ระบบไม่ควรเขียนทับ */
function laPlanRowAt(b, ds){
  var r=(b&&typeof getStoredStatus==='function')?getStoredStatus(b, ds):null;
  return (r && (r.s||'available')==='available' && laRowPlanJobs(r)) ? r : null;
}
/* raw = อ่านใบงานดิบ ไม่สนการวางล่วงหน้าที่เคยกดยืนยันไว้
   ใช้ตอนจะถามคนว่า "ยังมีใบค้างอยู่นะ จะวางล่วงหน้าไหม" เท่านั้น
   ถ้าจุดนั้นอ่านแบบปกติ มันจะเห็นการวางล่วงหน้าของตัวเองแล้วนึกว่าไม่มีใบค้าง
   dialog ไม่เด้ง แล้วการวางล่วงหน้าจะถูกล้างทิ้งตอนบันทึกซ้ำ (§boatPlanAhead2) */
function boatJobBlock(boatId, ds, raw){
  ds = ds || TODAY_STR;
  var out={s:'available', jobs:[]};
  if(!boatId) return out;
  /* §boatPlanAhead · "วางเรือล่วงหน้าให้รับงานได้"
     ใบที่เปิดอยู่วันนี้ ไม่ได้บอกอะไรเกี่ยวกับวันที่อีกห้าสัปดาห์ข้างหน้า
     แต่ใบที่ไม่มีวันจบ กันไปทุกวันในอนาคตแบบไม่มีที่สิ้นสุด
     ถ้าคนกดยืนยันผ่าน dialog เตือนไปแล้วว่ารู้ว่ามีใบค้าง และวางแผนไว้ว่า
     วันนั้นเรือกลับมาแล้ว · ให้การยืนยันนั้นมีผลกับใบที่ระบุไว้ ในช่วงวันของแถวนั้น
     ใบที่เปิดทีหลัง ไม่อยู่ในรายการ จึงยังกันเต็มตามเดิม */
  var _ovr=null;
  if(!raw) try{
    var _bo=(typeof BOATS!=='undefined'&&Array.isArray(BOATS))
            ? BOATS.filter(function(x){ return x && x.id===boatId; })[0] : null;
    var _row=(_bo && typeof getStoredStatus==='function') ? getStoredStatus(_bo, ds) : null;
    if(_row && (_row.s||'available')==='available') _ovr=laRowPlanJobs(_row);   // §boatPlanAhead3
  }catch(_e0){}
  var _skip=function(no){ return !!(_ovr && no && _ovr.indexOf(no)>=0); };
  var _mjPendCut=(function(){ try{ var d=new Date(String(TODAY_STR)+'T12:00:00'); d.setDate(d.getDate()-3);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }catch(_){ return ''; } })();   /* §mjPlanBlock */
  /* ใบซ่อม · เฉพาะใบที่ยังทำอยู่ และใบนั้นระบุเองว่าเรือวิ่งไม่ได้
     setFixing:false / boatStatus:'available' = งานที่ทำขนานกับการวิ่ง (เช่นสลับเครื่อง) ไม่กันเรือ */
  try{
    if(typeof FL_MAINT!=='undefined' && Array.isArray(FL_MAINT)){
      FL_MAINT.forEach(function(m){
        /* §mjPlanBlock (2026-11-16) · owner: "ถ้าวางไว้แล้ว เรือก็ควรขึ้น Status ตามนั้นไหม"
           ใบที่สร้างไว้ล่วงหน้า ยังไม่กด Start (pending) แต่มีวันเริ่ม และตั้งเรือเป็น Fixing / Unavailable
           → กันเรือตั้งแต่วันเริ่ม ถึงวัน Due (ไม่มี Due = จนกว่าจะกด Start หรือปิดใบ)
           ใบรอเริ่มที่เลยวันเริ่มมาเกิน 3 วันแล้วยังไม่มีใครกด Start = ค้าง ไม่กันเรือ
           (MJ-174 รอเริ่มตั้งแต่ 18 ต.ค. · เรือวิ่งอยู่ ไม่ควรถูกกันย้อนหลัง)
           กด Start แล้วใบเป็น inprogress · กติกาเดิมด้านล่างรับช่วงต่อ */
        if(m && m.boatId===boatId && m.status==='pending'){
          var _sd=String(m.startDate||'');
          if(!_sd || _sd>ds) return;
          if(m.dueDate && ds>String(m.dueDate)) return;
          if(_sd<_mjPendCut) return;
          if(m.setFixing===false) return;
          var _pt=m.boatStatus||'fixing';
          if(_pt==='available') return;
          if(_skip(m.no)) return;
          if(_boatRank(_pt)>_boatRank(out.s)) out.s=_pt;
          out.jobs.push({no:m.no||'MJ', t:_pt, kind:'mj', r:m.boatStatusReason||'', plan:true});
          return;
        }
        if(!m || m.boatId!==boatId || m.status!=='inprogress') return;
        if(m.setFixing===false) return;
        var t=m.boatStatus||'fixing';
        if(t==='available') return;
        if((m.startDate||'')>ds) return;            // ใบที่ยังไม่ถึงวันเริ่ม ไม่กันวันนี้
        var _de=laJobDueEnd(m); if(_de && ds>_de) return;   // §mjDue · มีกำหนดเสร็จ = กันถึงวันนั้น (เลยกำหนด = ถึงวันนี้)
        if(_skip(m.no)) return;                     // §boatPlanAhead · วางแผนล่วงหน้าไว้แล้ว
        if(_boatRank(t)>_boatRank(out.s)) out.s=t;
        out.jobs.push({no:m.no||'MJ', t:t, kind:'mj', r:m.boatStatusReason||'', due:String(m.dueDate||''), od:laJobOverdue(m)});
      });
    }
  }catch(_e){}
  /* โปรเจกต์ · ของเดิมมองไม่เห็นเลยสักจุด ทั้งที่ Drydock/Overhaul คือตัวที่กันเรือจริง
     awaiting_bill ไม่นับ — งานจบหน้างานแล้ว เหลือแต่บิล เรือกลับไปวิ่งได้ */
  try{
    if(typeof FL_PROJECTS!=='undefined' && Array.isArray(FL_PROJECTS)){
      /* §boatJobRule · ใบงานที่ยังเปิดอยู่ กันเรือเสมอ
         ไม่ว่าตารางสถานะเรือจะถูกตั้งไว้ว่าอะไร · สองชั้นนี้ทำงานแยกกัน
           ตารางสถานะ · ตั้งล่วงหน้าไว้วางแผน/เปิดที่นั่ง
           ใบงาน      · งานจริงที่ยังทำอยู่ · ปิดหมดเมื่อไหร่เรือถึงกลับมา
         เคยลองให้ตารางสถานะชนะ (§boatLogWins) แล้วผิด · ถอนออกแล้ว
         เคสที่ฟ้อง · Okeanos ปิด MJ-058 "Annual Drydog" ไป log เขียน available ให้
         แต่ PRJ-015 ใบแม่ของงานเดียวกันยังเปิดค้าง · ถ้าปล่อยตาม log
         เรือจะกลับมารับแขกทั้งที่ใบเข้าอู่ยังไม่ปิด
         ทางออกที่ถูกคือไปปิดใบงาน · ปิดแล้ว flMaintClose คืนสถานะให้เอง
         และยังเช็คต่อว่ามีใบอื่นค้างอีกไหม ถ้ามีก็คงไม่พร้อมไว้จนกว่าจะปิดหมด */
      FL_PROJECTS.forEach(function(p){
        if(!p || p.boatId!==boatId) return;
        if(p.status!=='inprogress' && p.status!=='on_hold') return;
        var from=p.actualFrom||p.planFrom||'';
        if(from && from>ds) return;                 // ยังไม่ถึงวันเริ่ม · ไม่กันวันนี้
        if(_skip(p.no)) return;                     // §boatPlanAhead · วางแผนล่วงหน้าไว้แล้ว
        if(_boatRank('unavailable')>_boatRank(out.s)) out.s='unavailable';
        var pr=(p.type==='drydock')?'dry_dock':(p.type==='overhaul')?'overhaul':'';
        out.jobs.push({no:p.no||'PRJ', t:'unavailable', kind:'prj', r:pr});
      });
    }
  }catch(_e){}
  /* เหตุผลของใบที่เป็นตัวกำหนดสถานะ · ใช้ตอนปิดงานแล้วต้อง carry สถานะต่อ */
  var _pick=out.jobs.filter(function(j){ return j.t===out.s; })[0];
  out.reason=_pick?(_pick.r||''):'';
  out.nos=out.jobs.map(function(j){ return j.no; }).join(' · ');
  return out;
}
/* สถานะจริงของเรือ · getCurStatus + ชั้นงาน เอาอันที่เข้มกว่า
   ไม่มีงานค้าง = คืนของเดิมทั้งดุ้น (พฤติกรรมเท่าเดิมเป๊ะ)
   งานเข้มกว่า  = คืนสำเนาที่แก้ .s แล้ว + ติด jobBlock บอกว่าเพราะใบไหน */
/* §boatEff3 · ทั้งแอปอ่านสถานะเรือจากที่เดียว
   เฟส 1–2 สลับทีละจุด แต่ getCurStatus ถูกเรียก 60 กว่าจุดทั่วแอป
   ไล่แก้ทีละจุดแปลว่า พลาดจุดเดียวก็กลับไปเป็นบั๊กเดิม
   และจุดที่เขียนเพิ่มในอนาคตจะผิดโดยปริยาย จึงกลับด้านให้ของถูกเป็นค่าตั้งต้น
     getStoredStatus · ค่าดิบที่เก็บในตาราง ใช้เฉพาะตอนแก้/เทียบก่อนเขียนแถวใหม่
     getCurStatus    · คิดสดจากใบงานด้วย · ทุกจุดที่ถามว่า "เรือวิ่งได้ไหม" ใช้ตัวนี้ */
function getCurStatus(boat, ds){ return boatEffStatus(boat, ds); }
function boatEffStatus(boat, ds){
  var base=getStoredStatus(boat, ds);
  if(!boat || boat.retired) return base;
  var blk=boatJobBlock(boat.id, ds||TODAY_STR);
  if(!blk.jobs.length) return base;
  var bs=(base&&base.s)||'available';
  /* ชั้นงานตัดสินแค่ "ว่าง / ไม่ว่าง" เท่านั้น · ไม่ไปจัดอันดับทับคำอธิบายของคน
     ถ้าตารางระบุ fixing อยู่แล้ว ก็ให้เป็น fixing ต่อ ไม่ต้องดันขึ้นเป็น unavailable
     ทั้งคู่แปลว่าเรือออกไม่ได้เหมือนกัน แต่ fixing บอกละเอียดกว่าว่าติดอะไรอยู่
     (ถ้าไม่กันตรงนี้ เรือ 8 ลำที่สถานะถูกต้องอยู่แล้วจะโดนเปลี่ยนป้ายทิ้งโดยไม่จำเป็น) */
  if(_boatRank(bs)>0) return base;                   // ชั้นคนกันเรือไว้แล้ว ไม่ต้องแทรก
  if(_boatRank(blk.s)<=0) return base;
  /* สำเนา · base คือ object จริงใน boat.log ห้ามแก้ทับ */
  var r={}; for(var k in base) r[k]=base[k];
  r.s=blk.s; r.baseS=bs; r.jobBlock=blk.jobs;
  r.jobBlockNos=blk.jobs.map(function(j){ return j.no; }).join(' · ');
  return r;
}

// ── Boat color palette ── consistent visual identity across views
// 16 distinct, accessible colors (good contrast on white + light backgrounds)
const BOAT_COLORS = {
  b1:  {bg:'#E6F1FB', text:'#185FA5', soft:'#F0F7FC'},  // Aluminous1   — ocean blue
  b2:  {bg:'#E6F4ED', text:'#0F6E56', soft:'#F0F9F4'},  // Artemis      — sea green
  b3:  {bg:'#FAEEDA', text:'#854F0B', soft:'#FDF6E9'},  // Asher        — sand amber
  b4:  {bg:'#F0E6FB', text:'#5B3FA5', soft:'#F7F2FC'},  // Atlas        — violet
  b5:  {bg:'#FBE9E9', text:'#A32D2D', soft:'#FCF1F1'},  // Aurora       — coral red
  b6:  {bg:'#E1F0F5', text:'#0E5E73', soft:'#EDF6F9'},  // Zeus         — teal
  b7:  {bg:'#F5E6F0', text:'#7B2D63', soft:'#F9EFF5'},  // Verona       — wine plum
  b8:  {bg:'#FFF0E0', text:'#A04E0F', soft:'#FFF7EE'},  // Tadeo        — burnt orange
  b9:  {bg:'#E8F5E1', text:'#3E6E1E', soft:'#F0F9EB'},  // (b9)         — olive green
  b10: {bg:'#E0EAF7', text:'#2D4A8C', soft:'#EBF1F9'},  // Aluminous2   — navy blue
  b11: {bg:'#FCEEEC', text:'#A8331B', soft:'#FDF4F2'},  // (b11)        — rust
  b12: {bg:'#EAE4F7', text:'#4D3989', soft:'#F2EEF9'},  // (b12)        — indigo
  b13: {bg:'#FCEAF3', text:'#A82E73', soft:'#FDF1F7'},  // (b13)        — magenta
  b14: {bg:'#FFEAE0', text:'#B5471F', soft:'#FFF2EB'},  // Juliet       — terra cotta
  b15: {bg:'#E5F0E1', text:'#3F6E2D', soft:'#EDF5EA'},  // (b15)        — forest
  b16: {bg:'#F5EBD9', text:'#7B5C1E', soft:'#FAF3E5'},  // (b16)        — gold
};
function _hexToRgb(h){ if(!h) return null; h=String(h).trim().replace('#',''); if(h.length===3) h=h.split('').map(x=>x+x).join(''); if(h.length!==6) return null; const n=parseInt(h,16); if(isNaN(n)) return null; return {r:(n>>16)&255,g:(n>>8)&255,b:n&255}; }
// §boatInk · ความสว่างสัมพัทธ์ + อัตราส่วนความต่าง (สูตรมาตรฐาน WCAG)
function _relLum(c){ const f=v=>{ v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); }
function _cRatio(a,b){ const la=_relLum(a), lb=_relLum(b); return (Math.max(la,lb)+0.05)/(Math.min(la,lb)+0.05); }
function _boatColorFromHex(hex){
  const c=_hexToRgb(hex);
  if(!c) return {bg:'#F4F2EE', text:'#666', soft:'#F8F6F2', raw:'#666'};
  const mixO=a=>({ r:Math.round(c.r*a+255*(1-a)), g:Math.round(c.g*a+255*(1-a)), b:Math.round(c.b*a+255*(1-a)) });
  const css=o=>`rgb(${o.r},${o.g},${o.b})`;
  const bgO=mixO(0.15), softO=mixO(0.06);
  /* §boatInk · ไล่เข้มลงจนอ่านออกบนพื้นของตัวเอง · สีเข้มอยู่แล้วจะไม่เข้าลูปเลย
     ต้องอ่านออกทั้งบนพื้นอ่อน (ป้ายปกติ) และเป็นพื้นตัวเองคู่กับตัวหนังสือขาว (ตอนถูกเลือก) */
  let ink={r:c.r, g:c.g, b:c.b}, n=0;
  while(n<40 && (_cRatio(ink,bgO)<4.5 || _cRatio(ink,{r:255,g:255,b:255})<4.5)){
    ink={ r:Math.round(ink.r*0.92), g:Math.round(ink.g*0.92), b:Math.round(ink.b*0.92) }; n++;
  }
  /* §boatFill (2026-10-13) · owner "เรากดเปลี่ยนสีใน Boat Status แล้วเหมือนไม่เปลี่ยน"
     text ไล่เข้มจนผ่าน 4.5:1 ทั้งบนพื้นอ่อนและกับตัวหนังสือขาว · สีสด/สีอ่อน (ส้ม เหลือง ฟ้าอ่อน) เลยกลายเป็นน้ำตาล/กรมท่า
     ดูแล้วเหมือนสีไม่เปลี่ยน · fill = สีสำหรับ "พื้น" ของวงชื่อเรือ/แถบ · ไล่เข้มแค่พอให้ตัวอักษรขาวตัวหนาอ่านได้ (3:1)
     สีที่เลือกจึงยังเป็นสีนั้น · text เดิมยังอยู่สำหรับตัวหนังสือเล็กบนพื้นอ่อน */
  let fill={r:c.r, g:c.g, b:c.b}, m=0;
  while(m<40 && _cRatio(fill,{r:255,g:255,b:255})<3){
    fill={ r:Math.round(fill.r*0.94), g:Math.round(fill.g*0.94), b:Math.round(fill.b*0.94) }; m++;
  }
  return {bg:css(bgO), text:css(ink), soft:css(softO), raw:hex, fill:css(fill)};
}
// §per-boat identity colour · editable override (b.color hex) → falls back to the baked BOAT_COLORS, then generic grey · single source used by Boat Asset, Boat Status, By-trip, n8n canvas, job rows
function getBoatColor(boatId){
  const b=(typeof BOATS!=='undefined'&&Array.isArray(BOATS))?BOATS.find(x=>x&&x.id===boatId):null;
  if(b && b.color) return _boatColorFromHex(b.color);
  return BOAT_COLORS[boatId] || {bg:'#F4F2EE', text:'#666', soft:'#F8F6F2'};
}
function getRoute(id){return ROUTES.find(r=>r.id===id);}
function fcClass(pct){return pct>=95?'fb-red':pct>=65?'fb-amber':'fb-green';}
function freeClass(pct){return pct>=95?'full':pct>=70?'warn':'ok';}
function freeColor(pct){return pct>=95?'var(--red)':pct>=70?'#7a4a00':'var(--green-dark)';}
function fillColor(pct){return pct>=85?'var(--red)':pct>=60?'var(--amber)':'var(--green)';}

// ══════════════════════════════════════
// NAVIGATION
// ══════════════════════════════════════
// §Per-user sidebar personalization — accent colour + collapsible groups · stored in
// localStorage keyed by username (per-device, no backend) · only the logged-in user sees theirs.
function laSbUser(){ return (window.LA_ME && (LA_ME.username||LA_ME.name)) || 'guest'; }
/* ══ §sbColorGone (2026-09-25) · แถบเลือกสีแท็บถูกตัดออก ═══════════════════
   ที่มา · ผู้ใช้แจ้งเอง · "ตัดแถบเลือกสีออกได้เลย เหมือนตอนนี้ไม่มีผลแล้ว" — จริง
   ของเดิมยัด <style> ว่า .sidebar .nav-item.active{background:<สี> !important}
   แต่สกินอัตลักษณ์องค์กร (§sbPill) ใส่กฎที่เจาะจงกว่าไว้ทับ
     html[data-sb-pill="cyan"] .sidebar .nav-item.active{background:var(--ci-cyan)!important}
   ความเจาะจง (0,4,1) ชนะ (0,3,0) ไม่ว่าจะมาก่อนมาหลัง · กดสีไหนก็ไม่ขยับ
   (วัดแล้ว · กด #D4537E พื้นเมนูที่เปิดอยู่ยังเป็น rgb(0,188,223) เหมือนเดิม)
   ตัวที่ใช้เลือกหน้าตาเมนูตอนนี้คือปุ่มทรงพิล cyan/navy ข้างปุ่มธีมบนหัวแถบ
   คีย์ la_sbcolor_<user> ที่เคยเก็บไว้ปล่อยค้างไว้เฉย ๆ ไม่มีใครอ่านแล้ว
   ไม่ไล่ลบ เพราะเป็นของในเครื่องผู้ใช้และลบทิ้งเงียบ ๆ ไม่ใช่เรื่องที่ควรทำเอง */
/* ══ §i18n (2026-09-25) · ปุ่มสลับภาษา ไทย / อังกฤษ ═══════════════════════════
   ที่มา · ผู้ใช้ขอ · คนที่ต้องใช้อังกฤษคือฝั่ง Sales
   วัดหน้าจริงแล้ว · หน้ากลุ่ม Sales เป็นอังกฤษอยู่เกือบหมด เหลือไทยหน้าละไม่กี่คำ
   รอบนี้จึงวางโครงให้ครบก่อน แล้วค่อยไล่ห่อข้อความทีละหน้า

   กติกาที่เลือก · ห่อด้วยข้อความไทยต้นฉบับเป็นกุญแจ  laT('บันทึก') → 'Save'
     - ไม่ต้องคิดชื่อคีย์ใหม่ให้ 12,000 ข้อความ · diff เล็ก อ่านโค้ดแล้วยังรู้เรื่อง
     - ไม่มีคำแปล = คืนไทยเหมือนเดิม · ห่อผิดที่ก็ไม่พัง แค่ไม่แปล
     - คำไทยคำเดียวกันแต่คนละความหมาย ใส่บริบทได้  laT('ว่าง','seat')
   ⚠ แปลได้แค่ "เปลือกโปรแกรม" · ชื่อลูกค้า โรงแรม โซนรับ หมายเหตุที่พนักงานพิมพ์
     เป็นข้อมูลในฐานข้อมูล ห้ามเอามาห่อ ไม่งั้นข้อมูลจริงจะเพี้ยนตามภาษาที่เลือก */
function laLangGet(){
  try{ return localStorage.getItem('la_lang_'+laSbUser())==='en' ? 'en' : 'th'; }
  catch(e){ return 'th'; }
}
function laLangSet(l){
  try{ localStorage.setItem('la_lang_'+laSbUser(), l==='en'?'en':'th'); }catch(e){}
}
function laT(th, ctx){
  if(laLangGet()!=='en') return th;
  var s=String(th==null?'':th);
  if(ctx){ var c=LA_T_EN[ctx+'|'+s]; if(c!=null) return c; }
  var v=LA_T_EN[s];
  return (v==null) ? th : v;
}
/* ชื่อเมนูซ้าย · เมนูเป็น HTML คงที่ในไฟล์ ไม่ได้วาดด้วย JS จึงสลับที่ตัว DOM
   เก็บไทยต้นฉบับไว้ใน dataset ครั้งแรก · สลับกลับได้โดยไม่ต้องมีพจนานุกรมย้อนกลับ */
function laLangApplyNav(){
  var en=(laLangGet()==='en');
  document.querySelectorAll('.sidebar .nav-item[data-view]').forEach(function(el){
    /* ป้ายชื่อคือ text node ตัวสุดท้ายที่มีตัวอักษร · ตัวแรกเป็น <svg> ไอคอน */
    var node=null;
    for(var i=el.childNodes.length-1;i>=0;i--){
      var n=el.childNodes[i];
      if(n.nodeType===3 && String(n.nodeValue||'').trim()){ node=n; break; }
    }
    if(!node) return;
    if(!el.dataset.thLabel) el.dataset.thLabel=String(node.nodeValue).trim();
    var th=el.dataset.thLabel;
    /* บริบท 'nav' ก่อน · คำเดียวกันในเมนูกับในหน้าอาจแปลคนละแบบ
       ไม่มีคำแปล = คืนไทยเหมือนเดิม เมนูที่เป็นอังกฤษอยู่แล้วจึงไม่ถูกแตะ */
    var tr=en ? laT(th,'nav') : th;
    node.nodeValue=' '+tr+' ';
  });
}
function laLangToggle(){
  laLangSet(laLangGet()==='en'?'th':'en');
  try{ laLangApplyNav(); }catch(e){}
  try{ if(typeof sbLangIcon==='function') sbLangIcon(); }catch(e){}
  /* วาดหน้าที่เปิดอยู่ใหม่ · nav() เป็นทางเดียวที่วาดหน้าใหม่ทั้งระบบ
     ยิงผ่านเมนูที่ active อยู่ จะได้ไม่ต้องรู้ว่าแต่ละหน้าใช้ฟังก์ชันวาดตัวไหน */
  try{
    var a=document.querySelector('.sidebar .nav-item.active');
    if(a && typeof nav==='function') nav(a);
  }catch(e){}
}
/* ข้อความที่มีตัวเลขแทรกอยู่กลางประโยค · ห่อทีละท่อนแล้วต่อกันเองไม่ได้
   เพราะอังกฤษเรียงคำไม่เหมือนไทย · เก็บคำแปลเป็นแบบมีช่อง {0} แล้วเสียบค่าเข้าไป
   โหมดไทยก็เดินทางเดียวกัน · laT คืนไทยต้นฉบับซึ่งมีช่อง {0} อยู่แล้ว */
function laTp(th){
  var args=[].slice.call(arguments,1);
  return String(laT(th)).replace(/\{(\d+)\}/g, function(_,i){
    var v=args[+i]; return (v==null?'':String(v));
  });
}
/* ชื่อเดือนย่อ · เขียนไว้ที่เดียวแล้วใช้ทุกที่ที่ต้องย่อเดือน
   ก่อนหน้านี้ตารางนี้ถูกพิมพ์ซ้ำสองที่ในไฟล์เดียวกัน (TH_MON กับ TH_MON_H) */
/* §monOne · ชื่อเดือนย่อภาษาไทย · ตารางเดียวของทั้งระบบ
   ก่อนหน้านี้ตารางนี้ถูกพิมพ์เองซ้ำอยู่ 20 ที่ใน 4 ไฟล์ · แก้ที่หนึ่งอีก 19 ที่ไม่ตาม */
function laMonAbbrTH(){
  return ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
}
function laMonAbbr(){
  return (laLangGet()==='en')
    ? ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    : laMonAbbrTH();
}
window.laPierName=laPierName; window.laPierRank=laPierRank; window.laRouteOrd=laRouteOrd; window.laRouteOrdCmp=laRouteOrdCmp;
window.laT=laT; window.laTp=laTp; window.laMonAbbr=laMonAbbr; window.laMonAbbrTH=laMonAbbrTH;
window.laLangGet=laLangGet; window.laLangToggle=laLangToggle;
window.laLangApplyNav=laLangApplyNav;

/* ── พจนานุกรม ไทย → อังกฤษ · เฉพาะ "เปลือกโปรแกรม" ─────────────────────────
   เรียงตามหน้าที่ไล่ทำ · หน้าไหนยังไม่ได้ทำ ข้อความจะคืนไทยเหมือนเดิม */
var LA_T_EN={
  'ยังไม่มี booking วันที่เลือก':'No bookings on the selected date',
  'ยังไม่มี booking':'No bookings yet',
  /* ── เมนูซ้าย · บริบท nav ── */
  'nav|ตรวจเอกสาร':'Document Check', 'nav|ใบงานรถ (Van Jobs)':'Van Jobs',
  'nav|เช็คอินรถ':'Van Check-in', 'nav|เช็คอินหน้าท่า':'Pier Check-in',
  'nav|เช็คอิน City tour':'City Tour Check-in', 'nav|แผนที่จุดรับ':'Pickup Map',
  'nav|ต้นทุน & จุดคุ้มทุน':'Cost & Break-even', 'nav|P&L รายทริป':'Trip P&L',
  'nav|วางบิลรถร่วม':'Partner Van Billing', 'nav|เบิกของใช้ / น้ำมัน':'Supplies / Fuel',
  'nav|Fuel · น้ำมัน':'Fuel',
  /* เมนูย่อยของแต่ละท่าเรือ · ป้ายเดียวกันซ้ำสามท่า แปลชุดเดียวใช้ได้ทั้งหมด */
  'nav|ใบงานเรือ':'Boat Job Sheet', 'nav|เบิก-คืนอุปกรณ์':'Equipment In / Out',
  'nav|ตารางการทำงาน':'Work Schedule', 'nav|เงินสดย่อย':'Petty Cash',
  'nav|ตั๋วอุทยาน':'Park Tickets', 'nav|ใบอนุญาต':'Licences',
  /* ── Agent List ── */
  'เลือก Agent จากเมนูด้านซ้ายเพื่อดูรายละเอียดและราคา':
    'Pick an agent on the left to see details and rates',
  /* ── Rate Types ── */
  'แก้โค้ดให้ไม่ซ้ำ':'Fix duplicate codes',
  'เปิดภาพรวม Rate Expiry':'Open Rate Expiry overview',
  'จัดการชนิด Add-on':'Manage add-on types',
  'Shared · กลาง':'Shared · common', 'เซลล์: ':'Sales: ',
  'Longtail (เรือหางยาว)':'Longtail boat',
  /* ── FOC Detail ── */
  'FOC ตามเส้นทาง':'FOC by route',
  'Top 5 ส่งเยอะสุด · ไม่รวม Guide':'Top 5 senders · excluding guides',
  'KPI ต่ำ':'Low KPI', 'FOC สูง · ลูกค้าน้อย':'High FOC · few paying pax',
  /* ── B2C Channels ── */
  'เปิดทุกช่องทาง':'All channels on', 'รายการล่าสุด':'Latest entries',
  'รวมทุกช่องทาง':'All channels',
  /* ── Dashboard · รอบสอง ── */
  'วันนี้':'Today', 'วันก่อนหน้า':'Previous day', 'วันถัดไป':'Next day',
  'วัน':'Day', 'เดือน':'Month', 'ปี':'Year', 'รวม':'Total',
  'ใบ':'bookings', 'ที่นั่ง':'seats', 'ท่าเรือ':'Pier',
  'ว่าง':'free', 'ความจุ':'capacity', 'เฉลี่ย':'Average', 'เอเย่นต์':'agents',
  'ขายเอง':'direct', 'บาท':'baht', 'อื่น ๆ':'Other', 'เหมาลำ':'Charter',
  /* การ์ด Boat Operating */
  'พร้อม':'ready', 'ออกวันนี้':'Departing today', 'ออก':'Departing',
  'จาก {0} ลำ':'of {0} boats', 'ที่นั่งว่าง':'seats free', 'ทั้งวัน':'all day',
  'ไม่มีเรือออกวันนี้':'No boats departing today', 'ไม่มีเรือออก':'No boats departing',
  'เรือที่ออกวันนี้':'Boats departing today', 'เรือที่ออก':'Boats departing',
  'ลำ · เปิด Boat Operation':'boats · open Boat Operation',
  /* ปฏิทินที่นั่งว่าง */
  'ที่ว่าง / ความจุ':'Free / capacity', 'เต็ม':'Full', 'ขายดี':'Selling fast',
  'กลาง ๆ':'Moderate', 'ขายได้น้อย':'Slow', 'ว่างเยอะ':'Wide open',
  'เปิดวันนี้':'Open today',
  /* การ์ด Live bookings */
  'ใบวันนี้':'today', 'ยอดวันนี้':'today', 'เฉลี่ย / ใบ':'per booking',
  'นับตามเวลาที่ใบเข้าระบบ':'Counted by the time the booking was keyed in',
  'ยังไม่มีใบเข้ามา':'nothing keyed in yet',
  'อัปเดตเองไม่ต้องรีเฟรช':'Updates itself · no refresh needed',
  'รายละเอียดทั้งวัน':'Full day detail',
  'ดูใบจองทั้งหมดของวันนี้ แยก B2C / B2B':'Every booking keyed in today, split B2C / B2B',
  /* Bookings overview */
  '30 วัน':'30 days', '12 เดือน':'12 months', 'เทียบเมื่อวาน':'vs yesterday',
  'ที่นั่งวันนี้':'Seats today', 'เส้นทาง':'Routes', 'เส้นทางเด่น':'Top route',
  'วันพีค':'Peak day', 'เดือนพีค':'Peak month',
  'วันเงียบ':'Slowest day', 'เดือนเงียบ':'Slowest month',
  'ยกเลิกจากอากาศ':'Weather cancellations',
  /* การ์ด Bookings / day */
  '7 วัน':'7 days', 'เลือกอยู่':'selected', 'pax / วัน':'pax / day',
  'เฉลี่ย {0} วัน':'{0}-day average', '{0} วันก่อนหน้า':'previous {0} days',
  /* ชิป KPI บนหัววันที่ */
  'จองเข้า':'Keyed in', 'ต้องจัดการ':'Needs action',
  'วันนี้เคลียร์':'Today is clear', 'เคลียร์แล้ว':'All clear', 'ยกเลิก':'cancelled',
  /* ── Booking · By trip · รอบสอง ─────────────────────────────────────────── */
  'รออนุมัติ':'Pending approval', 'รอบ':'departure',
  /* การ์ดโปรแกรมฝั่งซ้าย */
  'ไม่จำกัด':'unlimited',
  'ไม่ได้ตั้งโควตา (ขายได้ไม่จำกัด)':'no quota set (sells without a cap)',
  /* แถวที่ค้างบนกระดานทั้งที่ไม่เหลือ booking */
  'ล็อกที่นั่งค้างไว้ {0} ที่':'{0} seats still locked',
  'ใบรออนุมัติ {0} ใบ':'{0} bookings pending approval',
  'มีใบที่ย้ายวันออกจากวันนี้':'a booking was moved off this date',
  'ไม่เหลือ booking แล้ว':'no bookings left', 'ไปจัดการ':'Go and clear it',
  /* แถบเตือน "ยังจัดไม่ครบ" */
  'ยังจัดไม่ครบ':'Not fully assigned',
  'ยังไม่จัดเรือ {0} booking · {1} pax · คลิกเข้าโหมดจัดเรือ':
    'No boat yet for {0} bookings · {1} pax · click for boat-assign mode',
  'ยังไม่จัดรถ (ขาไป) {0} booking · {1} pax · คลิกเข้าโหมดจัดรถ':
    'No outbound van yet for {0} bookings · {1} pax · click for van-assign mode',
  'ยังไม่จัดรถกลับ (ส่งคนละที่) {0} booking · {1} pax · คลิกเข้าโหมดจัดรถ':
    'No return van yet (dropped elsewhere) for {0} bookings · {1} pax · click for van-assign mode',
  'รถกลับ':'Return van',
  'รถปนกันในกรุ๊ป (booking จะขึ้นใบงานผิดคัน) — เข้าโหมด Van แล้วเลือกรถของกรุ๊ปใหม่ให้เป็นคันเดียว':
    'Vans mixed within a group (bookings would print on the wrong job sheet) — open Van mode and set one van for the whole group',
  'รถปนกัน':'Vans mixed',
  'ยังไม่ได้ re-confirm {0} booking · {1} pax · คลิกเข้าโหมด Re-Confirm':
    'Not re-confirmed: {0} bookings · {1} pax · click for Re-Confirm mode',
  /* แถบสรุปเช็คอินหน้างาน */
  'เช็คอินหน้างาน':'Checked in on site', 'รถ':'Van',
  'ไปหน้าเช็คอินรถ':'Open the van check-in page',
  'ไปหน้าเช็คอินหน้าท่า':'Open the pier check-in page',
  'ป้าย No-show อยู่บนแถว booking · ยอดจอง/ราคาไม่ถูกแก้':
    'No-show tags sit on the booking rows · seat counts and prices are left untouched',
  /* แถบโซน */
  'โซน':'Zone', 'กลุ่ม':'Group',
  'ติ๊กแถวที่จะไปด้วยกัน แล้วกดจับกลุ่ม':'Tick the rows travelling together, then group them',
  /* แถวใบรออนุมัติ */
  'ยังไม่นับในยอดของทริป':'not counted in the trip total',
  'ยังไม่เข้าใบงานรถ/เรือ':'not on any van or boat job sheet',
  'เกิน cap +{0} ที่':'over cap by {0} seats', 'ส่วนลด':'Discount',
  'รอเซลล์ยืนยัน':'waiting for sales to confirm',
  'รอผู้จัดการอนุมัติ':'waiting for manager approval',
  'ที่นั่งถูกกันไว้ระหว่างรออนุมัติ · นับอยู่ในที่นั่งที่ใช้ไปแล้วของทริป':
    'Seats are held while approval is pending · already counted in the seats this trip has used',
  'ที่นั่งเกิน cap อยู่แล้ว จึงไม่ถูกกันไว้':'Already over cap, so no seats are held',
  'กันที่นั่งไว้':'Seats held', 'ไม่กันที่นั่ง':'No seats held',
  'ดูรายละเอียด':'View detail', 'อนุมัติ':'Approve',
  'อนุมัติ · แถวจะย้ายลงไปอยู่ใน manifest':'Approve · the row moves down into the manifest',
  /* แถวล็อกที่นั่ง */
  'ที่นั่งที่กันไว้ให้เอเยนต์ · ยังไม่ถูกนับเป็น booking':
    'Seats held for an agent · not counted as bookings yet',
  'ที่นั่งที่ขายแล้วบวกที่ล็อกไว้ เกินความจุเรือที่เปิดอยู่':
    'Seats sold plus seats locked exceed the capacity of the boats running',
  'ล็อกเกิน {0} ที่':'locked over by {0}', 'ย่อย':'sub',
  '{0} ที่ · ขายไปแล้ว {1}':'{0} seats · {1} sold',
  'ล็อกแบบช่วง':'range lock',
  'ล็อกที่นั่ง · ยังไม่ส่งชื่อ':'Seat lock · no names sent yet',
  'ไม่ออกวันนี้':'Not running today','เหมา':'Charter','ยังไม่จัดเรือ':'no boat yet',
  'เรือว่าง · ยังไม่จัด':'Free boats · not deployed',
  'เรือที่พร้อมใช้แต่ยังไม่ได้วางบนเส้นทางไหนของวันนั้น':'Boats that are available but not placed on any programme that day',
  'ไม่มีเรือว่างที่ท่านี้':'No free boat at this pier',
  'อู่':'shop',
  'วางไว้ที่':'Placed on',
  'ยังไม่ได้วางเส้นทาง':'not placed on any programme yet',
  'แล้ว · ใช้กับโปรแกรมอื่นไม่ได้':'· cannot be used for another programme',
  'ท่าเดียวกับโปรแกรมเดิม':'Same pier as the booked programme',
  'ต่างท่า · ต้องเปลี่ยนจุดขึ้นเรือ':'Different pier · boarding point changes',
  'ย้ายไปเส้นทางอื่น':'Move to another programme',
  /* §upgConfirm2 (2026-10-11) */
  'ไม่ต้องเก็บเงิน':'Nothing to collect',
  'ต้องเก็บ':'Collect',
  'เก็บแล้ว':'Collected',
  'ยืนยันการ Upgrade':'Confirm upgrade',
  'ตรวจอีกครั้งก่อนย้าย':'Check once more before moving',
  'จากโปรแกรม':'From',
  'รถรับและเวลารับอาจต้องแก้ใหม่':'The pickup van and time may need changing',
  'ลูกค้า':'Guest',
  'วันที่เดินทาง':'Travel date',
  'เก็บเพิ่ม':'Extra charge',
  'ไม่เก็บ':'None',
  'กดยืนยันแล้ว ที่นั่งย้ายไปโปรแกรมใหม่ทันที · เรือเดิมถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมปลายทาง':'Seats move to the new programme right away. The old boat is cleared, assign a boat on the new programme.',
  'กลับไปแก้':'Back',
  'ยืนยัน Upgrade':'Confirm upgrade',
  'จาก':'from',
  'ไปโปรแกรม':'Destination programme',
  'เหตุผล':'Reason',
  'วันนี้ไม่มีโปรแกรมอื่นที่มีเรือวิ่ง':'No other programme has a boat running today',
  'เช่น ทริปเดิมไม่ออก · ลูกค้าขอเปลี่ยน':'e.g. original trip not running · guest asked to change',
  'เก็บเพิ่ม (บาท) · 0 = ไม่เก็บ':'Extra charge (THB) · 0 = none',
  'ราคาใบจองไม่เปลี่ยน ยึดราคาที่จองไว้ · ยอดเก็บเพิ่มจะขึ้นเป็นรายการอัปเกรดที่ต้องเก็บหน้าท่า · เรือที่จัดไว้เดิมจะถูกล้าง ต้องจัดเรือใหม่ในโปรแกรมปลายทาง':'The booking price does not change (booked price is kept) · the extra charge becomes an upgrade item to collect at the pier · the current boat is cleared, assign a boat on the destination programme',
  /* §lkPend / §pbPax2 (2026-10-02) */
  /* §rtKeep (2026-10-03) */
  'ใบนี้ยึดเรทเดิมตอนจอง':'This booking keeps the rate it was booked at',
  'ตอนนี้เอเยนต์ใช้ชุด':'The agent is now on',
  'เปลี่ยนไปใช้เรทใหม่':'Switch to the new rate',
  'ใบนี้เปลี่ยนมาคิดจากเรทใหม่':'This booking now uses the new rate',
  'ยอดที่บันทึกไว้':'Saved total',
  'ยอดตามเรทใหม่':'total at the new rate',
  'เรทเดิม':'previous rate',
  'กลับไปใช้เรทเดิม':'Back to the previous rate',
  'ไม่ตรงกับยอดที่คิดจากเรทตอนนี้':'does not match the total at current rates',
  'ราคาในชุดนี้ถูกแก้หลังจากใบนี้บันทึก · ถ้ากดบันทึก ใบนี้จะเปลี่ยนเป็นยอดใหม่':'Prices in this rate type changed after the booking was saved · saving will apply the new total',
  'ล็อกที่นั่งของวันนี้':'Lock seats on this day',
  'รอที่ว่าง · ยังไม่คอนเฟิร์ม':'Waiting for seats · not confirmed',
  'รอที่ว่าง {0}':'{0} pending',
  'รอที่ว่าง':'pending',
  'ขอไว้ {0} ที่ · ยังไม่ได้ที่ {1}':'{0} requested · {1} not yet available',
  'ไม่กันที่นั่ง ดึงไปจองไม่ได้':'holds no seats and cannot be drawn',
  'มีที่ว่างแล้ว {0} ที่ · กดเพื่อดันเข้าเป็นล็อกจริง':'{0} seat(s) now free · click to turn them into a real lock',
  'ยืนยัน':'Confirm',
  'ล็อกที่รอที่ว่าง · ยังไม่คอนเฟิร์ม ไม่กันที่นั่ง':'Locks waiting for seats · not confirmed, no seats held',
  'ผู้ใหญ่ · ไม่รวมเหมาลำ':'Adults · charter not included',
  'เด็ก · ไม่รวมเหมาลำ':'Children · charter not included',
  'ทารก · ไม่รวมเหมาลำ':'Infants · charter not included',
  'FOC · ไม่รวมเหมาลำ':'FOC · charter not included',
  'ที่นั่งที่ใช้ไป / ความจุเรือที่เปิดขาย':'Seats used / capacity on sale',
  'ลูกค้าจอยที่ยืนยันแล้ว {0} คน':'{0} confirmed join passengers',
  'ที่นั่งที่ใช้ไป: หัก No-show/CXL หน้าท่า · รวมใบรออนุมัติที่กันที่ไว้':'Seats used: pier no-show/CXL deducted · held pending bookings included',
  'กรุ๊ปย่อย':'Sub-groups', '{0} กรุ๊ป':'{0} groups',
  'รอ rooming list':'awaiting rooming list', 'กันไว้':'held',
  'จัดการล็อก · เพิ่มกรุ๊ปย่อย / ปล่อย':'Manage lock · add a sub-group / release',
  'จัดการ':'Manage',
  'ที่นั่งใบนี้ดึงมาจากล็อกของ':'These seats were drawn from the lock held by',
  /* ปุ่ม / ป้าย ระดับแถว */
  'ดูรายละเอียด booking':'view booking detail',
  'เพิ่ม extra วันเดินทาง (ขายหน้างาน)':'Add an extra on the travel day (sold on site)',
  'อัพเกรด/ขายเพิ่มหน้างาน':'Upgrade / upsell on site',
  'จาก B2C · ยังไม่ผูกกับ pickup area ในระบบ · แก้ไข booking เพื่อเลือก area':
    'From B2C · not linked to a pickup area yet · edit the booking to pick one',
  'ขายเอง (B2C)':'direct (B2C)', 'ลูกค้าทักมาทาง':'customer came in via',
  'คลิกเปลี่ยนสีประจำเอเยนต์ (ใช้ที่หน้าอื่น)':'click to change the colour for this agent (used on other pages)',
  'คลิกเปลี่ยนสี · Alt+คลิก = สีอัตโนมัติ':'click to change colour · Alt+click = automatic',
  /* ป้ายสถานะการจ่ายเงิน */
  'เลย cutoff':'past cutoff',
  'สถานะ PFM · จัดการที่หน้า Daily PFM (Extend/Hold) หรือคลิกเพื่อออก/รับเงิน':
    'PFM status · managed on the Daily PFM page (Extend / Hold), or click to issue / take payment',
  'จัดการการชำระเงิน':'Manage payment',
  /* เก็บตกจากการวัดหน้าจริงในโหมดอังกฤษ */
  'ไม่มีเรือ':'no boat', 'ไม่มีที่นั่ง':'no seats',
  'Charter · {0} ลำ':'Charter · {0} boats', 'ลำ {0}':'boat {0}',
  'ยังไม่ระบุเรือ':'boat not set yet', 'ทั้งลำ':'whole boat',
  'ทริปไม่ออกวันนั้น':'trip does not run that day', 'ระบบพักไว้':'held by the system',
  'เกิน capacity':'over capacity',
  'ปล่อย':'Releases', 'วันเดินทาง':'on the travel day', '{0} วันก่อน':'{0} days before',
  'กู้คืน':'Restore', 'กู้คืน booking (ยกเลิกการยกเลิก)':'Restore this booking (undo the cancellation)',
  'ยังไม่ได้ระบุจุดรับ · กดแก้ไขเพื่อเพิ่ม':'No pickup point yet · edit the booking to add one',
  '{0} ที่':'{0} seats',
  /* ── §internal · ใบของบริษัทเอง ── */
  'ไม่นับยอด':'not in revenue', 'ของบริษัท':'company',
  'ไม่นับเป็นยอดขาย · ที่นั่งกับต้นทุนยังนับ':
    'Not counted as revenue · seats and cost still count',
  'ใบของบริษัทเองที่ไม่เก็บเงิน · ยังอยู่ในรายการและยังกินที่นั่ง แต่ไม่นับเป็นยอดขาย':
    'Company-own bookings with no charge · still listed and still take seats, but not counted as revenue',
  /* ── ป๊อปอัป "รายละเอียดทั้งวัน" ของ Dashboard · รอบสาม ─────────────────── */
  'รายละเอียดใบจองทั้งวัน':'Bookings keyed in today',
  'รายละเอียดใบจอง {0} วัน':'Bookings keyed in over {0} days',
  'ทุกใบที่เข้าระบบวันนี้ · แยก B2C / B2B':'Every booking keyed in today, split B2C / B2B',
  'ทุกใบที่เข้าระบบในช่วงนี้ · แยก B2C / B2B':'Every booking keyed in over this range, split B2C / B2B',
  'ยอดช่วงนี้':'this range', 'เดือนนี้':'This month', 'ปิด':'Close',
  'date|จาก':'From', 'date|ถึง':'To',
  '{0} วัน':'{0} days', '{0} ใบ':'{0} bookings',
  'ช่วงก่อนหน้า ({0} วัน)':'Previous range ({0} days)',
  'ช่วงถัดไป ({0} วัน)':'Next range ({0} days)',
  '{0}% ของยอดวันนี้':'{0}% of today', '{0}% ของยอดช่วงนี้':'{0}% of this range',
  'ยอดขาย':'revenue', 'ไม่มีข้อมูล':'No data', 'ยังไม่มีใบจองเข้ามา':'No bookings keyed in yet',
  '{0} เส้นทาง':'{0} routes', 'ช่องทางที่ลูกค้าทักเข้ามา':'How the customer reached us',
  '{0} ช่องทาง':'{0} channels', '{0} เจ้า':'{0} agents',
  'เดือนที่จะเดินทาง':'Travel month', '{0} เดือน':'{0} months',
  'ใบที่เข้ามาแต่ละวัน':'Bookings keyed in per day', 'เวลาที่ใบเข้ามา':'Time of day keyed in',
  'สัญชาติผู้จอง':'Booker nationality', '{0} สัญชาติ':'{0} nationalities',
  'ใบจองทั้งหมดของวันนี้':'Every booking keyed in today',
  'ใบจองทั้งหมดในช่วงนี้':'Every booking keyed in over this range',
  'แสดง {0} จาก {1} ใบ · กดเพื่อดูทั้งหมด':'Showing {0} of {1} bookings · tap to see them all',
  /* ── แท็บรออนุมัติ ────────────────────────────────────────────────────── */
  '{0} รายการ · ต้องอนุมัติก่อนบุคกิ้งจะ confirm':
    '{0} waiting · a booking cannot confirm until this is approved',
  'เกิน Capacity':'Over capacity',
  '{0} = เกินโควต้าบริษัท (ไม่เกินทะเบียนเรือ) → ผจก.อนุมัติ · {1} = มีส่วนลด → เซลล์ที่ดูแลยืนยันส่วนลดก่อน · ทั้งคู่จะยังไม่ confirm จนกว่าจะอนุมัติ':
    '{0} = over the company quota (still within the boat licence) → a manager approves · {1} = a discount was given → the sales owner confirms it first · neither confirms until approved',
  'ไม่มีรายการรออนุมัติ':'Nothing waiting for approval',
  'ประวัติล่าสุด':'Recent decisions',
  'เกิน cap +{0} ที่นั่ง':'over cap by {0} seats',
  'ขายเข้ามาบนวันที่เส้นทางไม่ออก':'sold on a date the route does not run',
  'ระบบพักไว้อัตโนมัติตอน B2C sync':'held automatically during the B2C sync',
  'รอเซลล์{0}ยืนยันส่วนลด':'waiting for sales{0} to confirm the discount',
  'ขอโดย':'requested by', 'ไม่อนุมัติ':'Reject'
};


// ── collapsible groups (accordion) · coexists with permission auto-hide (inline display:none wins) ──
function laSbCollapsed(){ try{ return JSON.parse(localStorage.getItem('la_sbacc_'+laSbUser())||'[]'); }catch(e){ return []; } }
function laSbSetCollapsed(a){ try{ localStorage.setItem('la_sbacc_'+laSbUser(), JSON.stringify(a)); }catch(e){} }
function laSbSecItems(sec){ const out=[]; let n=sec.nextElementSibling; while(n && !n.classList.contains('nav-section')){ if(n.classList.contains('nav-item')) out.push(n); n=n.nextElementSibling; } return out; }
function laSbToggleSection(sec){ const lbl=sec.dataset.acclbl||''; if(!lbl) return; let col=laSbCollapsed(); const items=laSbSecItems(sec);
  if(col.indexOf(lbl)>=0){ col=col.filter(x=>x!==lbl); items.forEach(it=>it.classList.remove('acc-hidden')); sec.classList.remove('acc-collapsed'); }
  else { col.push(lbl); items.forEach(it=>it.classList.add('acc-hidden')); sec.classList.add('acc-collapsed'); }
  laSbSetCollapsed(col);
}
function laSbInitAccordion(){
  const col=laSbCollapsed();
  document.querySelectorAll('.sidebar .nav-section').forEach(sec=>{ if(sec.dataset.acc) return;
    sec.dataset.acclbl=(sec.textContent||'').trim().slice(0,40); sec.dataset.acc='1'; sec.style.cursor='pointer';
    if(!sec.querySelector('.acc-ch')){ const ch=document.createElement('span'); ch.className='acc-ch'; ch.textContent='⌄'; ch.style.cssText='margin-left:auto;font-size:11px;opacity:.55;transition:transform .2s'; sec.appendChild(ch); }
    sec.addEventListener('click', function(){ laSbToggleSection(sec); });
    if(col.indexOf(sec.dataset.acclbl)>=0){ laSbSecItems(sec).forEach(it=>it.classList.add('acc-hidden')); sec.classList.add('acc-collapsed'); }
  });
}
/* §pierSub · พับ/กางกลุ่มท่าเรือ · จำสถานะไว้ต่อเครื่อง
   ถ้าเมนูซ้ายย่ออยู่ (รางไอคอน) เมนูย่อยไม่โชว์ กดหัวกลุ่ม = เข้างานแรกของท่านั้นเลย */
function poNavGroupKids(g){ return [].slice.call(document.querySelectorAll('.nav-item.po-sub[data-pogrp="'+g+'"]')); }
function poNavGroup(el){
  var g=el.dataset.pogrp; if(!g) return;
  var sb=document.querySelector('.sidebar');
  var kids=poNavGroupKids(g).filter(function(k){ return k.style.display!=='none'; });
  /* §poNavMob (2026-10-16) · owner "ในโทรศัพท์ tab Phuket / Tub Lamu ไม่มีรายการย่อยขึ้น กดแล้วเด้งไปหน้าใบงาน"
     ค่า sb-collapsed จำไว้ในเครื่อง · บนมือถือเมนูเป็นลิ้นชักเต็มความกว้าง (02-skins ≤820px) แต่คลาสยังติดอยู่
     ของเดิมเห็นคลาสแล้วถือว่าเป็นรางไอคอน → ข้ามไปหน้าแรกของท่า · ตอนนี้ดูความกว้างจริงของเมนูแทน */
  var rail=sb && sb.classList.contains('sb-collapsed') && sb.getBoundingClientRect().width<140;
  if(rail){ if(kids[0]) kids[0].click(); return; }
  var col=el.classList.toggle('po-collapsed');
  kids.forEach(function(k){ if(col) k.classList.add('po-hide'); else k.classList.remove('po-hide'); });
  try{ var st=JSON.parse(localStorage.getItem('la_pogrp')||'{}'); st[g]=col?1:0; localStorage.setItem('la_pogrp',JSON.stringify(st)); }catch(_){}
}
function poNavGroupOpen(g){
  var el=document.querySelector('.nav-item.po-grp[data-pogrp="'+g+'"]'); if(!el) return;
  el.classList.remove('po-collapsed');
  poNavGroupKids(g).forEach(function(k){ k.classList.remove('po-hide'); });
  try{ var st=JSON.parse(localStorage.getItem('la_pogrp')||'{}'); st[g]=0; localStorage.setItem('la_pogrp',JSON.stringify(st)); }catch(_){}
}
function poNavGroupInit(){
  var st={}; try{ st=JSON.parse(localStorage.getItem('la_pogrp')||'{}'); }catch(_){}
  document.querySelectorAll('.nav-item.po-grp[data-pogrp]').forEach(function(el){
    var g=el.dataset.pogrp;
    var kids=poNavGroupKids(g);
    if(kids.some(function(k){ return k.classList.contains('active'); })) return;   /* กลุ่มที่กำลังเปิดอยู่ ห้ามพับ */
    if(!st[g]) return;
    el.classList.add('po-collapsed');
    kids.forEach(function(k){ k.classList.add('po-hide'); });
  });
}
function laSbInit(){
  if(!document.getElementById('la-sb-base')){ const s=document.createElement('style'); s.id='la-sb-base';
    s.textContent='.sidebar .nav-item.acc-hidden{display:none !important}.sidebar .nav-section{display:flex;align-items:center}.sidebar .nav-section.acc-collapsed .acc-ch{transform:rotate(-90deg)}';
    document.head.appendChild(s); }
  try{ laSbInitAccordion(); }catch(e){}
  try{ poNavGroupInit(); }catch(e){}
  try{ flNavMergeSync(); }catch(e){}   /* §flNavMerge */
}
/* §flNavMerge (2026-10-08) · owner: "Fleet has too many menu items" → 13 down to 10.
   Two menu entries stand for several pages; the pages themselves are unchanged and get a tab strip in their header.
   Per-page permissions still apply: the menu entry opens the first page the user may see, tabs list only allowed pages. */
var FL_NAV_GROUPS=[
  /* §flWork3 · the repair flow · Fleet Work is the front page, the three old pages are its tabs */
  {k:'work',label:'Fleet Work',views:['fl-work','fl-incident','fl-maintenance','fl-projects'],tabs:['Overview','Job Assignment','Maintenance','Projects']},
  {k:'stock',label:'Stock',views:['fl-inventory','fl-consumables'],tabs:['Inventory / Memo','Supplies / Fuel']},
  {k:'analytics',label:'Analytics',views:['fl-cost','fl-insights','fl-fuel'],tabs:['Cost','Insights','Fuel']}
];
function flNavOk(v){ try{ return (typeof window.laAllowed!=='function') || !!window.laAllowed(v); }catch(e){ return true; } }
function flNavItem(v){ return document.querySelector('.sidebar .nav-item[data-view="'+v+'"]') || document.querySelector('.nav-item[data-view="'+v+'"]'); }
function flNavGo(v){ var el=flNavItem(v); if(el) nav(el); }
function flNavTabsPaint(g,view,ok){
  var ve=document.getElementById('view-'+view); if(!ve) return;
  var hd=ve.querySelector('.page-hd'); if(!hd) return;
  var t=hd.querySelector('.fl-gtabs');
  if(!t){ t=document.createElement('div'); t.className='fl-gtabs'; hd.appendChild(t); }
  if(ok.length<2){ t.style.display='none'; return; }
  t.style.display='';
  t.innerHTML=ok.map(function(v){ return '<button type="button" class="'+(v===view?'on':'')+'" onclick="flNavGo(\''+v+'\')">'+g.tabs[g.views.indexOf(v)]+'</button>'; }).join('');
}
function flNavMergeSync(view){
  FL_NAV_GROUPS.forEach(function(g){
    var ok=g.views.filter(flNavOk), head=ok[0]||null;
    g.views.forEach(function(v){
      var it=flNavItem(v); if(!it) return;
      it.classList.toggle('fl-merged', v!==head);
      if(v!==head) return;
      var node=null;
      for(var i=it.childNodes.length-1;i>=0;i--){ var n=it.childNodes[i]; if(n.nodeType===3 && String(n.nodeValue||'').trim()){ node=n; break; } }
      if(node && String(node.nodeValue).trim()!==g.label) node.nodeValue=' '+g.label+' ';
      it.dataset.thLabel=g.label;   /* laLangApplyNav re-applies this label on language switch */
    });
    if(!view || g.views.indexOf(view)<0) return;
    if(head && head!==view){ var h=flNavItem(head); if(h) h.classList.add('active'); }
    flNavTabsPaint(g,view,ok);
  });
}
// ══════════════════════════════════════
function nav(el){
  try{ if(typeof laNavClose==='function') laNavClose(); }catch(e){}   // §mobile · เลือกเมนูแล้วลิ้นชักต้องปิดเอง
  /* §sbColorGone · เดิมใช้ "แถบเลือกสียังอยู่ไหม" เป็นตัวบอกว่าเมนูซ้ายถูกวาดใหม่หรือยัง
     แถบนั้นถูกตัดออกแล้ว ต้องเปลี่ยนไปดูเครื่องหมายอื่นที่ laSbInit เป็นคนติดไว้ในเมนู
     ใช้ data-acc ของหัวกลุ่ม (ตัวพับ/กาง) · วาดใหม่ทีไรก็หายไปพร้อมกัน
     ถ้าเช็คด้วยของที่อยู่ใน <head> จะไม่มีวันหาย แล้วตัวพับกลุ่มจะตายหลังวาดใหม่ */
  try{ if(typeof laSbInit==='function' && !document.querySelector('.sidebar .nav-section[data-acc]')) laSbInit(); }catch(e){}
  const view=el.dataset.view;
  // fl-boatstatus → unified view-boats
  const actualView=view==='fl-boatstatus'?'boats':view;
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  el.classList.add('active');
  try{ flNavMergeSync(view); setTimeout(function(){ try{ flNavMergeSync(view); }catch(_){} },0); }catch(e){}   /* §flNavMerge */
  const viewEl=document.getElementById('view-'+actualView);
  if(viewEl) viewEl.classList.add('active');
  // fleet views
  if(view.startsWith('fl-')){
    const flView=view.replace('fl-','');
    if(flView==='deployment') flRenderDeployment();          /* §flDeploy */
    else if(flView==='work'){ if(typeof flRenderWork==='function') flRenderWork(); }   /* §flWork */
    else if(flView==='boatstatus') renderBoats();
    else if(flView==='dashboard') flRenderDashboard();
    else if(flView==='dailyreport') flRenderDR();
    else if(flView==='asset') flRenderAsset();
    else if(flView==='maintenance') flRenderMaint();
    else if(flView==='projects') flRenderProjects();
    else if(flView==='incident') flRenderIncident();
    else if(flView==='inventory') flRenderInventory();
    else if(flView==='consumables') renderConsumables();
    else if(flView==='cost') flRenderCostAnalytics();
    else if(flView==='insights') flRenderInsights();
    else if(flView==='fuel') renderFuelIntel();
  } else {
    if(view==='dashboard') renderDash();
    else if(view==='execboard'){ if(typeof ebRender==='function') ebRender(); }   /* §execBoard */
    else if(view==='actionboard'){ if(typeof abRender==='function') abRender(); }   /* §abBoard */
    else if(view==='calendar') renderCal();
    else if(view==='daily') renderDA();
    else if(view==='boats') renderBoats();
    else if(view==='operation') renderOp();
    else if(view==='fleetcal') renderFleetCal();   // §fleetCal
    else if(view==='costing') ctRender();   // §costing
    else if(view==='trippl') renderTripPL();   // §tripPL
    else if(view==='settings') renderSettings();
    else if(view==='agents') renderAgents();
    else if(view==='rate-types') renderRateTypes();
    else if(view==='rate-admin'){ if(typeof renderRateAdmin==='function') renderRateAdmin(); }   /* §rtAdmin */
    else if(view==='sales-board') renderSalesBoard();
    else if(view==='b2b-dash') renderB2BDash();
    else if(view==='contract-tmpl') renderContractTemplates();
    else if(view==='b2c') renderB2C();
    else if(view==='booking'){ _bkV2CityTourOnly = (el.dataset.citytour==='1') && !(typeof window.laLimited==='function' && window.laLimited('lim-bkct')); renderBooking(); }   /* §navHole · lim-bkct */   // §cityTourView · keyed off which nav item was clicked, not left sticky from a prior view
    else if(view==='doccheck') renderDocCheck();
    else if(view==='pickup-setup') renderPickupSetup();
    else if(view==='staff') renderStaff();
    else if(view==='teammkt') renderTeamMkt();
    else if(view==='addonsvc') renderAddonSvc();
    else if(view==='dailypfm') renderDailyPFM();
    else if(view==='vanbill'){ _vb.open={}; _vb.foc=''; renderVanBill(); }
    else if(view==='commissions') renderCommissions();
    else if(view==='vehicles') renderVehicles();
    else if(view==='vanjobs') renderVanJobs();
    else if(view==='vancheckin') renderVanCheckin();
    else if(view==='piercheckin') renderPierCheckin();
    else if(view==='landcheckin') renderLandCheckin();   /* §landCk */
    else if(view==='rep-ops') renderReport('ops');       /* §report */
    else if(view==='rep-fleet') renderReport('fleet');
    else if(view.indexOf('poa-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} renderPierAtt(view.slice(4)); }
    else if(view.indexOf('pol-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} renderPierLic(view.slice(4)); }
    else if(view.indexOf('poj-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} renderPierJob(view.slice(4)); }
    /* §pkTk2 · เหมือน pop- · ต้องมาก่อน 'po-' ไม่งั้นโดนดักไปหน้าเบิก-คืนอุปกรณ์ */
    else if(view.indexOf('pok-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} renderPierPark(view.slice(4)); }
    /* §tmDoc · เอกสาร ตม. ระนอง · ต้องมาก่อน 'po-' เช่นกัน */
    else if(view.indexOf('pot-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} if(typeof renderPierTm==='function') renderPierTm(view.slice(4)); }
    /* §posSales · ยอดขายร้านค้า (POS) แยกรายลำ */
    else if(view.indexOf('pos-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} if(typeof renderPosSales==='function') renderPosSales(view.slice(4)); }
    /* §poCash · ต้องมาก่อน 'po-' ไม่งั้นโดนดักไปหน้าเบิก-คืนอุปกรณ์ */
    else if(view.indexOf('pop-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} renderPierCash(view.slice(4)); }
    else if(view.indexOf('po-')===0){ try{ if(el.dataset.pogrp) poNavGroupOpen(el.dataset.pogrp); }catch(_){} renderPierOffice(view.slice(3)); }
    else if(view==='travelsum') renderTravelSum();
    else if(view==='dailyreport') renderDailyReport();
    else if(view==='prpo') renderPrPo();   // §prpo
    else if(view==='boatassign') renderBoatAssign();
    else if(view==='accounting') renderAccounting();
    else if(view==='marketdata') renderMarketData();
    else if(view==='focdetail') renderFocDetail();
    else if(view==='insurance') renderInsurance();
    else if(view==='guestins' && typeof renderGuestInsights==='function') renderGuestInsights();   /* §guestIns */
    else if(view==='bookingflow') renderBookingFlow();
    else if(view==='pickupmap') renderPickupMap();
    else if(view==='devlog') renderDevLog();
    else if(view==='reconfirm') renderReconfirm();
  }
}
/* §rfSoft · ของจริงอยู่ที่ประกาศตัวหลัง · ตัวนี้เคยเป็นตัวซ้ำที่ไม่มีใครเรียกถึง */

// topbar date
function updateDate(){
  document.getElementById('topbar-date').textContent=TODAY.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
}

// ══════════════════════════════════════
// DASHBOARD
// ══════════════════════════════════════
function setDashDate(d){
  if(!d) return;
  window._dashDate = d;
  renderDash();
}
function resetDashDate(){
  window._dashDate = TODAY_STR;
  renderDash();
}
/* §dashV3 · เลื่อนวันทีละวันจากแถบหัว · หน้า By trip ใช้ปุ่มลูกศรแบบนี้อยู่แล้ว
   คนที่ใช้สองหน้านี้สลับกันจะได้ไม่ต้องเปลี่ยนวิธี */
window.dashDateShift=function(delta){
  var d=new Date(window._dashDate||TODAY_STR);
  d.setDate(d.getDate()+(+delta||0));
  window._dashDate=d.toISOString().slice(0,10);
  renderDash();
};
/* ป๊อปโอเวอร์ "ต้องจัดการ" ที่ห้อยจากชิปบนแถบหัว */
window.dashTodoToggle=function(){
  var el=document.getElementById('dv-pop'); if(!el) return;
  el.style.display = (el.style.display==='block') ? 'none' : 'block';
};
// ── Center-card seat-availability calendar (Dashboard) ──
/* ══ §dashProg (2026-10-17) · owner "เห็นหน้าต่างของ Seats available ไหม อยากได้อันนี้ (Programmes) ไปโชว์ด้วย
   อาจจะเป็นกดสลับกับปฏิทิน" · mock DSP → "โอเคทำ"
   การ์ด Seats available มีปุ่มสลับ 📅 ปฏิทิน / ☰ โปรแกรมรายวัน · จำโหมดต่อเครื่อง (localStorage la_dash_calview) · ตั้งต้น = ปฏิทินเหมือนเดิม
   โปรแกรมรายวัน = แบบเดียวกับการ์ด Programmes ของหน้า By trip: ตระกูลโปรแกรม → รอบ (เวลา · ท่า) · A/C/I/F · ล็อก · จอง/ความจุ · ว่าง/เต็ม
   ตัวเลขจากชุดเดียวกัน (getAllotment · getSeatsConsumed · bookingV2LockedTotal · bookingV2PaxTot) · ยอดท้ายการ์ดคิดแบบเดียวกับปฏิทิน (dayAgg)
   กดวันในปฏิทิน = สลับมาโปรแกรมของวันนั้น · ‹ › เลื่อนทีละวัน · ชิปเส้นทางใช้ร่วมกับปฏิทิน · ตัวกรองท่า
   ตระกูลที่มีมากกว่า 1 รอบกางไว้ · ที่เหลือพับ (กดหัวเพื่อกาง/พับ) · กดแถวรอบ = เปิดหน้า By trip ของรอบนั้น ══ */
function _dashCalView(){ var v=window._dashCalViewMode; if(!v){ try{ v=localStorage.getItem('la_dash_calview')||''; }catch(_){ v=''; } } return v==='prog'?'prog':'cal'; }
window.dashCalSetView=function(v){ window._dashCalViewMode=(v==='prog'?'prog':'cal'); try{ localStorage.setItem('la_dash_calview',window._dashCalViewMode); }catch(_){}
  if(typeof renderDash==='function') renderDash(); };
window.dashProgOpen=function(ds){ window._dashProgDate=ds||window._dashDate||TODAY_STR; window.dashCalSetView('prog'); };
window.dashProgShift=function(delta){ var d=new Date((window._dashProgDate||window._dashDate||TODAY_STR)+'T12:00:00'); d.setDate(d.getDate()+(+delta||0));
  var p=function(n){ return String(n).padStart(2,'0'); }; window._dashProgDate=d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate()); if(typeof renderDash==='function') renderDash(); };
window.dashProgSetPier=function(v){ window._dashProgPier=v||'all'; if(typeof renderDash==='function') renderDash(); };
window.dashProgTog=function(fid){ var O=window._dashProgOpen||(window._dashProgOpen={}); O[fid]=!(window._dashProgCur||{})[fid]; if(typeof renderDash==='function') renderDash(); };
var _DP_LOCK='<svg width="11" height="12" viewBox="0 0 12 13" aria-hidden="true"><rect x="1.5" y="5.5" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3.5 5.5V3.8a2.5 2.5 0 0 1 5 0v1.7" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
function _dashProgHtml(dx,F){
  var esc=function(t){ return String(t==null?'':t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); };
  var date=window._dashProgDate||window._dashDate||TODAY_STR, pierF=window._dashProgPier||'all', famFilter=window._dashCalFam||'';
  var allRoutes=(typeof ROUTES!=='undefined'?ROUTES:[]);
  var famOf=function(rid){ return (typeof bookingV2RouteFamily==='function')?bookingV2RouteFamily(rid):null; };
  var fams={}; allRoutes.forEach(function(r){ var f=famOf(r.id); if(f&&!fams[f.id]) fams[f.id]=f.name; });
  var inF=function(r){ if(!r) return false; if(famFilter && ((famOf(r.id)||{}).id!==famFilter)) return false; if(pierF!=='all' && (r.pier||'')!==pierF) return false; return true; };
  var PT=function(px,k){ return (typeof bookingV2PaxTot==='function')?(+bookingV2PaxTot(px||{},k)||0):0; };
  /* ใบจองของวัน · ทริปละแถว · ไม่นับใบยกเลิก (แบบเดียวกับ rows ของหน้า By trip) */
  var BD={}, nBk={}, dayBk=0, dayBd={ad:0,chd:0,inf:0,foc:0};
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(function(b){
    if(['cancelled','rejected','cancelled_weather'].indexOf(b.status)>=0) return;
    var hit=false, add=function(rid,px){ var r=allRoutes.find(function(x){ return x.id===rid; }); if(!inF(r)) return;
      var o=BD[rid]||(BD[rid]={ad:0,chd:0,inf:0,foc:0}); ['ad','chd','inf','foc'].forEach(function(k){ var v=PT(px,k); o[k]+=v; dayBd[k]+=v; }); hit=true; };
    if(b.schemaVer===2) (b.trips||[]).forEach(function(t){ if(t && t.date===date) add(t.routeId,t.pax); });
    else if(b.travelDate===date) add(b.programId,{ad:(b.pax&&b.pax.adult)||0,chd:(b.pax&&b.pax.child)||0,inf:(b.pax&&b.pax.infant)||0,foc:0});
    if(hit) dayBk++;
  });
  var paxOf=function(o){ return o?(o.ad+o.chd+o.inf+o.foc):0; };
  var bdHtml=function(o){ o=o||{}; var ks=[['ad','A'],['chd','C'],['inf','I'],['foc','F']].filter(function(x){ return (+o[x[0]]||0)>0; });
    return ks.map(function(x){ return '<span class="q'+(x[0]==='foc'?' f':'')+'">'+(+o[x[0]])+'<s>'+x[1]+'</s></span>'; }).join(''); };
  var lkHtml=function(n){ return n>0?('<span class="dp-lk" title="'+laT('ล็อก')+' '+n+'">'+_DP_LOCK+'<b>'+n+'</b></span>'):''; };
  var frHtml=function(cap,av,bk){ if(!(cap>0)) return '<span class="dp-fr none">'+(bk>0?laT('ไม่จำกัด'):'&mdash;')+'</span>';
    return av<=0?'<span class="dp-fr full">'+laT('เต็ม')+'</span>':('<span class="dp-fr'+(av/cap<0.2?' low':'')+'">'+laT('ว่าง')+' '+av+'</span>'); };
  var pierAb=function(p){ return p==='tublamu'?'TL':p==='panwa'?'VP':p==='ranong'?'RN':(p||''); };
  var subOf=function(r,f){ var x=String(r.name||r.id).replace((f&&f.name)||'','').replace(/^[\s·\-]*by[\s·\-]*/i,'').replace(/^[\s·\-]+/,'').trim();
    return x||((typeof bookingV2RouteShort==='function'&&bookingV2RouteShort(r.id))||r.name||r.id); };
  /* รอบที่ขึ้นกระดาน: เปิดวันนั้นและมีที่นั่ง/คนจอง/ล็อก · หรือปิดแต่ยังมีคนจองค้าง */
  var G={}, tFree=0, tCap=0, tBkd=0;
  allRoutes.forEach(function(r){
    if(!inF(r)) return;
    var open=(typeof bookingV2IsRouteOpenOn!=='function')||bookingV2IsRouteOpenOn(r.id,date);
    var wx=(typeof bookingV2IsWeatherClosed==='function')&&bookingV2IsWeatherClosed(r.id,date);
    var al=(typeof getAllotment==='function')?getAllotment(r.id,date):null, has=!!(al&&al.hasAllotment);
    var bk=has?(al.seatsConsumed||0):((typeof getSeatsConsumed==='function')?(+getSeatsConsumed(r.id,date)||0):0);
    var cap=has?(al.availableCapacity||0):0, av=has?Math.max(0,al.seatsAvailable||0):0;
    var lk=(typeof bookingV2LockedTotal==='function')?(+bookingV2LockedTotal(r.id,date)||0):0;
    var px=paxOf(BD[r.id]);
    if(open && !wx && has){ tCap+=cap; tFree+=av; tBkd+=(al.seatsConsumed||0); }   /* = dayAgg ของปฏิทิน */
    var run=open && !wx;
    if(!(run && (cap>0||bk>0||lk>0||px>0)) && !(px>0)) return;
    var f=famOf(r.id)||{id:'_',name:laT('อื่น ๆ'),color:'#8b909c'};
    var g=G[f.id]||(G[f.id]={f:f,rs:[],pax:0,bd:{ad:0,chd:0,inf:0,foc:0},bk:0,lk:0,cap:0,av:0,capN:0,run:0});
    g.rs.push({r:r,run:run,wx:wx,bk:bk,cap:cap,av:av,lk:lk,has:has,bd:BD[r.id],dep:((r.times||[])[0]||'')});
    g.pax+=px; ['ad','chd','inf','foc'].forEach(function(k){ g.bd[k]+=((BD[r.id]||{})[k]||0); });
    if(run){ g.run++; g.bk+=bk; g.lk+=lk; if(has){ g.cap+=cap; g.av+=av; g.capN++; } }
  });
  var FAM=(typeof _BKV2_FAMILIES!=='undefined')?_BKV2_FAMILIES:[];
  var fi=function(id){ var i=FAM.findIndex(function(x){ return x.id===id; }); return i<0?999:i; };
  var list=Object.keys(G).map(function(k){ return G[k]; }).sort(function(a,b){ return fi(a.f.id)-fi(b.f.id); });
  var O=window._dashProgOpen||{};
  var body=list.map(function(g){
    var col=g.f.color||'#8b909c', fid=g.f.id, open=Object.prototype.hasOwnProperty.call(O,fid)?!!O[fid]:(g.rs.length>1);
    (window._dashProgCur||(window._dashProgCur={}))[fid]=open;
    var rs=g.rs.slice().sort(function(a,b){ return String(a.dep).localeCompare(String(b.dep)) || ((typeof laRouteOrdCmp==='function')?laRouteOrdCmp(a.r.id,b.r.id):0); });
    var tot=g.bk+g.lk;
    var h='<div class="dp-fm" style="--c:'+col+'">'
      +'<div class="dp-r dp-h" onclick="dashProgTog(\''+esc(fid)+'\')" title="'+(open?laT('พับ'):laT('กางดูรอบ'))+'">'
        +'<span class="ar">'+(open?'&#9662;':'&#9656;')+'</span>'
        +'<span class="nm"><i></i>'+esc(g.f.name)+'</span>'
        +'<span class="px"><b>'+g.pax+'</b> pax</span>'
        +'<span class="bd">'+bdHtml(g.bd)+'</span>'
        +'<span class="lkc">'+lkHtml(g.lk)+'</span>'
        +'<span class="tt">'+(g.capN?('Total <b>'+tot+'</b>/'+g.cap):(tot?('<b>'+tot+'</b> booked'):''))+'</span>'
        +'<span class="frc">'+(g.capN?frHtml(g.cap,g.av,tot):'')+'</span>'
        +'<span class="rn">'+g.run+' running'+(g.rs.length-g.run>0?(' &middot; '+(g.rs.length-g.run)+' off'):'')+'</span>'
      +'</div>';
    if(open) h+=rs.map(function(x){
      var tm=esc(x.dep)+(x.r.pier?(' &middot; '+pierAb(x.r.pier)):'');
      if(!x.run) return '<div class="dp-r dp-v off"><span class="ar"></span><span class="nm">'+esc(subOf(x.r,g.f))+'</span><span class="tm">'+tm+'</span>'
        +'<span class="bd">'+bdHtml(x.bd)+'</span><span class="lkc"></span><span class="tt">'+paxOf(x.bd)+' pax</span>'
        +'<span class="frc"><span class="dp-fr off">'+(x.wx?laT('ยกเลิก (อากาศ)'):laT('ไม่วิ่ง'))+'</span></span><span class="rn"></span></div>';
      return '<div class="dp-r dp-v" onclick="if(typeof bookingV2OpenFiltered===\'function\')bookingV2OpenFiltered(\''+esc(x.r.id)+'\',\''+date+'\')" title="'+laT('เปิดหน้า By trip ของรอบนี้')+'">'
        +'<span class="ar"></span><span class="nm">'+esc(subOf(x.r,g.f))+'</span><span class="tm">'+tm+'</span>'
        +'<span class="bd">'+bdHtml(x.bd)+'</span><span class="lkc">'+lkHtml(x.lk)+'</span>'
        +'<span class="tt">'+(x.has?('<b>'+x.bk+'</b>/'+x.cap):('<b>'+x.bk+'</b> booked'))+'</span>'
        +'<span class="frc">'+frHtml(x.has?x.cap:0,x.av,x.bk)+'</span><span class="rn"></span></div>'; }).join('');
    return h+'</div>';
  }).join('') || '<div class="dp-none">'+laT('ไม่มีโปรแกรมในวันนี้')+'</div>';
  var chip=function(id,label){ var on=(famFilter===id); return '<span'+(on?' class="on"':'')+' onclick="dashCalSetFam(\''+id+'\')">'+label+'</span>'; };
  var chips=chip('','All'); Object.keys(fams).forEach(function(fid){ chips+=chip(fid,fams[fid]); });
  var pb=function(v,l){ return '<span'+(pierF===v?' class="on"':'')+' onclick="dashProgSetPier(\''+v+'\')">'+l+'</span>'; };
  var d=new Date(date+'T12:00:00'), dl=d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'});
  var dayPax=paxOf(dayBd), isT=(date===TODAY_STR);
  return '<div class="dv-cal dv-prog" style="'+F+'">'
    +'<div class="dv-ct"><span class="big">Seats available</span>'
      +'<span class="dv-calnav"><span class="dv-calarw" onclick="dashProgShift(-1)">&#8249;</span>'
        +'<b>'+esc(dl)+(isT?' &middot; <span style="color:#0B6B47">'+laT('วันนี้')+'</span>':'')+'</b>'
        +'<span class="dv-calarw" onclick="dashProgShift(1)">&#8250;</span></span>'
      +_dashCalSeg('prog')
      +'<span class="sp"></span>'
      +'<span class="dv-cnt">'+laT('ที่ว่าง / ความจุ')+'</span>'
    +'</div>'
    +'<div class="dv-chips">'+chips+'</div>'
    +'<div class="dp-top"><span class="dp-pier">'+pb('all','All')+pb('panwa','Panwa')+pb('tublamu','Tub Lamu')+pb('ranong','Ranong')+'</span>'
      +(isT?'':'<span class="dp-today" onclick="window._dashProgDate=TODAY_STR;renderDash()">'+laT('วันนี้')+'</span>')
      +'<span class="dp-sum"><b>'+dayBk+'</b> booking &middot; <b>'+dayPax+'</b> pax<i>'+dayBd.ad+'A &middot; '+dayBd.chd+'C &middot; '+dayBd.inf+'I &middot; '+dayBd.foc+'F</i></span></div>'
    +'<div class="dp-body">'+body+'</div>'
    +'<div class="dv-calft">'
      +'<span class="t">'+esc(dl)+' &middot; <span style="color:#1B6AA6;background:#E4EFFA;border-radius:5px;padding:1px 7px;font-family:\'DM Mono\',ui-monospace,monospace" title="'+laT('ที่นั่งที่ใช้ไป · ตัวเดียวกับปฏิทิน')+'">'+tBkd+' pax</span></span>'
      +'<span class="r"><b>'+tFree+'</b> / '+tCap+' '+laT('ที่นั่งว่าง')+'</span>'
      +'<button onclick="bookingV2OpenFiltered(\'\',\''+date+'\')">'+(isT?laT('เปิดวันนี้'):(laT('เปิด')+' '+esc(dl)))+'</button>'
    +'</div>'
  +'</div>';
}
function _dashCalSeg(mode){
  return '<span class="dv-vseg"><span class="'+(mode==='cal'?'on':'')+'" onclick="dashCalSetView(\'cal\')">&#128197; '+laT('ปฏิทิน')+'</span>'
    +'<span class="'+(mode==='prog'?'on':'')+'" onclick="dashCalSetView(\'prog\')">&#9776; '+laT('โปรแกรมรายวัน')+'</span></span>';
}
function _dashSeatCalHtml(dx,F){
  if(_dashCalView()==='prog') return _dashProgHtml(dx,F);   /* §dashProg */
  var pad=function(n){return String(n).padStart(2,'0');};
  var famFilter=window._dashCalFam||'';
  var month=window._dashCalMonth||(window._dashDate||TODAY_STR).slice(0,7);
  var allRoutes=(typeof ROUTES!=='undefined'?ROUTES:[]);
  var routes=allRoutes.filter(function(r){ return !famFilter || (((typeof bookingV2RouteFamily==='function'&&bookingV2RouteFamily(r.id))||{}).id===famFilter); });
  var fams={}; allRoutes.forEach(function(r){ var f=(typeof bookingV2RouteFamily==='function')?bookingV2RouteFamily(r.id):null; if(f&&!fams[f.id]) fams[f.id]=f.name; });
  function dayAgg(ds){ var cap=0,free=0,booked=0,has=false,wxN=0; routes.forEach(function(r){
    // respect the program's open/closed schedule (seasons + per-day overrides) — a route marked closed that day is not running
    if(typeof bookingV2IsRouteOpenOn==='function' && !bookingV2IsRouteOpenOn(r.id,ds)) return;
    // trip cancelled in Boat Operation (weather) — not running, don't count its seats
    if(typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(r.id,ds)){ wxN++; return; }
    var al=(typeof getAllotment==='function')?getAllotment(r.id,ds):null; if(al&&al.hasAllotment){ has=true; cap+=al.availableCapacity||0; free+=Math.max(0,al.seatsAvailable||0); booked+=(al.seatsConsumed||0); }
  }); return {cap:cap,free:free,booked:booked,has:has,wxN:wxN}; }
  var yy=parseInt(month.slice(0,4),10), mm=parseInt(month.slice(5,7),10);
  var first=new Date(yy,mm-1,1);
  var startDow=(first.getDay()+6)%7;   // Monday = 0
  var daysIn=new Date(yy,mm,0).getDate();
  var monthLbl=first.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  // INVERTED + 5-TIER (2026-07-08): high occupancy = green (selling well), many free = red (aware)
  var PAL={soldout:['#BCE595','#1F4D2C'],t5:['#CFE9AC','#1F4D2C'],t4:['#E8F5D8','#3B6D11'],t3:['#FAF0C8','#8A6A0B'],t2:['#FBE1C6','#B4600F'],t1:['#FBE9E9','#A32D2D'],none:['#F5F5F2','#b9beb6'],wx:['#F7E7E7','#A32D2D']};
  var cells='';
  for(var i=0;i<startDow;i++) cells+='<div></div>';
  for(var day=1;day<=daysIn;day++){
    var ds=yy+'-'+pad(mm)+'-'+pad(day);
    var a=dayAgg(ds), state;
    if(!a.has){ state=(a.wxN>0)?'wx':'none'; }
    else { if(a.free<=0){ state='soldout'; } else { var pf=a.cap>0?((a.cap-a.free)/a.cap*100):0; state=(pf>=80?'t5':(pf>=60?'t4':(pf>=40?'t3':(pf>=20?'t2':'t1')))); } }
    var col=PAL[state], today=(ds===TODAY_STR);
    var ring=today?'box-shadow:inset 0 0 0 2px #15382B;':'';
    var closedLike=(state==='none'||state==='wx');
    var num=(state==='wx')?'&#9928;':((state==='none')?'&mdash;':a.free);
    var sub=(state==='wx')?'Cancelled':((state==='none')?'Closed':('/'+a.cap+' free'));
    var extraLine='';
    if(!closedLike){ extraLine='<span class="p">'+a.booked+'<i> pax</i>'
        +(a.wxN>0?' &middot; &#9928;'+a.wxN:'')+'</span>'; }
    var click=closedLike?'':(' onclick="dashProgOpen(\''+ds+'\')" title="'+laT('ดูโปรแกรมของวันนี้')+'"');   /* §dashProg */
    cells+='<div class="dv-cell"'+click+' style="'+ring+'background:'+col[0]+';'+(closedLike?'':'cursor:pointer')+'">'
      +'<span class="d" style="color:'+col[1]+'">'+day+(today?'<i class="tdl"> &middot; '+laT('วันนี้')+'</i>':'')+'</span>'
      +'<span class="big"><span class="n" style="color:'+col[1]+'">'+num+'</span>'
      +'<span class="s" style="color:'+col[1]+'">'+sub+'</span></span>'
      +extraLine+'</div>';
  }
  var chip=function(id,label){ var on=(famFilter===id); return '<span'+(on?' class="on"':'')+' onclick="dashCalSetFam(\''+id+'\')">'+label+'</span>'; };
  var chips=chip('','All'); Object.keys(fams).forEach(function(fid){ chips+=chip(fid,fams[fid]); });
  var wk=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(w){return '<div class="dw">'+w+'</div>';}).join('');
  var t=dayAgg(TODAY_STR);
  return '<div class="dv-cal" style="'+F+'">'
    +'<div class="dv-ct"><span class="big">Seats available</span>'
      +'<span class="dv-calnav">'
        +'<span class="dv-calarw" onclick="dashCalMonthShift(-1)">&#8249;</span>'
        +'<b>'+monthLbl+'</b>'
        +'<span class="dv-calarw" onclick="dashCalMonthShift(1)">&#8250;</span>'
      +'</span>'
      +_dashCalSeg('cal')   /* §dashProg */
      +'<span class="sp"></span>'
      +'<span class="dv-cnt">'+laT('ที่ว่าง / ความจุ')+'</span>'
    +'</div>'
    +'<div class="dv-chips">'+chips+'</div>'
    +'<div class="dv-lg">'
      +'<span><i style="background:#CFE9AC"></i>'+laT('เต็ม')+'</span>'
      +'<span><i style="background:#E8F5D8"></i>'+laT('ขายดี')+'</span>'
      +'<span><i style="background:#FAF0C8"></i>'+laT('กลาง ๆ')+'</span>'
      +'<span><i style="background:#FBE1C6"></i>'+laT('ขายได้น้อย')+'</span>'
      +'<span><i style="background:#FBE9E9"></i>'+laT('ว่างเยอะ')+'</span>'
    +'</div>'
    /* §mobCal · กล่องเลื่อนของตารางวันโดยเฉพาะ · หัวเดือนกับปุ่มกรองอยู่กับที่
       บนจอกว้างกล่องนี้ไม่ทำอะไรเลย (ตารางพอดีอยู่แล้ว) */
    +'<div class="dv-calsc"><div class="dv-calg">'+wk+cells+'</div></div>'
    +'<div class="dv-calft">'
      +'<span class="t">'+laT('วันนี้')+(t.has?' &middot; <span style="color:#1B6AA6;background:#E4EFFA;border-radius:5px;padding:1px 7px;font-family:\'DM Mono\',ui-monospace,monospace">'+t.booked+' pax</span>':'')+'</span>'
      +'<span class="r"><b>'+t.free+'</b> / '+t.cap+' '+laT('ที่นั่งว่าง')+'</span>'
      +'<button onclick="dashProgOpen(TODAY_STR)">'+laT('ดูโปรแกรมวันนี้')+' &rsaquo;</button>'
    +'</div>'
  +'</div>';
}
window.dashCalMonthShift=function(delta){ var m=window._dashCalMonth||(window._dashDate||TODAY_STR).slice(0,7); var yy=parseInt(m.slice(0,4),10),mm=parseInt(m.slice(5,7),10); var d=new Date(yy,mm-1+delta,1); window._dashCalMonth=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); if(typeof renderDash==='function') renderDash(); };
window.dashCalSetFam=function(id){ window._dashCalFam=id||''; if(typeof renderDash==='function') renderDash(); };
window.dashBkDaySetRange=function(n){ window._dashBkDayRange=(+n===30?30:7); if(typeof renderDash==='function') renderDash(); };
window.dashBkSetMode=function(m){ window._dashBkMode=(['day','month','year'].includes(m)?m:'day'); if(typeof renderDash==='function') renderDash(); };

// ── Left-column: Booking notice board + real-time Live feed ──
(function(){ if(document.getElementById('dash-live-anim'))return; try{ var s=document.createElement('style'); s.id='dash-live-anim'; s.textContent='@keyframes dashlvpulse{0%{opacity:.35}50%{opacity:1}100%{opacity:.35}}'; (document.head||document.documentElement).appendChild(s); }catch(e){} })();
function _dashAgo(ts){ if(!ts) return ''; var d=Date.now()-ts; if(d<0)d=0; var s=Math.floor(d/1000); if(s<60)return s+'s'; var m=Math.floor(s/60); if(m<60)return m+'m'; var h=Math.floor(m/60); if(h<24)return h+'h'; return Math.floor(h/24)+'d'; }
function _dashBkTs(bk){ var h=(bk.history||[]).find(function(e){return e.tag==='Created'||e.kind==='created';}); var iso=(h&&h.at)||bk.createdAt||(bk.bookingDate?bk.bookingDate+'T12:00:00':''); var t=iso?Date.parse(iso):0; return isNaN(t)?0:t; }
/* §liveDay · วันที่ที่ถือว่า "ใบนี้เข้าระบบ" · ใช้ _dashBkTs ตัวเดียวกับที่รายการใช้เรียง
   หัวการ์ดกับรายการจะได้พูดถึงชุดเดียวกัน · ของเดิมหัวการ์ดใช้ bookingDate (วันที่บนใบ)
   ใบที่คีย์ย้อนหลังจึงโผล่บนสุดของรายการว่าเพิ่งเข้ามา แต่ไม่ถูกนับในยอดวันนี้ */
function _dashBkDay(bk){
  var t=_dashBkTs(bk);
  if(t){ var d=new Date(t);
    return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
  return String(bk.bookingDate||bk.createdAt||'').slice(0,10);
}
function _dashDateShort(ds){ try{ return new Date(ds+'T00:00:00').toLocaleDateString('en-GB',{month:'short',day:'numeric'}); }catch(e){ return ds||''; } }
function _dashBoardData(){
  var today=TODAY_STR; var BK=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]); var CXL=['cancelled','rejected','cancelled_weather'];
  var pend=BK.filter(function(b){return b.status==='pending_approval';}).length;
  var wxDates=[]; var wx=BK.filter(function(b){ var ok=b.weatherResolve && b.weatherResolve.status && b.weatherResolve.status!=='resolved' && CXL.indexOf(b.status)<0; if(ok){ (b.trips||[]).forEach(function(t){ if(t.date)wxDates.push(t.date); }); } return ok; }).length;
  wxDates.sort(); var wxDate=wxDates[0]||today;
  /* §dashLeft · เดิมบวก "เลย cutoff แล้วยังไม่จ่าย" กับ "เอเจนต์เครดิตเกิน" รวมเป็นเลขเดียว
     ชื่อว่า "การเงินเสี่ยง" · พอรันกับข้อมูลจริงได้ 2,562 จาก 3,205 ใบ = เตือน 80% ของทั้งระบบ
     เลขที่เตือนเกือบทุกอย่างไม่ได้บอกอะไร คนอ่านก็เลิกอ่าน

     ของสองอย่างนี้เป็นคนละเรื่องและต้องทำคนละแบบ จึงต้องแยกกัน:
     · ยังไม่ได้วางบิล = เดินทางแล้ว เลย cutoff แล้ว แต่ยังไม่เคยผูกกับใบแจ้งหนี้เลย
       (เพิ่มเงื่อนไข !b.invoiceId — ของเดิมไม่มี ใบที่ออกบิลไปแล้วแต่ยังไม่ได้เก็บเงินจึงถูกนับด้วย)
       เป็นสภาพคลังที่ค้างสะสม ไม่ใช่งานที่โผล่มาวันนี้ — บอกเป็นจำนวนใบ + ยอดเงิน + กี่เจ้า
     · เอเจนต์เครดิตเกิน = ต้องตัดสินใจจริงว่าจะปล่อยจองต่อไหม — บอกเป็นจำนวนเจ้า + เกินเท่าไหร่ */
  var unN=0, unB=0, unAg={};
  BK.forEach(function(b){
    if(CXL.indexOf(b.status)>=0||b.status==='pending_approval')return;
    var a=(typeof sbGetAgent==='function')?sbGetAgent(b.agentId):null; var pt=a?a.payType:'';
    if(pt!=='invoice'&&pt!=='proforma')return;
    if(typeof acctBookingPaid==='function'&&acctBookingPaid(b))return;
    if(b.invoiceId)return;
    var ds=(b.trips||[]).map(function(t){return t.date;}).filter(Boolean).sort(); if(!ds.length)return;
    var c=(typeof pfmCutoff==='function')?pfmCutoff(ds[0]):null;
    if(c&&Date.now()>c.getTime()){ unN++; unAg[b.agentId||'?']=1;
      unB+=(typeof acctBookingTotal==='function')?(+acctBookingTotal(b)||0):(+b.total||0); }
  });
  var crL=[], seen={};
  BK.forEach(function(b){ if(!b.agentId||seen[b.agentId])return; seen[b.agentId]=1;
    if(typeof agCreditState!=='function')return;
    var cs=agCreditState(b.agentId); if(!cs||!(cs.limit>0)||!(cs.available<0))return;
    var a=(typeof sbGetAgent==='function')?sbGetAgent(b.agentId):null;
    crL.push({n:(a&&(a.name||a.code))||b.agentId, over:-cs.available});
  });
  crL.sort(function(x,y){ return y.over-x.over; });
  var crB=0; crL.forEach(function(x){ crB+=x.over; });
  var cxl=BK.filter(function(b){ if(CXL.indexOf(b.status)<0)return false; var at=((b.cancellation&&b.cancellation.at)||b.cancelledAt||'').slice(0,10); return at===today; }).length;
  return {pend:pend, wx:wx, wxDate:wxDate, cxl:cxl,
          unN:unN, unB:Math.round(unB), unAg:Object.keys(unAg).length,
          crN:crL.length, crB:Math.round(crB), crL:crL};
}
/* §dashLeft · n2 = บรรทัดเล็กใต้ตัวเลข (ยอดเงิน) · แถวค้างสะสมต้องบอกทั้งจำนวนและมูลค่า
   "2,278 ใบ" อย่างเดียวไม่บอกว่าหนักแค่ไหน · "฿11.5M" ต่างหากที่ทำให้คนลุกไปทำ */
/* ══ §dashIco · <i class="ti ti-…"> ทั้งหน้านี้ไม่ขึ้นเลยสักตัว ═══════════════════
   ทั้งไฟล์ไม่มี @font-face และไม่มี <link> ไปหา tabler-icons — คลาส .ti ไม่มีนิยามอยู่จริง
   ผลคือกล่องไอคอนขึ้นเป็นสี่เหลี่ยมสีเปล่า ๆ (เห็นได้ที่หัวการ์ด Live bookings บนโปรดักชัน)
   ส่วนอื่นของ Dashboard ใช้ inline SVG อยู่แล้ว (ICON_BOAT ฯลฯ) เลยใช้วิธีเดียวกัน
   ไม่ไปโหลดฟอนต์เพิ่ม — หน้านี้หนักพออยู่แล้ว และ SVG ตัวเดียวเบากว่าฟอนต์ทั้งชุด */
var _DICO_W='<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" '
  +'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="display:block">';
var DASH_ICO={
  clock: _DICO_W+'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  storm: _DICO_W+'<path d="M7 16a4 4 0 0 1 .5-7.97 5.5 5.5 0 0 1 10.6 1.03A3.5 3.5 0 0 1 17.5 16"/>'
    +'<path d="M13 13l-3 5h4l-2 4"/></svg>',
  ban:   _DICO_W+'<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/></svg>',
  bill:  _DICO_W+'<path d="M5 3h11l3 3v15l-2.5-1.5L14 21l-2.5-1.5L9 21l-2.5-1.5L5 21z"/>'
    +'<path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  card:  _DICO_W+'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/>'
    +'<path d="M6.5 15h3"/></svg>',
  bell:  _DICO_W+'<path d="M10 5a2 2 0 1 1 4 0 6 6 0 0 1 4 5.5v3l1.5 3H4.5L6 13.5v-3A6 6 0 0 1 10 5z"/>'
    +'<path d="M9.5 21h5"/></svg>',
  bolt:  _DICO_W+'<path d="M13 3L5 14h6l-1 7 8-11h-6z"/></svg>',
  sync:  _DICO_W+'<path d="M20 11a8 8 0 0 0-14-4.5L4 9"/><path d="M4 13a8 8 0 0 0 14 4.5L20 15"/>'
    +'<path d="M4 5v4h4M20 19v-4h-4"/></svg>',
  chev:  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" '
    +'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="display:block"><path d="M9 5l7 7-7 7"/></svg>'
};
function _dashBoardRow(icon, bg, fg, title, sub, n, onclick, n2){
  var active=(+String(n).replace(/,/g,''))>0;
  var chipBg=active?bg:'#F3F2EE', chipFg=active?fg:'#b7b1a6';
  return '<div onclick="'+onclick+'" style="display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:11px;background:'+(active?'#FBF9F5':'#FAFAF8')+';cursor:pointer">'
    +'<span style="width:26px;height:26px;border-radius:7px;background:'+chipBg+';display:inline-flex;align-items:center;justify-content:center;color:'+chipFg+';flex:none">'+(DASH_ICO[icon]||'')+'</span>'
    +'<div style="min-width:0;flex:1"><div style="font-size:12.5px;font-weight:600;color:'+(active?'#1a1a1a':'#9a958c')+'">'+title+'</div><div style="font-size:11px;color:#9a958c">'+sub+'</div></div>'
    +'<span style="font-size:13px;font-weight:700;color:'+(active?fg:'#c3beb4')+';font-family:Manrope,sans-serif;text-align:right;flex:none">'+n
      +(n2?('<small style="display:block;font-size:9px;font-weight:600;color:#9a958c;margin-top:1px">'+n2+'</small>'):'')+'</span>'
    +'<span style="color:#c3beb4;flex:none;display:inline-flex">'+DASH_ICO.chev+'</span></div>';
}
/* §dashLeft · ย่อเงินให้อ่านได้ในที่แคบ · ฿11,484,383 ไม่มีทางลงช่องกว้าง 60px
   และคนอ่านไม่ได้ต้องการหลักหน่วย ต้องการรู้ว่า "ล้านต้น ๆ หรือสิบล้าน" */
function _dashMoneyShort(v){
  v=+v||0; if(v>=1e6) return '฿'+(v/1e6).toFixed(v>=1e8?0:1)+'M';
  if(v>=1e4) return '฿'+Math.round(v/1e3)+'K'; return '฿'+Math.round(v).toLocaleString();
}
/* §dashV3 · สีเส้นทางจริงบางสีอ่อนมาก (Phi Phi Bamboo #ff9999) เอามาเป็นสีตัวหนังสือ
   บนพื้นขาวแล้วจาง · หรี่ลงจนความสว่างพอให้อ่านออก แต่ยังรู้ว่าเป็นสีอะไร */
function _dvInk(hex){
  var m=String(hex||'').replace('#','');
  if(m.length===3) m=m[0]+m[0]+m[1]+m[1]+m[2]+m[2];
  if(m.length<6) return '#2c2c2a';
  var r=parseInt(m.slice(0,2),16), g=parseInt(m.slice(2,4),16), b=parseInt(m.slice(4,6),16);
  for(var i=0;i<8 && (0.299*r+0.587*g+0.114*b)>146;i++){ r=r*0.86|0; g=g*0.86|0; b=b*0.86|0; }
  var h=function(v){ return ('0'+Math.max(0,Math.min(255,v)).toString(16)).slice(-2); };
  return '#'+h(r)+h(g)+h(b);
}
function _dashLiveB2BHtml(dx,F){ return _dashLiveFeedHtml(dx,F,'b2b'); }
function _dashLiveB2CHtml(dx,F){ return _dashLiveFeedHtml(dx,F,'b2c'); }
/* §b2cOne · "ใบนี้ขายเองหรือมาจากเอเยนต์" ต้องมีคำตอบเดียวทั้งระบบ
   เดิมกฎนี้เขียนซ่อนอยู่ใน _dashLiveFeedHtml ที่เดียว · พอหน้ารายงานต้องใช้
   แล้วเขียนใหม่เอง ตัวเลขสองหน้าจะเริ่มไม่ตรงกันโดยไม่มีใครรู้
   ยกออกมาไว้ตรงนี้ · ใครจะแยก B2B/B2C ต้องเรียกตัวนี้เท่านั้น */
function laIsB2C(b){
  if(!b) return false;
  if(String(b.id||'').indexOf('b2c_')===0) return true;
  /* §b2cHouse · ใบที่ซิงก์มาจากเว็บ B2C ถูกแขวนไว้ใต้ "เอเยนต์บ้าน" a_b2c
     ซึ่งชื่อในระบบคือ "Love Andaman" · ไม่ใช่เอเยนต์จริง เป็นบัญชีของเราเอง
     (note ในเรคอร์ดเขียนไว้ว่า House account · B2C online bookings)
     ถ้านับเป็น B2B ฟีดขายเองจะขึ้นศูนย์ทั้งที่ขายได้จริง 130 ใบ
     หน้า B2B channel ก็ตัดใบพวกนี้ออกด้วยเกณฑ์เดียวกันอยู่แล้ว */
  if(b.channelType==='b2c' || b.b2cChannel || b.agentId==='a_b2c') return true;
  if(!b.agentId) return true;
  var _a=(typeof sbGetAgent==='function') ? sbGetAgent(b.agentId) : null;
  /* เผื่อบัญชีบ้านถูกสร้างด้วย id อื่น · ในข้อมูลจริงมีรายการเดียวที่เข้าเงื่อนไขนี้ */
  if(_a && (String(_a.code||'').toUpperCase()==='B2C'
            || String(_a.market||'').toLowerCase()==='b2c')) return true;
  return !_a;
}
/* ══ §internal (2026-09-26) · ใบของบริษัทเอง · ไม่ใช่เอเยนต์ และไม่ใช่ B2C ══════
   ที่มา · ผู้ใช้ถามเอง · "Booking ที่เป็นของบริษัทเอง ไม่มี Agent และก็ไม่ได้เป็น B2C
   ซึ่งอาจจะมีเก็บเงินหรือไม่เก็บเงินก็ได้ ... อยากได้การ Track ข้อมูลส่วนนี้แยกกัน"

   สองมิติที่ต้องแยกกัน · ห้ามผูกเข้าด้วยกัน
     เหตุผล  อยู่ที่ purpose        แขกบริษัท / PR / ราคาพิเศษ / สวัสดิการ / ตรวจงาน
     เก็บเงินหรือไม่ อยู่ที่ยอดเงิน
   เพราะเหตุผลเดียวกันเก็บเงินก็ได้ ไม่เก็บก็ได้ · ถ้าเอามารวมเป็นค่าเดียวจะได้
   purpose บานปลายเป็นสิบค่าและยังตอบ "PR ที่เก็บเงินพิเศษ" ไม่ได้อยู่ดี

   ⚠ ตัวที่ถูกตัดออกจากยอดขายคือ "ใบของบริษัทเองที่ไม่เก็บเงิน" เท่านั้น
     ใบของเอเยนต์ปกติที่เป็น 0 บาท ไม่ตัด — นั่นคือข้อผิดพลาดของข้อมูลที่ต้องมองเห็น
     ไม่ใช่ทริปฟรี · ตัดให้ก็เท่ากับช่วยซ่อนของเสีย
   ⚠ ที่นั่ง · fill% · ความจุ · ต้นทุน · ใบงานเรือ/รถ · ทะเบียนอุทยาน ยังนับทุกใบ
     คนขึ้นเรือจริง กินที่นั่งจริง มีต้นทุนอาหาร/น้ำมันจริง
   ⚠ ใบแจ้งหนี้ · การรับเงิน · PFM ห้ามแตะ · ต้องโชว์เงินที่ค้างจริงเสมอ            */
var LA_INTERNAL_PURPOSE = {
  company_guest:   'แขกบริษัท',
  pr_foc:          'PR / Influencer',
  company_special: 'ราคาพิเศษ',
  staff_welfare:   'สวัสดิการพนักงาน',
  staff_inspection:'ตรวจงาน'
};
/* ใบนี้เป็นของบริษัทเองไหม · ดูสามทาง เพราะใบเก่าในระบบมีแต่ agent ยังไม่มี purpose
   (วัดจากข้อมูลจริง · 6 ใบบน a_staff ที่ purpose กับ staffId ว่างทั้งคู่)      */
function laIsInternalBk(b){
  if(!b) return false;
  if(LA_INTERNAL_PURPOSE[b.purpose]) return true;
  if(b.staffId) return true;
  var a=(typeof sbGetAgent==='function') ? sbGetAgent(b.agentId) : null;
  if(!a) return false;
  var m=String(a.market||'').toLowerCase();
  return m==='house' || m==='staff';
}
/* ยอดเงินของใบ · ของเดิมบรรทัดนี้ถูกพิมพ์ซ้ำอยู่สิบกว่าที่ · รวมมาไว้ที่เดียว */
function laBkMoney(b){
  if(!b) return 0;
  return (typeof acctBookingTotal==='function') ? (+acctBookingTotal(b)||0) : (+b.total||0);
}
function laIsInternalFree(b){ return laIsInternalBk(b) && laBkMoney(b)<=0; }
/* บัญชีบ้าน "ของบริษัท" ตัวเดียว · แคบกว่า laIsInternalBk ซึ่งคลุมทริปพนักงานด้วย
   (ทริปพนักงานใช้เรท rt_staff จริง · ใบบริษัทตั้งราคาเองทุกใบ สองอย่างนี้ต่างกัน) */
function laIsCompanyBk(b){
  if(!b || !b.agentId) return false;
  if(b.agentId==='a_company') return true;
  var a=(typeof sbGetAgent==='function') ? sbGetAgent(b.agentId) : null;
  return !!(a && (a.code==='COMPANY' || a.id==='a_company'));
}
function laInternalLabel(b){
  if(!b) return '';
  var p=LA_INTERNAL_PURPOSE[b.purpose];
  if(p) return p;
  return laIsInternalBk(b) ? 'ของบริษัท (ยังไม่ระบุเหตุผล)' : '';
}
window.LA_INTERNAL_PURPOSE=LA_INTERNAL_PURPOSE; window.laIsInternalBk=laIsInternalBk;
window.laBkMoney=laBkMoney; window.laIsInternalFree=laIsInternalFree;
window.laIsCompanyBk=laIsCompanyBk;
window.laInternalLabel=laInternalLabel;

function _dashLiveFeedHtml(dx,F,side){
  var BK=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]); var CXL=['cancelled','rejected','cancelled_weather'];
  var _isB2C=laIsB2C;
  var arr=BK.filter(function(b){
    if(!(b.schemaVer===2 && b.status!=='rejected')) return false;
    if(side==='b2b') return !_isB2C(b);
    if(side==='b2c') return _isB2C(b);
    return true;
  }).map(function(b){return {b:b, ts:_dashBkTs(b)};});
  arr.sort(function(x,y){return y.ts-x.ts;}); arr=arr.slice(0,12);
  var AV=['#E6F1FB|#185FA5','#EEEDFE|#534AB7','#FCEBEB|#A32D2D','#E7F5EC|#0A6B3F','#FAEEDA|#854F0B','#FBEAF0|#993556'];
  var rows='';
  arr.forEach(function(o,i){ var b=o.b; var a=(typeof sbGetAgent==='function')?sbGetAgent(b.agentId):null; var nm=a?(a.name||a.code||'Agent'):(b.b2cChannel||'B2C / Walk-in');
    /* §dashV3 · เดิมโชว์ชื่อ "กลุ่มเส้นทาง" (Phi Phi Bamboo) ซึ่งเป็นชื่อย่อของหลาย variant
       ในฟีดสดต้องรู้ว่าใบนี้เป็นรอบไหนจริง ๆ (by Speedboat / - FS / Early OTA) จึงใช้ชื่อเต็ม */
    var t0=(b.trips||[])[0]||{};
    var _r0=(typeof getRoute==='function'&&t0.routeId)?getRoute(t0.routeId):null;
    var rn=(_r0&&_r0.name)||(function(){ var f=(typeof bookingV2RouteFamily==='function'&&t0.routeId)?bookingV2RouteFamily(t0.routeId):null; return f?f.name:'—'; })();
    /* §livePax · ใบจองหนึ่งใบมีได้หลายทริป (แพ็กสองวัน · ทริปต่อเนื่อง)
       ของเดิมนับ pax จากทริปแรกใบเดียว คนของทริปที่เหลือหายไปเงียบ ๆ
       เงินไม่พลาดเพราะ acctBookingTotal คิดทั้งใบอยู่แล้ว · ที่พลาดคือหัวคน */
    var _trs=(b.trips||[]);
    var pax=0;
    if(typeof bookingV2PaxAllTot==='function') _trs.forEach(function(t){ pax+=bookingV2PaxAllTot(t.pax||{}); });
    var val=(typeof acctBookingTotal==='function')?acctBookingTotal(b):(b.total||0);
    var ini=(nm||'?').replace(/[^A-Za-z0-9ก-๙ ]/g,'').trim().split(/\s+/).map(function(w){return w[0];}).join('').slice(0,2).toUpperCase()||'?';
    var pair=AV[i%AV.length].split('|'); var isNew=o.ts>0 && (Date.now()-o.ts)<600000; var cx=CXL.indexOf(b.status)>=0;
    /* §liveVc · เลข voucher คือสิ่งที่คนใช้คุยกับเอเจนต์และใช้ค้นในระบบ
       ลำดับ voucherRef → code → id เหมือนที่ทุกหน้าในระบบใช้กัน (PFM · Travel Summary · ใบงาน)
       ของจริงยาวไม่เท่ากันมาก ("01158" ถึง "1385435725316487") จึงตัดท้ายที่ 18 ตัว
       และมี 420 ใบที่ไม่มี voucherRef เลย ตัวนั้นจะตกไปใช้ id ซึ่งเป็นเลขที่ค้นได้เหมือนกัน */
    var vcRaw=String(b.voucherRef||b.code||b.id||'');
    var vc=vcRaw.length>18?(vcRaw.slice(0,17)+'\u2026'):vcRaw;
    /* §dashV3 · สีเอเย่นต์ = สีที่ User ตั้งเองในหน้า By trip (a.color ผ่าน bookingV2AgentColor)
       ไม่ใช่ poSignColor ซึ่งเป็นสีคนละชุดของใบเซ็นไกด์ · เจ้าไหนยังไม่ได้ตั้ง
       bookingV2AgentColor จะคืนสีจากจานมาตรฐานแบบคงที่ต่อ id (ไม่สลับสีทุก render)
       ชิปขึ้น "ชื่อเอเย่นต์" ทุกใบ · ตัวย่อสองตัวอ่านไม่ออกว่าเจ้าไหน */
    var _rc=(_r0&&_r0.color)||'#7d7a74';
    var rcol=_dvInk(_rc);
    var mark;
    if(_isB2C(b)){
      /* §b2cHouse · ใบที่ซิงก์มาจากเว็บขึ้นโลโก้ · ใบที่คีย์เองใต้บัญชีบ้าน
         ขึ้นเป็นชิปชื่อธรรมดา · สองแบบนี้ต่างกันจริง ไม่ต้องทำให้เหมือนกัน */
      mark=(typeof laAgencyMark==='function' && /^b2c_/.test(String(b.id||'')))
        ? laAgencyMark(b,13,{inline:true,margin:false,pad:'3px 6px',radius:'7px'})
        : '<span class="dv-lvmk" style="background:#FDE6EE;color:#8C2D52">'+(nm||'B2C')+'</span>';
    } else {
      /* เอาเฉพาะสีที่ User ตั้งเองจริง ๆ (a.color จากหน้า By trip)
         bookingV2AgentColor จะเดาสีจากจานมาตรฐานให้ถ้าไม่ได้ตั้ง — ในฟีดนี้ไม่เอา
         เพราะสีเดา ๆ เต็มชิปบนการ์ดขาวจะกลบทุกอย่างในแถว และไม่ได้แปลว่าอะไรเลย
         เจ้าที่ยังไม่ได้ตั้งสี ใช้ชิปสีกลาง — พอ User ไปตั้งสีในหน้า By trip ก็ขึ้นเอง */
      var _ag=(typeof sbGetAgent==='function')?sbGetAgent(b.agentId):null;
      var agc=(_ag&&_ag.color)||'';
      mark='<span class="dv-lvmk" style="background:'+(agc||'#F2EFEA')+';color:'
        +((agc&&typeof bookingV2ContrastInk==='function')?bookingV2ContrastInk(agc):'#5f5c56')+'" title="'
        +String(nm||'').replace(/"/g,'&quot;')+'">'+(nm||'—')+'</span>';
    }
    var dtxt=(typeof _dashDateShort==='function')?_dashDateShort(t0.date):(t0.date||'');
    /* สองบรรทัด · บรรทัดบน = ทริป + เงิน · บรรทัดล่าง = วันเดินทาง · จำนวน · เลข voucher
       ใครจองอยู่ในชิปสีทางซ้ายแล้ว ไม่ต้องเขียนซ้ำอีกบรรทัด */
    rows+='<div class="dv-lv'+(cx?' cx':'')+'" onclick="dashOpenBooking(\''+b.id+'\')">'
      +'<span class="dv-lvm">'+mark+'</span>'
      +'<span class="dv-lvtx">'
        +'<span class="rt" style="color:'+rcol+'">'+rn+(cx?' <em>· '+laT('ยกเลิก')+'</em>':'')+'</span>'
        +'<span class="dt">'+dtxt+(_trs.length>1?(' +'+(_trs.length-1)):'')+' &middot; '+pax+' pax'
          +(vc?(' &middot; <b title="'+vcRaw.replace(/"/g,'&quot;')+'">'+vc+'</b>'):'')+'</span>'
      +'</span>'
      +'<span class="dv-lvrt"><span class="m">&#3647;'+Math.round(val).toLocaleString()+'</span>'
        +'<span class="t">'+(isNew?'<b>NEW</b> ':'')+_dashAgo(o.ts)+'</span></span>'
    +'</div>';
  });
  if(!rows) rows='<div style="font-size:12px;color:#9a958c;text-align:center;padding:14px 0">'+laT('ยังไม่มี booking')+'</div>';
  /* แถบสรุปหัวฟีด · จำนวนใบ / pax / ยอดเงิน ของ "วันที่เลือกอยู่" ไม่ใช่ทั้งกอง */
  var _sd=(window._dashDate||TODAY_STR), _sN=0,_sP=0,_sM=0,_sA={}, _sL=[];
  var _sX=0;   /* §internal · ใบของบริษัทเองที่ไม่เก็บเงิน · ถูกตัดออกจากยอด */
  BK.forEach(function(b){
    if(!(b.schemaVer===2 && CXL.indexOf(b.status)<0)) return;
    if(side==='b2b' && _isB2C(b)) return;
    if(side==='b2c' && !_isB2C(b)) return;
    if(_dashBkDay(b)!==_sd) return;      /* §liveDay · วันที่เข้าระบบ ไม่ใช่วันที่บนใบ */
    /* §livePax · เหมือนกับในแถว · รวมหัวคนทุกทริปของใบนั้น */
    (b.trips||[]).forEach(function(t){
      _sP+=(typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(t.pax||{}):0; });
    /* §internal · ใบของบริษัทเองที่ไม่เก็บเงิน ไม่ใช่ยอดขาย · ไม่นับทั้งตัวตั้งและตัวหาร
       ยังอยู่ในรายการข้างล่างและยังกินที่นั่งตามปกติ · นับไว้เพื่อบอกบนจอว่าตัดไปกี่ใบ */
    if(typeof laIsInternalFree==='function' && laIsInternalFree(b)){ _sX++; return; }
    _sN++;
    var _bv=(typeof laBkMoney==='function')?laBkMoney(b):(+b.total||0);
    _sM+=_bv;
    if(b.agentId) _sA[b.agentId]=1;
    /* §liveAudit · รายการข้างล่างเป็น "12 ใบล่าสุด" ไม่ได้กรองวัน และรวมใบที่ยกเลิกด้วย
       ส่วนแถวสรุปนับเฉพาะใบของวันที่เลือกและไม่เอาใบยกเลิก · สองชุดนี้จึงบวกไม่ตรงกัน
       เก็บว่ายอดนี้มาจากใบไหนบ้าง แล้วเอาไปใส่ไว้ในคำบรรยายของตัวเลข
       จะได้ตรวจได้จากหน้าจอจริงโดยไม่ต้องเปิดฐานข้อมูล */
    _sL.push(String(b.voucherRef||b.code||b.id||'?')+' '+Math.round(_bv).toLocaleString());
  });
  var _mShort=function(v){ v=+v||0; return v>=1000000?('฿'+(v/1000000).toFixed(1)+'M'):(v>=1000?('฿'+Math.round(v/1000)+'k'):('฿'+Math.round(v))); };
  var head=''
    +'<div class="dv-lvhd" onclick="dashOpenDayDetail(\''+side+'\')">'
      +'<span class="s" title="'+(laT('นับตามเวลาที่ใบเข้าระบบ')+' \u00b7 '+(_sL.length
          ? (_sL.join(' \u00b7 ')+' '+laT('บาท'))
          : laT('ยังไม่มีใบเข้ามา'))).replace(/"/g,'&quot;')
        +'"><b>'+_sN+'</b><i>'+laT('ใบวันนี้')+'</i></span><span class="sep"></span>'
      +'<span class="s"><b>'+_sP+'</b><i>pax</i></span><span class="sep"></span>'
      +'<span class="s" title="'+Math.round(_sM).toLocaleString()+' '+laT('บาท')
        +(_sL.length?(' = '+_sL.join(' + ')):'')
        +'"><b>'+_mShort(_sM)+'</b><i>'+laT('ยอดวันนี้')+'</i></span><span class="sep"></span>'
      /* §internal · ถ้าไม่บอกว่าตัดไปกี่ใบ เลขบนหัวจะไม่ตรงกับแถวที่เห็นข้างล่าง */
      +(_sX?('<span class="s" title="'+laT('ใบของบริษัทเองที่ไม่เก็บเงิน · ยังอยู่ในรายการและยังกินที่นั่ง แต่ไม่นับเป็นยอดขาย').replace(/"/g,'&quot;')
        +'"><b class="dim">'+_sX+'</b><i>'+laT('ไม่นับยอด')+'</i></span><span class="sep"></span>'):'')
      +'<span class="s"><b>'+(side==='b2c'?_mShort(_sN?_sM/_sN:0):Object.keys(_sA).length)+'</b><i>'+(side==='b2c'?laT('เฉลี่ย / ใบ'):laT('เอเย่นต์'))+'</i></span>'
    +'</div>';
  return '<div class="dv-c" style="'+F+'padding:0 12px 12px">'
    +'<div class="dv-ct"><span class="big" style="color:'+(side==='b2c'?'#8C2D52':'#12518F')+'">Live bookings</span>'
      +(side==='b2b'?'<span class="dv-cnt" style="background:#E6F1FB;color:#12518F">B2B &middot; '+laT('เอเย่นต์')+'</span>':'')
      +(side==='b2c'?'<span class="dv-cnt" style="background:#FDE6EE;color:#8C2D52">B2C &middot; '+laT('ขายเอง')+'</span>':'')
      +'<span class="sp"></span>'
      +'<span style="display:inline-flex;align-items:center;gap:5px;font-size:10px;font-weight:800;color:#0F6E56;letter-spacing:0;text-transform:none"><span style="width:7px;height:7px;border-radius:50%;background:#2F9E5B;animation:dashlvpulse 1.4s infinite"></span>live</span>'
    +'</div>'
    +head
    +'<div class="dv-lvlist">'+rows+'</div>'
    /* §dayDetail · ทางเข้าป๊อปอัป · ท้ายการ์ดเป็นที่ของ "ข้อมูลเกี่ยวกับฟีดนี้" อยู่แล้ว
       ปุ่มอยู่ตรงนั้นถูกที่กว่าหัวการ์ด และไม่ไปเบียดป้าย B2B/B2C ให้ตกบรรทัด */
    +'<div class="dv-sync"><span class="sy">'+DASH_ICO.sync+laT('อัปเดตเองไม่ต้องรีเฟรช')+'</span>'
      +'<span class="dv-ddbt" onclick="dashOpenDayDetail(\''+side+'\')" '
      +'title="'+laT('ดูใบจองทั้งหมดของวันนี้ แยก B2C / B2B')+'">'+laT('รายละเอียดทั้งวัน')+' &rsaquo;</span></div></div>';
}

/* ══ §dayDetail · "รายละเอียดทั้งวัน" ที่ห้อยจากการ์ด Live bookings ═══════
   การ์ดฟีดตอบได้แค่ "ล่าสุดมีอะไรเข้ามา" — โชว์ 12 ใบท้ายสุด ไม่กรองวัน และ
   รวมใบที่ยกเลิกด้วย · ส่วนแถบสรุปหัวฟีดนับเฉพาะใบของวันที่เลือกและไม่เอาใบยกเลิก
   (§liveAudit อธิบายไว้ว่าสองชุดนี้บวกไม่ตรงกันโดยตั้งใจ) · ผลคือไม่มีที่ไหน
   ในระบบตอบได้เลยว่า "ทั้งวันนี้เข้ามาอะไรบ้าง" — ต้องไปเปิดหน้า Booking แล้วกรองเอง
   ป๊อปอัปนี้คือที่นั้น · กฎที่ยึด:
   · แยก B2C/B2B ด้วย laIsB2C ตัวเดียวกับที่ฟีดใช้ (§b2cOne) ป๊อปอัปกับการ์ด
     จะได้ไม่มีวันขึ้นตัวเลขคนละชุด
   · "วันไหน" ใช้ _dashBkDay = วันที่ใบเข้าระบบ ไม่ใช่ bookingDate (§liveDay)
     ตัวเดียวกับแถบสรุปหัวฟีด · ใบที่คีย์ย้อนหลังจึงไม่โผล่มาปนในยอดวันนี้
   · ยอดเงินใช้ acctBookingTotal (รวม feeItems) เหมือนทุกหน้าที่พูดเรื่องเงิน */

/* §b2cOne · ช่องทางที่ลูกค้าทักเข้ามาของใบ B2C · ตัวอ่านตัวเดียวเหมือน laIsB2C
   ของจริงเก็บไว้สองที่: b2cChannel (ใบใหม่) กับบรรทัด note ที่เว็บเขียนมาให้
   รูปแบบ "B2C · Line OA · LOV-xxxxx · ..." · ใครจะอ่านช่องทางต้องเรียกตัวนี้ */
function laB2CChannel(b){
  if(!b) return '';
  if(b.b2cChannel) return String(b.b2cChannel).trim();
  /* §b2cChan · บรรทัด note ที่เว็บเขียนมามีสองแบบ · ต่างกันแค่มีช่องทางหรือไม่มี
       มีช่องทาง : "B2C · Line OA · LOV-2892592 · Day Trip - Phi Phi - Maiton"
       ไม่มี     : "B2C · LOV-2766863 · Day Trip - Phi Phi Island"
     ช่องที่สองจึงเป็นช่องทาง "เฉพาะตอนที่มันไม่ใช่เลขที่ใบ"
     ของเดิมหยิบช่องที่สองมาดื้อ ๆ · ใบ 84 ใบที่ไม่ได้ติดช่องทางไว้เลยกลายเป็น
     ช่องทางชื่อ LOV-xxxxxxx ใบละช่อง ไปกองอยู่ในการ์ด "ช่องทางที่ลูกค้าทักเข้ามา"
     84 แถว ทั้งที่ช่องทางจริงมีแค่ 6 แบบ
     ⚠ ใบพวกนี้มาจากทั้ง b2c_sync และคนคีย์เอง (BD 52 · Love* 9 · sync 23)
       ไม่ได้มาจากทางเดียว จึงเดาแทนไม่ได้ว่าเป็น Website — ต้องขึ้นว่าไม่ได้ระบุ
       ตัวเลขนี้เป็นของที่ต้องเห็น ไม่ใช่ของที่ต้องซ่อน */
  var segs=String(b.note||'').split('·').map(function(x){ return x.trim(); });
  if(segs[0]==='B2C' && segs[1]){
    var s1=segs[1];
    var isRef=(s1===String(b.voucherRef||'')) || /^[A-Za-z]{0,5}-?\d{4,}$/.test(s1);
    return isRef ? 'ไม่ได้ระบุช่องทาง' : s1;
  }
  if(/^b2c_/.test(String(b.id||''))) return 'ไม่ได้ระบุช่องทาง';
  return 'คีย์เอง';
}

/* ใบทั้งหมดที่ "เข้าระบบ" ในวันที่เลือกอยู่ · ใหม่สุดอยู่บน · รวมใบที่ยกเลิก
   (ทำเครื่องหมายไว้ ไม่ตัดทิ้ง — คนดูต้องรู้ว่าวันนี้มีใบหลุดไปกี่ใบด้วย) */
/* ══ §ddRange · ช่วงวันที่ที่ป๊อปอัปกำลังดู ═════════════════════════════════
   เก็บแยกจาก _dashDate ของหน้า Dashboard · หน้าหลังเป็นมุมมอง "วันเดียว" เสมอ
   (ปฏิทินที่นั่ง · Boat Operating · Bookings/day ล้วนผูกกับวันเดียว) ถ้าเอาช่วง
   ไปยัดใส่ _dashDate หน้าหลังจะแปลไม่ออกทั้งหน้า
   ช่วงที่ยาววันเดียวยังผูกกันอยู่เหมือนเดิม — เลื่อนวันในป๊อปอัปแล้วหน้าหลังตามด้วย
   พอเป็นช่วงจริง ๆ ถึงปล่อยมือ เพราะไม่มีวันเดียวให้หน้าหลังไปอยู่ */
function _ddYMD(d){
  /* ห้ามใช้ toISOString().slice(0,10) — UTC ถอยกลับไปวันก่อนหน้าที่ +07:00 */
  return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
}
function _ddAddDays(ymd,n){ var d=new Date(ymd+'T00:00:00'); d.setDate(d.getDate()+(+n||0)); return _ddYMD(d); }
function _ddSpan(a,b){ return Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000)+1; }
function _ddRg(){
  var ds=(window._dashDate||TODAY_STR);
  if(!window._ddFrom||!window._ddTo){ window._ddFrom=ds; window._ddTo=ds; }
  if(window._ddFrom>window._ddTo){ var t=window._ddFrom; window._ddFrom=window._ddTo; window._ddTo=t; }
  return {from:window._ddFrom, to:window._ddTo, days:_ddSpan(window._ddFrom,window._ddTo)};
}
/* ป้ายวันบนหัว · วันเดียวอ่านแบบเดิมทุกอย่าง · เป็นช่วงแล้วเลขวันเดี่ยวไม่มีความหมาย
   จึงกลายเป็นช่วง และบรรทัดชื่อวันกลายเป็นจำนวนวัน ซึ่งเป็นสิ่งที่ต้องรู้แทน */
function _ddRgLabel(rg){
  var WD=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var MO=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER',
          'OCTOBER','NOVEMBER','DECEMBER'];
  var MS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var a=new Date(rg.from+'T00:00:00'), b=new Date(rg.to+'T00:00:00');
  if(rg.days<=1) return {num:String(a.getDate()), wk:WD[a.getDay()],
    mo:MO[a.getMonth()]+' '+a.getFullYear(), wide:false};
  if(a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth())
    return {num:a.getDate()+'–'+b.getDate(), wk:laTp('{0} วัน', rg.days),
      mo:MO[a.getMonth()]+' '+a.getFullYear(), wide:true};
  if(a.getFullYear()===b.getFullYear())
    return {num:a.getDate()+' '+MS[a.getMonth()]+' – '+b.getDate()+' '+MS[b.getMonth()],
      wk:laTp('{0} วัน', rg.days), mo:String(a.getFullYear()), wide:true};
  return {num:a.getDate()+' '+MS[a.getMonth()]+' '+String(a.getFullYear()).slice(2)
      +' – '+b.getDate()+' '+MS[b.getMonth()]+' '+String(b.getFullYear()).slice(2),
    wk:laTp('{0} วัน', rg.days), mo:'', wide:true};
}
/* ปุ่มลัด · ยึดกับ "วันนี้จริง" ไม่ใช่วันที่กำลังดูอยู่ — "7 วัน" ที่คนพูดถึง
   หมายถึงเจ็ดวันล่าสุดเสมอ · อยากย้อนไปช่วงก่อนหน้าใช้ปุ่ม ‹ เลื่อนทีละช่วง */
function _ddPresets(){
  var t=TODAY_STR;
  return [ {k:'d1',  n:laT('วันนี้'),   from:t,                to:t},
           {k:'d7',  n:laT('7 วัน'),    from:_ddAddDays(t,-6), to:t},
           {k:'d30', n:laT('30 วัน'),   from:_ddAddDays(t,-29),to:t},
           {k:'mtd', n:laT('เดือนนี้'), from:t.slice(0,8)+'01',to:t} ];
}
window.dashDayDetailPreset=function(k){
  var p=_ddPresets().filter(function(x){return x.k===k;})[0]; if(!p) return;
  window._ddFrom=p.from; window._ddTo=p.to; window._ddShowAll=false;
  if(p.from===p.to && typeof setDashDate==='function') setDashDate(p.from);
  window._ddPaint();
};
window.dashDayDetailSetRange=function(which,v){
  if(!v) return;
  if(which==='from') window._ddFrom=v; else window._ddTo=v;
  window._ddShowAll=false;
  var rg=_ddRg();
  if(rg.days===1 && typeof setDashDate==='function') setDashDate(rg.from);
  window._ddPaint();
};
window.dashDayDetailShowAll=function(){ window._ddShowAll=true; window._ddPaint(); };

function _ddRows(){
  var BK=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]);
  var CXL=['cancelled','rejected','cancelled_weather'];
  var rg=_ddRg();
  var out=[];
  BK.forEach(function(b){
    if(b.schemaVer!==2) return;
    var d=_dashBkDay(b);
    if(d<rg.from||d>rg.to) return;
    var trs=(b.trips||[]).map(function(t){
      var r=(typeof getRoute==='function'&&t.routeId)?getRoute(t.routeId):null;
      return {route:(r&&r.name)||t.routeId||'—', color:(r&&r.color)||'#7d7a74',
        rid:t.routeId||'',   /* §ddExec · ใช้นับ "+N ที่คีย์วันนี้" ลงช่องเส้นทาง×วัน */
        date:t.date, mode:t.bookingMode||'seat',
        pax:(typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(t.pax||{}):0};
    });
    var b2c=laIsB2C(b);
    var a=(typeof sbGetAgent==='function')?sbGetAgent(b.agentId):null;
    out.push({id:b.id, vc:String(b.voucherRef||b.code||b.id||''),
      side:b2c?'b2c':'b2b', agentId:b.agentId||'',
      agent:b2c?'Love Andaman':((a&&(a.name||a.code))||b.agentId||'—'),
      agentColor:(a&&a.color)||'', channel:b2c?laB2CChannel(b):'',
      lead:b.leadPax||'', nat:b.leadNationality||'',
      hotel:b.hotelName||b.pickupArea||'',
      cxl:CXL.indexOf(b.status)>=0, ts:_dashBkTs(b),
      pax:trs.reduce(function(s,t){return s+t.pax;},0),
      val:(typeof laBkMoney==='function')?laBkMoney(b):(+b.total||0),
      /* §internal · ติดธงไว้ที่แถว · ตัวสรุปข้างบนข้ามแถวพวกนี้ แต่ตารางยังโชว์
         (เห็นใบได้ แต่ไม่ถูกนับเป็นยอดขาย) · ป้ายบอกเหตุผลอยู่บนแถวด้วย */
      intFree:(typeof laIsInternalFree==='function')?laIsInternalFree(b):false,
      intLbl:(typeof laInternalLabel==='function')?laInternalLabel(b):'',
      trips:trs});
  });
  out.sort(function(x,y){return y.ts-x.ts;});
  return out;
}
function _ddAgg(rows,keyFn,colFn){
  var m={};
  rows.forEach(function(r){ var k=keyFn(r); if(k==null||k==='') return;
    if(!m[k]) m[k]={k:k,n:0,pax:0,val:0,col:colFn?colFn(r):''};
    m[k].n++; m[k].pax+=r.pax; m[k].val+=r.val; });
  return Object.keys(m).map(function(k){return m[k];})
    .sort(function(a,b){ return (b.val-a.val)||(b.n-a.n); });
}
/* แท่งเรียงอันดับ · ความยาว = ยอดขาย (วัดอย่างเดียว) · สีคือ "ตัวมันเอง"
   เส้นทางใช้สีเส้นทางจริง เอเย่นต์ใช้สีที่ User ตั้งไว้ในหน้า By trip
   ทั้งคู่ต้องผ่าน _dvInk ก่อน — สีชิปหลายสีจางเกินกว่าจะเป็นแท่งบนพื้นขาว */
function _ddBars(list,opt){
  opt=opt||{};
  var esc=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
  if(!list.length) return '<div class="dv-ddnone">'+laT('ไม่มีข้อมูล')+'</div>';
  var max=1; list.forEach(function(x){ if(x.val>max) max=x.val; });
  return list.slice(0,opt.top||8).map(function(x){
    var w=Math.max(2,Math.round(x.val/max*100));
    var c=x.col||opt.color||'#2E9B72';
    var lb=opt.label?opt.label(x.k):x.k;
    return '<div class="dv-ddbr" title="'+esc(x.k)+' · '+laTp('{0} ใบ', x.n)+' · '+x.pax+' pax · '
        +'฿'+Math.round(x.val).toLocaleString()+'">'
      +'<span class="l">'+esc(lb)+'</span>'
      +'<span class="tr"><i style="width:'+w+'%;background:'+c+'"></i></span>'
      +'<span class="v">'+_dashMoneyShort(x.val)+'<em>'+laTp('{0} ใบ', x.n)+' · '+x.pax+' pax</em></span></div>';
  }).join('');
}
/* เวลาที่ใบเข้ามา · 06:00–23:00 พอ · ก่อนหกโมงแทบไม่มีและกินที่ฟรี */
/* ช่วงหลายวัน · แท่งละวัน · ป้ายวันโผล่ห่าง ๆ พอให้รู้ว่าอยู่ตรงไหนของช่วง
   ไม่จับกลุ่มเป็นสัปดาห์ แม้ช่วงยาว — flex บีบแท่งให้เองและยังเห็นรูปทรงอยู่ */
function _ddDaily(rows,rg){
  var m={}, i, d=rg.from, ks=[];
  while(d<=rg.to && ks.length<400){ m[d]=0; ks.push(d); d=_ddAddDays(d,1); }
  rows.forEach(function(r){ if(r.ts){ var k=_ddYMD(new Date(r.ts)); if(k in m) m[k]++; } });
  var mx=1; ks.forEach(function(k){ if(m[k]>mx) mx=m[k]; });
  var every=Math.max(1,Math.ceil(ks.length/8)), out='';
  for(i=0;i<ks.length;i++){ var v=m[ks[i]];
    out+='<span class="dv-ddhb'+(v?'':' z')+'" title="'+ks[i]+' · '+laTp('{0} ใบ', v)+'">'
      +'<i style="height:'+(v?Math.max(8,Math.round(v/mx*100)):2)+'%"></i>'
      +'<u>'+((i%every===0)?ks[i].slice(8):'')+'</u></span>'; }
  return '<div class="dv-ddhr">'+out+'</div>';
}
function _ddHours(rows){
  var h=[],i; for(i=0;i<24;i++) h.push(0);
  rows.forEach(function(r){ if(r.ts) h[new Date(r.ts).getHours()]++; });
  var mx=1; for(i=6;i<=23;i++) if(h[i]>mx) mx=h[i];
  var out='';
  for(i=6;i<=23;i++){ var v=h[i];
    out+='<span class="dv-ddhb'+(v?'':' z')+'" title="'+('0'+i).slice(-2)+':00 · '+laTp('{0} ใบ', v)+'">'
      +'<i style="height:'+(v?Math.max(8,Math.round(v/mx*100)):2)+'%"></i>'
      +'<u>'+(i%3===0?('0'+i).slice(-2):'')+'</u></span>'; }
  return '<div class="dv-ddhr">'+out+'</div>';
}
function _ddList(rows){
  var esc=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
  if(!rows.length) return '<div class="dv-ddnone" style="padding:22px 0">'+laT('ยังไม่มีใบจองเข้ามา')+'</div>';
  return rows.map(function(r){
    var t0=r.trips[0]||{}; var more=r.trips.length>1?(' +'+(r.trips.length-1)):'';
    var ink=(r.agentColor&&typeof bookingV2ContrastInk==='function')?bookingV2ContrastInk(r.agentColor):'#5f5c56';
    var chip=(r.side==='b2c')
      ? '<span class="dv-ddmk" style="background:#FDE6EE;color:#8C2D52">'+esc(r.channel||'B2C')+'</span>'
      : '<span class="dv-ddmk" style="background:'+(r.agentColor||'#F2EFEA')+';color:'+ink
        +'" title="'+esc(r.agent)+'">'+esc(r.agent)+'</span>';
    var tm=r.ts?(function(){var d=new Date(r.ts);
      return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2);})():'—';
    var vc=r.vc.length>16?(r.vc.slice(0,15)+'…'):r.vc;
    return '<div class="dv-ddrow'+(r.cxl?' cx':'')+'" onclick="dashDayDetailGo(\''+r.id+'\')">'
      +'<span class="tm">'+tm+'</span><span class="mk">'+chip+'</span>'
      +'<span class="tx"><b style="color:'+_dvInk(t0.color)+'">'+esc(t0.route||'—')
        +(r.cxl?' <em>· '+laT('ยกเลิก')+'</em>':'')+(t0.mode==='charter'?' <s>'+laT('เหมาลำ')+'</s>':'')
        /* §internal · ป้ายบอกว่าใบนี้เป็นของบริษัทเองและไม่ถูกนับเป็นยอดขาย
           ถ้าไม่บอก คนจะเห็นแถว ฿0 แล้วคิดว่าระบบคิดเงินพลาด */
        +(r.intFree?' <s class="ddint" title="'+laT('ไม่นับเป็นยอดขาย · ที่นั่งกับต้นทุนยังนับ').replace(/"/g,'&quot;')+'">'+esc(r.intLbl||laT('ของบริษัท'))+'</s>':'')+'</b>'
        +'<i>'+esc(r.lead||'—')+(r.nat?(' · '+esc(r.nat)):'')
        +(r.hotel?(' · '+esc(r.hotel)):'')+'</i></span>'
      +'<span class="dt">'+_dashDateShort(t0.date)+more+'</span>'
      +'<span class="px">'+r.pax+'</span>'
      +'<span class="vc" title="'+esc(r.vc)+'">'+esc(vc)+'</span>'
      +'<span class="mn">฿'+Math.round(r.val).toLocaleString()+'</span></div>';
  }).join('');
}
function _ddSum(rows,side){
  /* §internal · ยอดขาย/จำนวนใบ/เฉลี่ย ไม่นับใบของบริษัทเองที่ไม่เก็บเงิน
     ตัวหารต้องลดตามด้วย ไม่งั้นเฉลี่ยต่อใบจะเพี้ยนไปอีกทาง */
  var free=rows.filter(function(r){return r.side===side && !r.cxl && r.intFree;}).length;
  var ok=rows.filter(function(r){return r.side===side && !r.cxl && !r.intFree;});
  var ag={}; ok.forEach(function(r){ if(r.agentId) ag[r.agentId]=1; });
  var val=0,pax=0; ok.forEach(function(r){ val+=r.val; pax+=r.pax; });
  return {n:ok.length, pax:pax, val:val, avg:ok.length?val/ok.length:0, free:free,
    ag:Object.keys(ag).length,
    cxl:rows.filter(function(r){return r.side===side && r.cxl;}).length};
}
/* การ์ดสรุปสองใบอยู่คู่กันตลอด · นั่นคือทั้งหมดของคำว่า "แยก B2C / B2B"
   ถ้าให้สลับดูทีละฝั่ง คนจะเทียบสัดส่วนไม่ได้ ซึ่งเป็นสิ่งเดียวที่อยากรู้จากหน้านี้
   กดการ์ดใบไหน = ส่วนซอยข้างล่างสลับไปฝั่งนั้น */
function _ddSumCard(side,S,totVal,on){
  var c=(side==='b2c')?{ink:'#8C2D52',bg:'#FDE6EE',bar:'#C2557C'}
                      :{ink:'#12518F',bg:'#E6F1FB',bar:'#3E7FBF'};
  var sh=totVal?Math.round(S.val/totVal*100):0;
  var last=(side==='b2c')
    ? {v:S.cxl, k:laT('ยกเลิก'), dim:!S.cxl}
    : {v:S.ag,  k:laT('เอเย่นต์'), dim:false};
  return '<div class="dv-c dv-ddsum'+(on?' on':'')+'" data-side="'+side+'" '
      +'onclick="dashDayDetailPick(\''+side+'\')">'
    +'<div class="dv-ddsh"><span class="big" style="color:'+c.ink+'">'
      +(side==='b2c'?('B2C · '+laT('ขายเอง')):('B2B · '+laT('เอเย่นต์')))+'</span>'
      +'<span class="dv-cnt" style="background:'+c.bg+';color:'+c.ink+'">'
        +(_ddRg().days>1?laTp('{0}% ของยอดช่วงนี้', sh):laTp('{0}% ของยอดวันนี้', sh))+'</span></div>'
    +'<div class="dv-ddsv">'
      +'<span class="s"><b>'+S.n+'</b><i>'+laT('ใบ')+'</i></span><span class="sep"></span>'
      +'<span class="s"><b>'+S.pax+'</b><i>pax</i></span><span class="sep"></span>'
      +'<span class="s"><b>'+_dashMoneyShort(S.val)+'</b><i>'+laT('ยอดขาย')+'</i></span><span class="sep"></span>'
      +'<span class="s"><b>'+_dashMoneyShort(S.avg)+'</b><i>'+laT('เฉลี่ย / ใบ')+'</i></span><span class="sep"></span>'
      +'<span class="s"><b'+(last.dim?' class="dim"':'')+'>'+last.v+'</b><i>'+last.k+'</i></span>'
      /* §internal · ตัวเลขบนการ์ดไม่นับใบพวกนี้ · ต้องบอกว่าตัดไปกี่ใบ ไม่งั้นจะขัดกับตารางข้างล่าง */
      +(S.free?('<span class="sep"></span><span class="s" title="'+laT('ไม่นับเป็นยอดขาย · ที่นั่งกับต้นทุนยังนับ').replace(/"/g,'&quot;')
        +'"><b class="dim">'+S.free+'</b><i>'+laT('ไม่นับยอด')+'</i></span>'):'')
    +'</div>'
    +'<div class="dv-ddshb"><i style="width:'+sh+'%;background:'+c.bar+'"></i></div></div>';
}
function _ddSideBlock(rows,side){
  var esc=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
  var rg=_ddRg();
  var all=rows.filter(function(r){return r.side===side;});
  var ok=all.filter(function(r){return !r.cxl;});
  var byRoute=_ddAgg(ok,function(r){return (r.trips[0]||{}).route;},
                        function(r){return _dvInk((r.trips[0]||{}).color);});
  var byMonth=_ddAgg(ok,function(r){return String((r.trips[0]||{}).date||'').slice(0,7);});
  byMonth.sort(function(a,b){ return a.k<b.k?-1:1; });
  var byWho=(side==='b2c')
    ? _ddAgg(ok,function(r){return r.channel;})
    : _ddAgg(ok,function(r){return r.agent;},function(r){return r.agentColor?_dvInk(r.agentColor):'';});
  var byNat=_ddAgg(ok,function(r){return r.nat||'—';});
  var shown=window._ddShowAll?all:all.slice(0,_DD_CAP);
  var MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var moLbl=function(ym){ var p=String(ym).split('-');
    return (MO[(+p[1]||1)-1]||p[1])+' '+(p[0]||''); };
  /* ทุกใบในแถวนี้วัดด้วยไม้บรรทัดเดียวกัน = ยอดขาย · ความยาวแท่งจึงเทียบข้ามการ์ดได้
     สีเป็นของ "การ์ด" ไม่ใช่ของอันดับ — เส้นทางใช้สีเส้นทางจริง ที่เหลือใบละสี */
  return '<div class="dv-ddg4">'
    +'<div class="dv-c dv-ddcard"><div class="dv-ddh">'+laT('เส้นทาง')+'<span>'+laTp('{0} เส้นทาง', byRoute.length)+'</span></div>'
      +_ddBars(byRoute,{top:9})+'</div>'
    +'<div class="dv-c dv-ddcard"><div class="dv-ddh">'
      +(side==='b2c'?laT('ช่องทางที่ลูกค้าทักเข้ามา'):laT('เอเย่นต์'))+'<span>'
      +(side==='b2c'?laTp('{0} ช่องทาง', byWho.length):laTp('{0} เจ้า', byWho.length))+'</span></div>'
      +_ddBars(byWho,{top:9,color:(side==='b2c'?'#C2557C':'#3E7FBF')})+'</div>'
    +'<div class="dv-c dv-ddcard">'
      +'<div class="dv-ddh">'+laT('เดือนที่จะเดินทาง')+'<span>'+laTp('{0} เดือน', byMonth.length)+'</span></div>'
      +_ddBars(byMonth,{top:9,color:'#2E9B72',label:moLbl})
      +'<div class="dv-ddh2">'+(rg.days>1?laT('ใบที่เข้ามาแต่ละวัน'):laT('เวลาที่ใบเข้ามา'))+'</div>'
      +(rg.days>1?_ddDaily(ok,rg):_ddHours(ok))
    +'</div>'
    +'<div class="dv-c dv-ddcard"><div class="dv-ddh">'+laT('สัญชาติผู้จอง')+'<span>'
      +laTp('{0} สัญชาติ', byNat.length)+'</span></div>'
      +_ddBars(byNat,{top:9,color:'#7C6BA8'})+'</div>'
    +'</div>'
    /* §ddRange · ช่วง 30 วันของจริงมีราวพันกว่าใบ · วาดทุกแถวทำให้กดสลับฝั่งหน่วง
       ตัดที่ _DD_CAP แล้วบอกตรง ๆ ว่าตัด พร้อมปุ่มให้กดดูทั้งหมดถ้าอยากได้จริง
       ตัวเลขสรุปข้างบนนับจากทุกใบเสมอ ไม่ได้นับแค่แถวที่วาด */
    +'<div class="dv-c dv-ddlist"><div class="dv-ddh">'
      +(rg.days>1?laT('ใบจองทั้งหมดในช่วงนี้'):laT('ใบจองทั้งหมดของวันนี้'))
      +'<span>'+laTp('{0} ใบ', all.length)
      +((all.length-ok.length)?(' · '+laT('ยกเลิก')+' '+(all.length-ok.length)):'')+'</span></div>'
      +(shown.length<all.length
        ? '<div class="dv-more" onclick="dashDayDetailShowAll()">'
          +laTp('แสดง {0} จาก {1} ใบ · กดเพื่อดูทั้งหมด',
                '<b>'+shown.length+'</b>', '<b>'+all.length+'</b>')+'</div>' : '')
      +'<div class="dv-ddrows">'+_ddList(shown)+'</div></div>';
}
/* ══ §ddExec (2026-10-07) · Executive Summary ของวัน ═══════════════════════════
   เจ้าของ: "อยากได้ Executive Summary ของวันนั้น ๆ ใช้เป็น Report รายวัน ให้ทีมเซลล์ดูว่า
   วันนี้มีบุคกิ้งอะไรเข้าบ้าง ไปวันไหนบ้าง และอีก 7 วันล่วงหน้ายังมีที่นั่งว่างเท่าไหร่
   ต้องหาลูกค้าเพิ่มอีกเท่าไหร่" · เลือกแบบ bullet 4 ข้อ อ่านบนลงล่าง (ม็อกอัป v3)
   สามก้อน · 1 สรุป bullet + ตัวเลข 4 ช่อง + ต้องทำวันนี้ · 2 บุคกิ้งวันนี้ไปวันไหน
   3 ตาราง 7 วันข้างหน้า เส้นทาง×วัน (จอง/ความจุ · ว่าง · ขาดถึงจุดคุ้มทุน)
   ที่นั่งจาก getAllotment (เรือในใบงานเรือ) · จุดคุ้มทุนต่อลำจาก pxTrip/ctBreakEven
   (หน้าต้นทุน & จุดคุ้มทุน) · ไม่มีแผนต้นทุนของเส้นทาง = ไม่รู้จุดคุ้มทุน แสดงขีด ไม่เดา
   อ่านอย่างเดียวทั้งก้อน · ขึ้นเฉพาะมุมมองวันเดียว (ช่วงหลายวันไม่มี "วันนี้" ให้สรุป) */
var _ddBEC={};   /* แคชจุดคุ้มทุนต่อ วัน|ลำ · ล้างทุกครั้งที่วาด (ไล่ทีละคนถึงความจุ) */
/* §ddBE2 (2026-10-07) · เจ้าของ: "ตรวจ Break even ใหม่" · ตรวจกับ backup จริง (3 ต.ค.) พบสองเรื่อง
   1 วันข้างหน้าทุกวัน pxTrip ให้ be=null · เพราะ pxPax นับเฉพาะคนที่ "จัดลงลำ" แล้ว (ops.boatId)
     ซึ่งวันข้างหน้ายังไม่มีใครจัด → ราคาเฉลี่ย = 0 → ตัวสำรองไปใช้ "ราคาในแผน"
   2 ราคาในแผนไม่ใช่ราคาขายจริง · แผน Phi Phi ตั้งไว้ 1,200 ทั้งลำเป็นคนไทย (ฉากทดลอง)
     ขณะที่ใบจองจริงเฉลี่ย ~1,800–2,300/คน → เรือ 4 เครื่อง "ไม่มีวันคุ้ม" ที่ 1,200 → ช่องขึ้น "no break-even"
   ใหม่: ราคาและสัดส่วนคนไทยมาจาก "ใบจองจริงของเส้นทาง-วันนั้น" (ยังไม่ต้องจัดลำ) · ไม่มีใบจองค่อยถอยไปใช้แผน
   ค่าคอม 0 (เรตเอเย่นต์เป็นเน็ตอยู่แล้ว) · เด็กคิดราคาเดียวกับเฉลี่ย · แยกผล "ไม่มีแผน" กับ "ไม่คุ้มแม้เต็มลำ" */
function _ddMix(rid,d){
  var k='mix|'+d+'|'+rid; if(k in _ddBEC) return _ddBEC[k];
  var pax=0, th=0, rev=0, n=0, paxP=0;
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(function(b){
    if(['cancelled','rejected','cancelled_weather'].indexOf(b.status)>=0 || b.schemaVer!==2) return;
    (b.trips||[]).forEach(function(t){ if(t.date!==d || t.routeId!==rid || t.bookingMode==='charter') return;
      var px=t.pax||{}, tot=0, tth=0;
      ['ad','chd','inf','foc'].forEach(function(q){ tot+=(+px[q]||0)+(+px[q+'_fr']||0)+(+px[q+'_th']||0); tth+=(+px[q+'_th']||0); });
      if(!tot) return;
      var m=(typeof tsTripAmount==='function')?(+tsTripAmount(b,t)||0):((typeof laBkMoney==='function')?laBkMoney(b):(+b.total||0));
      n++; pax+=tot; th+=tth;
      /* ใบที่ยอดเงินเป็น 0 (ยังไม่ใส่ราคา / FOC / ข้อมูลไม่ครบ) ไม่ถือว่า "ขายฟรี" · ไม่เอามาถ่วงราคาเฉลี่ย */
      if(m>0){ rev+=m; paxP+=tot; } });
  });
  var o={n:n,pax:pax,th:th,rev:rev,paxPriced:paxP,price:(paxP&&rev>0)?rev/paxP:0,thR:pax?th/pax:0};
  _ddBEC[k]=o; return o;
}
function _ddBE(date,bid,rid){
  var k=date+'|'+bid; if(k in _ddBEC) return _ddBEC[k];
  var out={be:null,cap:0,src:'',price:0,why:'noplan'};
  try{
    out.cap=(typeof boatCapFor==='function')?boatCapFor(bid,date):0;
    var plan=(typeof pxPlanFor==='function'&&rid)?pxPlanFor(rid):null;
    var pl=(plan&&typeof ctPlans==='function')?ctPlans().filter(function(p){ return p.id===plan.id; })[0]:null;
    if(!pl || typeof ctProfitAt!=='function'){ _ddBEC[k]=out; return out; }
    var T=(typeof ctTpl==='function')?ctTpl():null;
    var mix=_ddMix(rid,date), price=mix.price>0?mix.price:(+pl.price||0), thR=mix.price>0?mix.thR:((+pl.paxTH||0)>0?Math.min(1,(+pl.paxTH||0)/Math.max(1,+pl.cap||1)):0);
    out.src=mix.price>0?'bookings':'plan'; out.price=Math.round(price);
    if(!(price>0)){ out.why='noprice'; _ddBEC[k]=out; return out; }
    var boat=(typeof getBoat==='function')?getBoat(bid):null;
    var FP=(typeof flFuelPriceEff==='function'&&boat)?flFuelPriceEff(date,boat):null;
    var cap=Math.max(1,out.cap||+pl.cap||60);
    var base=Object.assign({}, pl, {boats:1, boatId:bid, _asOf:date, price:price, priceCh:'', chPct:0, comm:0, fuel:(FP&&FP.price>0)?FP.price:(+pl.fuel||0)});
    for(var nn=1; nn<=cap; nn++){
      var q=Object.assign({}, base, {paxTH:Math.round(nn*thR)});
      if(ctProfitAt(q, nn, T).p>0){ out.be=nn; break; }
    }
    out.why=(out.be==null)?'never':'';   /* never = ไม่คุ้มแม้เต็มลำที่ราคานี้ */
  }catch(_){}
  _ddBEC[k]=out; return out;
}
function _ddExecDays(rg){ var o=[]; for(var i=1;i<=7;i++) o.push(_ddAddDays(rg.to,i)); return o; }
/* §ddEn (2026-10-07) · เจ้าของ: "อยากได้ที่อ่านง่าย และเป็นภาษาอังกฤษ" · ก้อนสรุปและข้อความ LINE เป็นอังกฤษทั้งหมด
   (ทีมเซลล์อ่านร่วมกันหลายชาติ) · ไม่ผูกกับสวิตช์ภาษาของแอป · วัน/เดือนแบบสากล ปี ค.ศ. */
var _DD_WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], _DD_MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function _ddDLbl(ymd,withMo){ var d=new Date(ymd+'T00:00:00'); return _DD_WD[d.getDay()]+' '+d.getDate()+(withMo?(' '+_DD_MO[d.getMonth()]):''); }
function _ddMoLbl(ym){ var p=String(ym).split('-'); return (_DD_MO[(+p[1]||1)-1]||p[1])+' '+p[0]; }
/* ตัวเลขทั้งหมดของสรุป · คำนวณครั้งเดียวแล้วแจกให้ทั้ง bullet ตาราง และข้อความ LINE */
function _ddExecData(rows,rg){
  var ok=rows.filter(function(r){ return !r.cxl && !r.intFree; });
  var S={b2c:_ddSum(rows,'b2c'), b2b:_ddSum(rows,'b2b')};
  var n=S.b2c.n+S.b2b.n, pax=S.b2c.pax+S.b2b.pax, val=S.b2c.val+S.b2b.val;
  var topAgs=_ddAgg(ok.filter(function(r){return r.side==='b2b';}),function(r){return r.agent;}).slice(0,5), topAg=topAgs[0]||null;   /* §ddTop5 · เจ้าของขอ 5 เจ้า */
  var topRt=_ddAgg(ok,function(r){return (r.trips[0]||{}).route;})[0]||null;
  /* ── ไปวันไหน · ใบละวันเดียว (OVN ใช้วันแรก) ── */
  var days=_ddExecDays(rg), dset={}; days.forEach(function(d){ dset[d]=1; });
  var byDay={}, order=[];
  ok.forEach(function(r){ var t=r.trips[0]||{}, d=t.date||''; if(!d) return;
    var k=(d<=rg.to)?('<'+rg.to):(dset[d]?d:d.slice(0,7));
    if(!byDay[k]){ byDay[k]={k:k,n:0,pax:0,b2b:0,b2c:0,rt:{}}; order.push(k); }
    var o=byDay[k]; o.n++; o.pax+=r.pax; o[r.side]+=r.pax; o.rt[t.route]=(o.rt[t.route]||0)+1; });
  order.sort(function(a,b){ var x=a.charAt(0)==='<', y=b.charAt(0)==='<'; if(x!==y) return x?-1:1; return a<b?-1:1; });   /* วันนี้/ก่อนหน้า ขึ้นก่อน แล้วไล่ตามวัน */
  var travel=order.map(function(k){ var o=byDay[k];
    var rts=Object.keys(o.rt).sort(function(a,b){ return o.rt[b]-o.rt[a]; }).slice(0,3).map(function(x){ return x+' '+o.rt[x]; });
    var soon=!!dset[k];
    var lbl=(k.charAt(0)==='<')?('By '+_ddDLbl(rg.to,true)):(soon?_ddDLbl(k,true):_ddMoLbl(k));
    var sub=(k.charAt(0)==='<')?'travels today or earlier':(soon?((k===_ddAddDays(rg.to,1))?'tomorrow':''):'');
    return {k:k,lbl:lbl,sub:sub,soon:soon,n:o.n,pax:o.pax,b2b:o.b2b,b2c:o.b2c,rts:rts}; });
  var w7={n:0,pax:0}, peak=null;
  travel.forEach(function(t){ if(!t.soon) return; w7.n+=t.n; w7.pax+=t.pax; if(!peak||t.pax>peak.pax) peak=t; });
  var later={n:0,months:[]}; travel.forEach(function(t){ if(!t.soon && t.k.charAt(0)!=='<'){ later.n+=t.n; later.months.push(t.lbl); } });
  /* §ddTravel2 (2026-10-07) · เจ้าของ: "มีเดือนแล้วก็มีวัน ทำเป็น step อีกขั้น จะได้เห็นแยกทั้งเดือนและวัน"
     สองชั้น · หัวเดือน (ยอดรวมเดือน) → แถววันที่อยู่ใต้ · เดือนที่มีวันใน 7 วันข้างหน้าเปิดไว้ เดือนไกลพับไว้ กดหัวเดือนเพื่อกาง
     ใบ "วันนี้หรือก่อนหน้า" เป็นกลุ่มของตัวเอง · travel (ชั้นเดียว) ยังอยู่ให้ bullet/LINE ใช้เหมือนเดิม */
  var byD2={}, ord2=[];
  ok.forEach(function(r){ var t=r.trips[0]||{}, d=t.date||''; if(!d) return;
    var k=(d<=rg.to)?('<'+rg.to):d;
    if(!byD2[k]){ byD2[k]={k:k,n:0,pax:0,b2b:0,b2c:0,rt:{}}; ord2.push(k); }
    var o=byD2[k]; o.n++; o.pax+=r.pax; o[r.side]+=r.pax; o.rt[t.route]=(o.rt[t.route]||0)+1; });
  ord2.sort(function(a,b){ var x=a.charAt(0)==='<', y=b.charAt(0)==='<'; if(x!==y) return x?-1:1; return a<b?-1:1; });
  var months={}, mord=[];
  ord2.forEach(function(k){ var o=byD2[k], mk=(k.charAt(0)==='<')?'<':k.slice(0,7);
    if(!months[mk]){ months[mk]={k:mk,lbl:(mk==='<')?('By '+_ddDLbl(rg.to,true)):_ddMoLbl(mk),n:0,pax:0,b2b:0,b2c:0,soon:false,days:[],rt:{}}; mord.push(mk); }
    var M=months[mk]; M.n+=o.n; M.pax+=o.pax; M.b2b+=o.b2b; M.b2c+=o.b2c; Object.keys(o.rt).forEach(function(x){ M.rt[x]=(M.rt[x]||0)+o.rt[x]; });
    var soon=!!dset[k]; if(soon) M.soon=true;
    var rts=Object.keys(o.rt).sort(function(a,b){ return o.rt[b]-o.rt[a]; }).slice(0,3).map(function(x){ return x+' '+o.rt[x]; });
    M.days.push({k:k,lbl:(k.charAt(0)==='<')?'today or earlier':_ddDLbl(k,true),sub:soon?((k===_ddAddDays(rg.to,1))?'tomorrow':''):'',soon:soon,n:o.n,pax:o.pax,b2b:o.b2b,b2c:o.b2c,rts:rts}); });
  var travelM=mord.map(function(mk){ var M=months[mk];
    M.rts=Object.keys(M.rt).sort(function(a,b){ return M.rt[b]-M.rt[a]; }).slice(0,3).map(function(x){ return x+' '+M.rt[x]; });
    M.open=M.soon||mk==='<'; return M; });
  /* ── 7 วันข้างหน้า · เส้นทาง×วัน ── */
  var keyed={}; ok.forEach(function(r){ r.trips.forEach(function(t){ if(t.rid&&t.date){ var k=t.date+'|'+t.rid; keyed[k]=(keyed[k]||0)+(+t.pax||0); } }); });
  /* §ddIdle (2026-10-07) · เจ้าของ: "เรือบางวันไม่ได้ออกนะ แต่ขึ้นมา" · กระดานเรือมีลำวางไว้ทุกวัน
     แต่วันที่ยังไม่มีใครจองเลย เรือมักไม่ออก (และโปรแกรมที่ปิดฤดูก็ยังมีลำค้างบนกระดาน)
     → ใช้ _calTripsFor ตัวเดียวกับปฏิทิน (ตัดโปรแกรมปิดฤดู · รู้ว่าปิดเพราะอากาศ · รู้ลำเหมา)
     → ช่องที่จอง 0 คน = "no bookings yet" ไม่นับเป็นขาด ไม่เข้ายอดที่นั่งว่าง ไม่ขึ้น to-do
       แต่ยังโชว์ในตารางให้เห็นว่ามีลำวางไว้ · ปิดเพราะอากาศ = ไม่นับเลย */
  var cells={}, rids={}, colTot={};
  days.forEach(function(d){
    var trips=(typeof _calTripsFor==='function')?_calTripsFor(d,''):[];
    var byR={};
    trips.forEach(function(t){ if(!t||!t.r||t.isCharter) return; var o=byR[t.r.id]||(byR[t.r.id]={boats:[],wx:false}); o.boats.push(t.b.id); if(t.weatherClosed) o.wx=true; });
    colTot[d]={cap:0,bk:0,av:0,need:0,n:0,unk:0,idle:0};
    Object.keys(byR).forEach(function(rid){
      var A=(typeof getAllotment==='function')?getAllotment(rid,d):null; if(!A||!A.hasAllotment) return;
      var be=0, unk=false;
      var never=false, price=0;
      /* §ddBE2 · หลายลำบนกระดานวันเดียวกัน · นับจุดคุ้มทุนเฉพาะ "ลำที่ต้องออกจริง" ตามจำนวนคนที่จองแล้ว
         (คนจองพอลำเดียว = คิดลำเดียว เลือกลำที่คุ้มง่ายสุด) · ไม่งั้น 2 ลำบนกระดานจะทำให้ "ขาด" โตเป็นสองเท่า */
      var bx=byR[rid].boats.map(function(bid){ var x=_ddBE(d,bid,rid); price=x.price||price; return x; });
      if(bx.some(function(x){ return x.be==null && x.why!=='never'; })) unk=true;
      else {
        var bk0=A.seatsConsumed||0, sorted=bx.slice().sort(function(a,b){ return (a.be==null?1e9:a.be)-(b.be==null?1e9:b.be); });
        var useN=0, seat=0; for(var ii=0; ii<sorted.length; ii++){ useN++; seat+=sorted[ii].cap||0; if(seat>=bk0) break; }
        var use=sorted.slice(0,Math.max(1,useN));
        if(use.some(function(x){ return x.be==null; })) never=true; else use.forEach(function(x){ be+=x.be; });
      }
      var c={d:d,rid:rid,cap:A.totalCapacity||0,bk:A.seatsConsumed||0,av:A.seatsAvailable||0,
             pct:A.totalCapacity?Math.round((A.seatsConsumed||0)/A.totalCapacity*100):0,
             be:unk?null:be, need:unk?null:Math.max(0,be-(A.seatsConsumed||0)), boats:byR[rid].boats.length,
             plus:keyed[d+'|'+rid]||0, wx:byR[rid].wx, price:price, never:(!unk&&never)};
      if(c.wx){ c.st='wx'; c.need=null; }
      else if(c.bk<=0){ c.st='idle'; c.need=null; }
      else if(!unk && never){ c.st='never'; c.be=null; c.need=null; }   /* §ddBE2 · มีแผน มีราคา แต่ไม่คุ้มแม้เต็มลำ */
      else c.st=(c.need==null)?'unk':(c.need<=0?'ok':(c.need<=5?'warn':'bad'));
      cells[d+'|'+rid]=c; rids[rid]=1;
      var T=colTot[d];
      if(c.st==='wx') return;
      if(c.st==='idle'){ T.idle++; return; }
      T.cap+=c.cap; T.bk+=c.bk; T.av+=c.av; T.n++; if(c.need==null){ T.unk++; if(c.st==='never') T.never=(T.never||0)+1; } else T.need+=c.need; });
  });
  var routes=Object.keys(rids).map(function(rid){ var r=(typeof getRoute==='function')?getRoute(rid):null;
    var pier=(r&&r.pier)||'', bes=[]; days.forEach(function(d){ var c=cells[d+'|'+rid]; if(c&&c.be!=null) bes.push(c.be); });
    var nev=days.some(function(d){ var c=cells[d+'|'+rid]; return c&&c.st==='never'; });
    return {rid:rid,name:(r&&r.name)||rid,color:(r&&r.color)||'#7d7a74',pier:pier,never:nev,
      pierNm:(typeof VB_PIER_TH!=='undefined'&&VB_PIER_TH[pier])?VB_PIER_TH[pier]:pier,
      be:bes.length?Math.round(bes.reduce(function(a,b){return a+b;},0)/bes.length):null}; });
  routes.sort(function(a,b){ return (a.pier+a.name)<(b.pier+b.name)?-1:1; });
  var tot={cap:0,bk:0,av:0,need:0,short:[],full:[],near:[],idle:[],wx:[],never:[],unk:[]};
  Object.keys(cells).forEach(function(k){ var c=cells[k];
    if(c.st==='wx'){ tot.wx.push(c); return; }
    if(c.st==='idle'){ tot.idle.push(c); return; }   /* §ddIdle · ลำที่ยังไม่มีใครจอง ไม่เข้ายอด */
    if(c.st==='never') tot.never.push(c); else if(c.st==='unk') tot.unk.push(c);
    tot.cap+=c.cap; tot.bk+=c.bk; tot.av+=c.av;
    if(c.need>0){ tot.need+=c.need; tot.short.push(c); }
    if(c.av<=0) tot.full.push(c); else if(c.av<=5) tot.near.push(c); });
  tot.short.sort(function(a,b){ return b.need-a.need; });
  /* เส้นทางที่เต็ม 80%+ ทุกวันที่มีเที่ยว · ของดีที่ควรพูดก่อน */
  var good=routes.filter(function(r){ var ds=days.filter(function(d){ var c=cells[d+'|'+r.rid]; return !!c && c.st!=='idle' && c.st!=='wx'; });
    return ds.length>=2 && ds.every(function(d){ return cells[d+'|'+r.rid].pct>=80; }); });
  return {n:n,pax:pax,val:val,S:S,topAg:topAg,topAgs:topAgs,topRt:topRt,travel:travel,travelM:travelM,w7:w7,peak:peak,later:later,
          days:days,cells:cells,routes:routes,colTot:colTot,tot:tot,good:good};
}
function _ddCellName(c){ var r=(typeof getRoute==='function')?getRoute(c.rid):null; return (r&&r.name)||c.rid; }
/* ── ก้อน 1 · bullet + ตัวเลข + ต้องทำ (English · §ddEn) ── */
function _ddExecHtml(rows,rg){
  var esc=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');};
  _ddBEC={};
  var X=_ddExecData(rows,rg); window._ddExecX=X;
  var M=_dashMoneyShort, N=function(v){ return Number(v||0).toLocaleString('en-US'); };
  var pl=function(n,w){ return N(n)+' '+w+(n===1?'':'s'); };
  var shB2B=X.val?Math.round(X.S.b2b.val/X.val*100):0;
  var li=function(cls,lb,main,sub){ return '<li><i class="dot '+cls+'"></i><div><b class="lb">'+lb+'</b> '+main+(sub?('<div class="sub">'+sub+'</div>'):'')+'</div></li>'; };
  /* 1 keyed today */
  var b1=li('in','Keyed today',
    X.n?('<b>'+pl(X.n,'booking')+' · '+N(X.pax)+' pax · '+M(X.val)+'</b> — B2B '+N(X.S.b2b.n)+' ('+shB2B+'%) from '+pl(X.S.b2b.ag,'agent')+' · B2C '+N(X.S.b2c.n)+' ('+(100-shB2B)+'%)')
       :'<b>No bookings keyed in yet today</b>',
    X.n?((X.topRt?('Top route <b>'+esc(X.topRt.k)+' '+pl(X.topRt.n,'booking')+(X.topRt.val?(' '+M(X.topRt.val)):'')+'</b>'):'')
        +(X.topAgs.length?('<br>Top agents '+X.topAgs.map(function(a,i){ return '<b>'+(i+1)+'. '+esc(a.k)+'</b> '+(a.val?M(a.val):(N(a.n)+' bk')); }).join(' · ')):'')):'');
  /* 2 travelling when */
  var p7=X.n?Math.round(X.w7.n/X.n*100):0;
  var b2=li('go','Travelling',
    X.w7.n?('<b>'+pl(X.w7.n,'booking')+' · '+N(X.w7.pax)+' pax within 7 days</b> ('+p7+'% of today)'+(X.peak?(' — busiest <b>'+esc(X.peak.lbl)+' · '+N(X.peak.pax)+' pax</b>'):''))
           :(X.n?'<b>None of today\'s bookings travel in the next 7 days</b>':'—'),
    X.later.n?('Remaining '+pl(X.later.n,'booking')+' spread over '+esc(X.later.months.length>3?(X.later.months[0]+' – '+X.later.months[X.later.months.length-1]):X.later.months.join(' · '))):'');
  /* 3 seats */
  var nCells=Object.keys(X.cells).length;
  var fillPct=X.tot.cap?Math.round(X.tot.bk/X.tot.cap*100):0;
  var b3=nCells
    ? li((X.good.length||X.tot.full.length)?'ok':'in',X.good.length?'Next 7 days · strong':'Next 7 days · seats',
        (X.good.length?('<b>'+X.good.map(function(r){return esc(r.name);}).join(' · ')+' 80%+ full every day</b> · '):'')
        +'<b>'+N(X.tot.av)+'</b> of '+N(X.tot.cap)+' seats open ('+fillPct+'% sold)'
        +(X.tot.idle.length?(' · '+pl(X.tot.idle.length,'departure')+' with no bookings yet, not counted'):''),
        (X.tot.full.length?('Full: '+X.tot.full.map(function(c){ return esc(_ddCellName(c))+' '+_ddDLbl(c.d); }).join(' · ')+' → consider adding a boat'):'')
        +(X.tot.near.length?((X.tot.full.length?' · ':'')+'Nearly full: '+X.tot.near.map(function(c){ return esc(_ddCellName(c))+' '+_ddDLbl(c.d)+' ('+c.av+' left)'; }).join(' · ')):''))
    : li('ok','Next 7 days','<b>No boats assigned yet on the Boat Operation sheet</b> · assign boats to see open seats and break-even','');
  /* 4 still to sell */
  var b4=nCells ? (X.tot.short.length
    ? li('bad','Next 7 days · still to sell','<b class="red">'+N(X.tot.need)+' pax across '+pl(X.tot.short.length,'departure')+'</b> to reach break-even on every boat',
        '<span class="red2">'+X.tot.short.slice(0,6).map(function(c){ return esc(_ddCellName(c))+' '+_ddDLbl(c.d)+' <b>short '+N(c.need)+'</b> ('+c.bk+'/'+c.cap+' booked)'; }).join(' · ')
        +(X.tot.short.length>6?(' · '+(X.tot.short.length-6)+' more in the table'):'')+'</span>')
    : li('ok','Next 7 days · break-even','<b>Every departure with a cost plan has reached break-even</b>','')) : '';
  if(nCells && X.tot.never.length) b4+=li('bad','Check pricing','<b class="red">'+pl(X.tot.never.length,'departure')+' can\'t break even even when full</b> at the current average price',
      '<span class="red2">'+X.tot.never.slice(0,5).map(function(c){ return esc(_ddCellName(c))+' '+_ddDLbl(c.d)+' <b>avg ฿'+N(c.price)+'/pax</b>'; }).join(' · ')+' · check the cost plan or the agent rates</span>');
  /* KPI tiles */
  var K=function(cls,l,v,u,nn){ return '<div class="k '+cls+'"><div class="l">'+l+'</div><div class="v">'+v+'<small>'+u+'</small></div><div class="n">'+nn+'</div></div>'; };
  var kv='<div class="kv">'
    +K('','Keyed today',N(X.n),'bookings · '+N(X.pax)+' pax',M(X.val)+(X.n?(' · avg '+M(X.val/X.n)+'/booking'):''))
    +K('','Travel within 7 days',N(X.w7.n),'bookings · '+N(X.w7.pax)+' pax',p7+'% of today\'s bookings')
    +K(nCells?(X.tot.cap&&X.tot.av/X.tot.cap>0.4?'warn':''):'','Open seats · 7 days',nCells?N(X.tot.av):'—','seats',nCells?('of '+N(X.tot.cap)+' · '+fillPct+'% sold'):'no boats assigned')
    +K(X.tot.need>0?'bad':'','Still to sell',nCells?N(X.tot.need):'—','pax',nCells?(pl(X.tot.short.length,'departure')+' below break-even'):'no boats assigned')
    +'</div>';
  /* to-do · short → nearly full → full */
  /* §ddTodo2 (2026-10-07) · เจ้าของ: "ปรับรายละเอียดนี้ให้เข้าใจง่ายขึ้น" · ของเดิมเป็นประโยคเดียวยาว ตัวเลขสามชุดปนกัน
     ใหม่: บรรทัดแรก = วัน + เส้นทาง · ป้ายขวา = สิ่งที่ต้องทำเป็นคำสั่งสั้น ("Sell 22 more") · บรรทัดสอง = ตัวเลขประกอบ
     + แถบสัดส่วนมีขีดจุดคุ้มทุน คนอ่านเห็นว่าห่างเส้นเท่าไหร่โดยไม่ต้องคิดเลข */
  var acts=[];
  var mk=function(c,kind){ var be=(c.be!=null)?c.be:null;
    var o={c:kind==='short'?(c.need>5?'':'w'):(kind==='near'?'a':'g'), d:_ddDLbl(c.d,true), r:_ddCellName(c), bk:c.bk, cap:c.cap, av:c.av, be:be,
      pct:Math.min(100,c.pct), bePct:(be!=null&&c.cap)?Math.min(100,Math.round(be/c.cap*100)):null, kind:kind};
    if(kind==='short'){ o.pill='Sell '+N(c.need)+' more'; o.why='to reach break-even'; }
    else if(kind==='near'){ o.pill=(c.av===1?'1 seat left':(c.av+' seats left')); o.why='close OTA sales'; }
    else { o.pill='Full'; o.why='add a boat or stop sales'; }
    return o; };
  X.tot.short.slice(0,4).forEach(function(c){ acts.push(mk(c,'short')); });
  X.tot.near.slice(0,2).forEach(function(c){ acts.push(mk(c,'near')); });
  X.tot.full.slice(0,2).forEach(function(c){ acts.push(mk(c,'full')); });
  acts=acts.slice(0,5);
  var ah='<div class="acts"><div class="dv-ddh">To do today'+(acts.length?('<span>'+pl(acts.length,'departure')+'</span>'):'')+'</div>'
    +(acts.length?acts.map(function(a,i){
        return '<div class="act2 '+a.c+'" data-todo="'+a.kind+'"><i class="'+a.c+'">'+(i+1)+'</i>'
          +'<div class="b"><div class="h"><b>'+esc(a.d)+'</b> · '+esc(a.r)+'</div>'
          /* §ddRe · one line: bar with break-even tick, numbers at the end of the bar */
          +'<div class="mr"><div class="m"><i style="width:'+a.pct+'%"></i>'+(a.bePct!=null?('<em style="left:'+a.bePct+'%" title="break-even '+N(a.be)+'"></em>'):'')+'</div>'
          +'<span class="s">'+N(a.bk)+'/'+N(a.cap)+(a.be!=null?(' · BE '+N(a.be)):'')+' · '+N(a.av)+' open</span></div></div>'
          +'<div class="p"><b>'+esc(a.pill)+'</b><small>'+esc(a.why)+'</small></div></div>'; }).join('')
      :'<div class="act"><i class="g">✓</i><span>'+(nCells?'Nothing urgent to sell in the next 7 days':'Assign boats on the Boat Operation sheet first')+'</span></div>')
    +'</div>';
  /* §ddRe (2026-10-07) · KPI row on top, summary + to-do side by side, then travel dates + 7-day grid.
     The whole block is sized to one screen by _ddFit(); Copy for LINE moved to the header row. */
  return '<div class="dv-ddfit" id="dv-ddfit"><div class="dv-ddexec" data-dd="exec">'+kv
      +'<div class="ex2"><div class="dv-c exc"><div class="dv-ddh">Executive Summary · '+esc(_ddDLbl(rg.to,true))+'</div>'
        +'<ul class="bul">'+b1+b2+b3+b4+'</ul></div>'
      +'<div class="dv-c exc">'+ah+'</div></div></div>'
    +_ddExecRow2Html(X,rg,esc)+'</div>';
}
/* ── ก้อน 2+3 · travel dates + 7-day grid (English · §ddEn) ── */
function _ddExecRow2Html(X,rg,esc){
  var N=function(v){ return Number(v||0).toLocaleString('en-US'); };
  var mx=0; X.travelM.forEach(function(m){ m.days.forEach(function(t){ if(t.pax>mx) mx=t.pax; }); });
  var mxM=0; X.travelM.forEach(function(m){ if(m.pax>mxM) mxM=m.pax; });
  var bar=function(t,m){ var w=m?Math.round(t.pax/m*100):0, wb=t.pax?Math.round(t.b2b/t.pax*w):0;
    return '<span class="bar"><i style="width:'+wb+'%"></i><i class="b2c" style="left:'+wb+'%;width:'+(w-wb)+'%"></i></span>'; };
  /* §ddTravel2 · หัวเดือน + วันใต้ · หัวเดือนกดพับ/กางได้ */
  var tl=X.travelM.length?X.travelM.map(function(m){
    if(m.k==='<') return '<div class="mg" data-m="<"><div class="r mh flat"><span class="dt">'+esc(m.lbl)+'<small>today or earlier</small></span>'
        +bar(m,mxM)+'<span class="n">'+N(m.n)+' · '+N(m.pax)+'</span><span class="rt" title="'+esc(m.rts.join(' · '))+'">'+esc(m.rts.join(' · '))+'</span></div></div>';
    return '<div class="mg'+(m.open?' open':'')+'" data-m="'+esc(m.k)+'">'
      +'<div class="r mh" onclick="this.parentNode.classList.toggle(\'open\')"><span class="dt"><i class="chev"></i>'+esc(m.lbl)+'<small>'+m.days.length+(m.days.length===1?' day':' days')+'</small></span>'
        +bar(m,mxM)+'<span class="n">'+N(m.n)+' · '+N(m.pax)+'</span><span class="rt" title="'+esc(m.rts.join(' · '))+'">'+esc(m.rts.join(' · '))+'</span></div>'
      +m.days.map(function(t){
        return '<div class="r day'+(t.soon?' soon':'')+'" data-k="'+esc(t.k)+'"><span class="dt">'+esc(t.lbl)+(t.sub?('<small>'+esc(t.sub)+'</small>'):'')+'</span>'
          +bar(t,mx)+'<span class="n">'+N(t.n)+' · '+N(t.pax)+'</span><span class="rt" title="'+esc(t.rts.join(' · '))+'">'+esc(t.rts.join(' · '))+'</span></div>'; }).join('')
      +'</div>'; }).join('')
    :'<div class="dv-ddnone">No bookings keyed in today</div>';
  var left='<div class="dv-c dv-ddtrav" data-dd="travel"><div class="dv-ddh">Today\'s bookings · travel date<span>'+N(X.n)+' bookings · '+X.travelM.length+' months</span></div>'
    +'<div class="tl"><div class="r hd"><span>Travel date</span><span>pax · B2B / B2C</span><span style="text-align:right">bk · pax</span><span>Main routes</span></div>'+tl+'</div>'
    +'<div class="lg"><span><i style="background:#1272B3"></i>B2B</span><span><i style="background:#C2416B"></i>B2C</span><span style="margin-left:auto">grey rows = within 7 days · click a month to fold</span></div></div>';
  var head='<tr><th class="l">Route</th>'+X.days.map(function(d,i){ var dd=new Date(d+'T00:00:00');
    return '<th'+(i===0?' class="first"':'')+'>'+_DD_WD[dd.getDay()]+'<span class="dd">'+dd.getDate()+'</span></th>'; }).join('')+'</tr>';
  var pierEn={panwa:'Visit Panwa',tublamu:'Tub Lamu',ranong:'Ranong'};
  var body=X.routes.map(function(r){
    return '<tr data-rid="'+esc(r.rid)+'"><td class="l"><div class="rn"><i style="background:'+esc(r.color)+'"></i>'+esc(r.name)+'<small>'+esc(pierEn[r.pier]||r.pier||'')+(r.be!=null?(' · break-even ~'+N(r.be)+' pax'):(r.never?' · won\'t break even at current price':' · no cost plan'))+'</small></div></td>'
      +X.days.map(function(d){ var c=X.cells[d+'|'+r.rid];
        if(!c) return '<td><div class="c off">no trip</div></td>';
        var bePct=(c.be!=null&&c.cap)?Math.min(100,Math.round(c.be/c.cap*100)):null;
        if(c.st==='wx') return '<td><div class="c off" data-cell="'+esc(d+'|'+r.rid)+'">weather closed</div></td>';
        if(c.st==='idle') return '<td><div class="c idle" data-cell="'+esc(d+'|'+r.rid)+'" title="A boat is on the board but nobody has booked · not counted until the first booking">'+(c.plus?('<span class="tag">+'+N(c.plus)+'</span>'):'')+'<div class="top2"><span class="bk">0<small>/'+N(c.cap)+'</small></span></div><div class="ft"><b class="mut">no bookings yet</b></div></div></td>';
        var ft=(c.st==='unk')?'<b class="mut">no cost plan</b>':(c.st==='never'?'<b title="At the current average price this boat does not break even even when full · check the cost plan or the rates">won\'t break even</b>':(c.need>0?('<b>short '+N(c.need)+'</b>'):(c.av<=0?'<b>full</b>':(c.av<=5?'<b>nearly full</b>':'<b>break-even ✓</b>'))));
        return '<td><div class="c '+c.st+'" data-cell="'+esc(d+'|'+r.rid)+'"'+(c.price?(' title="avg price ฿'+N(c.price)+'/pax from bookings'+(c.be!=null?(' · break-even '+N(c.be)+' pax'):'')+'"'):'')+'>'+(c.plus?('<span class="tag">+'+N(c.plus)+'</span>'):'')
          +'<div class="top2"><span class="bk">'+N(c.bk)+'<small>/'+N(c.cap)+'</small></span><span class="pct">'+c.pct+'%</span></div>'
          +'<div class="m"><i style="width:'+Math.min(100,c.pct)+'%"></i>'+(bePct!=null?('<em style="left:'+bePct+'%"></em>'):'')+'</div>'
          +'<div class="ft"><span>'+N(c.av)+' open</span>'+ft+'</div></div></td>'; }).join('')+'</tr>'; }).join('');
  var totRow='<tr class="tot"><td class="l"><div class="rn">All routes<small>boats assigned that day</small></div></td>'
    +X.days.map(function(d){ var T=X.colTot[d]; if(!T||!T.n) return '<td><div class="c off">—</div></td>';
      var pct=T.cap?Math.round(T.bk/T.cap*100):0;
      return '<td><div class="c"><div class="top2"><span class="bk">'+N(T.bk)+'<small>/'+N(T.cap)+'</small></span><span class="pct">'+pct+'%</span></div><div class="m"><i style="width:'+Math.min(100,pct)+'%"></i></div>'
        +'<div class="ft"><span>'+N(T.av)+' open</span><b>'+(T.need>0?('short '+N(T.need)):'all at break-even')+(T.unk?' *':'')+'</b></div></div></td>'; }).join('')+'</tr>';
  /* §ddIdle · แถวรวม: วันที่มีแต่ลำว่างเปล่า (n=0) แสดงขีด · ลำที่ยังไม่มีคนจองไม่อยู่ในยอด */
  var right='<div class="dv-c dv-ddgrid" data-dd="grid"><div class="dv-ddh">Next 7 days · open seats and still to sell'
      +'<span>'+X.routes.length+' routes with boats · '+esc(_ddDLbl(X.days[0]))+' – '+esc(_ddDLbl(X.days[6],true))+'</span></div>'
    +(X.routes.length
      ? ('<div class="gw"><table><thead>'+head+'</thead><tbody>'+body+totRow+'</tbody></table></div>'
        +'<div class="lg"><span><i style="background:#2E9C78"></i>at break-even</span><span><i style="background:#D9952B"></i>short ≤ 5</span><span><i style="background:#C8473C"></i>short &gt; 5</span><span><i style="background:#F7F7F5;border:1px dashed #CFCFC8"></i>no bookings yet · not counted</span><span><i style="background:#8E3A6B"></i>won\'t break even at current price</span><span><i class="be"></i>break-even line</span><span><i class="pl"></i>+N = keyed today</span><span style="margin-left:auto">seats from boats on the Boat Operation sheet · break-even from the cost plan at the day\'s real average price (hover a cell)</span></div>')
      : '<div class="dv-ddnone">No boats assigned on the Boat Operation sheet for the next 7 days</div>')
    +'</div>';
  return '<div class="dv-ddexr2">'+left+right+'</div>';
}
/* §ddLine (2026-10-07) · เจ้าของส่งภาพจากมือถือ: ข้อความยาว ไล่ทีละเส้นทาง อ่านบนจอแคบไม่ออก
   จัดใหม่ · ตัวเลขหลัก 3 บรรทัดบน · ส่วน 7 วันข้างหน้า "เรียงตามวัน" บรรทัดละวัน ใช้รหัสเส้นทางสั้น
   (PP / MT / PB / SM / SR ตามใบวางบิล) · ช่องไหนขาด/ใกล้เต็ม/เต็ม อยู่บรรทัดวันนั้น · มีคำอธิบายรหัสท้ายข้อความ
   §ddEn · เป็นอังกฤษทั้งข้อความ */
function _ddLineCode(rid){
  var c=(typeof vbCode==='function')?vbCode(rid):null;
  if(c && c.c && c.c!=='—') return c.c;
  var r=(typeof getRoute==='function')?getRoute(rid):null, nm=String((r&&r.name)||rid);
  return nm.split(/\s+/).slice(0,2).map(function(w){ return w.charAt(0); }).join('').toUpperCase()||rid;
}
window.dashDayDetailLineText=function(){
  /* §ddLine2 (2026-10-07) · เจ้าของ: "ต้องจัดเรียง แบ่ง Bullet ให้ชัดเจน" · แบ่งเป็น 4 หมวด หัวหมวดขึ้นบรรทัดเอง
     หนึ่งข้อ = หนึ่งบรรทัด (บนมือถือบรรทัดยาวจะหักกลางตัวเลข) · TO DO แยกตามวัน หัววันแล้วตามด้วยข้อย่อยรายเส้นทาง
     §ddEmoji · เจ้าของ: "เพิ่ม Emoji ให้เห็นว่าอันไหนต้องให้ความสนใจ" · อีโมจิเป็น "ระดับความเร่ง" ไม่ใช่ตกแต่ง
       🔴 ขาดเกิน 5 · 🟠 ขาดไม่เกิน 5 · ⚠️ ใกล้เต็ม (เหลือ ≤5) · ✅ เต็ม (§ddFullOk) · ✅ ครบแล้ว · ⚪ ยังไม่มีคนจอง · 🔥 วันหนาแน่น
     §ddTop5 · Top agents 5 เจ้า 🥇🥈🥉 4. 5. */
  var X=window._ddExecX; if(!X) return '';
  var rg=_ddRg(), N=function(v){ return Number(v||0).toLocaleString('en-US'); }, M=_dashMoneyShort;
  var L=['📋 Booking summary · '+_ddDLbl(rg.to,true)+' · LOVE Andaman',''];
  L.push('🧾 KEYED TODAY');
  L.push('• '+N(X.n)+' bookings · '+N(X.pax)+' pax · '+M(X.val));
  L.push('• B2B '+N(X.S.b2b.n)+' · B2C '+N(X.S.b2c.n));
  if(X.topRt) L.push('• Top route: '+X.topRt.k+' · '+N(X.topRt.n)+' bk');
  if(X.topAgs.length){ L.push('• Top agents:'); var MED=['🥇','🥈','🥉','4.','5.'];
    X.topAgs.forEach(function(a,i){ L.push('  '+MED[i]+' '+a.k+' · '+(a.val?M(a.val):(N(a.n)+' bk'))+(a.val?(' · '+N(a.n)+' bk'):'')); }); }
  L.push('');
  L.push('🧳 TRAVELLING');
  L.push('• Within 7 days: '+N(X.w7.n)+' bookings · '+N(X.w7.pax)+' pax');
  if(X.peak) L.push('• 🔥 Peak: '+X.peak.lbl+' · '+N(X.peak.pax)+' pax');
  if(X.later.n) L.push('• Later: '+N(X.later.n)+' bookings · '+(X.later.months.length>3?(X.later.months[0]+' – '+X.later.months[X.later.months.length-1]):X.later.months.join(' / ')));
  L.push('');
  L.push('🚤 NEXT 7 DAYS');
  if(Object.keys(X.cells).length){
    L.push('• Open seats: '+N(X.tot.av)+' / '+N(X.tot.cap));
    L.push(X.tot.need>0?('• 🔴 Still to sell: '+N(X.tot.need)+' pax ('+X.tot.short.length+' departures)'):'• ✅ All departures at break-even');
    if(X.tot.idle.length) L.push('• ⚪ No bookings yet: '+X.tot.idle.length+' departures (not counted)');
    if(X.tot.never.length) L.push('• 🟣 Below cost even when full: '+X.tot.never.length+' dep. · check pricing');
    var used={}, todo=[];
    X.days.forEach(function(d){
      var bits=[];
      X.routes.forEach(function(r){ var c=X.cells[d+'|'+r.rid]; if(!c || c.st==='idle' || c.st==='wx') return;
        var code=_ddLineCode(r.rid);
        var s='';
        if(c.av<=0) s='✅ '+code+' FULL';   /* §ddFullOk · เจ้าของ: "อันไหน FULL ให้เป็นเครื่องหมายถูกสีเขียว" · เต็ม = ข่าวดี ไม่ใช่ป้ายห้าม */
        /* §ddLineWhy · เจ้าของถาม "short 2 คืออะไร" · เขียนเป็นคำสั่งเหมือนการ์ดในแอป
           แล้วสั่งต่อ "ไม่ต้องบอก BE · ระบุจำนวนเต็มที่รับได้" → "sell 1 more · 29 open · 11/40"
           = ขายเพิ่มอย่างน้อย 1 คนถึงคุ้ม · รับได้อีก 29 · จองแล้ว 11 จาก 40 */
        else if(c.need>5) s='🔴 '+code+' sell '+N(c.need)+' more · '+N(c.av)+' open · '+c.bk+'/'+c.cap;
        else if(c.need>0) s='🟠 '+code+' sell '+N(c.need)+' more · '+N(c.av)+' open · '+c.bk+'/'+c.cap;
        else if(c.av<=5) s='⚠️ '+code+' '+c.av+' left · '+c.bk+'/'+c.cap;
        else return;
        used[code]=r.name; bits.push('• '+s); });
      if(bits.length){ todo.push(_ddDLbl(d)); todo=todo.concat(bits); } });
    if(todo.length){ L.push(''); L.push('🎯 TO DO'); L=L.concat(todo);
      var codes=Object.keys(used); if(codes.length){ L.push(''); codes.forEach(function(k){ L.push(k+' = '+used[k]); }); }
      L.push('sell N more = pax needed to break even'); L.push('open = seats still sellable · booked/seats'); }
    else { L.push(''); L.push('🎯 TO DO'); L.push('• ✅ Nothing urgent'); }
  } else L.push('• ⚪ No boats assigned yet');
  return L.join('\n');
};
window.dashDayDetailCopy=function(){
  var txt=window.dashDayDetailLineText(); if(!txt) return;
  var done=function(){ if(typeof flShowToast==='function') flShowToast('Summary copied · paste it in the LINE group'); };
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done,function(){ window._ddCopyFallback(txt,done); }); return; } }catch(_){}
  window._ddCopyFallback(txt,done);
};
window._ddCopyFallback=function(txt,done){ try{ var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done(); }catch(_){} };
function _ddBodyHtml(){
  var rows=_ddRows();
  var S={b2c:_ddSum(rows,'b2c'), b2b:_ddSum(rows,'b2b')};
  var tot=S.b2c.val+S.b2b.val;
  var side=window._ddSide||'b2b';
  var rg=_ddRg();
  return (rg.days===1?_ddExecHtml(rows,rg):'')   /* §ddExec · สรุปผู้บริหารเฉพาะมุมมองวันเดียว */
    +'<div class="dv-ddsums">'+_ddSumCard('b2c',S.b2c,tot,side==='b2c')
      +_ddSumCard('b2b',S.b2b,tot,side==='b2b')+'</div>'
    +_ddSideBlock(rows,side);
}
function _ddHeadHtml(){
  var rg=_ddRg(), L=_ddRgLabel(rg);
  var rows=_ddRows();
  var ok=rows.filter(function(r){return !r.cxl;});
  var pax=0,val=0; ok.forEach(function(r){ pax+=r.pax; val+=r.val; });
  var cxl=rows.length-ok.length;
  var pres=_ddPresets().map(function(p){
    return '<span class="dv-ddpv'+((p.from===rg.from&&p.to===rg.to)?' on':'')+'" '
      +'onclick="dashDayDetailPreset(\''+p.k+'\')">'+p.n+'</span>'; }).join('');
  var arw=rg.days>1?laTp('ช่วงก่อนหน้า ({0} วัน)', rg.days):laT('วันก่อนหน้า');
  var arwN=rg.days>1?laTp('ช่วงถัดไป ({0} วัน)', rg.days):laT('วันถัดไป');
  return '<div class="dv-ddhr1"><span class="dv-ddl">'
    +'<button class="dv-arw" onclick="dashDayDetailShift(-1)" title="'+arw+'">&lsaquo;</button>'
    +'<span class="dv-ddnum'+(L.wide?' w':'')+'">'+L.num+'</span>'
    +'<span class="dv-dddgrp"><b class="dv-dddwk">'+L.wk+'</b>'
      +'<span class="dv-dddmo">'+L.mo+'</span></span>'
    +'<button class="dv-arw" onclick="dashDayDetailShift(1)" title="'+arwN+'">&rsaquo;</button></span>'
    /* §ddRe · centre wordmark like Boat Operation: LOVE ANDAMAN over the page name */
    +'<span class="dv-ddttl" title="'+(rg.days>1?laT('ทุกใบที่เข้าระบบในช่วงนี้ · แยก B2C / B2B')
                       :laT('ทุกใบที่เข้าระบบวันนี้ · แยก B2C / B2B'))+'"><i class="wm">LOVE ANDAMAN</i>'
      +(rg.days>1?laTp('รายละเอียดใบจอง {0} วัน', rg.days):laT('รายละเอียดใบจองทั้งวัน'))+'</span>'
    +'<span class="dv-ddkpi">'
      +'<span class="dv-chip"><b>'+ok.length+'</b> '+laT('ใบ')+'</span>'
      +'<span class="dv-chip"><b>'+pax+'</b> pax</span>'
      +'<span class="dv-chip money"><b>'+_dashMoneyShort(val)+'</b> '+(rg.days>1?laT('ยอดช่วงนี้'):laT('ยอดวันนี้'))+'</span>'
      +(cxl?('<span class="dv-chip warn"><b>'+cxl+'</b> '+laT('ยกเลิก')+'</span>'):'')
      +'<button class="dv-ddx" onclick="dashDayDetailClose()" title="'+laT('ปิด')+'">&times;</button>'
    +'</span></div>'
    /* §ddRange · แถวสอง · ปุ่มลัดซ้าย ช่องวันที่ขวา · ปุ่มลัดครอบสิ่งที่ถูกถามบ่อย
       ช่องวันที่ไว้สำหรับช่วงที่ปุ่มลัดไม่ครอบ (ปิดงบเดือนก่อน · เทียบไฮซีซัน) */
    +'<div class="dv-ddhr2">'
      +'<span class="dv-ddpre">'+pres+'</span>'
      +'<span class="dv-ddinp">'
        +'<i>'+laT('จาก','date')+'</i><input type="date" value="'+rg.from+'" max="'+rg.to+'" '
          +'onchange="dashDayDetailSetRange(\'from\',this.value)">'
        +'<i>'+laT('ถึง','date')+'</i><input type="date" value="'+rg.to+'" min="'+rg.from+'" '
          +'onchange="dashDayDetailSetRange(\'to\',this.value)">'
        +(rg.days===1?'<button class="dv-ddbtn" onclick="dashDayDetailCopy()">Copy for LINE</button>':'')
      +'</span>'
    +'</div>';
}
/* §dayDetail · แขวนไว้ที่ body ไม่ใช่ใน #dash-wrap · renderDash() เขียนทับ
   innerHTML ของ wrap ทั้งก้อน ป๊อปอัปที่อยู่ข้างในจะหายไปทุกครั้งที่เลื่อนวัน */
var _DD_CAP=300;   /* §ddRange · เพดานจำนวนแถวที่วาดครั้งแรก · กดดูทั้งหมดได้ */
window.dashOpenDayDetail=function(side){
  window._ddSide=(side==='b2c'||side==='b2b')?side:'b2b';
  /* ปุ่มที่กดเข้ามาเขียนว่า "รายละเอียดทั้งวัน" · เปิดมาต้องได้วันนั้นเสมอ
     ไม่ใช่ช่วงที่ตั้งค้างไว้เมื่อรอบก่อน */
  window._ddFrom=window._ddTo=(window._dashDate||TODAY_STR);
  window._ddShowAll=false;
  var ov=document.getElementById('dv-ddov');
  if(!ov){
    ov=document.createElement('div'); ov.id='dv-ddov'; ov.className='dv-ddov';
    ov.onclick=function(e){ if(e.target===ov) window.dashDayDetailClose(); };
    ov.innerHTML='<div class="dv-ddsheet"><div class="dv-ddhd" id="dv-ddhd"></div>'
      +'<div class="dv-ddbd" id="dv-ddbd"></div></div>';
    document.body.appendChild(ov);
    document.addEventListener('keydown', window._ddKey);
  }
  window._ddPaint();
  ov.style.display='block';
  document.body.classList.add('dd-open');   /* §ddBadge · hide the user badge while this sheet is open */
  window._ddFit();
};
/* §ddFit (2026-10-07) · the summary block fills exactly one screen: the travel-date list and the 7-day
   grid take what is left under the summary and scroll inside their own cards. Narrow screens: no fixed height. */
window._ddFit=function(){
  try{
    var bd=document.getElementById('dv-ddbd'), fit=document.getElementById('dv-ddfit');
    if(!bd||!fit) return;
    var r2=fit.querySelector('.dv-ddexr2'); if(!r2) return;
    r2.style.height='';
    if(window.innerWidth<1101 || !bd.clientHeight) return;
    var top=r2.getBoundingClientRect().top-bd.getBoundingClientRect().top+bd.scrollTop;
    r2.style.height=Math.max(320,Math.floor(bd.clientHeight-14-top))+'px';
  }catch(_){}
};
if(!window._ddFitOn){ window._ddFitOn=1; window.addEventListener('resize', function(){ window._ddFit(); }, {passive:true}); }
window._ddKey=function(e){ if(e.key==='Escape') window.dashDayDetailClose(); };
window._ddPaint=function(){
  /* The rows are bookings created in the picked range; load that range from
     operation-backend and paint again once it lands (only on success, so a
     failed load does not loop). */
  var rg=_ddRg();
  var ld=(typeof bookingV2OpsEnsureCreated==='function')?bookingV2OpsEnsureCreated(rg.from,rg.to):null;
  if(ld) ld.then(function(j){ if(j && document.getElementById('dv-ddbd')) window._ddPaint(); });
  var hd=document.getElementById('dv-ddhd'), bd=document.getElementById('dv-ddbd');
  if(hd) hd.innerHTML=_ddHeadHtml();
  if(bd) bd.innerHTML=_ddBodyHtml();
  if(window._ddFit) window._ddFit();
};
window.dashDayDetailPick=function(side){
  window._ddSide=side;
  var bd=document.getElementById('dv-ddbd'); if(bd) bd.innerHTML=_ddBodyHtml();
  if(window._ddFit) window._ddFit();
};
/* เลื่อนวันในป๊อปอัป · ขยับ _dashDate ตัวเดียวกับแถบหัวหน้า Dashboard แล้ววาดทั้งสองที่
   ปิดป๊อปอัปแล้วหน้าข้างหลังต้องอยู่วันเดียวกัน ไม่ใช่เด้งกลับวันเดิม */
window.dashDayDetailShift=function(delta){
  var rg=_ddRg(); var step=(+delta||0)*rg.days;
  window._ddFrom=_ddAddDays(rg.from,step); window._ddTo=_ddAddDays(rg.to,step);
  window._ddShowAll=false;
  /* ช่วงวันเดียว หน้าหลังยังตามมาด้วยเหมือนเดิม · เป็นช่วงแล้วไม่มีวันเดียวให้ไปอยู่ */
  if(rg.days===1 && typeof setDashDate==='function') setDashDate(window._ddFrom);
  window._ddPaint();
};
/* §ddRange · กดแถวแล้วเด้งไปหน้า Booking · ต้องปิดแผ่นก่อน ไม่งั้นแผ่นเต็มจอ
   ยังบังอยู่ข้างบน คนกดแล้วเหมือนไม่มีอะไรเกิดขึ้น */
window.dashDayDetailGo=function(id){
  window.dashDayDetailClose();
  if(typeof dashOpenBooking==='function') dashOpenBooking(id);
};
window.dashDayDetailClose=function(){
  var ov=document.getElementById('dv-ddov'); if(!ov) return;
  document.removeEventListener('keydown', window._ddKey);
  ov.remove();
  document.body.classList.remove('dd-open');
};

window.dashGoApprovals=function(){ var el=document.querySelector('[data-view=booking]'); if(el&&typeof nav==='function')nav(el); if(typeof bookingV2SwitchTab==='function')bookingV2SwitchTab('approvals'); };
window.dashGoBytrip=function(ds){ if(typeof bookingV2OpenFiltered==='function')bookingV2OpenFiltered('',ds||TODAY_STR); };
window.dashGoAccounting=function(){ var el=document.querySelector('[data-view=accounting]'); if(el&&typeof nav==='function')nav(el); };
window.dashGoAgents=function(){ var el=document.querySelector('[data-view=agents]'); if(el&&typeof nav==='function')nav(el); };   /* §dashLeft */
window.dashGoCancels=function(){ var el=document.querySelector('[data-view=booking]'); if(el&&typeof nav==='function')nav(el); if(typeof bookingV2SwitchTab==='function')bookingV2SwitchTab('all'); };
window.dashOpenBooking=function(id){ var el=document.querySelector('[data-view=booking]'); if(el&&typeof nav==='function')nav(el); if(typeof bookingV2OpenDetail==='function')bookingV2OpenDetail(id); };

const DV_CSS=`<style>
  /* ══════════ §dashV3 · หน้า Dashboard โฉมใหม่ ══════════════════════════
     ภาษาเดียวกับหน้า By trip date — การ์ดขาวขอบบาง มุม 12 · หัวการ์ดตัวเล็ก
     ตัวใหญ่พิมพ์ใหญ่ · ตัวเลข DM Mono · ต่างกันแค่หน้านี้วางบนพื้น navy
     เพราะเป็นหน้าที่เปิดค้างไว้ทั้งวัน ไม่ได้จ้องอ่านทีละบรรทัดเหมือน By trip */
  #dash-wrap *{box-sizing:border-box}
  /* §dashFit · 44px เป็นความสูง topbar ที่ฮาร์ดโค้ดไว้ · แต่สกินที่ใช้จริง
     (topbar-float-skin) ตั้ง --topbar:0px แล้วเปลี่ยนแถบบนเป็นปุ่มลอยมุมขวา
     หน้านี้จึงเหลือแถบว่าง 44px ที่ก้นจอเปล่า ๆ มาตลอด · ผูกกับตัวแปรจริงแทน */
  .dv-fr{position:relative;isolation:isolate;background:#16265C;min-height:calc(100dvh - var(--topbar, 44px));
    padding:8px 8px 12px;font-family:'DM Sans',Manrope,-apple-system,system-ui,sans-serif}
  /* แก้วต้องมีอะไรให้หักเห · พื้น navy เรียบเบลอแล้วไม่เห็นอะไร
     จึงวางไอสีของเส้นทางจริงไว้ข้างหลัง เบลอใหญ่จนอ่านไม่ออกว่าสีอะไร */
  .dv-fr::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;
    background:
      radial-gradient(58% 44% at 12% 8%,  rgba(255,153,153,.42), transparent 62%),
      radial-gradient(46% 40% at 88% 4%,  rgba(186,117,23,.34),  transparent 62%),
      radial-gradient(52% 46% at 78% 92%, rgba(15,110,86,.38),   transparent 64%),
      radial-gradient(50% 42% at 24% 96%, rgba(24,95,165,.42),   transparent 62%);
    filter:blur(20px) saturate(120%)}
  .dv-fr>*{position:relative;z-index:1}

  /* ── แถบหัว · เป็นชั้นที่ลอยอยู่จริง จึงเป็นแก้วได้ ── */
  .dv-hd{position:sticky;top:0;z-index:30;padding:6px 96px 9px 8px;margin-bottom:9px;border-radius:14px;
    background:linear-gradient(160deg, rgba(22,38,92,.82), rgba(12,24,62,.74));
    -webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);
    box-shadow:0 8px 26px rgba(2,10,30,.34), inset 0 1px 0 rgba(255,255,255,.18)}
  .dv-hdtop{position:relative;display:flex;align-items:center;gap:13px}
  .dv-arw{width:27px;height:27px;flex:none;border:1px solid rgba(255,255,255,.26);
    background:rgba(255,255,255,.10);border-radius:9px;display:flex;align-items:center;
    justify-content:center;color:#C9D6EC;font-size:14px;cursor:pointer;font-family:inherit;line-height:1}
  .dv-arw:hover{background:rgba(255,255,255,.20)}
  /* §dashNav · ปุ่ม ‹ › ต้องอยู่กับที่ตลอด · คนกดรัว ๆ เพื่อไล่ดูวัน
     ถ้าปุ่มขยับตามความยาวข้อความ กดครั้งที่สองจะพลาดเป้า
     วัดมาแล้ว: เลขวัน 17px (1 หลัก) ถึง 34px (2 หลัก) · ตรึงไว้ที่กว้างสุด */
  .dv-dnum{font-size:30px;font-weight:800;letter-spacing:-1px;line-height:1;color:#fff;
    font-family:'DM Mono',ui-monospace,monospace;
    display:inline-block;min-width:34px;text-align:center}
  /* ชื่อวัน/เดือน · MAY 59px ถึง SEPTEMBER 105px · Friday 49px ถึง Wednesday 90px
     ตรึงที่ 108px ครอบคลุมทุกกรณี · จัดชิดซ้ายไว้เหมือนเดิม */
  .dv-dgrp{display:inline-block;min-width:108px}
  .dv-dwk{display:block;font-size:14px;font-weight:800;line-height:1.05;color:#fff}
  .dv-dmo{position:relative;display:block;font-size:9px;font-weight:800;letter-spacing:.13em;
    color:#A8BAD8;text-transform:uppercase;cursor:pointer}
  .dv-dmo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
  .dv-today{background:#fff;color:#16265C;border:none;border-radius:999px;padding:5px 13px;
    font-size:11px;font-weight:700;font-family:inherit;flex:none;cursor:pointer;
    box-shadow:0 2px 10px rgba(2,10,30,.30)}
  .dv-brand{position:absolute;left:50%;transform:translateX(-50%);font-size:19px;font-weight:800;
    letter-spacing:.46em;padding-left:.46em;color:#fff;white-space:nowrap;pointer-events:none;
    max-width:40%;overflow:hidden;text-overflow:ellipsis}
  .dv-kpi{margin-left:auto;display:flex;align-items:center;gap:7px;flex-wrap:wrap;justify-content:flex-end}
  /* §dashFit · แบรนด์กลางหัวเป็น absolute จึงไม่รู้ว่าชิปตัวเลขมาถึงไหน
     วัดระยะทับจริง: 1366 ทับ 107px · 1440 ทับ 70 · 1512 ทับ 34 · 1680 ขึ้นไปไม่ทับ
     (ของเดิมทับอยู่แล้วตั้งแต่ 1512 · อ่านไม่ออกทั้งชื่อแบรนด์และตัวเลข)
     ตัวเลขคือของที่ต้องอ่าน แบรนด์เป็นของประดับ · จอแคบกว่า 1600 ซ่อนแบรนด์ */
  @media (max-width:1599px){ .dv-brand{display:none} }
  .dv-chip{font-size:11px;font-weight:600;color:#D6E2F5;background:rgba(255,255,255,.10);
    border:1px solid rgba(255,255,255,.20);border-radius:999px;padding:4px 11px;white-space:nowrap}
  .dv-chip b{font-family:'DM Mono',ui-monospace,monospace;font-weight:800;color:#fff;font-size:12.5px}
  .dv-chip.warn{background:rgba(232,74,63,.24);border-color:rgba(255,150,140,.42);color:#FFC9C3;cursor:pointer}
  .dv-chip.warn b{color:#FFD9D4}
  .dv-chip.ok{background:rgba(29,158,117,.24);border-color:rgba(123,227,184,.36);color:#9DF0CB}

  /* ป๊อปโอเวอร์ต้องอ่านออกเสมอ ไม่ว่าลอยทับการ์ดขาวใบไหน · จึงมีฐานเข้มของตัวเองก่อนแล้วค่อยโปร่ง */
  .dv-pop{display:none;position:absolute;top:38px;right:0;width:330px;z-index:80;border-radius:15px;
    padding:11px 13px 12px;
    background:linear-gradient(160deg, rgba(20,36,88,.94), rgba(12,24,62,.90));
    -webkit-backdrop-filter:blur(26px) saturate(190%);backdrop-filter:blur(26px) saturate(190%);
    border:1px solid rgba(255,255,255,.26);
    box-shadow:0 18px 46px rgba(2,10,30,.52), inset 0 1px 0 rgba(255,255,255,.30)}
  .dv-pop .ph{font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;
    color:#FFC9C3;margin-bottom:8px}
  .dv-pr{display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:10px;cursor:pointer;
    background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);margin-bottom:6px}
  .dv-pr:hover{background:rgba(255,255,255,.14)}
  .dv-pr .t{flex:1;min-width:0;font-size:11.5px;font-weight:700;color:#EAF0FB;line-height:1.3}
  .dv-pr .t i{display:block;font-style:normal;font-size:10px;font-weight:600;color:#A8BAD8;margin-top:1px}
  .dv-pr .n{font-family:'DM Mono',ui-monospace,monospace;font-size:15px;font-weight:800;color:#fff}
  .dv-pr .mn{display:block;font-family:'DM Mono',ui-monospace,monospace;font-size:10px;
    font-weight:700;color:#FFD79A;text-align:right}

  /* ── กริด 3 คอลัมน์ · กว้างตามน้ำหนักของแต่ละฝั่ง ── */
  /* §dashV3 · ทั้งหน้าอยู่ในหนึ่งจอ · ของยาว ๆ (ฟีด booking) เลื่อนในกรอบตัวเอง
     ไม่ให้หน้าเลื่อน เพราะหน้านี้เปิดค้างไว้ทั้งวัน ต้องกวาดตาเห็นทุกใบพร้อมกัน */
  .dv-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.95fr) minmax(0,1.18fr);
    gap:9px;align-items:stretch;height:calc(100dvh - var(--topbar, 44px) - 74px);overflow:hidden}
  /* §dashFit · height อย่างเดียวไม่พอ · grid track จะโตเกินค่าที่ตั้งไว้ถ้าลูกไม่ยอมหด
     (วัดที่ 1440x900 ได้ grid 1575 ทั้งที่สั่ง 782) → ปิด overflow ที่กริด
     แล้วให้แต่ละคอลัมน์เลื่อนในกรอบตัวเอง เป็นกฎที่หน้านี้ประกาศไว้เองอยู่แล้ว */
  .dv-col{display:flex;flex-direction:column;gap:9px;min-width:0;min-height:0;
    overflow-y:auto;overscroll-behavior:contain;
    scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.34) transparent}
  .dv-col::-webkit-scrollbar{width:6px}
  .dv-col::-webkit-scrollbar-thumb{background:rgba(255,255,255,.30);border-radius:4px}
  .dv-col::-webkit-scrollbar-track{background:transparent}
  /* การ์ดใบสุดท้ายของคอลัมน์คือใบที่ยืดได้ · ที่เหลือสูงตามเนื้อและห้ามหด
     (ไม่งั้น flex จะบีบการ์ด Bookings/day จนแถวสถิติข้างล่างโดนตัด) */
  .dv-col>*{flex:0 0 auto;min-height:0}
  .dv-col>.dv-c{display:flex;flex-direction:column}
  .dv-col>*:last-child{flex:1 1 auto}
  .dv-lvlist{overflow-y:auto;min-height:0;flex:1 1 auto;
    scrollbar-width:thin;scrollbar-color:#DAD5CC transparent}
  .dv-lvlist::-webkit-scrollbar{width:7px}
  .dv-lvlist::-webkit-scrollbar-thumb{background:#DAD5CC;border-radius:4px}
  .dv-lvlist::-webkit-scrollbar-track{background:transparent}
  /* คอลัมน์กลาง · ปฏิทินสูงตามเนื้อ · การ์ด overview กินที่เหลือ */
  .dv-col:nth-child(2)>.dv-cal{flex:0 0 auto}
  .dv-col:nth-child(2)>.dv-ov{flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
  .dv-col:nth-child(2)>.dv-ov .dv-plot{flex:1 1 auto;display:flex;flex-direction:column;justify-content:flex-end}
  /* §dashFit · กฎบีบเซลล์ย้ายไปอยู่ "หลัง" นิยาม .dv-cell แล้ว (ดูท้ายบล็อกปฏิทิน)
     ของเดิมเขียน @media (max-height:900px){.dv-cell{min-height:54px}} ไว้ตรงนี้
     ซึ่งอยู่ก่อนนิยาม .dv-cell{min-height:64px} 168 บรรทัด · media ไม่เพิ่ม specificity
     กฎจึงไม่เคยทำงานเลย (วัดที่จอสูง 900 ได้เซลล์ 79px ไม่ใช่ 54px) */

  /* ══ §dashV3 · การ์ดขาวมาตรฐานของหน้านี้ · token เดียวกับ By trip ══════ */
  .dv-c{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;
    box-shadow:0 6px 22px rgba(2,10,30,.10)}

  /* ── การ์ด Bookings / day ─────────────────────────────────────────────
     พื้นขาวทึบ เข้าชุดกับใบอื่น · ของที่ได้มาจากรอบออกแบบ: เส้นแนวโน้มพาดยอดแท่ง
     แท่งไล่สีมีราง (เห็นเพดาน) · เน้นวันนี้ · สลับ 7/30 วัน */
  .dv-bd{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;
    box-shadow:0 6px 22px rgba(2,10,30,.10);padding:13px 14px 12px;overflow:hidden}
  .dv-bdhd{display:flex;align-items:center;gap:8px;margin-bottom:9px}
  .dv-bdt{font-size:13.5px;font-weight:800;color:#12518F}
  .dv-bdseg{display:flex;border-radius:999px;overflow:hidden;margin-left:auto;
    border:1px solid rgba(0,0,0,.10);background:#F7F5F2}
  .dv-bdseg b{font-size:10px;font-weight:700;padding:4px 10px;color:#7a736c;cursor:pointer}
  .dv-bdseg b.on{background:#22262e;color:#fff}
  .dv-bdup{font-size:10.5px;font-weight:800;border-radius:999px;padding:3px 9px;white-space:nowrap}
  .dv-bdup.up{background:#E6F5EC;color:#0F6E56;border:1px solid #BFE6D2}
  .dv-bdup.dn{background:#FCEBEB;color:#A32D2D;border:1px solid #F0CFCF}
  /* ความสูงล็อกเป็นตัวเลขตายตัว เพื่อให้ svg ทับ "รางแท่ง" ได้พอดีเป๊ะ
     4 (pad-top) + 20 (ตัวเลข) + 76 (ราง) + 6 + 38 (ป้ายวัน) + 5 (pad-bottom) = 149 */
  .dv-bdchart{position:relative;height:149px;margin:7px 0 0}
  /* เส้นแนวโน้มต้องอยู่ "เหนือ" แท่ง · ไม่งั้นแท่งจะบังจนเส้นขาดเป็นช่วง ๆ
     เห็นชัดมากตอนโหมด 30 วันที่แท่งถี่ — เส้นจะกลายเป็นเส้นประ */
  .dv-bdchart svg{position:absolute;left:0;right:0;top:24px;width:100%;height:76px;overflow:visible;
    z-index:2;pointer-events:none}
  .dv-bdcols{position:absolute;inset:0;display:flex;gap:0;align-items:flex-end;z-index:1}
  .dv-bdcol{flex:1;display:flex;flex-direction:column;align-items:center;height:100%;
    justify-content:flex-end;border-radius:11px;padding:4px 1px 5px;position:relative;min-width:0}
  .dv-bdv{font-family:'DM Mono',ui-monospace,monospace;font-size:15px;font-weight:800;
    line-height:16px;margin-bottom:4px;color:#3a3a36}
  .dv-bdbar{width:64%;height:76px;border-radius:8px 8px 5px 5px;display:flex;align-items:flex-end;
    overflow:hidden;margin-bottom:6px;background:#F4F6F4;box-shadow:inset 0 0 0 1px #ECEFEC}
  .dv-bdbar i{display:block;width:100%;border-radius:7px 7px 4px 4px;
    background:linear-gradient(180deg,#A9E5C9,#2E9B72);box-shadow:inset 0 1px 0 rgba(255,255,255,.70)}
  .dv-bddw{font-size:9px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;
    line-height:13px;color:#9b9088}
  .dv-bddd{font-family:'DM Mono',ui-monospace,monospace;font-size:9px;font-weight:600;
    line-height:12px;color:#b6b1a8}
  .dv-bdbk{font-family:'DM Mono',ui-monospace,monospace;font-size:9px;font-weight:600;
    line-height:13px;color:#b6b1a8}
  /* วันนี้ · แผ่นมิ้นต์อ่อน + ขีดเข้มใต้ ตามภาษาของ By trip */
  .dv-bdcol.now{background:#F1F8F4;box-shadow:inset 0 0 0 1px #DCEBE3, inset 0 -3px 0 #15382B}
  .dv-bdcol.now .dv-bdv{color:#15382B}
  .dv-bdcol.now .dv-bddw{color:#4C6157}
  .dv-bdtd{position:absolute;top:-7px;left:50%;transform:translateX(-50%);font-size:7px;
    font-weight:800;letter-spacing:.08em;border-radius:999px;padding:1px 6px;white-space:nowrap;
    background:#15382B;color:#fff}
  /* §dashTdy · ป้ายของ "วันที่เลือกอยู่" ต้องเบากว่าป้าย TODAY จะได้ไม่แย่งสายตา */
  .dv-bdtd.sel{background:#9b9088}
  /* ช่องริมสุด · ป้ายที่จัดกลางจะยื่นพ้นการ์ดแล้วโดน overflow:hidden ตัดครึ่ง
     ดันเข้ามาชิดขอบในของช่องแทน */
  .dv-bdcol:last-child .dv-bdtd{left:auto;right:0;transform:none}
  .dv-bdcol:first-child .dv-bdtd{left:0;transform:none}
  /* วันนี้ที่ไม่ใช่ช่องที่เลือก · แค่ตีกรอบไว้ ไม่ต้องเป็นแผ่นทึบแข่งกับช่องที่เลือก */
  .dv-bdcol.tdy{box-shadow:inset 0 0 0 1px #DCEBE3}
  .dv-bdcol.tdy .dv-bdv{color:#15382B}
  .dv-bdfoot{display:flex;align-items:stretch;margin-top:10px;padding-top:9px;
    border-top:1px solid #EFEBE5}
  .dv-bdfoot .s{flex:1;text-align:center;min-width:0}
  .dv-bdfoot .s b{display:block;font-family:'DM Mono',ui-monospace,monospace;font-size:19px;
    font-weight:800;line-height:1.1;color:#3a3a36}
  .dv-bdfoot .s b.dim{color:#b6b1a8}
  .dv-bdfoot .s i{display:block;font-style:normal;font-size:9.5px;font-weight:600;
    margin-top:1px;color:#9b9088}
  .dv-bdfoot .s u{display:block;text-decoration:none;font-size:9px;font-weight:600;
    margin-top:1px;color:#b6b1a8}
  .dv-bdfoot .sep{width:1px;margin:2px 0;background:#EFEBE5}

  /* ── ฟีด Live bookings ────────────────────────────────────────────────
     ชื่อทริปขึ้นก่อน เพราะเวลากวาดตาดูฟีดสด สิ่งที่ต้องรู้ก่อนคือ
     "ทริปไหน วันไหน กี่คน" ไม่ใช่ "ใครจอง" */
  .dv-lvhd{display:flex;align-items:stretch;padding:2px 0 9px;margin-bottom:3px;
    border-bottom:1px solid #EFEBE5}
  .dv-lvhd .s{flex:1;text-align:center;min-width:0}
  .dv-lvhd .s b{display:block;font-family:'DM Mono',ui-monospace,monospace;font-size:17px;
    font-weight:800;line-height:1.1;color:#3a3a36}
  .dv-lvhd .s i{display:block;font-style:normal;font-size:9.5px;font-weight:600;color:#9b9088;margin-top:1px}
  .dv-lvhd .sep{width:1px;margin:2px 0;background:#EFEBE5}
  /* แถวละ 2 บรรทัด · บน = ชื่อทริปสีเส้นทาง + เงิน · ล่าง = วันเดินทาง · จำนวน · voucher
     ใครจองอ่านจากชิปสีทางซ้าย ไม่ต้องมีบรรทัดที่สาม */
  .dv-lvlist{display:flex;flex-direction:column;gap:3px;margin-top:5px}
  .dv-lv{display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:8px;
    border:1px solid #F1EEE9;cursor:pointer;background:#fff}
  .dv-lv:hover{background:#FAFAF8;border-color:#E2DED6}
  .dv-lv.cx{opacity:.5}
  .dv-lvm{flex:none;width:74px;display:flex;align-items:center}
  /* inline-flex ไม่ยอมตัดท้ายด้วย … · ต้องเป็น block ถึงจะ ellipsis ได้
     ชิปแคบ 74px · คืนที่ให้ชื่อทริปเต็ม ๆ ในคอลัมน์แคบ */
  .dv-lvmk{display:block;max-width:74px;height:21px;line-height:21px;padding:0 6px;
    border-radius:6px;font-size:9px;font-weight:800;letter-spacing:.01em;text-align:center;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-lvtx{flex:1;min-width:0;display:flex;flex-direction:column;gap:0}
  .dv-lvtx .rt{font-size:11.5px;font-weight:800;line-height:1.35;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-lvtx .rt em{font-style:normal;color:#A32D2D;font-weight:700}
  .dv-lvtx .dt{font-family:'DM Mono',ui-monospace,monospace;font-size:10px;font-weight:600;
    line-height:1.35;color:#8a857d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-lvtx .dt b{font-weight:600;color:#b0aaa0}
  .dv-lvrt{flex:none;text-align:right;display:flex;flex-direction:column;align-items:flex-end;gap:0}
  .dv-lvrt .m{font-family:'DM Mono',ui-monospace,monospace;font-size:11.5px;font-weight:800;
    color:#2c2c2a;line-height:1.35}
  .dv-lvrt .t{font-size:9px;color:#b0aaa0;font-weight:600;line-height:1.35;white-space:nowrap}
  .dv-lvrt .t b{color:#1C7A43;background:#DFF3C4;border-radius:4px;padding:0 4px;
    font-size:8.5px;font-weight:800}

  /* ══ §dashV3 · ชิ้นส่วนกลางของการ์ด · ยืมภาษาจาก By trip มาทั้งชุด ═════
     หัวการ์ดตัวเล็กพิมพ์ใหญ่ + ชื่อตัวใหญ่ · แถวสถิติตัวเลข DM Mono
     ป้ายเป็นเม็ดยา · เส้นคั่นบาง ๆ สีครีม */
  .dv-ct{font-size:10px;font-weight:800;letter-spacing:.07em;color:#1F2124;text-transform:uppercase;
    display:flex;align-items:center;gap:7px;padding:11px 12px 8px;flex-wrap:wrap}
  .dv-ct .big{font-size:13.5px;font-weight:800;letter-spacing:0;text-transform:none;color:#12518F}
  .dv-ct .sp{margin-left:auto}
  .dv-cnt{background:#EFEBE7;color:#403833;border-radius:999px;padding:2px 9px;font-size:10.5px;
    font-weight:800;letter-spacing:0;text-transform:none;white-space:nowrap}
  .dv-cnt.go{background:#E6F5EC;color:#0F6E56}
  .dv-avrow{display:flex;align-items:stretch;padding:2px 8px 10px}
  .dv-av{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0}
  .dv-av .v{font-family:'DM Mono',ui-monospace,monospace;font-size:20px;font-weight:800;
    line-height:1.05;color:#3a3a36}
  .dv-av .k{font-size:9.5px;color:#9b9088;font-weight:600;white-space:nowrap}
  .dv-av .u{font-size:9px;color:#b6b1a8;font-weight:600;white-space:nowrap}
  .dv-avs{width:1px;background:#EFEBE5;margin:2px 0}
  .dv-sec{font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;
    color:#b0aaa0;padding:9px 12px 3px;border-top:1px solid #F1EEE9;margin-top:2px}
  .dv-empty{padding:14px 12px;text-align:center;font-size:11px;color:#9b9088;
    border-top:1px solid #F1EEE9;margin-top:2px}
  .dv-pr2{display:flex;align-items:center;gap:9px;padding:6px 12px}
  .dv-pr2.bt{cursor:pointer}
  .dv-pr2.bt:hover{background:#FAFAF8}
  .dv-pr2 .pm{width:26px;height:26px;border-radius:8px;color:#fff;display:flex;align-items:center;
    justify-content:center;font-size:9px;font-weight:800;flex:none}
  .dv-pr2 .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
  .dv-pr2 .tx .n{font-size:12px;font-weight:800;color:#2c2c2a;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis}
  .dv-pr2 .tx .s{font-size:9.5px;color:#9b9088;font-weight:600;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis}
  .dv-pr2 .rt{flex:none;text-align:right}
  .dv-pr2 .rt b{display:block;font-family:'DM Mono',ui-monospace,monospace;font-size:15px;
    font-weight:800;line-height:1.1;color:#0C6B47}
  .dv-pr2 .rt i{display:block;font-style:normal;font-size:9px;color:#b6b1a8;font-weight:600}
  /* §dashBoatFrame · กรอบของรายการท่า+เรือ · การ์ดจะได้ไม่สูงตามจำนวนเรือ
     ⚠ max-height เป็นเพดาน ไม่ใช่ความสูงตายตัว · วันที่เรือออกน้อยการ์ดยังเตี้ยตามเดิม
       ไม่มีช่องว่างเปล่าค้างไว้
     ⚠ แถบเลื่อนตัวนี้ "ต้องเห็น" ต่างจากของ sidebar ที่ซ่อนทิ้ง
       เพราะกรอบเล็กและไม่มีอะไรอื่นบอกว่ายังมีเรืออีกข้างล่าง
     ⚠ overscroll-behavior:contain กันไม่ให้เลื่อนสุดกรอบแล้วไปลากคอลัมน์ทั้งอันต่อ */
  .dv-blist{max-height:248px;overflow-y:auto;overscroll-behavior:contain;
    scrollbar-width:thin;scrollbar-color:#DAD5CC transparent}
  .dv-blist::-webkit-scrollbar{width:7px}
  .dv-blist::-webkit-scrollbar-thumb{background:#DAD5CC;border-radius:4px}
  .dv-blist::-webkit-scrollbar-track{background:transparent}
  /* หัวข้อในกรอบเกาะบนไว้ · เลื่อนแล้วยังรู้ว่ากำลังดูบล็อกไหนอยู่ */
  .dv-blist .dv-sec{position:sticky;top:0;z-index:1;background:#fff;margin-top:0}
  .dv-more{margin:4px 12px 2px;text-align:center;font-size:10px;color:#7d7a74;cursor:pointer;
    padding:5px;border-radius:8px;background:#F7F5F2;font-weight:600}
  .dv-more b{font-family:'DM Mono',ui-monospace,monospace;color:#0C6B47}
  /* §dayDetail · แถวนี้เดิมมีแค่ข้อความสถานะจึงจัดกลาง · ตอนนี้มีปุ่มด้วย แยกไปคนละข้าง */
  .dv-sync{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:10px;
    padding:0 2px;font-size:10px;color:#b0aaa0}
  .dv-sync .sy{display:inline-flex;align-items:center;gap:6px;min-width:0;
    overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

  /* ── ปฏิทิน Seats available ── */
  .dv-cal{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;
    box-shadow:0 6px 22px rgba(2,10,30,.10);padding:0 12px 12px}
  .dv-calnav{display:inline-flex;align-items:center;gap:7px}
  .dv-calnav b{font-size:12.5px;font-weight:800;color:#2c2c2a;min-width:104px;text-align:center;
    letter-spacing:0;text-transform:none}
  .dv-calarw{width:22px;height:22px;border:1px solid rgba(0,0,0,.13);background:#fff;border-radius:7px;
    display:inline-flex;align-items:center;justify-content:center;color:#7d7a74;font-size:12px;cursor:pointer}
  .dv-calarw:hover{background:#F4F2EE}
  .dv-chips{display:flex;gap:5px;flex-wrap:wrap;padding:0 0 9px}
  .dv-chips span{cursor:pointer;font-size:10.5px;font-weight:700;padding:3px 10px;border-radius:999px;
    border:1px solid #E4E0D8;color:#6b675f;letter-spacing:0;text-transform:none}
  .dv-chips span.on{background:#22262e;color:#fff;border-color:#22262e}
  .dv-lg{display:flex;gap:12px;margin-bottom:8px;font-size:9.5px;color:#8a857d;flex-wrap:wrap;
    align-items:center;font-weight:600}
  .dv-lg i{width:9px;height:9px;border-radius:3px;border:1px solid rgba(0,0,0,.12);display:inline-block;
    margin-right:4px;vertical-align:-1px}
  .dv-calg{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
  .dv-calg .dw{text-align:center;font-size:9.5px;color:#a8a29a;font-weight:800;letter-spacing:.06em;
    text-transform:uppercase;padding-bottom:2px}
  .dv-cell{border-radius:9px;min-height:64px;padding:5px 7px;display:flex;flex-direction:column;
    border:1px solid rgba(0,0,0,.05)}
  .dv-cell .d{display:block;font-size:10px;font-weight:800}
  .dv-cell .big{margin-top:auto;display:flex;align-items:baseline;gap:3px}
  .dv-cell .big .n{font-family:'DM Mono',ui-monospace,monospace;font-size:19px;font-weight:800;line-height:1}
  .dv-cell .big .s{font-size:9px;opacity:.72;font-weight:600}
  .dv-cell .p{margin-top:3px;font-size:8.5px;font-weight:800;color:#1B6AA6;background:#E4EFFA;
    border-radius:5px;padding:1px 5px;align-self:flex-start;font-family:'DM Mono',ui-monospace,monospace}
  /* §dashFit · ปฏิทิน 7 ช่องต้องครบเสมอ · วัดแล้วช่องหนึ่งขั้นต่ำ 73.6px
     กว้าง 1512 ได้ 546/546 พอดีเป๊ะ · 1440 ได้ 512 ขาด 33 · 1366 ได้ 477 ขาด 68
     (ของเดิมไม่เห็นปัญหาเพราะ <1500 ตกไปโหมด 2 คอลัมน์ที่คอลัมน์กลางกว้างกว่า)
     บีบช่องไฟ+ขอบในแทนการซ่อนวันอาทิตย์ · ตัวเลขคงขนาดเดิม เพราะเป็นของที่ต้องอ่าน */
  @media (min-width:1366px) and (max-width:1519px){
    .dv-calg{gap:3px}
    .dv-cell{padding:5px 4px}
    .dv-cell .big{gap:2px}
    .dv-cell .big .s{font-size:8.5px}
    .dv-cell .p{font-size:8px;padding-left:4px;padding-right:4px}
  }
  @media (max-height:960px){ .dv-cell{min-height:52px} }
  @media (max-height:880px){ .dv-cell{min-height:44px} }
  /* §dashFit · จอสูง ≤940 · วัดที่ 1440x900 คอลัมน์กลางยังล้น 72px
     ไล่เก็บทีละจุดตามที่วัดได้ · ชิปกรองเส้นทาง 3 บรรทัด → 1 บรรทัดปัดข้าง (−54)
     ตัวเลขในเซลล์ 19→17 (−10) · ช่องไฟ legend/footer (−11) = 75px พอดี
     ไม่แตะจำนวนวันหรือจำนวนเส้นทาง เพราะนั่นคือเนื้อหาจริงที่ต้องเห็นครบ */
  /* min-width:821px · จอโทรศัพท์ก็เตี้ยกว่า 940 เหมือนกัน แต่หน้ามือถือเลื่อนได้อยู่แล้ว
     ไม่ต้องบีบอะไร · กันไม่ให้กฎชุดนี้ไปเปลี่ยนหน้าที่ §mobDash จัดไว้ดีแล้ว */
  @media (max-height:940px) and (min-width:821px){
    .dv-chips{flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;
      -webkit-overflow-scrolling:touch;scrollbar-width:none}
    .dv-chips::-webkit-scrollbar{display:none}
    .dv-chips span{flex:none}
    .dv-chips{padding-bottom:6px}
    .dv-cell .big .n{font-size:17px}
    .dv-lg{margin-bottom:4px}
    .dv-calft{margin-top:7px;padding-top:7px}
  }
  .dv-calft{display:flex;align-items:center;gap:9px;margin-top:11px;padding-top:10px;
    border-top:1px solid #F1EEE9}
  .dv-calft .t{font-size:11.5px;color:#6b675f;font-weight:700}
  .dv-calft .r{margin-left:auto;font-size:11px;color:#8a857d;font-weight:600}
  .dv-calft .r b{font-family:'DM Mono',ui-monospace,monospace;font-size:19px;font-weight:800;color:#2c2c2a}
  .dv-calft button{background:#15382B;color:#fff;border:none;border-radius:9px;padding:6px 13px;
    font-size:11px;font-weight:700;cursor:pointer;font-family:inherit}
  /* ── §dashProg · ปุ่มสลับ ปฏิทิน / โปรแกรมรายวัน + การ์ดโปรแกรมรายวัน ── */
  .dv-vseg{display:inline-flex;background:#EEF1F6;border-radius:9px;padding:2px;gap:2px;margin-left:8px;letter-spacing:0;text-transform:none}
  .dv-vseg span{cursor:pointer;height:24px;padding:0 10px;border-radius:7px;font-size:11px;font-weight:700;color:#5B6683;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
  .dv-vseg span.on{background:#16265C;color:#fff}
  .dv-cell .p i,.dv-cell .d i{font-style:normal}
  .dp-top{display:flex;align-items:center;gap:8px;padding:0 0 8px;flex-wrap:wrap}
  .dp-pier{display:inline-flex;border:1px solid #E4E0D8;border-radius:999px;overflow:hidden}
  .dp-pier span{cursor:pointer;font-size:10.5px;font-weight:700;padding:3px 10px;color:#6b675f}
  .dp-pier span.on{background:#22262e;color:#fff;border-radius:999px}
  .dp-today{cursor:pointer;font-size:10.5px;font-weight:700;color:#0B6B47;border:1px solid #BFE3D2;background:#EFF9F4;border-radius:999px;padding:3px 10px}
  .dp-sum{margin-left:auto;text-align:right;font-size:11.5px;color:#4a4a46}
  .dp-sum b{font-size:14px;color:#22262e}
  .dp-sum i{display:block;font-style:normal;font-family:'DM Mono',ui-monospace,monospace;font-size:10px;color:#8a857d}
  .dp-body{max-height:470px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#DAD5CC transparent;padding-right:2px}
  .dp-fm{border:1px solid #E6E9F0;border-radius:10px;margin-bottom:7px;overflow:hidden}
  .dp-r{display:grid;grid-template-columns:14px minmax(0,1.4fr) 92px minmax(0,1.5fr) 44px 98px 70px 86px;align-items:center;gap:8px;padding:6px 10px;font-size:12.5px;color:#22262e}
  .dp-h{background:#F7F8FB;border-left:4px solid var(--c);cursor:pointer;padding:8px 10px}
  .dp-h:hover{background:#F0F3F8}
  .dp-r .ar{color:#9AA0AE;font-size:10px}
  .dp-h .nm{font-weight:800;font-size:13.5px;color:var(--c);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dp-h .nm i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:6px;vertical-align:1px}
  .dp-h .px{grid-column:3;font-size:10.5px;color:#8a857d;white-space:nowrap}
  .dp-h .px b{font-size:14px;color:#22262e}
  .dp-v{border-top:1px solid #EEF1F6;cursor:pointer;padding-left:14px}
  .dp-v:hover{background:#FAFBFD}
  .dp-v .nm{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dp-v .tm{font-family:'DM Mono',ui-monospace,monospace;font-size:11px;color:#6b675f;white-space:nowrap}
  .dp-v.off{cursor:default;opacity:.62}
  .dp-r .bd{white-space:nowrap;overflow:hidden}
  .dp-r .q{font-weight:800;margin-right:7px;font-size:12.5px}
  .dp-r .q s{text-decoration:none;font-weight:600;color:#9AA0AE;font-size:10px;margin-left:1px}
  .dp-r .q.f{color:#A32D2D} .dp-r .q.f s{color:#C97A74}
  .dp-lk{display:inline-flex;align-items:center;gap:3px;color:#7C3AED;font-weight:800;font-size:12px}
  .dp-r .tt{text-align:right;font-size:11px;color:#6b675f;white-space:nowrap}
  .dp-r .tt b{font-size:13.5px;color:#22262e;font-family:'DM Mono',ui-monospace,monospace}
  .dp-r .frc{justify-self:end}
  .dp-fr{font-size:10.5px;font-weight:800;border-radius:8px;padding:2px 8px;background:#E3F4EC;color:#0B6B47;white-space:nowrap}
  .dp-fr.low{background:#FFF1DC;color:#9A5B00} .dp-fr.full{background:#FBE3E0;color:#A32D2D}
  .dp-fr.none{background:#F1F2F5;color:#8a857d} .dp-fr.off{background:#F1F2F5;color:#8a857d}
  .dp-r .rn{font-size:10.5px;color:#8a857d;text-align:right;white-space:nowrap}
  .dp-none{padding:26px 8px;text-align:center;color:#a8a29a;font-size:12px}
  @media (max-width:820px){
    .dv-vseg{display:flex;width:100%;margin:8px 0 0;order:9}
    .dv-vseg span{flex:1;justify-content:center;height:32px;font-size:12.5px}
    .dv-cal .dv-ct{flex-wrap:wrap}
    .dv-cal .dv-ct .dv-cnt{display:none}
    /* ปฏิทินมือถือ · ย่อให้ครบ 7 วันในจอ · ตัวใหญ่ = ที่ว่าง · ตัวเล็ก = pax */
    .dv-calsc .dv-calg{min-width:0 !important;gap:3px}
    .dv-cell{min-height:50px;padding:4px 3px;text-align:center}
    .dv-cell .big{justify-content:center}
    .dv-cell .big .s,.dv-cell .p i,.dv-cell .d .tdl{display:none}
    .dv-cell .big .n{font-size:15px}
    .dv-cell .p{align-self:center;font-size:8.5px;padding:0 3px}
    .dp-body{max-height:none;overflow:visible}
  }
  /* การ์ดแคบ (มือถือ · จอโน้ตบุ๊กที่คอลัมน์กลางแคบ) · แถวละ 2 บรรทัด: ชื่อ · pax/เวลา · ว่าง  /  A C I F · ล็อก · จอง/ความจุ */
  .dv-prog{container:dprog/inline-size}
  @container dprog (max-width:720px){
    .dp-r{grid-template-columns:12px minmax(0,1fr) auto auto;grid-template-areas:"ar nm px fr" ". bd lk tt";row-gap:3px}
    .dp-v{grid-template-areas:"ar nm tm fr" ". bd lk tt"}
    .dp-r .ar{grid-area:ar} .dp-r .nm{grid-area:nm} .dp-h .px{grid-area:px;grid-column:auto} .dp-v .tm{grid-area:tm}
    .dp-r .bd{grid-area:bd} .dp-r .lkc{grid-area:lk} .dp-r .tt{grid-area:tt} .dp-r .frc{grid-area:fr} .dp-r .rn{display:none}
  }

  /* ── Bookings overview ── */
  .dv-ov{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;
    box-shadow:0 6px 22px rgba(2,10,30,.10);padding:0 12px 12px}
  .dv-ovsub{font-size:10.5px;color:#8a857d;padding:0 0 8px;font-weight:600}
  .dv-ovsub b{color:#2c2c2a;font-family:'DM Mono',ui-monospace,monospace}
  .dv-ovseg{display:inline-flex;background:#F7F5F2;border:1px solid rgba(0,0,0,.10);
    border-radius:999px;overflow:hidden}
  .dv-ovseg button{border:none;cursor:pointer;font-size:10px;font-weight:700;padding:4px 11px;
    background:transparent;color:#7a736c;font-family:inherit}
  .dv-ovseg button.on{background:#22262e;color:#fff}
  .dv-plot{background:#FBFAF8;border:1px solid #F1EEE9;border-radius:10px;padding:16px 10px 8px}
  /* §ovFit · the bar area was an inline height:150px in both plot modes (day and month/year).
     The middle column is calendar (content height) + this card, inside a grid pinned to
     100vh-118px, so the two share a fixed budget. The calendar is the bigger half and is sized by
     its own content, which left 150px of bars taller than the card had room for: the stats row
     underneath was pushed out of the card and off the bottom of the page.
     The height lives here so it can step down with the viewport. It MUST stay a definite length —
     the bars inside are percentage-height (the day bar computes one, the month/year wrapper is
     height:100%), and a percentage does not resolve against a parent whose height is auto, so
     flex-sizing this box instead collapsed every bar to 0px. */
  .dv-barbox{position:relative;width:100%;height:150px;
    display:flex;align-items:flex-end;justify-content:center}
  @media (max-height:1000px){ .dv-barbox{height:64px} }
  @media (max-height:880px){  .dv-barbox{height:56px} }
  /* Guard: a month with six calendar rows, or more routes than today has, can still exceed the
     budget. Then the card scrolls inside its own frame — the rule this dashboard already states for
     long content — instead of spilling its stats row off the bottom of the page. */
  .dv-col:nth-child(2)>.dv-ov{overflow-y:auto}
  /* §dashFit · จอสูง ≤940 (MacBook Air 1440x900 / 1366x768)
     ปฏิทินเดือนกินไป ~633px เหลือให้การ์ด overview แค่ ~140px
     บีบการ์ดลงเท่านั้นแล้วกราฟโดนตัดครึ่ง อ่านไม่ได้ทั้งคู่
     → ให้การ์ดสูงตามเนื้อจริง แล้วปล่อยให้ "คอลัมน์" เป็นตัวเลื่อนแทน
     หน้ายังไม่เลื่อน (เงื่อนไขที่ขอ) แต่การ์ดไม่โดนตัด */
  @media (max-height:940px) and (min-width:821px){
    .dv-col:nth-child(2)>.dv-ov{flex:0 0 auto;overflow-y:visible}
  }
  .dv-ovlg{display:flex;flex-wrap:wrap;gap:12px;margin-top:10px;font-size:10px;font-weight:600;color:#8a857d}
  .dv-ovlg b{color:#2c2c2a;font-weight:700}
  .dv-ovlg i{width:8px;height:8px;border-radius:2px;display:inline-block;margin-right:4px;vertical-align:-1px}
  /* §dashFit · เดิมตัดที่ 1500px · MacBook Air 1440 กับ MacBook Pro 14" 1512
     ตกลงมาโหมด 2 คอลัมน์ height:auto ทั้งคู่ → หน้าเลื่อนยาว 1713px บนจอ 900px
     ย้ายมาตัดที่ 1365 · โน้ตบุ๊กจริงทุกรุ่นที่ใช้อยู่ (1366/1440/1470/1512/1728)
     ได้ 3 คอลัมน์เต็มจอหมด · ต่ำกว่านั้นคอลัมน์จะแคบจนตัวหนังสือโดนตัด
     (วัดที่ 1280: ช่องชื่อทริปเหลือ 131px จากที่ต้องการ 186px) จึงยังเป็น 2 คอลัมน์หน้ายาวเหมือนเดิม */
  @media (max-width:1365px){
    .dv-grid{grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);height:auto;overflow:visible}
    .dv-col{overflow-y:visible}
    .dv-col:nth-child(3){grid-column:1/-1;flex-direction:row;flex-wrap:wrap}
    .dv-col:nth-child(3)>*{flex:1 1 380px}
    .dv-lvlist{max-height:520px}
  }
  /* ══ §mobDash · โทรศัพท์ ════════════════════════════════════════════════
     หน้านี้ทำตอนจอใหญ่อย่างเดียว · บนมือถือแทบทุกอย่างพัง วัดมาแล้วดังนี้ */
  @media (max-width:820px){
    /* แบรนด์วางกลางแบบ absolute · จอแคบมันไปนั่งทับตัวเลขวันที่ อ่านไม่ออกทั้งคู่
       และหางไข่ปลาจาก text-overflow ไปโผล่บนปุ่ม › จนดูเหมือนปุ่มเสีย
       ที่ว่างตรงกลางไม่มีแล้ว · ซ่อนไปเลยดีกว่าให้ทับกัน (แบบเดียวกับ .pkh-brand) */
    .dv-brand{display:none}
    /* หัวการ์ด · แถวบนคือวันที่ แถวล่างคือตัวเลข · ไม่ปนกัน */
    .dv-hd{padding:8px 92px 10px 10px;border-radius:16px}
    .dv-hdtop{flex-wrap:wrap;gap:9px}
    .dv-dnum{font-size:26px}
    .dv-arw{width:38px;height:38px;font-size:16px}
    .dv-today{min-height:36px}
    /* ชิปตัวเลข · เต็มบรรทัดแล้วปัดดูแนวนอน · เรียงลงมา 5 แถวกินครึ่งจอ */
    .dv-kpi{margin-left:0;width:100%;flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;
      -webkit-overflow-scrolling:touch;padding-bottom:2px;margin-right:-92px}
    .dv-kpi::-webkit-scrollbar{display:none}
    .dv-chip{flex:none}
    .dv-pop{left:8px;right:8px;width:auto;max-width:none}

    /* คอลัมน์เดียว · ของเดิมกฎ 1500px ทำให้คอลัมน์ 3 เป็นแถวนอน ต้องรีเซ็ตด้วย */
    .dv-grid{grid-template-columns:minmax(0,1fr);gap:10px}
    .dv-col:nth-child(3){flex-direction:column;flex-wrap:nowrap}
    .dv-col:nth-child(3)>*{flex:0 0 auto}
    .dv-col>*:last-child{flex:0 0 auto}
    .dv-lvlist{max-height:420px}
    /* ══ ปฏิทินที่นั่ง ══════════════════════════════════════════════════
       repeat(7,1fr) ไม่ช่วยอะไร เพราะ 1fr ไม่ยอมเล็กกว่า min-content
       เซลล์มี "20 /103 free" กับ "83 pax" อยู่ข้างใน ขั้นต่ำจึงราว 75px
       7 คอลัมน์ = ~530px ในการ์ด 376px → ล้นออกไป 180px แล้วโดนตัดหาย
       (วัดได้ scrollWidth 557 · clientWidth 376 · overflow-x เป็น visible)
       ให้การ์ดเป็นตัวเลื่อนเอง แบบเดียวกับปฏิทินหน้าอื่นที่ §mobile ทำไว้แล้ว
       ไม่บีบเซลล์ให้เล็กลง เพราะตัวเลขในเซลล์คือของที่ต้องอ่านจริง */
    .dv-calsc{overflow-x:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-x:contain;
      margin:0 -2px;padding:0 2px}
    .dv-calsc .dv-calg{min-width:500px}
    .dv-cal .cal2-box,.dv-cal .dv-calgrid{overflow-x:auto;-webkit-overflow-scrolling:touch}
    .dv-plot{padding:14px 6px 6px}
    /* ยอดเงิน/ชื่อเรือ · ของเดิมโดนบีบจนตัดเป็น "Vis..." กับ "฿4 ,"
       พอเหลือคอลัมน์เดียวที่ว่างพอแล้ว ปลดการตัดทิ้งได้ */
    .dv-pr2 .nm,.dv-avrow .dv-av .k{white-space:normal;overflow:visible;text-overflow:clip}
    .dv-bd,.dv-c{padding-left:12px;padding-right:12px}
    /* นิ้วต้องกดโดน */
    .dv-bdseg b,.dv-ovseg button{min-height:34px;display:inline-flex;align-items:center}
  }

  /* ══ §dayDetail · ป๊อปอัป "รายละเอียดทั้งวัน" ═════════════════════════════
     เปลือกใช้แก้วชุดเดียวกับ .dv-pop (ฐานเข้มก่อนแล้วค่อยโปร่ง) แค่ขยายเป็นแผ่นเต็ม
     ข้างในเป็นการ์ดขาว .dv-c ตามภาษาเดิมของหน้า — คนที่ใช้ Dashboard อยู่แล้ว
     ไม่ต้องเรียนรู้อะไรใหม่ตอนเปิดป๊อปอัปนี้ */
  .dv-ddbt{font-size:10px;font-weight:800;letter-spacing:0;text-transform:none;
    color:#12518F;background:#EDF3FA;border:1px solid #D8E4F2;border-radius:999px;
    padding:3px 9px;cursor:pointer;white-space:nowrap}
  .dv-ddbt:hover{background:#DEEAF7}
  .dv-lvhd{cursor:pointer}
  .dv-lvhd:hover .s b{color:#12518F}
  .dv-ddrow .ddint{font-size:9.5px;font-weight:700;color:#8A5B00;background:#FBF0DD;
    border:1px solid #EAD9B0;border-radius:5px;padding:0 5px;margin-left:5px;text-decoration:none;white-space:nowrap}
  .dv-ddov{display:none;position:fixed;inset:0;z-index:9000;overflow:hidden;
    background:rgba(8,16,44,.62);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
  .dv-ddov *{box-sizing:border-box}
  .dv-ddsheet{width:100%;height:100dvh;max-height:100dvh;border-radius:0;overflow:hidden;
    display:flex;flex-direction:column;
    font-family:'DM Sans',Manrope,-apple-system,system-ui,sans-serif;
    background:linear-gradient(160deg, rgba(20,36,88,.96), rgba(12,24,62,.93));
    -webkit-backdrop-filter:blur(26px) saturate(190%);backdrop-filter:blur(26px) saturate(190%);
    border:none;box-shadow:none}
  .dv-ddhd{display:flex;flex-direction:column;align-items:stretch;gap:9px;
    padding:11px 14px 12px;flex:none}
  .dv-ddhr1{display:flex;align-items:center;gap:13px}
  /* §ddRange · แถวเลือกช่วง · ปุ่มลัดซ้าย ช่องวันที่ขวา */
  .dv-ddhr2{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
  .dv-ddpre{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
  .dv-ddpv{font-size:10.5px;font-weight:700;color:#C9D6EC;background:rgba(255,255,255,.10);
    border:1px solid rgba(255,255,255,.20);border-radius:999px;padding:4px 12px;cursor:pointer;
    white-space:nowrap;line-height:1.25}
  .dv-ddpv:hover{background:rgba(255,255,255,.20);color:#fff}
  .dv-ddpv.on{background:#fff;color:#16265C;border-color:#fff;font-weight:800}
  .dv-ddinp{margin-left:auto;display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
  .dv-ddinp i{font-style:normal;font-size:10px;font-weight:700;color:#A8BAD8}
  /* color-scheme:dark ทำให้ไอคอนปฏิทินกับตัวอักษรในช่องเป็นสีอ่อน · ไม่งั้นดำบนกรมท่า
     มองไม่เห็นเลยว่ามีช่องอยู่ตรงนั้น */
  .dv-ddinp input{color-scheme:dark;font-family:'DM Mono',ui-monospace,monospace;font-size:11px;
    font-weight:700;color:#EAF0FB;background:rgba(255,255,255,.10);
    border:1px solid rgba(255,255,255,.22);border-radius:8px;padding:4px 8px;cursor:pointer;
    min-height:28px}
  .dv-ddinp input:hover{background:rgba(255,255,255,.18)}
  .dv-ddnum{font-size:30px;font-weight:800;letter-spacing:-1px;line-height:1;color:#fff;
    font-family:'DM Mono',ui-monospace,monospace;display:inline-block;min-width:34px;text-align:center}
  /* ช่วงวัน · ตัวเลขเดียวใช้ 30px ได้ ช่วงยาว ๆ ใช้ไม่ได้ · เล็กลงและไม่ตรึงความกว้าง */
  .dv-ddnum.w{font-size:19px;letter-spacing:-.3px;min-width:0;white-space:nowrap;text-align:left}
  .dv-dddgrp{display:inline-block;min-width:118px}
  .dv-dddwk{display:block;font-size:14px;font-weight:800;line-height:1.05;color:#fff}
  .dv-dddmo{display:block;font-size:9px;font-weight:800;letter-spacing:.13em;color:#A8BAD8;
    text-transform:uppercase}
  .dv-ddttl{font-size:12.5px;font-weight:800;color:#EAF0FB;letter-spacing:.02em;min-width:0}
  .dv-ddttl i{display:block;font-style:normal;font-size:10px;font-weight:600;color:#A8BAD8;margin-top:2px}
  /* ชุดชิปของป๊อปอัป · รูปเดียวกับ .dv-kpi แต่ต้องเป็นคลาสของตัวเอง — ดูบันทึกที่ _ddHeadHtml */
  .dv-ddkpi{margin-left:auto;display:flex;align-items:center;gap:7px;flex-wrap:wrap;
    justify-content:flex-end;min-width:0}
  .dv-ddx{width:29px;height:29px;flex:none;border:1px solid rgba(255,255,255,.26);
    background:rgba(255,255,255,.10);border-radius:9px;color:#C9D6EC;font-size:16px;cursor:pointer;
    display:flex;align-items:center;justify-content:center;font-family:inherit;line-height:1}
  .dv-ddx:hover{background:rgba(255,255,255,.22);color:#fff}
  .dv-ddbd{padding:0 14px 14px;display:flex;flex-direction:column;gap:9px;flex:1 1 auto;
    overflow-y:auto;min-height:0;overscroll-behavior:contain;
    scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.34) transparent}
  .dv-ddbd::-webkit-scrollbar{width:6px}
  .dv-ddbd::-webkit-scrollbar-thumb{background:rgba(255,255,255,.30);border-radius:4px}
  /* ── การ์ดสรุปสองใบ · อยู่คู่กันเสมอ ── */
  /* ── §ddExec · Executive Summary ── */
  .dv-ddexec{padding:11px 13px 12px;flex:none}
  .dv-ddexec .dv-ddexb{margin-left:auto;background:none;padding:0}
  .dv-ddbtn{border:1px solid #D7DAE6;background:#fff;border-radius:8px;padding:4px 10px;font-size:10.5px;font-weight:800;color:#000F4C;cursor:pointer;font-family:inherit;letter-spacing:0;text-transform:none}
  .dv-ddbtn:hover{background:#F6F7FB}
  .dv-ddexec .ex3{display:grid;grid-template-columns:1.6fr 1fr 1fr;gap:12px}
  .dv-ddexec .bul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
  .dv-ddexec .bul li{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.5;color:#1F2430;padding:8px 11px;border-radius:10px;background:#F6F7FB;font-family:'DM Sans',Manrope,-apple-system,system-ui,sans-serif;letter-spacing:.005em}
  .dv-ddexec .bul .dot{flex:none;width:10px;height:10px;border-radius:50%;margin-top:6px;background:#3E7FBF}
  .dv-ddexec .bul .dot.go{background:#C2557C}.dv-ddexec .bul .dot.ok{background:#2E9B72}.dv-ddexec .bul .dot.bad{background:#D64545}
  .dv-ddexec .bul .lb{display:inline-block;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7a736c;margin-right:7px;vertical-align:1px}
  .dv-ddexec .bul b{color:#000F4C}.dv-ddexec .bul .red,.dv-ddexec .bul .red2 b{color:#B42318}
  .dv-ddexec .bul .sub{font-size:12px;color:#4C5377;margin-top:2px;line-height:1.45}
  .dv-ddexec .kv{display:grid;grid-template-columns:1fr 1fr;gap:8px;align-content:start}
  .dv-ddexec .k{background:#F6F7FB;border-radius:10px;padding:9px 11px}
  .dv-ddexec .k .l{font-size:9.5px;color:#7a736c;font-weight:800;letter-spacing:.05em;text-transform:uppercase}
  .dv-ddexec .k .v{font-family:'DM Mono',ui-monospace,monospace;font-size:20px;font-weight:800;color:#000F4C;margin-top:2px;line-height:1.1}
  .dv-ddexec .k .v small{font-family:'DM Sans',sans-serif;font-size:10.5px;font-weight:600;color:#7a736c;margin-left:4px}
  .dv-ddexec .k .n{font-size:10px;color:#4C5377;margin-top:2px}
  .dv-ddexec .k.warn{background:#FFF4EC}.dv-ddexec .k.warn .v{color:#B45309}
  .dv-ddexec .k.bad{background:#FDECEC}.dv-ddexec .k.bad .v{color:#B42318}
  .dv-ddexec .acts{display:flex;flex-direction:column;gap:6px}
  .dv-ddexec .acts .ct{font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#7a736c}
  .dv-ddexec .act{display:flex;gap:8px;align-items:flex-start;background:#F6F7FB;border-radius:10px;padding:7px 10px;font-size:12px;line-height:1.45}
  .dv-ddexec .act i{flex:none;width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:10px;font-weight:800;color:#fff;background:#D64545;margin-top:1px}
  .dv-ddexec .act i.a{background:#E0A21E}.dv-ddexec .act i.g{background:#2E9B72}
  .dv-ddexec .act b{color:#000F4C}
  /* §ddTodo2 · การ์ด to-do · เลข | เนื้อ (หัว · แถบ · ตัวเลข) | ป้ายคำสั่ง */
  .dv-ddexec .act2{display:grid;grid-template-columns:18px 1fr auto;gap:9px;align-items:center;background:#F6F7FB;border-radius:10px;padding:8px 10px 7px;border-left:4px solid #D64545}
  .dv-ddexec .act2.w{border-left-color:#E0A21E}.dv-ddexec .act2.a{border-left-color:#E0A21E}.dv-ddexec .act2.g{border-left-color:#2E9B72}
  .dv-ddexec .act2>i{width:18px;height:18px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-style:normal;font-size:10px;font-weight:800;color:#fff;background:#D64545}
  .dv-ddexec .act2>i.w,.dv-ddexec .act2>i.a{background:#E0A21E}.dv-ddexec .act2>i.g{background:#2E9B72}
  .dv-ddexec .act2 .b{min-width:0}
  .dv-ddexec .act2 .h{font-size:12.5px;color:#1F2430;line-height:1.3}
  .dv-ddexec .act2 .h b{color:#000F4C}
  /* §ddBEmark · ขีดจุดคุ้มทุนมีป้าย "BE 30" ลอยเหนือแถบ · เส้นหนาขึ้น ยื่นเหนือ/ใต้แถบ · เจ้าของ: "ขีดให้รู้ว่าเป็น Breakeven ให้เห็นชัดกว่านี้" */
  .dv-ddexec .act2 .m{height:6px;border-radius:3px;background:#E3E6F0;margin:16px 0 4px;position:relative;overflow:visible}
  .dv-ddexec .act2 .m i{border-radius:3px}
  .dv-ddexec .act2 .m u{position:absolute;top:-15px;transform:translateX(-50%);text-decoration:none;pointer-events:none}
  .dv-ddexec .act2 .m u s{display:block;text-decoration:none;font:800 8.5px/1 'DM Mono',ui-monospace,monospace;color:#fff;background:#000F4C;border-radius:4px;padding:2px 4px;white-space:nowrap;letter-spacing:.02em}
  .dv-ddexec .act2 .m u s::after{content:'';position:absolute;left:50%;bottom:-3px;width:0;height:0;margin-left:-3px;border-left:3px solid transparent;border-right:3px solid transparent;border-top:3px solid #000F4C}
  .dv-ddexec .act2 .m i{position:absolute;left:0;top:0;bottom:0;background:#D64545;border-radius:3px}
  .dv-ddexec .act2.w .m i,.dv-ddexec .act2.a .m i{background:#E0A21E}.dv-ddexec .act2.g .m i{background:#2E9B72}
  .dv-ddexec .act2 .m em{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:#000F4C;border-radius:2px;opacity:.95}
  .dv-ddexec .act2 .s{display:flex;gap:10px;font-size:10.5px;color:#6B7390;white-space:nowrap}
  .dv-ddexec .act2 .s b{color:#1F2430;font-family:'DM Mono',ui-monospace,monospace;font-weight:700}
  .dv-ddexec .act2 .p{text-align:right;min-width:86px}
  .dv-ddexec .act2 .p b{display:block;font-size:12.5px;font-weight:800;color:#B42318;white-space:nowrap}
  .dv-ddexec .act2.w .p b,.dv-ddexec .act2.a .p b{color:#B45309}.dv-ddexec .act2.g .p b{color:#1A7F4B}
  .dv-ddexec .act2 .p small{display:block;font-size:9.5px;color:#6B7390;white-space:nowrap}
  .dv-ddexr2{display:grid;grid-template-columns:1fr 2.1fr;gap:9px;flex:none}
  .dv-ddtrav,.dv-ddgrid{padding:11px 13px 12px}
  .dv-ddnone{font-size:12px;color:#9b9088;padding:14px 4px}
  .dv-ddtrav .tl{display:flex;flex-direction:column;gap:4px}
  .dv-ddtrav .r{display:grid;grid-template-columns:92px 1fr 64px 1fr;align-items:center;gap:8px;padding:6px 8px;border-radius:8px}
  .dv-ddtrav .r.hd{font-size:9.5px;font-weight:800;color:#7a736c;letter-spacing:.05em;text-transform:uppercase;padding-bottom:1px}
  .dv-ddtrav .r.soon{background:#F6F7FB}
  /* §ddTravel2 · สองชั้น */
  .dv-ddtrav .mg{border-top:1px solid #EEF0F5;padding-top:3px;margin-top:2px}
  .dv-ddtrav .mg:first-child{border-top:0;margin-top:0}
  .dv-ddtrav .r.mh{cursor:pointer;background:#EEF0F7;border-radius:8px}
  .dv-ddtrav .r.mh .dt{font-size:12.5px}
  .dv-ddtrav .r.mh{grid-template-columns:118px 1fr 64px 1fr}
  .dv-ddtrav .r.mh.flat{cursor:default;background:#F6F7FB}
  .dv-ddtrav .r.mh .dt small{display:inline;margin-left:6px;font-size:9.5px;color:#7a736c;font-weight:500}
  .dv-ddtrav .r.mh .chev{display:inline-block;width:0;height:0;border-left:5px solid #000F4C;border-top:4px solid transparent;border-bottom:4px solid transparent;margin-right:6px;transition:transform .15s}
  .dv-ddtrav .mg.open .r.mh .chev{transform:rotate(90deg)}
  .dv-ddtrav .r.day{display:none;grid-template-columns:94px 1fr 64px 1fr;padding-left:24px}
  .dv-ddtrav .r.day .dt{font-weight:600;font-size:11.5px}
  .dv-ddtrav .r.day .dt::before{content:'';display:inline-block;width:6px;height:6px;border-radius:50%;background:#C9CCDA;margin-right:6px;vertical-align:1px}
  .dv-ddtrav .r.day.soon .dt::before{background:#3E7FBF}
  .dv-ddtrav .mg.open .r.day{display:grid}
  .dv-ddtrav .dt{font-weight:800;color:#000F4C;font-size:12px}
  .dv-ddtrav .dt small{display:block;font-weight:500;color:#7a736c;font-size:9.5px}
  .dv-ddtrav .bar{height:7px;border-radius:4px;background:#EFEBE7;position:relative;overflow:hidden}
  .dv-ddtrav .bar i{position:absolute;left:0;top:0;bottom:0;background:#3E7FBF;border-radius:4px}
  .dv-ddtrav .bar i.b2c{background:#C2557C}
  .dv-ddtrav .n{font-family:'DM Mono',ui-monospace,monospace;font-size:11px;color:#3a3a36;text-align:right;white-space:nowrap}
  .dv-ddtrav .rt{font-size:10px;color:#7a736c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-ddtrav .lg,.dv-ddgrid .lg{display:flex;gap:12px;font-size:10px;color:#7a736c;margin-top:6px;align-items:center;flex-wrap:wrap}
  .dv-ddtrav .lg i,.dv-ddgrid .lg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:-1px}
  .dv-ddgrid .lg i.be{width:2px;background:#000F4C;opacity:.55}.dv-ddgrid .lg i.pl{background:#3E7FBF;border-radius:999px}
  .dv-ddgrid .gw{overflow-x:auto}
  .dv-ddgrid table{width:100%;border-collapse:separate;border-spacing:0 4px;font-size:11.5px;min-width:760px}
  .dv-ddgrid th{font-size:9.5px;font-weight:800;color:#7a736c;letter-spacing:.05em;text-transform:uppercase;text-align:center;padding:0 3px 2px}
  .dv-ddgrid th.l,.dv-ddgrid td.l{text-align:left}
  .dv-ddgrid th .dd{display:block;font-size:14px;color:#000F4C;letter-spacing:0;font-family:'DM Mono',ui-monospace,monospace}
  .dv-ddgrid th.first .dd{color:#3E7FBF}
  .dv-ddgrid td{padding:0 2px;vertical-align:top}
  .dv-ddgrid td.l{padding-right:6px;width:150px}
  .dv-ddgrid .rn{font-weight:800;color:#000F4C;font-size:11.5px;line-height:1.2}
  .dv-ddgrid .rn i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;vertical-align:-1px}
  .dv-ddgrid .rn small{display:block;font-weight:500;color:#7a736c;font-size:9.5px}
  .dv-ddgrid .c{border-radius:8px;padding:6px 7px 5px;background:#F6F7FB;min-height:56px;position:relative}
  .dv-ddgrid .c .top2{display:flex;justify-content:space-between;align-items:baseline}
  .dv-ddgrid .c .bk{font-family:'DM Mono',ui-monospace,monospace;font-weight:800;font-size:13px;color:#000F4C}
  .dv-ddgrid .c .bk small{font-size:9.5px;font-weight:600;color:#7a736c}
  .dv-ddgrid .c .pct{font-size:9.5px;font-weight:700;color:#7a736c}
  .dv-ddgrid .c .m{height:5px;border-radius:3px;background:#E3E6F0;margin:4px 0 3px;position:relative;overflow:hidden}
  .dv-ddgrid .c .m i{position:absolute;left:0;top:0;bottom:0;background:#2E9B72;border-radius:3px}
  .dv-ddgrid .c .m em{position:absolute;top:-2px;bottom:-2px;width:2px;background:#000F4C;opacity:.55}
  .dv-ddgrid .c .ft{font-size:10px;color:#4C5377;display:flex;justify-content:space-between;gap:4px}
  .dv-ddgrid .c .ft b{font-weight:800;color:#2E9B72;white-space:nowrap}.dv-ddgrid .c .ft b.mut{color:#9b9088;font-weight:600}
  .dv-ddgrid .c.bad{background:#FDECEC}.dv-ddgrid .c.bad .m i{background:#D64545}.dv-ddgrid .c.bad .ft b{color:#B42318}
  .dv-ddgrid .c.warn{background:#FFF4EC}.dv-ddgrid .c.warn .m i{background:#E0A21E}.dv-ddgrid .c.warn .ft b{color:#B45309}
  .dv-ddgrid .c.unk .m i{background:#9b9088}
  .dv-ddgrid .c.never{background:#FBE9F0}.dv-ddgrid .c.never .m i{background:#8E3A6B}.dv-ddgrid .c.never .ft b{color:#8E3A6B}
  .dv-ddgrid .c.idle{background:#F3F4F8;border:1px dashed #C9CCDA;min-height:56px}
  .dv-ddgrid .c.idle .bk{color:#9AA0B8}
  .dv-ddgrid .c.off{background:#F0F1F5;color:#9AA0B8;display:flex;align-items:center;justify-content:center;font-size:10.5px}
  .dv-ddgrid .c .tag{position:absolute;top:-6px;right:5px;background:#3E7FBF;color:#fff;font-size:8.5px;font-weight:800;border-radius:999px;padding:1px 6px;font-family:'DM Mono',ui-monospace,monospace}
  .dv-ddgrid tr.tot td .c{background:#000F4C;color:#fff;min-height:48px}
  .dv-ddgrid tr.tot td .c .bk,.dv-ddgrid tr.tot td .c .ft,.dv-ddgrid tr.tot td .c .ft b,.dv-ddgrid tr.tot td .c .pct{color:#fff}
  .dv-ddgrid tr.tot td .c .bk small{color:#C7CBE3}
  .dv-ddgrid tr.tot td .c .m{background:rgba(255,255,255,.2)}.dv-ddgrid tr.tot td .c .m i{background:#00bcdf}
  .dv-ddgrid tr.tot .rn{color:#000F4C}
  @media (max-width:1100px){ .dv-ddexec .ex3{grid-template-columns:1fr}.dv-ddexr2{grid-template-columns:1fr} }
  /* ══ §ddRe (2026-10-07) · Bookings keyed in today · same design language as Programs / Boat Status ══
     navy ground · white cards r12 with one shadow · hairlines instead of grey boxes · DM Mono numbers */
  .dv-ddov .dv-ddsheet{background:#16265C;-webkit-backdrop-filter:none;backdrop-filter:none}
  /* §ddBadge · the fixed user badge (bottom-left) covered the travel-date card on this sheet only */
  body.dd-open #la-userbadge{display:none !important}
  .dv-ddov .dv-c{border:0;border-radius:12px;box-shadow:0 14px 40px rgba(2,10,30,.34)}
  .dv-ddov .dv-ddh{font-size:11px;font-weight:700;letter-spacing:.10em;color:#3E4658}
  .dv-ddov .dv-ddh span{background:#F1F0EC;color:#3E4658;border-radius:6px;font-size:11px;font-weight:600;padding:2px 8px}
  @media (min-width:761px){ .dv-ddov .dv-ddhd{padding:12px 18px 10px;gap:10px} .dv-ddov .dv-ddbd{padding:0 18px 14px;gap:10px} }
  .dv-ddov .dv-arw,.dv-ddov .dv-ddx{width:30px;height:30px;border-radius:15px;border-color:rgba(255,255,255,.30);color:#fff}
  .dv-ddov .dv-ddnum{font-family:'DM Sans',sans-serif;font-size:24px;letter-spacing:-.02em}
  .dv-ddov .dv-ddnum.w{font-size:18px}
  .dv-ddov .dv-dddwk{font-size:13px;font-weight:700}
  .dv-ddov .dv-dddmo{font-size:9.5px;font-weight:700;letter-spacing:.16em;color:#B4BCDD}
  .dv-ddov .dv-chip{height:28px;padding:0 12px;border-radius:14px;display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:#E8EBF7;border-color:rgba(255,255,255,.14)}
  .dv-ddov .dv-chip.money{background:#D8F4E8;color:#0A5C3D;border-color:transparent}
  .dv-ddov .dv-chip.money b{color:#0A5C3D}
  .dv-ddov .dv-chip.warn{background:#FBE0DD;color:#8E2A20;border-color:transparent}
  .dv-ddov .dv-chip.warn b{color:#8E2A20}
  .dv-ddov .dv-ddpv{height:32px;padding:0 14px;display:inline-flex;align-items:center;font-size:12.5px;font-weight:600;color:#fff;border-color:rgba(255,255,255,.30)}
  .dv-ddov .dv-ddpv.on{color:#0F1B3D;font-weight:700;border-color:#fff}
  .dv-ddov .dv-ddinp i{font-size:12px;font-weight:500;color:#B4BCDD}
  .dv-ddov .dv-ddinp input{min-height:32px;font-size:12.5px;font-weight:500;color:#fff;border-color:rgba(255,255,255,.30);padding:4px 10px}
  .dv-ddov .dv-ddhd .dv-ddbtn{height:32px;padding:0 14px;border-radius:16px;border:0;background:#fff;color:#0F1B3D;font-size:12.5px;font-weight:700;margin-left:6px;white-space:nowrap}
  .dv-ddov .dv-ddhd .dv-ddbtn:hover{background:#E8EBF7}
  .dv-ddov .dv-ddttl i.wm{display:none}
  @media (min-width:761px){
    .dv-ddov .dv-ddhr1{display:grid;grid-template-columns:1fr auto 1fr;gap:14px}
    .dv-ddov .dv-ddl{display:flex;align-items:center;gap:10px;min-width:0}
    .dv-ddov .dv-ddttl{text-align:center;font-size:16px;font-weight:800;letter-spacing:.30em;text-transform:uppercase;color:#fff;padding-left:.30em;line-height:1.25;white-space:nowrap}
    .dv-ddov .dv-ddttl i.wm{display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#B4BCDD;margin:0}
    .dv-ddov .dv-ddkpi{margin-left:0;justify-self:end}
  }
  @media (min-width:761px) and (max-width:1280px){ .dv-ddov .dv-ddttl{font-size:12.5px;letter-spacing:.16em} }
  @media (max-width:760px){ .dv-ddov .dv-ddl{display:contents} }
  /* summary block */
  .dv-ddov .dv-ddfit{display:flex;flex-direction:column;gap:10px;flex:none}
  .dv-ddov .dv-ddexec{padding:0;display:flex;flex-direction:column;gap:10px}
  .dv-ddov .dv-ddexec .kv{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
  .dv-ddov .dv-ddexec .k{background:#fff;border-radius:12px;box-shadow:0 14px 40px rgba(2,10,30,.34);padding:10px 14px 10px 26px;position:relative;min-width:0}
  .dv-ddov .dv-ddexec .k::before{content:'';position:absolute;left:12px;top:10px;bottom:10px;width:4px;border-radius:2px;background:#1272B3}
  .dv-ddov .dv-ddexec .k .l{font-size:10.5px;font-weight:700;letter-spacing:.10em;color:#5B6170}
  .dv-ddov .dv-ddexec .k .v{font-size:24px;font-weight:500;color:#0F1B3D}
  .dv-ddov .dv-ddexec .k .v small{font-size:12.5px;font-weight:600;color:#3E4658}
  .dv-ddov .dv-ddexec .k .n{font-size:11.5px;color:#5B6170;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-ddov .dv-ddexec .k.warn,.dv-ddov .dv-ddexec .k.bad{background:#fff}
  .dv-ddov .dv-ddexec .k.warn::before{background:#D9952B}.dv-ddov .dv-ddexec .k.warn .v{color:#7A4300}
  .dv-ddov .dv-ddexec .k.bad::before{background:#C8473C}.dv-ddov .dv-ddexec .k.bad .v{color:#8E2019}
  .dv-ddov .dv-ddexec .ex2{display:grid;grid-template-columns:1fr;gap:10px}
  .dv-ddov .dv-ddexec .exc{padding:0;overflow:hidden;min-width:0}
  .dv-ddov .dv-ddexec .exc .dv-ddh{margin:0;padding:11px 16px 9px;border-bottom:1px solid #ECEBE6}
  .dv-ddov .dv-ddexec .bul{gap:0}
  .dv-ddov .dv-ddexec .bul li{background:none;border-radius:0;padding:8px 16px;border-bottom:1px solid #ECEBE6;line-height:1.4;color:#0F1B3D}
  .dv-ddov .dv-ddexec .bul li:last-child{border-bottom:0}
  .dv-ddov .dv-ddexec .bul .dot{width:8px;height:8px;background:#1272B3}
  .dv-ddov .dv-ddexec .bul .dot.go{background:#C2416B}.dv-ddov .dv-ddexec .bul .dot.ok{background:#2E9C78}.dv-ddov .dv-ddexec .bul .dot.bad{background:#C8473C}
  .dv-ddov .dv-ddexec .bul .lb{font-weight:700;letter-spacing:.10em;color:#5B6170}
  .dv-ddov .dv-ddexec .bul b{color:#0F1B3D}
  .dv-ddov .dv-ddexec .bul .red,.dv-ddov .dv-ddexec .bul .red2 b{color:#8E2019}
  .dv-ddov .dv-ddexec .bul .sub{color:#3E4658}
  .dv-ddov .dv-ddexec .acts{gap:0}
  .dv-ddov .dv-ddexec .act{background:none;border-radius:0;padding:12px 16px}
  .dv-ddov .dv-ddexec .act2{background:none;border-radius:0;border-left:0;border-bottom:1px solid #ECEBE6;padding:7px 16px;grid-template-columns:20px 1fr auto;gap:10px}
  .dv-ddov .dv-ddexec .act2:last-child{border-bottom:0}
  .dv-ddov .dv-ddexec .act2>i{width:20px;height:20px;font-family:'DM Mono',ui-monospace,monospace;font-weight:500;font-size:11px;background:#C8473C}
  .dv-ddov .dv-ddexec .act2>i.w,.dv-ddov .dv-ddexec .act2>i.a{background:#D9952B}.dv-ddov .dv-ddexec .act2>i.g{background:#2E9C78}
  .dv-ddov .dv-ddexec .act2 .h{font-size:13px;color:#0F1B3D;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-ddov .dv-ddexec .act2 .h b{font-family:'DM Mono',ui-monospace,monospace;font-weight:500;color:#0F1B3D}
  .dv-ddov .dv-ddexec .act2 .mr{display:flex;align-items:center;gap:8px;margin-top:4px}
  .dv-ddov .dv-ddexec .act2 .m{flex:1 1 auto;margin:0;height:5px;background:#ECEBE6}
  .dv-ddov .dv-ddexec .act2 .m i{background:#C8473C}
  .dv-ddov .dv-ddexec .act2.w .m i,.dv-ddov .dv-ddexec .act2.a .m i{background:#D9952B}.dv-ddov .dv-ddexec .act2.g .m i{background:#2E9C78}
  .dv-ddov .dv-ddexec .act2 .m em{top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:#0F1B3D;opacity:1}
  .dv-ddov .dv-ddexec .act2 .s{display:block;flex:none;font-family:'DM Mono',ui-monospace,monospace;font-size:11px;color:#5B6170;white-space:nowrap}
  .dv-ddov .dv-ddexec .act2 .p b{font-size:13px;font-weight:700;color:#8E2019}
  .dv-ddov .dv-ddexec .act2.w .p b,.dv-ddov .dv-ddexec .act2.a .p b{color:#7A4300}.dv-ddov .dv-ddexec .act2.g .p b{color:#0B5A43}
  .dv-ddov .dv-ddexec .act2 .p small{font-size:10.5px;color:#5B6170}
  /* travel dates */
  .dv-ddov .dv-ddtrav,.dv-ddov .dv-ddgrid{padding:0;overflow:hidden}
  .dv-ddov .dv-ddtrav>.dv-ddh,.dv-ddov .dv-ddgrid>.dv-ddh{margin:0;padding:11px 16px 9px}
  .dv-ddov .dv-ddtrav .tl{gap:0;border-top:1px solid #ECEBE6}
  .dv-ddov .dv-ddtrav .r{border-radius:0;padding:6px 16px;border-bottom:1px solid #ECEBE6}
  .dv-ddov .dv-ddtrav .r.hd{font-size:10px;font-weight:700;letter-spacing:.08em;color:#5B6170;padding:6px 16px;background:#fff}
  .dv-ddov .dv-ddtrav .mg{border-top:0;padding:0;margin:0}
  .dv-ddov .dv-ddtrav .r.mh{background:#EEF1F8;border-radius:0}
  .dv-ddov .dv-ddtrav .r.mh.flat{background:#F7F7F5}
  .dv-ddov .dv-ddtrav .r.soon{background:#F7F7F5}
  .dv-ddov .dv-ddtrav .r.day{padding-left:30px}
  .dv-ddov .dv-ddtrav .dt{color:#0F1B3D;font-weight:700}
  .dv-ddov .dv-ddtrav .r.day .dt{font-weight:600}
  .dv-ddov .dv-ddtrav .dt small,.dv-ddov .dv-ddtrav .r.mh .dt small{color:#5B6170}
  .dv-ddov .dv-ddtrav .r.mh .chev{border-left-color:#0F1B3D}
  .dv-ddov .dv-ddtrav .r.day.soon .dt::before{background:#1272B3}
  .dv-ddov .dv-ddtrav .bar{height:6px;background:#ECEBE6}
  .dv-ddov .dv-ddtrav .bar i{background:#1272B3}
  .dv-ddov .dv-ddtrav .bar i.b2c{background:#C2416B}
  .dv-ddov .dv-ddtrav .n{font-size:12px;color:#0F1B3D}
  .dv-ddov .dv-ddtrav .rt{font-size:10.5px;color:#5B6170}
  .dv-ddov .dv-ddtrav .lg,.dv-ddov .dv-ddgrid .lg{margin:0;padding:8px 16px 10px;font-size:11px;color:#3E4658}
  .dv-ddov .dv-ddgrid .lg{border-top:1px solid #ECEBE6}
  /* 7-day grid */
  .dv-ddov .dv-ddgrid .gw{padding:0 14px;border-top:1px solid #ECEBE6}
  .dv-ddov .dv-ddgrid table{border-spacing:0 5px}
  .dv-ddov .dv-ddgrid th{font-size:10px;font-weight:700;letter-spacing:.08em;color:#5B6170;padding:5px 3px 2px;background:#fff}
  .dv-ddov .dv-ddgrid th .dd{color:#0F1B3D;font-weight:500}
  .dv-ddov .dv-ddgrid th.first .dd{color:#1272B3}
  .dv-ddov .dv-ddgrid td.l{width:178px}
  .dv-ddov .dv-ddgrid .rn{font-weight:600;font-size:12.5px;color:#0F1B3D}
  .dv-ddov .dv-ddgrid .rn small{font-size:10.5px;color:#5B6170}
  .dv-ddov .dv-ddgrid .c{background:#F7F7F5;min-height:58px;padding:6px 8px 5px}
  .dv-ddov .dv-ddgrid .c.ok{background:#EAF6F1}
  .dv-ddov .dv-ddgrid .c .bk{font-weight:500;font-size:15px;color:#0F1B3D}
  .dv-ddov .dv-ddgrid .c .bk small{font-size:10.5px;font-weight:400;color:#5B6170}
  .dv-ddov .dv-ddgrid .c .pct{font-family:'DM Mono',ui-monospace,monospace;font-size:10.5px;font-weight:500;color:#5B6170}
  .dv-ddov .dv-ddgrid .c .m{height:4px;background:rgba(15,27,61,.10)}
  .dv-ddov .dv-ddgrid .c .m i{background:#2E9C78}
  .dv-ddov .dv-ddgrid .c .m em{background:#0F1B3D;opacity:.7}
  .dv-ddov .dv-ddgrid .c .ft{font-size:10.5px;color:#3E4658}
  .dv-ddov .dv-ddgrid .c .ft b{font-weight:700;color:#0B5A43}
  .dv-ddov .dv-ddgrid .c .ft b.mut{color:#8A8F9C;font-weight:600}
  .dv-ddov .dv-ddgrid .c.bad{background:#FBE9E7}.dv-ddov .dv-ddgrid .c.bad .m i{background:#C8473C}.dv-ddov .dv-ddgrid .c.bad .ft b{color:#8E2019}
  .dv-ddov .dv-ddgrid .c.warn{background:#FBF1DF}.dv-ddov .dv-ddgrid .c.warn .m i{background:#D9952B}.dv-ddov .dv-ddgrid .c.warn .ft b{color:#7A4300}
  .dv-ddov .dv-ddgrid .c.unk .m i{background:#CFCFC8}
  .dv-ddov .dv-ddgrid .c.never{background:#FBE9F0}.dv-ddov .dv-ddgrid .c.never .m i{background:#8E3A6B}.dv-ddov .dv-ddgrid .c.never .ft b{color:#8E3A6B}
  .dv-ddov .dv-ddgrid .c.idle{background:#F7F7F5;border-color:#CFCFC8}
  .dv-ddov .dv-ddgrid .c.idle .bk{color:#8A8F9C}
  .dv-ddov .dv-ddgrid .c.off{background:#F7F7F5;color:#8A8F9C;font-size:11px}
  .dv-ddov .dv-ddgrid .c .tag{background:#1272B3;font-weight:500;top:-5px}
  .dv-ddov .dv-ddgrid tr.tot td .c{background:#16265C}
  .dv-ddov .dv-ddgrid tr.tot td .c .bk,.dv-ddov .dv-ddgrid tr.tot td .c .ft,.dv-ddov .dv-ddgrid tr.tot td .c .ft b,.dv-ddov .dv-ddgrid tr.tot td .c .pct{color:#fff}
  .dv-ddov .dv-ddgrid tr.tot td .c .bk small{color:#C7CBE3}
  .dv-ddov .dv-ddgrid tr.tot td .c .m{background:rgba(255,255,255,.22)}
  .dv-ddov .dv-ddgrid tr.tot td .c .m i{background:#5CC2F2}
  .dv-ddov .dv-ddgrid .lg i.be{background:#0F1B3D}.dv-ddov .dv-ddgrid .lg i.pl{background:#1272B3}
  @media (min-width:761px){ .dv-ddov .dv-ddexec .kv{grid-template-columns:repeat(4,minmax(0,1fr))} }
  /* wide screens: summary + to-do side by side, lower cards fill the rest of the screen and scroll inside (see _ddFit) */
  @media (min-width:1101px){
    .dv-ddov .dv-ddexec .ex2{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)}
    .dv-ddov .dv-ddexr2{grid-template-columns:minmax(400px,1fr) minmax(0,2.1fr);gap:10px;min-height:0;grid-template-rows:minmax(0,1fr)}
    .dv-ddov .dv-ddtrav,.dv-ddov .dv-ddgrid{display:flex;flex-direction:column;min-height:0}
    .dv-ddov .dv-ddtrav>.dv-ddh,.dv-ddov .dv-ddgrid>.dv-ddh,.dv-ddov .dv-ddtrav .lg,.dv-ddov .dv-ddgrid .lg{flex:none}
    .dv-ddov .dv-ddtrav .tl{flex:1 1 auto;min-height:0;overflow-y:auto;scrollbar-width:thin}
    .dv-ddov .dv-ddtrav .r.hd{position:sticky;top:0;z-index:1}
    .dv-ddov .dv-ddgrid .gw{flex:1 1 auto;min-height:0;overflow:auto;scrollbar-width:thin}
    .dv-ddov .dv-ddgrid thead th{position:sticky;top:0;z-index:2}
  }
  .dv-ddsums{display:grid;grid-template-columns:1fr 1fr;gap:9px;flex:none}
  .dv-ddsum{padding:11px 13px 10px;cursor:pointer;position:relative;opacity:.62}
  .dv-ddsum.on{opacity:1}
  .dv-ddsum::after{content:'';position:absolute;inset:-1px;border-radius:12px;pointer-events:none;
    border:2px solid transparent}
  .dv-ddsum[data-side="b2c"].on::after{border-color:#C2557C}
  .dv-ddsum[data-side="b2b"].on::after{border-color:#3E7FBF}
  .dv-ddsh{display:flex;align-items:center;gap:8px;margin-bottom:7px}
  .dv-ddsh .big{font-size:13.5px;font-weight:800}
  .dv-ddsh .dv-cnt{margin-left:auto}
  .dv-ddsv{display:flex;align-items:stretch;padding:1px 0 8px}
  .dv-ddsv .s{flex:1;text-align:center;min-width:0}
  .dv-ddsv .s b{display:block;font-family:'DM Mono',ui-monospace,monospace;font-size:21px;
    font-weight:800;line-height:1.1;color:#3a3a36}
  .dv-ddsv .s b.dim{color:#b6b1a8}
  .dv-ddsv .s i{display:block;font-style:normal;font-size:9.5px;font-weight:600;color:#9b9088;margin-top:1px}
  .dv-ddsv .sep{width:1px;margin:2px 0;background:#EFEBE5}
  .dv-ddshb{height:6px;border-radius:999px;background:#F4F2EE;overflow:hidden}
  .dv-ddshb i{display:block;height:100%;border-radius:999px}
  /* ── การ์ดซอย 3 ใบ · สูงเท่ากันให้อ่านเป็นแถบเดียว ── */
  .dv-ddg4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px;
    align-items:stretch;flex:none}
  .dv-ddcard{padding:11px 13px 12px;display:flex;flex-direction:column}
  .dv-ddcard>.dv-ddh2:last-of-type{margin-top:auto}
  .dv-ddh{font-size:10px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#1F2124;
    display:flex;align-items:center;gap:7px;margin-bottom:9px}
  .dv-ddh span{margin-left:auto;background:#EFEBE7;color:#7a736c;border-radius:999px;padding:2px 8px;
    font-size:9.5px;font-weight:800;letter-spacing:0;text-transform:none}
  .dv-ddh2{font-size:9.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#b0aaa0;
    padding:11px 0 6px;margin-top:6px;border-top:1px solid #F1EEE9}
  /* แท่งเรียงอันดับ · ป้ายบน · แท่งล่าง · ตัวเลขขวา · ปลายแท่งมน 4px บนรางที่เห็นเพดาน */
  .dv-ddbr{display:grid;grid-template-columns:minmax(0,1fr) 62px;
    grid-template-areas:'l v' 'tr v';gap:0 9px;align-items:center;padding:4px 0}
  .dv-ddbr .l{grid-area:l;font-size:11px;font-weight:700;color:#2c2c2a;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis;margin-bottom:3px}
  .dv-ddbr .tr{grid-area:tr;height:8px;border-radius:4px;background:#F4F6F4;
    box-shadow:inset 0 0 0 1px #ECEFEC;overflow:hidden;display:block}
  .dv-ddbr .tr i{display:block;height:100%;border-radius:4px;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.55)}
  .dv-ddbr .v{grid-area:v;text-align:right;font-family:'DM Mono',ui-monospace,monospace;
    font-size:12px;font-weight:800;color:#2c2c2a;line-height:1.2}
  .dv-ddbr .v em{display:block;font-style:normal;font-family:'DM Sans',sans-serif;font-size:9px;
    font-weight:600;color:#a8a29a;white-space:nowrap}
  .dv-ddbr:hover .l{color:#12518F}
  .dv-ddnone{font-size:11px;color:#b0aaa0;text-align:center;padding:10px 0;font-style:normal}
  .dv-ddhr{display:flex;align-items:flex-end;gap:2px;height:54px}
  .dv-ddhb{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;
    height:100%;min-width:0}
  .dv-ddhb i{display:block;width:100%;border-radius:3px;
    background:linear-gradient(180deg,#A9E5C9,#2E9B72)}
  .dv-ddhb.z i{background:#EDEBE6}
  .dv-ddhb u{display:block;text-decoration:none;font-family:'DM Mono',ui-monospace,monospace;
    font-size:8px;color:#b6b1a8;font-weight:600;margin-top:3px;height:10px}
  .dv-ddnats{display:flex;flex-wrap:wrap;gap:4px}
  .dv-ddnats span{font-size:10px;font-weight:700;color:#5f5c56;background:#F4F2EE;border-radius:6px;
    padding:3px 7px;display:inline-flex;align-items:center;gap:5px}
  .dv-ddnats b{font-family:'DM Mono',ui-monospace,monospace;font-size:10.5px;color:#2c2c2a}
  /* ── รายการใบจองทั้งวัน · ทุกใบ ไม่ใช่ 12 ใบล่าสุดเหมือนฟีดข้างนอก ── */
  .dv-ddlist{padding:11px 13px 10px;flex:1 1 auto;display:flex;flex-direction:column;min-height:0}
  .dv-ddrows{display:flex;flex-direction:column;gap:3px;flex:1 1 auto;min-height:190px;overflow-y:auto;
    overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#DAD5CC transparent}
  .dv-ddrows::-webkit-scrollbar{width:7px}
  .dv-ddrows::-webkit-scrollbar-thumb{background:#DAD5CC;border-radius:4px}
  .dv-ddrow{display:flex;align-items:center;gap:9px;padding:5px 7px;border-radius:8px;
    border:1px solid #F1EEE9;background:#fff;cursor:pointer}
  .dv-ddrow:hover{background:#FAFAF8;border-color:#E2DED6}
  .dv-ddrow.cx{opacity:.5}
  .dv-ddrow .tm{flex:none;width:38px;font-family:'DM Mono',ui-monospace,monospace;font-size:10.5px;
    font-weight:700;color:#b0aaa0}
  .dv-ddrow .mk{flex:none;width:112px;display:flex}
  .dv-ddmk{display:block;max-width:112px;height:21px;line-height:21px;padding:0 7px;border-radius:6px;
    font-size:9px;font-weight:800;text-align:center;white-space:nowrap;overflow:hidden;
    text-overflow:ellipsis}
  .dv-ddrow .tx{flex:1;min-width:0;display:flex;flex-direction:column}
  .dv-ddrow .tx b{font-size:11.5px;font-weight:800;line-height:1.35;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis}
  .dv-ddrow .tx b em{font-style:normal;color:#A32D2D;font-weight:700}
  .dv-ddrow .tx b s{text-decoration:none;font-size:9px;background:#EDE7FA;color:#534AB7;
    border-radius:4px;padding:1px 5px;font-weight:800}
  .dv-ddrow .tx i{font-style:normal;font-size:10px;font-weight:600;color:#8a857d;line-height:1.35;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dv-ddrow .dt{flex:none;width:76px;font-family:'DM Mono',ui-monospace,monospace;font-size:10.5px;
    font-weight:700;color:#5f5c56;text-align:right}
  .dv-ddrow .px{flex:none;width:34px;font-family:'DM Mono',ui-monospace,monospace;font-size:11.5px;
    font-weight:800;color:#2c2c2a;text-align:right}
  .dv-ddrow .vc{flex:none;width:126px;font-family:'DM Mono',ui-monospace,monospace;font-size:10px;
    font-weight:600;color:#b0aaa0;text-align:right;overflow:hidden;text-overflow:ellipsis;
    white-space:nowrap}
  .dv-ddrow .mn{flex:none;width:80px;font-family:'DM Mono',ui-monospace,monospace;font-size:11.5px;
    font-weight:800;color:#2c2c2a;text-align:right}
  /* จอแคบ · กริดยุบเป็นคอลัมน์เดียว แล้วตัดคอลัมน์ที่อ่านจากที่อื่นได้ออกจากแถว */
  @media (max-width:1400px){ .dv-ddg4{grid-template-columns:repeat(2,minmax(0,1fr))} }
  @media (max-width:1180px){
    .dv-ddsums{grid-template-columns:1fr}
    .dv-ddrow .vc,.dv-ddrow .tm{display:none}
    .dv-ddrows{min-height:120px}
  }
  /* §dayDetail · จอมือถือ · วัดที่ 390x812 ได้ล้นแนวนอน 78px และเลข 5 ตัวบนการ์ดสรุป
     ทับกันจนอ่านไม่ออก (฿23K กับ ฿7,699 ชนกัน) · สามอย่างที่ต้องทำ:
     · แถบหัวตัดชิปตัวเลขทิ้ง — เลขชุดเดียวกันอยู่บนการ์ดสรุปที่อยู่ใต้ลงมาแค่บรรทัดเดียว
       แต่ปุ่มปิดต้องอยู่ ไม่งั้นออกจากหน้าไม่ได้เลยบนมือถือ
     · การ์ดสรุปเปลี่ยนจากแถวเดียว 5 ช่องเป็นกริด 3 คอลัมน์ · เส้นคั่นไม่มีความหมายในกริด
     · แถวรายการ ย่อคอลัมน์ที่กว้างตายตัวลงให้พอดีจอ */
  @media (max-width:760px){
    .dv-ddg4{grid-template-columns:1fr}
    .dv-ddbd{padding:0 8px 10px;gap:7px}
    .dv-ddhd{gap:8px;padding:9px 10px 10px}
    .dv-ddhr1{flex-wrap:wrap;gap:9px}
    .dv-ddinp{margin-left:0;width:100%}
    .dv-ddinp input{flex:1;min-width:0}
    .dv-ddnum.w{font-size:16px}
    .dv-ddhd .dv-chip{display:none}
    .dv-ddkpi{margin-left:auto}
    .dv-ddttl{flex:1 1 100%;order:9;font-size:11.5px}
    .dv-ddttl i{display:inline;margin:0 0 0 6px}
    .dv-ddsv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px 4px;padding:1px 0 9px}
    .dv-ddsv .sep{display:none}
    .dv-ddsv .s b{font-size:17px}
    .dv-ddcard,.dv-ddlist,.dv-ddsum{padding-left:10px;padding-right:10px}
    .dv-ddrow{gap:6px;padding:5px 5px}
    .dv-ddrow .mk{width:74px}
    .dv-ddmk{max-width:74px}
    .dv-ddrow .dt{width:54px;font-size:10px}
    .dv-ddrow .px{width:22px}
    .dv-ddrow .mn{width:62px;font-size:11px}
  }
</style>`;
function renderDash(){
  /* §pierScope3 · คนที่ผูกท่า: วาดแดชบอร์ดจากข้อมูลเฉพาะท่าตัวเอง · สลับตัวแปรกลางชั่วคราวเฉพาะช่วงวาด (synchronous) แล้วคืนเสมอ */
  if(typeof laPierScoped==='function' && laPierScoped()){
    const my=laMyPier(), R0=ROUTES, B0=BOATS, T0=TRIPS, S0=(typeof SB_BOOKINGS!=='undefined')?SB_BOOKINGS:null;
    try{
      ROUTES=R0.filter(r=>laRouteOk(r));
      const rid=new Set(ROUTES.map(r=>r.id));
      const T1={}; const usedBoat={};
      Object.keys(T0||{}).forEach(ds=>{ const day=T0[ds]||{}; const o={}; Object.keys(day).forEach(bid=>{ const op=day[bid]; if(op && op.route && rid.has(op.route)){ o[bid]=op; usedBoat[bid]=1; } }); T1[ds]=o; });
      TRIPS=T1;
      BOATS=B0.filter(b=>b && (((typeof getBoatCurrentPier==='function')?getBoatCurrentPier(b):b.pier)===my || usedBoat[b.id]));
      if(S0) SB_BOOKINGS=S0.filter(bk=>laBkOk(bk));
      return _renderDashRaw();
    } finally { ROUTES=R0; BOATS=B0; TRIPS=T0; if(S0) SB_BOOKINGS=S0; }
  }
  return _renderDashRaw();
}
function _renderDashRaw(){
  const wrap=document.getElementById('dash-wrap');
  if(!wrap)return;

  // ── Cream + Manrope + brighter lime/forest tokens (match reference) ──
  const dx={bg:'#E8E3DA',card:'#FFFFFF',line:'rgba(0,0,0,.05)',line2:'rgba(0,0,0,.04)',
            ink:'#1A1A1A',ink2:'#666666',ink3:'#8A8A8A',ink4:'#B5B0A6',
            lime:'#A6EB7E',limeBright:'#8FE05F',limeSoft:'#CCF5A2',limePale:'#E2F6C4',
            forest:'#0A6B3F',forestDark:'#064A2A',forestLight:'#3F8E16',
            coral:'#F0792B',coralBg:'#F7AE8C',coralDeep:'#8A2B0A',
            yellow:'#F2E534',blue:'#A8D6F7',blueDeep:'#0C447C',
            soft:'#F2EFE8',black:'#1A1A1A',brown:'#27201A',brownDark:'#1A140F',brownText:'#F5EFE5',brownMute:'#9B9590'};
  const F="font-family:Manrope,-apple-system,system-ui,sans-serif;";
  const GLASS="box-shadow:0 1px 2px rgba(20,45,35,.05),0 12px 30px rgba(20,45,35,.11),inset 0 1px 0 rgba(255,255,255,.7);border:1px solid rgba(0,0,0,.05);";

  // ── Selected date state — Dashboard shows data for this date ──
  const _ds = window._dashDate || TODAY_STR;
  /* §opsDashboard · ask once per selected operational day. The renderer remains
     synchronous so its existing inline handlers keep working; ops dashboard
     redraws this view after the answer arrives. */
  const _opsDashApi=(window.laOps&&window.laOps.dashboard)?window.laOps.dashboard:null;
  if(_opsDashApi) _opsDashApi.ensure(_ds,'day');
  // Dashboard-only feeds for Bookings/day (server daily counts) and Live
  // B2C/B2B (newest page + the selected day); see bookingV2OpsEnsureDashboard.
  /* A failed feed resolves null without being recorded, so every renderDash()
     would start it again and the settle-redraw would loop. After a failure,
     hold off for 15s; the loader still clears on that settle. */
  const _dashRecentCooling=Date.now()-(window._dashRecentFailedAt||0)<15000;
  /* Boot resets the booking cache once it has loaded. A feed started before
     that (on DOM ready) is forgotten by the reset, so the next render starts a
     second full copy. Wait until boot has loaded, then start it once. */
  const _opsBooting=!!(window.laOps && window.laOps.enabled && window.laOps.enabled() && !(window.laOps.state && window.laOps.state.loaded));
  const _dashRecentLoad=(typeof bookingV2OpsEnsureDashboard==='function' && !_dashRecentCooling && !_opsBooting)?bookingV2OpsEnsureDashboard(_ds):null;
  if(_dashRecentLoad && !window._dashRecentPending){
    window._dashRecentPending=true;
    _dashRecentLoad.then(function(j){
      window._dashRecentPending=false;
      if(j) window._dashRecentLoadedOnce=true; else window._dashRecentFailedAt=Date.now();
      if(typeof renderDash==='function') renderDash();
    });
  }
  const _opsDash=_opsDashApi?_opsDashApi.get(_ds,'day'):null;
  const _opsDashState=_opsDashApi?_opsDashApi.status(_ds,'day'):'idle';
  /* Wait for the dashboard feeds before painting the first time. After that,
     a refresh (for example after a write) keeps the last data on screen and
     updates it when the answer arrives, instead of blanking the page. Failed
     requests render with their own banner. */
  const _dashWaitOps=_opsDashState==='loading' && !_opsDash;
  const _dashWaitRecent=_opsBooting || (!!window._dashRecentPending && !window._dashRecentLoadedOnce);
  if(_dashWaitOps || _dashWaitRecent){
    window._dashLoaderShown=true;
    wrap.innerHTML = DV_CSS
      + `<div class="dv-fr"><div style="padding:96px 16px;text-align:center;color:#8A8A8A;font-size:13px;font-weight:600">Loading dashboard data…</div></div>`;
    return;
  }
  window._dashLoaderShown=false;
  const _dsAt = (offset)=>{
    const d = new Date(_ds);
    d.setDate(d.getDate()+offset);
    return d.toISOString().slice(0,10);
  };

  // ── Aggregate today ──
  const ops=TRIPS[_ds]||{};
  let totAllot=0,totBooked=0;
  const routeData={};
  const _seatRoutesD=new Set();
  const _capBoatsD=new Set();
  Object.entries(ops).forEach(([bid,op])=>{
    if(!op.route) return;
    const b=getBoat(bid); if(!b) return;
    if(getCurStatus(b,_ds).s!=='available') return;
    const r=getRoute(op.route); if(!r) return;
    const _s=(typeof getDayStatus==='function')?getDayStatus(r,_ds):null;
    if(_s && _s.type==='closed') return;
    totAllot+=b.cap; _capBoatsD.add(bid);
    if(!routeData[op.route]) routeData[op.route]={allot:0,booked:0,r};
    routeData[op.route].allot+=b.cap;
    const _isCharter = op.type==='charter' || op.charterBookingId;
    if(_isCharter){ const _bk=op.booked||0; totBooked+=_bk; routeData[op.route].booked+=_bk; }
    else { _seatRoutesD.add(op.route); }
  });
  // bookings → routes/boats not in TRIPS (assigned via booking only) — count both capacity + booked so the card matches the chart
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(bk=>{
    if(['cancelled','rejected','cancelled_weather'].includes(bk.status)) return;
    if(bk.schemaVer!==2 || !Array.isArray(bk.trips)) return;
    bk.trips.forEach(t=>{
      if((t.date||'')!==_ds || t.bookingMode==='charter') return;
      const rid=t.routeId; if(!rid) return;
      const r=getRoute(rid); if(!r) return;
      const _s=(typeof getDayStatus==='function')?getDayStatus(r,_ds):null;
      if(_s && _s.type==='closed') return;
      if(!_seatRoutesD.has(rid) && (!routeData[rid])) { _seatRoutesD.add(rid); routeData[rid]={allot:0,booked:0,r}; }
      const abid=bk.ops&&bk.ops.boatId;
      if(abid && !_capBoatsD.has(abid)){ const ab=getBoat(abid); if(ab){ totAllot+=(ab.cap||0); _capBoatsD.add(abid); if(routeData[rid]) routeData[rid].allot+=(ab.cap||0); } }
    });
  });
  // seat routes → booked from actual sales (SB_BOOKINGS · once per route) so it matches the chart
  _seatRoutesD.forEach(rid=>{ const sc=(typeof getSeatsConsumed==='function')?getSeatsConsumed(rid,_ds):0; totBooked+=sc; if(routeData[rid]) routeData[rid].booked+=sc; });
  let totFree=totAllot-totBooked;
  let fillPct=totAllot>0?Math.round(totBooked/totAllot*100):0;
  const companyBoats=BOATS.filter(b=>!b.retired);
  let activeBoats=Object.entries(ops).filter(([bid,op])=>{
    if(!op.route) return false;
    const b=getBoat(bid); if(!b) return false;
    return getCurStatus(b,_ds).s==='available';
  }).length;
  let availTotal=companyBoats.filter(b=>getCurStatus(b,_ds).s==='available').length;
  let fixCount=companyBoats.filter(b=>getCurStatus(b,_ds).s==='fixing').length;
  let unavailCount=companyBoats.filter(b=>getCurStatus(b,_ds).s==='unavailable').length;

  // Fleet score = utilization (boats operating ÷ boats ready × 100)
  let operatingCount=Object.entries(ops).filter(([bid,op])=>{
    if(!op.route) return false;
    const b=getBoat(bid); if(!b) return false;
    if(getCurStatus(b,_ds).s!=='available') return false;
    const r=getRoute(op.route); if(!r) return false;
    const _s=(typeof getDayStatus==='function')?getDayStatus(r,_ds):null;
    if(_s && _s.type==='closed') return false;
    return true;
  }).length;
  /* The server owns seat/capacity/status totals. Keep the existing local path
     only while the response is in flight or unavailable, and label that state
     below instead of presenting it as a fresh server result. */
  if(_opsDash && _opsDash.summary){
    const s=_opsDash.summary;
    totAllot=+s.total_capacity||0;
    totBooked=+s.booked_pax||0;
    /* seats_left = capacity less booked (legacy totFree); free_seats is null whenever a land route is in the catalogue, which this screen showed as 0 */
    totFree=s.seats_left!=null?+s.seats_left:(s.free_seats==null?0:+s.free_seats);
    fillPct=s.fill_percent==null?0:Math.round(+s.fill_percent);   /* legacy rounds to a whole percent */
    operatingCount=s.available_boats!=null?+s.available_boats||0:+s.active_boats||0;   /* legacy operatingCount: deployed boats that are available (a fixing boat on a route is not operating); active_boats counts it */
    /* ready_boats = every boat ready that day, deployed or not (legacy availTotal, the "of 13"); available_boats counts only the deployed ones */
    availTotal=s.ready_boats!=null?+s.ready_boats||0:+s.available_boats||0;
    fixCount=+s.fixing_boats||0;
    unavailCount=+s.unavailable_boats||0;
    activeBoats=operatingCount;
  }
  const fleetScore=availTotal>0?Math.min(100,Math.round(operatingCount/availTotal*100)):0;
  const fleetLabel=fleetScore>=90?'Excellent':fleetScore>=70?'Good':fleetScore>=50?'Fair':availTotal===0?'No fleet':'Watch';
  const fmtN=(n)=>(n||0).toLocaleString();

  // Best / Idle routes
  const routeEntries=Object.values(routeData).map(s=>({...s,pct:s.allot?s.booked/s.allot*100:0}));
  const bestRoute=routeEntries.slice().sort((a,b)=>b.pct-a.pct)[0];
  let idleRoute=null;
  for(const r of ROUTES){
    const _s=(typeof getDayStatus==='function')?getDayStatus(r,_ds):null;
    if(_s && _s.type==='closed'){ idleRoute={r,closed:true}; break; }
  }
  if(!idleRoute){
    const sorted=routeEntries.slice().sort((a,b)=>a.pct-b.pct);
    if(sorted.length) idleRoute={r:sorted[0].r,pct:sorted[0].pct,closed:false};
  }
  const shortName=(n)=>n.replace('Phi Phi Bamboo by Speedboat','Phi Phi Spd').replace('Whale Shark Phi Phi Maiton Sunset','Whale Shark').replace('Early OTA Phi Phi Bamboo','E.OTA Phi Phi').replace('Early SY Phi Phi Bamboo','E.SY Phi Phi').replace('Phi Phi Bamboo - FS','Phi Phi FS').replace('Early Krabi + Phang Nga','E.Krabi+PgNga').replace('Similan Islands by Speedboat','Similan Spd').replace('Similan Islands by Catamaran','Similan Cat').replace('Surin Islands by Speedboat','Surin Spd').replace('Early Tratato Similan Islands','E.Tratato').replace('Early Tiger Similan Islands','Early Tiger').replace('Similan Islands - PG','Similan PG');

  // Yesterday vs today delta (same reality filter as today)
  const yDs=_dsAt(-1);
  const yOps=TRIPS[yDs]||{};
  let yBooked=0; const _ySeat=new Set();
  Object.entries(yOps).forEach(([bid,op])=>{
    if(!op.route) return;
    const b=getBoat(bid); if(!b) return;
    if(getCurStatus(b,yDs).s!=='available') return;
    const r=getRoute(op.route); if(!r) return;
    const _s=(typeof getDayStatus==='function')?getDayStatus(r,yDs):null;
    if(_s && _s.type==='closed') return;
    const _isC=op.type==='charter'||op.charterBookingId;
    if(_isC) yBooked+=(op.booked||0); else _ySeat.add(op.route);
  });
  _ySeat.forEach(rid=>{ yBooked+=(typeof getSeatsConsumed==='function')?getSeatsConsumed(rid,yDs):0; });
  const deltaSeats=totBooked-yBooked;
  const deltaPct=yBooked>0?Math.round(Math.abs(deltaSeats)/yBooked*100):(totBooked>0?100:0);
  const deltaSign=deltaSeats>=0;

  // ── Bookings overview — reusable per-day aggregation (day / month / year modes) ──
  const _bkDay=(ds)=>{
    /* The selected-day plot comes from the same authoritative response as the
       operational KPI cards. Historical buckets stay on the established local
       calculation until the API provides a compatible rolling-day series. */
    if(ds===_ds && _opsDash && Array.isArray(_opsDash.routes)){
      const routeBooked={}, charterBoats={}; let booked=0,capacity=0,charter=0;
      _opsDash.routes.forEach(r=>{
        const n=+r.booked_pax||0, c=+r.capacity||0, ch=+r.charter_pax||0;
        routeBooked[r.route_id]=n; booked+=n; capacity+=c; charter+=ch;
      });
      /* §dashDayBucket (2026-11-23) · the day answer carries no per-boat charter split and no weather count, but the
         rolling 30-day series that comes with it has both for this day (server: legacy §dashChBoat, weather_routes).
         Without them the plot drew one "เหมาลำ Charter" bar where legacy draws "เหมา · Verona", and the weather chip
         counted closed_route alerts (a route closed for any reason) where legacy counts weather cancellations
         (UI parity run 2026-11-23, finding F3). No series yet = the old fallbacks. */
      const _rs=(window.laOps&&laOps.dashboard&&laOps.dashboard.get)?laOps.dashboard.get(ds,'rolling_month'):null;
      const _bk=_rs&&Array.isArray(_rs.series)?_rs.series.find(x=>x&&x.bucket===ds):null;
      if(_bk&&Array.isArray(_bk.charter_boats)) _bk.charter_boats.forEach(x=>{ const n=+x.pax||0; if(n>0) charterBoats[x.boat_id||'']=(charterBoats[x.boat_id||'']||0)+n; });
      const wx=_bk&&_bk.weather_routes!=null ? (+_bk.weather_routes||0) : (_opsDash.alerts||[]).filter(a=>a.code==='closed_route').length;
      /* §dashDayCap (2026-11-28) · legacy _bkDay's capacity is not the routes' seats: it adds the boat every live booking of the day rides,
         ready or not (Tadeo in the shop carrying 36 on 28 Nov: "/ 543" where the routes say 505). The day answer's own bar has it
         (server legacyDayCapacity); the routes' sum stays the fallback. */
      const _dayB=Array.isArray(_opsDash.series)?_opsDash.series.find(x=>x&&x.bucket===ds):null;
      const _capB=(_dayB&&_dayB.capacity!=null)?_dayB:((_bk&&_bk.capacity!=null)?_bk:null);
      if(_capB) capacity=+_capB.capacity||0;
      return {ds,booked,capacity,routeBooked,charter,charterBoats,wx};
    }
    const dOps=TRIPS[ds]||{};
    let booked=0, capacity=0, charter=0;
    const routeBooked={};
    /* §dashChBoat (2026-10-05) · ผู้ใช้ขอ "เหมาลำ Charter ที่โชว์ แบ่งเป็นลำได้ไหม"
       เดิมรวมทุกใบเหมาเป็นแท่งเดียว (63 = Oceanus 30 + LKC33 33) มองไม่ออกว่าลำไหนเท่าไหร่
       เก็บหัวเหมาแยกตามลำ · '' = ใบเหมาที่ยังไม่ได้จัดเรือ · ผลรวมทุกช่องต้องเท่ากับ charter เสมอ */
    const charterBoats={};
    const _chAdd=(bid,n)=>{ if(n>0) charterBoats[bid||'']=(charterBoats[bid||'']||0)+n; };
    const _chSplitSeen=new Set();
    const _seatRoutes=new Set();   // seat-mode routes operating this day (count via actual sales bookings, once per route)
    const _capBoats=new Set();     // boats already counted toward capacity (avoid double-count)
    Object.entries(dOps).forEach(([bid,op])=>{
      if(!op.route) return;
      const b=getBoat(bid); if(!b) return;
      if(getCurStatus(b,ds).s!=='available') return;
      const r=getRoute(op.route); if(!r) return;
      const _s=(typeof getDayStatus==='function')?getDayStatus(r,ds):null;
      if(_s && _s.type==='closed') return;
      capacity+=(b.cap||0); _capBoats.add(bid);
      const isCharter = op.type==='charter' || op.charterBookingId;
      // ⚠ Boat-Op charter ops carry pax on the sales booking (op.booked is usually 0). A LINKED charter
      // (has charterBookingId) is counted from SB_BOOKINGS below (real pax) — only an UNLINKED manual
      // Boat-Op charter falls back to op.booked. Boat capacity is already counted above either way.
      if(isCharter){ if(!op.charterBookingId){ charter+=(op.booked||0); _chAdd(bid, op.booked||0); } }
      else { _seatRoutes.add(op.route); }
    });
    // Seat bookings from actual sales (SB_BOOKINGS v2 + legacy) · once per route
    _seatRoutes.forEach(rid=>{
      const sc=(typeof getSeatsConsumed==='function')?getSeatsConsumed(rid,ds):0;
      booked+=sc; routeBooked[rid]=(routeBooked[rid]||0)+sc;
    });
    // Weather-cancelled routes this day (Boat-Op weather closures) → surfaced as a marker, not counted
    let wx=0;
    (typeof ROUTES!=='undefined'?ROUTES:[]).forEach(r=>{ if(typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(r.id,ds)) wx++; });
    // Bookings on this day → seat demand + charter pax + capacity of the boat each booking actually rides
    (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(bk=>{
      if(['cancelled','rejected','cancelled_weather'].includes(bk.status)) return;
      if(bk.schemaVer!==2 || !Array.isArray(bk.trips)) return;
      bk.trips.forEach(t=>{
        if((t.date||'')!==ds) return;
        const rid=t.routeId; if(!rid) return;
        const r=getRoute(rid); if(!r) return;
        if(t.bookingMode==='charter'){
          // charter pax always from the sales booking (source of truth) — counts even if seat-season closed
          const _cpx=(typeof bookingV2PaxAllTot==='function'?bookingV2PaxAllTot(t.pax||{}):0);
          charter+=_cpx;
          // §boatSplit · เหมา 1 ใบอาจกินหลายลำ · เดิมนับความจุแค่ลำแรก
          let _cbids=(typeof bkBoatIdsOn==='function')?bkBoatIdsOn(bk,ds):[];
          if(!_cbids.length){ const _one=t.charterBoatId||(bk.ops&&bk.ops.boatId); if(_one) _cbids=[_one]; }
          /* §dashChBoat · ลำเดียว = ทั้งใบลงลำนั้น · แยกหลายลำ = ตามก้อนที่แยกไว้ (นับครั้งเดียวต่อใบ)
             เศษที่ยังไม่ได้ลงลำไหน ไปกอง "ยังไม่จัดเรือ" · ไม่ให้หัวหายจากกราฟ */
          if(_cbids.length<=1) _chAdd(_cbids[0]||'', _cpx);
          else {
            let _left=_cpx;
            if(!_chSplitSeen.has(bk.id)){ _chSplitSeen.add(bk.id);
              _cbids.forEach(cbid=>{ const n=Math.min(_left,(typeof bkBoatPaxOnBoat==='function')?bkBoatPaxOnBoat(bk,ds,cbid):0); _chAdd(cbid,n); _left-=n; }); }
            _chAdd('', _left);
          }
          _cbids.forEach(cbid=>{ if(cbid && !_capBoats.has(cbid)){ const cb=getBoat(cbid); if(cb){ capacity+=(cb.cap||0); _capBoats.add(cbid); } } });
          return;
        }
        const _s=(typeof getDayStatus==='function')?getDayStatus(r,ds):null;
        if(_s && _s.type==='closed') return;   // off-season / closed → don't count seat demand
        if(!_seatRoutes.has(rid) && routeBooked[rid]==null){
          _seatRoutes.add(rid);
          const sc=(typeof getSeatsConsumed==='function')?getSeatsConsumed(rid,ds):0;
          booked+=sc; routeBooked[rid]=(routeBooked[rid]||0)+sc;
        }
        const abid=bk.ops&&bk.ops.boatId;
        if(abid && !_capBoats.has(abid)){
          const ab=getBoat(abid);
          if(ab){ capacity+=(ab.cap||0); _capBoats.add(abid); }
        }
      });
    });
    return {ds,booked,capacity,routeBooked,charter,charterBoats,wx};
  };
  const CHARTER_COLOR='#7A5BC4';   // ม่วงของเหมาลำ · เข้มพอให้อ่านออกบนพื้นขาว
  // Active mode — 'day' (today · bar per route) | 'month' (30 days · stacked) | 'year' (12 months · stacked)
  const _bkMode = ['day','month','year'].includes(window._dashBkMode) ? window._dashBkMode : 'day';
  const _todayDS = _dsAt(0);
  /* §dashTdy · isSel = ปลายช่วง คือ "วันที่เลือกอยู่" (ตัวที่ต้องติดป้ายตัวเลข)
     isToday = วันนี้จริงตามนาฬิกา (ตัวที่ควรได้ป้าย TODAY เท่านั้น)
     ของเดิมใช้ธงเดียวทำสองหน้าที่ · พอเลื่อนไปพรุ่งนี้ พรุ่งนี้เลยกลายเป็นวันนี้ */
  const bkBuckets=[];   // {dt, booked, capacity, routeBooked, isSel, isToday}
  if(_bkMode==='day'){
    const a=_bkDay(_todayDS); bkBuckets.push({...a, dt:new Date(_todayDS), isSel:true, isToday:_todayDS===TODAY_STR});
  } else if(_bkMode==='month'){
    for(let d=-29;d<=0;d++){ const a=_bkDay(_dsAt(d)); bkBuckets.push({...a, dt:new Date(a.ds), isSel:d===0, isToday:a.ds===TODAY_STR}); }
  } else { // year — last 12 calendar months (sum of days, per route)
    const anchor=new Date(_ds);
    for(let mOff=-11;mOff<=0;mOff++){
      const md=new Date(anchor.getFullYear(), anchor.getMonth()+mOff, 1);
      const y=md.getFullYear(), mo=md.getMonth();
      let booked=0, capacity=0, charter=0, wx=0; const routeBooked={};
      const nDays=new Date(y,mo+1,0).getDate();
      for(let dd=1;dd<=nDays;dd++){
        const ds=y+'-'+String(mo+1).padStart(2,'0')+'-'+String(dd).padStart(2,'0');
        if(ds>_todayDS) break;   // don't count future days
        const a=_bkDay(ds); booked+=a.booked; capacity+=a.capacity; charter+=a.charter; wx+=a.wx;
        Object.entries(a.routeBooked).forEach(([rid,v])=>routeBooked[rid]=(routeBooked[rid]||0)+v);
      }
      bkBuckets.push({dt:md, booked, capacity, routeBooked, charter, wx, isSel:mOff===0,
                      isToday:(y+'-'+String(mo+1).padStart(2,'0'))===TODAY_STR.slice(0,7)});
    }
  }
  /* w4-f1 MARKED EDIT (§opsDashSeries · ops/73-ops-dash-series.js): in operation mode the month and year bars are the server's
     (GET /v1/dashboard series); the closure above is legacy's own sum, kept for offline and until the first answer lands. */
  if(typeof window.laOpsDashSeries==='function'){ const _srvB=window.laOpsDashSeries(_bkMode,_ds,TODAY_STR); if(_srvB && _srvB.length){ bkBuckets.length=0; _srvB.forEach(b=>bkBuckets.push(b)); } }
  // total pax per bucket = seat booked + charter
  bkBuckets.forEach(b=>{ b.tot=(b.booked||0)+(b.charter||0); });
  // Route totals over the active period → top 3 + Other
  const routeWeekTotals={};
  bkBuckets.forEach(bt=>Object.entries(bt.routeBooked).forEach(([rid,v])=>routeWeekTotals[rid]=(routeWeekTotals[rid]||0)+v));
  const topRouteIds=Object.entries(routeWeekTotals).sort((a,b)=>b[1]-a[1]).slice(0,3).map(e=>e[0]);
  const otherRouteIds=Object.keys(routeWeekTotals).filter(id=>!topRouteIds.includes(id));
  let otherWeekTotal=otherRouteIds.reduce((s,id)=>s+routeWeekTotals[id],0);
  let charterWeekTotal=bkBuckets.reduce((s,d)=>s+(d.charter||0),0);
  let wxWeekTotal=bkBuckets.reduce((s,d)=>s+(d.wx||0),0);
  // Fixed palette so segments stay readable on forest green
  /* §dashV3 · จานสีเดิมเลือกไว้ให้อ่านออกบน "พื้นเขียวเข้ม" — สีอ่อนหมด
     พอการ์ดเป็นพื้นขาว สีอ่อนพวกนี้จะจมหายไปกับพื้น ต้องเข้มขึ้นทั้งชุด */
  const segPalette=['#5AA86E','#D9A520','#C86A3E','#8A93A8'];
  let topRoutes=topRouteIds.map((id,i)=>({id,r:getRoute(id),total:routeWeekTotals[id],color:segPalette[i]}));
  const trendMax=Math.max(...bkBuckets.map(d=>Math.max(d.capacity,d.tot)),1);
  let totalBookedWeek=bkBuckets.reduce((s,d)=>s+d.tot,0);
  let totalCapWeek=bkBuckets.reduce((s,d)=>s+d.capacity,0);
  let fillWeekPct=totalCapWeek>0?Math.round(totalBookedWeek/totalCapWeek*100):0;
  // Peak / slow bucket by fill % (month/year only) + avg per bucket
  const bktFills=bkBuckets.map(d=>({dt:d.dt,booked:d.tot,cap:d.capacity,pct:d.capacity>0?Math.round(d.tot/d.capacity*100):0}));
  const bktsWithCap=bktFills.filter(d=>d.cap>0);
  let bestDay=bktsWithCap.length?bktsWithCap.reduce((b,c)=>c.pct>b.pct?c:b,bktsWithCap[0]):null;
  let slowDay=bktsWithCap.length?bktsWithCap.reduce((b,c)=>c.pct<b.pct?c:b,bktsWithCap[0]):null;
  let avgPerDay=Math.round(totalBookedWeek/Math.max(1,bkBuckets.length));
  let topRouteWeek=topRoutes[0]||null;
  /* w6-a MARKED EDIT (§opsDashWindow · ops/91-ops-dash-window.js): the figures under the month / year bars (top 3 routes, Other, charter, weather,
     total, capacity, fill, best / slowest bar, average) are the server's, for the same window as the bars (GET /v1/dashboard?window=rolling).
     The sums above stay for offline and until the answer lands. */
  if(typeof window.laOpsDashStats==='function' && _bkMode!=='day'){ const _ws=window.laOpsDashStats(_bkMode,_ds);
    if(_ws){ topRoutes=_ws.top.map((t,i)=>({id:t.route_id,r:getRoute(t.route_id)||{name:t.name},total:t.pax,color:segPalette[i]}));
      otherWeekTotal=_ws.other; charterWeekTotal=_ws.charter; wxWeekTotal=_ws.weather; totalBookedWeek=_ws.total; totalCapWeek=_ws.capacity; fillWeekPct=_ws.fill;
      const _bk=(b)=>{ if(!b) return null; const k=bkBuckets.find(x=>(_bkMode==='year'?(x.dt.getFullYear()+'-'+String(x.dt.getMonth()+1).padStart(2,'0')):x.ds)===b.bucket); return k?{dt:k.dt,booked:k.tot,cap:k.capacity,pct:b.fill_percent}:null; };
      bestDay=_bk(_ws.best); slowDay=_bk(_ws.slowest); avgPerDay=_ws.average; topRouteWeek=topRoutes[0]||null; } }

  // Ticker per pier (today vs yesterday)
  const pierBookedToday={tublamu:0,panwa:0,ranong:0};
  const pierBookedY={tublamu:0,panwa:0,ranong:0};
  Object.entries(ops).forEach(([bid,op])=>{
    if(!op.route) return;
    const r=getRoute(op.route); if(!r) return;
    const b=getBoat(bid); if(!b) return;
    if(getCurStatus(b,_ds).s!=='available') return;
    if(pierBookedToday[r.pier]!=null) pierBookedToday[r.pier]+=(op.booked||0);
  });
  Object.entries(yOps).forEach(([bid,op])=>{
    if(!op.route) return;
    const r=getRoute(op.route); if(!r) return;
    const b=getBoat(bid); if(!b) return;
    if(getCurStatus(b,yDs).s!=='available') return;
    const _s=(typeof getDayStatus==='function')?getDayStatus(r,yDs):null;
    if(_s && _s.type==='closed') return;
    if(pierBookedY[r.pier]!=null) pierBookedY[r.pier]+=(op.booked||0);
  });
  /* §opsDashTicker · op.booked of an ops cell is always 0, so the two sums above are 0 and the ticker never moved.
     With the server dashboard (GET /v1/dashboard · routes[].booked_pax) for the day and for yesterday, each route's
     booked pax is added to its pier, as the legacy sums did. Until both answers are in, the legacy sums stay. */
  if(_opsDashApi && _opsDash && Array.isArray(_opsDash.routes) && window.laOps.enabled && window.laOps.enabled()){
    _opsDashApi.ensure(yDs,'day','',{bare:true});   // §loadOnOpen · yesterday's day figures only, not its month / rolling pieces
    const _yDash=_opsDashApi.get(yDs,'day');
    if(_yDash && Array.isArray(_yDash.routes)){
      const _sumPier=(routes,into)=>{ Object.keys(into).forEach(k=>into[k]=0);
        routes.forEach(rt=>{ const r=getRoute(rt.route_id); if(r && into[r.pier]!=null) into[r.pier]+=(+rt.booked_pax||0); }); };
      _sumPier(_opsDash.routes,pierBookedToday); _sumPier(_yDash.routes,pierBookedY);
    }
  }
  const tickerCells=[
    {lbl:'TL',d:(()=>{const y=pierBookedY.tublamu||0;return y>0?Math.round((pierBookedToday.tublamu-y)/y*100):(pierBookedToday.tublamu>0?100:0);})(),unit:'%'},
    {lbl:'VP',d:(()=>{const y=pierBookedY.panwa||0;return y>0?Math.round((pierBookedToday.panwa-y)/y*100):(pierBookedToday.panwa>0?100:0);})(),unit:'%'},
    {lbl:'RN',d:(()=>{const y=pierBookedY.ranong||0;return y>0?Math.round((pierBookedToday.ranong-y)/y*100):(pierBookedToday.ranong>0?100:0);})(),unit:'%'},
    {lbl:'SHOP',d:fixCount,unit:''}
  ];

  // Operating boats — keep top 2 for compact list + count remaining for "+N more" chip
  // per-route consumed seats (real sales) · allocated across that route's boats (fill first → overflow)
  const _routePool={};
  /* §opsDashBoats (Q11, 2026-10-17) reverted in parity round 9 (2026-11-27, "go with legacy flow"): a boat's booked seats are legacy's spread
     of the route's sold seats over its boats in the day's order (fill first), not the server's placement (Aluminous1 26 booked, not 20). */
  const opBoatsAll=Object.entries(ops).filter(([bid,op])=>{
    if(!op.route) return false;
    const b=getBoat(bid); if(!b) return false;
    if(getCurStatus(b,_ds).s!=='available') return false;
    const r=getRoute(op.route); if(!r) return false;
    const _s=(typeof getDayStatus==='function')?getDayStatus(r,_ds):null;
    if(_s && _s.type==='closed') return false;
    return true;
  }).map(([bid,op])=>{
    const b=getBoat(bid); const r=getRoute(op.route);
    const _isCharter = op.type==='charter' || op.charterBookingId;
    let bk;
    if(_isCharter){ bk=op.booked||0; }
    else {
      if(_routePool[op.route]==null) _routePool[op.route]=(typeof getSeatsConsumed==='function')?getSeatsConsumed(op.route,_ds):0;
      bk=Math.min(b.cap, _routePool[op.route]); _routePool[op.route]-=bk;   // allocate this boat's share
    }
    const free=b.cap-bk;
    const pct=b.cap>0?Math.round(bk/b.cap*100):0;
    return {bid,b,r,booked:bk,cap:b.cap,free,pct};
  }).sort((a,b)=>b.pct-a.pct);
  const opBoats=opBoatsAll;

  // ── Aggregate for new layout ──
  // Active maintenance — newest in-progress job
  const activeMaint=(FL_MAINT||[]).filter(m=>m.status!=='done').sort((a,b)=>(b.startDate||'').localeCompare(a.startDate||''))[0];
  const activeMaintBoat=activeMaint?BOATS.find(b=>b.id===activeMaint.boatId):null;
  const activeMaintCnt=(FL_MAINT||[]).filter(m=>m.status!=='done').length;

  // Next document renewal + alert counts
  let nextDoc=null, docExpired=0, docExpiring=0;
  BOATS.forEach(b=>{
    if(b.retired||b.ownership==='charter') return;
    (b.docs||[]).forEach(d=>{
      if(!d.exp) return;
      const expD=new Date(d.exp); if(isNaN(expD.getTime())) return;
      const days=Math.floor((expD-new Date(_ds))/86400000);
      if(days<0){ docExpired++; return; } // expired = alert, skip for nextDoc
      if(days<=60) docExpiring++;
      if(!nextDoc || days<nextDoc.days) nextDoc={boat:b,doc:d,exp:d.exp,days};
    });
  });

  // Pending memos (awaiting approval)
  const memosPending=(FL_MEMOS||[]).filter(m=>m.status==='pending_approval');
  // Documents — count all
  let docTotal=0;
  BOATS.forEach(b=>{ if(!b.retired&&b.ownership!=='charter') docTotal+=(b.docs||[]).length; });

  // ── HTML pieces ──
  /* §dashV3 · การ์ดที่ถูกตัดออกจากหน้านี้ (โค้ดลบทิ้งแล้ว ไม่ได้แค่เลิกเรียก)
     · แถบ Today/Week — แถบหัวมีปุ่มเลื่อนวันกับ TODAY แทนแล้ว
     · การ์ดวันที่ — ย้ายขึ้นไปเป็นตัวเลขใหญ่บนแถบหัว
     · Today's headline + Hero card — แถบเขียวไล่สีไม่มีข้อมูล ตัวเลขที่เหลือ
       ซ้ำกับการ์ด Boat Operating ทั้งหมด
     · Departures 48h — ปฏิทิน Seats available บอกเรื่องเดียวกันแต่เห็นทั้งเดือน
       และใบนี้วน 3 วัน × ทุกลำ ทุกครั้งที่ render
     · Booking board — ย้ายไปเป็นชิป "ต้องจัดการ" + ป๊อปโอเวอร์บนแถบหัว ข้อมูลครบเท่าเดิม */

  // Shared date helpers
  const EN_MON_S=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const WD_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const todayDt=new Date(_ds);

  // ─── LEFT COLUMN ───
  // Clickable date row · opens native picker · changes Dashboard date
  const EN_MON_LONG=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const WD_EN_LONG=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

  const TH_MON=laMonAbbr();          /* §i18n · อ่านที่เดียว ใช้สองที่ */
  /* §dashTdy2 · ทั้งหน้าเดินตามวันที่ที่เลือก · คำเรียกจึงต้องเดินตามด้วย
     "วันนี้" ใช้ได้เฉพาะตอนที่วันที่เลือกเป็นวันนี้จริง ๆ · ที่เหลือเขียนวันไปตรง ๆ
     ตัวเลขถูกมาตลอด ผิดแค่คำเรียก ซึ่งอ่านแล้วเข้าใจผิดว่าเป็นของวันนี้ */
  const _dsTdy=(_ds===TODAY_STR);
  const _dsDay=(new Date(_ds).getDate()+' '+TH_MON[new Date(_ds).getMonth()]);
  const _dsLbl=_dsTdy?laT('วันนี้'):_dsDay;
  const fmtTodoDate=(ds)=>{const d=new Date(ds);return `${d.getDate()} ${TH_MON[d.getMonth()]}`;};

  // Boat Operating stats card (replaces To do list)
  // Per-pier breakdown
  /* §dashPierAll · เดิมมีแค่ tublamu กับ panwa · ranong เปิดใช้จริงตั้งแต่ ส.ค. 2026
     และ other มีมาตั้งแต่ §otherPier · เรือสองท่านี้ถูกนับใน opBoatsAll (ตัวเลขบนสุด)
     แต่ตกจากบล็อก "ท่าเรือ" เพราะ if(pierStats[p]) ไม่ผ่าน · เลขบนกับเลขล่างเลยไม่ตรงกัน
     สีกับตัวย่อใช้ชุดเดียวกับ PIER_COL/PIER_LBL ที่หน้าปฏิทินใช้ ไม่ตั้งใหม่ */
  const pierStats={tublamu:{name:'Tub Lamu',short:'TL',color:'#185FA5',op:0,allot:0,booked:0},
                   panwa:{name:'Visit Panwa',short:'VP',color:'#0F6E56',op:0,allot:0,booked:0},
                   ranong:{name:'Ranong',short:'RN',color:'#BA7517',op:0,allot:0,booked:0},
                   other:{name:'อื่น ๆ',short:'OT',color:'#5B289A',op:0,allot:0,booked:0}};
  opBoatsAll.forEach(ob=>{
    const p=ob.r.pier;
    if(pierStats[p]){
      pierStats[p].op++;
      pierStats[p].allot+=ob.cap;
      pierStats[p].booked+=ob.booked;
    }
  });
  /* ══ §dashV3 · การ์ดเรือออกวันนี้ ═══════════════════════════════════════
     ของเดิมเป็นกล่องสีสามใบเรียงกัน (ฟ้า/ครีม/ครีม) + แถวท่า + แถวเรือ
     ใบใหม่ใช้แถวสถิติแบบเดียวกับ By trip — ตัวเลขใหญ่ ป้ายเล็กใต้ตัวเลข
     แล้วแยกท่ากับเรือเป็นสองบล็อกที่มีหัวชัดเจน */
  const pierRows=Object.values(pierStats).filter(p=>p.op>0||p.allot>0).map(p=>{
    const free=p.allot-p.booked;
    const pct=p.allot>0?Math.round(p.booked/p.allot*100):0;
    return `<div class="dv-pr2">
      <span class="pm" style="background:${p.color}">${p.short}</span>
      <span class="tx"><span class="n">${p.name}</span><span class="s">${p.op} ลำ · ${pct}% fill</span></span>
      <span class="rt"><b>${free}</b><i>ว่าง / ${p.allot}</i></span>
    </div>`;
  }).join('');
  const todoCard=`<div class="dv-c">
    <div class="dv-ct"><span class="big">Boat Operating</span>
      <span class="sp"></span>
      <span class="dv-cnt ${operatingCount>0?'go':''}">${operatingCount} / ${availTotal} ${laT('พร้อม')}</span></div>
    <div class="dv-avrow">
      <div class="dv-av"><span class="v">${operatingCount}</span><span class="k">${_dsTdy?laT('ออกวันนี้'):laT('ออก')+' '+_dsDay}</span><span class="u">${laTp('จาก {0} ลำ', availTotal)}</span></div>
      <div class="dv-avs"></div>
      <div class="dv-av"><span class="v" style="color:#0C6B47">${fillPct}<span style="font-size:12px">%</span></span><span class="k">fill</span><span class="u">${totBooked}/${totAllot}</span></div>
      <div class="dv-avs"></div>
      <div class="dv-av"><span class="v" style="color:${totFree>0?'#B4560A':'#3a3a36'}">${totFree}</span><span class="k">${laT('ที่นั่งว่าง')}</span><span class="u">${laT('ทั้งวัน')}</span></div>
    </div>
    ${pierRows?`<div class="dv-blist"><div class="dv-sec">${laT('ท่าเรือ')}</div>${pierRows}<!--§dashLeft:boatlist--></div>`:`<div class="dv-empty">${_dsTdy?laT('ไม่มีเรือออกวันนี้'):laT('ไม่มีเรือออก')+' '+_dsDay}</div>`}
    <!--§dashLeft:boatmore-->
  </div>`;

  // Boats operating today card (replaces Notifications)
  const opBoatColor=(idx)=>['#9FB89E','#C4A874','#A8C8D8','#D4B89F','#B4D4A0','#C8A8D8'][idx%6];
  /* §dashBoatFrame · เดิมตัดที่ 5 ลำแล้วต่อท้ายว่า "+N ลำที่เหลือ"
     เพราะการ์ดไม่มีกรอบ ยิ่งเรือเยอะยิ่งดันใบข้างล่างตกจอ
     วัดจริงที่จอสูง 1000 คอลัมน์ซ้าย 926px · การ์ดสูงตามจำนวนเรือแบบไม่มีเพดาน
       0 ลำ 152px · 5 ลำ 407px · 12 ลำ 724px · 20 ลำ 1086px = กินคอลัมน์หมด
     พอมีกรอบ (.dv-blist) แล้ว ไม่ต้องตัดอีก · เลื่อนดูในกรอบได้ครบทุกลำ */
  const opBoatRows=opBoatsAll.map((ob,i)=>{
    const fillColor=ob.pct>=95?'#A32D2D':ob.pct>=70?'#B4560A':'#0C6B47';
    return `<div class="dv-pr2 bt" onclick="nav(document.querySelector('[data-view=op]'))">
      <span class="pm" style="background:${ob.r.color||'#7d7a74'}">${ob.b.name.slice(0,2).toUpperCase()}</span>
      <span class="tx"><span class="n">${ob.b.name}</span>
        <span class="s">${({panwa:'VP',tublamu:'TL',ranong:'RN',other:'OT'})[ob.r.pier]||''} · ${ob.r.name}</span></span>
      <span class="rt"><b style="color:${fillColor}">${ob.free}</b><i>${laT('ว่าง')} / ${ob.cap}</i></span>
    </div>`;
  }).join('');
  /* §dashLeft · เดิมเป็นการ์ด "Boats operating" ของตัวเอง วางอยู่ใต้ Boat Operating พอดี
     ซึ่งบอกเรื่องเดียวกัน — วันที่ออกลำเดียวจะเห็นเลขชุดเดิมซ้ำสามรอบติดกัน
     (การ์ดบน + การ์ดนี้ + Today's headline) ยุบมาเป็นท้ายการ์ดเดิมแทน
     หัวเรือ/ท่า/ที่ว่าง ยังอยู่ครบ แค่ไม่ต้องมีกรอบของตัวเอง */
  const boatListSlot = opBoatRows
    ? `<div class="dv-sec">${_dsTdy?laT('เรือที่ออกวันนี้'):laT('เรือที่ออก')+' '+_dsDay}</div>`+opBoatRows
    : '';
  /* ปุ่มเปิดหน้าเต็มอยู่ "นอก" กรอบที่เลื่อน · ไม่งั้นต้องเลื่อนลงไปสุดก่อนถึงจะเห็น */
  const boatMoreSlot = opBoatsAll.length
    ? `<div class="dv-more" onclick="nav(document.querySelector('[data-view=op]'))">`
      +`<b>${opBoatsAll.length}</b> ${laT('ลำ · เปิด Boat Operation')} &rsaquo;</div>`
    : '';

  // leftCol assembled below (after sched + filesCard are defined)

  // ─── CENTER COLUMN ───

  // Bookings overview (forest green) — day / month / year modes
  // Short route labels for legend
  const _shortName=(name)=>name
    .replace('Phi Phi Bamboo by Speedboat','Phi Phi Spd')
    .replace('Early OTA Phi Phi Bamboo','E.OTA Phi Phi')
    .replace('Early SY Phi Phi Bamboo','E.SY Phi Phi')
    .replace('Phi Phi Bamboo - FS','Phi Phi FS')
    .replace('Similan Islands by Speedboat','Similan Spd')
    .replace('Similan Islands by Catamaran','Similan Cat')
    .replace('Surin Islands by Speedboat','Surin Spd')
    .replace('Early Krabi + Phang Nga','Krabi+PgNga')
    .replace('Whale Shark Phi Phi Maiton Sunset','Whale Shark');
  const _bkLabel=(d)=> _bkMode==='year' ? TH_MON[d.dt.getMonth()]
      : (_bkMode==='month' ? String(d.dt.getDate())
      : (d.ds===TODAY_STR ? 'Today' : (d.dt.getDate()+' '+TH_MON[d.dt.getMonth()])));
  // liquid-glass bar fill — diagonal light streak over the solid colour
  const _glassBar=(c)=>`linear-gradient(118deg,rgba(255,255,255,.34) 0%,rgba(255,255,255,.12) 20%,rgba(255,255,255,0) 44%,rgba(0,0,0,.10) 100%),${c}`;
  // today's per-route rows (for day mode + its stats)
  const dayRB = bkBuckets[0] ? bkBuckets[0].routeBooked : {};
  const dayRows = Object.entries(dayRB).filter(([id,v])=>v>0).sort((a,b)=>b[1]-a[1]);
  // ── build the plot (mode-aware) ──
  let plotHtml, plotCols, plotGap;
  const dayCharter = bkBuckets[0] ? (bkBuckets[0].charter||0) : 0;
  const dayWx = bkBuckets[0] ? (bkBuckets[0].wx||0) : 0;
  if(_bkMode==='day'){
    // TODAY only — one bar per route (separated) + a Charter bar, tallest→shortest
    const dayPal=['#5AA86E','#D9A520','#C86A3E','#3E7FB0','#7A5BC4','#2E9B72','#C4577F','#A87F1E','#2E8C9B'];
    const dayEntries = dayRows.map(([id,v],i)=>{ const r=getRoute(id); return {label:r?_shortName(r.name):id, val:v, color:dayPal[i%dayPal.length]}; });
    /* §dashChBoat · แท่งเหมาแยกตามลำ · ม่วงไล่เฉด ลำที่คนเยอะสุดเข้มสุด · ยังไม่จัดเรือ = ม่วงจาง */
    if(dayCharter>0){
      const _cb=(bkBuckets[0]&&bkBuckets[0].charterBoats)||{};
      const _cpal=['#7A5BC4','#9B7FD6','#5E43A6','#B49BE2','#4A3489'];
      const _crow=Object.entries(_cb).filter(([id,v])=>v>0).sort((a,b)=>(a[0]===''?1:0)-(b[0]===''?1:0)||b[1]-a[1]);
      let _sum=0;
      _crow.forEach(([id,v],i)=>{ _sum+=v; const cb=id?getBoat(id):null;
        dayEntries.push({ label: id ? (laT('เหมา')+' · '+((cb&&cb.name)||id)) : (laT('เหมา')+' · '+laT('ยังไม่จัดเรือ')),
                          val:v, color: id?_cpal[i%_cpal.length]:'#C9BDE6', ch:1, chBoat:id }); });
      /* กันหัวหาย · ถ้าแยกลำแล้วไม่ครบ (ไม่ควรเกิด) ให้มีแท่งรวมส่วนที่เหลือ */
      if(_sum<dayCharter) dayEntries.push({label:'เหมาลำ Charter', val:dayCharter-_sum, color:'#C9BDE6', ch:1, chBoat:''});
    }
    const dayMax=Math.max(...dayEntries.map(e=>e.val),1);
    plotCols='repeat('+Math.max(dayEntries.length,1)+',1fr)'; plotGap='12px';
    plotHtml = dayEntries.length ? dayEntries.map(e=>{
      const h=Math.max((e.val/dayMax)*100,3);
      return `<div ${e.ch?`data-chbar="${e.chBoat||''}" data-chval="${e.val}" `:''}style="display:flex;flex-direction:column;align-items:center;min-width:0">
        <div class="dv-barbox">
          <div style="position:relative;width:62%;max-width:48px;height:${h}%;background:${e.color};border-radius:7px 7px 3px 3px;box-shadow:inset 0 1px 0 rgba(255,255,255,.42)">
            <div style="position:absolute;left:50%;transform:translateX(-50%);top:-19px;font-family:'DM Mono',ui-monospace,monospace;font-size:13px;font-weight:800;color:#2c2c2a">${e.val}</div>
          </div>
        </div>
        <div style="text-align:center;margin-top:9px;font-size:10px;color:#6b675f;font-weight:700;line-height:1.25;word-break:break-word">${e.label}</div>
      </div>`;
    }).join('') : `<div style="grid-column:1/-1;text-align:center;color:#9b9088;font-size:12px;padding:54px 0">${laT('ยังไม่มี booking วันที่เลือก')}</div>`;
  } else {
    // MONTH (30 days) / YEAR (12 months) — stacked route bars + capacity outline
    plotCols='repeat('+bkBuckets.length+',1fr)';
    plotGap=_bkMode==='month'?'3px':'6px';
    plotHtml=bkBuckets.map((d,i)=>{
      const isTdy=d.isSel;          /* ปลายช่วง = วันที่กำลังดูอยู่ · ตัวที่ต้องอ่านตัวเลขได้ */
      const isRealTdy=d.isToday;   /* วันนี้จริง · อาจไม่ใช่ตัวเดียวกัน */
      const tot=d.tot||0;
      const capH=(d.capacity/trendMax)*100;
      const totH=(tot/trendMax)*100;
      const noBoat = d.capacity===0 && tot>0;
      const segs=[];
      topRoutes.forEach(tr=>{ const v=d.routeBooked[tr.id]||0; if(v>0) segs.push({v,color:tr.color,label:_shortName(tr.r.name)}); });
      const otherV=otherRouteIds.reduce((s,id)=>s+(d.routeBooked[id]||0),0);
      if(otherV>0) segs.push({v:otherV,color:segPalette[3],label:'Other'});
      if((d.charter||0)>0) segs.push({v:d.charter,color:CHARTER_COLOR,label:'Charter เหมาลำ'});
      const segDivs = noBoat
        ? `<div style="flex:1;background:#9DC7E6" title="${tot} จอง · ยังไม่จัดเรือ"></div>`
        : segs.map(s=>`<div style="flex:0 0 ${tot>0?(s.v/tot*100):0}%;background:${s.color}" title="${s.label}: ${s.v}"></div>`).join('');
      const barW=_bkMode==='month'?'86%':'70%';
      const barMax=_bkMode==='month'?'13px':'34px';
      const _wx=(d.wx||0)>0;
      const showLbl=_bkMode==='year' || isTdy || isRealTdy || _wx || (i%5===0);
      // weather-cancelled column → red tinted band + red ⛈ badge on top (clearly visible)
      const wxWrap=_wx?`background:#FCEBEB;box-shadow:inset 0 0 0 1px #F0CFCF;border-radius:7px;padding-top:16px`:'';
      const wxBadge=_wx?`<div title="${d.wx} เส้นทางถูกยกเลิกเพราะสภาพอากาศ" style="position:absolute;left:50%;transform:translateX(-50%);top:-1px;font-size:13px;line-height:1;text-shadow:0 0 6px rgba(232,74,63,.9);z-index:2">⛈</div>`:'';
      return `<div style="position:relative;display:flex;flex-direction:column;align-items:center;min-width:0;${wxWrap}">
        ${wxBadge}
        <div class="dv-barbox">
          <div style="position:relative;width:${barW};max-width:${barMax};height:100%">
            <div style="position:absolute;left:0;right:0;bottom:0;height:${noBoat?totH:capH}%;border:1.5px dashed ${noBoat?'#9DC7E6':(_wx?'#D98A84':(isTdy?'#8a857d':'#DAD5CC'))};border-radius:4px;pointer-events:none"></div>
            <div style="position:absolute;left:0;right:0;bottom:0;height:${totH}%;display:flex;flex-direction:column-reverse;border-radius:3px;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.34)">${segDivs}</div>
            ${isTdy?`<div style="position:absolute;left:50%;transform:translateX(-50%);top:-20px;background:#15382B;color:#fff;font-size:8.5px;font-weight:800;padding:2px 5px;border-radius:6px;font-family:'DM Mono',ui-monospace,monospace;white-space:nowrap">${tot}</div>`:''}
            ${(isRealTdy&&!isTdy)?`<div title="วันนี้" style="position:absolute;left:50%;transform:translateX(-50%);top:-18px;width:5px;height:5px;border-radius:50%;background:#15382B"></div>`:''}
          </div>
        </div>
        <div style="text-align:center;margin-top:7px;font-family:'DM Mono',ui-monospace,monospace;font-size:${_bkMode==='month'?'8px':'9.5px'};color:${_wx?'#A32D2D':(isTdy?'#15382B':'#a8a29a')};font-weight:${(isTdy||_wx)?'800':'600'};height:12px;white-space:nowrap">${showLbl?_bkLabel(d):''}</div>
      </div>`;
    }).join('');
  }
  // Legend (month/year only — day mode labels each bar directly)
  const _lgi=(col,lbl,val)=>`<span><i style="background:${col}"></i>${lbl}${val!=null?` <b>${val}</b>`:''}</span>`;
  const legendItems=(_bkMode==='day')?'':topRoutes.map(tr=>_lgi(tr.color,_shortName(tr.r.name),tr.total)).join('');
  const otherLegend=(_bkMode!=='day'&&otherWeekTotal>0)?_lgi(segPalette[3],laT('อื่น ๆ'),otherWeekTotal):'';
  const charterLegend=(_bkMode!=='day'&&charterWeekTotal>0)?_lgi(CHARTER_COLOR,laT('เหมาลำ'),charterWeekTotal):'';
  const wxLegend=(_bkMode!=='day'&&wxWeekTotal>0)?`<span>&#9928; ${laT('ยกเลิกจากอากาศ')} <b>${wxWeekTotal}</b></span>`:'';
  const capLegend=(_bkMode==='day')?'':`<span><span style="display:inline-block;width:14px;height:8px;border:1.2px dashed #DAD5CC;border-radius:2px;margin-right:4px;vertical-align:-1px"></span>${laT('ความจุ')}</span>`;
  // ── period toggle (วัน / เดือน / ปี) ──
  const _bkSeg=(m,lbl)=>`<button class="${_bkMode===m?'on':''}" onclick="dashBkSetMode('${m}')">${lbl}</button>`;
  const bkToggle=`<span class="dv-ovseg">${_bkSeg('day',laT('วัน'))}${_bkSeg('month',laT('เดือน'))}${_bkSeg('year',laT('ปี'))}</span>`;
  /* §dashTdy · โหมด "วัน" แสดงวันที่เลือกอยู่ · ใช้คำเรียกชุดเดียวกับทั้งหน้า */
  const _dsIsTdy=_dsTdy, _dayLbl=_dsLbl;
  const bkTitle='Bookings overview · '+(_bkMode==='day'?_dayLbl:_bkMode==='month'?laT('30 วัน'):laT('12 เดือน'));
  const _periodLbl=_bkMode==='day'?_dayLbl:_bkMode==='month'?laT('30 วัน'):laT('12 เดือน');
  const bkSub=`${laT('รวม')} <b>${fmtN(totalBookedWeek)}</b> ${laT('ที่นั่ง')}${totalCapWeek>0?' / <b>'+fmtN(totalCapWeek)+'</b> '+laT('ความจุ')+' · <b style="color:#0C6B47">'+fillWeekPct+'%</b> fill':''} · ${_periodLbl} · ${deltaSign?'+':''}${deltaSeats} ${laT('เทียบเมื่อวาน')}`;
  // ── stats footer (mode-aware) ──
  const _fmtDt=(dt)=> _bkMode==='year' ? TH_MON[dt.getMonth()] : dt.getDate()+' '+TH_MON[dt.getMonth()];
  // liquid-glass surfaces (inner cards + plot) — gradient sheen + inset highlight + depth shadow
  const _statCard=(lbl,val,valCol,sub)=>`<div class="dv-av"><span class="v" style="font-size:${String(val).length>7?'13px':'20px'};color:${valCol}">${val}</span><span class="k">${lbl}</span><span class="u">${sub||''}</span></div>`;
  let statsHtml;
  if(_bkMode==='day'){
    statsHtml =
      _statCard(_dsTdy?laT('ที่นั่งวันนี้'):(laT('ที่นั่ง')+' '+_dsDay), fmtN(totalBookedWeek), '#3a3a36', 'seats booked')
    + '<div class="dv-avs"></div>'
    + _statCard('fill', fillWeekPct+'%', '#0C6B47', totalBookedWeek+' / '+(totalCapWeek||'-'))
    + '<div class="dv-avs"></div>'
    + _statCard(laT('เส้นทางเด่น'), topRouteWeek?_shortName(topRouteWeek.r.name):'—', '#3a3a36', topRouteWeek?topRouteWeek.total+' '+laT('ที่นั่ง'):'')
    + '<div class="dv-avs"></div>'
    + _statCard(laT('เส้นทาง'), dayRows.length, '#3a3a36', 'routes today');
  } else {
    const perLbl=_bkMode==='year'?laT('เดือน'):laT('วัน');
    statsHtml =
      _statCard(_bkMode==='year'?laT('เดือนพีค'):laT('วันพีค'), bestDay?_fmtDt(bestDay.dt):'—', '#0C6B47', bestDay?bestDay.pct+'% fill':'—')
    + '<div class="dv-avs"></div>'
    + _statCard(_bkMode==='year'?laT('เดือนเงียบ'):laT('วันเงียบ'), slowDay?_fmtDt(slowDay.dt):'—', '#B4560A', slowDay?slowDay.pct+'% fill':'—')
    + '<div class="dv-avs"></div>'
    + _statCard(laT('เส้นทางเด่น'), topRouteWeek?_shortName(topRouteWeek.r.name):'—', '#3a3a36', topRouteWeek?topRouteWeek.total+' '+laT('ที่นั่ง'):'')
    + '<div class="dv-avs"></div>'
    + _statCard(laT('เฉลี่ย')+' / '+perLbl, fmtN(avgPerDay), '#3a3a36', laT('ที่นั่ง'));
  }
  const legendRow=(legendItems||otherLegend||charterLegend||wxLegend||capLegend)?`<div class="dv-ovlg">${legendItems}${otherLegend}${charterLegend}${wxLegend}${capLegend}</div>`:'';
  // day-mode weather note (chip next to title)
  const dayWxChip=(_bkMode==='day'&&dayWx>0)?`<span class="dv-cnt" style="background:#FCEBEB;color:#A32D2D">&#9928; ${laT('ยกเลิกจากอากาศ')} ${dayWx}</span>`:'';
  const proj=`<div class="dv-ov">
    <div class="dv-ct"><span class="big">${bkTitle}</span>${dayWxChip}<span class="sp"></span>${bkToggle}</div>
    <div class="dv-ovsub">${bkSub}</div>
    <div class="dv-plot">
      <div style="display:grid;grid-template-columns:${plotCols};gap:${plotGap};align-items:end">${plotHtml}</div>
    </div>
    ${legendRow}
    <div class="dv-avrow" style="padding:12px 0 0">${statsHtml}</div>
  </div>`;

  const centerCol=`<div style="display:flex;flex-direction:column;gap:12px">${_dashSeatCalHtml(dx,F)}${proj}</div>`;

  // ─── RIGHT COLUMN ───
  /* §dashV3 · ชุดตัวแปร Fleet Score / trend ของการ์ด Bookings/day ใบเก่าถูกลบ
     ใบใหม่คิดค่าเฉลี่ย · ค่าสูงสุด · แนวโน้ม ของตัวเองจากช่วง 7 หรือ 30 วัน
     ที่ผู้ใช้เลือก จึงไม่ต้องคำนวณชุดเดิมค้างไว้อีก */
  // ── Bookings + pax per sale day: counted by operation-backend
  //    (GET /v1/bookings/daily-counts, 60 days ending on _ds). Until it answers,
  //    or if it fails, every day reads 0. ──
  const _BKIDX=(typeof bookingV2OpsDashboardCounts==='function' && bookingV2OpsDashboardCounts(_ds))||{};
  const _bkForDay=(ds)=>{ const e=_BKIDX[ds]; return {pax:e?e.pax:0, bk:e?e.bk:0}; };
  /* ══ §dashV3 · การ์ด Bookings/day ═══════════════════════════════════════
     ใบเดิมเป็นแผ่นน้ำตาลเข้ม มี 7 ช่องตัวเลข + แถบเล็ก ๆ ใต้ตัวเลข
     ปัญหาคือมองไม่ออกว่า "ทรงกำลังขึ้นหรือลง" เพราะแถบสั้นเกินจะเทียบกันได้
     ใบใหม่: แท่งจริงสูงตามค่า + เส้นแนวโน้มพาดยอดแท่ง + เน้นวันนี้ + สลับ 7/30 วัน
     พื้นขาวเข้าชุดกับการ์ดใบอื่นในหน้า (แบบแก้วลองแล้วมันหม่นเพราะดูด navy ขึ้นมา) */
  const _dvRange = (window._dashBkDayRange===30) ? 30 : 7;
  const _dvDays=[]; for(let dOff=-(_dvRange-1); dOff<=0; dOff++){ const ds=_dsAt(dOff); _dvDays.push({ds,dt:new Date(ds),..._bkForDay(ds)}); }
  const _dvMax=Math.max(1,..._dvDays.map(d=>d.pax));
  const _dvAvg=Math.round(_dvDays.reduce((a,d)=>a+d.pax,0)/_dvDays.length);
  const _dvPrev=[]; for(let dOff=-(_dvRange*2-1); dOff<=-_dvRange; dOff++) _dvPrev.push(_bkForDay(_dsAt(dOff)).pax);
  const _dvPrevAvg=Math.round(_dvPrev.reduce((a,p)=>a+p,0)/Math.max(1,_dvPrev.length));
  const _dvDelta=_dvAvg-_dvPrevAvg;
  const _dvPct=_dvPrevAvg>0?Math.round(Math.abs(_dvDelta)/_dvPrevAvg*100):(_dvAvg>0?100:0);
  const _dvTdy=_dvDays[_dvDays.length-1]||{pax:0,bk:0};
  const _dvW=340, _dvH=76;
  /* เส้นโค้งพาดยอดแท่งพอดี · ใช้ระบบพิกัดเดียวกับราง (สูง 76) ช่องกว้างเท่ากันหมด
     ศูนย์กลางช่องที่ i = (i+.5)*W/n จึงตรงกับแท่งไม่ว่าการ์ดจะกว้างเท่าไร */
  const _dvCurve=(vals,max)=>{
    const n=vals.length, cw=_dvW/n;
    const P=vals.map((v,i)=>[(i+0.5)*cw, _dvH-(v/max)*_dvH]);
    let d='M '+P[0][0].toFixed(1)+' '+P[0][1].toFixed(1);
    for(let i=0;i<n-1;i++){
      const p0=i>0?P[i-1]:P[0], p1=P[i], p2=P[i+1], p3=(i+2<n)?P[i+2]:P[n-1];
      const c1=[p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6];
      const c2=[p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6];
      d+=' C '+c1[0].toFixed(1)+' '+c1[1].toFixed(1)+', '+c2[0].toFixed(1)+' '+c2[1].toFixed(1)
        +', '+p2[0].toFixed(1)+' '+p2[1].toFixed(1);
    }
    return d;
  };
  const _dvPath=_dvCurve(_dvDays.map(d=>d.pax), _dvMax);
  const _dvWD=['SUN','MON','TUE','WED','THU','FRI','SAT'];
  const _dvSlim=_dvRange>7;
  /* §dashTdy · แยก "ช่องสุดท้าย" ออกจาก "วันนี้" ให้ขาดกัน
     ช่วงของกราฟจบที่วันที่เลือกอยู่ (ทั้งหน้า Dashboard เดินตามวันที่เลือก)
     ของเดิมติดป้าย TODAY ให้ช่องสุดท้ายเสมอ · พอกดไปพรุ่งนี้ พรุ่งนี้ก็ขึ้น TODAY
     ตอนนี้: แผ่นมิ้นต์ = วันที่เลือก · ป้าย TODAY = วันนี้จริงเท่านั้น
     เลือกวันอื่นแล้ววันนี้ยังอยู่ในช่วง จะเห็นทั้งสองอันแยกกันชัด */
  const _dvCols=_dvDays.map((d,i)=>{
    const sel=(i===_dvDays.length-1);        // วันที่เลือกอยู่ · ปลายช่วงเสมอ
    const tdy=(d.ds===TODAY_STR);            // วันนี้จริง ๆ ตามนาฬิกาเครื่อง
    const h=(d.pax/_dvMax*100);
    const lbl=_dvSlim ? (sel || tdy || i%5===0) : true;
    return `<div class="dv-bdcol${sel?' now':''}${(tdy&&!sel)?' tdy':''}">`
      +`<span class="dv-bdv">${_dvSlim&&!sel&&!tdy?'':d.pax}</span>`
      +`<span class="dv-bdbar"><i style="height:${h.toFixed(1)}%"></i></span>`
      +`<span class="dv-bddw">${lbl?_dvWD[d.dt.getDay()]:'&nbsp;'}</span>`
      +`<span class="dv-bddd">${lbl?d.dt.getDate():'&nbsp;'}</span>`
      +`<span class="dv-bdbk">${_dvSlim?'&nbsp;':(d.bk+' bk')}</span>`
      +(tdy?'<span class="dv-bdtd">TODAY</span>'
           :(sel?'<span class="dv-bdtd sel">'+laT('เลือกอยู่')+'</span>':''))
      +`</div>`;
  }).join('');
  const _dvSeg=(n,lbl)=>`<b class="${_dvRange===n?'on':''}" onclick="dashBkDaySetRange(${n})">${lbl}</b>`;
  const ai=`<div class="dv-bd">
    <div class="dv-bdhd"><span class="dv-bdt">Bookings / day</span>
      <span class="dv-bdseg">${_dvSeg(7,laT('7 วัน'))}${_dvSeg(30,laT('30 วัน'))}</span>
      <span class="dv-bdup ${_dvDelta>=0?'up':'dn'}">${_dvDelta>=0?'&#8599;':'&#8600;'} ${_dvDelta===0?'flat':(_dvDelta>0?'+':'−')+_dvPct+'%'}</span></div>
    <div class="dv-bdchart">
      <svg viewBox="0 0 ${_dvW} ${_dvH}" preserveAspectRatio="none">
        <path d="${_dvPath}" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${_dvPath}" fill="none" stroke="#0B4C3A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".95"/>
      </svg>
      <div class="dv-bdcols">${_dvCols}</div>
    </div>
    <div class="dv-bdfoot">
      <div class="s"><b>${_dvAvg}</b><i>${laTp('เฉลี่ย {0} วัน', _dvRange)}</i><u>${laT('pax / วัน')}</u></div><div class="sep"></div>
      <div class="s"><b>${_dvTdy.pax}</b><i>${_dsLbl}</i><u>${_dvTdy.bk} bk</u></div><div class="sep"></div>
      <div class="s"><b class="dim">${_dvPrevAvg}</b><i>${laTp('{0} วันก่อนหน้า', _dvRange)}</i><u>vs prev</u></div>
    </div>
  </div>`;



  /* §dashLeft · 4 การ์ดเดิมมี 3 ใบที่บอกเรื่องเดียวกัน (ท่า · ลำ · %fill · ที่ว่าง)
     เหลือ 3 ใบที่ไม่ซ้ำกันเลย แล้วเอา Booking board เข้ามาแทนที่ Today's headline
     — การ์ดนั้นเขียนเสร็จอยู่ในไฟล์ตั้งนานแล้วแต่ไม่เคยถูกเรียกใช้สักที่
     Today's headline ถูกตัดทิ้ง: แถบเขียวไล่สีไม่มีข้อมูลอะไรเลย ส่วนตัวเลขที่เหลือ
     ซ้ำกับสองการ์ดข้างบนทั้งหมด */
  /* §dashV3 · หน้านี้ถูกจัดใหม่ทั้งหน้า — ดูบันทึกที่ DV_HEAD ด้านล่าง
     การ์ดที่ถูกตัดทิ้ง: Booking board (ย้ายไปเป็นชิป "ต้องจัดการ" บนแถบหัว
     พร้อมป๊อปโอเวอร์ ข้อมูลชุดเดิมทุกบรรทัด) · Departures 48h (ซ้ำกับปฏิทิน
     Seats available ที่บอกเรื่องเดียวกันแต่เห็นทั้งเดือน) · แถบ Today/Week
     (แถบหัวมีปุ่มเลื่อนวันกับ TODAY อยู่แล้ว) · การ์ดวันที่ (ย้ายขึ้นแถบหัว) */
  const _bkTdy=_bkForDay(_ds);
  const leftCol=`<div class="dv-col">`
    +todoCard.replace('<!--\u00a7dashLeft:boatlist-->', boatListSlot)
              .replace('<!--\u00a7dashLeft:boatmore-->', boatMoreSlot)
    +_dashLiveB2CHtml(dx,F)
    +`</div>`;
  const rightCol=`<div class="dv-col">${ai}${_dashLiveB2BHtml(dx,F)}</div>`;
  const midCol=`<div class="dv-col">${_dashSeatCalHtml(dx,F)}${proj}</div>`;

  /* ready = no banner, as legacy (same screens · UI parity 2026-11-23, F3): the green "Server dashboard · HH:MM" strip
     was new. Loading and failed keep theirs: they say the numbers on screen are not the server's yet. */
  const _opsDashNote=!_opsDashApi?'':_opsDashState==='ready'
    ? ''
    : _opsDashState==='failed'
      ? '<div style="padding:6px 16px;background:#FCEBEB;color:#A32D2D;font-size:11px;font-weight:700">Dashboard server data unavailable · local values may be stale</div>'
      : '<div style="padding:6px 16px;background:#FFF4D6;color:#8A5A00;font-size:11px;font-weight:700">Loading current Dashboard data from server…</div>';
  wrap.innerHTML = DV_CSS
    + `<div class="dv-fr">`
    +   _dvHead(_ds, todayDt, {pax:totBooked, fill:fillPct, free:totFree, bk:_bkTdy.bk})
    +   _opsDashNote
    +   `<div class="dv-grid">${leftCol}${midCol}${rightCol}</div>`
    + `</div>`;
}

/* ══ §dashV3 · แถบหัวหน้า Dashboard ═══════════════════════════════════════
   เอาการ์ด "วันที่" เดิมขึ้นมาไว้บนแถบ แล้วเติมตัวเลขที่ต้องรู้ทันทีที่เปิดหน้า
   ตัวเลขบนแถบนี้เป็นคนละเรื่องกัน จึงเขียนป้ายให้ชัดว่าตัวไหนคืออะไร
   "ออกวันนี้" = ที่นั่งที่เดินทางวันนี้ · "จองเข้า" = ใบที่เปิดวันนี้ */
function _dvHead(ds, dt, k){
  /* §dashTdy2 · ฟังก์ชันนี้อยู่นอก renderDash · ใช้ตัวช่วยข้างในไม่ได้ ประกาศเอง */
  const TH_MON_H=laMonAbbr();        /* §i18n · ตารางเดียวกับข้างบน */
  const WD_L=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MO_L=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  const isTdy = ds===TODAY_STR;
  const d=_dashBoardData();
  const todo=(d.pend||0)+(d.wx||0)+(d.cxl||0);
  const _row=(t,sub,n,go,mn)=>`<div class="dv-pr" onclick="${go}">`
    +`<span class="t">${t}<i>${sub}</i></span>`
    +`<span><span class="n">${n}</span>${mn?`<span class="mn">${mn}</span>`:''}</span></div>`;
  const pop=`<div class="dv-pop" id="dv-pop">
      <div class="ph">&#9888; ต้องจัดการ · ${todo} เรื่อง</div>
      ${_row('รออนุมัติ','over-cap · discount · FOC',d.pend,'dashGoApprovals()')}
      ${_row('ทริป cancel (weather)','รอ resolve',d.wx,"dashGoBytrip('"+d.wxDate+"')")}
      ${_row('ยกเลิกวันนี้','booking ที่ถูกยกเลิก',d.cxl,'dashGoCancels()')}
      <div class="ph" style="margin:10px 0 8px;color:#A8BAD8">ค้างสะสม · ไม่ใช่งานวันนี้</div>
      ${_row('ยังไม่ได้วางบิล','เลย cutoff · '+d.unAg+' เจ้า',(d.unN||0).toLocaleString(),'dashGoAccounting()',_dashMoneyShort(d.unB))}
      ${_row('เอเย่นต์เครดิตเกิน',(d.crL||[]).slice(0,2).map(x=>x.n).join(' · ')||'ไม่มี',d.crN,'dashGoAgents()',_dashMoneyShort(d.crB))}
    </div>`;
  return `<div class="dv-hd"><div class="dv-hdtop">
    <button class="dv-arw" onclick="dashDateShift(-1)" title="${laT('วันก่อนหน้า')}">&lsaquo;</button>
    <span class="dv-dnum">${dt.getDate()}</span>
    <span class="dv-dgrp"><span class="dv-dwk">${WD_L[dt.getDay()]}</span>
      <span class="dv-dmo">${MO_L[dt.getMonth()]} ${dt.getFullYear()}
        <input type="date" value="${ds}" onchange="setDashDate(this.value)"></span></span>
    <button class="dv-arw" onclick="dashDateShift(1)" title="${laT('วันถัดไป')}">&rsaquo;</button>
    ${isTdy?'':`<button class="dv-today" onclick="resetDashDate()">TODAY</button>`}
    <span class="dv-brand">LOVE ANDAMAN</span>
    <span class="dv-kpi">
      <span class="dv-chip">${isTdy?laT('ออกวันนี้'):laT('ออก')+' '+dt.getDate()+' '+TH_MON_H[dt.getMonth()]} <b>${k.pax}</b> pax</span>
      <span class="dv-chip ok">fill <b>${k.fill}%</b></span>
      <span class="dv-chip">${laT('ว่าง')} <b>${k.free}</b></span>
      <span class="dv-chip">${laT('จองเข้า')} <b>${k.bk}</b> ${laT('ใบ')}</span>
      ${todo>0?`<span class="dv-chip warn" onclick="dashTodoToggle()">&#9888; ${laT('ต้องจัดการ')} <b>${todo}</b> &rsaquo;</span>`
              :`<span class="dv-chip ok">&#10003; ${isTdy?laT('วันนี้เคลียร์'):laT('เคลียร์แล้ว')}</span>`}
    </span>
    ${todo>0?pop:''}
  </div></div>`;
}

// ══════════════════════════════════════
// CALENDAR (redesigned — Fleet Insights style + per-route averages)
// ══════════════════════════════════════
let calYear=TODAY.getFullYear(),calMonth=TODAY.getMonth(),calPier='all';
const WDS=['SUN','MON','TUE','WED','THU','FRI','SAT'];
const MONTHS_TH=['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
const MONTHS_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_TH_SHORT=laMonAbbrTH();

function setCalPier(v){ calPier=v; renderCal(); }
function setCalAvgMode(m){ window._calAvgMode=m; renderCal(); }
function setCalViewMode(m){ window._calViewMode=m; localStorage.setItem('_cal_view_mode',m); renderCal(); }
function changeMonth(d){calMonth+=d;if(calMonth>11){calMonth=0;calYear++;}if(calMonth<0){calMonth=11;calYear--;}renderCal();}

// ── Matrix: hidden routes (per-user, persisted) ──
function _calGetHiddenRoutes(){
  try {
    const raw = localStorage.getItem('_cal_hidden_routes');
    return new Set(raw ? JSON.parse(raw) : []);
  } catch(e){ return new Set(); }
}
function _calSaveHiddenRoutes(set){
  try { localStorage.setItem('_cal_hidden_routes', JSON.stringify([...set])); } catch(e){}
}
function calHideRoute(rId){
  const s = _calGetHiddenRoutes();
  s.add(rId);
  _calSaveHiddenRoutes(s);
  renderCal();
}
function calUnhideRoute(rId){
  const s = _calGetHiddenRoutes();
  s.delete(rId);
  _calSaveHiddenRoutes(s);
  renderCal();
}
function calShowAllRoutes(){
  _calSaveHiddenRoutes(new Set());
  renderCal();
}
function calToggleHidePanel(){
  window._calShowHidePanel = !window._calShowHidePanel;
  renderCal();
}

/* ══ §calSets (2026-10-07) · ชุดเส้นทางที่บันทึกไว้ · ตั้งชื่อได้ กดแล้วปฏิทินโชว์เฉพาะเส้นทางในชุด ══
   ใช้คู่กับมุมมอง Routes เพื่อแคปส่งต่อ (เช่น ชุด "Similan" / "Phi Phi")
   ที่เก็บ · คีย์ scalar บนสุดของ blob เป็นสตริง JSON  [{id,name,routes:[routeId]}]
     เดินทางเป็น {op:'meta'} ลง app_meta catch-all แบบเดียวกับ cal_route_names / da_template
     ไม่มีตาราง ไม่มี migration ไม่แตะ field_mapping · ชุดเป็นของทั้งทีม
   การ "ใช้ชุด" แค่เขียนรายการซ่อนเส้นทางของเครื่องนั้น (_cal_hidden_routes) · ไม่แตะข้อมูลอื่น
   ชุดไหน active ดูจากเส้นทางที่โชว์อยู่ตรงกับชุดพอดี · ไม่เก็บ state แยก จึงไม่มีวันค้างผิด */
let CAL_ROUTE_SETS=[];
(function(){ try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); const v=d.cal_route_sets;
  const a=(typeof v==='string')?JSON.parse(v):v; if(Array.isArray(a)) CAL_ROUTE_SETS=a; }catch(e){} })();
function _calSetsPersist(){
  try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); d.cal_route_sets=JSON.stringify(CAL_ROUTE_SETS); localStorage.setItem('loveandaman_v2', JSON.stringify(d)); }
  catch(e){ console.warn('[calSets] persist failed', e); }
}
function _calSetPool(){ return ROUTES.filter(rt=>!laIsLandRoute(rt)); }
function _calSetActiveId(){
  if(calPier!=='all') return '';
  const h=_calGetHiddenRoutes(), pool=_calSetPool(), ok=new Set(pool.map(r=>r.id));
  const vis=pool.filter(rt=>!h.has(rt.id)).map(rt=>rt.id).sort().join('|');
  const m=(CAL_ROUTE_SETS||[]).find(x=>(x.routes||[]).filter(i=>ok.has(i)).sort().join('|')===vis);
  return m?m.id:'';
}
function calSetApply(id){
  const st=(CAL_ROUTE_SETS||[]).find(x=>x.id===id); if(!st) return;
  const keep=new Set(st.routes||[]);
  _calSaveHiddenRoutes(new Set(_calSetPool().filter(rt=>!keep.has(rt.id)).map(rt=>rt.id)));
  calPier='all';
  renderCal();
}
/* §calHidePast (2026-10-07) · มุมมอง Routes · ซ่อนวันที่ผ่านมาแล้ว (ค่าเริ่มต้น = ซ่อน) · จำต่อเครื่อง
   มีผลเฉพาะเดือนปัจจุบัน · เดือนที่ผ่านไปแล้วทั้งเดือนโชว์ตามปกติ ไม่งั้นหน้าจะว่างเปล่า */
function _calRoutesHidePast(){ try{ return localStorage.getItem('_cal_routes_hide_past')!=='0'; }catch(e){ return true; } }
function calRoutesTogglePast(){ try{ localStorage.setItem('_cal_routes_hide_past', _calRoutesHidePast()?'0':'1'); }catch(e){} renderCal(); }
function calSetAll(){ calPier='all'; _calSaveHiddenRoutes(new Set()); renderCal(); }
/* §calSetModal (2026-10-07) · กล่องบันทึก/ลบชุดเป็นของแอปเอง แทน prompt()/confirm() ของเบราว์เซอร์
   แขวนไว้ที่ document.body ไม่ใช่ใน #cal-wrap · renderCal เขียน innerHTML ของ cal-wrap ใหม่ทุกครั้ง กล่องจะหายกลางคัน
   ปุ่มลัด Enter/Esc ผูกกับกล่องนี้เท่านั้น ไม่ได้ผูก keydown ระดับหน้า */
function _calSetEsc(x){ return String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function calSetModalClose(){ const el=document.getElementById('calset-modal'); if(el) el.remove(); window._calSetPending=null; }
function _calSetModalOpen(inner, onEnter){
  calSetModalClose();
  const el=document.createElement('div');
  el.id='calset-modal';
  el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true');
  el.style.cssText='position:fixed;inset:0;z-index:4000;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;background:rgba(10,18,48,.56);font-family:\'DM Sans\',\'IBM Plex Sans Thai\',sans-serif';
  el.innerHTML='<div style="width:460px;max-width:100%;background:#fff;border-radius:16px;box-shadow:0 24px 70px rgba(2,10,30,.45);overflow:hidden;color:#000F4C">'+inner+'</div>';
  el.addEventListener('mousedown', function(e){ if(e.target===el) calSetModalClose(); });
  el.addEventListener('keydown', function(e){
    if(e.key==='Escape'){ e.preventDefault(); calSetModalClose(); }
    else if(e.key==='Enter' && typeof onEnter==='function' && e.target && e.target.tagName==='INPUT'){ e.preventDefault(); onEnter(); }
  });
  document.body.appendChild(el);
  return el;
}
function _calSetBtnCss(kind){
  const base='border-radius:10px;padding:0 18px;height:40px;font:600 13.5px \'DM Sans\',sans-serif;cursor:pointer;';
  if(kind==='pri') return base+'border:1px solid #16265C;background:#16265C;color:#fff';
  if(kind==='del') return base+'border:1px solid #B3261E;background:#B3261E;color:#fff';
  return base+'border:1px solid #D9D9D2;background:#fff;color:#3D3D38';
}
function calSetSave(){
  const h=_calGetHiddenRoutes();
  const rts=_calSetPool().filter(rt=>(calPier==='all'||rt.pier===calPier) && !h.has(rt.id));
  if(!rts.length){ alert('No routes are showing. Turn on at least one route first.'); return; }
  const nm=(r)=>((CAL_ROUTE_NAMES[r.id]||'').trim()) || r.name || '';
  const chips=rts.map(r=>'<span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px 4px 8px;border-radius:8px;background:#F4F4F0;font-size:12.5px;font-weight:500;color:#000F4C">'
    +'<i style="width:8px;height:8px;border-radius:2px;flex:none;background:'+_calVivid(r.color)+'"></i>'+_calSetEsc(nm(r))+'</span>').join('');
  const el=_calSetModalOpen(
    '<div style="padding:20px 22px 0">'
    +'<div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#5F5F58;font-weight:700">Calendar · Saved sets</div>'
    +'<div style="margin-top:3px;font-size:21px;font-weight:700;letter-spacing:-.01em">Save route set</div>'
    +'<label for="calset-name" style="display:block;margin-top:16px;font-size:12.5px;font-weight:600;color:#3D3D38">Set name</label>'
    +'<input id="calset-name" type="text" maxlength="40" autocomplete="off" placeholder="e.g. Similan" oninput="calSetNameCheck()" '
    +'style="display:block;width:100%;box-sizing:border-box;margin-top:6px;height:44px;padding:0 13px;border:1.5px solid #C9CCD6;border-radius:10px;font:500 15px \'DM Sans\',\'IBM Plex Sans Thai\',sans-serif;color:#000F4C;outline-color:#16265C">'
    +'<div id="calset-hint" style="min-height:18px;margin-top:6px;font-size:12px;color:#5F5F58">Up to 40 characters. The name shows in the screenshot header.</div>'
    +'<div style="margin-top:12px;font-size:12.5px;font-weight:600;color:#3D3D38">'+rts.length+(rts.length===1?' route':' routes')+' in this set</div>'
    +'<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;max-height:168px;overflow:auto">'+chips+'</div>'
    +'</div>'
    +'<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:20px;padding:14px 22px;background:#F7F7F5;border-top:1px solid #E2E2DC">'
    +'<span style="font-size:11.5px;color:#5F5F58">Shared with the whole team</span>'
    +'<span style="display:flex;gap:8px"><button type="button" onclick="calSetModalClose()" style="'+_calSetBtnCss()+'">Cancel</button>'
    +'<button type="button" id="calset-ok" onclick="calSetSaveCommit()" style="'+_calSetBtnCss('pri')+'">Save set</button></span>'
    +'</div>', calSetSaveCommit);
  /* ⚠ ต้องตั้งหลังเปิดกล่อง · _calSetModalOpen เรียก calSetModalClose ก่อนซึ่งล้าง _calSetPending
     (รอบแรกตั้งไว้ก่อนเปิด → โดนล้าง → กด Save แล้วกล่องปิดเฉย ๆ ไม่ได้บันทึก) */
  window._calSetPending=rts.map(rt=>rt.id);
  const inp=el.querySelector('#calset-name'); if(inp) inp.focus();
}
function _calSetByName(name){ const k=String(name||'').trim().toLowerCase(); return k ? (CAL_ROUTE_SETS||[]).find(x=>String(x.name||'').trim().toLowerCase()===k) : null; }
function calSetNameCheck(){
  const inp=document.getElementById('calset-name'), hint=document.getElementById('calset-hint'), ok=document.getElementById('calset-ok');
  if(!inp||!hint) return;
  const ex=_calSetByName(inp.value);
  inp.style.borderColor='#C9CCD6';
  if(ex){ hint.style.color='#8A4B00'; hint.textContent='A set with this name already exists. Saving will replace it.'; if(ok) ok.textContent='Replace set'; }
  else { hint.style.color='#5F5F58'; hint.textContent='Up to 40 characters. The name shows in the screenshot header.'; if(ok) ok.textContent='Save set'; }
}
function calSetSaveCommit(){
  const inp=document.getElementById('calset-name'), hint=document.getElementById('calset-hint');
  const ids=window._calSetPending;
  if(!inp || !Array.isArray(ids) || !ids.length){ calSetModalClose(); return; }
  const name=String(inp.value||'').trim().slice(0,40);
  if(!name){ inp.style.borderColor='#B3261E'; if(hint){ hint.style.color='#B3261E'; hint.textContent='Enter a name for this set.'; } inp.focus(); return; }
  let st=_calSetByName(name);
  if(st){ st.routes=ids.slice(); st.name=name; }
  else { st={id:'cs'+Date.now().toString(36), name:name, routes:ids.slice()}; CAL_ROUTE_SETS.push(st); }
  _calSetsPersist();
  calSetModalClose();
  calSetApply(st.id);
}
function calSetDelete(id){
  const st=(CAL_ROUTE_SETS||[]).find(x=>x.id===id); if(!st) return;
  const n=(st.routes||[]).length;
  const el=_calSetModalOpen(
    '<div style="padding:20px 22px 0">'
    +'<div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#5F5F58;font-weight:700">Calendar · Saved sets</div>'
    +'<div style="margin-top:3px;font-size:21px;font-weight:700;letter-spacing:-.01em">Delete &ldquo;'+_calSetEsc(st.name)+'&rdquo;?</div>'
    +'<div style="margin-top:10px;font-size:13.5px;line-height:1.5;color:#3D3D38">This set ('+n+(n===1?' route':' routes')+') is removed for everyone on the team. The routes and their bookings are not affected.</div>'
    +'</div>'
    +'<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px;padding:14px 22px;background:#F7F7F5;border-top:1px solid #E2E2DC">'
    +'<button type="button" id="calset-cancel" onclick="calSetModalClose()" style="'+_calSetBtnCss()+'">Cancel</button>'
    +'<button type="button" onclick="calSetDeleteCommit(\''+st.id+'\')" style="'+_calSetBtnCss('del')+'">Delete set</button>'
    +'</div>', null);
  const c=el.querySelector('#calset-cancel'); if(c) c.focus();
}
function calSetDeleteCommit(id){
  CAL_ROUTE_SETS=(CAL_ROUTE_SETS||[]).filter(x=>x.id!==id);
  _calSetsPersist();
  calSetModalClose();
  renderCal();
}

// §cal2b · ชื่อโปรแกรมที่จะโชว์ในปฏิทิน · ตั้งเองได้ต่อเส้นทาง
//   เก็บเป็น JSON string ใน blob (cal_route_names · sync app_meta)
//   แยกชุดจาก da_route_names เพราะช่องปฏิทินแคบกว่าข้อความ LINE คนละเงื่อนไข
let CAL_ROUTE_NAMES={};
(function(){ try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); const v=d.cal_route_names;
  if(typeof v==='string'){ CAL_ROUTE_NAMES=JSON.parse(v)||{}; } else if(v && typeof v==='object'){ CAL_ROUTE_NAMES=v; } }catch(e){} })();
// ชื่อที่ตั้งเอง → รายการย่อเดิม → ชื่อเต็ม
function _calName(r){ return (r && ((CAL_ROUTE_NAMES[r.id]||'').trim())) || _calShortName((r&&r.name)||''); }
function calEditRouteName(rid){
  const r=(typeof getRoute==='function')?getRoute(rid):null; if(!r) return;
  const v=prompt('Calendar label\nRoute: '+r.name+'\n(leave blank to use the default short name)', CAL_ROUTE_NAMES[rid]||'');
  if(v===null) return;
  const nv=v.trim();
  if(nv) CAL_ROUTE_NAMES[rid]=nv; else delete CAL_ROUTE_NAMES[rid];
  try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); d.cal_route_names=JSON.stringify(CAL_ROUTE_NAMES); localStorage.setItem('loveandaman_v2', JSON.stringify(d)); }catch(e){}
  if(typeof renderCal==='function') renderCal();
}

// Helpers shared by renderCal
function _calShortName(name){
  return name
    .replace('Early Tratato Similan Islands','E.Tratato Similan')
    .replace('Early Tiger Similan Islands','Early Tiger')
    .replace('Similan Islands - PG','Similan PG')
    .replace('Similan Islands by Catamaran','Similan by Cat')
    .replace('Similan Islands by Speedboat','Similan by Spd')
    .replace('Surin Islands by Speedboat','Surin Spd')
    .replace('Early OTA Phi Phi Bamboo','E.OTA Phi Phi')
    .replace('Early SY Phi Phi Bamboo','E.SY Phi Phi')
    .replace('Phi Phi Bamboo - FS','Phi Phi FS')
    .replace('Phi Phi Bamboo by Speedboat','Phi Phi Spd')
    .replace('Early Krabi + Phang Nga','E.Krabi+PgNga')
    .replace('Whale Shark Phi Phi Maiton Sunset','Whale Shark');
}
function _calPierClosed(pier, ds){
  const _pRts=ROUTES.filter(rt=>rt.pier===pier);
  return _pRts.length>0 && _pRts.every(rt=>{
    const _s=getDayStatus(rt,ds);
    return _s && _s.type==='closed';
  });
}
function _calTripsFor(ds, pier){
  // Returns valid trips only · skip if Program is closed (boat cannot operate when program is off-season)
  const dayOps=TRIPS[ds]||{};
  const raw=[];
  Object.entries(dayOps).forEach(([bid,op])=>{
    if(!op.route) return;
    const r=getRoute(op.route); if(!r) return;
    if(pier && r.pier!==pier) return;
    const b=getBoat(bid); if(!b) return;
    /* ══ §calDown · เดิม return ทิ้งทั้งวันเมื่อเรือไม่พร้อม ═════════════════════════
       ผลคือวันนั้นไม่มี chip ไม่มีที่นั่ง และไม่ถูกนับใน Trips this month / Seats free
       ทีมขายเปิดปฏิทินแล้วเห็นว่า "ไม่มีเที่ยว" ทั้งที่ความจริงคือ
       มีโปรแกรมวางไว้ แต่เรือยังไม่พร้อมและยังไม่มีใครเปลี่ยนลำ

       วัดจริงตอนเจอ: 240 วัน-ลำ ตั้งแต่ ก.ย. เป็นต้นไปหายจากปฏิทินแบบนี้
       Zeus ลำเดียว 213 วัน (ต.ค. 69 – พ.ค. 70) เพราะถูกตั้ง fixing แบบไม่มีวันจบ
       Aluminous2 อีก 26 วัน (24 วันคือ Whale Shark ทั้งเดือน ก.ย.)

       มีทางกู้อยู่ในบล็อกถัดไป แต่ทำงานเฉพาะวันที่มีใบจองจริงแล้วเท่านั้น
       วันที่ยังไม่มีใครจอง (ซึ่งคือวันที่ต้องรีบขาย) จึงไม่มีอะไรให้กู้

       เปลี่ยนเป็นติดธง boatDown แล้วให้ chip ขึ้นป้ายเตือน · ที่นั่งยังนับตามจริง
       เพราะที่นั่งมีอยู่จริง แค่ต้องเปลี่ยนลำก่อนถึงวันเดินทาง */
    const _bst=getCurStatus(b,ds).s;
    const _down=(_bst!=='available');
    // Program closed on this date → trip is stale/invalid · do not display
    const _rds=getDayStatus(r,ds);
    if(_rds && _rds.type==='closed') return;
    raw.push({r,b,op,down:_down,downSt:_bst});
  });
  // ⚠ Also include routes that have ACTUAL sales bookings this day but no Boat-Op boat in raw
  //   (boat only on bk.ops.boatId, or its assigned boat got flagged unavailable after running) — use the boat the guests ride for capacity.
  {
    const _rawRoutes=new Set(raw.map(x=>x.r.id));
    const _rawBoats=new Set(raw.map(x=>x.b.id));
    (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(bk=>{
      if(['cancelled','rejected','cancelled_weather'].includes(bk.status)) return;
      if(bk.schemaVer!==2 || !Array.isArray(bk.trips)) return;
      bk.trips.forEach(t=>{
        if((t.date||'')!==ds || t.bookingMode==='charter') return;
        const rid=t.routeId; if(!rid || _rawRoutes.has(rid)) return;
        const r=getRoute(rid); if(!r) return;
        if(pier && r.pier!==pier) return;
        const _rds=getDayStatus(r,ds); if(_rds && _rds.type==='closed') return;
        const abid=bk.ops&&bk.ops.boatId; const ab=abid?getBoat(abid):null;
        if(!ab || _rawBoats.has(ab.id)) return;   // need the actual boat (for capacity) and not already used
        raw.push({r, b:ab, op:{route:rid, booked:0}, down:false, downSt:''});
        _rawRoutes.add(rid); _rawBoats.add(ab.id);
      });
    });
  }
  // Seats consumed by actual sales bookings (SB_BOOKINGS) · allocate route total across its seat boats
  // (was b.cap - op.booked · ops counter only · did NOT reflect bookings → matrix never decremented)
  const remain={};
  raw.forEach(x=>{ if(remain[x.r.id]===undefined) remain[x.r.id]=(typeof getSeatsConsumed==='function')?getSeatsConsumed(x.r.id,ds):0; });
  // Charter boats this day (from the booking's charterBoatId · even if Boat-Op doesn't flag the boat) → key route|boat → charter pax.
  //   Such a boat is taken WHOLE by the charter: excluded from the seat pool (0 free) + labelled Charter · its pax NOT counted in seat consumption.
  const _chtrBoat={};
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(bk=>{
    if(['cancelled','rejected','cancelled_weather'].includes(bk.status)) return;
    if(bk.schemaVer!==2 || !Array.isArray(bk.trips)) return;
    bk.trips.forEach(t=>{ if((t.date||'')!==ds || t.bookingMode!=='charter') return;
      const _sp=(typeof bkBoatSplits==='function')?bkBoatSplits(bk,ds):null;
      if(_sp){ _sp.forEach(x=>{ if(!x||!x.boatId) return; const k=t.routeId+'|'+x.boatId; _chtrBoat[k]=(_chtrBoat[k]||0)+bkPaxSum(bkSplitPax(x)); }); return; }   // §boatSplit
      const bid=t.charterBoatId||(bk.ops&&bk.ops.boatId); if(!bid) return; const k=t.routeId+'|'+bid; _chtrBoat[k]=(_chtrBoat[k]||0)+((typeof getTripPaxTotal==='function')?getTripPaxTotal(t):0); });
  });
  const out=[];
  raw.forEach(x=>{
    /* §calCap (2026-11-18) · ความจุของวันนั้น (หน้า 💺 ที่นั่ง / ปรับรายวัน) เหมือน Daily Availability · เดิมใช้ b.cap พื้นฐาน
       วัดจริง 30 วัน · ไม่ตรงกัน 30 จุด เช่น 19 พ.ย. Aluminous2 = 57 แต่ปฏิทินคิด 44 → ว่าง 0 แทน 13 */
    const cap=(typeof laCapOn==='function')?laCapOn(x.b, ds):x.b.cap, op=x.op;
    const _ck=x.r.id+'|'+x.b.id;
    const isCharter = op.type==='charter' || op.charterBookingId || (_chtrBoat[_ck]!==undefined);
    let booked, free;
    if(isCharter){ booked = (_chtrBoat[_ck]!==undefined) ? _chtrBoat[_ck] : (op.booked||0); free = 0; }   // whole boat chartered → 0 sellable seats
    else { const take=Math.min(cap, Math.max(0, remain[x.r.id]||0)); remain[x.r.id]=(remain[x.r.id]||0)-take; booked=take; free=Math.max(0, cap-booked); }
    const weatherClosed=(typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(x.r.id, ds));
    out.push({r:x.r,b:x.b,op,free,cap,booked,locked:0,isCharter,routeClosed:false,weatherClosed,
              boatDown:!!x.down, boatDownSt:x.downSt||'', boatName:x.b.name||x.b.id});   /* §calDown */
  });
  // §lkAvail · ที่นั่งที่ล็อกไว้ยังขายไม่ได้ · หักออกจากที่ว่าง
  //   หักเฉพาะส่วนที่ยังกันอยู่ · ส่วนที่ถูกดึงไปขายแล้วอยู่ใน seatsConsumed แล้ว
  //   เกลี่ยลงเรือของเส้นทางนั้นทีละลำ (เรือเหมาลำไม่มีที่ขายอยู่แล้ว ข้ามไป)
  try{
    if(typeof bookingV2LockedTotal==='function'){
      const _lkNeed={};
      out.forEach(o=>{ if(!o.isCharter && _lkNeed[o.r.id]===undefined) _lkNeed[o.r.id]=bookingV2LockedTotal(o.r.id, ds); });
      out.forEach(o=>{
        if(o.isCharter) return;
        const need=_lkNeed[o.r.id]||0; if(need<=0) return;
        const take=Math.min(o.free, need);
        o.free-=take; o.locked=take; _lkNeed[o.r.id]=need-take;
      });
    }
  }catch(e){ console.warn('[cal] lock deduction failed', e); }
  return out;
}
function showCalDay(ds){ window._calSel=ds; renderCal(); }

// ═══ §cal2 · ตัวช่วยของปฏิทินโฉมใหม่ ═══════════════════════════════════
// สีจากสีประจำเส้นทาง · จาง ๆ ไว้เป็นพื้น · หรี่ลงไว้เป็นตัวอักษรบนพื้นจาง
/* §hx00 · ช่องสีที่เป็น 00 เคยกลายเป็น 136 (เจอ 1 ต.ค. ตอนไล่เรื่องสีไม่ชัด)
   parseInt('00',16) ได้ 0 ซึ่งเป็น falsy · ตัว || เลยเด้งไปใช้ค่าสำรอง 136
   ผลคือสีที่มีช่อง 00 ถูกอ่านผิดทั้งหมด #ffff00 กลายเป็น #ffff88
   #9900e1 กลายเป็น #9988e1 · กระทบทุกตัวที่ต่อยอดจากนี่ (_calDk _calRgba
   _calVivid laInk) และสีแบบนี้เป็นสีที่คนเลือกบ่อยที่สุด
   เช็คว่าแปลงเป็นตัวเลขได้ไหมแทนการเช็คว่าจริงหรือเท็จ                     */
function _calHx(c){ c=String(c||'#888').replace('#',''); if(c.length===3) c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2];
  const p=i=>{ const v=parseInt(c.slice(i,i+2),16); return Number.isFinite(v)?v:136; };
  return [p(0),p(2),p(4)]; }
function _calRgba(c,a){ const [r,g,b]=_calHx(c); return 'rgba('+r+','+g+','+b+','+a+')'; }
// §calHead/§fit · ความสูงของกระดานเคยเดาด้วย calc(100vh - 168px) · แถบบนสูงเท่าไรจริง ๆ ไม่มีใครรู้
//   เดาต่ำไปกระดานล้นจอ เดาสูงไปเหลือที่ว่างข้างล่างแล้วกลับมาต้องเลื่อนอยู่ดี
//   วัดจากตำแหน่งจริงของตัวเองแทน · ถูกทุกความสูงหน้าจอและทุกความสูงแถบบน
function _calFitPage(){
  try{
    const el=document.querySelector('.cal2-page'); if(!el) return;
    const top=el.getBoundingClientRect().top+(window.scrollY||0);
    el.style.height=Math.max(520, Math.round(window.innerHeight-top-10))+'px';
  }catch(_){}
}
if(!window.__calFitBound){ window.__calFitBound=1; window.addEventListener('resize', function(){ _calFitPage(); }); }
function _calDk(c,k){ const [r,g,b]=_calHx(c); k=(k==null)?0.45:k;
  return 'rgb('+Math.round(r*(1-k))+','+Math.round(g*(1-k))+','+Math.round(b*(1-k))+')'; }
/* ══ §inkOn · สีประจำเจ้าของ เอามาเป็น "สีตัวหนังสือ" ตรง ๆ ไม่ได้ ═══════════
   ผู้ใช้แจ้ง 1 ต.ค. "สีเหลืองมันไม่ชัด" จากเลขที่นั่งในแถวล็อกที่นั่ง
   ซึ่งใช้สีประจำเอเยนต์เป็นสีตัวเลขบนพื้นขาว

   วัดจากข้อมูลจริง: เอเยนต์ที่ตั้งสีเอง 49 เจ้า มี 45 เจ้าที่คอนทราสต์บนพื้นขาว
   ไม่ถึงเกณฑ์อ่านออก (4.5:1) · เจ้าที่ใช้ #ffff00 ได้ 1.07:1 คือแทบมองไม่เห็น
   ไม่ใช่เรื่องของเอเยนต์รายเดียว แต่เป็นวิธีใช้สีที่ผิดตั้งแต่แรก

   _calDk() หรี่ด้วยอัตราตายตัว · สีที่อ่อนมากหรี่เท่าไรก็ยังไม่พอ
   ตัวนี้ไล่หาตัวคูณที่น้อยที่สุดที่ทำให้ถึงเกณฑ์จริง แล้วคูณครั้งเดียว
   คูณทุกช่องด้วยตัวเดียวกัน เฉดสีจึงคงเดิมเป๊ะ แค่เข้มขึ้น
   ไม่ได้แก้สีที่เก็บไว้ของเอเยนต์ · พื้นชิปยังใช้สีจริงเหมือนเดิม          */
function _calLum(r,g,b){
  const f=x=>{ x/=255; return x<=0.03928 ? x/12.92 : Math.pow((x+0.055)/1.055, 2.4); };
  return 0.2126*f(r)+0.7152*f(g)+0.0722*f(b);
}
function _calRatio(a,b){ const x=Math.max(a,b)+0.05, y=Math.min(a,b)+0.05; return x/y; }
var _laInkMemo={};
function laInk(c, bg, target){
  const key=String(c)+'|'+String(bg||'')+'|'+String(target||'');
  if(_laInkMemo[key]) return _laInkMemo[key];
  const [br,bgn,bb]=_calHx(bg||'#ffffff');
  const Lb=_calLum(br,bgn,bb), need=(target==null)?4.5:target;
  const [r0,g0,b0]=_calHx(c);
  let out='rgb(0,0,0)';
  for(let k=100;k>=0;k--){
    const f=k/100, r=Math.round(r0*f), g=Math.round(g0*f), b=Math.round(b0*f);
    if(_calRatio(_calLum(r,g,b), Lb) >= need){ out='rgb('+r+','+g+','+b+')'; break; }
  }
  _laInkMemo[key]=out; return out;
}
/* §calChip · ดันความอิ่มสีขึ้นก่อนเอาไปทาชิป · แปลงเป็น HSL ดัน S แล้วบีบ L เข้าช่วงที่อ่านออก
   ไม่ได้แก้ค่าสีที่เก็บไว้ของเส้นทาง · หน้าอื่นที่ใช้สีเดียวกันจึงไม่ขยับ */
function _calVivid(c, amt){
  let [r,g,b]=_calHx(c).map(x=>x/255);
  const mx=Math.max(r,g,b), mn=Math.min(r,g,b); let h=0, sa=0, l=(mx+mn)/2;
  if(mx!==mn){ const d=mx-mn; sa = l>0.5 ? d/(2-mx-mn) : d/(mx+mn);
    h = mx===r ? ((g-b)/d+(g<b?6:0)) : mx===g ? ((b-r)/d+2) : ((r-g)/d+4); h/=6; }
  /* §calVivid2 · ดันเข้าหาเต็มทีละส่วน ไม่ใช่คูณ · สีที่อิ่มอยู่แล้วจึงแทบไม่ขยับ */
  const k=(amt==null)?0.30:amt;
  sa = sa + (1-sa)*k;
  l = Math.min(0.62, Math.max(0.36, l));
  const q = l<0.5 ? l*(1+sa) : l+sa-l*sa, p = 2*l-q;
  const f=(t)=>{ t=(t+1)%1; if(t<1/6) return p+(q-p)*6*t; if(t<0.5) return q;
                 if(t<2/3) return p+(q-p)*(2/3-t)*6; return p; };
  const to=(x)=>Math.round(x*255).toString(16).padStart(2,'0');
  return '#'+to(f(h+1/3))+to(f(h))+to(f(h-1/3));
}
/* §calChip · ความชอบของคนดู · เก็บในเครื่อง ไม่ใช่ข้อมูลที่ต้องแชร์ */
var CAL_CHIP_SZ={M:{h:20,f:10.5,p:6},L:{h:23,f:12,p:7},XL:{h:26,f:13.5,p:8},XXL:{h:29,f:15,p:9}};
var CAL_CHIP_INK={
  white:{t:'White', bg:'#22C55E', fg:'#FFFFFF', bgf:'#EF4444', fgf:'#FFFFFF'},
  deep :{t:'Deep green', bg:'#4ADE80', fg:'#064E32', bgf:'#FCA5A5', fgf:'#7F1D1D'},
  ink  :{t:'Ink', bg:'#4ADE80', fg:'#0F172A', bgf:'#FCA5A5', fgf:'#0F172A'},
  soft :{t:'Soft', bg:'#DCFCE7', fg:'#15803D', bgf:'#FEE2E2', fgf:'#B91C1C'}};
function calChipCfg(){
  let st='C', sz='L', ik='white';
  try{ st=localStorage.getItem('la_cal_chip')||st;
       sz=localStorage.getItem('la_cal_chipsz')||sz;
       ik=localStorage.getItem('la_cal_chipink')||ik; }catch(_){}
  if(['C','D'].indexOf(st)<0) st='C';
  if(!CAL_CHIP_SZ[sz]) sz='L';
  if(!CAL_CHIP_INK[ik]) ik='white';
  return {st:st, sz:sz, ik:ik};
}
function calChipSet(k,v){ try{ localStorage.setItem(k,v); }catch(_){} window._calChipOpen=true; renderCal(); }
function calChipPop(e){
  window._calChipOpen=!window._calChipOpen;
  const p=document.getElementById('cal-chippop');
  if(p) p.classList.toggle('on', !!window._calChipOpen);
  if(e && e.stopPropagation) e.stopPropagation();
}
if(!window.__calChipBound){ window.__calChipBound=1;
  document.addEventListener('click', function(ev){
    try{ if(!window._calChipOpen) return;
      if(ev.target.closest && ev.target.closest('.calx-cfgw')) return;
      window._calChipOpen=false;
      const p=document.getElementById('cal-chippop'); if(p) p.classList.remove('on');
    }catch(_){}
  });
}
// เวลาออกของเส้นทาง เป็นนาทีจากเที่ยงคืน · ไม่ได้ตั้งเวลาไว้ให้ไปอยู่ท้ายสุด
function _calDepMin(r){
  const t=String(((r&&r.times)||[])[0]||'').trim();
  const m=t.match(/^(\d{1,2}):(\d{2})/);
  return m ? (+m[1]*60 + +m[2]) : 9999;
}
// ── ช่วงวันที่จะแสดง · เก็บเป็นเลขวันที่ · เปลี่ยนเดือนแล้วรีเซ็ตเป็นทั้งเดือน ──
function _calRange(daysInMonth, viewMonth){
  if(window._calRngMonth!==viewMonth){ window._calRngMonth=viewMonth; window._calRngF=1; window._calRngT=daysInMonth; }
  let f=Math.max(1, Math.min(daysInMonth, window._calRngF||1));
  let t=Math.max(1, Math.min(daysInMonth, window._calRngT||daysInMonth));
  if(t<f) t=f;
  window._calRngF=f; window._calRngT=t;
  return {f,t};
}
function calSetRange(which, val){
  const d=+String(val||'').slice(-2); if(!d) return;
  if(which==='f'){ window._calRngF=d; if((window._calRngT||31)<d) window._calRngT=d; }
  else { window._calRngT=d; if((window._calRngF||1)>d) window._calRngF=d; }
  renderCal();
}
// ปุ่มลัด · n=0 คือทั้งเดือน · n>0 นับจากวันนี้ (ถ้าวันนี้ไม่ได้อยู่ในเดือนที่ดู ให้เริ่มวันที่ 1)
function calRangePreset(n){
  const dim=new Date(calYear, calMonth+1, 0).getDate();
  if(!n){ window._calRngF=1; window._calRngT=dim; renderCal(); return; }
  const vm=calYear+'-'+String(calMonth+1).padStart(2,'0');
  const start=(TODAY_STR||'').startsWith(vm) ? +TODAY_STR.slice(-2) : 1;
  window._calRngF=start; window._calRngT=Math.min(dim, start+n-1);
  renderCal();
}
// ── ลิ้นชักรายละเอียดวัน ─────────────────────────────────────────────
function calOpenDay(ds){ window._calSel=ds; window._calDrawer=true; renderCal(); }
/* §calSkin · กดช่องวัน = เลือกวัน · แผงซ้ายอัปเดตให้เอง ไม่ต้องเด้งลิ้นชักทับทุกครั้ง
   รายละเอียดรายลำยังเปิดได้จากปุ่มในแผงซ้าย */
function calSelDay(ds){ window._calSel=ds; window._calDrawer=false; renderCal(); }
function calCloseDay(){ window._calDrawer=false; renderCal(); }

function renderCal(){
  const wrap=document.getElementById('cal-wrap');
  if(!wrap) return;

  // ── Theme ──
  const FOREST='#1F4D2C', LIME='#C8F47C', LIME_SOFT='#E8F5D8', LIME_DARK='#3B6D11';
  const PIER_COL={tublamu:'#185FA5', panwa:'#0F6E56', ranong:'#BA7517', other:'#5B289A'};   // §otherPier
  const PIER_LBL={tublamu:'TL', panwa:'VP', ranong:'RN', other:'OT'};   // §otherPier
  const PIER_NAME={tublamu:'Tub Lamu', panwa:'Visit Panwa', ranong:'Ranong', other:'Other'};   // §otherPier
  const CAL_PIERS=['tublamu','panwa','ranong','other'];   // §otherPier
  const ink={1:'#1A1A1A',2:'#666',3:'#999',4:'#bbb',line:'rgba(0,0,0,.09)',line2:'rgba(0,0,0,.07)'};
  // INVERTED + 5-TIER (2026-07-08): pct = % full (sold). Higher occupancy = greener (selling well); many free = red (aware).
  // Bands: >=80 deep green · >=60 green · >=40 yellow · >=20 orange · <20 red.
  const colorFor=(pct)=>{ if(pct>=80) return FOREST; if(pct>=60) return '#3B6D11'; if(pct>=40) return '#8A6A0B'; if(pct>=20) return '#B4600F'; return '#A32D2D'; };
  const bgFor=(pct)=>{ if(pct>=80) return '#CFE9AC'; if(pct>=60) return LIME_SOFT; if(pct>=40) return '#FAF0C8'; if(pct>=20) return '#FBE1C6'; return '#FBE9E9'; };

  // ── §cal2 · CSS · ใส่ครั้งเดียวตอนวาด (ทั้งก้อนอยู่ใน innerHTML ของ cal-wrap) ──
  const CAL2CSS=`<style>
  .cal2-page{display:flex;flex-direction:column;gap:7px;height:calc(100vh - 150px);min-height:540px}
  .cal2-box{flex:1;min-height:0;background:#fff;border:1px solid ${ink.line2};border-radius:14px;padding:7px;display:flex;flex-direction:column;gap:5px}
  /* §calSkin · กล่องปฏิทินเป็นการ์ดขาวใบเดียว · แผงวันที่อยู่ซ้าย ตารางอยู่ขวา */
  .cal2-box{background:#fff;border:1px solid #F1F5F9;border-radius:20px;padding:0;gap:0;flex-direction:row;
            box-shadow:0 10px 30px -5px rgba(0,0,0,.05),0 3px 10px -2px rgba(0,0,0,.03)}
  .calx-side{width:344px;flex:0 0 auto;padding:18px 20px 18px;border-right:1px solid #F1F5F9;display:flex;flex-direction:column;min-height:0}
  .calx-pane{flex:1;min-width:0;padding:14px 16px 14px;display:flex;flex-direction:column;gap:6px;min-height:0}
  @media(max-width:1180px){.cal2-box{flex-direction:column}.calx-side{width:auto;border-right:0;border-bottom:1px solid #F1F5F9}}
  .calx-sh{display:flex;align-items:center;justify-content:space-between;margin-bottom:13px;flex:none}
  .calx-sh .t{font-size:10.5px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:#94A3B8}
  .calx-now{border:none;background:#F1F5F9;color:#475569;border-radius:999px;padding:5px 13px;font:700 11px inherit;cursor:pointer}
  .calx-now:hover{background:#E2E8F0}
  .calx-day{font-size:60px;font-weight:800;color:#1E293B;letter-spacing:-.045em;line-height:.92;flex:none}
  .calx-dn2{font-family:'Quicksand','DM Sans',sans-serif;font-weight:600;font-size:30px;letter-spacing:-.01em;
            color:#334155;margin-top:5px;line-height:1.15;flex:none}
  .calx-meta{font-size:10.5px;font-weight:700;color:#94A3B8;letter-spacing:.06em;text-transform:uppercase;margin-top:8px;line-height:1.7;flex:none}
  .calx-meta b{color:#475569}
  .calx-hr{border:0;border-top:1px solid #F1F5F9;margin:15px 0;flex:none}
  .calx-lhd{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;flex:none}
  .calx-lhd .t{font-size:10.5px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:#94A3B8}
  .calx-list{display:flex;flex-direction:column;gap:9px;overflow:auto;min-height:0;flex:1;padding-right:3px}
  .calx-list::-webkit-scrollbar{width:4px}
  .calx-list::-webkit-scrollbar-thumb{background:#CBD5E1;border-radius:4px}
  .calx-tc{padding:12px 14px 13px;border:1px solid;border-radius:16px;cursor:pointer;transition:box-shadow .14s;flex:none}
  .calx-tc:hover{box-shadow:0 4px 14px rgba(15,23,42,.09)}
  .calx-tc .r1{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
  .calx-tc .tm{font:700 10.5px 'DM Mono',monospace;border-radius:6px;padding:2px 8px}
  .calx-tc .pr{font-size:10px;font-weight:700;letter-spacing:.03em}
  /* ชื่อเส้นทางกับที่นั่งว่างอยู่บรรทัดเดียวกัน ตัวใหญ่ทั้งคู่ */
  .calx-tc .r2{display:flex;align-items:baseline;justify-content:space-between;gap:10px}
  .calx-tc .rn{font-size:16.5px;font-weight:800;letter-spacing:-.015em;line-height:1.25;min-width:0}
  .calx-tc .sv{font:800 30px 'DM Mono',monospace;letter-spacing:-.04em;line-height:1;flex:0 0 auto}
  .calx-tc .sv.f{font-size:17px;font-weight:800;color:#B91C1C;letter-spacing:.02em;font-family:inherit}
  .calx-empty{padding:24px 14px;text-align:center;border:1px dashed #E2E8F0;border-radius:16px;color:#94A3B8;font-size:12px}
  .calx-foot{flex:none;margin-top:12px;padding-top:12px;border-top:1px solid #F1F5F9;font-size:10.5px;color:#94A3B8;line-height:1.7}
  .calx-foot b{color:#475569}
  .calx-more{border:1px solid #E2E8F0;background:#fff;border-radius:10px;padding:6px 12px;font:700 11px inherit;
             color:#475569;cursor:pointer;margin-top:8px}
  .calx-more:hover{background:#F8FAFC;color:#0F172A}
  /* หัวปฏิทิน · ชื่อเดือนกับป้ายสรุป */
  .cal2-mb{flex:none;background:transparent;border:0;border-radius:0;padding:0 2px 4px;text-align:left;
           display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .cal2-mb .mo{font-size:19px;font-weight:800;color:#0F172A;letter-spacing:-.01em}
  .cal2-mb .bar{width:5px;height:19px;border-radius:3px;flex:none;display:inline-block;vertical-align:-2px;margin-right:7px}
  .cal2-mb .st{display:flex;gap:6px;flex-wrap:wrap}
  .cal2-mb .st span{border:1px solid #E2E8F0;background:#F8FAFC;border-radius:999px;padding:4px 12px;
                    font-size:10.5px;font-weight:600;color:#475569}
  .cal2-mb .st span b{font-family:'DM Mono',monospace;font-weight:700;color:#0F172A;margin-left:4px}
  .cal2-mb .st span.g{background:#ECFDF5;border-color:#BFE0CD;color:#047857}
  .cal2-mb .st span.g b{color:#047857}
  /* §calChip · ปุ่มตั้งความสดของชิป · อยู่มุมขวาของหัวปฏิทิน เปิดเป็นแผงเล็ก */
  .calx-cfgw{position:relative;display:inline-block}
  .calx-cfg{border:1px solid #E2E8F0;background:#fff;border-radius:999px;padding:4px 12px;font:700 10.5px inherit;
            color:#475569;cursor:pointer;display:inline-flex;align-items:center;gap:6px}
  .calx-cfg:hover{background:#F8FAFC;color:#0F172A}
  .calx-cfg i{width:11px;height:11px;border-radius:999px;display:inline-block;
              background:linear-gradient(135deg,#F4543C 50%,#2C7BE5 50%)}
  .calx-pop{position:absolute;top:30px;right:0;z-index:40;background:#fff;border:1px solid #E2E8F0;border-radius:16px;
            box-shadow:0 16px 40px rgba(15,23,42,.16);padding:13px 14px;width:298px;display:none;text-align:left}
  .calx-pop.on{display:block}
  .calx-pop .ph{font-size:9.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#94A3B8;margin:0 0 6px}
  .calx-pop .ph:not(:first-child){margin-top:12px}
  .calx-pop .sg{display:flex;background:#F1F5F9;padding:3px;border-radius:11px;gap:3px;flex-wrap:wrap}
  .calx-pop .sg button{flex:1 1 auto;border:none;background:none;border-radius:8px;padding:5px 8px;
                       font:600 11px inherit;color:#64748B;cursor:pointer;white-space:nowrap}
  .calx-pop .sg button.on{background:#fff;color:#0F172A;font-weight:700;box-shadow:0 1px 2px rgba(15,23,42,.08)}
  .calx-pop .pf{font-size:10.5px;color:#94A3B8;line-height:1.6;margin-top:11px;border-top:1px solid #F1F5F9;padding-top:9px}
  .cal2-wd{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;flex:none}
  .cal2-wd div{text-align:center;font-size:10.5px;font-weight:800;letter-spacing:.13em;color:#94A3B8;padding:4px 0;background:none}
  /* §cal2b · แต่ละสัปดาห์สูงพอดีกับวันที่มีเที่ยวมากที่สุดของสัปดาห์นั้น (min-content)
     แล้วเอาพื้นที่ที่เหลือมาหารเท่า ๆ กัน (1fr) · สัปดาห์ที่โล่งจึงไม่ถูกดันให้สูงตาม
     เดือนที่แน่นจนเกินจอ ตารางเลื่อนได้ ดีกว่าตัดเที่ยวทิ้งแบบเดิม */
  .cal2-grid{flex:1;min-height:0;overflow:auto;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));
             grid-auto-rows:minmax(min-content,1fr);gap:4px;background:rgba(241,245,249,.75);
             border:1px solid #F1F5F9;border-radius:16px;padding:4px}
  .cal2-cell{border:0;border-radius:12px;padding:6px;display:flex;flex-direction:column;gap:4px;cursor:pointer;
             min-width:0;min-height:0;overflow:hidden;background:#fff;transition:box-shadow .14s}
  .cal2-cell:hover{box-shadow:0 2px 10px rgba(15,23,42,.09)}
  .cal2-cell.pad{background:#FCFCFD;opacity:.45;cursor:default}
  .cal2-cell.pad:hover{box-shadow:none}
  .cal2-cell.out{background:#FCFCFD;opacity:.55;cursor:default}
  .cal2-cell.out:hover{box-shadow:none}
  /* §cal2e · วันที่ผ่านมาแล้ว · ยังกดดูได้ แค่ไม่ดึงสายตา */
  .cal2-cell.past{background:#FCFCFD}
  .cal2-cell.past .cal2-rows{opacity:.52}
  .cal2-cell.past:hover .cal2-rows{opacity:1}
  .cal2-cell.today{box-shadow:inset 0 0 0 2px #67C1B9}
  .cal2-cell.sel{box-shadow:inset 0 0 0 2px #F98D68}
  .cal2-cell.today.sel{box-shadow:inset 0 0 0 2px #F98D68}
  .cal2-ch{display:flex;align-items:center;justify-content:space-between;gap:5px;flex:none;min-height:22px}
  .cal2-dn{font-size:12px;font-weight:800;color:#64748B;padding-left:3px;font-family:'DM Mono',monospace;background:none}
  .cal2-cell.sel .cal2-dn{display:inline-flex;align-items:center;justify-content:center;width:23px;height:23px;
    padding:0;border-radius:999px;background:#F98D68;color:#fff;font-size:11.5px;
    box-shadow:0 4px 12px rgba(249,141,104,.35)}
  .cal2-cell.out .cal2-dn{color:#B6BEC9;font-weight:600}
  .cal2-tb{font-size:8.5px;font-weight:800;letter-spacing:.1em;color:#0E9384;background:none;padding:0}
  .cal2-rows{display:flex;flex-direction:column;gap:3px;min-width:0}
  /* ชิปในช่องวัน · ชื่อเส้นทาง + วงกลมที่นั่งว่าง */
  .cal2-rw{display:flex;align-items:center;justify-content:space-between;gap:5px;border:1px solid;
           border-radius:9px;padding:2px 6px 2px 7px;flex:none;overflow:hidden;font-size:10.5px;font-weight:700;line-height:1.55}
  .cal2-b,.cal2-fill,.cal2-cap{display:none}
  .cal2-n{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;letter-spacing:-.005em}
  .cal2-t{font-size:8.5px;opacity:.6;flex:none;font-weight:600;font-family:'DM Mono',monospace}
  /* §calDown · วันที่เรือยังไม่พร้อม · ขอบประ + ป้ายเตือน · สีพื้นยังเป็นสีเส้นทางเหมือนเดิม
     เปลี่ยนสีพื้นไม่ได้ เพราะสีคือตัวบอกว่าเป็นเส้นทางไหน */
  .cal2-rw.dn{border-style:dashed}
  .cal2-bdn{flex:none;font-size:10px;color:#B45309;font-weight:800;line-height:1}
  .cal2-v{flex:0 0 auto;min-width:20px;height:20px;padding:0 6px;border-radius:999px;display:inline-flex;
          align-items:center;justify-content:center;font:800 10.5px 'DM Mono',monospace;color:#fff;
          letter-spacing:-.01em;background:#22C55E}
  .cal2-v.full{background:#EF4444}
  .cal2-v.wx{background:#EF4444;font-family:inherit;font-size:9px;padding:0 8px}
  .cal2-v.ch{background:#8B5CF6;font-family:inherit;font-size:9px;padding:0 8px}
  .cal2-shut{background:#F1F5F9;border-color:#E2E8F0;color:#94A3B8}
  .cal2-shut .cal2-n{color:#94A3B8;font-weight:600}
  /* แถบเส้นทาง · เป็นทั้งคำอธิบายสีและตัวกรอง */
  .cal2-routes{flex:none;display:flex;align-items:stretch;gap:6px;overflow-x:auto;padding-bottom:2px}
  .cal2-rc{display:flex;align-items:center;gap:8px;border:1px solid ${ink.line2};border-radius:10px;padding:5px 10px 5px 7px;cursor:pointer;white-space:nowrap;flex:none;background:#fff}
  .cal2-rc.off{opacity:.38}
  .cal2-rc.dead{background:#F3F1EC;border-color:${ink.line2}}
  .cal2-rc i{width:4px;height:22px;border-radius:2px;flex:none;display:block}
  /* แถบท่าที่ปิดทั้งเดือน */
  .cal2-sb{flex:none;display:flex;align-items:center;gap:8px;font-size:10.5px;color:#7d7d75;padding:0 3px;flex-wrap:wrap}
  .cal2-sb .p{display:inline-flex;align-items:center;gap:5px;background:#F3F1EC;border-radius:8px;padding:2px 9px}
  .cal2-sb .p i{width:3px;height:11px;border-radius:2px;background:#c9c5ba;display:inline-block}
  /* ลิ้นชักรายละเอียดวัน */
  /* z-index ต้องสูงกว่า #topbar (300) ไม่งั้นปุ่มปิดจะโดนปุ่ม ... ของแถบบนทับ กดไม่ได้ */
  .cal2-scrim{position:fixed;inset:0;background:rgba(30,30,26,.22);opacity:0;pointer-events:none;transition:opacity .18s;z-index:320}
  .cal2-scrim.on{opacity:1;pointer-events:auto}
  .cal2-dw{position:fixed;top:0;right:0;bottom:0;width:400px;max-width:92vw;background:#fff;border-left:1px solid ${ink.line2};box-shadow:-14px 0 40px rgba(0,0,0,.10);transform:translateX(101%);transition:transform .2s cubic-bezier(.3,.8,.4,1);display:flex;flex-direction:column;z-index:321}
  .cal2-dw.on{transform:none}
  .cal2-dwb{flex:1;overflow:auto;padding:14px 16px 24px}
  .cal2-x{position:absolute;top:13px;right:14px;width:27px;height:27px;border-radius:50%;border:1px solid ${ink.line};background:#fff;cursor:pointer;color:${ink[2]};font-size:15px;line-height:1;z-index:2}
  .cal2-lg{flex:none;display:flex;align-items:center;gap:13px;font-size:10px;color:${ink[2]};padding:0 2px;flex-wrap:wrap}
  /* ══════════ §calDash · ยกภาษาดีไซน์ของหน้า Dashboard มาใช้ ══════════════════════════
     Dashboard (§dashV3) วางการ์ดขาวไว้บนพื้น navy #16265C ที่มีไอสีของเส้นทางจริง
     เบลอใหญ่อยู่ข้างหลัง · แถบหัวเป็นแก้ว · ตัวเลขเป็น DM Mono · ชิปเป็นพิลโปร่ง
     หน้า Calendar เดิมใช้จานสีเทาอมฟ้า (slate) บนพื้นครีม — คนละภาษากันคนละเรื่อง
     ทั้งที่เป็นหน้าที่เปิดค้างไว้ทั้งวันเหมือนกัน

     ⚠ ก้อนนี้เป็น "ชั้นทับ" ทั้งหมด · ไม่ได้แก้กฎเดิมสักบรรทัด
       ลบตั้งแต่ §calDash ถึงท้ายบล็อกนี้ = กลับไปหน้าตาเดิมทันที
       (แพตเทิร์นเดียวกับสกินใน 02-skins.css ที่ลบทีละชั้นได้)
     ⚠ ข้างในการ์ดขาวไม่แตะ · ตัวเลขที่นั่ง สีประจำเส้นทาง กากบาทวันนี้ ยังเหมือนเดิมหมด
       เปลี่ยนเฉพาะเปลือกนอก = พื้น แถบเครื่องมือ แถบเส้นทาง และขอบการ์ด            */
  /* ⚠ ห้ามใส่ isolation/transform/filter/contain ที่ #cal-wrap
       ลิ้นชักรายละเอียดวัน (.cal2-dw) เป็นลูกตรงของ #cal-wrap และเป็น position:fixed
       ถ้า #cal-wrap กลายเป็น stacking context เมื่อไหร่ z-index:321 ของลิ้นชัก
       จะไปแข่งแค่ข้างใน #cal-wrap ไม่ได้แข่งกับ .topbar (300) อีกต่อไป */
  #cal-wrap{background:#16265C !important;margin:0 -20px -22px !important;
    padding:14px 18px 18px !important;position:relative;
    min-height:calc(100dvh - var(--topbar, 44px) - 78px)}
  #cal-wrap::before{content:'';position:absolute;inset:0;z-index:0;pointer-events:none;
    background:
      radial-gradient(58% 44% at 12% 8%,  rgba(255,153,153,.42), transparent 62%),
      radial-gradient(46% 40% at 88% 4%,  rgba(186,117,23,.34),  transparent 62%),
      radial-gradient(52% 46% at 78% 92%, rgba(15,110,86,.38),   transparent 64%),
      radial-gradient(50% 42% at 24% 96%, rgba(24,95,165,.42),   transparent 62%);
    filter:blur(20px) saturate(120%)}
  /* ⚠ ยกเฉพาะ .cal2-page ขึ้นเหนือไอสี · ห้ามเขียนเป็น #cal-wrap>*
       ลูกอีกสองตัวคือ .cal2-scrim กับ .cal2-dw ที่เป็น position:fixed
       selector แบบ id (1,0,0) ชนะ class (0,1,0) → fixed จะโดนทับเป็น relative
       ลิ้นชักจะหลุดมากองท้ายหน้าเป็นแผ่นขาวสูง 500px แทนที่จะเลื่อนมาจากขวา */
  #cal-wrap>.cal2-page{position:relative;z-index:1}
  .cal2-page{gap:9px}

  /* แถบเครื่องมือ · ชั้นที่ลอยอยู่จริง จึงเป็นแก้วได้แบบเดียวกับ .dv-hd */
  .cal2-tbar{border-radius:14px;padding:7px 11px !important;margin-bottom:0 !important;
    background:linear-gradient(160deg, rgba(22,38,92,.82), rgba(12,24,62,.74));
    -webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);
    box-shadow:0 8px 26px rgba(2,10,30,.34), inset 0 1px 0 rgba(255,255,255,.18)}
  /* ปุ่มกับป้ายข้างในถูกกำหนดสีมาแบบ inline · ทับด้วย !important เฉพาะสี ไม่แตะโครง */
  .cal2-tbar button,.cal2-tbar span,.cal2-tbar div,.cal2-tbar input,.cal2-tbar select{color:#D6E2F5 !important}
  .cal2-tbar button{background:rgba(255,255,255,.10) !important;border-color:rgba(255,255,255,.22) !important}
  .cal2-tbar button:hover{background:rgba(255,255,255,.20) !important}
  /* ตัวที่ถูกเลือกอยู่ต้องเด่นกว่าเพื่อน · ขาวทึบแบบปุ่ม Today ของ Dashboard
     ⚠ ตัวจับคือ FOREST (#1F4D2C) ที่เขียนเป็น inline style ของปุ่มที่ active อยู่
       (ดูตัวแปร FOREST/LIME ต้นฟังก์ชัน) · ถ้าย้ายไปใช้ class เมื่อไหร่ ให้แก้ตัวจับนี้ด้วย
       ไม่งั้นปุ่มที่เลือกอยู่จะหน้าตาเหมือนปุ่มที่ไม่ได้เลือก = มองไม่ออกว่ากรองอะไรค้างไว้ */
  .cal2-tbar button[style*="1F4D2C"]{background:#fff !important;color:#16265C !important;
    border-color:transparent !important;box-shadow:0 2px 10px rgba(2,10,30,.30)}
  .cal2-tbar button[style*="1F4D2C"]:hover{background:#fff !important}
  /* กล่องย่อยในแถบ (กลุ่มช่วงวันที่) เขียน background:white มาแบบ inline
     ถ้าไม่ทับ จะกลายเป็นพิลขาวทึบที่มีตัวหนังสือสีฟ้าจางอยู่ข้างใน = อ่านไม่ออก */
  .cal2-tbar div[style*="background:white"],.cal2-tbar div[style*="background:#fff"]{
    background:rgba(255,255,255,.10) !important;border-color:rgba(255,255,255,.22) !important;
    border-radius:11px}
  .cal2-tbar input[type="date"]{background:rgba(255,255,255,.10) !important;
    border:1px solid rgba(255,255,255,.22) !important;border-radius:8px}
  .cal2-tbar input[type="date"]::-webkit-calendar-picker-indicator{filter:invert(1) opacity(.7)}

  /* ══ แถบเส้นทาง · พิลแก้วแบบ .dv-chip · เป็นตัวกรองด้วย ไม่ใช่แค่คำอธิบายสี ══
     ชิปมีสองแกนที่ไม่เกี่ยวกัน ต้องแยกให้ออกจากกันด้วยตา
       .off   = คนกดปิดเอง (_hidRt) — ซ่อนเส้นทางนี้ออกจากปฏิทิน
       .dead  = เดือนนี้ไม่มีทริป — ระบบบอก ไม่ใช่คนเลือก
     ⚠ รอบแรกให้ทั้งสองแกนเป็น opacity เฉย ๆ (.5 กับ .42) ซึ่งตาแยกไม่ออก
       กดปิดไปแล้วยังดูเหมือนเดิม · คนละเรื่องกันแต่หน้าตาเดียวกัน
     ตอนนี้ .off เปลี่ยน "ชนิด" ของชิปเลย ไม่ใช่แค่จาง — ทิ้งสี ขอบประ ชื่อขีดฆ่า */
  .cal2-routes .cal2-rc{background:rgba(255,255,255,.10) !important;
    border:1px solid rgba(255,255,255,.20) !important;border-radius:14px;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.10);transition:opacity .15s,filter .15s}
  .cal2-routes .cal2-rc *{color:#D6E2F5 !important}
  .cal2-routes .cal2-rc b,.cal2-routes .cal2-rc .n{color:#fff !important}
  .cal2-routes .cal2-rc:hover{border-color:rgba(255,255,255,.46) !important}

  /* ① ติ๊กอยู่ + มีทริป · ทั้งใบเป็นสีของเกาะตัวเอง ไม่ใช่แก้วขาวเหมือนกันหมด
        --rc-* มาจากตัวสร้างชิป (§calRcCol) · ผ่าน _calVivid มาแล้วเหมือนชิปในตาราง
        ⚠ ถ้าตัวแปรหาย (โค้ดเก่าค้าง cache) จะ fallback เป็นแก้วขาวแบบเดิม ไม่ใช่โปร่งใส */
  .cal2-routes .cal2-rc:not(.dead):not(.off){
    background:var(--rc-bg, rgba(255,255,255,.18)) !important;
    border-color:var(--rc-bd, rgba(255,255,255,.34)) !important;
    box-shadow:inset 0 1px 0 rgba(255,255,255,.20), 0 2px 14px var(--rc-gl, rgba(2,10,30,.28))}
  .cal2-routes .cal2-rc:not(.dead):not(.off) *{color:#EDF3FF !important}
  /* ตัวเลข free/day เป็นของหลักในชิป · ขาวล้วนบนพื้นสีถึงจะอ่านขาด */
  .cal2-routes .cal2-rc:not(.dead):not(.off)>div:last-of-type>div:first-child{color:#fff !important}
  .cal2-routes .cal2-rc:not(.dead):not(.off) i{width:5px !important;
    background:var(--rc-v, currentColor) !important;
    box-shadow:0 0 0 1px rgba(255,255,255,.30)}
  .cal2-routes .cal2-rc:not(.dead):not(.off):hover{
    box-shadow:inset 0 1px 0 rgba(255,255,255,.26), 0 3px 18px var(--rc-gl, rgba(2,10,30,.30))}

  /* ② ติ๊กอยู่ + เดือนนี้ไม่มีทริป · จางลงแต่ยังมีสี = ยังนับอยู่ในปฏิทิน */
  .cal2-routes .cal2-rc.dead:not(.off){opacity:.5;background:rgba(255,255,255,.06) !important;
    border-color:rgba(255,255,255,.14) !important;box-shadow:none}

  /* ③ ถูกกดปิด · ทิ้งสีทั้งใบ + ขอบประ + ชื่อขีดฆ่า · แยกจาก ② ได้ในแวบเดียว
        (ใช้กับ .dead.off ด้วย · ตัวนี้ทับ ② เพราะเขียนทีหลัง น้ำหนักเท่ากัน) */
  .cal2-routes .cal2-rc.off{opacity:.34 !important;filter:grayscale(1);
    background:transparent !important;border-style:dashed !important;
    border-color:rgba(255,255,255,.34) !important;box-shadow:none !important}
  .cal2-routes .cal2-rc.off>div:first-of-type>div:first-child{text-decoration:line-through}
  .cal2-routes .cal2-rc.off span{text-decoration:none !important}
  .cal2-routes .cal2-rc.off:hover{opacity:.6 !important;filter:none}

  /* สกรอลล์บาร์ของแถบ · ของเดิมเป็นแถบขาวสว่างพาดอยู่บนพื้น navy */
  .cal2-routes{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.26) transparent}
  .cal2-routes::-webkit-scrollbar{height:6px}
  .cal2-routes::-webkit-scrollbar-track{background:transparent}
  .cal2-routes::-webkit-scrollbar-thumb{background:rgba(255,255,255,.26);border-radius:3px}
  .cal2-routes::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.44)}

  /* การ์ดขาว · มุม 12 ขอบบาง แบบการ์ด Dashboard · เงาเข้มขึ้นเพราะอยู่บนพื้น navy */
  .cal2-box{border-radius:12px !important;border:1px solid rgba(255,255,255,.14) !important;
    box-shadow:0 14px 40px rgba(2,10,30,.34) !important}

  /* หัวหน้าเพจอยู่นอก cal-wrap · ดึงลงมาอยู่บนพื้นเดียวกันจะได้ไม่ลอยคนละโลก */
  #view-calendar .page-hd{background:#16265C;margin:-22px -22px 0;padding:18px 22px 4px;
    border-radius:0;position:relative;z-index:2}
  #view-calendar .page-hd h1{color:#fff}
  #view-calendar .page-hd p{color:#A8BAD8}

  /* จอแคบ · พื้น navy ยังกินเต็มขอบเหมือนเดิม แต่ดันของข้างในเข้ามา
     ไม่งั้นการ์ดจะชิดขอบจอเหลือ 6px เพราะ margin ติดลบไปหักกับ padding ของหน้า */
  @media (max-width:700px){
    #cal-wrap{padding-left:26px !important;padding-right:26px !important}
    #view-calendar .page-hd{margin-left:-14px;margin-right:-14px;padding-left:14px;padding-right:14px}
  }
  </style>`;

  // ── State ──
  if(!window._calSel) window._calSel=TODAY_STR;
  if(!window._calAvgMode) window._calAvgMode='week';
  if(!window._calViewMode){
    window._calViewMode = localStorage.getItem('_cal_view_mode') || 'month'; // 'month' | 'matrix'
  }
  const viewMode = window._calViewMode;
  const viewMonth=`${calYear}-${String(calMonth+1).padStart(2,'0')}`;
  if(!window._calSel.startsWith(viewMonth)){
    window._calSel = TODAY_STR.startsWith(viewMonth) ? TODAY_STR : `${viewMonth}-01`;
  }
  const _sel=window._calSel;
  const avgMode=window._calAvgMode;
  const firstDay=new Date(calYear,calMonth,1).getDay();
  const daysInMonth=new Date(calYear,calMonth+1,0).getDate();
  const piers=calPier==='all'?CAL_PIERS.slice():[calPier];

  // ── Aggregate month-wide stats ──
  let monthTrips=0, monthFree=0;
  const routeStat={};  // rid -> {r, trips, free, days:Set}
  const dayStat={};    // ds -> {trips, free, closed{tublamu, panwa, ranong}}
  const routeDay={};   // rid -> { ds -> {free, cap, booked, hasTrip, routeClosed} }
  const closedDaysPier={tublamu:0, panwa:0, ranong:0, other:0};   // §otherPier · ต้องมีทุกคีย์ใน CAL_PIERS ไม่งั้น ++ ได้ NaN
  for(let d=1;d<=daysInMonth;d++){
    const ds=`${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    dayStat[ds]={trips:0,free:0,closed:{tublamu:false,panwa:false,ranong:false,other:false}};   // §otherPier
    CAL_PIERS.forEach(pier=>{
      if(_calPierClosed(pier,ds)){ closedDaysPier[pier]++; dayStat[ds].closed[pier]=true; }
    });
    piers.forEach(pier=>{
      if(dayStat[ds].closed[pier]) return;
      // Stats count only trips on OPEN route days (closed-route trips are off-season exceptions)
      _calTripsFor(ds, pier).forEach(({r,free,cap,booked,routeClosed})=>{
        // Build routeDay for matrix view (include closed-route trips for visibility, flagged)
        if(!routeDay[r.id]) routeDay[r.id]={};
        if(!routeDay[r.id][ds]) routeDay[r.id][ds]={free:0,cap:0,booked:0,hasTrip:false,routeClosed:false};
        routeDay[r.id][ds].free+=free;
        routeDay[r.id][ds].cap+=cap;
        routeDay[r.id][ds].booked+=(booked||0);
        routeDay[r.id][ds].hasTrip=true;
        if(routeClosed) routeDay[r.id][ds].routeClosed=true;
        // Always ensure routeStat exists for any route that has any trip (open OR off-season)
        if(!routeStat[r.id]) routeStat[r.id]={r,trips:0,free:0,days:new Set(),offTrips:0,offFree:0};
        if(routeClosed){
          // Off-season exception: track separately, don't pollute month totals
          routeStat[r.id].offTrips++;
          routeStat[r.id].offFree+=free;
          return;
        }
        monthTrips++; monthFree+=free;
        dayStat[ds].trips++; dayStat[ds].free+=free;
        routeStat[r.id].trips++; routeStat[r.id].free+=free; routeStat[r.id].days.add(ds);
      });
    });
  }
  let numWeeks=Math.ceil((firstDay+daysInMonth)/7);
  let weeklyAvg=numWeeks>0?Math.round(monthFree/numWeeks):0;
  /* w6-a MARKED EDIT (§opsCalSummary · ops/91-ops-cal-summary.js): the month's trips, free seats, weekly average, each route's totals and
     each day's sums are the server's (GET /v1/availability/summary); the sums above stay for offline and until the answer lands. */
  if(typeof window.laOpsCalSummary==='function'){ const _cs=window.laOpsCalSummary(calYear,calMonth,calPier);
    if(_cs){ monthTrips=_cs.month_trips; monthFree=_cs.month_free; weeklyAvg=_cs.weekly_average; numWeeks=_cs.num_weeks;
      _cs.days.forEach(d=>{ if(dayStat[d.service_date]){ dayStat[d.service_date].trips=d.trips; dayStat[d.service_date].free=d.free_seats; } });
      Object.keys(routeStat).forEach(k=>delete routeStat[k]);
      Object.keys(routeDay).forEach(rid=>Object.keys(routeDay[rid]).forEach(ds=>{ routeDay[rid][ds].srvPct=null; }));
      _cs.routes.forEach(sr=>{ const r=getRoute(sr.route_id); if(!r) return;
        if(!(sr.month_trips>0 || sr.off_season_trips>0)) return;
        routeStat[sr.route_id]={r,trips:sr.month_trips,free:sr.month_free,days:new Set(sr.days.filter(x=>x.trips>0&&!x.closed&&!x.off_season&&x.tier!=='wx').map(x=>x.service_date)),offTrips:sr.off_season_trips,offFree:sr.off_season_free,srv:sr};
        sr.days.forEach(x=>{ const rd=routeDay[sr.route_id]&&routeDay[sr.route_id][x.service_date]; if(rd&&x.sold_percent!=null) rd.srvPct=x.sold_percent; });
      }); } }

  // Boats per pier — separate ready (available TODAY) from total fleet at that pier
  const _pierBoatsAll = (pier)=>BOATS.filter(b=>!b.retired && (typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)===pier);
  const tlAll=_pierBoatsAll('tublamu'), vpAll=_pierBoatsAll('panwa'), rnAll=_pierBoatsAll('ranong');
  const tlReady=tlAll.filter(b=>getCurStatus(b,TODAY_STR).s==='available');
  const vpReady=vpAll.filter(b=>getCurStatus(b,TODAY_STR).s==='available');
  const rnReady=rnAll.filter(b=>getCurStatus(b,TODAY_STR).s==='available');
  const tlBoats=tlReady.length, vpBoats=vpReady.length, rnBoats=rnReady.length;
  const tlTotal=tlAll.length, vpTotal=vpAll.length, rnTotal=rnAll.length;
  // Build boat-name pills (full name, color-coded, wraps to multiple rows)
  const _boatPills=(boats)=>{
    if(!boats.length) return '<span style="font-size:10px;color:'+ink[3]+';font-style:italic">no ready boats</span>';
    const pills = boats.map(b=>{
      const col = (typeof getBoatColor==='function'?getBoatColor(b.id):{bg:'#eee',text:'#666'});
      return `<span style="display:inline-flex;align-items:center;height:18px;padding:0 8px;border-radius:9px;background:${col.bg};color:${col.text};font-size:9.5px;font-weight:700;letter-spacing:-.005em;white-space:nowrap">${b.name}</span>`;
    }).join('');
    return `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px">${pills}</div>`;
  };
  const tStat=dayStat[TODAY_STR]||{trips:0,free:0};

  // ── HEADER BAR ──
  // §cal2 · ตัวเลือกช่วงวันที่จะแสดง · เฉพาะโหมดปฏิทิน
  const _rng=_calRange(daysInMonth, viewMonth);
  const _dv=(d)=>`${viewMonth}-${String(d).padStart(2,'0')}`;
  const _mn=`${viewMonth}-01`, _mx=`${viewMonth}-${String(daysInMonth).padStart(2,'0')}`;
  const _pbtn=(n,l)=>`<button onclick="calRangePreset(${n})" style="border:none;background:#F3F1EC;border-radius:11px;padding:4px 10px;font-size:10.5px;font-weight:600;color:#5c5c55;cursor:pointer">${l}</button>`;
  const rangeCtl=`<div style="display:flex;align-items:center;gap:5px;background:white;border:1px solid ${ink.line};border-radius:16px;padding:3px 6px 3px 11px">
    <span style="font-size:11px;color:${ink[3]};font-weight:500">Show</span>
    <input type="date" value="${_dv(_rng.f)}" min="${_mn}" max="${_mx}" onchange="calSetRange('f',this.value)" style="font-family:'DM Mono',monospace;font-size:11px;border:1px solid ${ink.line2};border-radius:9px;padding:3px 6px;color:${ink[1]};background:#FBFAF7">
    <span style="color:${ink[4]};font-size:11px">–</span>
    <input type="date" value="${_dv(_rng.t)}" min="${_mn}" max="${_mx}" onchange="calSetRange('t',this.value)" style="font-family:'DM Mono',monospace;font-size:11px;border:1px solid ${ink.line2};border-radius:9px;padding:3px 6px;color:${ink[1]};background:#FBFAF7">
    ${_pbtn(7,'7 days')}${_pbtn(14,'14 days')}${_pbtn(0,'Full month')}
  </div>`;
  const filterPills=[['all','All'],['tublamu','Tub Lamu'],['panwa','Visit Panwa'],['ranong','Ranong']].map(([v,l])=>{
    const on=calPier===v;
    return `<button onclick="setCalPier('${v}')" style="background:${on?FOREST:'transparent'};color:${on?LIME:ink[2]};border:none;border-radius:14px;padding:4px 12px;font-size:11px;font-weight:${on?600:500};cursor:pointer">${l}</button>`;
  }).join('');
  const headerBar=`<div class="cal2-tbar" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:0;gap:8px;flex-wrap:wrap">
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
      <button onclick="changeMonth(-1)" style="background:white;border:1px solid ${ink.line};border-radius:50%;width:28px;height:28px;cursor:pointer;color:${ink[2]};display:flex;align-items:center;justify-content:center"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg></button>
      <button onclick="changeMonth(1)" style="background:white;border:1px solid ${ink.line};border-radius:50%;width:28px;height:28px;cursor:pointer;color:${ink[2]};display:flex;align-items:center;justify-content:center"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg></button>
      <span style="font-size:15px;font-weight:600;color:${ink[1]};margin:0 8px">${MONTHS_EN[calMonth]} ${calYear}</span>
      <div style="display:flex;gap:4px;background:white;border:1px solid ${ink.line};border-radius:18px;padding:2px">${filterPills}</div>
      <div style="display:flex;gap:4px;background:white;border:1px solid ${ink.line};border-radius:18px;padding:2px;margin-left:6px">
        <button onclick="setCalViewMode('month')" style="background:${viewMode==='month'?FOREST:'transparent'};color:${viewMode==='month'?LIME:ink[2]};border:none;border-radius:14px;padding:4px 12px;font-size:11px;font-weight:${viewMode==='month'?600:500};cursor:pointer;display:inline-flex;align-items:center;gap:5px">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Month
        </button>
        <button onclick="setCalViewMode('matrix')" style="background:${viewMode==='matrix'?FOREST:'transparent'};color:${viewMode==='matrix'?LIME:ink[2]};border:none;border-radius:14px;padding:4px 12px;font-size:11px;font-weight:${viewMode==='matrix'?600:500};cursor:pointer;display:inline-flex;align-items:center;gap:5px">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
          Matrix
        </button>
        <button onclick="setCalViewMode('routes')" title="One mini calendar per route" style="background:${viewMode==='routes'?FOREST:'transparent'};color:${viewMode==='routes'?LIME:ink[2]};border:none;border-radius:14px;padding:4px 12px;font-size:11px;font-weight:${viewMode==='routes'?600:500};cursor:pointer;display:inline-flex;align-items:center;gap:5px">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="7" rx="1"/><rect x="3" y="14" width="18" height="7" rx="1"/></svg>
          Routes
        </button>
      </div>
      ${viewMode==='month'?rangeCtl:''}
    </div>
    <div style="display:flex;align-items:center;gap:6px">
      <div style="display:flex;align-items:center;gap:6px;background:white;border:1px solid ${ink.line};border-radius:20px;padding:3px 12px 3px 3px"><div style="width:24px;height:24px;border-radius:50%;background:${PIER_COL.tublamu};color:white;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700">TL</div><span style="font-size:11px;font-weight:500">${tlBoats}</span></div>
      <div style="display:flex;align-items:center;gap:6px;background:white;border:1px solid ${ink.line};border-radius:20px;padding:3px 12px 3px 3px"><div style="width:24px;height:24px;border-radius:50%;background:${PIER_COL.panwa};color:white;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700">VP</div><span style="font-size:11px;font-weight:500">${vpBoats}</span></div>
      ${rnTotal>0?`<div style="display:flex;align-items:center;gap:6px;background:white;border:1px solid ${ink.line};border-radius:20px;padding:3px 12px 3px 3px"><div style="width:24px;height:24px;border-radius:50%;background:${PIER_COL.ranong};color:white;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700">RN</div><span style="font-size:11px;font-weight:500">${rnBoats}</span></div>`:''}
    </div>
  </div>`;

  // ── KPI STRIP ──
  const tlOpenD=daysInMonth-closedDaysPier.tublamu;
  const vpOpenD=daysInMonth-closedDaysPier.panwa;
  const kpiStrip=(viewMode==='month')?'':`<div style="display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:8px;margin-bottom:10px">
    <div class="cal-card" style="background:${FOREST};color:white;border-radius:14px;padding:11px 14px">
      <div style="font-size:10px;color:#9BB89B;text-transform:uppercase;letter-spacing:.04em">${MONTHS_EN[calMonth]} ${calYear}</div>
      <div style="display:flex;align-items:baseline;gap:8px;margin-top:4px"><span style="font-size:30px;font-weight:700;line-height:1;letter-spacing:-1px">${monthTrips}</span><span style="font-size:13px;color:#9BB89B">trips</span></div>
      <div style="margin-top:8px"><span style="background:${LIME};color:${FOREST};padding:2px 9px;border-radius:14px;font-size:10px;font-weight:600">${monthFree.toLocaleString()} seats free · avg ${weeklyAvg}/week</span></div>
    </div>
    <div class="cal-card" style="background:white;border-radius:14px;padding:11px 14px;border:1px solid ${ink.line2}">
      <div style="display:flex;align-items:center;justify-content:space-between"><div style="font-size:10px;color:${ink[3]}">Tub Lamu</div><div style="font-size:9px;color:${ink[3]};font-weight:500">ready today</div></div>
      <div style="display:flex;align-items:baseline;gap:5px;margin-top:2px">
        <span style="font-size:20px;font-weight:700;color:${PIER_COL.tublamu};font-family:'DM Mono',monospace;letter-spacing:-.02em">${tlBoats}</span>
        <span style="font-size:11px;color:${ink[3]};font-family:'DM Mono',monospace">/ ${tlTotal}</span>
        <span style="font-size:11px;color:${ink[3]}">boats</span>
      </div>
      ${_boatPills(tlReady)}
      <div style="margin-top:7px;font-size:10px;color:${closedDaysPier.tublamu>daysInMonth/2?'#A32D2D':ink[2]};font-weight:600">${closedDaysPier.tublamu?`Closed ${closedDaysPier.tublamu}/${daysInMonth}d`:'Open all month'}</div>
    </div>
    <div class="cal-card" style="background:${vpOpenD>=daysInMonth/2?LIME_SOFT:'white'};border-radius:14px;padding:11px 14px;border:1px solid ${vpOpenD>=daysInMonth/2?'#C8E29A':ink.line2}">
      <div style="display:flex;align-items:center;justify-content:space-between"><div style="font-size:10px;color:${vpOpenD>=daysInMonth/2?LIME_DARK:ink[3]}">Visit Panwa</div><div style="font-size:9px;color:${vpOpenD>=daysInMonth/2?LIME_DARK:ink[3]};font-weight:500">ready today</div></div>
      <div style="display:flex;align-items:baseline;gap:5px;margin-top:2px">
        <span style="font-size:20px;font-weight:700;color:${vpOpenD>=daysInMonth/2?FOREST:PIER_COL.panwa};font-family:'DM Mono',monospace;letter-spacing:-.02em">${vpBoats}</span>
        <span style="font-size:11px;color:${vpOpenD>=daysInMonth/2?LIME_DARK:ink[3]};font-family:'DM Mono',monospace">/ ${vpTotal}</span>
        <span style="font-size:11px;color:${vpOpenD>=daysInMonth/2?LIME_DARK:ink[3]}">boats</span>
      </div>
      ${_boatPills(vpReady)}
      <div style="margin-top:7px;font-size:10px;color:${vpOpenD>=daysInMonth/2?FOREST:ink[2]};font-weight:600">${closedDaysPier.panwa?`Closed ${closedDaysPier.panwa}/${daysInMonth}d`:`Open ${vpOpenD}/${daysInMonth}d`}</div>
    </div>
    <div class="cal-card" style="background:white;border-radius:14px;padding:11px 14px;border:1px solid ${ink.line2}">
      <div style="font-size:10px;color:${ink[3]}">Today</div>
      <div style="display:flex;align-items:baseline;gap:6px;margin-top:2px"><span style="font-size:20px;font-weight:700">${tStat.free||0}</span><span style="font-size:11px;color:${ink[3]}">free</span></div>
      <div style="margin-top:7px;font-size:10px;color:${ink[2]};font-weight:600">${tStat.trips} trips today</div>
    </div>
  </div>`;

  // ── PER-ROUTE AVG STRIP ──
  // INVERTED (2026-07-08): many free seats = RED (aware, under-sold), few free = GREEN (selling well)
  // Each card tinted by tier so they look visually distinct
  const TIER = {
    high:    {bg:'#FBE9E9', border:'#F5C8C8', color:'#A32D2D',  subColor:'#791F1F', label:'Many free · aware'},
    mid:     {bg:'#FAEEDA', border:'#F5D89D', color:'#854F0B',  subColor:'#633806', label:'Medium'},
    low:     {bg:'#E8F5D8', border:'#C8E29A', color:FOREST,     subColor:LIME_DARK, label:'Almost full · selling'},
    closed:  {bg:'#F1EFE8', border:'#D8D5CC', color:'#888',     subColor:'#888',    label:'Closed / no trips'}
  };
  /* §calMarine · Calendar พูดเรื่องที่นั่งเรือกับท่าเรือล้วน ๆ · รับเฉพาะโปรแกรมฝั่งเรือ
     ของเดิม calPier==='all' ปล่อยผ่านทุกอย่าง · ทัวร์บกกับรถรับส่ง (ไม่มีท่า) จึงไหลเข้ามาด้วย
     ขึ้นเป็นการ์ด "undefined · No trips" เต็มหน้า และดันเส้นทางที่วิ่งจริงหลุดออกนอกจอ
     วัด backup_2026-09-14: routes 57 = บก 43 + เรือ 14 (tublamu 6 · panwa 6 · ranong 2)
     ไม่มีเส้นทางเรือสักเส้นที่ pier อยู่นอก 3 ท่า → กรองด้วย laIsLandRoute ได้ผลเท่ากับ
     "เอาเฉพาะ 3 ท่า" เป๊ะ แต่ถามผ่านจุดเดียวตามที่ §routeKind กำหนดไว้
     (เลือกท่าเจาะจงอยู่แล้วทัวร์บกก็ไม่เข้าอยู่ดี เพราะไม่มี pier · ที่พังคือโหมด all) */
  const routeCards=ROUTES.filter(rt=>!laIsLandRoute(rt) && (calPier==='all' || rt.pier===calPier)).map(rt=>{
    // Check all-closed-this-month
    let allClosed=true;
    for(let d=1;d<=daysInMonth;d++){
      const ds=`${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const _s=getDayStatus(rt,ds);
      if(!_s || _s.type!=='closed'){ allClosed=false; break; }
    }
    const st=routeStat[rt.id];
    const hasOffOnly = st && st.trips===0 && st.offTrips>0;
    if(allClosed || !st || (st.trips===0 && !hasOffOnly)){
      const T=TIER.closed;
      return `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;background:${T.bg};border-radius:10px;border:1px solid ${T.border};opacity:.7">
        <div style="width:4px;height:28px;background:${rt.color};opacity:.45;border-radius:2px"></div>
        <div style="flex:1;min-width:0"><div style="font-size:11px;font-weight:600;color:#666;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${_calShortName(rt.name)}</div><div style="font-size:9px;color:${T.subColor}">${PIER_LBL[rt.pier]} · ${allClosed?'Closed all month':'No trips'}</div></div>
        <div style="text-align:right"><div style="font-size:16px;font-weight:600;color:${T.color};line-height:1">—</div></div>
      </div>`;
    }
    if(hasOffOnly){
      // Off-season exception only · show warning-style card
      const T=TIER.closed;
      return `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;background:#FFF6E5;border-radius:10px;border:1px dashed #E5A847">
        <div style="width:4px;height:28px;background:${rt.color};opacity:.55;border-radius:2px"></div>
        <div style="flex:1;min-width:0"><div style="font-size:11px;font-weight:600;color:#7A4B0E;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${_calShortName(rt.name)}</div><div style="font-size:9px;color:#A05A1A">${PIER_LBL[rt.pier]} · ${st.offTrips}⚠ off-season</div></div>
        <div style="text-align:right"><div style="font-size:16px;font-weight:700;color:#A05A1A;line-height:1;font-family:'DM Mono',monospace">${st.offFree}</div><div style="font-size:9px;color:#A05A1A">free total</div></div>
      </div>`;
    }
    // Calculate weeks where the route actually ran (Sun-anchored)
    const weeksWithTrip=new Set();
    st.days.forEach(ds=>{
      const dt=new Date(ds); const dow=dt.getDay();
      const sun=new Date(dt); sun.setDate(sun.getDate()-dow);
      weeksWithTrip.add(fmt(sun));
    });
    const weeksActive=weeksWithTrip.size || 1;
    let value, valLabel;
    if(avgMode==='week'){ value=Math.round(st.free/weeksActive); valLabel='/week'; }
    else if(avgMode==='day'){ value=Math.round(st.free/(st.days.size||1)); valLabel='/day'; }
    else { value=st.free; valLabel='total'; }
    if(st.srv && st.srv.average_free && st.srv.average_free[avgMode]!=null) value=st.srv.average_free[avgMode];   // w6-a: the server's figure for the toggle
    // Pick tier — thresholds tuned for each mode
    let T;
    if(avgMode==='total'){ T = value>=80?TIER.high : value>=30?TIER.mid : TIER.low; }
    else if(avgMode==='day'){ T = value>=20?TIER.high : value>=10?TIER.mid : TIER.low; }
    else { T = value>=80?TIER.high : value>=20?TIER.mid : TIER.low; }
    const tripsPerWeek=(st.srv?st.srv.trips_per_week:st.trips/numWeeks).toFixed(1);   // w6-a: server's when it answered
    return `<div style="display:flex;align-items:center;gap:8px;padding:9px 11px;background:${T.bg};border-radius:10px;border:1px solid ${T.border}">
      <div style="width:4px;height:28px;background:${rt.color};border-radius:2px"></div>
      <div style="flex:1;min-width:0"><div style="font-size:11px;font-weight:600;color:${ink[1]};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${_calShortName(rt.name)}</div><div style="font-size:9px;color:${T.subColor};font-weight:500">${PIER_LBL[rt.pier]} · ${tripsPerWeek} trips/week</div></div>
      <div style="text-align:right"><div style="font-size:18px;font-weight:700;color:${T.color};line-height:1">${value}</div><div style="font-size:9px;color:${T.subColor};font-weight:500">free ${valLabel}</div></div>
    </div>`;
  }).join('');
  const avgToggle=[['week','Weekly'],['day','Daily'],['total','Total']].map(([v,l])=>{
    const on=avgMode===v;
    return `<button onclick="setCalAvgMode('${v}')" style="background:${on?FOREST:'transparent'};color:${on?LIME:ink[2]};border:none;border-radius:10px;padding:2px 10px;font-size:10px;font-weight:${on?600:500};cursor:pointer">${l}</button>`;
  }).join('');
  const routeStrip=`<div class="cal-card" style="background:white;border-radius:14px;border:1px solid ${ink.line2};padding:10px 12px;margin-bottom:12px">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;flex-wrap:wrap;gap:6px">
      <div style="display:flex;align-items:center;gap:8px"><span style="font-size:11px;font-weight:600;color:${FOREST};text-transform:uppercase;letter-spacing:.05em">Avg seats free · per route</span><span style="font-size:10px;color:${ink[3]}">Counts only days/weeks the route actually ran</span></div>
      <div style="display:flex;gap:4px;background:#F4F2EE;border-radius:14px;padding:2px">${avgToggle}</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px">${routeCards}</div>
  </div>`;

  // ── §cal2 · แถบเส้นทาง · คำอธิบายสี + ตัวกรอง (คลิกซ่อน/แสดง) ──
  const _hidRt=_calGetHiddenRoutes();
  //   เส้นทางที่มีเที่ยวออกขึ้นก่อน เรียงตามเวลาเรือออก · ที่ไม่ออกเลยไปต่อท้าย
  //   (ไม่งั้นเส้นทางนอกฤดูดันเส้นทางที่ใช้จริงหลุดออกนอกจอ)
  /* §calMarine · เช่นเดียวกับการ์ดด้านบน */
  const _calPOrd=(typeof LA_PIER_ORDER!=='undefined' && Array.isArray(LA_PIER_ORDER)) ? LA_PIER_ORDER : CAL_PIERS;
  const _calCfgKey=(r)=>{ const pi=_calPOrd.indexOf(r.pier), ri=ROUTES.findIndex(x=>x.id===r.id);
    return (pi<0?999:pi)*100000 + (ri<0?99999:ri); };
  const _rtSorted=ROUTES.filter(rt=>!laIsLandRoute(rt) && (calPier==='all'||rt.pier===calPier)).slice().sort((a,b)=>{
    const da=(routeStat[a.id]&&routeStat[a.id].days.size)?0:1;
    const db=(routeStat[b.id]&&routeStat[b.id].days.size)?0:1;
    if(da!==db) return da-db;
    /* §calStripOrder (2026-10-07) · เดิมเรียงตามเวลาเรือออก · เปลี่ยนเป็นลำดับโปรแกรมใน Config > Programs
       (ท่าตาม LA_PIER_ORDER แล้วตามตำแหน่งใน ROUTES) ให้ตรงกับการ์ดในมุมมอง Routes
       เส้นทางที่เดือนนี้ไม่มีเที่ยวยังไปต่อท้ายเหมือนเดิม */
    const ka=_calCfgKey(a), kb=_calCfgKey(b); if(ka!==kb) return ka-kb;
    return String(a.name||'').localeCompare(String(b.name||''));
  });
  const routeStrip2=`<div class="cal2-routes">`+_rtSorted.map(rt=>{
    const st=routeStat[rt.id];
    const dd=st?(st.srv?st.srv.days_active:st.days.size):0;   // w6-a: the server's days and free-per-day when it answered
    const dead=!dd;
    const per=dd?(st.srv&&st.srv.average_free?st.srv.average_free.day:Math.round(st.free/dd)):0;
    const col=dead?'#8a8a82':_calDk(rt.color,.45);
    const dep=((rt.times||[])[0]||'').trim();
    /* §calRcCol · ส่งสีของเส้นทางออกมาเป็นตัวแปร ให้ชั้นสกินหยิบไปใช้ได้
       ใช้ _calVivid ตัวเดียวกับที่ชิปในตารางใช้ สีในแถบกับในตารางจะได้เป็นสีเดียวกัน
       บนพื้นสว่างไม่มีใครอ่านตัวแปรพวกนี้ · ทาสีเดิมยังไงก็ยังเป็นอย่างนั้น */
    const _v=_calVivid(rt.color);
    const _rcv=`--rc:${rt.color};--rc-v:${_v};--rc-bg:${_calRgba(_v,.34)};--rc-bd:${_calRgba(_v,.70)};--rc-gl:${_calRgba(_v,.34)};`;
    return `<div class="cal2-rc${dead?' dead':''}${_hidRt.has(rt.id)?' off':''}" title="${rt.name}"
      onclick="${_hidRt.has(rt.id)?`calUnhideRoute('${rt.id}')`:`calHideRoute('${rt.id}')`}"
      style="${_rcv}${dead?'':`background:${_calRgba(rt.color,.07)};border-color:${_calRgba(rt.color,.30)}`}">
      <i style="background:${rt.color};${dead?'opacity:.4':''}"></i>
      <div><div style="font-size:11.5px;font-weight:${dead?500:600};color:${dead?ink[3]:ink[1]};line-height:1.25">${_calName(rt)}
        <span onclick="event.stopPropagation();calEditRouteName('${rt.id}')" title="Rename for the calendar" style="opacity:.34;font-size:11px;cursor:pointer;padding:0 2px">&#9998;</span></div>
        <div style="font-size:9.5px;color:${ink[3]};line-height:1.25">${PIER_LBL[rt.pier]||'?'} &middot; ${dead?'no trips':dd+' day'+(dd>1?'s':'')+(dep?' · '+dep:'')}</div></div>
      <div style="margin-left:6px;text-align:right"><div style="font-size:15px;font-weight:700;line-height:1;color:${col};font-family:'DM Mono',monospace">${dead?'—':per}</div>
        <div style="font-size:9px;color:${ink[3]};margin-top:2px">${dead?'':'free/day'}</div></div>
    </div>`;
  }).join('')+`</div>`;

  // ── §cal2 · ท่าที่ปิดทั้งเดือน · บอกครั้งเดียว ไม่ต้องซ้ำในทุกช่องวัน ──
  const _shutAll=piers.filter(p=>closedDaysPier[p]>=daysInMonth);
  const _openP=piers.filter(p=>closedDaysPier[p]<daysInMonth);
  // §calHead/§bar · แถบนี้ถูกยุบไปแล้ว · "คลิกวันไหนก็ได้" ย้ายไปอยู่แถวคำอธิบายล่าง
  //   ส่วนท่าที่ไม่มีเที่ยว อ่านได้จากชิปเส้นทางเหนือปฏิทิน ซึ่งบอกละเอียดกว่า
  const shutBar='';

  // ── §cal2 · ปฏิทินเต็มหน้า ────────────────────────────────────────
  /* §calChip · ความสด/ขนาด/สีตัวเลข ที่ผู้ใช้ตั้งไว้ · ใช้ทั้งชิปในช่องวันและคำอธิบายล่าง */
  const _chip=calChipCfg();
  const _chSz=CAL_CHIP_SZ[_chip.sz], _chIk=CAL_CHIP_INK[_chip.ik];
  const _chVst=(full)=>`min-width:${_chSz.h}px;height:${_chSz.h}px;padding:0 ${_chSz.p}px;font-size:${_chSz.f}px;`
    +`background:${full?_chIk.bgf:_chIk.bg};color:${full?_chIk.fgf:_chIk.fg}`;
  const _chSkin=(col)=>{ const v=_calVivid(col);
    return (_chip.st==='D') ? {bg:v, bd:v, c:'#fff'}
                            : {bg:_calRgba(v,.30), bd:_calRgba(v,.65), c:_calDk(v,.34)}; };
  const _w7bGrid=(typeof window.laOpsCalGrid==='function')?window.laOpsCalGrid(calYear,calMonth,calPier):null;   /* §w7b */
  let cells2='';
  for(let i=0;i<firstDay;i++) cells2+='<div class="cal2-cell pad"></div>';
  for(let d=1;d<=daysInMonth;d++){
    const ds=`${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const on=(d>=_rng.f && d<=_rng.t);
    const isToday=ds===TODAY_STR, isSel=ds===_sel;
    let rowsHtml='';
    if(on){
      // รวมทุกลำของเส้นทางเดียวกันเป็นแถวเดียว · เดิมแยกทีละลำ ชื่อซ้ำกันสองสามแถว
      const gmap={}; const shutToday=[];
      piers.forEach(pier=>{
        if(_calPierClosed(pier,ds)){ if(closedDaysPier[pier]<daysInMonth) shutToday.push(pier); return; }
        _calTripsFor(ds,pier).forEach(t=>{
          if(_hidRt.has(t.r.id)) return;
          const g=gmap[t.r.id]||(gmap[t.r.id]={r:t.r,free:0,cap:0,nb:0,wx:false,ch:false,dn:0,dnB:[]});
          g.free+=(t.weatherClosed?0:t.free); g.cap+=t.cap; g.nb++;
          if(t.weatherClosed) g.wx=true;
          if(t.isCharter) g.ch=true;
          /* §calDown · เรือของวันนั้นยังไม่พร้อม · ที่นั่งนับตามจริงแต่ต้องเตือน */
          if(t.boatDown){ g.dn++; if(g.dnB.indexOf(t.boatName)<0) g.dnB.push(t.boatName); }
        });
      });
      /* §w7b MARKED EDIT (ops/96-ops-w7b-cal-grid.js): the day's chips are the server's (availability/summary routes[].days[].boats[]:
         free seats, boats, weather, charter, boat-down, sold %); a pier closed today and a hidden route stay the browser's filters. */
      if(_w7bGrid){ Object.keys(gmap).forEach(k=>delete gmap[k]);
        piers.forEach(pier=>{ if(_calPierClosed(pier,ds)) return;
          (_w7bGrid[ds]||[]).forEach(x=>{ if(x.r.pier!==pier || _hidRt.has(x.r.id)) return;
            gmap[x.r.id]={r:x.r,free:x.free,cap:0,nb:x.nb,wx:x.wx,ch:x.ch,dn:x.dn,dnB:x.dnB,srv:true,pct:x.pct,full:x.full}; }); }); }
      // §เรียงตามเวลาเรือออก · เวลาเท่ากันเรียงตามชื่อ
      const list=Object.values(gmap).sort((a,b)=>{
        const dm=_calDepMin(a.r)-_calDepMin(b.r); if(dm) return dm;
        return String(a.r.name||'').localeCompare(String(b.r.name||''));
      });
      rowsHtml=list.map(g=>{
        const pct=g.srv?(g.pct||0):(g.cap>0?Math.round((g.cap-g.free)/g.cap*100):0);   /* §w7b */
        const full=g.srv?!!g.full:(g.free<=0 && g.cap>0);
        /* §calSkin · ในช่องวันโชว์แค่ที่นั่งว่างตัวเดียว เป็นวงกลมเขียวสด · หมดแล้วเป็นแดง
           ความจุกับ % ที่ขายไปอ่านได้จาก tooltip และจากแผงซ้าย */
        let vCls='cal2-v', vTxt=String(g.free);
        if(g.wx){ vCls='cal2-v wx'; vTxt='WX'; }
        else if(g.ch && g.free<=0){ vCls='cal2-v ch'; vTxt='CH'; }
        else if(full){ vCls='cal2-v full'; }
        const tip=`${g.r.name} · ${g.srv?(g.free+' seats free'):(g.free+' of '+g.cap+' seats free')} · ${pct}% sold`
          +(g.nb>1?` · ${g.nb} boats`:'')+(g.wx?' · weather cancelled':'')+(g.ch?' · charter':'')
          +(g.dn?` · ⚠ เรือยังไม่พร้อม ${g.dn===g.nb?'':'('+g.dn+' of '+g.nb+') '}· ${g.dnB.join(' · ')} — ที่นั่งขายได้แต่ต้องเปลี่ยนลำก่อนวันเดินทาง`:'');
        const sk=_chSkin(g.r.color);
        /* §calDown · ป้ายเล็ก ๆ บอกว่าวันนี้ยังไม่มีเรือที่พร้อม · ไม่เปลี่ยนสี chip
           สีของ chip คือสีเส้นทาง เปลี่ยนแล้วอ่านว่าเป็นคนละเส้นทาง */
        return `<div class="cal2-rw${g.dn?' dn':''}" title="${tip}" style="background:${sk.bg};border-color:${sk.bd};color:${sk.c}">
          <span class="cal2-n">${_calName(g.r)}</span>
          ${g.dn?`<span class="cal2-bdn" title="เรือยังไม่พร้อม">&#9888;</span>`:''}
          ${g.nb>1?`<span class="cal2-t">${g.nb}b</span>`:''}
          <span class="${vCls}" style="${_chVst(full)}">${vTxt}</span>
        </div>`;
      }).join('')
      // ท่าที่ปิดเฉพาะวันนี้ (ไม่ได้ปิดทั้งเดือน) ยังต้องบอก
      +shutToday.map(p=>`<div class="cal2-rw cal2-shut"><span class="cal2-n">Closed &middot; ${PIER_LBL[p]}</span></div>`).join('');
    }
    // §cal2e · อดีต = ก่อนวันนี้ · วันนี้ยังขายได้ ไม่นับ
    const isPast=(ds<TODAY_STR);
    const cls='cal2-cell'+(!on?' out':(isSel?' sel':(isToday?' today':(isPast?' past':''))));
    cells2+=`<div class="${cls}" ${on?`onclick="calSelDay('${ds}')"`:''}>
      <div class="cal2-ch"><span class="cal2-dn">${d}</span>${(on&&isToday&&!isSel)?'<span class="cal2-tb">TODAY</span>':''}</div>
      <div class="cal2-rows">${rowsHtml}</div>
    </div>`;
  }
  const _mo3=(MONTHS_EN[calMonth]||'').slice(0,3);
  const _rngLbl=(_rng.f===1 && _rng.t===daysInMonth)
    ? `Full month · ${daysInMonth} days`
    : `${_rng.f}–${_rng.t} ${_mo3} · ${_rng.t-_rng.f+1} days`;
  // §calHead · เส้นทางที่ "มีเที่ยวเดือนนี้ และไม่ได้ถูกซ่อน" · เหลือลำพังเส้นทางเดียวเมื่อไร หัวเดือนเปลี่ยนตาม
  const _visRt=_rtSorted.filter(rt=>{ const st=routeStat[rt.id]; return st && st.days.size && !_hidRt.has(rt.id); });
  const _mbOne=(_visRt.length===1)?_visRt[0]:null;
  /* §calSkin · หัวปฏิทิน · ชื่อเดือนซ้าย ป้ายสรุปขวา */
  /* §calChip · แผงตั้งค่าเล็ก ๆ · เปิดค้างไว้ได้ระหว่างลองกดหลายอัน */
  const _sgBtn=(key,cur,arr)=>`<div class="sg">`+arr.map(o=>
      `<button class="${o[0]===cur?'on':''}" onclick="calChipSet('${key}','${o[0]}')">${o[1]}</button>`).join('')+`</div>`;
  const _chipPop=`<div class="calx-cfgw">
      <button class="calx-cfg" onclick="calChipPop(event)" title="How route chips are coloured"><i></i>Chip style</button>
      <div class="calx-pop${window._calChipOpen?' on':''}" id="cal-chippop" onclick="event.stopPropagation()">
        <div class="ph">Chip style</div>
        ${_sgBtn('la_cal_chip',_chip.st,[['C','Tinted'],['D','Solid']])}
        <div class="ph">Seats number</div>
        ${_sgBtn('la_cal_chipsz',_chip.sz,[['M','M'],['L','L'],['XL','XL'],['XXL','XXL']])}
        <div class="ph">Number colour</div>
        ${_sgBtn('la_cal_chipink',_chip.ik,[['white','White'],['deep','Deep'],['ink','Ink'],['soft','Soft']])}
        <div class="pf">Route colours themselves are not changed here &mdash; only how strongly they are painted.
          Saved on this device.</div>
      </div>
    </div>`;
  const _stats=`<div class="st">`
    +`<span>Trips this month<b>${monthTrips}</b></span>`
    +`<span class="g">Seats free<b>${monthFree.toLocaleString()}</b></span>`
    +`<span>Avg / week<b>${weeklyAvg}</b></span>`
    +`<span>${_rngLbl}</span>`
    +_chipPop
   +`</div>`;
  const monthBar = _mbOne
    ? `<div class="cal2-mb"><div class="mo"><span class="bar" style="background:${_mbOne.color}"></span>${_calName(_mbOne)} &middot; ${MONTHS_EN[calMonth]} ${calYear}</div>${_stats}</div>`
    : `<div class="cal2-mb"><div class="mo">${MONTHS_EN[calMonth]} ${calYear}</div>${_stats}</div>`;

  /* §calSkin · แผงวันที่ทางซ้าย · ใช้ตัวจัดกลุ่มชุดเดียวกับช่องวัน จะได้ตรงกันเสมอ */
  const _selD=+String(_sel).slice(-2);
  const _selDT=new Date(_sel+'T12:00:00');
  const _DOWL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const _selGroups=(function(){
    const gmap={}, shut=[];
    piers.forEach(pier=>{
      if(_calPierClosed(pier,_sel)){ shut.push(pier); return; }
      _calTripsFor(_sel,pier).forEach(t=>{
        if(_hidRt.has(t.r.id)) return;
        const g=gmap[t.r.id]||(gmap[t.r.id]={r:t.r,free:0,cap:0,nb:0,wx:false,ch:false});
        g.free+=(t.weatherClosed?0:t.free); g.cap+=t.cap; g.nb++;
        if(t.weatherClosed) g.wx=true;
        if(t.isCharter) g.ch=true;
      });
    });
    return {list:Object.values(gmap).sort((a,b)=>{
      const dm=_calDepMin(a.r)-_calDepMin(b.r); if(dm) return dm;
      return String(a.r.name||'').localeCompare(String(b.r.name||''));
    }), shut:shut};
  })();
  const _selFree=_selGroups.list.reduce((a,g)=>a+g.free,0);
  const _sideCards=_selGroups.list.length
    ? _selGroups.list.map(g=>{
        const full=(g.free<=0 && g.cap>0);
        const dep=((g.r.times||[])[0]||'').trim();
        const pct=g.cap>0?Math.round((g.cap-g.free)/g.cap*100):0;
        /* §calChip2 · ใช้ความสดชุดเดียวกับชิปในช่องวัน · เลือก Solid แล้วต้องสดทั้งสองฝั่ง */
        const v=_calVivid(g.r.color), solid=(_chip.st==='D');
        const cBg = solid ? v : _calRgba(v,.16);
        const cBd = solid ? v : _calRgba(v,.42);
        const cTm = solid ? 'rgba(255,255,255,.22)' : _calRgba(v,.24);
        const cFg = solid ? '#fff' : _calDk(v,.34);
        const cNm = solid ? '#fff' : _calDk(v,.36);
        const cSv = full ? (solid?'#fff':'#B91C1C') : (solid?'#fff':_calDk(v,.28));
        return `<div class="calx-tc" onclick="calOpenDay('${_sel}')"
            title="${g.r.name} · ${g.free} of ${g.cap} seats free · ${pct}% sold"
            style="background:${cBg};border-color:${cBd}">
          <div class="r1">
            <span class="tm" style="background:${cTm};color:${cFg}">${dep||'--:--'}</span>
            <span class="pr" style="color:${cFg};opacity:.8">${PIER_NAME[g.r.pier]||g.r.pier||''}${g.nb>1?(' · '+g.nb+' boats'):''}</span>
          </div>
          <div class="r2"><span class="rn" style="color:${cNm}">${_calName(g.r)}</span>
            <span class="sv${full?' f':''}" style="color:${cSv}">${full?'FULL':g.free}</span></div>
        </div>`; }).join('')
    : `<div class="calx-empty">No trips scheduled on this day</div>`;
  const _sideShut=_selGroups.shut.length
    ? _selGroups.shut.map(p=>PIER_LBL[p]).join(' · ') : 'None';
  const calSide=`<div class="calx-side">
    <div class="calx-sh"><span class="t">Selected date</span>
      <button class="calx-now" onclick="calSelDay('${TODAY_STR}')">Today</button></div>
    <div class="calx-day">${_selD}</div>
    <div class="calx-dn2">${_DOWL[isNaN(_selDT)?0:_selDT.getDay()]}</div>
    <div class="calx-meta">${_selD} ${MONTHS_EN[calMonth]} ${calYear}<br>
      <b>${_selGroups.list.length} boat trip${_selGroups.list.length===1?'':'s'}</b> &middot; <b>${_selFree}</b> seats free</div>
    <hr class="calx-hr">
    <div class="calx-lhd"><span class="t">Boat schedules &amp; seats</span></div>
    <div class="calx-list">${_sideCards}</div>
    <div class="calx-foot">Closed piers today &middot; <b>${_sideShut}</b><br>
      Click a day in the calendar to change the date
      <button class="calx-more" onclick="calOpenDay('${_sel}')">Boat-level detail &rarr;</button></div>
  </div>`;

  const calLegend=`<div class="cal2-lg">
    <span>Chip colour = route</span>
    <span style="display:inline-flex;align-items:center;gap:5px"><b style="color:#B45309">&#9888;</b> เรือยังไม่พร้อม · ต้องเปลี่ยนลำ</span>
    <span style="display:inline-flex;align-items:center;gap:6px">Seats free
      <span style="display:inline-flex;align-items:center;justify-content:center;border-radius:999px;
        font-family:'DM Mono',monospace;font-weight:800;${_chVst(false)}">13</span></span>
    <span style="display:inline-flex;align-items:center;gap:6px">Sold out
      <span style="display:inline-flex;align-items:center;justify-content:center;border-radius:999px;
        font-family:'DM Mono',monospace;font-weight:800;${_chVst(true)}">0</span></span>
    <span>Sorted by departure time</span>
    <span style="margin-left:auto;color:#a5a29a">Click a day to select it &middot; the pencil on a route chip renames it here</span>
  </div>`;

  const calGrid2=`<div class="cal2-box">
    ${calSide}
    <div class="calx-pane">
      ${monthBar}
      <div class="cal2-wd">${WDS.map(w=>`<div>${w}</div>`).join('')}</div>
      <div class="cal2-grid">${cells2}</div>
      ${calLegend}
    </div>
  </div>`;
  const legend2='';   /* §calSkin · ย้ายเข้าไปอยู่ท้ายการ์ดปฏิทินแล้ว */
  const _legend2Old=`<div class="cal2-lg">
    <span>Card colour = route colour</span>
    <span style="display:inline-flex;align-items:center;gap:6px">Left bar = seats sold
      <span style="display:inline-block;width:56px;height:11px;border-radius:3px;background:rgba(31,77,44,.11);position:relative">
        <span style="position:absolute;left:0;top:0;bottom:0;width:62%;border-radius:3px 0 0 3px;background:rgba(31,77,44,.26)"></span></span></span>
    <span style="display:inline-flex;align-items:center;gap:6px">Seats free
      <span style="background:#DFF3E9;color:#0B6B4F;border-radius:7px;padding:1px 7px;font-weight:700;font-size:10.5px;font-family:'DM Mono',monospace">13</span>
      &middot; sold out <span style="background:#FBE0DE;color:#A32D2D;border-radius:7px;padding:1px 7px;font-weight:700;font-size:10px">Full</span></span>
    <span>Sorted by departure time</span>
    <span style="display:inline-flex;align-items:center;gap:6px">Past days dimmed
      <span style="display:inline-block;width:22px;height:11px;border-radius:3px;background:#EDEBE4"></span></span>
    <span style="margin-left:auto;color:#a5a29a">Click any day for boat-level detail &middot; pencil on a route chip renames it here</span>
  </div>`;

  // ── CALENDAR GRID (โหมด Matrix ยังใช้ของเดิม) ──
  const PINK_SOFT='#FCE5EC';
  const wdHdr=`<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-bottom:10px;padding:8px 6px;border-radius:10px;background:${PINK_SOFT};font-size:10.5px;color:#9F1B4F;text-align:center;font-weight:700;letter-spacing:.08em">${WDS.map(w=>`<div>${w}</div>`).join('')}</div>`;
  let cells='';
  for(let i=0;i<firstDay;i++) cells+=`<div style="min-height:92px;background:#FAFAF8;border-radius:10px;border:1px dashed rgba(0,0,0,.04)"></div>`;
  for(let d=1;d<=daysInMonth;d++){
    const ds=`${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday=ds===TODAY_STR;
    const isSel=ds===_sel;
    let inner='';
    let shownCount=0;
    piers.forEach(pier=>{
      if(shownCount>=3) return;
      const trips=_calTripsFor(ds, pier);
      // If pier closed AND no trips assigned at all → show "ปิด" badge
      if(_calPierClosed(pier,ds) && trips.length===0){
        const lbl = piers.length>1?`Closed ${PIER_LBL[pier]}`:'Closed';
        inner+=`<div style="display:flex;align-items:center;gap:4px;padding:3px 6px;background:#F1EFE8;border-radius:5px;margin-top:3px"><span style="width:3px;height:10px;background:#aaa;border-radius:2px;flex-shrink:0"></span><span style="font-size:9.5px;color:#888;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500">${lbl}</span></div>`;
        shownCount++;
        return;
      }
      trips.slice(0, Math.max(1, 3-shownCount)).forEach(({r,free,cap,routeClosed})=>{
        if(routeClosed){
          // Trip assigned on Program-closed day → show as warning (gray + ⚠)
          inner+=`<div style="display:flex;align-items:center;gap:4px;padding:3px 6px;background:#F1EFE8;border-radius:5px;margin-top:3px;opacity:.85" title="${r.name} · Program closed · ${free} free (off-season)">
            <span style="width:3px;height:10px;background:#aaa;border-radius:2px;flex-shrink:0"></span>
            <span style="font-size:9.5px;color:#888;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500">⚠ ${_calShortName(r.name)}</span>
            <span style="font-size:9.5px;font-weight:700;color:#888;font-family:'DM Mono',monospace">${free}</span>
          </div>`;
        } else {
          const pct=cap>0?Math.round((cap-free)/cap*100):0;
          const isFull=free<=0 && cap>0;
          const c=isFull?FOREST:colorFor(pct);
          const bg=isFull?'#BCE595':bgFor(pct);
          inner+=`<div style="display:flex;align-items:center;gap:4px;padding:3px 6px;background:${bg};border-radius:5px;margin-top:3px" title="${r.name} · ${isFull?'Full':free+' free'}">
            <span style="width:3px;height:10px;background:${r.color};border-radius:2px;flex-shrink:0"></span>
            <span style="font-size:9.5px;color:${c};flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500">${_calShortName(r.name)}</span>
            <span style="font-size:9.5px;font-weight:700;color:${c};font-family:'DM Mono',monospace">${isFull?'✕':free}</span>
          </div>`;
        }
        shownCount++;
      });
    });
    // More chips indicator if there are more trips than shown
    const totalTrips = piers.reduce((s,p)=>s+_calTripsFor(ds,p).length,0);
    if(totalTrips > shownCount){
      inner+=`<div style="margin-top:3px;font-size:9px;color:${ink[3]};text-align:center;font-weight:500">+${totalTrips-shownCount} more</div>`;
    }
    let cellStyle=`background:white;border:1px solid ${ink.line2};border-radius:10px;padding:7px 6px;min-height:92px;cursor:pointer;transition:all .12s`;
    if(isSel) cellStyle=`background:#FFF8F4;border:1.5px solid #C75A33;border-radius:10px;padding:7px 6px;min-height:92px;cursor:pointer;box-shadow:0 0 0 3px rgba(199,90,51,.08)`;
    else if(isToday) cellStyle=`background:#FFFCFA;border:1.5px solid #E8B59B;border-radius:10px;padding:7px 6px;min-height:92px;cursor:pointer`;
    const numColor=(isSel||isToday)?'#C75A33':ink[1];
    const numWeight=(isSel||isToday)?700:600;
    cells+=`<div style="${cellStyle}" onclick="showCalDay('${ds}')" onmouseover="if(!this.dataset.sel)this.style.borderColor='rgba(0,0,0,.16)'" onmouseout="if(!this.dataset.sel)this.style.borderColor='${(isSel||isToday)?(isSel?'#C75A33':'#E8B59B'):'rgba(0,0,0,.07)'}'">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px">
        <span style="font-size:13px;color:${numColor};font-weight:${numWeight};font-family:'DM Mono',monospace;letter-spacing:-.02em">${d}</span>
        ${isToday?'<span style="font-size:8.5px;color:#C75A33;font-weight:700;background:#FFE6D9;padding:1px 5px;border-radius:5px;letter-spacing:.04em;text-transform:uppercase">Today</span>':''}
      </div>
      ${inner}
    </div>`;
  }
  const calGrid=`<div class="cal-card" style="background:white;border-radius:14px;padding:14px;border:1px solid ${ink.line2}">
    ${wdHdr}
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">${cells}</div>
    <div style="display:flex;gap:14px;font-size:10px;color:${ink[2]};margin-top:10px;align-items:center;flex-wrap:wrap;padding-top:8px;border-top:1px solid ${ink.line2}">
      <div style="display:flex;align-items:center;gap:4px"><div style="width:8px;height:8px;border-radius:2px;background:${FOREST}"></div>Full</div>
      <div style="display:flex;align-items:center;gap:4px"><div style="width:8px;height:8px;border-radius:2px;background:#3B6D11"></div>Selling</div>
      <div style="display:flex;align-items:center;gap:4px"><div style="width:8px;height:8px;border-radius:2px;background:#8A6A0B"></div>Medium</div>
      <div style="display:flex;align-items:center;gap:4px"><div style="width:8px;height:8px;border-radius:2px;background:#B4600F"></div>Under-sold</div>
      <div style="display:flex;align-items:center;gap:4px"><div style="width:8px;height:8px;border-radius:2px;background:#A32D2D"></div>Many free</div>
      <div style="display:flex;align-items:center;gap:4px"><div style="width:8px;height:8px;border-radius:2px;background:#aaa"></div>Closed</div>
      <div style="display:flex;align-items:center;gap:6px;margin-left:auto;background:${LIME_SOFT};padding:4px 10px;border-radius:14px"><span style="color:${LIME_DARK};font-size:10px;font-weight:500">Month avg</span><span style="color:${FOREST};font-weight:700;font-size:11px">${weeklyAvg} free/week</span></div>
    </div>
  </div>`;

  // ── SIDE PANEL ──
  const selDateObj=new Date(_sel);
  const selFmtTitle=selDateObj.toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long'});
  const selIsToday=_sel===TODAY_STR;
  // Week stats (Sun–Sat of selected day)
  const selDow=selDateObj.getDay();
  const weekStartD=new Date(selDateObj); weekStartD.setDate(weekStartD.getDate()-selDow);
  const weekEndD=new Date(weekStartD); weekEndD.setDate(weekEndD.getDate()+6);
  let weekFree=0, weekTrips=0, weekDays=0;
  for(let i=0;i<7;i++){
    const wd=new Date(weekStartD); wd.setDate(wd.getDate()+i);
    const wds=fmt(wd);
    const inMonth=wds.startsWith(viewMonth);
    const st=inMonth?dayStat[wds]:null;
    if(st){ weekFree+=st.free; weekTrips+=st.trips; if(st.trips>0) weekDays++; }
    else {
      let hasTrip=false;
      piers.forEach(pier=>{
        if(_calPierClosed(pier,wds)) return;
        _calTripsFor(wds,pier).forEach(({free,routeClosed})=>{ if(routeClosed) return; weekFree+=free; weekTrips++; hasTrip=true; });
      });
      if(hasTrip) weekDays++;
    }
  }
  const weekAvgPerDay=weekDays>0?Math.round(weekFree/weekDays):0;
  const wsM=weekStartD.getDate(), wsMon=weekStartD.getMonth();
  const weM=weekEndD.getDate(), weMon=weekEndD.getMonth();
  const weekRange=wsMon===weMon?`${wsM}–${weM} ${MONTHS_TH_SHORT[wsMon]}`:`${wsM} ${MONTHS_TH_SHORT[wsMon]} – ${weM} ${MONTHS_TH_SHORT[weMon]}`;

  // Apply same hidden-routes filter as Matrix view → Selected day only shows visible routes
  const _hiddenRoutesPanel = _calGetHiddenRoutes();
  const panelSections=piers.map(pier=>{
    const isClosed=_calPierClosed(pier,_sel);
    const isPanwa=pier==='panwa';
    const tripsAll=_calTripsFor(_sel, pier);
    const trips=tripsAll.filter(t => !_hiddenRoutesPanel.has(t.r.id));
    const hiddenCnt = tripsAll.length - trips.length;
    const validTrips=trips.filter(t=>!t.routeClosed);
    const closedTrips=trips.filter(t=>t.routeClosed);
    const headerHTML=`<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><div style="width:20px;height:20px;border-radius:50%;background:${isPanwa?FOREST:PIER_COL[pier]};color:${isPanwa?LIME:'white'};display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:700">${PIER_LBL[pier]}</div><span style="font-size:12px;font-weight:600;color:${isPanwa?FOREST:ink[1]}">${PIER_NAME[pier]||pier}${laIsLandPier(pier)?'':' Pier'}</span>`;   // §otherPier
    // Empty + closed pier → show "ปิดทั้งท่า" message
    if(isClosed && trips.length===0){
      return `<div style="margin-top:14px;padding-bottom:12px;border-bottom:1px solid ${ink.line2}">
        ${headerHTML}<span style="margin-left:auto;font-size:10px;color:${ink[2]}">Pier closed</span></div>
        <div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:#F1EFE8;border-radius:8px"><div style="width:4px;height:24px;background:#aaa;border-radius:2px"></div><span style="font-size:11px;color:${ink[2]}">Closed · Program</span></div>
      </div>`;
    }
    if(!trips.length){
      return `<div style="margin-top:14px;padding-bottom:12px;border-bottom:1px solid ${ink.line2}">
        ${headerHTML}<span style="margin-left:auto;font-size:10px;color:${ink[3]}">No trips</span></div>
        <div style="padding:8px 10px;font-size:11px;color:${ink[3]}">—</div>
      </div>`;
    }
    const totalFree=validTrips.reduce((s,t)=>s+(t.weatherClosed?0:t.free),0);
    const wxTripsCnt=validTrips.filter(t=>t.weatherClosed).length;
    // Group trips by route — same route's boats are combined into one card
    const _groupByRoute=(trips)=>{
      const map={};
      trips.forEach(t=>{
        if(!map[t.r.id]) map[t.r.id]={r:t.r, items:[]};
        map[t.r.id].items.push(t);
      });
      return Object.values(map);
    };
    const validGroups = _groupByRoute(validTrips);
    const closedGroups = _groupByRoute(closedTrips);

    const renderGroup=(g, isClosedGroup)=>{
      const r=g.r;
      const items=g.items;
      // Weather-cancelled route → show cancellation summary instead of free seats
      if(!isClosedGroup && items.some(t=>t.weatherClosed)){
        const wc=(typeof bookingV2WeatherCountsFor==='function')?bookingV2WeatherCountsFor(r.id,_sel):{cancelled:0,rescheduled:0,pending:0,total:0};
        const boatNames=items.map(t=>t.b.name).join(', ');
        return `<div style="padding:10px;border-radius:8px;border:1px solid #E89A92;background:#FDEEEC;margin-bottom:6px">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:4px;height:30px;background:#A32D2D;border-radius:2px"></div>
            <div style="flex:1;min-width:0">
              <div style="font-size:12.5px;font-weight:700;color:#A32D2D;line-height:1.25">&#9928; ${r.name}</div>
              <div style="font-size:10px;color:#9a3b30;margin-top:1px">${(typeof bookingV2CxlInfo==='function'&&bookingV2CxlInfo(r.id,_sel))?bookingV2CxlInfo(r.id,_sel).lbl:'Cancelled'} · ${boatNames}</div>
            </div>
            <div style="text-align:right">
              <div style="font-size:20px;font-weight:700;color:#A32D2D;line-height:1;font-family:'DM Mono',monospace">${wc.total}</div>
              <div style="font-size:9px;color:#9a3b30">pax affected</div>
            </div>
          </div>
          <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">
            <span style="font-size:10px;font-weight:600;background:#fff;border:1px solid #E89A92;color:#185FA5;padding:3px 9px;border-radius:7px">&#8635; Rescheduled ${wc.rescheduled}</span>
            <span style="font-size:10px;font-weight:600;background:#fff;border:1px solid #E89A92;color:#A32D2D;padding:3px 9px;border-radius:7px">&#10005; Cancelled ${wc.cancelled}</span>
            ${wc.pending>0?`<span style="font-size:10px;font-weight:600;background:#fff;border:1px solid #E89A92;color:#7A4A00;padding:3px 9px;border-radius:7px">&#8230; Pending ${wc.pending}</span>`:''}
          </div>
        </div>`;
      }
      // Charter boats are excluded from the seat free/cap calc (whole boat taken · not sellable seats)
      const _seatItems=items.filter(t=>!t.isCharter);
      const totalFreeG=_seatItems.reduce((s,t)=>s+t.free,0);
      const totalCapG=_seatItems.reduce((s,t)=>s+t.cap,0);
      const totalBookedG=_seatItems.reduce((s,t)=>s+t.booked,0);
      const pct=totalCapG>0?Math.round(totalBookedG/totalCapG*100):0;
      const isFull=totalFreeG<=0 && totalCapG>0;
      const c=isClosedGroup?'#888':(isFull?'#A32D2D':colorFor(pct));
      const bg=isClosedGroup?'#F1EFE8':'';
      const border=isClosedGroup?'1px solid rgba(0,0,0,.04)':`1px solid ${ink.line2}`;
      const rs=routeStat[r.id];
      const routeAvg=rs && rs.days.size>0 ? Math.round(rs.free/rs.days.size) : 0;
      let diffLabel='', diffColor=ink[2];
      if(!isClosedGroup && routeAvg>0){
        const diff=Math.round((totalFreeG-routeAvg)/routeAvg*100);
        if(diff>=10){ diffLabel=`▴ +${diff}% vs avg`; diffColor=FOREST; }
        else if(diff<=-10){ diffLabel=`▾ ${diff}% vs avg`; diffColor='#A32D2D'; }
        else { diffLabel='~ at avg'; diffColor=ink[2]; }
      }
      // Boat sub-rows (always show when >= 1 boat — when 1 boat we can skip header detail but keep card)
      const boatRowsHtml = items.map(t=>{
        const bAvatar=(typeof getBoatColor==='function'?getBoatColor(t.b.id):{bg:'#eee',text:'#666'});
        let rightHtml;
        if(t.isCharter){
          // chartered whole boat → show a Charter badge + the charter pax (not free seats)
          rightHtml = `<span style="font-size:8px;font-weight:700;color:#5B289A;background:#EEEAFB;border:1px solid #D5C9F0;padding:1px 6px;border-radius:5px;letter-spacing:.02em">เหมาลำ</span><span style="font-size:12px;font-weight:700;color:#5B289A;font-family:'DM Mono',monospace;letter-spacing:-.01em">${t.booked}</span><span style="font-size:9px;color:${ink[4]}">/ ${t.cap}</span>`;
        } else {
          const bPct=t.cap>0?Math.round(t.booked/t.cap*100):0;
          const bColor=isClosedGroup?'#888':(t.free<=0&&t.cap>0?'#A32D2D':colorFor(bPct));
          rightHtml = `<span style="font-size:12px;font-weight:700;color:${bColor};font-family:'DM Mono',monospace;letter-spacing:-.01em">${t.free<=0?'✕':t.free}</span><span style="font-size:9px;color:${ink[4]}">/ ${t.cap}</span>`;
        }
        return `<div style="display:flex;align-items:center;gap:8px;padding:5px 4px 5px 0;border-bottom:1px solid ${ink.line2}">
          <span style="display:inline-flex;align-items:center;height:18px;padding:0 8px;border-radius:9px;background:${bAvatar.bg};color:${bAvatar.text};font-size:9.5px;font-weight:700;flex-shrink:0;white-space:nowrap">${t.b.name}</span>
          <span style="font-size:9.5px;color:${ink[3]};font-family:'DM Mono',monospace">${(r.times||[]).join(' / ')||'—'}</span>
          <span style="flex:1"></span>
          ${rightHtml}
        </div>`;
      }).join('');
      // Remove last border
      const boatRowsFinal = boatRowsHtml.replace(/border-bottom:1px solid [^"]+;"(?=[^"]*<\/div>(?:(?!<div ).)*$)/, '"');
      const showSubRows = items.length >= 1;  // always show — keeps consistent UI
      return `<div style="padding:10px;border-radius:8px;border:${border};margin-bottom:6px;${bg?`background:${bg};`:''}">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:4px;height:30px;background:${isClosedGroup?'#aaa':r.color};border-radius:2px"></div>
          <div style="flex:1;min-width:0">
            <div style="font-size:12.5px;font-weight:600;color:${isClosedGroup?'#666':ink[1]};line-height:1.25">${isClosedGroup?'⚠ ':''}${r.name}</div>
            <div style="font-size:10px;color:${ink[2]};margin-top:1px">${items.length} boat${items.length>1?'s':''} · ${(r.times||[]).join(' / ')||'—'}${isClosedGroup?' · Program closed (off-season)':''}</div>
            ${!isClosedGroup?`<div style="margin-top:5px;height:3px;background:#F1EFE8;border-radius:2px;overflow:hidden"><div style="width:${pct}%;height:100%;background:${c}"></div></div>`:''}
          </div>
          <div style="text-align:right">
            <div style="font-size:20px;font-weight:700;color:${c};line-height:1;font-family:'DM Mono',monospace;letter-spacing:-.02em">${isFull?'✕':totalFreeG}</div>
            <div style="font-size:9px;color:${ink[4]}">/ ${totalCapG} free</div>
          </div>
        </div>
        ${showSubRows ? `<div style="margin-top:8px;padding-top:6px;border-top:1px dashed ${ink.line};display:flex;flex-direction:column">${boatRowsFinal}</div>` : ''}
        ${!isClosedGroup && routeAvg>0?`<div style="margin-top:8px;display:flex;align-items:center;gap:6px;padding:5px 8px;background:#F4F2EE;border-radius:6px">
          <span style="font-size:9px;color:${ink[3]}">Route avg</span>
          <span style="font-size:10px;color:${FOREST};font-weight:600">${routeAvg} free/day</span>
          <span style="margin-left:auto;font-size:9px;color:${diffColor};font-weight:600">${diffLabel}</span>
        </div>`:''}
      </div>`;
    };

    const validRows=validGroups.map(g=>renderGroup(g, false)).join('');
    const closedRows=closedGroups.length?`
      <div style="margin-top:8px;padding-top:8px;border-top:1px dashed ${ink.line};display:flex;align-items:center;gap:6px"><span style="font-size:9px;color:${ink[3]};text-transform:uppercase;letter-spacing:.05em;font-weight:600">⚠ Off-season · Program closed</span><span style="font-size:9px;color:${ink[3]}">(${closedTrips.length})</span></div>
      ${closedGroups.map(g=>renderGroup(g, true)).join('')}
    `:'';
    return `<div style="margin-top:14px">
      ${headerHTML}<span style="margin-left:auto;font-size:10px;background:${isPanwa?LIME_SOFT:'#F4F2EE'};color:${isPanwa?FOREST:ink[2]};padding:2px 8px;border-radius:10px;font-weight:600">${validTrips.length} trips · ${totalFree} free${wxTripsCnt>0?` · ${wxTripsCnt} &#9928; cancelled`:''}${closedTrips.length?` · +${closedTrips.length} ⚠`:''}</span>${hiddenCnt>0?`<span title="${hiddenCnt} trip(s) hidden via Matrix route hide" style="margin-left:5px;font-size:9px;background:#FFFAF5;color:#854F0B;padding:2px 7px;border-radius:9px;font-weight:600;border:1px solid #F0C8B0">+${hiddenCnt} hidden</span>`:''}</div>
      ${validRows}${closedRows}
    </div>`;
  }).join('');
  const panelInner=`
    <div>
      <div style="font-size:10px;color:${ink[4]};text-transform:uppercase;letter-spacing:.05em">Selected day</div>
      <div style="display:flex;align-items:center;gap:8px;margin-top:2px;flex-wrap:wrap"><div style="font-size:22px;font-weight:700;color:${ink[1]};line-height:1.1">${selFmtTitle}</div>${selIsToday?`<span style="background:${LIME};color:${FOREST};font-size:10px;font-weight:600;padding:3px 10px;border-radius:14px">Today</span>`:''}</div>
    </div>
    <div style="margin-top:12px;background:${LIME_SOFT};border:1px solid #C8E29A;border-radius:10px;padding:10px 12px;display:flex;align-items:center;gap:10px">
      <div style="flex:1"><div style="font-size:10px;color:${LIME_DARK};font-weight:500">This week (${weekRange})</div><div style="font-size:11px;color:${FOREST};margin-top:2px;font-weight:600">Avg ${weekAvgPerDay} free/day · ${weekTrips} trips</div></div>
      <div style="text-align:right"><div style="font-size:20px;font-weight:700;color:${FOREST};line-height:1">${weekFree}</div><div style="font-size:9px;color:${LIME_DARK}">Week total</div></div>
    </div>
    ${panelSections}`;
  const panel=`<div class="cal-card" style="background:white;border-radius:14px;padding:14px 16px;border:1px solid ${ink.line2}">${panelInner}</div>`;

  // ── ROUTE MATRIX VIEW ──
  // Rows = routes (filtered by pier + hidden); Cols = each day of month; Cells = free seats
  let matrixGrid = '';
  {
    const hiddenRoutes = _calGetHiddenRoutes();
    /* §calMarine · เช่นเดียวกับการ์ดด้านบน · ตัวเลข "N / M routes" จึงนับเฉพาะฝั่งเรือ */
    const matrixRoutesAll = ROUTES.filter(rt => !laIsLandRoute(rt) && (calPier==='all' || rt.pier===calPier));
    const matrixRoutes = matrixRoutesAll.filter(rt => !hiddenRoutes.has(rt.id));
    const hiddenInScope = matrixRoutesAll.filter(rt => hiddenRoutes.has(rt.id));
    // Build day-of-week labels for header
    const _wd = ['S','M','T','W','T','F','S'];
    // Day column headers
    let dayHdrs = '';
    for(let d=1; d<=daysInMonth; d++){
      const ds = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const dt = new Date(calYear, calMonth, d);
      const wd = _wd[dt.getDay()];
      const isWknd = dt.getDay()===0 || dt.getDay()===6;
      const isToday = ds === TODAY_STR;
      const isSel = ds === _sel;
      // Soft selected: pill on number + very subtle column tint, no hard borders
      const headerBg = isSel ? '#FFF6F0' : (isToday ? '#FFFAF5' : (isWknd ? '#FCEBEB22' : 'transparent'));
      const wdCol = isSel ? '#C75A33' : (isToday ? '#C75A33' : (isWknd ? '#9F1B4F' : ink[2]));
      // Day number: selected -> pill (coral bg, white text); today -> coral text; default -> ink
      const dayNumHtml = isSel
        ? `<div style="display:inline-block;background:#C75A33;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:9px;font-family:'DM Mono',monospace;letter-spacing:-.01em">${d}</div>`
        : `<div style="font-size:11.5px;font-weight:${isToday?700:600};color:${isToday?'#C75A33':ink[1]};font-family:'DM Mono',monospace;letter-spacing:-.02em">${d}</div>`;
      dayHdrs += `<th style="padding:6px 2px;text-align:center;background:${headerBg};border-bottom:1.5px solid ${ink.line};min-width:32px;cursor:pointer;transition:background .12s" onclick="showCalDay('${ds}')">
        ${dayNumHtml}
        <div style="font-size:8px;color:${wdCol};opacity:.75;font-weight:600;margin-top:${isSel?3:1}px;letter-spacing:.04em">${wd}</div>
      </th>`;
    }
    // Body rows
    let matrixBody = '';
    matrixRoutes.forEach(rt => {
      const totals = routeStat[rt.id] || null;
      let totalsLbl = 'no trips this month';
      if(totals){
        if(totals.trips > 0 && totals.offTrips > 0){
          totalsLbl = `${totals.trips}t · ${totals.free} free · +${totals.offTrips}⚠ off-season`;
        } else if(totals.trips > 0){
          totalsLbl = `${totals.trips}t · ${totals.free} free`;
        } else if(totals.offTrips > 0){
          totalsLbl = `${totals.offTrips}⚠ off-season · ${totals.offFree} free`;
        }
      }
      let row = `<tr class="rt-matrix-row">
        <td style="padding:8px 10px;background:#fafaf8;border-right:1.5px solid ${ink.line};border-bottom:1px solid ${ink.line2};position:sticky;left:0;z-index:2;min-width:170px">
          <div style="display:flex;align-items:center;gap:6px;position:relative">
            <span style="width:3px;height:24px;background:${rt.color};border-radius:2px;flex-shrink:0"></span>
            <div style="min-width:0;flex:1">
              <div style="font-size:11.5px;font-weight:600;color:${ink[1]};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.2">${rt.name}</div>
              <div style="font-size:9px;color:${ink[3]};margin-top:1px;font-family:'DM Mono',monospace">${rt.id} · ${PIER_LBL[rt.pier]||'?'} · ${totalsLbl}</div>
            </div>
            <button class="rt-matrix-hide-btn" onclick="event.stopPropagation();calHideRoute('${rt.id}')" title="Hide this route from matrix" style="background:transparent;border:none;color:${ink[3]};cursor:pointer;font-size:14px;padding:2px 6px;border-radius:5px;opacity:0;transition:opacity .12s;flex-shrink:0">×</button>
          </div>
        </td>`;
      for(let d=1; d<=daysInMonth; d++){
        const ds = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
        const dt = new Date(calYear, calMonth, d);
        const isWknd = dt.getDay()===0 || dt.getDay()===6;
        const isSel = ds === _sel;
        const isToday = ds === TODAY_STR;
        const rd = (routeDay[rt.id]||{})[ds];
        const pierClosedDay = dayStat[ds] && dayStat[ds].closed[rt.pier];
        const routeClosedByProgram = (() => {
          const _s = getDayStatus(rt, ds);
          return _s && _s.type==='closed';
        })();
        let cellHtml = '';
        // Soft selected: subtle bg tint on empty/closed cells; colored cells keep their tier color (don't over-tint)
        const selectedTint = isSel ? '#FFF6F0' : '';
        const wxClosedCell = (typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(rt.id, ds));
        if(wxClosedCell){
          // Weather-cancelled → red closed cell (overrides free-seat display)
          const bg = isSel ? '#FBE0DB' : '#FCEBEB';
          cellHtml = `<td title="${(typeof bookingV2CxlInfo==='function'&&bookingV2CxlInfo(rt.id,ds))?bookingV2CxlInfo(rt.id,ds).lbl:'Cancelled'} · ${rt.name} · ${ds}" onclick="showCalDay('${ds}')" style="text-align:center;background:${bg};color:#A32D2D;font-size:11px;font-weight:700;font-family:'DM Mono',monospace;border:0.5px solid #E89A92;cursor:pointer;padding:4px 2px">&#9928;</td>`;
        } else if(!rd && (pierClosedDay || routeClosedByProgram)){
          // Closed: gray with "x"
          const bg = isSel ? '#F1EFE899' : '#F1EFE8';
          cellHtml = `<td title="Closed · ${rt.name} · ${ds}" onclick="showCalDay('${ds}')" style="text-align:center;background:${bg};color:#aaa;font-size:11px;font-family:'DM Mono',monospace;border:0.5px solid ${ink.line2};cursor:pointer;padding:4px 2px">×</td>`;
        } else if(!rd){
          // No trip · still surface seat-locks held in advance
          const bg = isSel ? selectedTint : (isWknd ? '#FCEBEB11' : '#fff');
          const lkN = (typeof bookingV2LockedTotal==='function') ? bookingV2LockedTotal(rt.id, ds) : 0;
          const lkMark = lkN>0 ? `<span style="display:block;font-size:8px;color:#C0392B;font-weight:700;line-height:1;margin-top:1px">&#128274;${lkN}</span>` : '';
          cellHtml = `<td title="No trips · ${rt.name} · ${ds}${lkN>0?` · ${lkN} locked by sales`:''}" onclick="showCalDay('${ds}')" style="text-align:center;background:${bg};color:#ddd;font-size:11px;font-family:'DM Mono',monospace;border:0.5px solid ${ink.line2};cursor:pointer;padding:4px 2px">${lkN>0?'<span style="color:#ddd">—</span>':'—'}${lkMark}</td>`;
        } else {
          const free = rd.free;
          const cap = rd.cap;
          const pct = rd.srvPct!=null ? rd.srvPct : (cap>0 ? Math.round((cap-free)/cap*100) : 0);   // w6-a: the server's sold %
          const isFull = free<=0 && cap>0;
          // Off-season trip: amber warning style (not gray — gray was confusing with "closed")
          const c = rd.routeClosed ? '#A05A1A' : (isFull ? FOREST : colorFor(pct));
          const bg = rd.routeClosed ? '#FFF6E5' : (isFull ? '#BCE595' : bgFor(pct));
          const extraBorder = rd.routeClosed ? 'border:1px dashed #E5A847;' : `border:0.5px solid ${ink.line2};`;
          const display = isFull ? '✕' : free;
          const warn = rd.routeClosed ? '⚠' : '';
          const lk = (typeof bookingV2LockedTotal==='function') ? bookingV2LockedTotal(rt.id, ds) : 0;
          const lkMark = lk>0 ? `<span style="display:block;font-size:8px;color:#C0392B;font-weight:700;line-height:1;margin-top:1px">&#128274;${lk}</span>` : '';
          // For colored cells, selection is hinted only by a subtle inset shadow on top/bottom edges (column markers)
          const selHint = isSel ? 'box-shadow:inset 0 1.5px 0 #C75A33aa, inset 0 -1.5px 0 #C75A33aa;' : '';
          const todayHint = isToday && !isSel ? 'box-shadow:inset 0 0 0 1.5px #E8B59B;' : '';
          cellHtml = `<td title="${rt.name} · ${ds} · ${rd.routeClosed?'⚠ Off-season · ':''}${free}/${cap} free · ${pct}% full${lk>0?` · ${lk} locked by sales`:''}" onclick="showCalDay('${ds}')" style="text-align:center;background:${bg};color:${c};font-size:11px;font-weight:700;font-family:'DM Mono',monospace;${extraBorder}cursor:pointer;padding:4px 2px;${selHint}${todayHint}">${warn}${display}${lkMark}</td>`;
        }
        matrixBody += '';
        row += cellHtml;
      }
      row += '</tr>';
      matrixBody += row;
    });
    // Hidden routes manage panel (toggled by user)
    const showHidePanel = window._calShowHidePanel === true;
    const hidePanelHtml = (hiddenInScope.length > 0 || showHidePanel) ? `
      <div style="background:#FFFAF5;border:1px solid #F0C8B0;border-radius:8px;padding:8px 12px;margin-bottom:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:10.5px;color:#854F0B;font-weight:600">${hiddenInScope.length} route${hiddenInScope.length!==1?'s':''} hidden</span>
        <button onclick="calToggleHidePanel()" style="background:transparent;border:1px solid #E8B59B;color:#854F0B;font-family:inherit;font-size:10px;font-weight:600;padding:3px 9px;border-radius:6px;cursor:pointer">${showHidePanel?'Hide panel':'Manage'}</button>
        ${hiddenInScope.length>0?`<button onclick="calShowAllRoutes()" style="background:#854F0B;border:none;color:#fff;font-family:inherit;font-size:10px;font-weight:600;padding:3px 10px;border-radius:6px;cursor:pointer">Show all</button>`:''}
        ${showHidePanel?`<div style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;padding-top:8px;border-top:1px dashed #E8B59B">${
          matrixRoutesAll.map(rt=>{
            const isHidden = hiddenRoutes.has(rt.id);
            return `<button onclick="${isHidden?`calUnhideRoute('${rt.id}')`:`calHideRoute('${rt.id}')`}" style="background:${isHidden?'#fff':'#F4F2EE'};border:1px solid ${isHidden?'#E8B59B':'rgba(0,0,0,.1)'};color:${isHidden?'#854F0B':ink[2]};font-family:inherit;font-size:10px;font-weight:500;padding:3px 9px;border-radius:14px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;text-decoration:${isHidden?'line-through':'none'}">
              <span style="width:6px;height:6px;border-radius:50%;background:${rt.color}"></span>${rt.name}
            </button>`;
          }).join('')
        }</div>`:''}
      </div>` : '';

    matrixGrid = `<style>.rt-matrix-row:hover .rt-matrix-hide-btn{opacity:.7!important}.rt-matrix-row .rt-matrix-hide-btn:hover{opacity:1!important;background:#FBE9E9!important;color:#A32D2D!important}</style>
    <div class="cal-card" style="background:white;border-radius:14px;padding:12px;border:1px solid ${ink.line2}">
      ${hidePanelHtml}
      <div style="font-size:10.5px;color:${ink[2]};margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
        <span><strong style="color:${ink[1]}">${matrixRoutes.length}</strong>${hiddenInScope.length?`<span style="color:${ink[3]}"> / ${matrixRoutesAll.length}</span>`:''} routes × <strong style="color:${ink[1]}">${daysInMonth}</strong> days · numbers = free seats of that day · click cell to select day · hover row to hide</span>
        <div style="display:flex;align-items:center;gap:10px;font-size:10px">
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:#CFE9AC;border:0.5px solid ${ink.line2};border-radius:2px"></span>Full</span>
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:${LIME_SOFT};border:0.5px solid ${ink.line2};border-radius:2px"></span>Selling</span>
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:#FAF0C8;border:0.5px solid ${ink.line2};border-radius:2px"></span>Medium</span>
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:#FBE1C6;border:0.5px solid ${ink.line2};border-radius:2px"></span>Under-sold</span>
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:#FBE9E9;border:0.5px solid ${ink.line2};border-radius:2px"></span>Many free</span>
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:#F1EFE8;border:0.5px solid ${ink.line2};border-radius:2px;color:#aaa;font-size:8px;text-align:center;font-family:'DM Mono'">×</span>Closed</span>
          <span style="display:inline-flex;align-items:center;gap:4px"><span style="width:10px;height:10px;background:#fff;border:0.5px solid ${ink.line2};border-radius:2px;color:#ddd;font-size:8px;text-align:center">—</span>No trips</span>
        </div>
      </div>
      ${matrixRoutes.length===0 ? `<div style="padding:30px;text-align:center;color:${ink[3]};font-size:12px;background:#fafaf8;border-radius:10px">All routes are hidden · <button onclick="calShowAllRoutes()" style="background:#0F6E56;color:#fff;border:none;font-family:inherit;font-size:11px;font-weight:600;padding:5px 12px;border-radius:6px;cursor:pointer;margin-left:6px">Show all</button></div>` : `<div style="overflow-x:auto;border:1px solid ${ink.line2};border-radius:10px">
        <table style="border-collapse:collapse;width:100%;min-width:${170 + daysInMonth*34}px">
          <thead><tr><th style="padding:6px 10px;background:#fafaf8;border-bottom:1.5px solid ${ink.line};border-right:1.5px solid ${ink.line};text-align:left;font-size:9.5px;font-weight:700;color:${ink[2]};text-transform:uppercase;letter-spacing:.04em;position:sticky;left:0;z-index:3;min-width:170px">Route</th>${dayHdrs}</tr></thead>
          <tbody>${matrixBody}</tbody>
        </table>
      </div>`}
    </div>`;
  }

  // ── PROJECT RIBBON · active/scheduled projects with dates overlapping this month ──
  let projRibbon = '';
  if(typeof FL_PROJECTS!=='undefined' && FL_PROJECTS && FL_PROJECTS.length){
    const mStart = `${calYear}-${String(calMonth+1).padStart(2,'0')}-01`;
    const mEnd   = `${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(daysInMonth).padStart(2,'0')}`;
    const monthProj = FL_PROJECTS.filter(p=>{
      if(p.status==='completed'||p.status==='cancelled') return false;
      if(!p.planFrom) return false;
      const effEnd = p.planTo || '9999-12-31'; // Open-ended → treat as far-future
      return p.planFrom<=mEnd && effEnd>=mStart;
    });
    if(monthProj.length){
      const COL = {inprogress:'#F59E0B', on_hold:'#B45309', planned:'#3A6FF7'};
      const SOFT = {inprogress:'#FEF3CD', on_hold:'#FFFBEB', planned:'#EEF3FF'};
      const ICONNAME = {inprogress:'wrench', on_hold:'pause', planned:'calendar'};
      const chips = monthProj.sort((a,b)=>(a.planFrom||'').localeCompare(b.planFrom||'')).map(p=>{
        const boat = (typeof BOATS!=='undefined')?BOATS.find(b=>b.id===p.boatId):null;
        const c = COL[p.status]||COL.planned;
        const s = SOFT[p.status]||SOFT.planned;
        const icName = ICONNAME[p.status]||ICONNAME.planned;
        const ic = typeof flProjIcon==='function'?flProjIcon(icName,11,c,2):'';
        const fromD = p.planFrom.slice(8); const toD = p.planTo ? p.planTo.slice(8) : 'Open';
        return `<button onclick="_selProjId='${p.id}';nav(document.querySelector('[data-view=\\'fl-projects\\']'))" style="background:${s};color:${c};border:1px solid ${c}33;border-radius:14px;padding:4px 11px;font-size:11px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font-family:Manrope,sans-serif" title="${p.name}">${ic} ${p.no} · ${boat?boat.name:'?'} · ${fromD}–${toD}</button>`;
      }).join('');
      projRibbon = `<div style="background:white;border:1px solid ${ink.line2};border-radius:12px;padding:9px 14px;margin-bottom:10px;display:flex;align-items:center;gap:10px;flex-wrap:wrap">
        <span style="font-size:10px;color:${ink[3]};font-weight:700;letter-spacing:.06em;text-transform:uppercase">Active Projects this month · ${monthProj.length}</span>
        ${chips}
      </div>`;
    }
  }

  // ── §calRoutes (2026-10-07) · มุมมอง "Routes" · 1 เส้นทาง = 1 ปฏิทินย่อทั้งเดือน ──
  //   ใช้แคปหน้าจอส่งต่อ · ชื่อเส้นทางเต็ม + ที่นั่งว่างรายวันอยู่ในการ์ดเดียว
  //   ตัวเลขมาจาก _calTripsFor ตัวเดียวกับโหมด Month (รวมทุกลำของเส้นทาง · เคารพตัวกรองท่า/ซ่อนเส้นทาง)
  //   อ่านอย่างเดียว · ไม่เขียนข้อมูล ไม่แตะ state อื่นนอกจาก _calViewMode
  let routesView='', setsBar='';
  if(viewMode==='routes'){
    /* §calSets · แถบชุดเส้นทาง · กดชุด = โชว์เฉพาะเส้นทางในชุด · คนที่แก้ไม่ได้ยังกดใช้ชุดได้ แต่ไม่เห็นปุ่มบันทึก/ลบ */
    const _setEsc=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const _setCanEd=(typeof window.laCanEdit==='function') ? !!window.laCanEdit() : true;
    const _setAct=_calSetActiveId();
    /* §calHidePast · _hpCan = เดือนที่ดูอยู่คือเดือนนี้ (มีวันที่ผ่านมาแล้วให้ซ่อน) · _hpOn = ซ่อนอยู่จริง */
    const _hpCan=TODAY_STR.startsWith(viewMonth) && (+TODAY_STR.slice(8))>1;
    const _hpOn=_hpCan && _calRoutesHidePast();
    const _hpToday=+TODAY_STR.slice(8);
    /* สัปดาห์ที่จบไปแล้วทั้งสัปดาห์ตัดออกทั้งแถว · เริ่มวาดจากวันอาทิตย์ของสัปดาห์นี้ */
    const _hpStart=_hpOn ? Math.max(1, _hpToday-new Date(calYear,calMonth,_hpToday).getDay()) : 1;
    const _setPoolIds=new Set(_calSetPool().map(r=>r.id));
    const _setAllOn=(calPier==='all' && ![..._hidRt].some(i=>_setPoolIds.has(i)));
    const _setBtn=(on)=>`border:1px solid ${on?'#fff':'rgba(255,255,255,.24)'};background:${on?'#fff':'rgba(255,255,255,.10)'};color:${on?'#16265C':'#E3ECFA'};font:${on?700:600} 12px 'DM Sans',sans-serif;cursor:pointer;min-height:30px`;
    setsBar=`<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 12px;border-radius:14px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.16)">
      <span style="font:700 10.5px 'DM Sans',sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#A8BAD8;margin-right:4px">Saved sets</span>
      <button onclick="calSetAll()" style="${_setBtn(_setAllOn)};border-radius:15px;padding:0 13px">All routes</button>
      ${(CAL_ROUTE_SETS||[]).map(st=>{ const on=(st.id===_setAct); const n=(st.routes||[]).filter(i=>_setPoolIds.has(i)).length;
        return `<span style="display:inline-flex">
          <button onclick="calSetApply('${st.id}')" title="Show only the ${n} route(s) in this set" style="${_setBtn(on)};border-radius:${_setCanEd?'15px 0 0 15px':'15px'};padding:0 ${_setCanEd?9:13}px 0 13px">${_setEsc(st.name)} <span style="font:500 11px 'DM Mono',monospace;opacity:.7">${n}</span></button>
          ${_setCanEd?`<button onclick="calSetDelete('${st.id}')" aria-label="Delete set" title="Delete this set" style="${_setBtn(on)};border-left:none;border-radius:0 15px 15px 0;padding:0 9px 0 7px;font-weight:500">&times;</button>`:''}
        </span>`; }).join('')}
      ${_setCanEd?`<button onclick="calSetSave()" title="Save the routes showing now as a named set" style="${_setBtn(false)};border-style:dashed;border-radius:15px;padding:0 13px">+ Save current view as set</button>`:''}
      ${(!(CAL_ROUTE_SETS||[]).length)?`<span style="font:500 11.5px 'DM Sans',sans-serif;color:#A8BAD8">Hide routes with the chips above, then save what is left as a named set.</span>`:''}
      ${_hpCan?`<button onclick="calRoutesTogglePast()" title="${_hpOn?'Past days are hidden. Click to show them.':'Past days are showing. Click to hide them.'}" style="${_setBtn(_hpOn)};border-radius:15px;padding:0 13px;margin-left:auto">Past days: ${_hpOn?'hidden':'shown'}</button>`:''}
    </div>`;
    const _setActObj=_setAct ? (CAL_ROUTE_SETS||[]).find(x=>x.id===_setAct) : null;
    const LOW=10;   // ว่างต่ำกว่านี้ = "ใกล้เต็ม"
    const escR=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const rd={};    // rid -> {r, days:{d:{free,cap,wx,ch}}}
    for(let d=1;d<=daysInMonth;d++){
      const ds=`${viewMonth}-${String(d).padStart(2,'0')}`;
      piers.forEach(pier=>{
        if(_calPierClosed(pier,ds)) return;
        _calTripsFor(ds,pier).forEach(t=>{
          if(_hidRt.has(t.r.id)) return;
          const o=rd[t.r.id]||(rd[t.r.id]={r:t.r,days:{}});
          const g=o.days[d]||(o.days[d]={free:0,cap:0,wx:false,ch:false});
          g.free+=(t.weatherClosed?0:t.free); g.cap+=t.cap;
          if(t.weatherClosed) g.wx=true;
          if(t.isCharter) g.ch=true;
        });
      });
    }
    /* §calRoutesOrder · เรียงการ์ดตามลำดับโปรแกรมในหน้า Config > Programs
       = ลำดับท่าตาม LA_PIER_ORDER แล้วตามตำแหน่งใน ROUTES (ตัวเดียวกับที่ลากเรียงใน Config) */
    const _pOrd=(typeof LA_PIER_ORDER!=='undefined' && Array.isArray(LA_PIER_ORDER)) ? LA_PIER_ORDER : CAL_PIERS;
    const _cfgKey=(r)=>{ const pi=_pOrd.indexOf(r.pier), ri=ROUTES.findIndex(x=>x.id===r.id);
      return (pi<0?999:pi)*100000 + (ri<0?99999:ri); };
    /* §calHidePast · ซ่อนวันที่ผ่านแล้ว = เส้นทางที่เหลือแต่เที่ยวในอดีตไม่ต้องมีการ์ด ไปอยู่ในรายการท้ายหน้าแทน */
    const _hasUp=(o)=>!_hpOn || Object.keys(o.days).some(d=>+d>=_hpToday);
    const live=Object.values(rd).filter(_hasUp).sort((a,b)=>_cfgKey(a.r)-_cfgKey(b.r));
    const deadRt=_rtSorted.filter(rt=>(!rd[rt.id] || !_hasUp(rd[rt.id])) && !_hidRt.has(rt.id)).sort((a,b)=>_cfgKey(a)-_cfgKey(b));
    const rName=(r)=>((CAL_ROUTE_NAMES[r.id]||'').trim()) || r.name || '';
    const MONO="'DM Mono','IBM Plex Sans Thai',monospace";
    const dowRow=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((x,i)=>`<div style="color:${(i===0||i===6)?'#A63A1C':'#5F5F58'}">${x}</div>`).join('');
    const cards=live.map(o=>{
      const r=o.r, v=_calVivid(r.color), tint=v+'26';
      let nDays=0, nFull=0, nLow=0, cells='';
      const _lead=(_hpStart>1) ? 0 : firstDay;   // เริ่มจากวันอาทิตย์อยู่แล้วเมื่อตัดสัปดาห์เก่าออก
      for(let i=0;i<_lead;i++) cells+='<div></div>';
      for(let d=_hpStart;d<=daysInMonth;d++){
        const ds=`${viewMonth}-${String(d).padStart(2,'0')}`;
        const _gone=_hpOn && ds<TODAY_STR;       // วันที่ผ่านแล้วในสัปดาห์นี้ · เหลือแค่เลขวันจาง ๆ ให้ตารางยังตรงคอลัมน์
        const g=_gone ? null : o.days[d];
        let bg=_gone?'transparent':'#F4F4F0', fg='#8A8A82', dfg=_gone?'#B9B9B0':'#5F5F58', txt='', fw=500, fz=16, tip='';
        if(g){
          nDays++;
          if(g.wx){ txt='WX'; bg='#E6E9F0'; fg='#475569'; tip='weather cancelled'; }
          else if(g.ch && g.free<=0){ txt='CH'; bg='#D6F3FA'; fg='#00566B'; tip='charter'; }
          else if(g.free<=0){ txt='FULL'; fz=12.5; bg='#000F4C'; fg='#FFFFFF'; dfg='#C9D3EE'; nFull++; tip='full'; }
          else if(g.free<LOW){ txt=String(g.free); bg='#FFD9CC'; fg='#7A1F08'; fw=700; nLow++; }
          else { txt=String(g.free); bg=tint; fg='#000F4C'; }
          if(!tip) tip=`${g.free} of ${g.cap} seats free`;
        }
        cells+=`<div${tip?` title="${escR(rName(r))} · ${d} · ${tip}"`:''} style="height:46px;box-sizing:border-box;padding:3px 5px;border-radius:6px;background:${bg};${ds===TODAY_STR?'box-shadow:inset 0 0 0 2px #FF6B47;':''}${(!_hpOn && ds<TODAY_STR)?'opacity:.5;':''}">
          <div style="font:400 10.5px/1.2 ${MONO};color:${dfg}">${d}</div>
          <div style="text-align:center;font:${fw} ${fz}px/${fz<16?'21px':'1.3'} ${MONO};color:${fg}">${txt}</div>
        </div>`;
      }
      const dep=String(((r.times)||[])[0]||'').trim()||'—';
      const dW=(n)=>n+(n===1?' day':' days');
      const sub=[dW(nDays)+(_hpOn?' with trips from today':' with trips')].concat(nFull?[dW(nFull)+' full']:[], nLow?[dW(nLow)+' almost full']:[]).join(' · ');
      return `<div style="background:#fff;border:1px solid #E2E2DC;border-radius:12px;overflow:hidden">
        <div style="height:8px;background:${v}"></div>
        <div style="padding:12px 14px 14px">
          <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px">
            <div style="font-size:17px;font-weight:700;line-height:1.2;color:#000F4C">${escR(rName(r))}</div>
            <div style="flex:none;font:400 12.5px ${MONO};color:#5F5F58">${PIER_LBL[r.pier]||''} · ${escR(dep)}</div>
          </div>
          <div style="margin-top:2px;font-size:12px;color:#5F5F58">${sub}</div>
          <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin-top:9px;font-size:10.5px;font-weight:600;text-align:center">${dowRow}</div>
          <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin-top:4px">${cells}</div>
        </div>
      </div>`;
    }).join('');
    const lg=(bg,fg,t,l)=>`<span style="display:inline-flex;align-items:center;gap:6px"><span style="display:inline-block;min-width:32px;padding:1px 4px;border-radius:5px;background:${bg};color:${fg};font:500 12px ${MONO};text-align:center">${t}</span>${l}</span>`;
    const stamp=new Date().toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',hour12:false});
    routesView=`<div style="background:#F7F7F5;border-radius:12px;padding:20px 22px 22px;box-shadow:0 14px 40px rgba(2,10,30,.34);font-family:'DM Sans','IBM Plex Sans Thai',sans-serif;color:#000F4C">
      <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:20px;flex-wrap:wrap;padding-bottom:12px;border-bottom:2px solid #000F4C">
        <div>
          <div style="font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;color:#5F5F58;font-weight:600">LOVE Andaman · Seats free by route</div>
          <div style="margin-top:3px;font-size:30px;font-weight:700;letter-spacing:-.01em;line-height:1.15">${MONTHS_EN[calMonth]} ${calYear}${calPier!=='all'?` <span style="font-size:15px;font-weight:600;color:#5F5F58">· ${PIER_NAME[calPier]||''}</span>`:''}${_setActObj?` <span style="font-size:15px;font-weight:600;color:#5F5F58">· ${_setEsc(_setActObj.name)}</span>`:''}</div>
        </div>
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;font-size:12.5px;color:#3D3D38">
          ${lg('#DFE9F7','#000F4C','24','Available (route colour)')}
          ${lg('#FFD9CC','#7A1F08','6','Almost full (under '+LOW+')')}
          ${lg('#000F4C','#FFFFFF','FULL','Sold out')}
          ${lg('#D6F3FA','#00566B','CH','Charter')}
          ${lg('#E6E9F0','#475569','WX','Weather cancelled')}
          <span style="padding-left:16px;border-left:1px solid #D9D9D2">Updated <b style="font:500 12.5px ${MONO};color:#000F4C">${stamp}</b></span>
        </div>
      </div>
      ${cards
        ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:14px;margin-top:16px">${cards}</div>`
        : `<div style="padding:40px 0;text-align:center;font-size:14px;color:#5F5F58">${_hpOn?'No upcoming trips this month':'No trips this month'}</div>`}
      ${deadRt.length?`<div style="margin-top:14px;font-size:12.5px;color:#3D3D38"><b>${_hpOn?'No upcoming trips this month':'No trips this month'}:</b> ${deadRt.map(rt=>escR(rName(rt))).join(' · ')}</div>`:''}
    </div>`;
  }

  // ── COMPOSE ──
  if(viewMode==='routes'){
    // §calRoutes · ไม่ใช้ .cal2-page (ตัวนั้นถูก _calFitPage ล็อกความสูงตอน resize) · หน้านี้ต้องยาวตามจำนวนการ์ด
    window._calDrawer=false;
    wrap.innerHTML = CAL2CSS
      + `<div style="position:relative;z-index:1;display:flex;flex-direction:column;gap:9px">${headerBar}${routeStrip2}${setsBar}${routesView}</div>`;
  } else if(viewMode==='month'){
    // §cal2 · ปฏิทินกินพื้นที่ที่เหลือทั้งหมด · รายละเอียดวันอยู่ในลิ้นชัก
    const _dwOn=!!window._calDrawer;
    wrap.innerHTML = CAL2CSS
      + `<div class="cal2-page">${headerBar}${routeStrip2}${shutBar}${calGrid2}${legend2}</div>`
      + `<div class="cal2-scrim${_dwOn?' on':''}" onclick="calCloseDay()"></div>`
      + `<div class="cal2-dw${_dwOn?' on':''}"><button class="cal2-x" onclick="calCloseDay()">&times;</button>`
      + `<div class="cal2-dwb">${panelInner}</div></div>`;
    _calFitPage();   // §fit · วาดเสร็จแล้วค่อยวัด · ก่อนหน้านี้ยังไม่มีอะไรให้วัด
  } else {
    window._calDrawer=false;
    wrap.innerHTML = headerBar + kpiStrip + routeStrip +
      `<div style="display:grid;grid-template-columns:1fr 340px;gap:10px">${matrixGrid}${panel}</div>`;
  }
}

// ══════════════════════════════════════
// DAILY AVAILABILITY
// ══════════════════════════════════════
let daDate=addDays(new Date(TODAY),1);   /* §daRedesign · เปิดมาเป็นพรุ่งนี้ (ข้อความที่ส่งเอเจ้นตอนเย็น = วันถัดไป) */
function changeDA(n){daDate=addDays(daDate,n);renderDA();}

// §Daily Availability message template · user แก้ข้อความเองได้ (เขียนสไตล์ตัวเอง) · token {date} {availability}
//   ถูกแทนด้วยข้อมูลจริงทุกวัน → ไม่ต้องพิมพ์ที่นั่งใหม่ · เก็บใน blob (da_template · sync app_meta)
const DA_DEFAULT_TEMPLATE = '🌊 LOVE ANDAMAN — Seats Available\n🗓️ {date}\n\n{availability}\n\n📩 Book now · LINE @loveandaman\n☎️ 088-765-4678';
let DA_TEMPLATE='';
(function(){ try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); if(typeof d.da_template==='string') DA_TEMPLATE=d.da_template; }catch(e){} })();
function daSaveTemplate(){
  const el=document.getElementById('da-tmpl-input'); if(!el) return;
  DA_TEMPLATE=el.value||'';
  try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); d.da_template=DA_TEMPLATE; localStorage.setItem('loveandaman_v2', JSON.stringify(d)); }catch(e){ console.warn('[daSaveTemplate] failed', e); }
  if(typeof renderDA==='function') renderDA();
  const btn=document.getElementById('da-tmpl-save'); if(btn){ const _t=btn.innerHTML; btn.innerHTML='&#10003; บันทึกแล้ว'; setTimeout(()=>{ const b=document.getElementById('da-tmpl-save'); if(b) b.innerHTML=_t; },1800); }
}
function daResetTemplate(){
  if(!confirm('คืนค่าข้อความเป็นแบบเริ่มต้น? (ข้อความที่แก้ไว้จะหาย)')) return;
  DA_TEMPLATE='';
  try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); d.da_template=''; localStorage.setItem('loveandaman_v2', JSON.stringify(d)); }catch(e){}
  const el=document.getElementById('da-tmpl-input'); if(el) el.value=DA_DEFAULT_TEMPLATE;
  if(typeof renderDA==='function') renderDA();
}
// §ชื่อย่อของเส้นทางสำหรับข้อความ (ย่อให้สั้น) · เก็บเป็น JSON string ใน blob (da_route_names · sync app_meta)
let DA_ROUTE_NAMES={};
(function(){ try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); const v=d.da_route_names; if(typeof v==='string'){ DA_ROUTE_NAMES=JSON.parse(v)||{}; } else if(v && typeof v==='object'){ DA_ROUTE_NAMES=v; } }catch(e){} })();
function _daRouteName(r){ return ((DA_ROUTE_NAMES[r.id]||'').trim()) || r.name; }
function daEditRouteName(rid){
  const r=(typeof getRoute==='function')?getRoute(rid):null; if(!r) return;
  const v=prompt('ชื่อย่อสำหรับข้อความ LINE\nเส้นทาง: '+r.name+'\n(เว้นว่าง = ใช้ชื่อเต็ม)', DA_ROUTE_NAMES[rid]||'');
  if(v===null) return;
  const nv=v.trim();
  if(nv) DA_ROUTE_NAMES[rid]=nv; else delete DA_ROUTE_NAMES[rid];
  try{ const d=JSON.parse(localStorage.getItem('loveandaman_v2')||'{}'); d.da_route_names=JSON.stringify(DA_ROUTE_NAMES); localStorage.setItem('loveandaman_v2', JSON.stringify(d)); }catch(e){}
  if(typeof renderDA==='function') renderDA();
}
// §daPlainNum (2026-08-07) · เลิกใช้กับข้อความที่นั่งแล้ว — Mathematical Bold ไม่ใช่ฟอนต์เดียวกับ
//   ข้อความรอบข้างบน LINE บางเครื่องขึ้นเป็นกล่องว่าง / เส้นฐานเพี้ยน · คงฟังก์ชันไว้เผื่อที่อื่นเรียก
// §เน้นตัวเลขในข้อความ LINE · แปลงเลข 0-9 → Mathematical Bold (𝟎-𝟗)
function _daBold(v){ return String(v).replace(/[0-9]/g, d=>String.fromCodePoint(0x1D7CE + (+d))); }
function buildDAGroups(ds){
  const dayOps=TRIPS[ds]||{};
  const groups={tublamu:{},panwa:{}};
  Object.entries(dayOps).forEach(([bid,op])=>{
    // defensive: skip if op is array (old format) or no route
    if(Array.isArray(op)||!op.route||op.type==='charter') return;
    const r=getRoute(op.route); if(!r) return;
    if(typeof laRouteOk==='function' && !laRouteOk(r)) return;   /* §pierScope */
    const b=getBoat(bid); if(!b) return;
    const key=`${op.route}__${op.type}`;
    const pier=r.pier;
    if(!groups[pier]) groups[pier]={};
    if(!groups[pier][key]) groups[pier][key]={r,type:op.type,allot:0,booked:0,boats:[]};
    groups[pier][key].allot+=b.cap; groups[pier][key].boats.push(b.name||bid);   /* §daRedesign · ชื่อเรือที่วิ่งโปรแกรมนั้น */
    groups[pier][key].booked+=(op.booked||0);
  });
  // §fix (2026-07-23): op.booked จาก Boat-Op ไม่ sync กับ booking จริง (แสดง 0 → ว่างเกินจริง · เสี่ยง overbook)
  // → เอา "จอง/ว่าง" จาก getAllotment (นับ seatsConsumed จริงจาก SB_BOOKINGS) ให้ตรงกับทั้งระบบ
  Object.keys(groups).forEach(pier=>{ Object.keys(groups[pier]||{}).forEach(key=>{ const g=groups[pier][key];
    // §route ไม่ออกวันนั้น (ไม่อยู่ในโปรแกรม / ปิด override / weather) → เอาออกจากลิสต์ที่นั่งว่าง
    // แม้จะมีเรือค้างจัดไว้ใน TRIPS ก็ตาม (ให้ตรงกับเที่ยวอื่นที่ไม่ออก = ไม่โชว์)
    if(typeof bookingV2IsRouteOpenOn==='function' && !bookingV2IsRouteOpenOn(g.r.id, ds)){ delete groups[pier][key]; return; }
    if(typeof getAllotment==='function' && g.r){ const al=getAllotment(g.r.id, ds); if(al){
      // §lkAvail · ที่นั่งที่ล็อกไว้ให้เอเจ้นยังขายไม่ได้ · นับรวมกับที่ขายไปแล้ว
      //   ไม่งั้นข้อความที่ส่งเอเจ้นเจ้าอื่นจะบอกว่าว่าง ทั้งที่กันไว้ให้อีกเจ้าแล้ว
      g.locked = al.lockedSeats||0;
      g.booked = (al.seatsConsumed||0) + g.locked;
      /* §daCharter (2026-11-18) · เรือทุกลำของเส้นทางถูกเหมา → availableCapacity = 0 คือคำตอบจริง (ขายที่นั่งไม่ได้)
         เดิมข้ามค่า 0 แล้วใช้ความจุเต็มของเรือ · ข้อความส่งเอเจ้นบอก "ว่าง 76" ทั้งที่เหมาไปทั้งสองลำ (Se La Va 27 พ.ย.) */
      if(al.hasAllotment) g.allot = Math.max(0, al.availableCapacity||0);
      else if((al.availableCapacity||0)>0) g.allot = al.availableCapacity; } }
  }); });
  return groups;
}

// §daSortTime · เวลาออกของเส้นทาง (นาทีจากเที่ยงคืน) · ไม่มีเวลาให้ไปอยู่ท้ายสุด
function _daDepMin(g){
  const t=String(((g&&g.r&&g.r.times)||[])[0]||'').trim();
  const m=t.match(/^(\d{1,2}):(\d{2})/);
  return m ? (+m[1]*60 + +m[2]) : 9999;
}
/* §daOrd (2026-10-13) · "ให้เรียงตามลำดับที่วางใน Program"
   เดิมเรียงตามเวลาออก (§daSortTime) · ลำดับในข้อความที่ส่งเอเจ้นจึงไม่ตรงกับหน้า Program Config
   ตอนนี้ใช้กติกาเดียวกับทั้งแอป (laRouteOrdCmp · §routeOrd) · เวลาออกเหลือเป็นตัวตัดสินเมื่อไม่มีลำดับ */
function _daSortRows(rows){
  return (rows||[]).slice().sort((a,b)=>{
    if(typeof laRouteOrdCmp==='function' && a.r && b.r){ const o=laRouteOrdCmp(a.r,b.r); if(o) return o; }
    const d=_daDepMin(a)-_daDepMin(b); if(d) return d;
    if(a.type!==b.type) return a.type==='early' ? -1 : 1;   // เวลาเท่ากัน · Early ขึ้นก่อน
    return String(_daRouteName(a.r)||'').localeCompare(String(_daRouteName(b.r)||''));
  });
}
/* ══ §daRedesign (2026-10-25) · Daily Availability โฉมใหม่ · owner "ปรับดีไซน์หน้า Daily Availability หน่อย · ให้ขึ้นของวันพรุ่งนี้ก่อน"
   · เปิดมาเป็น "พรุ่งนี้" (ข้อความที่ส่งเอเจ้นตอนเย็นคือของวันถัดไป) · แถบ 7 วันบนสุด กดเปลี่ยนวันได้ · ยอดว่างรวมต่อวัน
   · แต่ละโปรแกรม: เวลาออก · เรือที่วิ่ง · แถบจอง/ความจุ · LF · ป้าย ว่าง / เหลือน้อย / เต็ม (เกณฑ์เดิม freeClass: เหลือ ≤ 30% = เหลือน้อย)
   · ตารางภาพรวม 7 วัน (โปรแกรม × วัน) · Copy ได้ทั้งข้อความ / แยกท่า / วันถัดไป / ตาราง 7 วัน
   · เทมเพลตยุบไว้ (daSaveTemplate/daResetTemplate เดิม) · ข้อความ LINE รูปแบบเดิมทุกตัวอักษร (§daMarkTwo ✅/❌ ไม่มี ⚠️)
   · บันทึก "คัดลอกล่าสุด" ไว้ในเครื่อง (localStorage · ไม่ลง blob) พร้อมตัวเลข ณ ตอนนั้น → บอกได้ว่าหลัง copy ตัวเลขขยับไหม
   · ไม่แตะ DB · ข้อมูลทั้งหมดจาก TRIPS / getAllotment / ROUTES / BOATS ที่มีอยู่ */
var _daPier='all', _daTplOpen=false;
var DA_PIER_META={tublamu:{label:'Tub Lamu Pier',short:'Tub Lamu',dot:'#185FA5'},panwa:{label:'Visit Panwa Pier',short:'Panwa',dot:'#0F6E56'},ranong:{label:'Ranong Pier',short:'Ranong',dot:'#B45309'}};
var DA_DOW_TH=['อา','จ','อ','พ','พฤ','ศ','ส'];
function daPiersOf(groups){ var all=['tublamu','panwa'].concat(Object.keys((groups&&groups.ranong)||{}).length?['ranong']:[]); var my=(typeof laMyPier==='function')?laMyPier():''; return my?all.filter(function(p){ return p===my; }):all; }   /* §pierScope */
function daRowsOf(groups,pier){ return _daSortRows(Object.values((groups&&groups[pier])||{})); }
function daFree(g){ return Math.max(0,(g.allot||0)-(g.booked||0)); }
function daTier(g){ var free=daFree(g), pct=g.allot>0?Math.round(g.booked/g.allot*100):0; return (free<=0||pct>=100)?'full':freeClass(pct); }
function daDayTotals(ds){
  var groups=buildDAGroups(ds), free=0, cap=0, n=0;
  daPiersOf(groups).forEach(function(p){ daRowsOf(groups,p).forEach(function(g){ free+=daFree(g); cap+=(g.allot||0); n++; }); });
  return {free:free,cap:cap,n:n,groups:groups};
}
function daSetDate(ds){ daDate=new Date(ds+'T12:00:00'); renderDA(); }
function daSetPier(p){ if(typeof laPierScoped==='function' && laPierScoped()) return; _daPier=p; renderDA(); }   /* §pierScope */
function daDateLbl(d){ return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}); }
/* ข้อความส่งเอเจ้น · รูปแบบเดิม (§daLineFmt / §daMarkTwo) · pierOnly = ตัดเฉพาะท่าเดียว */
/* §daCharter (2026-11-16) · owner: "ในส่งไลน์ จะต้องเพิ่ม เรือที่ว่างเหมาะสำหรับเหมาลำ ด้วย"
   เรือที่ว่างจริงวันนั้น (พร้อมใช้ · ไม่ได้จัดลงโปรแกรม · เรือเช่าเฉพาะวันที่เช่า) ตามท่าที่เรืออยู่วันนั้น
   ใช้ bop2FleetStatus ตัวเดียวกับแผงเรือของ Boat Operation · เรียงที่นั่งมากไปน้อย */
function daFreeBoats(ds, pier){
  if(typeof bop2FleetStatus!=='function' || typeof _bop2==='undefined') return [];
  var keep=_bop2.pier, av=[];
  try{ _bop2.pier='all'; av=(bop2FleetStatus(ds).available||[]); }catch(_){ av=[]; } finally{ _bop2.pier=keep; }
  return av.map(function(x){ return x.boat; })
    .filter(function(b){ return b && getBoatCurrentPier(b, ds)===pier; })
    .map(function(b){ return { name:b.name||b.id, cap:(typeof bop2Cap==='function')?bop2Cap(b, ds):(+b.cap||0), type:b.type||'' }; })
    .sort(function(a,b){ return b.cap-a.cap; });
}
function daAvailBlock(groups,pierOnly,ds){
  var lines=[];
  daPiersOf(groups).forEach(function(pier){
    if(pierOnly && pier!==pierOnly) return;
    var rows=daRowsOf(groups,pier); if(!rows.length) return;
    lines.push('📍 '+DA_PIER_META[pier].label);
    rows.forEach(function(g){
      var tname=_daRouteName(g.r)+(g.type==='early'?' · Early':'');
      var free=daFree(g), pct=g.allot>0?Math.round(g.booked/g.allot*100):0;
      lines.push('- '+tname);
      lines.push(pct>=100 ? '   ❌ FULL' : '   ✅ '+free+' Seats');
      lines.push('');
    });
    if(ds){   /* §daCharter */
      var fb=daFreeBoats(ds, pier);
      if(fb.length){
        lines.push('⛵ Private charter available');
        fb.forEach(function(b){ lines.push('   🚤 '+b.name); });   /* owner: ไม่ต้องใส่ PAX · ใช้อิโมจิเรือให้ต่างจากบรรทัดที่นั่ง */
        lines.push('');
      }
    }
  });
  return lines.join('\n').replace(/\n+$/,'');
}
function daMsgFor(d,pierOnly){
  var ds=fmt(d), groups=buildDAGroups(ds);
  var tmpl=(DA_TEMPLATE && DA_TEMPLATE.trim()) ? DA_TEMPLATE : DA_DEFAULT_TEMPLATE;
  var block=daAvailBlock(groups,pierOnly,ds);
  return tmpl.replace(/\{date\}/g,daDateLbl(d)).replace(/\{availability\}/g,block).replace(/\{seats\}/g,block);
}
/* ตาราง 7 วันเป็นข้อความ (วางใน LINE/Excel ได้) */
function daWeekText(start){
  var days=[], i; for(i=0;i<7;i++) days.push(addDays(start,i));
  var T=days.map(function(d){ return {d:d, ds:fmt(d), groups:buildDAGroups(fmt(d))}; });
  var keys=[], seen={};
  T.forEach(function(t){ daPiersOf(t.groups).forEach(function(p){ daRowsOf(t.groups,p).forEach(function(g){ var k=g.r.id+'__'+g.type; if(!seen[k]){ seen[k]=g; keys.push(k); } }); }); });
  var out=['🏝️ LOVE ANDAMAN — Seats Available · '+days[0].toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' – '+days[6].toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}),''];
  keys.forEach(function(k){
    var g0=seen[k]; out.push('• '+_daRouteName(g0.r)+(g0.type==='early'?' · Early':''));
    out.push('   '+T.map(function(t){ var p=g0.r.pier, g=(t.groups[p]||{})[k]; var lbl=t.d.toLocaleDateString('en-GB',{weekday:'short'}).slice(0,2)+' '+t.d.getDate(); if(!g) return lbl+': —'; var f=daFree(g); return lbl+': '+(f<=0?'Full':f); }).join(' | '));
  });
  return out.join('\n');
}
/* คัดลอก + บันทึกว่าใคร copy อะไรตอนไหน (เครื่องนี้) */
function daCopyLogGet(){ try{ return JSON.parse(localStorage.getItem('la_da_copylog')||'null'); }catch(e){ return null; } }
function daCopyLogPut(ds,groups,what){
  var free={}; daPiersOf(groups).forEach(function(p){ daRowsOf(groups,p).forEach(function(g){ free[g.r.id+'__'+g.type]={n:_daRouteName(g.r),f:daFree(g)}; }); });
  var L=daCopyLogGet()||{n:0,day:''}; var today=fmt(new Date()); if(L.day!==today){ L.n=0; L.day=today; }
  L.n++; L.at=new Date().toISOString(); L.by=(typeof ckMe==='function')?ckMe():'—'; L.ds=ds; L.what=what; L.free=free;
  try{ localStorage.setItem('la_da_copylog', JSON.stringify(L)); }catch(e){}
}
function daCopy(kind,arg){
  var txt='', what='', d=daDate, ds=fmt(daDate), groups=null;
  if(kind==='all'){ txt=daMsgFor(d); what='ทั้งหมด'; }
  else if(kind==='pier'){ txt=daMsgFor(d,arg); what=DA_PIER_META[arg]?DA_PIER_META[arg].short:arg; }
  else if(kind==='next'){ d=addDays(daDate,1); ds=fmt(d); txt=daMsgFor(d); what='วันถัดไป'; }
  else if(kind==='week'){ txt=daWeekText(daDate); what='ตาราง 7 วัน'; }
  if(!txt) return;
  var btn=(typeof event!=='undefined' && event && event.currentTarget) ? event.currentTarget : null;
  var done=function(){ if(kind!=='week'){ groups=buildDAGroups(ds); daCopyLogPut(ds,groups,what); }
    if(btn){ var old=btn.innerHTML; btn.classList.add('done'); btn.innerHTML='✓ Copied'; setTimeout(function(){ renderDA(); },1800); }
    else renderDA(); };
  if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(done, function(){ daCopyFallback(txt); done(); }); }
  else { daCopyFallback(txt); done(); }
}
function daCopyFallback(txt){ try{ var ta=document.createElement('textarea'); ta.value=txt; ta.style.position='fixed'; ta.style.opacity='0'; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }catch(e){} }
function copyDA(){ daCopy('all'); }
function daCss(){
  return '<style id="da2-css">'
  +'.da2-wrap{display:grid;grid-template-columns:minmax(0,1fr) 440px;gap:14px;align-items:start}'
  +'.da2-card{background:var(--white,#fff);border:1px solid var(--border,#e6e8ee);border-radius:14px;overflow:hidden;box-shadow:var(--shadow,none)}'
  +'.da2-hd{display:flex;align-items:center;gap:8px;padding:9px 14px;border-bottom:1px solid var(--border,#eef1f6);flex-wrap:wrap}'
  +'.da2-hd b{font-size:14px}.da2-hd small{color:var(--ink-soft,#6b7489);font-size:11px}'
  +'.da2-bt{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:8px;font-size:12px;font-weight:600;border:1px solid var(--border,#d5dae5);background:#fff;color:var(--ink,#1b2a4a);cursor:pointer;font-family:inherit;white-space:nowrap}'
  +'.da2-bt:hover{background:#f6f7fa}.da2-bt.p{background:#1B2A4A;color:#fff;border-color:#1B2A4A}.da2-bt.g{background:#0F6E56;color:#fff;border-color:#0F6E56}.da2-bt.done{background:#E4F3EC;color:#0F6E56;border-color:#BFE3D0}'
  +'.da2-bt.sm{height:24px;font-size:11px;padding:0 8px}.da2-bt.on{background:#1B2A4A;color:#fff;border-color:#1B2A4A}'
  +'.da2-tabs{display:inline-flex;background:#F1F3F7;border-radius:9px;padding:3px;gap:2px}.da2-tabs span{padding:3px 10px;border-radius:7px;font-size:12px;font-weight:600;color:#5F5E5A;cursor:pointer}.da2-tabs span.on{background:#fff;color:#1B2A4A;box-shadow:0 1px 2px rgba(0,0,0,.08)}'
  +'.da2-days{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:10px 12px;background:#FAFBFC;border-bottom:1px solid var(--border,#eef1f6)}'
  +'.da2-day{border:1px solid #E6E8EE;border-radius:10px;padding:6px 6px;background:#fff;text-align:center;cursor:pointer}'
  +'.da2-day:hover{border-color:#B9C3D6}.da2-day.on{border-color:#1B2A4A;box-shadow:0 0 0 2px rgba(27,42,74,.14)}.da2-day.we{background:#FFF9EF}'
  +'.da2-day small{display:block;font-size:10px;color:#6B7489;font-weight:700;letter-spacing:.04em}.da2-day b{display:block;font-family:"DM Mono",monospace;font-size:16px;margin-top:2px;font-variant-numeric:tabular-nums}.da2-day i{display:block;font-style:normal;font-size:10px;color:#6B7489}'
  +'.da2-day.low b{color:#B45309}.da2-day.full b{color:#A32D2D}'
  +'.da2-pier{padding:10px 14px 4px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.da2-pier b{font-size:11px;letter-spacing:.1em;color:#6B7489;text-transform:uppercase}.da2-pier i{width:8px;height:8px;border-radius:4px;display:inline-block}'
  +'.da2-pier .sum{margin-left:auto;font-size:11.5px;color:#6B7489}.da2-pier .sum b{letter-spacing:0;color:#1B2A4A;font-family:"DM Mono",monospace;font-size:12px;text-transform:none}'
  +'.da2-row{display:grid;grid-template-columns:10px minmax(0,1fr) 78px minmax(170px,230px) 78px 26px;gap:10px;align-items:center;padding:5px 14px;border-top:1px solid #F0F2F6;font-size:13px}'   /* §daOneLine · ทุกอย่างอยู่บรรทัดเดียว */
  +'.da2-row .dot{width:10px;height:10px;border-radius:3px}.da2-row .nm{display:flex;align-items:baseline;gap:6px;min-width:0;white-space:nowrap}.da2-row .nm b{font-weight:700;cursor:pointer;flex:none}.da2-row .nm b:hover{text-decoration:underline dotted}.da2-row .nm small{font-size:11px;color:#6B7489;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.da2-row .nm small:before{content:"· ";color:#C3C9D4}'
  +'.da2-row .bar-col{display:flex;align-items:center;gap:8px;min-width:0}.da2-row .bar-col .da2-bar{flex:0 0 64px}.da2-row .bar-col .da2-lf{margin:0;overflow:hidden;text-overflow:ellipsis}'
  +'.da2-fb{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:4px 14px 8px 30px;font-size:11.5px;color:#0F6E56}.da2-fb span{font-weight:700;margin-right:2px}.da2-fb b{background:#E4F3EC;border:1px solid #BFE3D0;border-radius:7px;padding:1px 7px;font-weight:700;color:#0F4F3E}.da2-fb b i{font-style:normal;font-weight:600;color:#0F6E56;font-size:10.5px}'
  +'.da2-st{font-size:10.5px;font-weight:800;border-radius:6px;padding:3px 6px;text-align:center}.da2-st.ok{background:#E4F3EC;color:#0F6E56}.da2-st.warn{background:#FAEEDA;color:#854F0B}.da2-st.full{background:#FBE3E0;color:#A32D2D}'
  +'.da2-bar{height:8px;border-radius:4px;background:#EEF1F6;position:relative;overflow:hidden}.da2-bar i{position:absolute;left:0;top:0;bottom:0;background:#8FB4E3}.da2-bar i.lk{background:#F3B7B2}.da2-bar i.ov{background:#F3B7B2}'
  +'.da2-lf{font-size:10.5px;color:#6B7489;margin-top:3px;white-space:nowrap}'
  +'.da2-n{text-align:right;white-space:nowrap}.da2-n b{font-family:"DM Mono",monospace;font-size:17px;font-weight:800;font-variant-numeric:tabular-nums}.da2-n small{font-size:11px;color:#6B7489}.da2-n.warn b{color:#B45309}.da2-n.full b{color:#A32D2D}'
  +'.da2-ed{width:26px;height:26px;border-radius:7px;border:1px solid #D5DAE5;display:flex;align-items:center;justify-content:center;font-size:12px;color:#6B7489;background:#fff;cursor:pointer}'
  +'.da2-foot{display:flex;gap:8px;padding:9px 14px;border-top:1px solid var(--border,#eef1f6);background:#FAFBFC;align-items:center;font-size:11px;color:#6B7489;flex-wrap:wrap}'
  +'.da2-chat{background:#8CABC9;padding:14px;min-height:300px}.da2-bub{background:#fff;border-radius:4px 16px 16px 16px;padding:11px 14px;max-width:320px;font-size:12.5px;line-height:1.7;white-space:pre-wrap;word-break:break-word;box-shadow:0 1px 1px rgba(0,0,0,.08);cursor:text;user-select:all}'
  +'.da2-log{font-size:11.5px;color:#6B7489;padding:8px 14px;border-top:1px solid var(--border,#eef1f6);line-height:1.6}.da2-log b{color:#1B2A4A}'
  +'.da2-wk{width:100%;border-collapse:collapse;font-size:12px}.da2-wk th{font-size:10px;font-weight:800;letter-spacing:.06em;color:#6B7489;padding:6px 6px;text-align:center;border-bottom:1px solid #E6E8EE;cursor:pointer}.da2-wk th:first-child{text-align:left;cursor:default}.da2-wk th.on{color:#1B2A4A;text-decoration:underline}'
  +'.da2-wk td{padding:4px 5px;border-bottom:1px solid #F0F2F6;text-align:center}.da2-wk td:first-child{text-align:left;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}'
  +'.da2-c{display:inline-block;min-width:40px;border-radius:7px;padding:3px 6px;font-family:"DM Mono",monospace;font-weight:700;cursor:pointer;font-variant-numeric:tabular-nums}.da2-c.ok{background:#E4F3EC;color:#0F6E56}.da2-c.warn{background:#FAEEDA;color:#854F0B}.da2-c.full{background:#FBE3E0;color:#A32D2D}.da2-c.x{background:#F1F3F7;color:#9AA3B8;cursor:default}'
  +'.da2-tpl summary{cursor:pointer;font-size:11px;font-weight:800;color:#6B7489;letter-spacing:.06em;padding:9px 14px;list-style:none}.da2-tpl summary::-webkit-details-marker{display:none}.da2-tpl[open] summary{border-bottom:1px solid var(--border,#eef1f6)}'
  +'@media(max-width:1100px){.da2-wrap{grid-template-columns:1fr}}'
  +'@media(max-width:700px){.da2-days{grid-template-columns:repeat(4,1fr)}.da2-row{grid-template-columns:8px minmax(0,1fr) 80px 26px}.da2-row .bar-col{display:none}.da2-row .da2-st{display:none}.da2-pier .sum{display:none}}'
  +'</style>';
}
function renderDA(){
  var host=document.getElementById('da-host'); if(!host) return;
  var ds=fmt(daDate), todayD=new Date(TODAY), today=fmt(todayD), tomorrow=fmt(addDays(todayD,1));
  var cur=daDayTotals(ds), groups=cur.groups;
  /* แถบ 7 วัน · เริ่มที่วันนี้ถ้าวันที่เลือกอยู่ในสัปดาห์นี้ · ไม่งั้นเริ่มก่อนวันที่เลือก 1 วัน */
  var start=todayD; if(ds<today || ds>fmt(addDays(todayD,6))) start=addDays(daDate,-1);
  var days=[], i; for(i=0;i<7;i++) days.push(addDays(start,i));
  var totals=days.map(function(d){ var k=fmt(d); return k===ds?cur:daDayTotals(k); });
  var dayHtml='<div class="da2-days">'+days.map(function(d,ix){
    var k=fmt(d), t=totals[ix], pct=t.cap>0?Math.round((t.cap-t.free)/t.cap*100):0;
    var cls=(k===ds?' on':'')+((d.getDay()===0||d.getDay()===6)?' we':'')+(t.n===0?'':(t.free<=0?' full':(pct>=70?' low':'')));
    var tag=k===today?'วันนี้':(k===tomorrow?'พรุ่งนี้':(t.n?'ว่าง':''));
    return '<div class="da2-day'+cls+'" onclick="daSetDate(\''+k+'\')"><small>'+DA_DOW_TH[d.getDay()]+' '+d.getDate()+'</small><b>'+(t.n?(t.free<=0?'เต็ม':t.free):'—')+'</b><i>'+tag+'</i></div>';
  }).join('')+'</div>';
  /* รายการตามท่า */
  var piers=daPiersOf(groups), list='', shown=0;
  piers.forEach(function(pier){
    if(_daPier!=='all' && _daPier!==pier) return;
    var rows=daRowsOf(groups,pier); if(!rows.length) return;
    var pm=DA_PIER_META[pier], pf=0, pc=0, boats={};
    rows.forEach(function(g){ pf+=daFree(g); pc+=(g.allot||0); (g.boats||[]).forEach(function(b){ boats[b]=1; }); });
    list+='<div class="da2-pier"><i style="background:'+pm.dot+'"></i><b>'+pm.label+'</b><span class="sum">ว่าง <b>'+pf+'</b> / '+pc+' · '+rows.length+' โปรแกรม · '+Object.keys(boats).length+' ลำ</span><button class="da2-bt sm" onclick="daCopy(\'pier\',\''+pier+'\')">Copy ท่านี้</button></div>';
    var _fb=daFreeBoats(ds, pier);   /* §daCharter · เรือว่างเหมาลำ ใต้หัวท่า */
    if(_fb.length) list+='<div class="da2-fb"><span>⛵ เรือว่าง เหมาลำได้</span>'+_fb.map(function(b){ return '<b>🚤 '+String(b.name).replace(/</g,'&lt;')+'</b>'; }).join('')+'</div>';
    rows.forEach(function(g){
      var r=g.r, free=daFree(g), pct=g.allot>0?Math.round(g.booked/g.allot*100):0, tier=daTier(g), lk=g.locked||0;
      var sold=Math.max(0,(g.booked||0)-lk), soldPct=g.allot>0?Math.min(100,Math.round(sold/g.allot*100)):0, lkPct=g.allot>0?Math.min(100-soldPct,Math.round(lk/g.allot*100)):0;
      var stTxt=tier==='full'?'เต็ม':(tier==='warn'?'เหลือน้อย':'ว่าง');
      var time=String((r.times||[])[0]||'').trim();
      var sub=[time, (g.boats||[]).join(' + ')+((g.boats||[]).length?' · '+(g.boats||[]).length+' ลำ':'')].filter(Boolean).join(' · ');
      var lockChip=lk>0?' <span title="กันไว้ให้เอเจ้น '+lk+' ที่ · ดูใน Seat Locks" style="font-size:10px;font-weight:700;color:#C0392B;background:#FBEAE6;border-radius:6px;padding:1px 6px">&#128274; '+lk+'</span>':'';
      var typeChip=g.type==='early'?' <span style="font-size:9.5px;padding:1px 5px;border-radius:4px;background:#fff7d6;color:#7a5500;font-weight:700;vertical-align:middle">Early</span>':'';
      list+='<div class="da2-row"><span class="dot" style="background:'+(r.color||'#999')+'"></span>'
        +'<span class="nm"><b onclick="daEditRouteName(\''+r.id+'\')" title="คลิกเพื่อตั้งชื่อย่อในข้อความ · ชื่อเต็ม: '+String(r.name).replace(/"/g,'&quot;')+'">'+_daRouteName(r)+'</b>'+typeChip+lockChip+'<small>'+(sub||'&nbsp;')+'</small></span>'
        +'<span class="da2-st '+tier+'">'+stTxt+'</span>'
        +'<span class="bar-col"><div class="da2-bar"><i style="width:'+soldPct+'%"></i>'+(lkPct?'<i class="lk" style="left:'+soldPct+'%;width:'+lkPct+'%"></i>':'')+'</div><div class="da2-lf">จอง '+sold+(lk?' + 🔒'+lk:'')+' / '+g.allot+' · LF '+pct+'%</div></span>'
        +'<span class="da2-n '+tier+'">'+(tier==='full'?'<b>✕</b> <small>เต็ม</small>':'<b>'+free+'</b> <small>/'+g.allot+'</small>')+'</span>'
        +'<span class="da2-ed" onclick="daEditRouteName(\''+r.id+'\')" title="ตั้งชื่อย่อในข้อความ">&#9998;</span></div>';
      shown++;
    });
  });
  if(!shown) list='<div style="padding:28px 14px;text-align:center;color:#8a8a82;font-size:12.5px">ไม่มีเที่ยวออก'+(_daPier!=='all'?' ที่ท่านี้':'')+' · '+daDateLbl(daDate)+'</div>';
  if(typeof laMyPier==='function' && laMyPier()) _daPier=laMyPier();   /* §pierScope · ล็อกท่า */
  var pierTabs=((typeof laPierScoped==='function')&&laPierScoped()) ? '<span class="da2-tabs"><span class="on">'+DA_PIER_META[_daPier].short+'</span></span>' : '<span class="da2-tabs"><span class="'+(_daPier==='all'?'on':'')+'" onclick="daSetPier(\'all\')">ทุกท่า</span>'+piers.map(function(p){ return '<span class="'+(_daPier===p?'on':'')+'" onclick="daSetPier(\''+p+'\')">'+DA_PIER_META[p].short+'</span>'; }).join('')+'</span>';
  var left='<div class="da2-card"><div class="da2-hd"><button class="da2-bt sm" onclick="changeDA(-1)">‹</button><b>'+daDateLbl(daDate)+'</b><button class="da2-bt sm" onclick="changeDA(1)">›</button>'
    +'<button class="da2-bt sm'+(ds===tomorrow?' on':'')+'" onclick="daSetDate(\''+tomorrow+'\')">พรุ่งนี้</button><button class="da2-bt sm'+(ds===today?' on':'')+'" onclick="daSetDate(\''+today+'\')">วันนี้</button>'
    +'<small>· ตัวเลข = ที่นั่งว่างขายได้ · อัปเดตจากใบจองอัตโนมัติ</small><span style="margin-left:auto">'+pierTabs+'</span></div>'
    +dayHtml+list
    +'<div class="da2-foot">ว่าง = ความจุเรือที่วางวันนั้น − จองแล้ว − ที่กันไว้ให้เอเจ้น (🔒) · เหลือง = เหลือ ≤ 30% · แดง = เต็ม · ✎ ตั้งชื่อย่อที่ใช้ในข้อความ · โปรแกรมที่ไม่ออก/ไม่มีเรือวันนั้นไม่แสดง</div></div>';
  /* ตาราง 7 วัน */
  var keys=[], seen={};
  days.forEach(function(d,ix){ var G=totals[ix].groups; daPiersOf(G).forEach(function(p){ if(_daPier!=='all'&&_daPier!==p) return; daRowsOf(G,p).forEach(function(g){ var k=g.r.id+'__'+g.type; if(!seen[k]){ seen[k]=g; keys.push(k); } }); }); });
  keys.sort(function(a,b){ var A=seen[a], B=seen[b]; if(A.r.pier!==B.r.pier) return A.r.pier==='tublamu'?-1:(B.r.pier==='tublamu'?1:0); return _daSortRows([A,B])[0]===A?-1:1; });
  var wk='<table class="da2-wk"><tr><th>โปรแกรม</th>'+days.map(function(d){ var k=fmt(d); return '<th class="'+(k===ds?'on':'')+'" onclick="daSetDate(\''+k+'\')">'+DA_DOW_TH[d.getDay()]+' '+d.getDate()+'</th>'; }).join('')+'<th>รวม</th></tr>';
  keys.forEach(function(k){ var g0=seen[k], tot=0, cells='';
    days.forEach(function(d,ix){ var G=totals[ix].groups, g=(G[g0.r.pier]||{})[k], kk=fmt(d); if(!g){ cells+='<td><span class="da2-c x">—</span></td>'; return; } var f=daFree(g), t=daTier(g); tot+=f; cells+='<td><span class="da2-c '+t+'" onclick="daSetDate(\''+kk+'\')">'+(t==='full'?'Full':f)+'</span></td>'; });
    wk+='<tr><td><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+(g0.r.color||'#999')+';margin-right:6px;vertical-align:middle"></span>'+_daRouteName(g0.r)+(g0.type==='early'?' <span style="font-size:9.5px;color:#7a5500">Early</span>':'')+'</td>'+cells+'<td><span class="da2-c" style="background:#F1F3F7;cursor:default">'+tot+'</span></td></tr>'; });
  wk+='</table>';
  var week='<div class="da2-card" style="margin-top:14px"><div class="da2-hd"><b>ภาพรวม 7 วัน</b><small>· ที่นั่งว่างรายโปรแกรม · กดช่องเพื่อไปวันนั้น</small><button class="da2-bt sm" style="margin-left:auto" onclick="daCopy(\'week\')">📋 Copy ตาราง 7 วัน</button></div><div style="padding:4px 10px 8px;overflow-x:auto">'+(keys.length?wk:'<div style="padding:20px;text-align:center;color:#8a8a82;font-size:12px">ไม่มีเที่ยวออกใน 7 วันนี้</div>')+'</div></div>';
  /* ฝั่งข้อความ */
  var msg=daMsgFor(daDate);
  var L=daCopyLogGet(), logHtml='ยังไม่เคยคัดลอกจากเครื่องนี้';
  if(L && L.at){ var at=new Date(L.at), hm=('0'+at.getHours()).slice(-2)+':'+('0'+at.getMinutes()).slice(-2), dd=fmt(at)===today?'วันนี้':at.toLocaleDateString('en-GB',{day:'numeric',month:'short'});
    var diffs=[]; if(L.ds===ds && L.free){ daPiersOf(groups).forEach(function(p){ daRowsOf(groups,p).forEach(function(g){ var k=g.r.id+'__'+g.type, o=L.free[k]; if(o && o.f!==daFree(g)) diffs.push(o.n+' '+o.f+'→'+daFree(g)); }); }); }
    logHtml='คัดลอกล่าสุด <b>'+dd+' '+hm+'</b> โดย <b>'+L.by+'</b> ('+L.what+' · '+(L.ds===ds?'วันนี้ที่ดูอยู่':L.ds)+')'+(L.day===today?' · วันนี้ copy แล้ว '+L.n+' ครั้ง':'')
      +(L.ds===ds ? (diffs.length?'<br>ตัวเลขขยับหลัง copy: <b style="color:#B45309">'+diffs.join(' · ')+'</b> — ส่งใหม่ให้เอเจ้น':'<br>ตัวเลขยังเท่าตอน copy') : ''); }
    var right='<div class="da2-card"><div class="da2-hd"><b>ข้อความส่ง Agent</b><small>· LINE · '+daDateLbl(daDate)+'</small><span style="margin-left:auto;font-size:10px;color:#6B7489">click to select all</span></div>'
    +'<div class="da2-chat"><div style="text-align:center;margin-bottom:12px"><span style="background:rgba(0,0,0,.22);color:#fff;font-size:11px;padding:2px 12px;border-radius:11px">'+(ds===tomorrow?'สำหรับพรุ่งนี้':(ds===today?'สำหรับวันนี้':'สำหรับ '+ds))+'</span></div>'
    +'<div style="display:flex;gap:7px;align-items:flex-start"><div style="width:33px;height:33px;border-radius:50%;background:#06C755;display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;flex:none">LA</div><div style="min-width:0"><div style="font-size:11px;color:#3d4b57;margin:0 0 3px 3px">LOVE Andaman</div><div class="da2-bub" id="da-preview" onclick="this.focus();document.execCommand(\'selectAll\')"></div></div></div></div>'
    +'<div style="display:flex;gap:7px;padding:10px 14px;border-top:1px solid var(--border,#eef1f6);flex-wrap:wrap"><button class="da2-bt g" id="da-copy-btn" onclick="daCopy(\'all\')">📋 Copy ทั้งหมด</button>'
    +piers.map(function(p){ return '<button class="da2-bt" onclick="daCopy(\'pier\',\''+p+'\')">Copy '+DA_PIER_META[p].short+'</button>'; }).join('')
    +'<button class="da2-bt" onclick="daCopy(\'next\')" title="ข้อความของ '+daDateLbl(addDays(daDate,1))+'">Copy วันถัดไป ›</button></div>'
    +'<div class="da2-log">'+logHtml+'</div>'
    +'<details class="da2-tpl" style="border-top:1px solid var(--border,#eef1f6)" ontoggle="_daTplOpen=this.open"'+(_daTplOpen?' open':'')+'><summary>✎ เทมเพลตข้อความ (กดเพื่อแก้) · {date} {availability}</summary><div style="padding:10px 14px">'
    +'<textarea id="da-tmpl-input" placeholder="พิมพ์ข้อความสไตล์ตัวเอง — ใส่ {date} และ {availability} ตรงที่อยากให้ระบบเติมให้" style="width:100%;box-sizing:border-box;min-height:110px;border:1px solid var(--border,#e0ded8);border-radius:9px;padding:8px 10px;font-size:12px;font-family:\'DM Mono\',monospace;resize:vertical;line-height:1.6"></textarea>'
    +'<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span style="font-size:10.5px;color:#8a8880;flex:1"><b>{date}</b> = วันที่ · <b>{availability}</b> = รายการที่นั่งว่าง (ระบบเติมให้ · โปรแกรมเต็มขึ้น ❌ FULL)</span><button class="da2-bt sm" onclick="daResetTemplate()">&#8634; ค่าเริ่มต้น</button><button class="da2-bt sm p" id="da-tmpl-save" onclick="daSaveTemplate()">&#128190; บันทึก</button></div></div></details></div>';
  if(!document.getElementById('da2-css')){ var _st=document.createElement('div'); _st.innerHTML=daCss(); document.head.appendChild(_st.firstChild); }   /* §daOneLine */   /* ใส่ใน head ครั้งเดียว · ไม่หายตอนวาดใหม่ */
  host.innerHTML='<div class="da2-wrap"><div>'+left+week+'</div><div>'+right+'</div></div>';
  document.getElementById('da-preview').textContent=msg;
  var tEl=document.getElementById('da-tmpl-input'); if(tEl) tEl.value=(DA_TEMPLATE && DA_TEMPLATE.trim()) ? DA_TEMPLATE : DA_DEFAULT_TEMPLATE;
}

// ══════════════════════════════════════
// BOAT STATUS
// ══════════════════════════════════════
let boatPier='all',boatSt='all',boatLocType='all',selBoatId=null,selDetailTab='tl',ganttOffset=-7,selSt='available',editingSlId=null;

function setBoatPier(v,el){if(typeof laPierScoped==='function' && laPierScoped()) return; boatPier=v;document.querySelectorAll('#boats-pier-filter .fp').forEach(b=>b.classList.remove('on'));if(el)el.classList.add('on');renderBoats();}
function setBoatSt(v,el){boatSt=v;document.querySelectorAll('#boats-st-filter .fp').forEach(b=>b.classList.remove('on'));if(el)el.classList.add('on');renderBoats();}
function setBoatLocType(v,el){boatLocType=v;renderBoats();}

/* ══ §bsRedesign (2026-10-07) · หน้า Boat Status โฉมใหม่ · ชุดเดียวกับหน้า Programs (§progRedesign) ══
   แถบบนแบบ Boat Operation · รายการซ้ายกระชับ ตัวกรองย้ายเข้าไปอยู่ในการ์ดรายการ
   แผงขวา: แถวข้อมูลสรุป + ปฏิทินสถานะทั้งปี (12 เดือน) แทนปฏิทินรายเดือนช่องใหญ่
   ตัวกรองท่า/สถานะ/ประเภทที่อยู่ยังใช้ตัวแปรและฟังก์ชันเดิม (boatPier · boatSt · boatLocType) ไม่ได้เปลี่ยนตรรกะ
   ช่องค้นหาเป็นการซ่อน/โชว์แถวใน DOM เท่านั้น */
function bsApplyQ(){
  const q=String(window._bsQ||'').trim().toLowerCase();
  document.querySelectorAll('#bs-list-panel [data-bid]').forEach(function(el){
    el.style.display=(!q||(el.dataset.q||'').indexOf(q)>=0)?'flex':'none'; });
}
function bsSetQ(v){ window._bsQ=v||''; bsApplyQ(); }
function bsChipSt(v){ setBoatSt(boatSt===v?'all':v,null); }
/* §bsFit · หน้าไม่เลื่อน · การ์ดสองใบสูงพอดีจอและเลื่อนในตัวเองเมื่อล้น (กติกาเดียวกับ §progFit) */
function bsFit(){
  const lb=document.getElementById('bs-list-panel'), dm=document.getElementById('bs-detail-mount');
  if(!lb||!lb.offsetParent||!lb.parentElement) return;
  const stack=!!dm&&dm.getBoundingClientRect().left<lb.getBoundingClientRect().right-4;
  if(stack){ const hs=Math.max(260, Math.round(window.innerHeight*0.45))+'px'; lb.style.maxHeight=hs;
    if(dm){ dm.style.maxHeight='none'; dm.style.overflowY='visible'; } return; }
  const absTop=lb.parentElement.getBoundingClientRect().top+(window.scrollY||0);
  const mn=document.querySelector('main.main');
  const tail=Math.max(14, mn ? (parseFloat(getComputedStyle(mn).paddingBottom)||0) : 0)+2;
  const h=Math.max(320, Math.round(window.innerHeight-absTop-tail))+'px';
  if(lb.style.maxHeight!==h) lb.style.maxHeight=h;
  if(dm){ if(dm.style.maxHeight!==h) dm.style.maxHeight=h; dm.style.overflowY='auto'; dm.style.overflowX='hidden';
    dm.style.overscrollBehavior='contain'; dm.style.scrollbarWidth='thin'; }
}
if(!window._bsFitOn){ window._bsFitOn=1; window.addEventListener('resize', function(){ try{ bsFit(); }catch(_){} }, {passive:true}); }
function renderBoats(){
  if(typeof laMyPier==='function' && laMyPier()) boatPier=laMyPier();   /* §pierScope3 · ล็อกท่า */
  let boats=BOATS;
  if(boatPier!=='all') boats=boats.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)===boatPier);
  if(boatSt!=='all') boats=boats.filter(b=>getCurStatus(b,TODAY_STR).s===boatSt);
  if(boatLocType!=='all') boats=boats.filter(b=>{
    const cs=getCurStatus(b,TODAY_STR);
    if(!cs.locType)return false;
    const allTypes=Object.values(LOCATION_TYPES).flat();
    const t=allTypes.find(x=>x.val===cs.locType);
    return t&&t.type===boatLocType;
  });

  const companyBoats=boats.filter(b=>b.ownership!=='charter'&&!b.retired);
  const charterBoats=boats.filter(b=>b.ownership==='charter');
  const allCompany=BOATS.filter(b=>b.ownership!=='charter'&&!b.retired);
  const allCharter=BOATS.filter(b=>b.ownership==='charter');

  // Counts (always from BOATS, ignore filter for KPI)
  const availCount=allCompany.filter(b=>getCurStatus(b,TODAY_STR).s==='available').length;
  const fixCount=allCompany.filter(b=>getCurStatus(b,TODAY_STR).s==='fixing').length;
  const unavCount=allCompany.filter(b=>getCurStatus(b,TODAY_STR).s==='unavailable').length;
  const tlCount=allCompany.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='tublamu').length;
  const vpCount=allCompany.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='panwa').length;
  const rnCount=allCompany.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='ranong').length;
  const shopCount=allCompany.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='shop').length;

  // In-shop count (boats with active MJ at shop · derived from getBoatCurrentPier)
  const inShop=shopCount;

  const SVG_PINK={accent:'#E03B7E',soft:'#FCE5EC',text:'#9F1B4F'};
  const dim={bg:'#F4F2EE',ink:'#1A1A1A',ink2:'#666',ink3:'#999',ink4:'#bbb',ink5:'#ccc',line:'rgba(0,0,0,.04)',line2:'#f0f0f0'};

  // Avatar color helper
  const boatAvatarColor=(b)=>{
    if(typeof getBoatColor==='function'){ const _gc=getBoatColor(b.id); if(_gc&&_gc.text&&_gc.text!=='#666') return _gc.fill||_gc.text; }   /* §boatFill */
    const palette=['#185FA5','#534AB7','#1D9E75','#BA7517','#A32D2D','#0F6E56','#7F77DD','#D85A30','#993556','#185FA5'];
    const i=allCompany.findIndex(x=>x.id===b.id);
    return palette[i%palette.length>=0?(i%palette.length):0];
  };
  const boatInitials=(name)=>{
    const w=name.split(/\s+/);
    if(w.length>=2)return (w[0][0]+w[1][0]).toUpperCase();
    if(name.length>=2&&/\d/.test(name))return (name.match(/[A-Z]/g)?.[0]||name[0])+name.slice(-1);
    return name.slice(0,2).toUpperCase();
  };

  const STATUS_STYLE={
    available:{bg:'#DDF1EA',color:'#0B5A43',label:'Available'},
    fixing:{bg:'#FBEBD3',color:'#7A4300',label:'Fixing'},
    unavailable:{bg:'#FBE3E0',color:'#8E2019',label:'Unavailable'}
  };
  const PIER_LBL={tublamu:'Tub Lamu',panwa:'Visit Panwa',ranong:'Ranong'};

  // §bsRedesign · แถบบน · โครงและค่าสีชุดเดียวกับ .bop2-top ของหน้า Boat Operation
  const escB=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const _bd=new Date(TODAY_STR+'T00:00:00');
  const _chip='height:28px;padding:0 12px;border-radius:14px;display:inline-flex;align-items:center;font:700 11.5px inherit;font-family:inherit;border:1px solid transparent;cursor:pointer';
  const _ring=(v)=>boatSt===v?'box-shadow:0 0 0 2px #fff;':'';
  const _partners=new Set(allCharter.map(c=>c.charter_co||c.owner||'')).size||0;
  const _chOwnN=(typeof chOwnPeriod==='function')?allCharter.filter(c=>!c.retired&&chOwnPeriod(c)).length:0;   /* §chOwn · เรือเช่าที่ยังไม่จองกับเจ้าของ */
  const _retired=BOATS.filter(b=>b.retired).length;
  const headerBar=`<style>
    #view-boats{padding:18px 18px 0;background:#16265C;min-height:100%;font-family:'DM Sans','IBM Plex Sans Thai',sans-serif}
    #view-boats > .page-hd{display:none}
    #view-boats #bs-pink-wrap{background:transparent !important;margin:0 !important;padding:0 !important}
    #view-boats #bs-q::placeholder{color:#B4BCDD}
    #view-boats #bs-top{position:sticky;top:0;z-index:6;margin:-18px -18px 11px;padding:13px 18px 11px;background:#16265C;box-shadow:0 6px 14px -8px rgba(2,10,30,.55)}
    @media (max-width:1100px){ #view-boats .bs-brand{display:none} }
    @media (max-width:820px){ #view-boats{padding:12px 10px 64px} #view-boats .bs-2col{grid-template-columns:1fr !important}
      #view-boats #bs-top{position:static;margin:-12px -10px 10px;padding:12px 10px 10px} }
  </style>
  <div id="bs-top" style="display:flex;align-items:center;gap:9px 12px;flex-wrap:wrap">
    <span style="flex:1 1 0;min-width:270px;display:flex;align-items:center;gap:9px">
      <span style="font-size:24px;font-weight:800;letter-spacing:-.02em;line-height:1;color:#fff;font-variant-numeric:tabular-nums">${_bd.getDate()}</span>
      <span style="line-height:1.15;display:inline-block">
        <b style="display:block;font-size:13px;font-weight:700;color:#fff">${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][_bd.getDay()]}</b>
        <i style="display:block;font-size:9.5px;font-weight:700;letter-spacing:.14em;color:#B4BCDD;text-transform:uppercase;font-style:normal">${MONTHS_EN[_bd.getMonth()]} ${_bd.getFullYear()} · status today</i>
      </span>
      <input id="bs-q" type="search" aria-label="Search boats" placeholder="Search ${allCompany.length+allCharter.length} boats" value="${escB(window._bsQ||'')}" oninput="bsSetQ(this.value)"
        style="margin-left:8px;width:200px;max-width:100%;height:36px;box-sizing:border-box;padding:0 14px;border:1px solid rgba(255,255,255,.30);border-radius:18px;background:rgba(255,255,255,.10);font:500 12.5px inherit;font-family:inherit;color:#fff;outline-color:#fff">
    </span>
    <span class="bs-brand" style="flex:none;text-align:center;white-space:nowrap">
      <i style="display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#B4BCDD;font-style:normal;margin-bottom:2px">LOVE ANDAMAN</i>
      <b style="display:block;font-size:16px;font-weight:800;letter-spacing:.30em;color:#fff">BOAT STATUS</b>
    </span>
    <span style="flex:1 1 0;min-width:270px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end">
      <button onclick="bsChipSt('available')" title="Show only available boats" style="${_chip};background:#D8F4E8;color:#0A5C3D;${_ring('available')}">Available<b style="font-weight:800;margin-left:6px">${availCount}/${allCompany.length}</b></button>
      <button onclick="bsChipSt('fixing')" title="Show only boats being fixed${inShop?' · '+inShop+' in shop':''}" style="${_chip};background:#FBEBD3;color:#7A4300;${_ring('fixing')}">Fixing<b style="font-weight:800;margin-left:6px">${fixCount}</b></button>
      <button onclick="bsChipSt('unavailable')" title="Show only unavailable boats" style="${_chip};background:#FBE0DD;color:#8E2A20;${_ring('unavailable')}">Unavailable<b style="font-weight:800;margin-left:6px">${unavCount}</b></button>
      <span title="${_partners} partner${_partners===1?'':'s'}${_retired?' · '+_retired+' retired':''}" style="${_chip};cursor:default;background:rgba(255,255,255,.10);color:#E8EBF7;border-color:rgba(255,255,255,.14)">Charter<b style="font-weight:800;margin-left:6px">${allCharter.length}</b></span>
      ${_chOwnN?`<button onclick="var h=document.querySelector('#bs-list-panel [data-chhd]');if(h)h.scrollIntoView({block:'start',behavior:'smooth'})" title="เรือเช่าที่เปิดขายแล้วแต่ยังไม่ได้จองกับเจ้าของเรือ · กดเพื่อไปที่รายการเรือเช่า" style="${_chip};background:#FBE8FA;color:#86198F;border:1px dashed #C026D3">ยังไม่จองเจ้าของ<b style="font-weight:800;margin-left:6px">${_chOwnN}</b></button>`:''}
      <button onclick="openCharterModal()" style="height:36px;padding:0 16px;border:none;border-radius:18px;background:#fff;color:#16265C;font:700 12px inherit;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>เรือเช่า
      </button>
    </span>
  </div>`;
  const kpiStrip='';

  // §bsRedesign · ตัวกรองย้ายเข้าไปอยู่หัวการ์ดรายการ · ยังเรียก setBoatPier / setBoatSt / setBoatLocType ตัวเดิม
  const _tabCss=(on)=>`min-height:32px;padding:0 11px;border-radius:16px;border:1px solid ${on?'#0F1B3D':'#CFCFC8'};background:${on?'#0F1B3D':'#fff'};color:${on?'#fff':'#0F1B3D'};font:600 12px inherit;font-family:inherit;cursor:pointer`;
  const _segCss=(on)=>`min-height:28px;padding:0 10px;border-radius:14px;border:1px solid ${on?'#0F1B3D':'#CFCFC8'};background:${on?'#EEF1F8':'#fff'};color:#0F1B3D;font:600 11.5px inherit;font-family:inherit;cursor:pointer`;
  const pierBtn=(val,label,n)=>((typeof laPierScoped==='function')&&laPierScoped()&&val!==boatPier) ? '' : `<button onclick="setBoatPier('${val}',null)" style="${_tabCss(boatPier===val)}">${label}${n==null?'':` <span style="font:400 11.5px 'DM Mono',monospace;opacity:.75">${n}</span>`}</button>`;
  const stBtn=(val,label)=>`<button onclick="setBoatSt('${val}',null)" style="${_segCss(boatSt===val)}">${label}</button>`;
  const locBtn=(val,label)=>`<button onclick="setBoatLocType('${val}',null)" style="${_segCss(boatLocType===val)}">${label}</button>`;
  const filterBar=`<div style="position:sticky;top:0;z-index:2;background:#fff;border-bottom:1px solid #ECEBE6;padding:10px 12px 9px">
    <div style="display:flex;flex-wrap:wrap;gap:6px">
      ${pierBtn('all','All',allCompany.length+allCharter.length)}${pierBtn('tublamu','Tub Lamu',tlCount)}${pierBtn('panwa','Visit Panwa',vpCount)}${rnCount?pierBtn('ranong','Ranong',rnCount):''}${shopCount?pierBtn('shop','In shop',shopCount):''}
    </div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:8px">
      <span style="font-size:11px;color:#5B6170;width:46px">Status</span>
      ${stBtn('all','Any')}${stBtn('available','Available')}${stBtn('fixing','Fixing')}${stBtn('unavailable','Unavailable')}
    </div>
    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:6px">
      <span style="font-size:11px;color:#5B6170;width:46px">Where</span>
      ${locBtn('all','Anywhere')}${locBtn('pier','At pier')}${locBtn('shop','In shop')}${locBtn('dock','On dock')}
    </div>
  </div>`;

  // Boat list section grouped by pier
  const buildBoatRow=(b,isCharter)=>{
    const cur=getCurStatus(b,TODAY_STR);
    const isSel=b.id===selBoatId;
    const c=isCharter?'#534AB7':boatAvatarColor(b);
    const init=boatInitials(b.name);
    // Charter: check if today is covered by any log entry
    const hasLogToday=(b.log||[]).some(e=>e.from<=TODAY_STR&&(!e.to||e.to>=TODAY_STR));
    const isCharterInactive=isCharter&&!hasLogToday;
    const ss=isCharterInactive?{bg:'#F4F2EE',color:'#666',label:'INACTIVE'}:STATUS_STYLE[cur.s||'available']||STATUS_STYLE.available;
    const engs=FL_ENGINES.filter(e=>e.boatId===b.id);
    const isSuzuki=engs.some(e=>e.brand==='Suzuki');
    const metaLeft=`${b.type} · ${b.cap||'?'} PAX${engs.length?' · '+engs.length+' EN':''}${isSuzuki?' · Suzuki':''}`;
    // Location pill from structured fields
    const allLocTypes=Object.values(LOCATION_TYPES).flat();
    const lt=cur.locType?allLocTypes.find(t=>t.val===cur.locType):null;
    const LOC_PILL_STYLE={pier:{bg:'#E1F5EE',color:'#0F6E56'},shop:{bg:'#FAEEDA',color:'#854F0B'},dock:{bg:'#FCEBEB',color:'#A32D2D'}};
    const lps=lt?LOC_PILL_STYLE[lt.type]:null;
    const locLabel=cur.detail||(lt?lt.label:'')||cur.loc||'';
    // Hide location pill if charter is inactive (no charter today)
    const locPill=(!isCharterInactive&&locLabel&&lps)?`<span style="display:inline-flex;align-items:center;gap:3px;background:${lps.bg};color:${lps.color};padding:1px 6px;border-radius:8px;font-size:9px;font-weight:600">${locLabel}${cur.province&&!locLabel.includes(cur.province)?' · '+cur.province:''}</span>`:((!isCharterInactive&&cur.loc)?`<span style="font-size:9px;color:${dim.ink3}">${cur.loc}</span>`:'');
    // Pier assignment badge (NEW)
    let asnBadge = '';
    if(typeof getActiveAssignment === 'function'){
      const active = getActiveAssignment(b);
      if(active){
        const toLbl = (typeof PIER_LABELS!=='undefined' ? PIER_LABELS[active.toPier] : active.toPier) || active.toPier;
        asnBadge = `<span style="display:inline-flex;align-items:center;gap:2px;background:#FDF2F8;color:#9F1B4F;padding:1px 6px;border-radius:8px;font-size:9px;font-weight:600;border:0.5px solid #F0C0D0" title="ย้ายไป ${toLbl} จนถึง ${active.endDate}">📍 ${toLbl.replace('Visit ','')}</span>`;
      }
    }
    // Project chip — active project for this boat (Phase 2)
    let projChip = '';
    if(typeof FL_PROJECTS !== 'undefined'){
      const activeProj = (FL_PROJECTS||[]).find(p=>p.boatId===b.id && p.status==='inprogress');
      if(activeProj){
        const from = new Date(activeProj.planFrom||activeProj.actualFrom||TODAY_STR);
        const today = new Date(TODAY_STR);
        const dayN  = Math.max(1, Math.ceil((today-from)/86400000)+1);
        const dayLbl = activeProj.planTo
          ? `day ${dayN}/${Math.max(1, Math.ceil((new Date(activeProj.planTo)-from)/86400000)+1)}`
          : `day ${dayN} · Open`;
        projChip = `<span onclick="event.stopPropagation();_selProjId='${activeProj.id}';nav(document.querySelector('[data-view=\\'fl-projects\\']'))" style="display:inline-flex;align-items:center;gap:4px;background:#EEF3FF;color:#3A6FF7;padding:2px 7px;border-radius:8px;font-size:9px;font-weight:600;border:0.5px solid rgba(58,111,247,.2);cursor:pointer" title="${activeProj.name} · click to open">${typeof flProjIcon==='function'?flProjIcon('wrench',9,'#3A6FF7',2):''} ${activeProj.no} · ${dayLbl}</span>`;
      }
    }
    // Subtle dim for unavailable/fixing boats · avatar grayscale + content opacity .65
    // (selected boat overrides this so user can see what they clicked)
    const isDimmed = !isSel && !isCharterInactive && (cur.s === 'unavailable' || cur.s === 'fixing');
    const avatarFilter = isDimmed ? 'filter:grayscale(1);' : '';
    const contentOpacity = isDimmed ? 'opacity:.65;' : '';
    /* §chEdit · ปุ่มแก้ไขบนแถวเรือเช่า · แก้ชื่อ ประเภท ที่นั่ง ท่า และช่วงวันเช่า
       stopPropagation เพราะทั้งแถวเป็นปุ่มเลือกเรืออยู่แล้ว */
    const editBtn=isCharter
      ? `<button onclick="event.stopPropagation();openBoatEdit('${b.id}')" title="แก้ไขเรือเช่า" style="background:none;border:none;color:${isSel?SVG_PINK.text:dim.ink4};font-size:12px;cursor:pointer;padding:2px 4px;flex-shrink:0;line-height:1">&#9998;</button>`
      : '';
    /* §bsRedesign · แถวกระชับ · ป้ายสถานะชิดขวาตำแหน่งเดียวกันทุกแถว · เลิกหรี่ตัวหนังสือของเรือที่ซ่อม/หยุดใช้
       (10 จาก 15 ลำกำลังซ่อม = หรี่เกือบทั้งรายการ อ่านยาก · ป้ายสถานะบอกอยู่แล้ว) เหลือแค่วงกลมชื่อเป็นขาวดำ */
    return`<div data-bid="${b.id}" data-q="${escB(((b.name||'')+' '+(b.type||'')).toLowerCase())}" onclick="selectBoat('${b.id}')" style="display:flex;align-items:center;gap:10px;min-height:54px;box-sizing:border-box;padding:7px 12px;cursor:pointer;border-bottom:1px solid #ECEBE6;background:${isSel?'#E8F3FB':'#fff'};${isSel?'box-shadow:inset 3px 0 0 #1272B3;':''}${isCharterInactive?'opacity:.65;':''}">
      <div style="width:32px;height:32px;border-radius:50%;background:${c};color:white;font-size:11px;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;${avatarFilter}">${init}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span style="font-size:13px;font-weight:600;color:#0F1B3D">${b.name}</span>${asnBadge}${projChip}${isCharter&&typeof chOwnChip==='function'?chOwnChip(b):''}</div>
        <div style="display:flex;align-items:center;gap:5px;margin-top:2px;flex-wrap:wrap;overflow:hidden">
          <span style="font-size:11px;color:#5B6170">${metaLeft}</span>
          ${locPill?'<span style="color:#9A9A92;font-size:10px">·</span>'+locPill:''}
        </div>
      </div>
      ${editBtn}<span style="flex:none;background:${ss.bg};color:${ss.color};padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">${ss.label}</span>
    </div>`;
  };

  const sectionHd=(label,color,bg,count)=>`<div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:9px 14px 6px;background:#FAFAF7;border-bottom:1px solid #ECEBE6">
    <span style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#3E4658">${String(label).replace(/^[^A-Za-z฀-๿]+/,'')}</span>
    <span style="font-size:11px;color:#5B6170">${count} boat${count===1?'':'s'}</span>
  </div>`;

  const tlList=companyBoats.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='tublamu');
  const vpList=companyBoats.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='panwa');
  const rnList=companyBoats.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='ranong');
  const shopList=companyBoats.filter(b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)==='shop');

  let listHtml='';
  if(tlList.length){listHtml+=sectionHd('Tub Lamu','#0F6E56','#E1F5EE',tlList.length)+tlList.map(b=>buildBoatRow(b,false)).join('');}
  if(vpList.length){listHtml+=sectionHd('Visit Panwa','#185FA5','#E6F1FB',vpList.length)+vpList.map(b=>buildBoatRow(b,false)).join('');}
  if(rnList.length){listHtml+=sectionHd('Ranong','#BA7517','#FAEEDA',rnList.length)+rnList.map(b=>buildBoatRow(b,false)).join('');}
  if(shopList.length){listHtml+=sectionHd('🔧 In Shop','#854F0B','#FAEEDA',shopList.length)+shopList.map(b=>buildBoatRow(b,false)).join('');}

  /* ══ §chByPier · เรือเช่าแยกย่อยตามท่าเหมือนเรือบริษัท ═══════════════════════════
     ของเดิมเรือเช่ากองรวมกันเป็นก้อนเดียว · ตอนนี้มี 7 ลำ กระจายอยู่หลายท่า
     คนหน้าท่าอยากรู้ว่า "ท่าเรามีเรือเช่าลำไหนบ้าง" ต้องไล่อ่านทีละแถว
     ใช้ตัวตัดสินท่าตัวเดียวกับเรือบริษัท (getBoatCurrentPier) · คำตอบจะได้ไม่ขัดกันเอง
     หัวข้อย่อยทำให้เล็กและเยื้องเข้ามา · จะได้อ่านออกว่าอยู่ในก้อนเรือเช่า ไม่ใช่ก้อนใหม่
     ลำที่ไม่รู้ท่า ไม่ทิ้ง · กองไว้ท้ายสุดใต้หัวข้อ "ยังไม่ระบุท่า" ให้เห็นว่าต้องไปเติม */
  const CH_PIER_GROUPS=[['tublamu','Tub Lamu','#0F6E56'],['panwa','Visit Panwa','#185FA5'],
                        ['ranong','Ranong','#BA7517'],['shop','🔧 In Shop','#854F0B']];
  const chSubHd=(val,label,color,count)=>`<div data-chpier="${val}" style="display:flex;align-items:center;gap:6px;margin:10px 0 4px;padding:0 4px 5px 10px;border-left:2px solid ${color};border-bottom:0.5px solid rgba(0,0,0,.05)">
    <span style="font-size:10px;font-weight:600;color:${color}">${label}</span>
    <span style="background:rgba(0,0,0,.04);color:${color};padding:0 6px;border-radius:8px;font-size:9px;font-weight:600">${count}</span>
  </div>`;
  const chGroupedRows=(list,rowFn,d)=>{
    if(!list.length) return `<div style="font-size:11px;color:${d.ink3};text-align:center;padding:12px">ไม่ตรงกับ filter</div>`;
    const pierOf=b=>(typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier)||'';
    let out='', seen=0;
    CH_PIER_GROUPS.forEach(([val,label,color])=>{
      const g=list.filter(b=>pierOf(b)===val);
      if(!g.length) return;
      seen+=g.length;
      out+=chSubHd(val,label,color,g.length)+g.map(b=>rowFn(b,true)).join('');
    });
    const rest=list.filter(b=>!CH_PIER_GROUPS.some(([val])=>pierOf(b)===val));
    if(rest.length) out+=chSubHd('other','ยังไม่ระบุท่า','#8A8A8A',rest.length)+rest.map(b=>rowFn(b,true)).join('');
    return out;
  };

  // Charter section
  let charterHtml='';
  if(allCharter.length){
    charterHtml=`<div data-chhd="1" style="display:flex;align-items:center;gap:8px;padding:8px 14px;background:#F1EEF9;border-bottom:1px solid #ECEBE6">
      <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:#3E2A78">เรือเช่า</span>
      <span style="font-size:11px;color:#5B6170">${charterBoats.length} boat${charterBoats.length===1?'':'s'}</span>
      ${_chOwnN?`<span title="เปิดขายแล้วแต่ยังไม่ได้จองกับเจ้าของเรือ" style="display:inline-flex;align-items:center;gap:3px;padding:1px 8px;border-radius:9px;font-size:10.5px;font-weight:700;background:#FBE8FA;color:#86198F;border:1px dashed #C026D3">${_chOwnN} ลำยังไม่จองเจ้าของ</span>`:''}
      <button onclick="openCharterModal()" style="margin-left:auto;height:28px;background:#fff;color:#0F1B3D;border:1px solid #CFCFC8;border-radius:14px;padding:0 11px;font:600 11.5px inherit;font-family:inherit;cursor:pointer">+ เพิ่ม</button>
    </div>`+chGroupedRows(charterBoats,buildBoatRow,dim);
  }

  if(!companyBoats.length&&!charterBoats.length){
    listHtml=`<div style="font-size:12px;color:${dim.ink3};text-align:center;padding:30px 0">ไม่พบเรือตามตัวกรอง</div>`;
  }

  /* §bsKeepScroll · id คงที่ เพื่อจำตำแหน่งเลื่อนข้ามการวาดใหม่ (ดูท้ายฟังก์ชัน) */
  const listPanel=`<div id="bs-list-panel" style="background:#fff;border-radius:12px;border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 40px rgba(2,10,30,.34);max-height:calc(100vh - 110px);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin">
    ${filterBar}
    ${listHtml}
    ${charterHtml}
  </div>`;

  // Detail panel placeholder — actual content handled by selectBoat() in the original `bdp` element
  const detailPanel=`<div id="bs-detail-mount" style="background:white;border-radius:12px;padding:0;border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 40px rgba(2,10,30,.34);min-height:400px;overflow:hidden"></div>`;

  // Detach bdp before resetting innerHTML to avoid losing it
  const bdp=document.getElementById('bdp');
  if(bdp&&bdp.parentNode){
    bdp.parentNode.removeChild(bdp);
  }

  /* ══ §bsKeepScroll · คลิกเรือแล้วรายการเด้งกลับไปบนสุด ═══════════════════════════
     ผู้ใช้แจ้ง "พอกดแล้วเด้งบน" · เกิดกับเรือเช่าเป็นหลักเพราะอยู่ท้ายรายการ
     selectBoat เรียก renderBoats ซึ่งเขียนทับ innerHTML ของทั้ง #bs-pink-wrap
     แผงรายการจึงเป็น element ใหม่เอี่ยม scrollTop = 0 เสมอ
     วัดจริง · เลื่อนลงไป 601px แล้วคลิกแถวล่างสุด แถวนั้นตกจาก y=1077 ไป y=1676
     คือหลุดออกนอกจอ ทั้งที่เพิ่งกดมันไปหมาด ๆ
     จำตำแหน่งไว้ก่อนวาด แล้วคืนให้ทันทีหลังวาด · คืนหลัง innerHTML ในจังหวะเดียวกัน
     (ไม่ใช้ setTimeout · จะเห็นภาพกระพริบขึ้นบนสุดก่อนหนึ่งเฟรม) */
  const _keepEl=document.getElementById('bs-list-panel');
  const _keepTop=_keepEl?_keepEl.scrollTop:0;
  const _keepWin=window.scrollY;
  /* §bsFit · แผงขวาเลื่อนในตัวเองแล้ว · บันทึกสถานะจากช่องวันท้ายปี = วาดใหม่ทั้งหน้า ต้องคืนตำแหน่งเลื่อนของแผงขวาด้วย */
  const _keepDet=(window._bsDetFor===selBoatId) ? ((document.getElementById('bs-detail-mount')||{}).scrollTop||0) : 0;

  // Wrap
  document.getElementById('bs-pink-wrap').innerHTML=`
    ${headerBar}
    ${kpiStrip}
    <div class="bs-2col" style="display:grid;grid-template-columns:380px minmax(0,1fr);gap:13px;align-items:start">
      ${listPanel}
      ${detailPanel}
    </div>`;

  /* §bsKeepScroll · คืนตำแหน่งเลื่อนของรายการ · ทำก่อนวาดแผงขวา
     แผงขวาสูงไม่เท่ากันแต่ละลำ · ถ้าคืนทีหลังเบราว์เซอร์อาจหนีบค่าไว้ตามความสูงเก่า */
  const _newEl=document.getElementById('bs-list-panel');
  if(_newEl&&_keepTop) _newEl.scrollTop=_keepTop;

  // Hide original bdp (we render custom detail instead)
  if(bdp){
    bdp.style.display='none';
    document.body.appendChild(bdp); // keep in DOM for JS access
  }

  // Render custom detail
  renderBoatDetailPink();
  /* §bsKeepScroll · แผงขวาเพิ่งเปลี่ยนความสูง · หน้าจออาจถูกดันขึ้นตาม
     คืนตำแหน่งหน้าต่างหลังวาดครบแล้ว และคืนของรายการซ้ำอีกครั้งเผื่อโดนหนีบ */
  if(_newEl&&_keepTop&&_newEl.scrollTop!==_keepTop) _newEl.scrollTop=_keepTop;
  if(_keepWin&&window.scrollY!==_keepWin) window.scrollTo(0,_keepWin);
  window._bsDetFor=selBoatId;
  bsFit(); bsApplyQ();
  if(_keepDet){ const _dm=document.getElementById('bs-detail-mount'); if(_dm) _dm.scrollTop=_keepDet; }
}
function bsCalShift(n){
  if(typeof window.bsCalDate==='undefined'||!window.bsCalDate)window.bsCalDate=new Date(TODAY_STR);
  const d=new Date(window.bsCalDate);
  d.setDate(1);
  d.setMonth(d.getMonth()+n);
  window.bsCalDate=d;
  if(typeof renderBoatDetailPink==='function')renderBoatDetailPink();
}
function bsCalToday(){
  window.bsCalDate=new Date(TODAY_STR);
  if(typeof renderBoatDetailPink==='function')renderBoatDetailPink();
}
function bsCellClick(ds,logId,direct){
  if(!selBoatId)return;
  /* §chOwnCell · เรือเช่า กดวันในช่วงเช่า = กล่องเลือก ยังไม่จอง / จองแล้ว (07-charter.js) · direct=1 ข้ามไปฟอร์มสถานะเดิม */
  if(!direct&&logId&&typeof chOwnPop==='function'){
    const _b=getBoat(selBoatId);
    if(_b&&_b.ownership==='charter'){
      const _ev=window.event, _cell=_ev&&_ev.currentTarget&&_ev.currentTarget.getBoundingClientRect?_ev.currentTarget:null;
      if(chOwnPop(selBoatId,logId,ds,_cell)) return;
    }
  }
  // Always open ADD modal pre-filled with the clicked date.
  // This avoids the confusing UX where editing a long-running entry
  // changes the color across many days at once.
  if(typeof openAddStatusModal==='function'){
    openAddStatusModal();
    /* §bsCellTo · คลิกช่องวันที่แล้ววันจบต้องตามไปด้วย
       ของเดิมเขียนทับแค่ช่องวันเริ่ม · วันจบค้างเป็น "วันนี้" ที่ openAddStatusModal ใส่ไว้
       คลิกวันข้างหน้าทีไร ฟอร์มจึงเปิดมาแบบวันจบอยู่ก่อนวันเริ่ม แล้วกดบันทึกไม่ผ่าน
       (เจอจริง · คลิก 14 พ.ย. ได้ฟอร์ม 14/11/2026 → 30/09/2026)
       ตัวจัดให้อัตโนมัติเป็น onchange ซึ่งไม่ทำงานตอนโค้ดตั้งค่าเอง จึงต้องตั้งทั้งสองช่อง
       วันจบ = วันที่กด · เท่ากับหนึ่งวัน แล้วค่อยลากยาวเองถ้าต้องการ */
    const fromInp=document.getElementById('fm-st-from');
    const toInp=document.getElementById('fm-st-to');
    if(fromInp)fromInp.value=ds;
    if(toInp)toInp.value=ds;
  }
}
function bsDebugLog(bid){
  const b=getBoat(bid);if(!b){alert('Boat not found');return;}
  const log=b.log||[];
  // Build readable summary
  const sorted=[...log].sort((a,z)=>(a.from||'').localeCompare(z.from||''));
  const lines=sorted.map((e,i)=>`${i+1}. ${e.s.padEnd(12)} ${e.from} → ${e.to||'(open)'}${e.loc?' @ '+e.loc:''}${e.note?' · '+e.note:''}`);
  // Test getCurStatus for next 30 days
  const today=new Date(TODAY_STR);
  const testLines=[];
  for(let i=0;i<30;i++){
    const d=new Date(today);
    d.setDate(today.getDate()+i);
    const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
    const cs=getStoredStatus(b,ds);   /* §boatEff3 · debug ต้องเห็นค่าดิบ */
    testLines.push(`${ds}: ${cs.s}${cs.loc&&cs.loc!=='-'?' @ '+cs.loc:''}`);
  }
  const summary=`Boat: ${b.name} (${bid})\n\nLog entries (${log.length}):\n${lines.join('\n')||'(empty)'}\n\nNext 30 days getCurStatus:\n${testLines.join('\n')}`;
  // Show in modal-like prompt or just alert
  const w=window.open('','_blank','width=600,height=700,scrollbars=yes');
  if(w){
    w.document.write(`<pre style="font-family:monospace;font-size:12px;padding:20px;white-space:pre-wrap">${summary.replace(/</g,'&lt;')}</pre>`);
  } else {
    console.log(summary);
    alert('Log:\n\n'+summary.slice(0,2000)+(summary.length>2000?'\n...':''));
  }
}

// Cleanup overlapping/duplicate log entries
function bsCleanupLog(bid){
  const b=getBoat(bid);if(!b||!b.log)return;
  if(!confirm('ทำความสะอาด log ของ '+b.name+'?\n\n• ลบ entries ซ้ำ\n• Trim overlaps\n• คง fixing log ที่ผูกกับ MJ ที่ยังเปิดอยู่ (to:null)')) return;
  // Build set of MJ.no's that are still inprogress for this boat
  const activeMjNos = new Set();
  if(typeof FL_MAINT !== 'undefined'){
    FL_MAINT.forEach(mj=>{
      if(mj.status==='inprogress' && mj.boatId===bid && mj.no){
        activeMjNos.add(mj.no);
      }
    });
  }
  const isLinkedToActiveMj = (e) => {
    if(e.s !== 'fixing' || !e.note) return false;
    for(const no of activeMjNos){
      if(e.note.includes(no)) return true;
    }
    return false;
  };
  // Sort by from ASC
  const sorted=[...b.log].sort((a,z)=>(a.from||'').localeCompare(z.from||''));
  const dayBefore=(ds)=>{
    const p=ds.split('-').map(Number);
    const d=new Date(p[0],p[1]-1,p[2]);
    d.setDate(d.getDate()-1);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  // Remove exact duplicates (same from + same to + same s)
  const seen=new Set();
  const dedup=[];
  sorted.forEach(e=>{
    const key=`${e.from}|${e.to||'open'}|${e.s}|${e.note||''}`;
    if(!seen.has(key)){seen.add(key);dedup.push(e);}
  });
  // Dedupe: ลบ fixing logs ซ้ำที่ link MJ เดียวกัน (เก็บ first)
  const seenMjFixing = new Set();
  dedup.forEach(e=>{
    if(e.s !== 'fixing' || !e.note) return;
    for(const no of activeMjNos){
      if(e.note.includes(no)){
        if(seenMjFixing.has(no)){
          e._remove = true;
        } else {
          seenMjFixing.add(no);
        }
        break;
      }
    }
  });
  // Trim each entry's `to` to be < next entry's `from`
  const filtered = dedup.filter(e=>!e._remove);
  for(let i=0;i<filtered.length-1;i++){
    const cur=filtered[i],nxt=filtered[i+1];
    if(!nxt.from)continue;
    if(!cur.to||cur.to>=nxt.from){
      /* §bsFuture · ของเดิมลบ available ทิ้งแล้วเก็บช่วงซ่อมไว้
         แต่ available ที่มาทีหลังคือคนบอกว่าเรือกลับมาใช้ได้แล้ว ทั้งที่ใบซ่อมยังไม่ปิด
         (รออะไหล่ / รอเอกสาร) · เกิดขึ้นจริงตลอด · ให้ปิดช่วงซ่อมแทน ไม่ลบของคน */
      cur.to=dayBefore(nxt.from);
      if(cur.to<cur.from){cur._remove=true;}
    }
  }
  // Last entry: if open (to=null) AND NOT linked to active MJ → close it
  // If linked to active MJ → keep open
  const final = filtered.filter(e=>!e._remove);
  if(final.length){
    const last=final[final.length-1];
    if(!last.to && !isLinkedToActiveMj(last)){
      last.to = last.from;
    }
  }
  /* Force reopen any fixing log linked to active MJ
     §bsFuture · เปิดค้างได้เฉพาะอันสุดท้ายของไทม์ไลน์ · ถ้ามีสถานะอื่นตามหลังอยู่
     แล้วยังดันเปิดคืน ช่วงซ่อมจะคร่อมทับสถานะที่คนตั้งไว้ทีหลังทั้งหมด */
  final.forEach((e,i)=>{
    if(isLinkedToActiveMj(e) && i===final.length-1){
      e.to = null;
    }
  });
  b.log = final;
  if(typeof save==='function')save();
  if(typeof renderBoats==='function')renderBoats();
  alert('เสร็จ! เหลือ '+b.log.length+' entries\n'+(activeMjNos.size?'(เก็บ '+activeMjNos.size+' fixing log ผูก MJ ที่เปิดอยู่)':''));
}

function renderBoatDetailPink(){
  const mount=document.getElementById('bs-detail-mount');
  if(!mount)return;
  const dim={bg:'#F4F2EE',ink:'#1A1A1A',ink2:'#666',ink3:'#999',ink4:'#bbb',ink5:'#ccc',line:'rgba(0,0,0,.04)',line2:'#f0f0f0'};
  const SVG_PINK={accent:'#E03B7E',soft:'#FCE5EC',text:'#9F1B4F'};

  if(!selBoatId){
    mount.innerHTML=`<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:400px;padding:40px;color:${dim.ink3};gap:10px;text-align:center">
      <div style="font-size:36px;opacity:.25">⛵</div>
      <div style="font-size:13px;color:${dim.ink2};font-weight:500">เลือกเรือเพื่อดู Timeline</div>
      <div style="font-size:11px;color:${dim.ink3}">คลิกเรือทางซ้ายเพื่อดูข้อมูลและประวัติสถานะ</div>
    </div>`;
    return;
  }

  const b=getBoat(selBoatId);
  if(!b){mount.innerHTML='';return;}

  const allCompany=BOATS.filter(x=>x.ownership!=='charter'&&!x.retired);
  const palette=['#185FA5','#534AB7','#1D9E75','#BA7517','#A32D2D','#0F6E56','#7F77DD','#D85A30','#993556','#185FA5'];
  const idx=allCompany.findIndex(x=>x.id===b.id);
  const isCharter=b.ownership==='charter';
  const _idc=(typeof getBoatColor==='function')?getBoatColor(b.id):null;
  const ac=(isCharter&&!b.color)?'#534AB7':((_idc&&_idc.text&&_idc.text!=='#666')?(_idc.fill||_idc.text):palette[(idx<0?0:idx)%palette.length]);   /* §boatFill · เรือเช่าที่ตั้งสีไว้ใช้สีของมัน */
  const initials=(()=>{
    const w=b.name.split(/\s+/);
    if(w.length>=2)return (w[0][0]+w[1][0]).toUpperCase();
    if(b.name.length>=2&&/\d/.test(b.name))return (b.name.match(/[A-Z]/g)?.[0]||b.name[0])+b.name.slice(-1);
    return b.name.slice(0,2).toUpperCase();
  })();

  const cur=getCurStatus(b,TODAY_STR);
  const PIER_LBL={tublamu:'Tub Lamu Pier',panwa:'Visit Panwa',ranong:'Ranong Pier'};
  const curPier=typeof getBoatCurrentPier==='function'?getBoatCurrentPier(b):b.pier;
  const pierDisplay=cur.loc||PIER_LBL[curPier]||curPier;

  const STATUS_STYLE={
    available:{bg:'#DDF1EA',color:'#0B5A43',label:'Available'},
    fixing:{bg:'#FBEBD3',color:'#7A4300',label:'Fixing'},
    unavailable:{bg:'#FBE3E0',color:'#8E2019',label:'Unavailable'}
  };
  // Charter: check if today is covered by log entry
  const hasLogToday=(b.log||[]).some(e=>e.from<=TODAY_STR&&(!e.to||e.to>=TODAY_STR));
  const isCharterInactive=isCharter&&!hasLogToday;
  const ss=isCharterInactive?{bg:'#F4F2EE',color:'#666',label:'INACTIVE'}:STATUS_STYLE[cur.s||'available']||STATUS_STYLE.available;

  // Engine stats
  const engs=FL_ENGINES.filter(e=>e.boatId===b.id);
  const engBrandModel=engs.length?(()=>{
    const brands={};
    engs.forEach(e=>{const k=`${e.brand} ${e.model}`;brands[k]=(brands[k]||0)+1;});
    const top=Object.entries(brands).sort((a,b)=>b[1]-a[1])[0];
    return top?top[0]:'';
  })():'';
  const avgHours=engs.length?Math.round(engs.reduce((s,e)=>s+(typeof flEngHours==='function'?flEngHours(e.id):(e.baseHours||0)),0)/engs.length):0;

  // Spares on board
  const spareGbs=FL_GEARBOXES.filter(g=>g.spareLocation==='boat:'+b.id);
  const spareProps=FL_PROPELLERS.filter(p=>p.spareLocation==='boat:'+b.id);
  const totalSpares=spareGbs.length+spareProps.length;
  const spareDetail=totalSpares?[spareGbs.length?spareGbs.length+' gearbox'+(spareGbs.length>1?'es':''):'',spareProps.length?spareProps.length+' prop'+(spareProps.length>1?'s':''):''].filter(x=>x).join(' · '):'no spares';

  // Last service hours ago — from FL_MAINT done jobs for this boat
  const doneJobs=FL_MAINT.filter(m=>m.boatId===b.id&&m.status==='done').sort((a,b)=>(b.endDate||b.startDate||'').localeCompare(a.endDate||a.startDate||''));
  const lastServiceLabel=doneJobs.length?(()=>{
    const j=doneJobs[0];
    const dt=j.endDate||j.startDate;
    if(!dt)return '';
    const d=new Date(dt);
    const diffDays=Math.floor((new Date(TODAY_STR)-d)/(86400000));
    return diffDays>=0?`${diffDays} days ago`:'';
  })():'no service';

  /* §bsYearCal (2026-10-07) · ปฏิทินสถานะทั้งปี 12 เดือน แบบเดียวกับปฏิทินของหน้า Programs
     ผู้ใช้เลือกแบบนี้เพราะเห็นภาพรวมทั้งปี · และขอให้ยังเห็นว่าวันนั้นเรืออยู่ท่าไหน ด้วยตัวอักษรคนละสีกับสีสถานะ
     ตรรกะต่อช่องเหมือนของเดิมทุกข้อ:
       · สถานะอ่านจาก getStoredStatus (ช่องนี้คลิกแล้วแก้แถวนั้น ต้องตรงกับตาราง · §boatEff3)
       · ท่าอ่านจาก getBoatCurrentPier(เรือ, วัน) กติกาเดียวกับทั้งระบบ (§bsCalPier)
       · เรือเช่าวันที่ไม่มี log = ช่องว่าง · วันข้างหน้าที่ยังไม่มี log = ช่องว่าง (ยังโชว์ท่า)
       · คลิกช่อง = bsCellClick เปิดฟอร์มเพิ่มสถานะของวันนั้น
     ปีที่ดู = ปีของ window.bsCalDate (ตัวแปรเดิม) · ปุ่มเลื่อนปีเรียก bsCalShift(±12) */
  if(typeof window.bsCalDate==='undefined'||!window.bsCalDate)window.bsCalDate=new Date(TODAY_STR);
  const calRef=window.bsCalDate;
  const today=new Date(TODAY_STR);
  const yr=calRef.getFullYear();
  const MONTHS_EN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  if(window.bsDebug)console.log('[BoatStatus]',b.name,'log:',JSON.parse(JSON.stringify(b.log||[])));
  const _bsPierShort={tublamu:'TL',panwa:'VP',ranong:'RN',shop:'SH'};
  /* สีตัวอักษรของท่า · เลี่ยงเขียว/ส้ม/แดงที่เป็นสีพื้นของสถานะ · วางบนป้ายขาวจึงอ่านออกบนพื้นทุกสี */
  const _bsPierInk={tublamu:'#0B4FA8',panwa:'#6B21A8',ranong:'#00646E',shop:'#1F1F1F'};
  const _bsPierFull=p=>p==='shop'?'In shop':((typeof PIER_LABELS!=='undefined'&&PIER_LABELS[p])||((typeof laPierName==='function')?laPierName(p):p)||p);
  /* [พื้นวันที่ผ่านมา/วันนี้, ตัวหนังสือ, พื้นวันข้างหน้าที่มี log, ตัวหนังสือวันข้างหน้า] */
  const _bsFill={available:['#DDF1EA','#0B3D2E','#EEF8F4','#0B3D2E'],fixing:['#E0A040','#3D2A05','#F5DDB2','#5C4310'],unavailable:['#A1271F','#FFFFFF','#EDB5AF','#5A120D']};
  const _bsStLbl={available:'Available',fixing:'Fixing',unavailable:'Unavailable'};
  const _bsNoTag='<span style="height:11px"></span>';
  let _chOwnCal=false;   /* §chOwn · มีช่องลายเหลืองในปีนี้ → โชว์คำอธิบายใต้ปฏิทิน */
  const bsMonth=(mo)=>{
    const first=new Date(yr,mo,1).getDay(), n=new Date(yr,mo+1,0).getDate();
    let cells='', nFix=0, nUn=0;
    for(let i=0;i<first;i++) cells+='<div></div>';
    for(let d=1;d<=n;d++){
      const ds=`${yr}-${String(mo+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const isToday=ds===TODAY_STR, isFuture=ds>TODAY_STR;
      const logEntry=(b.log||[]).find(e=>e.from<=ds&&(!e.to||e.to>=ds));
      const logId=logEntry?logEntry.id:null;
      const charterOff=isCharter&&!logId;
      /* §bsCalJob (2026-11-16) · owner: "ต้องกด Start ด้วยไหม ตอนนี้ยังไม่ขึ้น" (MJ-361 · Aluminous1 · 18 พ.ย.)
         ปฏิทินอ่านแค่แถวในตารางสถานะ · ใบงานที่กันเรือ (กำลังทำ หรือวางล่วงหน้า §mjPlanBlock) ไม่เคยขึ้นที่นี่
         ทั้งที่ทั้งระบบนับว่าเรือไม่ว่าง · ช่องจึงบอกไม่ตรงกับกระดานจัดเรือ
         ตอนนี้ · วันที่ใบงานกันเรือ ระบายสีตามใบงาน เป็นลายทาง + บอกเลขใบใน tooltip
         คลิกช่องยังแก้แถวในตารางเหมือนเดิม (ช่องลายไม่ได้มาจากตาราง จึงแก้ที่ใบงาน) */
      let _jb=null;
      if(!charterOff){ try{ const _ef=(typeof boatEffStatus==='function')?boatEffStatus(b,ds):null; if(_ef&&_ef.jobBlockNos) _jb=_ef; }catch(_){} }
      const blank=charterOff||(isFuture&&!logId&&!_jb);
      let pr=''; if(!charterOff){ try{ pr=getBoatCurrentPier(b,ds)||''; }catch(_){} }
      const tag=pr?`<span data-bspier="${pr}" style="font:700 9px/1 'DM Sans',sans-serif;letter-spacing:.02em;padding:1px 2px;border-radius:2px;background:#fff;color:${_bsPierInk[pr]||'#1F1F1F'}">${_bsPierShort[pr]||String(pr).slice(0,2).toUpperCase()}</span>`:_bsNoTag;
      let bg='#fff', fg='#8A8A82', ring='inset 0 0 0 1px #ECEBE6', stTxt='no status set', dark=false;
      if(!blank){
        const stv=(_jb&&_jb.s)||getStoredStatus(b,ds).s||'available';
        const f=_bsFill[stv]||_bsFill.available;
        bg=isFuture?f[2]:f[0]; fg=isFuture?f[3]:f[1]; ring='none'; stTxt=_bsStLbl[stv]||stv; dark=(stv==='unavailable'&&!isFuture);
        if(_jb){   /* §bsCalJob · ลายทาง = มาจากใบงาน ไม่ใช่แถวในตาราง */
          const _lt=isFuture?'#FFFFFF':'rgba(255,255,255,.55)';
          bg=`repeating-linear-gradient(135deg,${bg} 0 5px,${_lt} 5px 7px)`;
          stTxt+=' · จากใบงาน '+_jb.jobBlockNos+((_jb.jobBlock||[]).some(j=>j.plan)?' (วางไว้ล่วงหน้า ยังไม่กด Start)':'');
        }
        if(stv==='fixing') nFix++; else if(stv==='unavailable') nUn++;
        /* §chOwn · ช่วงเช่าที่ยังไม่จองกับเจ้าของ = ลายเหลือง + ขอบประ */
        if(isCharter&&logEntry&&typeof chOwnPending==='function'&&chOwnPending(logEntry)){
          bg=`repeating-linear-gradient(135deg,${bg} 0 5px,#F5C6F2 5px 8px)`; ring='inset 0 0 0 1.5px #C026D3'; stTxt+=' · ยังไม่ได้จองกับเจ้าของเรือ'; _chOwnCal=true;
        }
      }
      if(isToday) ring='inset 0 0 0 2px #0F1B3D'+(dark?', inset 0 0 0 3px #fff':'');
      cells+=`<div onclick="bsCellClick('${ds}',${logId?`'${logId}'`:'null'})" title="${ds} · ${stTxt}${pr?' · '+_bsPierFull(pr):''}" style="height:34px;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;cursor:pointer;background:${bg};color:${fg};box-shadow:${ring}"><span style="font:${isToday?700:400} 11px/1 'DM Mono',monospace">${d}</span>${tag}</div>`;
    }
    const isNow=(today.getFullYear()===yr)&&(today.getMonth()===mo);
    const note=[nFix?nFix+' fixing':'', nUn?nUn+' unavail':''].filter(x=>x).join(' · ');
    return `<div>
      <div style="font-size:11px;font-weight:700;color:#0F1B3D;text-transform:uppercase;letter-spacing:.06em;margin-bottom:5px;display:flex;align-items:baseline;justify-content:space-between;gap:6px">
        <span>${MONTHS_EN[mo]}${isNow?` <span style="background:#0F1B3D;color:#fff;padding:1px 5px;border-radius:4px;font-size:8.5px;letter-spacing:.04em;vertical-align:1px">NOW</span>`:''}</span>
        ${note?`<span style="font-size:10.5px;font-weight:600;color:#7A4300;text-transform:none;letter-spacing:0">${note}</span>`:''}
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;font-size:9.5px;color:#5B6170;text-align:center;margin-bottom:3px;font-weight:600">
        <span style="color:#A63A1C">Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span style="color:#A63A1C">Sa</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${cells}</div>
    </div>`;
  };
  let yearHtml=''; for(let m=0;m<12;m++) yearHtml+=bsMonth(m);

  // Recent status changes — show ALL log entries (sorted by from desc)
  const events=[];
  if(b.log&&Array.isArray(b.log)){
    [...b.log].sort((a,b)=>(b.from||'').localeCompare(a.from||'')).forEach(st=>{
      events.push({
        date:st.from,
        endDate:st.to,
        status:st.s,
        title:(st.note?String(st.note).replace(/⏳\s*/g,''):'')||(st.s==='fixing'?'อยู่ระหว่างซ่อม':st.s==='available'?'พร้อมใช้งาน':'ไม่พร้อมใช้'),
        province:st.province||'',
        locType:st.locType||'',
        detail:st.detail||'',
        legacyLoc:st.loc||'',
        logId:st.id,
        outcome:st.s==='available'?'พร้อม':(st.s==='fixing'?(st.to?'ซ่อมเสร็จ':'ซ่อมอยู่'):'หยุดใช้')
      });
    });
  }

  const fmtEvtDate=(start,end)=>{
    if(!start)return '';
    const s=new Date(start);
    const sYr=s.getFullYear();
    const sLabel=`${MONTHS_EN[s.getMonth()]} ${s.getDate()}`;
    if(!end||end===start)return sLabel;
    const e=new Date(end);
    const eYr=e.getFullYear();
    if(eYr!==sYr)return `${sLabel}, ${sYr} → ${MONTHS_EN[e.getMonth()]} ${e.getDate()}, ${eYr}`;
    if(e.getMonth()===s.getMonth())return `${sLabel}–${e.getDate()}`;
    return `${sLabel} → ${MONTHS_EN[e.getMonth()]} ${e.getDate()}`;
  };

  const fmtDuration=(start,end)=>{
    if(!start||!end)return '';
    const s=new Date(start),e=new Date(end);
    const days=Math.round((e-s)/86400000)+1;
    if(days<=0)return '';
    if(days===1)return '1 วัน';
    if(days<30)return `${days} วัน`;
    const months=Math.round(days/30);
    if(months<12)return `${months} เดือน`;
    const years=Math.floor(months/12);
    const remM=months%12;
    return remM?`${years}\u0e1b ${remM}\u0e14`:`${years} ปี`;
  };

  const allLocTypesH=Object.values(LOCATION_TYPES).flat();
  const LOC_PILL_STYLE_H={pier:{bg:'#E1F5EE',color:'#0F6E56'},shop:{bg:'#FAEEDA',color:'#854F0B'},dock:{bg:'#FCEBEB',color:'#A32D2D'}};

  const eventsHtml=events.length?events.map((ev,idx)=>{
    const evSt=STATUS_STYLE[ev.status]||STATUS_STYLE.available;
    const isLast=idx===events.length-1;
    const outcomeColor=ev.status==='available'?'#0F6E56':(ev.status==='fixing'?'#854F0B':'#A32D2D');
    const dur=fmtDuration(ev.date,ev.endDate);
    const clickHandler=ev.logId?`onclick="editStatus('${b.id}','${ev.logId}')"`:'';
    // Build location pill
    const lt=ev.locType?allLocTypesH.find(t=>t.val===ev.locType):null;
    const lps=lt?LOC_PILL_STYLE_H[lt.type]:null;
    const locLbl=ev.detail||(lt?lt.label:'');
    let locHtml='';
    if(locLbl&&lps){
      locHtml=`<div style="display:flex;align-items:center;gap:5px;margin-top:3px"><span style="background:${lps.bg};color:${lps.color};padding:1px 7px;border-radius:5px;font-size:10.5px;font-weight:600">${locLbl}</span>${ev.province?'<span style="color:'+dim.ink5+';font-size:9px">·</span><span style="font-size:10px;color:'+dim.ink3+'">'+ev.province+'</span>':''}</div>`;
    } else if(ev.legacyLoc){
      /* ค่าเก่าบางแถวเก็บขีดไว้แทนค่าว่าง · ไม่ต้องโชว์ขีดเป็นบรรทัดที่สอง */
      if(!/^[\s\-–—]*$/.test(String(ev.legacyLoc))) locHtml=`<div style="font-size:11px;color:#5B6170;margin-top:2px">${ev.legacyLoc}</div>`;
    }
    /* §bsDetail2 · แถวประวัติกระชับลง · ผลลัพธ์ (ซ่อมอยู่/ซ่อมเสร็จ/พร้อม) เป็นป้ายเดียวกับป้ายสถานะ · แถวที่ยังไม่จบเน้นพื้น */
    const open=!ev.endDate;
    return`<div ${clickHandler} style="display:grid;grid-template-columns:132px minmax(0,1fr) auto 14px;gap:12px;min-height:48px;box-sizing:border-box;padding:7px 14px;align-items:center;${isLast?'':'border-bottom:1px solid #ECEBE6;'}background:${open?'#F3F8FC':'#fff'};cursor:${ev.logId?'pointer':'default'}">
      <div>
        <div style="font-family:'DM Mono',monospace;font-size:12px;color:#0F1B3D;font-weight:500">${fmtEvtDate(ev.date,ev.endDate)}</div>
        ${dur?`<div style="font-size:11px;color:#5B6170;margin-top:1px">${dur}</div>`:''}
      </div>
      <div style="min-width:0">
        <div style="display:flex;align-items:center;gap:8px;min-width:0"><span style="flex:none;background:${evSt.bg};color:${evSt.color};padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">${evSt.label}</span><span style="font-size:13px;color:#0F1B3D;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ev.title}</span></div>
        ${locHtml}
        ${ev.logId?flAudLine(ev.logId):''}
      </div>
      <span style="font-size:11.5px;color:${open?'#0F1B3D':'#5B6170'};font-weight:${open?700:500};white-space:nowrap">${ev.outcome}</span>
      <span style="color:#9A9A92;font-size:14px">${ev.logId?'›':''}</span>
    </div>`;
  }).join(''):`<div style="font-size:11px;color:${dim.ink3};text-align:center;padding:20px">ยังไม่มีประวัติสถานะ</div>`;

  // Render
  const _bsBtn='height:36px;padding:0 15px;border-radius:18px;font:600 12px inherit;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px';
  const _bsFact=(l,v,c)=>`<div style="flex:1 1 150px;padding:9px 14px;border-right:1px solid #ECEBE6"><div style="font-size:11px;color:#5B6170">${l}</div><div style="margin-top:2px;font-size:13.5px;font-weight:600;color:${c||'#0F1B3D'}">${v}</div></div>`;
  const _bsLg=(sw,l)=>`<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:16px;height:16px;border-radius:4px;box-sizing:border-box;${sw}"></span>${l}</span>`;
  const _bsLoc=(k,l)=>`<span style="display:inline-flex;align-items:center;gap:5px"><span style="font:700 10px/1 'DM Sans',sans-serif;padding:2px 4px;border-radius:3px;background:#fff;border:1px solid #E4E3DD;color:${_bsPierInk[k]}">${_bsPierShort[k]}</span>${l}</span>`;
  const _bsNav='width:32px;height:32px;background:#fff;border:1px solid #CFCFC8;border-radius:8px;cursor:pointer;color:#0F1B3D;display:inline-flex;align-items:center;justify-content:center';
  const _bsTool='height:32px;background:#fff;border:1px solid #CFCFC8;border-radius:8px;padding:0 10px;cursor:pointer;color:#3E4658;font:600 11.5px inherit;font-family:inherit';
  mount.innerHTML=`<div style="background:white;padding:18px 20px 20px">
    <div style="display:flex;align-items:center;gap:10px;padding-bottom:12px;border-bottom:1px solid rgba(0,0,0,.06);margin-bottom:14px">
      <div style="width:44px;height:44px;border-radius:50%;background:${ac};color:white;font-size:14px;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0">${initials}</div>
      <div style="flex:1;min-width:0">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="font-size:18px;font-weight:700">${b.name}</span><button onclick="openBoatEdit('${b.id}')" title="${isCharter?'แก้ไขเรือเช่า':'แก้ไขชื่อ ประเภท ที่นั่ง ท่า'}" style="background:none;border:none;color:${dim.ink3};font-size:11px;cursor:pointer;padding:0">✎</button><label title="สีประจำเรือ — คลิกเพื่อเปลี่ยน" style="position:relative;display:inline-flex;align-items:center;cursor:pointer;line-height:0"><span style="width:15px;height:15px;border-radius:5px;background:${(_idc&&_idc.raw)||ac};border:1.5px solid #fff;box-shadow:0 0 0 1px rgba(0,0,0,.18)"></span><input type="color" value="${(_idc&&_idc.raw)||(_idc&&/^#[0-9a-fA-F]{6}$/.test(_idc.text||'')?_idc.text:'#185FA5')}" onchange="flSetBoatColor('${b.id}',this.value)" style="position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;cursor:pointer"></label><span style="background:${ss.bg};color:${ss.color};padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">${ss.label}</span></div>
        <div style="font-size:11px;color:${dim.ink2};margin-top:2px">${b.type} · ${b.cap||'?'} PAX${engs.length?' · '+engs.length+' engines':''} · ${pierDisplay} · ID ${b.id}${flAudBoatTxt(b.id)}</div>
        ${isCharter&&typeof chOwnBanner==='function'?chOwnBanner(b):''}
        ${(function(){
          if(typeof getActiveAssignment!=='function') return '';
          const active = getActiveAssignment(b);
          if(!active) return '';
          const fromLbl = PIER_LABELS[active.fromPier]||active.fromPier;
          const toLbl = PIER_LABELS[active.toPier]||active.toPier;
          return `<div style="display:inline-flex;align-items:center;gap:5px;margin-top:5px;background:#FDF2F8;color:#9F1B4F;padding:3px 10px;border-radius:10px;font-size:10px;font-weight:600;border:0.5px solid #F0C0D0">📍 ${fromLbl} → ${toLbl} <span style="opacity:.7;font-weight:400">· until ${active.endDate}</span></div>`;
        })()}
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;justify-content:flex-end">
        <button onclick="qfOpen('${b.id}')" title="Quick Fix Log · พบ + ซ่อม + จบในขั้นตอนเดียว" style="${_bsBtn};background:#fff;color:#0F1B3D;border:1px solid #CFCFC8">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          Quick fix
        </button>
        <button onclick="flOpenNewAssignment('${b.id}')" style="${_bsBtn};background:#fff;color:#0F1B3D;border:1px solid #CFCFC8">Move boat</button>
        <button onclick="openAddStatusModal()" style="${_bsBtn};background:#1272B3;color:#fff;border:1px solid #1272B3">Change status</button>
      </div>
    </div>

    <div style="display:flex;flex-wrap:wrap;margin-bottom:16px;border:1px solid #ECEBE6;border-radius:10px;overflow:hidden">
      ${_bsFact('Today', `${ss.label}${pierDisplay?' · '+pierDisplay:''}`, ss.color)}
      ${_bsFact('Engines', engs.length?`<span style="font-family:'DM Mono',monospace;font-weight:500">${engs.length}</span> · ${engBrandModel||'—'}`:'No engines')}
      ${_bsFact('Avg engine hours', `<span style="font-family:'DM Mono',monospace;font-weight:500">${avgHours.toLocaleString()}</span>${lastServiceLabel?` <span style="font-size:11px;font-weight:400;color:#5B6170">· service ${lastServiceLabel==='no service'?'none yet':lastServiceLabel}</span>`:''}`)}
      ${_bsFact('Spares on board', totalSpares?`<span style="font-family:'DM Mono',monospace;font-weight:500">${totalSpares}</span> · ${spareDetail}`:'None')}
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span style="font-size:13px;font-weight:700;color:#0F1B3D;margin-right:2px">Status timeline</span>
        <button onclick="bsCalShift(-12)" aria-label="Previous year" style="${_bsNav}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg></button>
        <span style="font-size:16px;font-weight:500;min-width:52px;text-align:center;font-family:'DM Mono',monospace;color:#0F1B3D">${yr}</span>
        <button onclick="bsCalShift(12)" aria-label="Next year" style="${_bsNav}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button>
        ${today.getFullYear()!==yr?`<button onclick="bsCalToday()" style="${_bsTool}">This year</button>`:''}
        <button onclick="bsDebugLog('${b.id}')" title="Show raw log data" style="${_bsTool}">Raw log</button>
        <button onclick="bsCleanupLog('${b.id}')" title="Cleanup overlapping log entries" style="${_bsTool}">Clean up</button>
      </div>
      <div style="display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;font-size:11.5px;color:#3E4658">
        ${_bsLg('background:#DDF1EA','Available')}
        ${_bsLg('background:#E0A040','Fixing')}
        ${_bsLg('background:#A1271F','Unavailable')}
        ${_bsLg('background:#F5DDB2','Lighter = after today')}
        ${_bsLg('background:repeating-linear-gradient(135deg,#E0A040 0 4px,#fff 4px 6px)','Striped = from a job (MJ / PRJ)')}
        ${_bsLg('border:2px solid #0F1B3D','Today')}
        ${_chOwnCal?_bsLg('background:repeating-linear-gradient(135deg,#DDF1EA 0 4px,#F5C6F2 4px 6px);box-shadow:inset 0 0 0 1.5px #C026D3','<span style="color:#86198F">ลายชมพู = ยังไม่จองกับเจ้าของเรือ</span>'):''}
      </div>
    </div>
    ${(function(){ try{   /* §mjDue · บอกว่าปฏิทินกันเรือถึงวันไหน เพราะใบไหน */
      if(typeof FL_MAINT==='undefined') return '';
      var L=FL_MAINT.filter(function(m){ return m && m.boatId===b.id && m.status==='inprogress' && m.setFixing!==false && (m.boatStatus||'fixing')!=='available'; });
      if(!L.length) return '';
      var E=function(x){ return String(x==null?'':x).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
      return '<div style="display:flex;flex-wrap:wrap;gap:6px 8px;margin:0 0 12px">'+L.map(function(m){
        var od=laJobOverdue(m), due=String(m.dueDate||'').slice(0,10);
        var bg=od?'#FBE3E0':(due?'#EAF1FB':'#F4F5F7'), fg=od?'#8E2019':(due?'#1E4A8C':'#5B6170');
        var tx=od?('เลยกำหนดเสร็จ '+due+' · ยังไม่ปิดใบ · กันเรือต่อถึงวันนี้'):(due?('กำหนดเสร็จ '+due+' · ปฏิทินกันเรือถึงวันนั้น'):'ยังไม่ตั้งกำหนดเสร็จ · กันเรือจนกว่าจะปิดใบ');
        return '<span style="background:'+bg+';color:'+fg+';font-size:11.5px;font-weight:600;border-radius:8px;padding:4px 10px"><b style="font-family:\'DM Mono\',monospace;font-weight:500">'+E(m.no||'MJ')+'</b> · '+E(tx)+'</span>';
      }).join('')+'</div>';
    }catch(_){ return ''; } })()}
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px 20px">${yearHtml}</div>
    <div data-bspier-legend="1" style="display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:12px 0 18px;font-size:11.5px;color:#3E4658">
      <span style="color:#5B6170">Where the boat is that day:</span>
      ${_bsLoc('tublamu','Tub Lamu')}${_bsLoc('panwa','Visit Panwa')}${_bsLoc('ranong','Ranong')}${_bsLoc('shop',laT('อู่'))}
      <span style="color:#5B6170">· คลิกที่วันเพื่อเพิ่มสถานะของวันนั้น</span>
    </div>

    ${(function(){
      // Pier Assignments section (NEW)
      if(typeof getActiveAssignment!=='function') return '';
      const activeA = getActiveAssignment(b);
      const plannedA = typeof getPlannedAssignments==='function'?getPlannedAssignments(b):[];
      const pastA = typeof getPastAssignments==='function'?getPastAssignments(b):[];
      const total = (activeA?1:0) + plannedA.length + pastA.length;
      if(total === 0) return '';
      /* §bsDetail2 (2026-10-07) · ผู้ใช้: "ปรับให้ตรงกับดีไซน์เรา" · ส่วน Pier Assignments ยังเป็นโฉมเก่า
         (หมุด emoji · ปุ่ม + New สีชมพู · การ์ดขอบซ้ายสี · วันที่แบบ ISO) → แถวในกรอบเดียว ป้ายสถานะชุดเดียวกับส่วนอื่น */
      const escA=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
      const fmtA=s=>s?new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
      const renderAsnCard=(a,statusLabel,pillBg,pillFg)=>{
        const fromLbl=PIER_LABELS[a.fromPier]||a.fromPier;
        const toLbl=PIER_LABELS[a.toPier]||a.toPier;
        return `<div style="display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;min-height:50px;box-sizing:border-box;padding:8px 14px;border-bottom:1px solid #ECEBE6">
          <div style="flex:1;min-width:200px">
            <div style="font-size:13px;font-weight:600;color:#0F1B3D">${escA(fromLbl)} → ${escA(toLbl)}</div>
            <div style="font-size:11.5px;color:#5B6170;margin-top:1px">${fmtA(a.startDate)} – ${a.endDate?fmtA(a.endDate):'<b style="color:#9A5B00">ยังไม่กำหนดวันกลับ</b>'} · ${a.type==='permanent'?'Permanent':'Temporary'}${a.reason?' · '+escA(a.reason):''}${a.cost?` · <span style="font-family:'DM Mono',monospace">฿${a.cost.toLocaleString()}</span>`:''}</div>
          </div>
          <span style="flex:none;background:${pillBg};color:${pillFg};padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">${statusLabel}</span>
          ${(a.status!=='cancelled'&&!a.endDate&&a.type!=='permanent')?`<button onclick="event.stopPropagation();flAsnSetEnd('${b.id}','${a.id}')" title="ใส่วันที่เรือกลับท่าเดิม" style="flex:none;height:28px;padding:0 10px;border-radius:14px;background:#0B1E5B;border:1px solid #0B1E5B;color:#fff;font-size:11.5px;font-weight:600;cursor:pointer;font-family:inherit">ตั้งวันกลับ</button>`:''}
          ${a.status!=='cancelled'&&a.status!=='completed'?`<button onclick="event.stopPropagation();flCancelAssignment('${b.id}','${a.id}')" style="flex:none;height:28px;padding:0 10px;border-radius:14px;background:#fff;border:1px solid #CFCFC8;color:#8E2019;font:600 11.5px inherit;font-family:inherit;cursor:pointer">Cancel</button>`:''}
        </div>`;
      };
      return `<div style="margin-bottom:18px">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px">
          <span style="font-size:13px;font-weight:700;color:#0F1B3D">Pier assignments <span style="font:400 12.5px 'DM Mono',monospace;color:#5B6170">${total}</span></span>
          <button onclick="flOpenNewAssignment('${b.id}')" style="${_bsTool}">+ New</button>
        </div>
        <div style="border:1px solid #ECEBE6;border-radius:10px;overflow:hidden">
          ${activeA?renderAsnCard(activeA,'Active','#DDF1EA','#0B5A43'):''}
          ${plannedA.slice(0,2).map(a=>renderAsnCard(a,'Planned','#FBEBD3','#7A4300')).join('')}
          ${pastA.slice(0,2).map(a=>renderAsnCard(a,'Completed','#F1F0EC','#3E4658')).join('')}
        </div>
      </div>`;
    })()}

    <div style="display:flex;align-items:baseline;justify-content:space-between;margin-bottom:8px">
      <span style="font-size:13px;font-weight:700;color:#0F1B3D">Status history <span style="font:400 12.5px 'DM Mono',monospace;color:#5B6170">${events.length}</span></span>
      <span style="font-size:11.5px;color:#5B6170">คลิกแถวเพื่อแก้ไข</span>
    </div>
    <div style="border:1px solid #ECEBE6;border-radius:10px;overflow:hidden">${eventsHtml}</div>
  </div>`;
}

function selectBoat(id){
  selBoatId=id; renderBoats();
  const b=getBoat(id);
  if(!b)return;
  // Safe-update bdp fields if accessible (for hidden legacy panel)
  const bdpEmpty=document.getElementById('bdp-empty');
  const bdpContent=document.getElementById('bdp-content');
  if(bdpEmpty)bdpEmpty.style.display='none';
  if(bdpContent)bdpContent.style.display='block';
  if(typeof cancelName==='function')cancelName();
  if(typeof cancelCap==='function')cancelCap();
  if(typeof cancelType==='function')cancelType();
  const nameText=document.getElementById('bdp-name-text');
  if(nameText)nameText.textContent=b.name;
  const st=getCurStatus(b,TODAY_STR);
  const curLoc=st.loc||'';
  const pl={tublamu:'Tub Lamu Pier',panwa:'Visit Panwa',ranong:'Ranong Pier'};
  const curPier=getBoatCurrentPier(b);
  const pierDisplay=curLoc?curLoc:(pl[b.pier]||b.pier);
  const mt=document.getElementById('bdp-meta-type');if(mt)mt.textContent=b.type;
  const mp=document.getElementById('bdp-meta-pier');if(mp)mp.textContent=pierDisplay;
  const cv=document.getElementById('bdp-cap-val');if(cv)cv.textContent=b.cap;
  // Render legacy timeline/gantt if visible
  if(bdpContent&&bdpContent.offsetParent!==null){
    if(selDetailTab==='tl'&&typeof renderTimeline==='function')renderTimeline(b);
    else if(typeof renderGantt==='function')renderGantt(b);
  }
  // Render pink detail panel
  if(typeof renderBoatDetailPink==='function')renderBoatDetailPink();
}

function startEditCap(){
  const b=getBoat(selBoatId);if(!b)return;
  document.getElementById('bdp-cap-display').style.display='none';
  document.getElementById('bdp-cap-edit').style.display='inline-flex';
  const inp=document.getElementById('bdp-cap-inp');
  inp.value=b.cap; inp.focus(); inp.select();
}
function confirmCap(){
  const b=getBoat(selBoatId);if(!b)return;
  const v=parseInt(document.getElementById('bdp-cap-inp').value);
  if(v>0){ b.cap=v; }
  document.getElementById('bdp-cap-val').textContent=b.cap;
  cancelCap(); save('config');
}
function cancelCap(){
  document.getElementById('bdp-cap-display').style.display='inline-flex';
  document.getElementById('bdp-cap-edit').style.display='none';
}
function onCapKey(e){if(e.key==='Enter')confirmCap();if(e.key==='Escape')cancelCap();}

function startEditType(){
  const b=getBoat(selBoatId);if(!b)return;
  document.getElementById('bdp-type-display').style.display='none';
  document.getElementById('bdp-type-edit').style.display='inline-flex';
  document.getElementById('bdp-type-sel').value=b.type;
}
function confirmType(){
  const b=getBoat(selBoatId);if(!b)return;
  b.type=document.getElementById('bdp-type-sel').value;
  document.getElementById('bdp-meta-type').textContent=b.type;
  cancelType(); save('config'); renderBoats();
}
function cancelType(){
  document.getElementById('bdp-type-display').style.display='inline-flex';
  document.getElementById('bdp-type-edit').style.display='none';
}

function startEditName(){
  const b=getBoat(selBoatId);if(!b)return;
  document.getElementById('bdp-name-display').style.display='none';
  document.getElementById('bdp-name-edit').style.display='flex';
  const inp=document.getElementById('bdp-name-inp');inp.value=b.name;inp.focus();inp.select();
}
function confirmName(){
  const b=getBoat(selBoatId);if(!b)return;
  const v=document.getElementById('bdp-name-inp').value.trim();
  if(v) b.name=v;
  document.getElementById('bdp-name-text').textContent=b.name;
  cancelName(); renderBoats(); save('config');
}
// §set the boat identity colour · flows to every getBoatColor consumer (Boat Asset, Boat Status, By-trip, n8n, job rows)
function flSetBoatColor(id,hex){
  const b=getBoat(id); if(!b) return;
  if(!/^#[0-9a-fA-F]{6}$/.test(String(hex||''))) return;
  b.color=hex; save('config');
  try{ if(typeof flRenderBoatList==='function') flRenderBoatList(); }catch(_){}
  try{ if(typeof flRenderBoatDetailPink==='function') flRenderBoatDetailPink(); }catch(_){}
  try{ if(typeof renderBoats==='function') renderBoats(); }catch(_){}
}
function cancelName(){
  document.getElementById('bdp-name-display').style.display='flex';
  document.getElementById('bdp-name-edit').style.display='none';
}
function onNameKey(e){if(e.key==='Enter')confirmName();if(e.key==='Escape')cancelName();}

function switchDetailTab(tab,el){
  selDetailTab=tab;
  document.querySelectorAll('.detail-tab').forEach(t=>t.classList.remove('on'));el.classList.add('on');
  document.getElementById('bdp-tl').style.display=tab==='tl'?'block':'none';
  document.getElementById('bdp-gantt').style.display=tab==='gantt'?'block':'none';
  document.getElementById('bdp-fleet').style.display=tab==='fleet'?'flex':'none';
  const b=getBoat(selBoatId);if(!b)return;
  if(tab==='tl') renderTimeline(b);
  else if(tab==='gantt') renderGantt(b);
  else if(tab==='fleet') renderFleetTab(b);
}

function renderFleetTab(b){
  if(typeof FL_ENGINES==='undefined') return;
  const el=document.getElementById('bdp-fleet');
  const engs=FL_ENGINES.filter(e=>e.boatId===b.id);
  const maints=FL_MAINT.filter(m=>m.boatId===b.id);
  const incs=FL_INCIDENTS.filter(i=>i.boatId===b.id);
  const fmtD=s=>{if(!s)return'—';const d=new Date(s);return`${d.getDate()} ${laMonAbbrTH()[d.getMonth()]} ${d.getFullYear()+543}`;};

  const engsHtml=engs.length?engs.map(eng=>{
    const curH=flEngHours(eng.id);
    const _ls=(typeof flEngListService==='function')?flEngListService(eng):null;   /* ops mode: next service, hours left and % are the server's (engine service) */
    const next=_ls?_ls.next:(eng.serviceInterval?Math.ceil(curH/eng.serviceInterval)*eng.serviceInterval:null);
    const left=_ls?_ls.left:(next?+(next-curH).toFixed(1):null);
    const pct=_ls?_ls.pct:(next?(curH%eng.serviceInterval)/eng.serviceInterval*100:0);
    const gb=FL_GEARBOXES.find(g=>g.engineId===eng.id);
    const props=gb?FL_PROPELLERS.filter(p=>p.gearboxId===gb.id):[];
    return`<div style="background:var(--sand);border-radius:8px;padding:10px 12px;margin-bottom:6px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <div style="display:flex;align-items:center;gap:6px">
          <span style="font-size:11px;font-weight:700;padding:2px 8px;border-radius:4px;background:var(--ocean);color:white;font-family:'DM Mono',monospace;letter-spacing:.02em">${eng.pos}</span>
          <span style="font-size:12px;font-weight:600;color:var(--ink)">${eng.brand} ${eng.model}</span>
        </div>
        <span class="pill ${eng.status==='ready'?'pill-green':eng.status==='fixing'?'pill-amber':'pill-red'}">${eng.status==='ready'?'Ready':eng.status==='fixing'?'Fixing':'Broken'}</span>
      </div>
      <div style="font-family:'DM Mono',monospace;font-size:13px;font-weight:600;color:var(--navy);margin-bottom:5px;letter-spacing:.02em">${eng.serial}</div>
      <div style="display:flex;align-items:baseline;gap:6px">
        <span style="font-size:18px;font-weight:600;font-family:'DM Mono',monospace">${curH.toLocaleString()}</span>
        <span style="font-size:11px;color:var(--ink-soft)">h</span>
        ${left!=null?`<span style="font-size:10px;color:${left<20?'var(--red)':left<50?'var(--amber)':'var(--green)'};margin-left:4px">อีก ${left} h ถึง service</span>`:''}
      </div>
      ${next?`<div class="h-bar"><div class="h-bar-inner" style="width:${Math.min(pct,100)}%;background:${pct>80?'var(--red)':pct>60?'var(--amber)':'var(--green)'}"></div></div>`:''}
      ${gb?`<div style="margin-top:6px;font-size:10px;color:var(--ink-mid)">🔩 ${gb.serial} ${gb.status!=='ready'?`<span style="color:var(--red)">(${gb.status})</span>`:''}
        ${props.length?'· '+props.map(p=>`<span style="padding:1px 5px;border-radius:3px;font-size:9px;${p.status==='active'?'background:var(--green-light);color:var(--green-dark)':'background:var(--sand);color:var(--ink-soft)'}">${p.size} ${p.status==='active'?'✓':p.status}</span>`).join(' '):''}
      </div>`:''}
    </div>`;
  }).join('')
  :'<div style="font-size:12px;color:var(--ink-soft)">ยังไม่มีเครื่องยนต์ — <button class="btn-xs" onclick="flOpenAddEngineModal()">+ เพิ่มเครื่องยนต์</button></div>';

  const maintsHtml=maints.length?maints.map(m=>{
    const c=m.status==='pending'?'var(--red)':m.status==='inprogress'?'var(--amber)':'var(--green)';
    const lbl={pending:'ค้าง',inprogress:'กำลังซ่อม',done:'เสร็จ'}[m.status];
    return`<div style="display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">
      <div style="width:3px;background:${c};border-radius:2px;flex-shrink:0"></div>
      <div style="flex:1"><div style="font-size:12px;font-weight:500">${m.no} — ${m.title}</div>
      <div style="font-size:10px;color:var(--ink-soft)">${fmtD(m.startDate)} · ฿${(m.cost||0).toLocaleString()}</div></div>
      <span class="pill ${m.status==='done'?'pill-green':m.status==='inprogress'?'pill-amber':'pill-red'}">${lbl}</span>
    </div>`;
  }).join('')
  :'<div style="font-size:12px;color:var(--ink-soft)">ไม่มีประวัติ Maintenance</div>';

  const incsHtml=incs.length?incs.map(inc=>{
    return`<div style="display:flex;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)">
      <span style="font-size:10px;font-family:'DM Mono',monospace;color:var(--ocean);min-width:60px">${inc.no}</span>
      <div style="flex:1"><div style="font-size:12px;font-weight:500">${inc.title}</div>
      <div style="font-size:10px;color:var(--ink-soft)">${fmtD(inc.date)}</div></div>
      <span class="pill ${inc.severity==='minor'?'pill-amber':'pill-red'}">${inc.severity}</span>
    </div>`;
  }).join('')
  :'<div style="font-size:12px;color:var(--ink-soft)">ไม่มีประวัติ Job Assignment</div>';

  el.innerHTML=`
    <div>
      <div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin-bottom:8px">เครื่องยนต์ (${engs.length} ลูก)</div>
      ${engsHtml}
    </div>
    <div>
      <div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin-bottom:6px">Maintenance</div>
      ${maintsHtml}
    </div>
    <div>
      <div style="font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-soft);margin-bottom:6px">Job Assignments</div>
      ${incsHtml}
    </div>`;
}

function renderTimeline(b){
  const log=[...b.log].sort((a,z)=>z.from.localeCompare(a.from));
  const sL={available:'Available',fixing:'Fixing',unavailable:'Unavailable'};
  const pc={available:'pill-green',fixing:'pill-amber',unavailable:'pill-red'};
  const dc={available:'g',fixing:'a',unavailable:'r'};
  const fmtD=s=>s?new Date(s).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'}):'ไม่กำหนด';
  const isCur=e=>e.from<=TODAY_STR&&(!e.to||e.to>=TODAY_STR);
  const el=document.getElementById('bdp-tl');
  el.innerHTML=log.length===0
    ?'<p style="color:var(--ink-soft);font-size:12px">ยังไม่มีประวัติ</p>'
    :log.map(e=>{
      const cur=isCur(e);
      const dL=e.to?Math.ceil((new Date(e.to)-new Date(TODAY_STR))/86400000):null;
      return `<div class="tl-entry">
        <div class="tl-dot-col"><div class="tl-dot ${dc[e.s||'available']}"></div><div class="tl-line"></div></div>
        <div class="tl-body">
          <div class="tl-hd">
            <span class="pill ${pc[e.s||'available']}">${sL[e.s||'available']}</span>
            ${cur?'<span class="cur-tag">ปัจจุบัน</span>':''}
            ${dL!==null&&cur&&dL>=0?`<span style="font-size:10px;color:var(--ink-soft)">อีก ${dL} วัน</span>`:''}
          </div>
          <div class="tl-dates">${fmtD(e.from)} → ${fmtD(e.to)}</div>
          ${e.loc?`<div class="tl-loc"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>${e.loc}</div>`:''}
          ${e.note?`<div class="tl-note">${e.note}</div>`:''}
          <div class="tl-acts">
            <button class="btn-xs tl-edit-btn" data-bid="${b.id}" data-slid="${e.id}">แก้ไข</button>
            <button class="btn-xs del tl-del-btn" data-bid="${b.id}" data-slid="${e.id}">ลบ</button>
          </div>
        </div>
      </div>`;
    }).join('');

  // event delegation — ไม่มีปัญหา id พิเศษ
  el.querySelectorAll('.tl-edit-btn').forEach(btn=>{
    btn.addEventListener('click',()=>editStatus(btn.dataset.bid, btn.dataset.slid));
  });
  el.querySelectorAll('.tl-del-btn').forEach(btn=>{
    btn.addEventListener('click',()=>delStatus(btn.dataset.bid, btn.dataset.slid));
  });
}

function shiftGantt(d){ganttOffset+=d;const b=getBoat(selBoatId);if(b)renderGantt(b);}
function renderGantt(selBoat){
  const DAYS=28,sd=addDays(TODAY,ganttOffset);
  const dates=[];for(let i=0;i<DAYS;i++) dates.push(fmt(addDays(sd,i)));
  const f=new Date(dates[0]),l=new Date(dates[dates.length-1]);
  document.getElementById('gantt-lbl').textContent=f.toLocaleDateString('th-TH',{day:'numeric',month:'short'})+' – '+l.toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'});
  const getSt=(b,ds)=>(b.log||[]).find(e=>e.from<=ds&&(!e.to||e.to>=ds));
  const bc={available:'g',fixing:'a',unavailable:'r'};
  const boats2=boatPier==='all'?BOATS:BOATS.filter(b=>b.pier===boatPier);
  const hdr=`<tr><th class="gantt-th" style="min-width:80px;text-align:left;padding-bottom:6px">เรือ</th>${dates.map((d,i)=>{
    const it=d===TODAY_STR,day=new Date(d).getDate(),isF=day===1||i===0;
    return `<th class="gantt-th${it?' today-col':''}" title="${d}">
      ${isF?`<div style="font-size:8px;color:var(--ocean-mid);font-weight:600">${new Date(d).toLocaleDateString('th-TH',{month:'short'})}</div>`:''}
      <div style="font-size:9px">${day}</div>
    </th>`;
  }).join('')}</tr>`;
  const rows=boats2.map(b=>{
    const hl=b.id===selBoat.id;
    const cells=dates.map(d=>{
      const it=d===TODAY_STR,e=getSt(b,d);
      return `<td class="gantt-day-cell${it?' today-col':''}">${it?'<div class="gantt-today-line"></div>':''}${e?`<div class="gantt-bar ${bc[e.s]||'e'}" title="${e.s}${e.loc?' @'+e.loc:''}"></div>`:`<div class="gantt-bar e"></div>`}</td>`;
    }).join('');
    return `<tr class="${hl?'sel-hl':''}"><td class="gantt-boat-cell" style="${hl?'font-weight:500;color:var(--ocean)':''}">${b.name}</td>${cells}</tr>`;
  }).join('');
  document.getElementById('gantt-tbl').innerHTML=`<thead>${hdr}</thead><tbody>${rows}</tbody>`;
}

// status modal
// Location structure: each province has typed locations (pier/shop/dock)
const LOCATION_TYPES={
  'Phang Nga':[
    {val:'Tub Lamu Pier',type:'pier',label:'Tub Lamu Pier'},
    {val:'อู่ซ่อม Phang Nga',type:'shop',label:'อู่ซ่อม'},
    {val:'คานเรือ Phang Nga',type:'dock',label:'คานเรือ'}
  ],
  'Phuket':[
    {val:'Visit Panwa Pier',type:'pier',label:'Visit Panwa Pier'},
    {val:'อู่ซ่อม Phuket',type:'shop',label:'อู่ซ่อม'},
    {val:'คานเรือ Phuket',type:'dock',label:'คานเรือ'}
  ],
  'Ranong':[
    {val:'Grand Andaman Pier',type:'pier',label:'Grand Andaman Pier'},
    {val:'อู่ซ่อม Ranong',type:'shop',label:'อู่ซ่อม'},
    {val:'คานเรือ Ranong',type:'dock',label:'คานเรือ'}
  ]
};

function updateLocTypeOptions(){
  const prov=document.getElementById('fm-st-province').value;
  const sel=document.getElementById('fm-st-loctype');
  if(!prov){sel.innerHTML='<option value="">-- เลือกจังหวัดก่อน --</option>';return;}
  const opts=LOCATION_TYPES[prov]||[];
  sel.innerHTML='<option value="">-- เลือก --</option>'+opts.map(o=>`<option value="${o.val}" data-type="${o.type}">${o.label}</option>`).join('');
}

// Parse legacy free-text loc to structured fields
function parseLoc(loc){
  if(!loc)return{province:'',locType:'',detail:''};
  // Try matching known location values
  for(const[prov,types]of Object.entries(LOCATION_TYPES)){
    for(const t of types){
      if(loc.includes(t.val)||loc===t.label||loc===prov){
        return{province:prov,locType:t.val,detail:''};
      }
    }
  }
  // Heuristic: 'อู่' or 'shop' → shop type
  if(/อู่/.test(loc))return{province:'',locType:'',detail:loc};
  if(/คาน/.test(loc))return{province:'',locType:'',detail:loc};
  if(/Tub Lamu/i.test(loc))return{province:'Phang Nga',locType:'Tub Lamu Pier',detail:''};
  if(/Panwa/i.test(loc))return{province:'Phuket',locType:'Visit Panwa Pier',detail:''};
  if(/Ranong|Andaman/i.test(loc))return{province:'Ranong',locType:'Grand Andaman Pier',detail:''};
  return{province:'',locType:'',detail:loc};
}

// Format structured loc to display string
function fmtLoc(province,locType,detail){
  const parts=[];
  if(detail)parts.push(detail);
  if(locType&&!detail)parts.push(locType);
  else if(locType&&detail&&locType!==detail){
    // include type label only if shop/dock
    const lt=(LOCATION_TYPES[province]||[]).find(t=>t.val===locType);
    if(lt&&(lt.type==='shop'||lt.type==='dock'))parts[0]=`${detail} (${lt.label})`;
  }
  if(province&&!parts.some(p=>p.includes(province)))parts.push(province);
  return parts.join(' · ');
}

function openAddStatusModal(){
  editingSlId=null;selSt='available';
  document.getElementById('status-modal-title').textContent='เพิ่ม Status — '+(getBoat(selBoatId)?.name||'');
  document.getElementById('fm-st-from').value=TODAY_STR;
  document.getElementById('fm-st-to').value=TODAY_STR;
  document.getElementById('fm-st-province').value='';
  updateLocTypeOptions();
  document.getElementById('fm-st-locdetail').value='';
  document.getElementById('fm-st-note').value='';
  const reasonSel = document.getElementById('fm-st-reason');
  if(reasonSel) reasonSel.value = '';
  updateStPicker('available');
  openModal('status-modal');
  // Auto-sync from→to
  const fromInp=document.getElementById('fm-st-from');
  const toInp=document.getElementById('fm-st-to');
  fromInp.onchange=()=>{
    if(!toInp.value||toInp.value<fromInp.value){toInp.value=fromInp.value;}
  };
}
function editStatus(bid,slid){
  const b=getBoat(bid);const e=b?.log.find(x=>x.id===slid);if(!e)return;
  editingSlId=slid;selBoatId=bid;selSt=e.s;
  document.getElementById('status-modal-title').textContent='แก้ไข Status — '+(b?.name||'');
  document.getElementById('fm-st-from').value=e.from;
  document.getElementById('fm-st-to').value=e.to||e.from;
  // Location: prefer structured, fallback to parseLoc
  const province=e.province||'';
  const locType=e.locType||'';
  let detail=e.detail||'';
  if(!province&&!locType&&e.loc){
    const parsed=parseLoc(e.loc);
    document.getElementById('fm-st-province').value=parsed.province;
    updateLocTypeOptions();
    document.getElementById('fm-st-loctype').value=parsed.locType;
    detail=parsed.detail;
  } else {
    document.getElementById('fm-st-province').value=province;
    updateLocTypeOptions();
    document.getElementById('fm-st-loctype').value=locType;
  }
  document.getElementById('fm-st-locdetail').value=detail;
  document.getElementById('fm-st-note').value=e.note||'';
  const reasonSel = document.getElementById('fm-st-reason');
  if(reasonSel) reasonSel.value = e.reason || '';
  updateStPicker(e.s);
  openModal('status-modal');
}
function delStatus(bid,slid){
  if(!confirm('ลบ Status นี้?'))return;
  const b=getBoat(bid);if(!b)return;
  b.log=b.log.filter(e=>e.id!==slid);
  renderTimeline(b);renderBoats();save('config');
}
function pickSt(v){
  selSt=v;updateStPicker(v);
  // Show/hide reason dropdown based on status
  const reasonRow = document.getElementById('fm-st-reason-row');
  if(reasonRow) reasonRow.style.display = (v==='unavailable') ? '' : 'none';
}
function updateStPicker(v){
  ['available','fixing','unavailable'].forEach(s=>{
    const el=document.getElementById('sto-'+s);
    el.className='st-opt'+(s===v?' sel-'+s:'');
  });
  // Show/hide reason dropdown
  const reasonRow = document.getElementById('fm-st-reason-row');
  if(reasonRow) reasonRow.style.display = (v==='unavailable') ? '' : 'none';
}
function saveStatus(){
  const b=getBoat(selBoatId);if(!b)return;
  const from=document.getElementById('fm-st-from').value;
  const to=document.getElementById('fm-st-to').value;
  if(!from){alert('กรุณาระบุวันที่เริ่ม');return;}
  if(!to){alert('กรุณาระบุวันที่สิ้นสุด');return;}
  if(to<from){alert('วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่ม');return;}
  const province=document.getElementById('fm-st-province').value;
  const locType=document.getElementById('fm-st-loctype').value;
  const detail=document.getElementById('fm-st-locdetail').value.trim();
  if(!province){alert('กรุณาเลือกจังหวัด');return;}
  if(!locType){alert('กรุณาเลือกประเภทสถานที่');return;}
  // Validate reason for Unavailable
  let reason = '';
  if(selSt === 'unavailable'){
    reason = document.getElementById('fm-st-reason')?.value || '';
    if(!reason){alert('กรุณาเลือกเหตุผลที่ไม่พร้อมใช้งาน');return;}
  }
  // Combined display string for backward compat with `loc` field
  const loc=fmtLoc(province,locType,detail);
  let note=document.getElementById('fm-st-note').value.trim();
  /* §boatEff2 · ตั้งเรือเป็นพร้อมใช้ทั้งที่ใบงานยังไม่ปิด
     ตรงนี้คือช่องที่เคยหลุด · ของเดิมตรวจแค่รูปแบบวันที่กับเหตุผล ไม่เคยถามใบงานเลย
     ไม่บล็อก — บางทีเรือกลับมาวิ่งจริงแต่เอกสารยังไม่ปิด แต่ต้องรู้ตัวและตามย้อนหลังได้
     และต้องบอกด้วยว่าระบบจะยังกันเรือไว้อยู่ดี จะได้ไม่เข้าใจผิดว่ากดแล้วเรือกลับมาแล้ว */
  var _ovrJobs=null;   /* §boatPlanAhead · ใบที่คนยืนยันว่ารู้แล้วตอนวางล่วงหน้า */
  if(selSt==='available' && typeof boatJobBlock==='function'){
    /* §boatPlanAhead2 · raw · ต้องเห็นใบจริงทั้งหมด ไม่ใช่ที่ตัวเองเคยยกเว้นไว้
       ไม่งั้นบันทึกซ้ำครั้งที่สอง dialog จะไม่เด้ง แล้วลบการวางล่วงหน้าทิ้ง */
    const _blk=boatJobBlock(b.id, from, true);
    if(_blk.jobs.length){
      /* §boatPlanAhead · ของเดิมเตือนแล้วบอกว่า "จะยังกันเรือไว้อยู่ดี"
         แปลว่ากดยืนยันไปก็ไม่เกิดอะไรขึ้น · การกดจึงไม่มีความหมาย
         ตอนนี้การยืนยันมีผลจริง · ใช้วางเรือล่วงหน้าให้รับงานได้
         แต่ยกเว้นเฉพาะใบที่เปิดอยู่ ณ ตอนนี้ และเฉพาะช่วงวันของแถวนี้ */
      if(!confirm('เรือลำนี้ยังมีใบงานที่ไม่ถูกปิด\n\n    '+_blk.nos
        +'\n\nถ้าเรือกลับมาวิ่งได้จริงแล้ว ควรไปปิดที่ใบงาน (Maintenance / Project)'
        +'\nต้นทุนจะได้เข้าใบงานครบ และเรือจะกลับมาเองโดยไม่ต้องมาแก้ตรงนี้'
        +'\n\nถ้าบันทึกต่อ = วางเรือล่วงหน้า · ช่วง '+from+' ถึง '+(to||'ไม่กำหนด')
        +'\nเรือจะรับงานได้ในช่วงนี้ โดยไม่ต้องรอปิดใบข้างบน'
        +'\nใบที่เปิดใหม่หลังจากนี้ ยังกันเรือตามปกติ'
        +'\n\nยืนยันบันทึก?')) return;
      _ovrJobs=_blk.jobs.map(function(j){ return j.no; }).filter(Boolean);
      const _mk='วางล่วงหน้าทั้งที่ยังมีงานค้าง · '+_blk.nos;
      if(note.indexOf(_mk)<0) note=(note?note+' · ':'')+_mk;
    }
  }
  /* §boatPlanAhead · ovrJobs ติดไปกับแถว · null = ไม่ได้วางล่วงหน้า พฤติกรรมเดิมทุกอย่าง
     แก้แถวเดิมแล้วไม่ได้ผ่าน dialog (เช่นเปลี่ยนเป็น fixing) ต้องล้างทิ้ง ไม่ให้ค้าง */
  if(editingSlId){
    const e=b.log.find(x=>x.id===editingSlId);
    if(e){ Object.assign(e,{s:selSt,from,to,loc,province,locType,detail,note,reason}); flAudMark([e.id],'u');   /* §flAud */
           if(_ovrJobs) e.ovrJobs=_ovrJobs; else delete e.ovrJobs; }
  } else {
    autoClosePrevLog(b,from,to);
    const _row={id:'sl'+Date.now(),s:selSt,from,to,loc,province,locType,detail,note,reason};
    if(_ovrJobs) _row.ovrJobs=_ovrJobs;
    b.log.push(_row); flAudMark([_row.id],'c');   /* §flAud */
  }
  closeModal('status-modal');renderTimeline(b);renderBoats();save('config');
}

// auto-close previous open/overlapping log entries when adding a new one
function autoClosePrevLog(b,newFrom,newTo){
  if(!b.log||!b.log.length) return;
  // Helper: yyyy-mm-dd → date 1 day before
  const dayBefore=(ds)=>{
    const p=ds.split('-').map(Number);
    const d=new Date(p[0],p[1]-1,p[2]);
    d.setDate(d.getDate()-1);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const dayAfter=(ds)=>{
    const p=ds.split('-').map(Number);
    const d=new Date(p[0],p[1]-1,p[2]);
    d.setDate(d.getDate()+1);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };

  const newEnd=newTo||null;
  // Iterate over a snapshot since we may push to b.log
  const toSplit=[];
  [...b.log].forEach(e=>{
    if(!e.from||e.from>=newFrom&&newEnd&&e.from>newEnd)return; // entry starts after new range — leave alone
    const eEnd=e.to||null;
    // Case A: entry starts before newFrom
    if(e.from<newFrom){
      // If open or extends into/past newFrom → close at newFrom-1
      if(!eEnd||eEnd>=newFrom){
        // If entry also extends past newEnd → split: keep e as before-part, push tail
        if(newEnd&&eEnd&&eEnd>newEnd){
          // Tail: from = newEnd+1, to = eEnd
          toSplit.push({...e,id:'sl'+Date.now()+'_t'+Math.random().toString(36).slice(2,5),from:dayAfter(newEnd),to:eEnd});
        }
        if(!eEnd&&newEnd){
          // Open entry entirely after newEnd should reopen as tail
          toSplit.push({...e,id:'sl'+Date.now()+'_t'+Math.random().toString(36).slice(2,5),from:dayAfter(newEnd),to:null});
        }
        e.to=dayBefore(newFrom);
      }
    }
    // Case B: entry starts on/after newFrom and within new range
    else if(e.from>=newFrom&&(!newEnd||e.from<=newEnd)){
      // If entry extends past newEnd → trim front
      if(newEnd&&(!eEnd||eEnd>newEnd)){
        e.from=dayAfter(newEnd);
        // if from > to now, mark for removal
        if(e.to&&e.from>e.to){e._remove=true;}
      } else {
        // entirely inside new range → remove
        e._remove=true;
      }
    }
  });
  // Push tails
  toSplit.forEach(t=>b.log.push(t));
  // Remove marked entries
  for(let i=b.log.length-1;i>=0;i--){
    if(b.log[i]._remove)b.log.splice(i,1);
  }
}

// boat modal
// Engine positions by count
function getEngPositions(n){
  if(n===1) return['Center'];
  if(n===2) return['Port','Std'];
  if(n===3) return['Port','Center','Std'];
  if(n===4) return['Port','C.Port','C.Std','Std'];
  return['Port','C.Port','Center','C.Std','Std'];
}

let fmBoatSt=0;
let fmBoatDocs=[];
function openBoatModal(){
  fmBoatSt=0; fmBoatDocs=[]; fmBoatOwn=0;
  const ids=['fm-boat-name','fm-boat-brand','fm-boat-model','fm-boat-reg','fm-boat-callsign',
    'fm-boat-imo','fm-boat-year','fm-boat-port','fm-boat-gt','fm-boat-nt','fm-boat-dwt',
    'fm-boat-loa','fm-boat-beam','fm-boat-depth','fm-boat-draft','fm-boat-lbp','fm-boat-bhp',
    'fm-boat-licensepax','fm-boat-crew','fm-boat-fishcrew','fm-boat-totalcap',
    'fm-boat-owner','fm-boat-homeport','fm-boat-owneraddr','fm-boat-note','fm-doc-name','fm-doc-exp'];
  ids.forEach(id=>{const el=document.getElementById(id);if(el)el.value='';});
  document.getElementById('fm-boat-cap').value='40';
  document.getElementById('fm-boat-engcount').value='4';
  document.getElementById('fm-boat-pier').value='tublamu';
  document.querySelectorAll('#fm-boat-pier-pills .loc-pill').forEach((el,i)=>el.classList.toggle('on',i===0));
  fmRenderBoatSt(0);
  fmRenderBoatOwn(0);
  fmRenderDocs();
  document.getElementById('boat-modal-title').textContent='เพิ่มเรือใหม่';
  window._editBoatId=null;
  if(typeof bmCapSummary==='function') bmCapSummary(null);   /* §bmRedesign */
  // auto-total listeners
  ['fm-boat-licensepax','fm-boat-crew','fm-boat-fishcrew'].forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.oninput=fmCalcTotal;
  });
  openModal('boat-modal');
}
function fmCalcTotal(){
  const pax=parseInt(document.getElementById('fm-boat-licensepax').value)||0;
  const crew=parseInt(document.getElementById('fm-boat-crew').value)||0;
  const fish=parseInt(document.getElementById('fm-boat-fishcrew').value)||0;
  const total=document.getElementById('fm-boat-totalcap');
  if(total) total.value=pax+crew+fish||'';
}
function fmSelPier(val,el){
  document.getElementById('fm-boat-pier').value=val;
  document.querySelectorAll('#fm-boat-pier-pills .loc-pill').forEach(p=>p.classList.remove('on'));
  el.classList.add('on');
}
/* §boatOwn · 0 = เรือบริษัท · 1 = เรือเช่า/เรือร่วม (ownership==='charter')
   เกณฑ์เดียวกับที่ทั้งแอปใช้กรองอยู่แล้ว · ไม่ได้เพิ่มสถานะใหม่ แค่เปิดให้ตั้งค่าได้ */
let fmBoatOwn=0;
function fmPickBoatOwn(idx){ fmBoatOwn=idx; fmRenderBoatOwn(idx); }
function fmRenderBoatOwn(idx){
  const opts=document.querySelectorAll('#fm-boat-own-grid .fl-st-opt');
  const cfg=[{border:'#185FA5',bg:'#E6F1FB',txt:'#185FA5'},{border:'#C9922B',bg:'#FBF0E0',txt:'#9A5B00'}];
  opts.forEach((el,i)=>{
    if(i===idx){el.style.border=`1px solid ${cfg[i].border}`;el.style.background=cfg[i].bg;el.querySelector('div').style.color=cfg[i].txt;}
    else{el.style.border='1px solid var(--border)';el.style.background='var(--white)';el.querySelector('div').style.color='var(--ink-soft)';}
  });
  const h=document.getElementById('fm-boat-own-hint');
  if(h) h.textContent = idx===1
    ? 'เช่ามา / เรือร่วม · ไม่ขึ้นในทะเบียนเครื่องยนต์ เอกสารเรือ และต้นทุนกองเรือ เพราะไม่ใช่ทรัพย์สินของเรา'
    : 'เรือของบริษัท · นับเป็นทรัพย์สิน ติดเครื่องยนต์ เก็บเอกสาร และคิดต้นทุนกองเรือได้';
}
function fmPickBoatSt(idx){
  fmBoatSt=idx;fmRenderBoatSt(idx);
}
function fmRenderBoatSt(idx){
  const opts=document.querySelectorAll('#fm-boat-st-grid .fl-st-opt');
  const cfg=[
    {border:'var(--green)',bg:'var(--green-light)',txt:'var(--green-dark)'},
    {border:'var(--amber)',bg:'var(--amber-light)',txt:'#7a4a00'},
    {border:'var(--red)',bg:'var(--red-light)',txt:'var(--red)'}
  ];
  opts.forEach((el,i)=>{
    if(i===idx){el.style.border=`1px solid ${cfg[i].border}`;el.style.background=cfg[i].bg;el.querySelector('div').style.color=cfg[i].txt;}
    else{el.style.border='1px solid var(--border)';el.style.background='var(--white)';el.querySelector('div').style.color='var(--ink-soft)';}
  });
}
function fmAddDoc(){
  const name=document.getElementById('fm-doc-name').value.trim();
  const exp=document.getElementById('fm-doc-exp').value;
  if(!name)return;
  fmBoatDocs.push({name,exp});
  document.getElementById('fm-doc-name').value='';
  document.getElementById('fm-doc-exp').value='';
  fmRenderDocs();
}
function fmRemoveDoc(i){fmBoatDocs.splice(i,1);fmRenderDocs();}
function fmRenderDocs(){
  const MONTHS=laMonAbbrTH();
  const fmtD=s=>{if(!s)return'ไม่กำหนด';const d=new Date(s);return`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()+543}`;};
  document.getElementById('fm-boat-docs').innerHTML=fmBoatDocs.map((doc,i)=>
    `<div style="display:flex;align-items:center;gap:8px;padding:5px 8px;background:var(--sand);border-radius:5px">
      <span style="flex:1;font-size:12px">${doc.name}</span>
      <span style="font-size:10px;font-family:'DM Mono',monospace;color:var(--ink-soft)">${fmtD(doc.exp)}</span>
      <button class="btn-xs del" onclick="fmRemoveDoc(${i})">×</button>
    </div>`).join('');
}
function saveBoat(){
  const name=document.getElementById('fm-boat-name').value.trim();if(!name)return;
  const pier=document.getElementById('fm-boat-pier').value;
  const stMap=['available','fixing','unavailable'];
  const locMap={tublamu:'Tub Lamu Pier',panwa:'Visit Panwa',ranong:'Ranong Pier'};
  const g=id=>document.getElementById(id)?.value.trim()||'';
  const n=id=>{const v=parseFloat(document.getElementById(id)?.value);return isNaN(v)?null:v;};
  const fields={
    name, nameTh:g('fm-boat-nameth'), type:document.getElementById('fm-boat-type').value,
    engineCount:parseInt(document.getElementById('fm-boat-engcount').value)||4,
    use:document.getElementById('fm-boat-use').value,
    pier:pier,
    cap:parseInt(document.getElementById('fm-boat-cap').value)||40,
    licensePax:parseInt(document.getElementById('fm-boat-licensepax').value)||null,
    crew:parseInt(document.getElementById('fm-boat-crew').value)||null,
    fishcrew:parseInt(document.getElementById('fm-boat-fishcrew').value)||null,
    totalcap:parseInt(document.getElementById('fm-boat-totalcap').value)||null,
    brand:g('fm-boat-brand'), model:g('fm-boat-model'),
    reg:g('fm-boat-reg'), callsign:g('fm-boat-callsign'), imo:g('fm-boat-imo'),
    year:g('fm-boat-year'), material:document.getElementById('fm-boat-material').value,
    homeportCity:g('fm-boat-port'),
    gt:n('fm-boat-gt'), nt:n('fm-boat-nt'), dwt:n('fm-boat-dwt'),
    loa:n('fm-boat-loa'), beam:n('fm-boat-beam'), depth:n('fm-boat-depth'),
    draft:n('fm-boat-draft'), lbp:n('fm-boat-lbp'), bhp:n('fm-boat-bhp'),
    owner:g('fm-boat-owner'), homeport:g('fm-boat-homeport'), ownerAddr:g('fm-boat-owneraddr'),
    ownership:(fmBoatOwn===1?'charter':'own'),
    note:g('fm-boat-note'), docs:[...fmBoatDocs],
  };
  if(window._editBoatId){
    // EDIT MODE
    const bid=window._editBoatId; window._editBoatId=null;
    const b=getBoat(bid); if(!b)return;
    /* §capHist · ที่นั่งตั้งต้นมีผลทุกวันที่ไม่มีช่วงคลุม รวมวันที่ผ่านมา · ถามก่อน */
    if((+fields.cap||0)!==(+b.cap||0) && !confirm('เปลี่ยนที่นั่งขายตั้งต้นจาก '+(+b.cap||0)+' เป็น '+fields.cap+'\n\nมีผลกับทุกวันที่ไม่มีช่วงที่นั่งคลุม รวมวันที่ผ่านมาแล้ว\nถ้าเปลี่ยนตั้งแต่วันหนึ่งเป็นต้นไป ให้ใช้ 💺 ที่นั่ง › เพิ่มช่วง แทน\n\nยืนยัน?')){ window._editBoatId=bid; return; }
    Object.assign(b,fields);
    const curSt=getStoredStatus(b,TODAY_STR);   /* §boatEff3 · เทียบกับค่าในตาราง ไม่งั้นจะเขียนแถวซ้ำทุกครั้ง */
    const newSt=stMap[fmBoatSt];
    if(curSt.s!==newSt){
      if(!b.log)b.log=[];
      autoClosePrevLog(b,TODAY_STR);
      { const _r={id:'sl'+Date.now(),s:newSt,from:TODAY_STR,to:null,loc:locMap[pier]||pier,note:''}; b.log.push(_r); flAudMark([_r.id],'c'); }   /* §flAud */
    }
    flAudMark([bid],'u');   /* §flAud */
    closeModal('boat-modal'); renderBoats(); save('config');
    if(typeof flRenderBoatList==='function'){flRenderBoatList();flSelBoat(bid);}
  } else {
    // ADD MODE
    fields.id=LA_UID('b');
    fields.log=[{id:'sl'+Date.now(),s:stMap[fmBoatSt],from:TODAY_STR,to:null,loc:locMap[pier]||pier,note:''}];
    BOATS.push(fields);
    flAudMark([fields.id, fields.log[0]&&fields.log[0].id],'c');   /* §flAud */
    closeModal('boat-modal'); renderBoats(); save('config');
    if(typeof flRenderBoatList==='function') flRenderBoatList();
  }
}

// ══════════════════════════════════════
// BOAT OPERATION (inline)
// ══════════════════════════════════════
let opWeekStart=addDays(TODAY,-TODAY.getDay()+1),opPier='all';

function setOpPier(v,el){opPier=v;document.querySelectorAll('#op-pier-filter .fp').forEach(b=>b.classList.remove('on'));el.classList.add('on');renderOp();}
function shiftOpWeek(n){opWeekStart=addDays(opWeekStart,n);renderOp();}

function getOp(ds,bid){
  if(!TRIPS[ds]) TRIPS[ds]={};
  if(!TRIPS[ds][bid]) TRIPS[ds][bid]={route:null,type:'normal',booked:0};
  return TRIPS[ds][bid];
}
/* ══ §bkLock · ช่องนี้ถูกจับทั้งลำไว้แล้ว ห้ามแตะ ════════════════════════════════
   เดิมมีสถานะเดียวที่แปลว่า "อย่ายุ่งกับเรือลำนี้" คือ op.charterBookingId
   (เหมาลำที่มีใบจองจริงแล้ว) · ทุกที่ที่กันไม่ให้ทับ/ลบ/สลับ จึงเช็คช่องนั้นตรง ๆ
   ตอนนี้มีสถานะที่สอง · ล็อกเรือทั้งลำ (op.boatLockId) = เอเยนต์จองลำไว้ ยังไม่ยืนยัน
   ยังไม่มีใบจอง จึงไม่มี charterBookingId แต่ต้องกันเท่ากัน · ถ้าไม่กัน ตัว heal
   ของใบเหมาลำจะเห็นช่องที่ไม่มี charterBookingId แล้วยึดลำไปให้ใบอื่นเงียบ ๆ
   และปุ่ม "Clear assignments" จะลบช่องที่กันไว้ทิ้งทั้งแถว
   ตัวนี้เป็นด่านเดียวที่ทุกจุดเรียก · เพิ่มสถานะที่สามในอนาคตแก้ที่นี่ที่เดียว   */
function opLocked(op){ return !!(op && (op.charterBookingId || op.boatLockId)); }
/* เอาไว้แยกข้อความตอนเด้ง · จับไว้เฉย ๆ กับขายจริงแล้ว คนละเรื่องสำหรับคนกด */
function opHoldOnly(op){ return !!(op && op.boatLockId && !op.charterBookingId); }

// Auto-derived cell type · charterBookingId takes priority, else route name pattern
// "Early Tratato Similan" / "Early Tiger" / "Early OTA" → 'early'
// other routes → 'normal' · with active charter → 'charter'
function getCellType(op, route){
  if(op && op.charterBookingId) return 'charter';
  if(route && /\bEarly\b/i.test(route.name||'')) return 'early';
  return 'normal';
}

// map current loc → pier key
// §boatPierDate · ท่าของเรือขึ้นกับ "วันที่ถาม" ไม่ใช่วันนี้เสมอไป
//   ds ว่าง = ถามถึงวันนี้ (ผู้เรียกเดิมทุกจุดจึงได้ผลเท่าเดิม)
//   เคสที่เคยพัง: เรือเข้าอู่อยู่ตอนนี้ แต่ตั้งไว้ว่ากลับมาพร้อมใช้ 1 ต.ค.
//   เปิดปฏิทิน 15 ต.ค. → สถานะอ่านจากวันนั้นได้ available แต่ท่ายังอ่านจากวันนี้ได้ 'shop'
//   เรือเลยถูกกรองทิ้งทั้งจากรายการว่างและรายการไม่ว่าง = หายไปเฉย ๆ
function getBoatCurrentPier(b, ds){
  ds = ds || TODAY_STR;
  const _stD = getCurStatus(b, ds);
  // 1. ★ Active MJ at shop (boat physically away · not available) → 'shop'
  //    Conditions: status=inprogress · has location · boat is actually unavailable
  //    Exclude cases like engine-swap where boat stays running (setFixing:false / boatStatus:'available')
  //    §boatPierDate · เช็คข้อนี้เฉพาะตอนที่ "วันนั้น" เรือยังไม่พร้อมใช้
  //    ถ้าวันนั้นสถานะเป็น available แปลว่าออกจากอู่แล้ว ไม่ต้องนับเป็น shop อีก
  if(_stD.s !== 'available' && typeof FL_MAINT !== 'undefined' && Array.isArray(FL_MAINT)){
    const activeMj = FL_MAINT.find(m => {
      if(m.boatId !== b.id) return false;
      if(m.status !== 'inprogress') return false;
      if(!m.location || !String(m.location).trim()) return false;
      // Only count as 'shop' if MJ would put boat in non-available state
      const targetStatus = m.boatStatus || (m.setFixing === false ? 'available' : 'fixing');
      return targetStatus !== 'available';
    });
    if(activeMj) return 'shop';
  }
  // 2. Check active pier assignments (only if not at shop)
  //    §boatPierDate · ใบย้ายท่าที่ครอบคลุม "วันที่ถาม" ไม่ใช่วันนี้
  if(b.assignments && Array.isArray(b.assignments)){
    const active = b.assignments.find(a =>
      a.status !== 'cancelled' && a.startDate <= ds && asnEndOf(a) >= ds   /* §asnOpen */
    );
    if(active) return active.toPier;
  }
  // 3. Fall back to status location keyword
  const st=_stD;
  const loc=(st.loc||'').toLowerCase();
  if(loc.includes('panwa')) return 'panwa';
  if(loc.includes('ranong')||loc.includes('grand andaman')||loc.includes('se la va')) return 'ranong';   // §Ranong pier locations (Grand Andaman Pier) → group under Ranong, not the tublamu fallback
  if(loc.includes('tub')||loc.includes('tublamu')||loc.includes('tab lamu')) return 'tublamu';
  // 4. fallback to home pier
  return b.pier||'tublamu';
}

// Get the shop/location label for a boat at shop (helper for UI subtitle)
function getBoatShopLocation(b){
  if(typeof FL_MAINT === 'undefined' || !Array.isArray(FL_MAINT)) return '';
  const activeMj = FL_MAINT.find(m =>
    m.boatId === b.id &&
    m.status === 'inprogress' &&
    m.location && String(m.location).trim()
  );
  return activeMj ? String(activeMj.location).trim() : '';
}

/* ══ §asnOpen (2026-10-13) · ใบย้ายท่าที่ "ยังไม่รู้วันกลับ" ══════════════════════════
   owner (ฟอร์ม Move boat to another pier): "ถ้ารู้วันย้าย แต่ยังไม่รู้วันกลับล่ะ"
   ใบที่ endDate ว่าง = อยู่ท่าใหม่ไปเรื่อย ๆ ตั้งแต่วันเริ่ม จนกว่าจะกด "ตั้งวันกลับ"
   ทุกที่ที่ถามว่าใบไหนครอบวันนั้น ใช้ asnEndOf() แทน a.endDate ตรง ๆ (ว่าง = 9999-12-31)
   ไม่ต้องแก้ฐานข้อมูล · boats__assignments.enddate เป็น text อยู่แล้ว */
function asnEndOf(a){ return (a && a.endDate) ? a.endDate : '9999-12-31'; }
function asnIsOpen(a){ return !!(a && !a.endDate && a.status!=='cancelled'); }
function asnEndLabel(a, fmt){ return (a && a.endDate) ? (fmt?fmt(a.endDate):a.endDate) : 'ยังไม่กำหนดวันกลับ'; }
// Get active assignment for a boat (if any)
function getActiveAssignment(b){
  if(!b.assignments || !Array.isArray(b.assignments)) return null;
  const today = TODAY_STR;
  return b.assignments.find(a => 
    a.status !== 'cancelled' && a.startDate <= today && asnEndOf(a) >= today   /* §asnOpen */
  );
}

// Get planned assignments (future)
function getPlannedAssignments(b){
  if(!b.assignments || !Array.isArray(b.assignments)) return [];
  const today = TODAY_STR;
  return b.assignments.filter(a => 
    a.status !== 'cancelled' && a.startDate > today
  ).sort((a,b)=>a.startDate.localeCompare(b.startDate));
}

// Get past completed assignments
function getPastAssignments(b){
  if(!b.assignments || !Array.isArray(b.assignments)) return [];
  const today = TODAY_STR;
  return b.assignments.filter(a => 
    a.status !== 'cancelled' && a.endDate && a.endDate < today   /* §asnOpen · ใบที่ยังไม่มีวันจบไม่มีทางเป็นใบที่จบแล้ว */
  ).sort((a,b)=>b.endDate.localeCompare(a.endDate));
}

// Pier display names
const PIER_LABELS = {
  'tublamu': 'Tub Lamu',
  'panwa': 'Visit Panwa',
  'ranong': 'Ranong'
};

// ═══════════════════════════════════════════════════════════════
// BOAT OPERATION v2 · heatmap + drill + fleet pool (Variant C)
// ═══════════════════════════════════════════════════════════════
let _bop2 = {
  viewMode: 'month',  // 'week' | 'month'
  anchor: null,       // anchor Date · week mode = Monday · month mode = any day in month
  selDate: null,      // 'YYYY-MM-DD'
  selRoute: null,     // route id
  pier: 'all'         // 'all' | 'tublamu' | 'panwa' | 'ranong'
};
function bop2Init(){
  if(!_bop2.anchor){
    const t = new Date(TODAY);
    if(_bop2.viewMode === 'week'){
      const dow = t.getDay();
      _bop2.anchor = addDays(t, dow === 0 ? -6 : 1 - dow);
    } else {
      _bop2.anchor = new Date(t.getFullYear(), t.getMonth(), 1);
    }
  }
  if(!_bop2.selDate) _bop2.selDate = TODAY_STR;
  if(!_bop2.selRoute){
    const firstOpen = ROUTES.find(r => r.active !== false && isRouteActiveToday(r));
    _bop2.selRoute = firstOpen?.id || ROUTES[0]?.id;
  }
}
function bop2GetDates(){
  if(_bop2.viewMode === 'week'){
    const out=[]; for(let i=0;i<7;i++) out.push(fmt(addDays(_bop2.anchor, i))); return out;
  }
  // Month mode · all days of anchor's month
  // Use noon (12:00) to avoid timezone drift when fmt() converts to UTC (Bangkok local midnight = UTC previous day)
  const y = _bop2.anchor.getFullYear(), m = _bop2.anchor.getMonth();
  const last = new Date(y, m+1, 0).getDate();
  const out = [];
  for(let d=1; d<=last; d++) out.push(fmt(new Date(y, m, d, 12, 0, 0)));
  return out;
}
/* §bopTb · สัญลักษณ์พับ/กาง · จำไว้ในเครื่อง */
function bop2LgOpen(){ if(_bop2.lg==null){ try{ _bop2.lg=(localStorage.getItem('la_bop_lg')==='1'); }catch(_){ _bop2.lg=false; } } return !!_bop2.lg; }
function bop2LgTog(){ _bop2.lg=!bop2LgOpen(); try{ localStorage.setItem('la_bop_lg', _bop2.lg?'1':'0'); }catch(_){} renderOp(); }
function bop2SetViewMode(mode){
  if(_bop2.dnd){   /* §bopDnd · ออกจากโหมดลาก */
    if(typeof bopDPending==='function' && bopDPending() && !confirm('มีการจัดเรือที่ยังไม่บันทึก · ออกแล้วทิ้งรายการเหล่านี้?')) return;
    if(typeof bopDReset==='function') bopDReset(true);
    _bop2.dnd=false;
  }
  _bop2.viewMode = mode;
  // Reset anchor based on mode
  const ref = _bop2.selDate ? new Date(_bop2.selDate) : new Date(TODAY);
  if(mode === 'week'){
    const dow = ref.getDay();
    _bop2.anchor = addDays(ref, dow === 0 ? -6 : 1 - dow);
  } else {
    _bop2.anchor = new Date(ref.getFullYear(), ref.getMonth(), 1);
  }
  renderOp();
}
function bop2ShiftWeek(delta){
  if(_bop2.viewMode === 'month'){
    const sign = delta > 0 ? 1 : -1;
    _bop2.anchor = new Date(_bop2.anchor.getFullYear(), _bop2.anchor.getMonth() + sign, 1);
  } else {
    _bop2.anchor = addDays(_bop2.anchor, delta);
  }
  renderOp();
}
function bop2GoToday(){
  const t = new Date(TODAY);
  if(_bop2.viewMode === 'week'){
    const dow = t.getDay();
    _bop2.anchor = addDays(t, dow === 0 ? -6 : 1 - dow);
  } else {
    _bop2.anchor = new Date(t.getFullYear(), t.getMonth(), 1);
  }
  _bop2.selDate = TODAY_STR;
  renderOp();
}
function bop2SetPier(p){ if(typeof laPierScoped==='function' && laPierScoped()) return; _bop2.pier = p; renderOp(); }   /* §pierScope */
// Select a whole date by clicking the matrix day-header (no route popover · just updates the date + fleet panel)
function bop2SelectDate(date){
  if(!date) return;
  _bop2.selDate = date;
  renderOp();
}
function bop2SelectCell(routeId, date){
  _bop2.selRoute = routeId; _bop2.selDate = date;
  renderOp();
  // After re-render, find the new selected cell and open the picker popover next to it
  const sel = document.querySelector('.bop2-cell-day[data-route="'+routeId+'"][data-date="'+date+'"]');
  if(sel) bop2OpenCellPopover(routeId, date, sel);
}
/* §bopCap (2026-11-16) · owner "ในหน้า Boat operation ด้วย" · ป้ายที่นั่งในหน้า Boat Operation อ่าน b.cap ตรง ๆ
   ใช้ที่นั่งของวันนั้น (ปรับเฉพาะวัน › ช่วงที่นั่ง › ค่าตั้งต้น) ตัวเดียวกับหน้าจอง / Fleet Calendar */
function bop2Cap(b, ds){ if(!b) return 0; var c=(typeof boatCapFor==='function' && ds)?boatCapFor(b.id, ds):0; return c>0?c:(+b.cap||0); }
function bop2OpenCellPopover(routeId, dateStr, anchorEl){
  bop2CloseCellPopover();
  if(!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const esc = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const route = ROUTES.find(r => r.id === routeId);
  const fleet = bop2FleetStatus(dateStr);
  // Boats can only operate a route from the SAME pier (a Visit Panwa boat can't run a Ranong trip).
  // fleet.available is filtered by the top pier filter (may be 'all'); additionally scope to the route's pier.
  const routePier = route && route.pier;
  // §boatPierDate · ท่าต้องอ่าน ณ วันที่ของช่องนี้ ไม่ใช่ของวันนี้
  const _pierOn = bt => getBoatCurrentPier(bt, dateStr);
  const _pierName = p => p === 'tublamu' ? 'ท่าทับละมุ'
                       : p === 'panwa'   ? 'ท่าวิสิษฐ์พันวา'
                       : p === 'ranong'  ? 'ท่าระนอง'
                       : p === 'shop'    ? 'อยู่ที่อู่'
                       : (p || '—');
  let availList = fleet.available, unavailList = fleet.unavailable;
  if(routePier){
    // เรือที่พร้อมใช้วันนั้น แต่ไม่ได้อยู่ท่าเดียวกับเส้นทาง · เดิมถูกตัดทิ้งเงียบ ๆ
    // ทั้งจาก availList และ unavailList จึงหายไปจากหน้าจอโดยไม่มีเหตุผลบอก
    // ย้ายมาโชว์ในกลุ่ม UNAVAILABLE พร้อมบอกว่าอยู่ท่าไหน จะได้รู้ว่าต้องย้ายท่าก่อน
    const _offPier = [];
    availList = fleet.available.filter(a => {
      const p = _pierOn(a.boat);
      if(p === routePier) return true;
      const shopAt = (p === 'shop' && typeof getBoatShopLocation === 'function') ? getBoatShopLocation(a.boat) : '';
      _offPier.push({ boat: a.boat, reason: _pierName(p) + (shopAt ? ' · ' + shopAt : '') });
      return false;
    });
    // เรือที่เสีย/เข้าอู่ ยังนับเป็นเรือของท่านี้อยู่ (บ้านมันคือท่านี้ แค่ไปนอนอู่)
    // ถ้ากรองด้วยท่าปัจจุบันอย่างเดียว 'shop' จะไม่ตรงกับท่าไหนเลย แล้วหายไปทั้งลำ
    // ผู้ใช้จะงงว่าเรือหายไปไหน · ให้ขึ้นในกลุ่ม UNAVAILABLE พร้อมเลขใบซ่อม
    unavailList = fleet.unavailable.filter(a => {
      const p = _pierOn(a.boat);
      return p === routePier || (p === 'shop' && (a.boat.pier || 'tublamu') === routePier);
    }).concat(_offPier);
  }
  // Off-season / closed program → no boat can be assigned on this date.
  const _dayStat = (typeof getDayStatus === 'function' && route) ? getDayStatus(route, dateStr) : null;
  const routeClosed = !!(_dayStat && _dayStat.type === 'closed');
  const _bopPast = bop2IsPast(dateStr);   // §bopPastLock · วันเก่า = เปิดดูได้ แต่แก้ไม่ได้
  const dt = new Date(dateStr);
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dateLbl = WD[dt.getDay()] + ' ' + MON[dt.getMonth()] + ' ' + dt.getDate();
  const al = getAllotment(routeId, dateStr);
  const assignedHere = (TRIPS[dateStr] ? Object.entries(TRIPS[dateStr]) : [])
    .filter(([bid, op]) => op.route === routeId)
    .map(([bid, op]) => ({ boat: BOATS.find(b => b.id === bid), op, isCharter: !!op.charterBookingId || op.type === 'charter' }))
    .filter(x => x.boat);

  let assignedHTML = '';
  if(assignedHere.length === 0){
    assignedHTML = '<div style="font-size:11px;color:var(--ink-soft);font-style:italic;padding:2px 0">No boat assigned yet</div>';
  } else {
    assignedHTML = assignedHere.map(x => {
      const c = x.isCharter ? '#6B289A' : bop2BoatColor(x.boat.id);
      const ic = x.isCharter ? '⚓ ' : '';
      // per-boat load = pax actually assigned to THIS boat (bk.ops.boatId) · 0 = user hasn't assigned the bookings yet
      const _boatLoad = (typeof baAssignedPax==='function') ? baAssignedPax(dateStr, x.boat.id) : 0;
      const _capD = (typeof boatCapFor==='function') ? boatCapFor(x.boat.id, dateStr) : x.boat.cap;
      const _capB = (typeof boatCapBadge==='function') ? boatCapBadge(x.boat.id, dateStr, 'sm') : '';
      const seats = (x.isCharter ? 'charter · ' + _capD : _boatLoad + '/' + _capD) + _capB
        + (_bopPast ? '' : '<button onclick="event.stopPropagation();boatCapModalOpen(\''+x.boat.id+'\',\''+dateStr+'\',function(){ if(typeof renderOp===\'function\') renderOp(); });bop2CloseCellPopover();" title="ปรับที่นั่งของลำนี้ เฉพาะวันนี้" style="margin-left:5px;border:1px solid #cfd8e3;background:#fff;color:#185FA5;border-radius:5px;padding:0 5px;font-size:10px;font-weight:700;cursor:pointer;font-family:inherit">cap</button>');
      const removeBtn = _bopPast
        ? '<span style="font-size:10px;color:var(--ink-soft)">&#128274;</span>'
        : x.isCharter
        ? '<span style="font-size:10px;color:var(--ink-soft);font-style:italic">locked</span>'
        : '<button onclick="bop2UnassignAsk(\''+dateStr+'\',\''+x.boat.id+'\',1)" title="Unassign" style="font-size:13px;color:#a32d2d;background:none;border:none;cursor:pointer;padding:0 4px;line-height:1">×</button>';
      return '<div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:#f5f3ef;border-radius:4px;font-size:11px;margin-bottom:3px">'
        + '<span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:'+c+';overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span style="width:8px;height:8px;border-radius:50%;background:'+c+';flex-shrink:0"></span>'+ic+esc(x.boat.name)+(function(){ var _wp=bop2PierIssue(x.boat, routeId, dateStr); return _wp ? ' <span class="bop2-pier-warn" title="Boat Status puts this boat at another pier on this day" style="font-size:9px;font-weight:800;color:#A32D2D;background:#FDECEA;border-radius:4px;padding:1px 5px">&#9888; at '+esc(bop2PierEn(_wp))+'</span>' : ''; })()+'</span>'
        + '<span style="display:inline-flex;align-items:center;gap:8px;flex-shrink:0"><span style="font-family:Manrope,sans-serif;font-size:10px;color:var(--ink-soft)">'+seats+'</span>'+(function(){   /* §bopSwap */
            if(x.op && x.op.swap) return '<button onclick="event.stopPropagation();bop2SwapView(\''+dateStr+'\',\''+x.boat.id+'\')" title="ดูบันทึกเปลี่ยนเรือกลางทาง" style="font-size:10px;font-weight:800;color:#3730A3;background:#EFF0FC;border:1px solid #BEC2EE;border-radius:6px;padding:1px 6px;cursor:pointer;font-family:inherit">&#128257; &rarr; '+esc(bop2SwName(x.op.swap.to))+'</button>';
            if(x.op && x.op.type==='rescue') return '<button onclick="event.stopPropagation();bop2SwapView(\''+dateStr+'\',\''+x.op.rescueFor+'\')" title="เรือกู้ของ '+esc(bop2SwName(x.op.rescueFor))+'" style="font-size:10px;font-weight:800;color:#3730A3;background:#EFF0FC;border:1px solid #BEC2EE;border-radius:6px;padding:1px 6px;cursor:pointer;font-family:inherit">&#128735; เรือกู้</button>';
            if(!x.isCharter && bop2SwCanRecord(dateStr)) return '<button onclick="event.stopPropagation();bop2SwapOpen(\''+dateStr+'\',\''+x.boat.id+'\')" title="เรือลำนี้เสียกลางทาง · บันทึกส่งเรือลำอื่นไปเปลี่ยน" style="font-size:10px;font-weight:800;color:#3730A3;background:#fff;border:1px solid #BEC2EE;border-radius:6px;padding:1px 6px;cursor:pointer;font-family:inherit">&#128257; เปลี่ยนกลางทาง</button>';
            return ''; })()+removeBtn+'</span>'
        + '</div>';
    }).join('');
  }

  let availHTML = '';
  if(_bopPast){
    // §bopPastLock · ไม่โชว์รายการเรือว่างของวันเก่า · กดไปก็โดนบล็อกอยู่ดี
    availHTML = '<div style="display:flex;align-items:flex-start;gap:7px;padding:8px 10px;background:#F4F2ED;border:1px solid #E0DCD2;border-radius:8px;font-size:11px;color:#6B6862;line-height:1.55">'
      + '<span>&#128274;</span><span><b style="color:#3A3833">วันที่ผ่านมาแล้ว</b> — แก้เรือที่ deploy ไม่ได้<br>'
      + '<span style="font-size:10px">วันนี้ถูกใช้ปิดวันและออกรายงานไปแล้ว · เปิดดูได้อย่างเดียว</span></span></div>';
  } else if(routeClosed){
    availHTML = '<div style="font-size:11px;color:#A32D2D;font-style:italic;padding:2px 0">โปรแกรมปิด/ยังไม่เปิดวันนี้ · assign เรือไม่ได้</div>';
  } else if(availList.length === 0){
    availHTML = '<div style="font-size:11px;color:var(--ink-soft);font-style:italic;padding:2px 0">No boats available on this date</div>';
  } else {
    availHTML = availList.map(a => {
      const c = bop2BoatColor(a.boat.id);
      const _bp = _pierOn(a.boat);   // §boatPierDate
      const pierLbl = _bp === 'tublamu' ? 'TL' : (_bp === 'panwa' ? 'VP' : (_bp === 'ranong' ? 'RN' : ''));
      return '<button onclick="bop2AssignBoat(\''+routeId+'\',\''+dateStr+'\',\''+a.boat.id+'\');bop2CloseCellPopover();" '
        + 'style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;background:#fff;border:1px solid #eee;border-radius:4px;font-size:11px;cursor:pointer;text-align:left;font-family:inherit;width:100%;margin-bottom:3px;color:var(--ink)" '
        + 'onmouseover="this.style.background=\'#E1F5EE\';this.style.borderColor=\'#9FE1CB\'" '
        + 'onmouseout="this.style.background=\'#fff\';this.style.borderColor=\'#eee\'">'
        + '<span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:'+c+';overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span style="width:8px;height:8px;border-radius:50%;background:'+c+';flex-shrink:0"></span>'+esc(a.boat.name)+'</span>'
        + '<span style="font-family:Manrope,sans-serif;font-size:10px;color:var(--ink-soft);flex-shrink:0">'+pierLbl+' · '+bop2Cap(a.boat, dateStr)+'</span>'
        + '</button>';
    }).join('');
  }

  let unavailHTML = '';
  if(!routeClosed && unavailList.length > 0){
    unavailHTML = '<div style="padding:7px 12px;border-top:1px solid var(--border)">'
      + '<div style="font-size:9px;color:var(--ink-soft);font-weight:700;letter-spacing:.06em;margin-bottom:4px">UNAVAILABLE · '+unavailList.length+'</div>'
      /* §boatWhy · เหตุผลยาวขึ้นเพราะใส่เลขใบงานแล้ว · ของเดิมบีบชื่อเรือจนหาย
         ให้ชื่ออยู่ซ้ายไม่ยุบ เหตุผลตัดบรรทัดชิดขวา · ใบที่เลยกำหนดขึ้นสีแดง */
      + unavailList.map(a => '<div style="display:flex;justify-content:space-between;gap:9px;padding:3px 0;font-size:10px;color:var(--ink-soft)">'
          + '<span style="flex-shrink:0;font-weight:600">'+esc(a.boat.name)+'</span>'
          + '<span style="text-align:right;line-height:1.45'+(a.overdue?';color:#A32D2D;font-weight:600':'')+'">'+esc(a.reason)+'</span>'
        + '</div>').join('')
      + '</div>';
  }

  // Build popover
  const wrap = document.createElement('div');
  wrap.id = 'bop2-popover';
  wrap.innerHTML = ''
    + '<div style="padding:9px 12px;background:#fafafa;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:flex-start;gap:8px">'
    +   '<div style="min-width:0;flex:1">'
    +     '<div style="font-size:9px;color:var(--bk-navy);font-weight:700;letter-spacing:.06em">'+esc(dateLbl)+'</div>'
    +     '<div style="font-size:13px;font-weight:700;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><span style="display:inline-block;width:7px;height:7px;background:'+(route?.color||'#999')+';border-radius:50%;margin-right:6px;vertical-align:middle"></span>'+esc(route?.name||'?')+'</div>'
    +   '</div>'
    +   (al.hasAllotment ? '<span style="background:#E1F5EE;color:#0F6E56;font-size:9px;font-weight:700;padding:2px 7px;border-radius:3px;letter-spacing:.06em;flex-shrink:0">'+al.state.toUpperCase()+'</span>' : '')
    +   '<button onclick="bop2CloseCellPopover()" title="Close" style="font-size:16px;color:var(--ink-soft);background:none;border:none;cursor:pointer;padding:0 4px;line-height:1;flex-shrink:0">×</button>'
    + '</div>'
    + '<div style="padding:9px 12px">'
    +   '<div style="font-size:9px;color:var(--ink-soft);font-weight:700;letter-spacing:.06em;margin-bottom:5px">ASSIGNED · '+assignedHere.length+'</div>'
    +   assignedHTML
    + '</div>'
    + '<div style="padding:9px 12px;border-top:1px solid var(--border);background:#fafafa">'
    +   '<div style="font-size:9px;color:#0F6E56;font-weight:700;letter-spacing:.06em;margin-bottom:5px">+ ADD AVAILABLE · '+(routeClosed?0:availList.length)+'</div>'
    +   availHTML
    + '</div>'
    + unavailHTML
    + (_bopPast ? '' : '<div style="padding:9px 12px;border-top:1px solid var(--border)">'   /* §bopPastLock */
    + ((typeof tcxCan==='function' && !tcxCan()) ? '<div style="font-size:11px;color:#8A8F9C;text-align:center">Cancel trip · needs permission</div>'   /* §tripCxl */
      : (typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(routeId,dateStr))
        ? '<button onclick="bop2CloseCellPopover();bookingV2WeatherMark(\'' + routeId + '\',\'' + dateStr + '\')" style="width:100%;background:#FBF0DD;color:#7A4A00;border:1px solid #EAD9B0;border-radius:6px;font-family:inherit;font-size:11.5px;font-weight:600;padding:8px;cursor:pointer">' + ((typeof TCX_R!=='undefined' && typeof tcxReason==='function') ? (TCX_R[tcxReason(routeId,dateStr)].ic + ' Cancelled · ' + TCX_R[tcxReason(routeId,dateStr)].en + ' · edit') : '&#9928; ยกเลิกแล้ว · แก้หมายเหตุ') + '</button>'
        : '<button onclick="bop2CloseCellPopover();bookingV2WeatherMark(\'' + routeId + '\',\'' + dateStr + '\')" style="width:100%;background:#FCEBEB;color:#A32D2D;border:1px solid #F2C0C0;border-radius:6px;font-family:inherit;font-size:11.5px;font-weight:600;padding:8px;cursor:pointer">&#10005; Cancel trip · weather / below break-even / boat</button>')
    + '</div>');

  // Compute position
  const popW = 290;
  const popMaxH = 460;
  let left = rect.left + window.scrollX;
  if(left + popW > window.scrollX + window.innerWidth - 12) left = Math.max(8, window.scrollX + window.innerWidth - popW - 12);
  let top = rect.bottom + window.scrollY + 4;
  if(top + popMaxH > window.scrollY + window.innerHeight - 12){
    // Try above
    const above = rect.top + window.scrollY - 4;
    if(above - popMaxH > window.scrollY + 12) top = above - popMaxH;
  }
  wrap.style.cssText = 'position:absolute;top:'+top+'px;left:'+left+'px;width:'+popW+'px;background:#fff;border:1px solid var(--border);border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,0.18);z-index:1000;font-family:"DM Sans",sans-serif;max-height:'+popMaxH+'px;overflow:auto';

  document.body.appendChild(wrap);

  // Click-outside + ESC handlers (attach after current tick so the click that opened it doesn't immediately close)
  setTimeout(() => {
    document.addEventListener('mousedown', bop2PopoverOutsideClick);
    document.addEventListener('keydown', bop2PopoverKey);
  }, 0);
}
function bop2PopoverOutsideClick(e){
  const pop = document.getElementById('bop2-popover');
  if(!pop) { bop2CloseCellPopover(); return; }
  if(pop.contains(e.target)) return;
  // Don't close if user clicked a heatmap cell (cell handler will re-open with new data)
  if(e.target.closest && e.target.closest('.bop2-cell-day')) return;
  bop2CloseCellPopover();
}
function bop2PopoverKey(e){ if(e.key === 'Escape') bop2CloseCellPopover(); }
function bop2CloseCellPopover(){
  const p = document.getElementById('bop2-popover');
  if(p) p.remove();
  document.removeEventListener('mousedown', bop2PopoverOutsideClick);
  document.removeEventListener('keydown', bop2PopoverKey);
}
// §bopPastLock · วันก่อนวันนี้ = ปิดวันไปแล้ว · ห้ามแก้เรือ
function bop2IsPast(ds){ return !!ds && String(ds) < ((typeof TODAY_STR!=='undefined') ? TODAY_STR : ''); }
function bop2GuardPast(ds, silent){
  if(!bop2IsPast(ds)) return false;
  if(!silent) alert('วันที่ '+ds+' ผ่านมาแล้ว · แก้เรือที่ deploy ไม่ได้\n\nวันเก่าถูกใช้ปิดวันและออกรายงานไปแล้ว (Daily Report · Travel Summary · ต้นทุนต่อเที่ยว)\nถ้าต้องแก้จริง ๆ แจ้งแอดมินให้แก้ที่ต้นทางแทน');
  return true;
}
/* §bopPier (2026-10-10) · ท่าของเรือ "ในวันนั้น" ต้องตรงกับท่าของโปรแกรม
   owner: "เรือบางลำถูกกำหนดให้อยู่อีกท่าเรือนึง แต่อีกท่าเรือนึงหยิบมาใช้ได้"
   เคสจริง Achilles · Boat Status วางไว้ทับละมุ 18–23 ต.ค. แต่ Boat Operation มีมันวิ่ง
   Early Krabi / Early Phi Phi (ท่าพันวา) วันที่ 20, 21, 23 ต.ค.
   ตัวเลือกในช่อง (bop2OpenCellPopover) กรองท่าตามวันถูกอยู่แล้ว แต่ทางอื่นไม่กรองเลย:
     ปุ่ม + ในแผง drill และ Fleet pool (ตอนเลือก All piers), Copy week / Copy day,
     Template, Assign range / Weekday pattern (กรองแค่วันแรกของช่วง), Swap
   และช่องที่จัดไว้ก่อนแล้วค่อยย้ายท่าใน Boat Status ทีหลัง ก็ไม่มีอะไรเตือน
   แก้ · ทุกทางที่เขียน TRIPS ในหน้านี้ถาม bop2PierIssue ก่อน
        ช่องเดิมที่ขัดกันขึ้นป้าย "อยู่อีกท่า" ในตาราง แผง drill ป๊อปอัป และ Fleet pool
   ไม่แก้ข้อมูลเดิมให้เอง · คนต้องเลือกว่าจะเปลี่ยนเรือ หรือไปแก้ท่าใน Boat Status */
function bop2PierEn(p){ return p==='tublamu'?'Tub Lamu':p==='panwa'?'Visit Panwa':p==='ranong'?'Ranong':p==='shop'?'the shop':(p||'?'); }
/* '' = ใช้ได้ · ไม่งั้นคืนรหัสท่าที่เรืออยู่วันนั้น (tublamu / panwa / ranong / shop) */
function bop2PierIssue(boat, routeId, ds){
  if(!boat || !routeId || typeof ROUTES==='undefined' || typeof getBoatCurrentPier!=='function') return '';
  const rt = ROUTES.find(r => r && r.id === routeId);
  if(!rt || !rt.pier) return '';
  const p = getBoatCurrentPier(boat, ds);
  return (p && p !== rt.pier) ? p : '';
}
/* ใช้กับงานจัดหลายวัน · ไม่ผ่าน = ข้ามวันนั้น (นับแยกให้ผู้ใช้เห็น) */
function bop2CanPlace(boat, routeId, ds){
  if(!boat) return false;
  if(bop2PierIssue(boat, routeId, ds)) return false;
  if(typeof getCurStatus==='function' && getCurStatus(boat, ds).s !== 'available') return false;
  return true;
}
function bop2AssignBoat(routeId, date, boatId){
  if(bop2GuardPast(date)) return;
  {                                                                            /* §bopPier */
    const _bt = (typeof BOATS!=='undefined' ? BOATS : []).find(x => x && x.id === boatId);
    const _wp = bop2PierIssue(_bt, routeId, date);
    if(_wp){
      alert((_bt.name||boatId) + ' is at ' + bop2PierEn(_wp) + ' on ' + date
        + ' - it cannot run a programme from another pier.\n'
        + 'To use it here, move it to this pier in Boat Status for that date first.');
      return;
    }
    if(_bt && typeof getCurStatus==='function' && getCurStatus(_bt, date).s !== 'available'){
      alert((_bt.name||boatId) + ' is not available on ' + date + ' (Boat Status). Pick another boat.');
      return;
    }
  }
  if(!TRIPS[date]) TRIPS[date] = {};
  if(TRIPS[date][boatId]){
    if(opLocked(TRIPS[date][boatId])){ alert(opHoldOnly(TRIPS[date][boatId])   /* §bkLock */
      ? 'Boat is held whole for an agent - release the hold first'
      : 'Boat is chartered - cannot reassign'); return; }
    // ⚠ changing the boat's route while seat-bookings are assigned to it → those bookings get pulled off this route
    const oldRoute = TRIPS[date][boatId].route;
    if(oldRoute && oldRoute !== routeId){
      const ab = (typeof baAssignedBookings==='function') ? baAssignedBookings(date, boatId) : {count:0,pax:0};
      if(ab.count>0){
        const bn=((BOATS||[]).find(x=>x.id===boatId)||{}).name||boatId;
        if(!confirm('เรือ '+bn+' มี '+ab.count+' booking ('+ab.pax+' pax) จัดอยู่บนเส้นทางเดิม\n\nเปลี่ยนเส้นทางของเรือ? — booking เหล่านั้นจะถูกติดธง ⚠ ให้จัดเรือใหม่ (หน้าจัดเรือ + Daily Fleet Log)')) return;
      }
    }
    TRIPS[date][boatId].route = routeId;
  } else {
    TRIPS[date][boatId] = { route: routeId, type: 'normal', booked: 0 };
  }
  save('operations');
  renderOp();
}
function bop2UnassignBoat(date, boatId){
  if(bop2GuardPast(date)) return;
  if(!TRIPS[date] || !TRIPS[date][boatId]) return;
  { const _o=TRIPS[date][boatId];                                              /* §bopSwap */
    if(_o.swap || _o.type==='rescue'){ alert('เรือลำนี้อยู่ในบันทึก "เปลี่ยนเรือกลางทาง" · ยกเลิกบันทึกนั้นก่อน (กด 🔁 ที่ช่อง)'); bop2SwapView(date, _o.swap?boatId:_o.rescueFor); return; } }
  if(opLocked(TRIPS[date][boatId])){                                           /* §bkLock */
    alert(opHoldOnly(TRIPS[date][boatId])
      ? 'Cannot unassign - this boat is held whole for an agent. Release the hold on the Seat Locks page first.'
      : 'Cannot unassign - charter is active. Cancel the charter booking first.');
    return;
  }
  // ⚠ warn when seat-bookings are still assigned to this boat on this date (non-destructive · keeps the assignment but flags it)
  const ab = (typeof baAssignedBookings==='function') ? baAssignedBookings(date, boatId) : {count:0,pax:0};
  if(ab.count>0){
    const bn=((BOATS||[]).find(x=>x.id===boatId)||{}).name||boatId;
    if(!confirm('เรือ '+bn+' มี '+ab.count+' booking ('+ab.pax+' pax) จัดอยู่วันนี้\n\nถอดออกจาก Boat Operation? — booking จะถูกติดธง ⚠ "เรือถูกถอด · จัดใหม่" ในหน้าจัดเรือ + Daily Fleet Log')) return;
  }
  delete TRIPS[date][boatId];
  save('operations');
  renderOp();
}

// Compute total pax for a route on a date (across all assigned boats · for cell display)
function bop2RouteDayPax(routeId, dateStr){
  if(typeof getSeatsConsumed !== 'function') return 0;
  return getSeatsConsumed(routeId, dateStr);
}

/* §fcSkin · โทนเดียวกับหน้า Boat Operation ทั้งชุด · พื้นกรมท่า #16265C
   การ์ดขาวมุม 12 เงา 0 6px 22px · เขียวหลัก #0F6E56 · ตัวเลข Manrope
   ขอบเขตอยู่ใน #view-fleetcal ทั้งหมด ไม่รั่วไปหน้าอื่น */
const FC_CSS=`<style>
  #view-fleetcal{padding:18px;background:#16265C;font-family:'DM Sans',Manrope,sans-serif;
    color:#1A2A33;min-height:100%}
  #view-fleetcal *{box-sizing:border-box}
  /* §fcMid (2026-10-03) · ชื่อหน้าต้องอยู่กลางแถบจริง ๆ
     ของเดิมเป็น flex แล้วให้ชื่อ margin:auto · มันอยู่กลาง "ที่ว่างที่เหลือ" ไม่ใช่กลางแถบ
     กลุ่มขวา (ชิปสามตัว + ปุ่มช่วงวัน) กว้างกว่ากลุ่มซ้าย ชื่อจึงเอียงไปทางซ้าย ~150px
     ตอนนี้เป็นสามคอลัมน์ 1fr auto 1fr · สองข้างกว้างเท่ากัน ชื่ออยู่กลางพอดี
     จอแคบจนกลุ่มขวาเกินครึ่ง คอลัมน์ขวาขยายเอง ชื่อค่อยขยับ ไม่ทับกัน */
  .fc-top{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:9px;margin:-4px 0 12px}
  .fc-tl,.fc-tr{display:flex;align-items:center;gap:9px;flex-wrap:wrap;min-width:0}
  .fc-tr{justify-content:flex-end}
  .fc-top .d{font-size:24px;font-weight:800;letter-spacing:-.02em;color:#fff;font-variant-numeric:tabular-nums}
  .fc-top .w{font-size:9.5px;font-weight:800;color:#8E97C4;text-transform:uppercase;letter-spacing:.08em;display:block}
  .fc-top .wk{font-size:13px;font-weight:800;color:#fff;display:block;line-height:1.05}
  .fc-arw{width:28px;height:28px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);
    border-radius:9px;color:#C9D6EC;font-size:14px;cursor:pointer;display:inline-flex;
    align-items:center;justify-content:center;font-family:inherit}
  .fc-arw:hover{background:rgba(255,255,255,.18)}
  .fc-tb{background:#0F6E56;color:#fff;border:0;border-radius:999px;padding:6px 14px;font-size:11px;
    font-weight:700;cursor:pointer;font-family:inherit}
  .fc-brand{margin:0;text-align:center;line-height:1.1;white-space:nowrap}
  .fc-brand i{font-style:normal;font-size:9.5px;letter-spacing:.24em;color:#8E97C4}
  .fc-brand b{display:block;font-size:16px;font-weight:800;letter-spacing:.30em;color:#fff}
  .fc-chip{height:26px;padding:0 12px;border-radius:13px;display:inline-flex;align-items:center;
    font-size:11px;font-weight:700;background:rgba(255,255,255,.10);color:#E8EBF7;border:1px solid rgba(255,255,255,.10)}
  .fc-chip b{font-weight:800;margin-left:5px}
  .fc-chip.g{background:#D8F4E8;color:#0C6B47;border-color:transparent}
  .fc-chip.r{background:#FBE0DD;color:#A8362B;border-color:transparent}
  /* §fcHdr · ตัดบล็อกหัวเรื่องออก · แถบบนเขียน FLEET CALENDAR อยู่แล้ว
     ชื่อหน้าเดิมกับคำอธิบายใต้ชื่อเป็นของซ้ำที่กินสองบรรทัดเต็ม
     ปุ่มเลือกโหมดย้ายมาอยู่ท้ายแถบบนแทน */
  .fc-seg{display:inline-flex;background:rgba(255,255,255,.10);border-radius:18px;padding:3px;
    border:1px solid rgba(255,255,255,.10);margin-left:4px}
  .fc-seg button{background:transparent;border:0;padding:6px 15px;border-radius:14px;font-size:11px;
    font-weight:700;color:#C9D6EC;cursor:pointer;font-family:inherit}
  .fc-seg button.on{background:#fff;color:#16265C}
  /* §fcPier · ชิปเลือกท่า · ทรงเดียวกับ .bo-pier-pill ของหน้า Boat Operation
     ต่างกันแค่ตัวนี้ลอยบนพื้นกรมท่า ตัวที่ไม่ได้เลือกจึงเป็นแก้วโปร่งแทนสีขาวทึบ */
  .fc-piers{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 11px}
  .fc-pp{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;font-size:11px;font-weight:700;
    color:#C9D6EC;background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.18);
    border-radius:16px;cursor:pointer;white-space:nowrap;line-height:1.25}
  .fc-pp:hover{background:rgba(255,255,255,.20);color:#fff}
  .fc-pp.on{background:#fff;color:#16265C;border-color:#fff}
  .fc-pp i{width:8px;height:8px;border-radius:50%;display:inline-block}
  .fc-card{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;
    box-shadow:0 6px 22px rgba(2,10,30,.10);padding:13px 15px;min-width:0;overflow:hidden}
  .fc-ch2{font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#b0aaa0;
    display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap}
  .fc-ch2 .pill{background:#F1EEE9;color:#403833;border-radius:999px;padding:2px 9px;font-size:10px;
    letter-spacing:0;text-transform:none;font-weight:800;font-family:Manrope,monospace}
  .fc-ch2 .lg{margin-left:auto;display:flex;gap:10px;flex-wrap:wrap;font-size:9.5px;font-weight:600;
    color:#9b9088;letter-spacing:0;text-transform:none}
  .fc-ch2 .lg span{display:inline-flex;align-items:center;gap:4px}
  .fc-ch2 .lg i{width:10px;height:10px;border-radius:3px;display:inline-block}
  .fc-ch2 .lg .ro b{color:#1A2A33}
  .fc-pb{width:19px;height:16px;border-radius:5px;color:#fff;display:inline-flex;align-items:center;
    justify-content:center;font-size:7.5px;font-weight:800;flex:none}
  /* ══ MATRIX ══
     §fcMob · ตารางกว้างคงที่เสมอ · จอแคบคือ "เลื่อนแนวนอน" ไม่ใช่ "บีบให้พอดี"
     บีบแล้วช่องเหลือ 35px ชื่อเรือกับเลขทับกันจนอ่านไม่ออกสักช่อง
     คอลัมน์ซ้ายตรึงไว้ ไม่งั้นเลื่อนไปสองวันก็ไม่รู้ว่าแถวนั้นของโปรแกรมไหน
     (กฎเดียวกับ §bopMob ของหน้า Boat Operation) */
  .fc-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch;margin:0 -2px;
    scrollbar-width:thin;scrollbar-color:#DAD5CC transparent}
  .fc-wrap::-webkit-scrollbar{height:8px}
  .fc-wrap::-webkit-scrollbar-thumb{background:#DAD5CC;border-radius:4px}
  .fc-mt{border-collapse:separate;border-spacing:0;font-size:11px;table-layout:fixed;
    width:100%;min-width:calc(var(--lcw) + var(--dayw) * var(--nd));--lcw:196px}
  .fc-mt col.lc{width:var(--lcw)}
  .fc-mt col.dc{width:var(--dayw)}
  .fc-mt th,.fc-mt td{border-bottom:1px solid #EFECE6;padding:0}
  .fc-mt .fc-mh{background:#fff;font-weight:700;color:#6B7785;font-size:10px;padding:4px 6px 7px;
    text-align:center;border-bottom:2px solid #E5E1D9;position:sticky;top:0;z-index:3;cursor:pointer}
  .fc-mt .fc-mh.sticky{text-align:left;left:0;z-index:4;cursor:default}
  .fc-mt .fc-mh .wd{display:block;font-size:9px;color:#9b9088;font-weight:600}
  .fc-mt .fc-mh .dn{display:inline-flex;align-items:center;justify-content:center;width:23px;height:23px;
    border-radius:50%;font-family:Manrope,monospace;font-size:11.5px;font-weight:800;color:#3a3a36;margin-top:2px}
  .fc-mt .fc-mh.today .dn{background:#0F6E56;color:#fff}
  .fc-mt .fc-mh.today .wd{color:#0F6E56;font-weight:800}
  .fc-mt th.sticky{position:sticky;left:0;background:#fff;z-index:2}
  .fc-mt th.sticky::after{content:'';position:absolute;top:0;right:0;bottom:-1px;width:6px;
    background:linear-gradient(90deg,rgba(26,42,51,.07),transparent);pointer-events:none}
  /* §fcSafari · ห้ามใส่ display:flex บน th ที่ตรึงไว้ · Safari จะถอดเซลล์ออกจาก
     table layout แล้ว position:sticky ใช้ไม่ได้ · ใส่ที่ span ข้างในแทน */
  .fc-mt tr.fc-mg th{background:var(--pbg);color:var(--pc);font-size:10.5px;font-weight:800;
    padding:5px 8px;border-bottom:1px solid #E5E1D9;vertical-align:middle}
  .fc-mt tr.fc-mg th .in{display:flex;align-items:center;gap:7px}
  .fc-mt tr.fc-mg td{background:#FBFAF7;text-align:center;font-family:Manrope,monospace;font-size:10px;
    color:#9b9088;font-weight:700;border-bottom:1px solid #E5E1D9}
  .fc-mt tr.fc-mg td b{color:#12518F;font-weight:800}
  .fc-mt th.fc-rn{padding:6px 8px 6px 18px;font-weight:700;font-size:10.5px;color:#2c2c2a;
    vertical-align:middle}
  .fc-mt th.fc-rn .in{display:flex;align-items:center;gap:6px}
  .fc-mt th.fc-rn .in i{width:7px;height:7px;border-radius:50%;flex:none}
  .fc-mt th.fc-rn .in i.dot{background:transparent;box-shadow:inset 0 0 0 1px #C9D3CB}
  .fc-mt th.fc-rn .in i.x{background:#DAD5CC}
  .fc-mt th.fc-rn .in .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  /* §fcFull (2026-10-03) · ชื่อโปรแกรมเต็ม ไม่ใช่ตัวย่อ
     ของเดิมมุมมอง 14 วัน/เดือนย่อเป็น PPB · WSP · ETS · S ทั้งที่คอลัมน์ซ้ายกว้าง 196px เท่ากันทุกมุมมอง
     ตัวย่อชนกันด้วย (สิมิลันสองแบบได้ S ทั้งคู่) · ตอนนี้ชื่อเต็มเสมอ ยาวเกินก็ตกบรรทัด ไม่ตัดด้วย …
     จอแคบ (คอลัมน์ซ้าย 126px) มุมมองหลายวันยังใช้ตัวย่อ ไม่งั้นชื่อกินสามบรรทัดทุกแถว */
  .fc-mt tr.fc-pr th.fc-rn .in .nm{overflow:visible;text-overflow:clip;white-space:normal;line-height:1.3}
  .fc-mt tr.fc-pr th.fc-rn .in .nm .ab{display:none}
  /* สกินของแอปตั้ง text-transform บน th ไว้ · ชื่อโปรแกรมกับชื่อท่าเลยขึ้นตัวพิมพ์ใหญ่หมด
     "PHI PHI BAMBOO BY SPEEDBOAT" อ่านยากกว่าและไม่ตรงกับชื่อจริงในทะเบียน */
  .fc-mt th.fc-rn,.fc-mt tr.fc-mg th,.fc-mt .fc-mh{text-transform:none}
  .fc-mt th.fc-rn .in em{font-style:normal;font-family:Manrope,monospace;font-size:9.5px;font-weight:800;color:#C4BEB4}
  .fc-mt tr.fr th.fc-rn{color:#9AA39C;font-weight:600}
  .fc-mt tr.fc-dorm th.fc-rn{color:#A9A399;font-weight:600}
  .fc-mx{vertical-align:top;padding:4px;text-align:center}
  .fc-mx.has,.fc-mx.hasf{background:#fff}
  .fc-mx.no{background:#FCFCFA}
  .fc-mx.nof{background:#FCFDFC}
  .fc-mx .zero{font-size:9.5px;color:#D4CDC4;font-weight:600}
  .fc-mt td.dormc{background:repeating-linear-gradient(135deg,#F7F5F1,#F7F5F1 4px,#F1EEE8 4px,#F1EEE8 8px);
    padding:5px 8px;text-align:left}
  .fc-mt td.dormc span{display:inline-block;background:#fff;border:1px solid #E5E1D9;border-radius:6px;
    padding:1px 7px;margin:2px 3px 2px 0;font-size:9.5px;font-weight:600;color:#8A847B}
  /* ชิปเรือ · ชื่อบรรทัดบน คนบนลำ/ที่รับได้ บรรทัดล่าง แถบ fill ใต้สุด
     ⚠ line-height ต้องอยู่ที่ชิป · เคยตั้ง line-height:0 ที่ช่องเพื่อกันช่องว่าง inline
       แล้วสองบรรทัดในชิปทับกันจนอ่านไม่ออกสักลำ */
  .fc-bc{display:inline-flex;flex-direction:column;align-items:center;border-radius:7px;padding:3px 6px 4px;
    font-size:9.5px;font-weight:800;line-height:1.25;border:1px solid transparent;max-width:100%;
    overflow:hidden;width:auto;margin:1px;vertical-align:top}
  .fc-bc b{font-family:Manrope,monospace;font-size:10.5px;font-weight:800;opacity:.85;line-height:1.15}
  .fc-bc u{display:block;text-decoration:none;width:100%;height:2px;border-radius:1px;
    background:rgba(0,0,0,.09);margin-top:2px;overflow:hidden}
  .fc-bc u s{display:block;height:100%;text-decoration:none}
  .fc-bc.out{background:#fff;border-color:currentColor;font-weight:700;flex-direction:row;gap:5px;
    align-items:baseline;padding:3px 7px}
  .fc-bc.out b{opacity:.5;font-size:9px}
  /* ══ ปฏิทินเดือน ══ */
  .fc-calw{min-width:0}
  .fc-cal{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid #E9E5DE;
    border-radius:10px;overflow:hidden}
  .fc-wh{background:#FBFAF7;font-weight:700;font-size:10px;color:#6B7785;text-align:center;padding:6px 0;
    border-bottom:1px solid #E9E5DE;border-right:1px solid #F2EFE9}
  .fc-c{min-height:132px;min-width:0;overflow:hidden;padding:6px 7px 7px;border-right:1px solid #F2EFE9;
    border-bottom:1px solid #F2EFE9;background:#fff;cursor:pointer}
  .fc-c:hover{background:#FCFDFC}
  .fc-c.out{background:#FBFAF7;cursor:default}
  .fc-c.past{background:#FCFCFA}
  .fc-c.past .fc-bc{opacity:.62}
  .fc-c.today{background:#F4FBF7;box-shadow:inset 0 0 0 2px #0F6E56}
  .fc-ch{display:flex;align-items:center;gap:5px;margin-bottom:4px}
  .fc-ch .dn{font-family:Manrope,monospace;font-size:12.5px;font-weight:800;width:23px;height:23px;
    display:inline-flex;align-items:center;justify-content:center;border-radius:50%;color:#1A2A33}
  .fc-c.today .fc-ch .dn{background:#0F6E56;color:#fff}
  .fc-c.past .fc-ch .dn{color:#AEB6B0}
  .fc-ch .k{font-family:Manrope,monospace;font-size:9.5px;font-weight:800;border-radius:999px;padding:2px 7px}
  .fc-ch .k.run{background:#E7EEF7;color:#12518F;margin-left:auto}
  .fc-ch .k.free{background:#DDF0E5;color:#0F6E56}
  .fc-ch .k.free.z{background:#FFE2DC;color:#C44A36}
  .fc-pg{margin-top:4px}
  .fc-pg+.fc-pg{padding-top:4px;border-top:1px dashed #EDEAE4}
  .fc-pgh{display:flex;align-items:center;gap:5px;margin-bottom:1px}
  .fc-pgn{font-size:8.5px;font-weight:700;color:#A9B2AB;font-family:Manrope,monospace}
  .fc-rl{margin-top:2px;font-size:10px;line-height:1.3;min-width:0}
  .fc-rl .rn{display:flex;align-items:center;gap:5px;color:#5A6670;font-weight:700;overflow:hidden;
    text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .fc-rl .rn i{width:6px;height:6px;border-radius:50%;flex:none}
  .fc-rl .rn i.dot{background:transparent;box-shadow:inset 0 0 0 1px #C9D3CB}
  .fc-rl .rn em{font-style:normal;color:#6B289A;font-weight:800}
  .fc-rl.fr{margin-top:4px}
  .fc-rl.fr .rn{color:#9AA39C;font-weight:600}
  .fc-rl .bs{display:flex;flex-wrap:wrap;gap:3px;margin-top:2px;padding-left:11px;min-width:0}
  .fc-rl .none{font-size:9.5px;color:#C6CFC8;font-weight:600}
  .fc-wx{margin:2px 0 3px;font-size:9.5px;font-weight:700;color:#C44A36;background:#FFE2DC;
    border-radius:8px;padding:2px 8px;display:inline-block}
  .fc-quiet{margin-top:5px;font-size:9px;color:#BFC7C0;font-weight:600}
  /* ── จอแคบ ── */
  @media (max-width:820px){
    #view-fleetcal{padding:10px}
    .fc-brand{display:none}
    .fc-top{display:flex;flex-wrap:wrap;gap:7px}
    .fc-tl,.fc-tr{display:contents}
    .fc-mt tr.fc-pr th.fc-rn .in .nm.sh{white-space:nowrap}
    .fc-mt tr.fc-pr th.fc-rn .in .nm.sh .fl{display:none}
    .fc-mt tr.fc-pr th.fc-rn .in .nm.sh .ab{display:inline}
    .fc-top .d{font-size:20px}
    .fc-card{padding:10px 8px 11px}
    .fc-ch2 .lg{margin-left:0;flex-basis:100%;gap:8px}
    .fc-mt{--lcw:126px}
    .fc-mt.w{--dayw:104px !important}
    .fc-mt th.fc-rn{padding:6px 6px 6px 8px;font-size:10px}
    .fc-mt tr.fc-mg th{padding:5px 6px;font-size:10px}
    .fc-mt .fc-mh.sticky{font-size:9.5px}
    .fc-c{min-height:104px;padding:4px 4px 5px}
    .fc-wh{font-size:9px;padding:4px 0}
    .fc-ch .dn{width:20px;height:20px;font-size:11px}
    .fc-ch .k{font-size:8.5px;padding:1px 5px}
    .fc-rl .rn{font-size:9px}
    .fc-rl .bs{padding-left:8px}
  }
  /* 7 คอลัมน์ในจอ 390 ไม่เหลือที่ให้ชื่อเรือเลย · เลื่อนแนวนอนเหมือน matrix */
  @media (max-width:560px){
    .fc-calw{overflow-x:auto;-webkit-overflow-scrolling:touch}
    .fc-cal{min-width:720px}
  }
  /* ══ §fcLoad (2026-10-13) · ชิปบอก "เต็มแค่ไหน" ไม่ใช่ "ลำไหน" ═════════════════════════
     ของเดิมพื้นชิปเป็นสีประจำลำ · 20 ลำ 20 สี อ่านไม่ออกว่าลำไหนใกล้เต็ม/เกิน
     ตอนนี้พื้นขาว ชื่อเข้ม จุดเล็กหน้าชื่อคือสีประจำลำ · แถบล่างกับตัวเลขบอกระดับ
       ฟ้า < 50% · ส้ม 50–89% · ส้มเข้ม 90%+ · แดง = เกินที่นั่ง · ประ = ยังไม่มีคน · ม่วง = เหมาลำ */
  .fc-bc{background:#fff;color:#111827;border-color:#D9DEE7;font-size:10.5px;font-weight:700}
  .fc-bc .nm{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
  .fc-bc .nm i{width:6px;height:6px;border-radius:999px;flex:0 0 auto}
  .fc-bc b{opacity:1;font-size:11px}
  .fc-bc u{height:3px;background:#EEF0F4}
  .fc-bc.z{border-style:dashed;background:#FCFCFD}
  .fc-bc.z b{color:#9CA3AF}
  .fc-bc.ov{background:#FEF2F2;border-color:#FCA5A5}
  .fc-bc.ov b{color:#B91C1C}
  .fc-bc.h{background:#F5F3FF;border-color:#C4B5FD}
  .fc-bc.h b{color:#6D28D9}
  .fc-bc.out{background:#fff;border:1px solid #86EFAC;color:#065F46}
  .fc-bc.out b{opacity:1;color:#16A34A;font-size:10px}
  /* §freeFirst · แถวเรือว่างขึ้นก่อนทุกท่า · สีเขียวทั้งแถว */
  .fc-mt tr.fr th.fc-rn{color:#065F46;font-weight:800;background:#F0FDF4}
  .fc-mt tr.fr th.fc-rn .in i.dot{background:#16A34A;box-shadow:none}
  .fc-mx.hasf,.fc-mx.nof{background:#F0FDF4}
  .fc-mx.nof .zero{color:#B91C1C;font-size:10px;font-weight:700}
  .fc-mgc .ff{color:#047857;font-weight:800}
  .fc-mgc .ff.z{color:#B91C1C}
  .fc-mgc .fo{color:#6B7785;font-weight:600;margin-left:3px}
  .fc-rl.fr .rn{color:#065F46;font-weight:800}
  .fc-chip.o{background:#FEF3C7;color:#78350F;border-color:transparent}
  .fc-lgb{display:inline-block;width:18px;height:4px;border-radius:2px;vertical-align:middle;margin-right:5px}
  /* ══ §fcMob · มุมมองมือถือ · By day / By boat ══════════════════════════════════ */
  .fm{font-family:'DM Sans',Manrope,sans-serif;color:#111827;margin:-10px}
  .fm *{box-sizing:border-box}
  .fm-top{padding:12px 14px 14px;color:#fff}
  .fm-hd{display:flex;align-items:center;gap:10px}
  .fm-hd .br{flex:1;line-height:1.1}
  .fm-hd .br i{font-style:normal;font-size:9.5px;letter-spacing:.26em;color:#8E97C4}
  .fm-hd .br b{display:block;font-size:16px;font-weight:800;letter-spacing:.16em}
  .fm-btn{border:0;border-radius:999px;padding:8px 14px;min-height:40px;font:700 13px 'DM Sans',sans-serif;cursor:pointer}
  .fm-tdy{background:#0F6E56;color:#fff}
  .fm-seg{display:flex;gap:4px;margin-top:12px;background:rgba(255,255,255,.1);border-radius:12px;padding:4px}
  .fm-seg button{flex:1;border:0;background:none;color:#B9C4E0;border-radius:9px;padding:9px;min-height:40px;font:700 13.5px 'DM Sans',sans-serif;cursor:pointer}
  .fm-seg button.on{background:#fff;color:#16265C}
  .fm-wk{display:flex;align-items:center;justify-content:space-between;margin-top:12px;font-size:14px;font-weight:700}
  .fm-wk button{border:0;background:rgba(255,255,255,.12);color:#fff;border-radius:10px;width:42px;height:42px;font-size:18px;cursor:pointer}
  .fm-days{display:flex;gap:4px;margin-top:12px;justify-content:space-between}
  .fm-day{flex:1 1 0;min-width:0;border:0;border-radius:12px;padding:7px 0 6px;background:rgba(255,255,255,.1);color:#fff;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:64px;font-family:inherit}
  .fm-day .w{font-size:10px;font-weight:700;letter-spacing:.06em;color:#B9C4E0}
  .fm-day .d{font-size:18px;font-weight:800}
  .fm-day .n{font-size:10.5px;font-weight:700;color:#86EFAC;white-space:nowrap}
  .fm-day .n.z{color:#FCA5A5}
  .fm-day.on{background:#fff;color:#16265C}
  .fm-day.on .w{color:#475569}
  .fm-day.on .n{color:#047857}
  .fm-day.on .n.z{color:#B91C1C}
  .fm-day.t .d{text-decoration:underline;text-underline-offset:3px}
  .fm-body{background:#EEF1F6;padding:12px 12px 22px;display:flex;flex-direction:column;gap:12px;border-radius:14px 14px 0 0}
  .fm-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .fm-tile{background:#fff;border:1px solid #D9DEE7;border-radius:12px;padding:9px 11px}
  .fm-tile .k{font-size:12px;color:#6B7280}
  .fm-tile .v{font-size:22px;font-weight:800}
  .fm-tile .v small{font-size:12px;color:#6B7280;font-weight:600}
  .fm-tile.g{background:#F0FDF4;border-color:#86EFAC}.fm-tile.g .k{color:#065F46}.fm-tile.g .v{color:#047857}
  .fm-tile.r{background:#FEF2F2;border-color:#FCA5A5}.fm-tile.r .k{color:#991B1B}.fm-tile.r .v{color:#B91C1C}
  .fm-pills{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}
  .fm-pill{flex:0 0 auto;border:1px solid #D1D5DB;background:#fff;color:#374151;border-radius:999px;padding:8px 14px;min-height:40px;font:700 13px 'DM Sans',sans-serif;cursor:pointer;white-space:nowrap}
  .fm-pill.on{background:#111827;border-color:#111827;color:#fff}
  .fm-card{background:#fff;border:1px solid #D9DEE7;border-radius:14px;overflow:hidden}
  .fm-ph{display:flex;align-items:center;gap:8px;padding:12px 14px;border-bottom:1px solid #EEF0F4;font-size:15px;font-weight:800}
  .fm-ph .pb{color:#fff;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:800}
  .fm-ph .r{margin-left:auto;font-size:12.5px;font-weight:600;color:#4B5563}
  .fm-ph .r .f{color:#047857;font-weight:800}.fm-ph .r .f.z{color:#B91C1C}
  .fm-free{padding:12px 14px 14px;background:#F0FDF4;border-bottom:1px solid #BBF7D0}
  .fm-free.z{background:#FEF2F2;border-bottom-color:#FECACA}
  .fm-free .t{font-size:13px;font-weight:800;color:#065F46}
  .fm-free.z .t{color:#991B1B}
  .fm-free .s{font-size:12.5px;color:#7F1D1D;margin-top:2px}
  .fm-free .l{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
  .fm-av{display:inline-flex;align-items:center;gap:6px;border:1px solid #86EFAC;border-radius:10px;padding:8px 12px;min-height:44px;font-size:14.5px;font-weight:800;color:#065F46;background:#fff}
  .fm-av small{font-size:12px;font-weight:700;color:#16A34A}
  .fm-pg{padding:10px 14px 12px;border-bottom:1px solid #EEF0F4}
  .fm-pg.ov{background:#FEF2F2}
  .fm-pg .t{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:700}
  .fm-pg .t i{width:8px;height:8px;border-radius:999px;flex:0 0 auto}
  .fm-pg .t .tag{margin-left:auto;background:#DC2626;color:#fff;border-radius:6px;padding:1px 7px;font-size:11.5px;font-weight:800}
  .fm-b{display:flex;align-items:center;gap:10px;margin-top:8px;min-height:36px}
  .fm-b .nm{font-size:14.5px;font-weight:700;width:100px;flex:0 0 auto;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fm-b .bar{flex:1;height:8px;border-radius:4px;background:#EEF0F4;overflow:hidden}
  .fm-b .bar i{display:block;height:100%}
  .fm-b .n{font-size:14px;font-weight:800;width:64px;text-align:right;flex:0 0 auto;font-variant-numeric:tabular-nums}
  .fm-b .n small{color:#9CA3AF;font-weight:600;font-size:12px}
  .fm-note{padding:10px 14px 12px;font-size:12.5px;color:#6B7280;border-top:1px solid #EEF0F4}
  .fm-g{display:grid;grid-template-columns:88px repeat(7,minmax(0,1fr));gap:3px;align-items:stretch}
  .fm-gh{text-align:center;font-size:10px;font-weight:700;color:#6B7280;padding:4px 0}
  .fm-gh b{display:block;font-size:14px;color:#111827}
  .fm-gh.t b{color:#1D4ED8}
  .fm-gp{grid-column:1 / span 8;display:flex;align-items:center;gap:8px;padding:10px 4px 4px;font-weight:800;font-size:14px}
  .fm-gp .pb{color:#fff;border-radius:6px;padding:2px 6px;font-size:11px}
  .fm-gf{font-size:12.5px;font-weight:800;color:#065F46;padding:6px 4px;display:flex;align-items:center}
  .fm-gfc{border-radius:7px;min-height:32px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:#fff;background:#16A34A}
  .fm-gfc.z{background:#FEE2E2;color:#B91C1C}
  .fm-gb{font-size:13px;font-weight:700;padding:6px 0 6px 4px;display:flex;flex-direction:column;justify-content:center;line-height:1.15;min-width:0}
  .fm-gb span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fm-gb small{font-size:10.5px;color:#9CA3AF;font-weight:600}
  .fm-gc{border-radius:7px;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:9.5px;font-weight:800;letter-spacing:-.02em;border:1px solid transparent;overflow:hidden;white-space:nowrap}
  .fm-gc span{font-size:10.5px;font-weight:700}
  .fm-sep{grid-column:1 / span 8;height:1px;background:#EEF0F4;margin:4px 0}
  .fm-lg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px;font-size:12px;color:#374151;padding:12px 14px}
  .fm-ro{font-size:12px;color:#6B7280;text-align:center;padding:2px 8px}
  /* §fcMob2 · หัวเว้นที่ให้ปุ่มลอยของแอป · Today อยู่ท้ายแถวสัปดาห์ · ท้ายหน้าเว้นให้ป้ายแจ้งเตือนมุมล่างซ้ายของแอป */
  .fm-hd{padding-right:118px;min-height:44px}
  .fm-hd .br b{font-size:17px}
  .fm-wk{gap:8px}
  .fm-wk .rg{flex:1;text-align:center;white-space:nowrap}
  .fm-wk .fm-tdy{width:auto;height:42px;border-radius:10px;padding:0 12px;font-size:13px;background:#1F8A5B;color:#fff}
  .fm-body{padding-bottom:110px}
  /* ══ §fcMock (2026-10-13) · "ยังไม่เหมือน Mockup" · ชั้นนี้ทำให้หน้าตาตรงกับ mockup ที่อนุมัติ ══════
     ฟอนต์ IBM Plex Sans Thai (โหลดอยู่แล้วในหน้า) · ตัวเลข DM Mono · ตัวหนังสือ 12.5–14px แทน 9.5–11px
     พื้นขาว เส้นเทา แทนโทนครีม · ชิปเต็มความกว้างช่อง ชื่อซ้าย ตัวเลขขวา แถบใต้ (เฉพาะ 7 วัน)
     ลบทั้งก้อนนี้ = กลับไปหน้าตาเดิม */
  #view-fleetcal{font-family:'IBM Plex Sans Thai','DM Sans',sans-serif;padding:16px 24px 24px}
  #view-fleetcal .fm{font-family:'IBM Plex Sans Thai','DM Sans',sans-serif}
  .fc-top{margin:0 0 12px}
  .fc-top .d{font-size:32px;font-weight:700;font-family:'DM Mono',monospace}
  .fc-top .wk{font-size:15px;font-weight:700}
  .fc-top .w{font-size:11px;font-family:'DM Mono',monospace;color:#B9C4E0}
  .fc-arw{width:38px;height:38px;border-radius:999px;font-size:16px;background:rgba(255,255,255,.12);border:0;color:#fff}
  .fc-tb{background:#1F8A5B;font-size:13.5px;padding:8px 16px;min-height:38px}
  .fc-brand i{font-size:10px;letter-spacing:.3em;color:#B9C4E0;font-family:'DM Mono',monospace}
  .fc-brand b{font-size:21px;font-weight:700;letter-spacing:.22em}
  .fc-chip{height:34px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:600;background:rgba(255,255,255,.14);border:0;color:#fff}
  .fc-chip b{font-family:'DM Mono',monospace;font-weight:700}
  .fc-chip.g{background:#D1FAE5;color:#065F46}
  .fc-chip.r{background:#FEE2E2;color:#991B1B}
  .fc-chip.o{background:#FEF3C7;color:#78350F}
  .fc-seg{background:transparent;border:0;padding:0;gap:6px}
  .fc-seg button{background:rgba(255,255,255,.12);border-radius:999px;padding:8px 15px;font-size:13.5px;font-weight:600;color:#fff;min-height:38px}
  .fc-seg button.on{background:#fff;color:#16265C;font-weight:700}
  .fc-piers{margin:0 0 16px;gap:8px}
  .fc-pp{font-size:13.5px;font-weight:600;padding:8px 15px;min-height:38px;border-radius:999px;color:#fff;background:rgba(255,255,255,.12);border:0}
  .fc-pp.on{background:#fff;color:#16265C;font-weight:700}
  .fc-card{border:1px solid #D9DEE7;border-radius:12px;box-shadow:none;padding:0;background:#fff}
  .fc-ch2{margin:0;padding:12px 16px;border-bottom:1px solid #D9DEE7;background:#F5F6F8;font-size:12.5px;font-weight:700;letter-spacing:.02em;color:#374151;text-transform:none}
  .fc-ch2 .pill{background:#fff;border:1px solid #D9DEE7;color:#111827;font-family:'DM Mono',monospace;font-size:12px;padding:3px 10px}
  .fc-ch2 .lg{font-size:12.5px;color:#4B5563;gap:16px;font-weight:500}
  .fc-ch2 .lg .ro{color:#6B7280}
  .fc-lgb{width:22px;height:5px}
  .fc-wrap{margin:0}
  .fc-mt{font-size:14px;--lcw:230px}
  .fc-mt th,.fc-mt td{border-bottom:1px solid #EEF0F4}
  .fc-mt .fc-mh{padding:10px 8px;border-bottom:1px solid #D9DEE7;color:#111827}
  .fc-mt .fc-mh .wd{font-family:'DM Mono',monospace;font-size:11px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:#6B7280}
  .fc-mt .fc-mh .dn{display:block;width:auto;height:auto;border-radius:0;font-family:'DM Mono',monospace;font-size:22px;font-weight:600;color:#111827;line-height:1.15;margin-top:2px}
  .fc-mt .fc-mh .sm{display:block;font-size:11.5px;font-weight:500;color:#6B7280;margin-top:2px;white-space:nowrap}
  .fc-mt .fc-mh .rg{display:block;font-size:12px;font-weight:500;color:#6B7280;margin-top:4px;text-transform:none;letter-spacing:0;font-family:'IBM Plex Sans Thai',sans-serif}
  .fc-mt .fc-mh.sticky{padding-left:14px}
  .fc-mt .fc-mh.today{background:#EEF4FF;box-shadow:inset 0 -3px 0 #2563EB}
  .fc-mt .fc-mh.today .dn{background:none;color:#1D4ED8}
  .fc-mt .fc-mh.today .wd{color:#1D4ED8}
  .fc-mt tr.fc-mg th{background:#F3F4F6;color:#111827;font-size:14px;font-weight:700;padding:10px 14px;border-top:1px solid #D9DEE7;border-bottom:1px solid #D9DEE7}
  .fc-mt tr.fc-mg td{background:#F3F4F6;font-family:'IBM Plex Sans Thai',sans-serif;font-size:12.5px;color:#374151;border-top:1px solid #D9DEE7;border-bottom:1px solid #D9DEE7;padding:10px 6px}
  .fc-mgc .ff{font-weight:700}
  .fc-mgc .fo b,.fc-mgc .fo{font-weight:500}
  .fc-pb{width:auto;height:auto;padding:2px 6px;border-radius:6px;font-size:11px;font-family:'DM Mono',monospace;font-weight:700}
  .fc-mt th.fc-rn{padding:10px 14px;font-size:14px;font-weight:500;color:#111827}
  .fc-mt th.fc-rn .in{gap:8px}
  .fc-mt th.fc-rn .in i{width:8px;height:8px}
  .fc-mt tr.fr th.fc-rn{font-size:14px}
  .fc-mt tr.fc-dorm th.fc-rn{background:#FAFAFA;color:#6B7280;font-size:13px}
  .fc-mt th.fc-rn .in em{font-family:'DM Mono',monospace;font-size:12px;color:#6B7280}
  .fc-mx{padding:6px;text-align:left;border-left:1px solid #F3F4F6}
  .fc-mx.has,.fc-mx.no{background:#fff}
  .fc-mx.td{background:#F5F9FF}
  .fc-mx.hasf.td,.fc-mx.nof.td{background:#E7F8EE}
  .fc-mx .zero,.fc-mx.nof .zero{display:block;padding:4px 2px;font-size:12px;font-weight:600}
  /* สกินของแอปใส่ letter-spacing ให้ th · ชื่อโปรแกรมเลยห่างจนอ่านเป็นคำยาก */
  .fc-mt th.fc-rn,.fc-mt tr.fc-mg th,.fc-mt th.fc-rn .nm{letter-spacing:0}
  .fc-mt.w .fc-bc .nm{min-width:0}
  .fc-mt.w .fc-bc b{font-size:12px}
  .fc-mt td.dormc{background:#FAFAFA;padding:8px 10px}
  .fc-mt td.dormc span{font-size:12px;padding:2px 8px;border:1px dashed #D1D5DB;color:#6B7280;border-radius:6px;margin:2px 6px 2px 0}
  /* ชิป · มุมมอง 7 วัน · เต็มช่อง ชื่อซ้าย เลขขวา แถบใต้ (ตรงกับ mockup) */
  .fc-mt.w .fc-bc{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;column-gap:6px;
    width:100%;margin:0 0 5px;padding:5px 8px 6px;border-radius:8px;text-align:left}
  .fc-mt.w .fc-bc .nm{font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis}
  .fc-mt.w .fc-bc b{font-family:'DM Mono',monospace;font-size:12.5px;font-weight:600}
  .fc-mt.w .fc-bc u{grid-column:1 / span 2;height:4px;margin-top:4px}
  .fc-mt.w .fc-bc.out{display:inline-flex;width:auto;margin:0 5px 5px 0;padding:2px 8px;border-radius:6px;gap:5px}
  .fc-mt.w .fc-bc.out .nm{font-size:12px}
  .fc-mt.w .fc-bc.out b{font-size:11px;font-weight:500;color:#16A34A}
  /* 14 วัน · ช่องแคบ · ชิปเล็กแต่ตัวหนังสืออ่านได้ */
  .fc-mt:not(.w) .fc-bc{font-size:11px;padding:4px 6px 5px}
  .fc-mt:not(.w) .fc-bc b{font-family:'DM Mono',monospace;font-size:11px}
  .fc-cal,.fc-wh{font-family:'IBM Plex Sans Thai',sans-serif}
  @media (max-width:820px){ #view-fleetcal{padding:10px} }
</style>`;
// ═══════════════════════════════════════════════════════════════════════
// §fleetCal · ปฏิทินกองเรือ · อ่านอย่างเดียว · แก้เรือยังทำที่ Boat Operation
//
// §fcMatrix · หน้านี้ตอบคำถามเดียว: "วันนั้น ท่านี้ โปรแกรมนี้ มีเรือลำไหนวิ่ง
// และเหลือลำไหนว่าง" · แถวจึงเป็น ท่า → โปรแกรม ไม่ใช่รายลำ
// (ตั้งแถวเป็นลำจะตอบไม่ได้ ต้องไล่อ่านทั้งคอลัมน์เองว่าใครอยู่โปรแกรมเดียวกัน)
//
// ที่มาของข้อมูล — ไม่มีกฎใหม่สักข้อ ทุกตัวยืมของเดิม:
//   · ลำอยู่ท่าไหน   → getBoatCurrentPier(b, ds) ตัวเดียวกับหน้า Boat Status
//   · ลำพร้อมไหม     → getCurStatus(b, ds)
//   · วันนั้นวิ่งอะไร → TRIPS[ds][boatId] ตัวเดียวกับ Boat Operation
//   · โปรแกรมอยู่ท่าไหน → route.pier
//   · คนบนลำ         → bkBoatPaxOnBoat / bkBoatIdsOn (ตัวที่ Boat Operation ใช้)
//
// ⚠ §fcPax · "คนบนลำ" ไม่เท่ากับ "ที่นั่งที่ถูกใช้จากพูลขาย" ที่ Dashboard โชว์
//   17 ก.ย. Artemis = คนบนลำ 49 · getAllotment('r10') = ที่นั่งถูกใช้ 47
//   ต่างกันเพราะคนละคำถามคนละชั้น — ตัวหลังเป็นระดับ "เส้นทาง" ไม่ใช่ระดับ "ลำ"
//   และไม่นับใบเหมาลำเข้าพูล · หน้านี้ถามระดับลำ จึงต้องใช้คนบนลำ
//   ป้ายบนหน้าจอเลยเขียนว่า "คนบนลำ / ที่รับได้" ให้ชัด ไม่ใช่ "ที่นั่งที่ขายได้"
// ═══════════════════════════════════════════════════════════════════════
var _fc = { mode:'m7', from:null, ym:null, pier:'all' };   /* §fcMock · ค่าเริ่ม 7 วันตาม mockup */
var FC_PIER=[['tublamu','TL','Tub Lamu','#0F6E56','#E1F5EE'],
             ['panwa','VP','Visit Panwa','#185FA5','#E6F1FB'],
             ['ranong','RN','Ranong','#BA7517','#FAEEDA'],
             ['shop','SHOP','In Shop','#854F0B','#F6EFE3'],
             ['other','—','Other','#5F5E5A','#F1EFE8']];
function fcToday_(){ return (typeof TODAY_STR!=='undefined')?TODAY_STR:fcYMD(new Date()); }
/* ห้ามใช้ toISOString().slice(0,10) — UTC ถอยกลับไปวันก่อนหน้าที่ +07:00 */
function fcYMD(d){ return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); }
function fcAddDays(ymd,n){ var d=new Date(ymd+'T00:00:00'); d.setDate(d.getDate()+(+n||0)); return fcYMD(d); }
function fcInit(){
  var t=fcToday_();
  if(!_fc.ym) _fc.ym=t.slice(0,7);
  if(!_fc.from) _fc.from=t;
}
function fcNDays(){ return _fc.mode==='m7'?7:14; }
window.fcSetMode=function(m){
  var t=fcToday_();
  _fc.mode=m;
  if(m!=='mo') _fc.from=t;
  else _fc.ym=t.slice(0,7);
  renderFleetCal();
};
/* ‹ › เลื่อนทีละ "ช่วงที่กำลังดู" · โหมดเดือนเลื่อนทีละเดือน */
window.fcShift=function(delta){
  if(_fc.mode==='mo'){
    var y=+_fc.ym.slice(0,4), m=+_fc.ym.slice(5,7)-1, d=new Date(y,m+(+delta||0),1);
    _fc.ym=d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2);
  } else _fc.from=fcAddDays(_fc.from, (+delta||0)*fcNDays());
  renderFleetCal();
};
window.fcToday=function(){ fcSetMode(_fc.mode); };
/* §fcPier · กรองท่า · 'all' = ทุกท่า · เลือกท่าไหนก็เหลือเฉพาะกลุ่มนั้น
   รวมถึงตัวเลขบนแถบหัวด้วย ไม่งั้นหัวบอกเลขทั้งฝูงแต่ตารางโชว์ท่าเดียว อ่านขัดกัน
   In Shop ไม่ผูกกับท่าไหน จึงโผล่เฉพาะตอนดู 'All piers' */
window.fcSetPier=function(p){ if(typeof laPierScoped==='function' && laPierScoped()) return; _fc.pier=p||'all'; renderFleetCal(); };   /* §pierScope */
function fcPierOn(pk){ return _fc.pier==='all' || _fc.pier===pk; }
/* คลิกวัน → open in Boat Operation ของวันนั้น · หน้านี้ไม่แก้อะไรเอง */
function fcOpenDay(ds){
  if(typeof _bop2!=='undefined'){
    _bop2.selDate=ds;
    _bop2.anchor=(_bop2.viewMode==='week')
      ? (function(){ var t=new Date(ds), dow=t.getDay(); return addDays(t, dow===0?-6:1-dow); })()
      : new Date(+ds.slice(0,4), +ds.slice(5,7)-1, 1);
  }
  var el=document.querySelector('[data-view="operation"]');
  if(el && typeof nav==='function') nav(el);
}
/* §fcPax · คนบนลำ ต่อวัน ต่อลำ · กวาดใบจองรอบเดียวแล้วเก็บเป็นตาราง
   ถ้าเรียก bkBoatLoadOther ทีละช่อง = 14 วัน × 20 ลำ × ใบจองทั้งระบบ
   ราวล้านรอบต่อการวาดหนึ่งครั้ง · ตัวนี้กวาดใบจองรอบเดียว ได้ผลชุดเดียวกัน */
function fcLoadMap(dates){
  var want={}, out={};
  dates.forEach(function(d){ want[d]=1; out[d]={}; });
  var BK=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]);
  var CXL=['cancelled','rejected','cancelled_weather'];
  if(typeof bkBoatIdsOn!=='function' || typeof bkBoatPaxOnBoat!=='function') return out;
  BK.forEach(function(b){
    if(!b || CXL.indexOf(b.status)>=0) return;
    var seen={};
    (b.trips||[]).forEach(function(t){
      var d=t&&t.date;
      /* ใบเดียวมีได้หลายทริปในวันเดียว · bkBoatPaxOnBoat รวมทุกทริปของวันนั้นให้แล้ว
         ถ้าวนซ้ำจะนับซ้ำ */
      if(!d||!want[d]||seen[d]) return; seen[d]=1;
      bkBoatIdsOn(b,d).forEach(function(id){
        var n=bkBoatPaxOnBoat(b,d,id)||0;
        if(n) out[d][id]=(out[d][id]||0)+n;
      });
    });
  });
  return out;
}
/* สภาพของลำหนึ่งในวันหนึ่ง · จำผลไว้ต่อการวาดหนึ่งครั้ง */
function fcCell(b, ds, load, memo){
  var key=b.id+'|'+ds;
  if(memo[key]) return memo[key];
  var pier=(typeof getBoatCurrentPier==='function')?getBoatCurrentPier(b, ds):(b.pier||'other');
  var st=(typeof getCurStatus==='function')?getCurStatus(b, ds):{s:'available'};
  var c={pier:pier, s:st.s};
  /* §fcCap (2026-11-16) · owner "ตัวเลข Cap ของ Alu2 ต้องเปลี่ยนไหม" · Aluminous2 57/44 ทั้งที่ตั้งช่วงที่นั่ง 57 ตั้งแต่ 15 พ.ย.
     ปฏิทินเรืออ่าน b.cap ตรง ๆ · ใช้ที่นั่งของวันนั้น (ปรับเฉพาะวัน › ช่วงที่นั่ง › ค่าตั้งต้น) ตัวเดียวกับหน้าจอง */
  c.cap=(typeof boatCapFor==='function')?boatCapFor(b.id, ds):(+b.cap||0);
  if(st.s!=='available'){ c.k='off'; return memo[key]=c; }
  var op=(typeof TRIPS!=='undefined' && TRIPS[ds]) ? TRIPS[ds][b.id] : null;
  if(op && op.route){
    var r=(typeof ROUTES!=='undefined'?ROUTES:[]).find(function(x){return x.id===op.route;})||{id:op.route,name:op.route};
    c.k='run'; c.rid=r.id; c.rpier=r.pier||pier; c.color=r.color||'#94a3b8';
    c.routeFull=r.name||r.id;
    c.route=(typeof _calName==='function')?_calName(r):c.routeFull;
    /* §fcChr (2026-10-31) · "Romeo เป็นไพรเวท ทำไมไปอยู่ปกติ" · a charter booking assigned to its boat through
       ops.boatId (no trip.charterBoatId) never flips TRIPS to type 'charter' · baCharterBoatMapMemo already knows
       it is a charter (same source getAllotment uses) → use it here too */
    var _chBk = null; try{ if(typeof baCharterBoatMapMemo==='function') _chBk = baCharterBoatMapMemo(ds).get(b.id) || null; }catch(_){ }
    c.chr=!!(op.charterBookingId || op.type==='charter' || _chBk);
    c.pax=(load[ds]&&load[ds][b.id])||0;
    if(c.chr){
      try{ var bk=(SB_BOOKINGS||[]).find(function(z){ return z.id===(op.charterBookingId||_chBk); });
           var a=bk&&bk.agentId&&typeof sbGetAgent==='function'?sbGetAgent(bk.agentId):null;
           c.ag=a?(a.code||a.name||''):((bk&&(bk.voucherRef||bk.code))||''); }catch(_){ c.ag=''; }
    }
    return memo[key]=c;
  }
  c.k='free'; return memo[key]=c;
}
function fcBoats(){ return (typeof BOATS!=='undefined'?BOATS:[]).filter(function(b){ return b && !b.retired; }); }
/* ตัวย่อโปรแกรมสำหรับช่องแคบ · อักษรแรกของคำที่มีความหมาย สูงสุด 3 ตัว */
var FC_SKIP={by:1,the:1,and:1,island:1,islands:1,speedboat:1,catamaran:1,trip:1,day:1};
var _fcAb={};
function fcAbbr(name){
  if(_fcAb[name]) return _fcAb[name];
  var w=String(name||'').replace(/[+\-·]/g,' ').split(/\s+/).filter(function(x){ return x && !FC_SKIP[x.toLowerCase()]; });
  var a=w.map(function(x){ return x[0]; }).join('').toUpperCase().slice(0,3);
  if(!a) a=String(name||'?').slice(0,3).toUpperCase();
  return _fcAb[name]=a;
}
/* §fcLoad · สีตามระดับความเต็ม · ใช้ร่วมกันทั้ง matrix / เดือน / มือถือ */
function fcFill(p){ return p>100?'#DC2626':p>=90?'#EA580C':p>=50?'#D97706':p>0?'#0891B2':'#CBD5E1'; }
function fcInk(p){ return p>100?'#B91C1C':p>=90?'#C2410C':p>=50?'#92400E':p>0?'#0E7490':'#9CA3AF'; }
function fcPct(pax,cap){ return cap?Math.round((pax||0)/cap*100):0; }
function fcCap(b,c){ return (c && c.cap!=null) ? (+c.cap||0) : (+((b&&b.cap)||0)); }   /* §fcCap */
function fcIsOver(b,c){ var k=fcCap(b,c); return !!(c && c.k==='run' && k>0 && (c.pax||0)>k); }
function fcChip(b,c,mode){
  var e=(typeof escapeHTML==='function')?escapeHTML:function(x){return String(x||'');};
  var col=(typeof getBoatColor==='function')?getBoatColor(b.id):{bg:'#F1F5F1',text:'#6B7785'};
  var cap=fcCap(b,c), dot='<i style="background:'+col.text+'"></i>';
  if(mode==='free') return '<span class="fc-bc out" title="'+e(b.name)+' · free at pier · '+cap+' seats">'
    +'<span class="nm">'+dot+e(b.name)+'</span><b>'+cap+'</b></span>';
  var pax=c.pax||0, pct=fcPct(pax,cap), held=c.chr&&!pax, over=pax>cap&&cap>0;
  var cls=held?' h':over?' ov':(!pax?' z':'');
  return '<span class="fc-bc'+cls+'" title="'+e(b.name)+' · '
    +(c.chr?('Charter'+(c.ag?(' · '+e(c.ag)):'')):e(c.routeFull))
    +(held?' · boat held (outbound / return on different days)':(' · '+pax+' pax on board of '+cap+(over?(' · '+(pax-cap)+' over'):'')))+'">'
    +'<span class="nm">'+dot+e(b.name)+'</span><b style="color:'+(held?'#6D28D9':fcInk(pct))+'">'+(held?'Held':(pax+'/'+cap))+'</b>'
    +'<u><s style="width:'+(held?100:Math.max(pax?6:100,Math.min(100,pct)))+'%;background:'
    +(held?'repeating-linear-gradient(135deg,#7C3AED,#7C3AED 3px,#C4B5FD 3px,#C4B5FD 6px)':fcFill(pct))+'"></s></u></span>';
}
/* ── MATRIX · ท่า → โปรแกรม × วัน ─────────────────────────────────────── */
function fcMatrixHtml(){
  var e=(typeof escapeHTML==='function')?escapeHTML:function(x){return String(x||'');};
  var WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  var n=fcNDays(), wide=(n<=7), TODAY=fcToday_();
  var days=[], i; for(i=0;i<n;i++) days.push(fcAddDays(_fc.from,i));
  var boats=fcBoats(), load=fcLoadMap(days), memo={};
  var C={}; days.forEach(function(ds){ C[ds]={}; boats.forEach(function(b){ C[ds][b.id]=fcCell(b,ds,load,memo); }); });
  /* โปรแกรมที่ "วิ่งจริงในช่วงนี้" เท่านั้น · ทะเบียนมี 57 เส้นทาง ขึ้นหมดคือ 57 แถวเปล่า */
  var prog={}, liveBy={}, dormBy={};
  days.forEach(function(ds){ boats.forEach(function(b){ var c=C[ds][b.id];
    if(c.k==='run'){ var pk=c.rpier||c.pier; prog[pk]=prog[pk]||{};
      prog[pk][c.chr?'__chr':c.rid]=c.chr?{name:'Charter',color:'#6B289A',chr:true}
                                         :{name:c.routeFull,short:c.route,color:c.color}; }
    else if(c.k==='free') liveBy[c.pier]=1; }); });
  boats.forEach(function(b){
    var off=days.every(function(ds){ return C[ds][b.id].k==='off'; });
    if(off){ var pk=C[days[0]][b.id].pier||b.pier||'other'; (dormBy[pk]=dormBy[pk]||[]).push(b); }
  });
  var cols='<colgroup><col class="lc">'+days.map(function(){return '<col class="dc">';}).join('')+'</colgroup>';
  var MOS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var dl=new Date(days[days.length-1]+'T00:00:00'), df=new Date(days[0]+'T00:00:00');
  var head='<tr><th class="fc-mh sticky"><span class="wd">Pier · Program</span>'
      +'<span class="rg">'+df.getDate()+' → '+dl.getDate()+' '+MOS[dl.getMonth()]+'</span></th>'
    +days.map(function(ds){ var dt=new Date(ds+'T00:00:00'), t=(ds===TODAY), nb=0, px=0;
      boats.forEach(function(b){ var c=C[ds][b.id]; if(c.k==='run' && fcPierOn(c.rpier||c.pier)){ nb++; px+=(c.pax||0); } });
      return '<th class="fc-mh'+(t?' today':'')+'" onclick="fcOpenDay(\''+ds+'\')" title="'+ds+' · open in Boat Operation">'
        +'<span class="wd">'+WD[dt.getDay()]+'</span><span class="dn">'+dt.getDate()+'</span>'
        +'<span class="sm">'+nb+' boat'+(nb===1?'':'s')+(wide?(' · '+px+' pax'):'')+'</span></th>'; }).join('')+'</tr>';
  var body='';
  FC_PIER.forEach(function(p){
    var pk=p[0], progs=prog[pk]||{}, dorm=dormBy[pk]||[];
    /* §fcOrd · แถวโปรแกรมเรียงตามลำดับของหน้า Program Config (กติกาเดียวกับ §routeOrd)
       ของเดิมเรียงตาม "เรือลำไหนถูกวนเจอก่อน" · ลำดับจึงสลับไปมาตามช่วงวันที่เปิดดู
       Charter ไม่ใช่โปรแกรมในทะเบียน อยู่ท้ายท่าเหมือนเดิม */
    var keys=Object.keys(progs).sort(function(a,b){
      if(a==='__chr'||b==='__chr') return a===b?0:(a==='__chr'?1:-1);
      return (typeof laRouteOrdCmp==='function') ? laRouteOrdCmp(a,b) : 0; });
    if(!fcPierOn(pk)) return;
    if(!keys.length && !liveBy[pk] && !dorm.length) return;
    body+='<tr class="fc-mg"><th class="sticky" style="--pc:'+p[3]+';--pbg:'+p[4]+'">'
      +'<span class="in"><span class="fc-pb" style="background:'+p[3]+'">'+p[1]+'</span>'+p[2]+'</span></th>'
      +days.map(function(ds){ var run=0,free=0;
        boats.forEach(function(b){ var c=C[ds][b.id];
          if(c.k==='run' && (c.rpier||c.pier)===pk) run++;
          else if(c.k==='free' && c.pier===pk) free++; });
        /* §freeFirst · ว่างขึ้นก่อน */
        return '<td class="fc-mgc">'+((run||free)?('<span class="ff'+(free?'':' z')+'">'+free+' free</span><span class="fo">· '+run+' out</span>'):'')+'</td>'; }).join('')+'</tr>';
    /* §freeFirst (2026-10-13) · "User อยากเห็นเรือว่างก่อน ของแต่ละท่า" · แถวเรือว่างย้ายจากท้ายท่าขึ้นมาแถวแรก */
    if(liveBy[pk]) body+='<tr class="fc-pr fr"><th class="sticky fc-rn"><span class="in">'
      +'<i class="dot"></i><span class="nm">Free at pier</span></span></th>'
      +days.map(function(ds){ var out=[];
        boats.forEach(function(b){ var c=C[ds][b.id]; if(c.k==='free'&&c.pier===pk) out.push(fcChip(b,c,'free')); });
        return '<td class="fc-mx '+(out.length?'hasf':'nof')+(ds===TODAY?' td':'')+'">'
          +(out.length?out.join(''):'<span class="zero">No free boat</span>')+'</td>'; }).join('')+'</tr>';
    keys.forEach(function(rid){ var pr=progs[rid];
      body+='<tr class="fc-pr"><th class="sticky fc-rn"><span class="in">'
        +'<i style="background:'+pr.color+'"></i>'
        +(pr.chr ? '<span class="nm">&#9875; Charter</span>'
            : ('<span class="nm'+(wide?'':' sh')+'" title="'+e(pr.name)+'"><span class="fl">'+e(pr.name)+'</span>'
               +(wide?'':('<span class="ab">'+e(fcAbbr(pr.name))+'</span>'))+'</span>'))+'</span></th>'
        +days.map(function(ds){ var out=[];
          boats.forEach(function(b){ var c=C[ds][b.id];
            if(c.k!=='run' || (c.rpier||c.pier)!==pk) return;
            if(rid==='__chr' ? !c.chr : (c.chr||c.rid!==rid)) return;
            out.push(fcChip(b,c)); });
          return '<td class="fc-mx '+(out.length?'has':'no')+(ds===TODAY?' td':'')+'">'+out.join('')+'</td>'; }).join('')+'</tr>';
    });
    /* ลำที่ไม่พร้อมทั้งช่วง ยุบเป็นแถวเดียว · แยกแถวละลำได้ลายทางเปล่า 13 แถวกินครึ่งจอ */
    if(dorm.length) body+='<tr class="fc-dorm"><th class="sticky fc-rn"><span class="in">'
      +'<i class="x"></i><span class="nm">Out of service</span><em>'+dorm.length+'</em></span></th>'
      +'<td class="fc-mx dormc" colspan="'+days.length+'">'
      +dorm.map(function(b){ return '<span title="capacity '+(b.cap||0)+'">'+e(b.name)+'</span>'; }).join('')+'</td></tr>';
  });
  return '<div class="fc-wrap"><table class="fc-mt'+(wide?' w':'')+'" style="--dayw:'+(wide?132:92)+'px;--nd:'+n+'">'
    +cols+'<thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>';
}
/* ── ปฏิทินเดือน · ในช่องเรียง ท่า → โปรแกรม → ลำ ───────────────────── */
function fcMonthHtml(){
  var e=(typeof escapeHTML==='function')?escapeHTML:function(x){return String(x||'');};
  var TODAY=fcToday_();
  var y=+_fc.ym.slice(0,4), m=+_fc.ym.slice(5,7)-1;
  var last=new Date(y,m+1,0).getDate(), lead=(new Date(y,m,1).getDay()+6)%7;
  var days=[], i; for(i=1;i<=last;i++) days.push(_fc.ym+'-'+('0'+i).slice(-2));
  var boats=fcBoats(), load=fcLoadMap(days), memo={};
  var cells=''; for(i=0;i<lead;i++) cells+='<div class="fc-c out"></div>';
  days.forEach(function(ds){
    var dn=+ds.slice(8), isT=(ds===TODAY), isP=(ds<TODAY);
    var g={}; FC_PIER.forEach(function(p){ g[p[0]]={run:[],free:[],off:[]}; });
    var nRun=0,nFree=0;
    boats.forEach(function(b){ var c=fcCell(b,ds,load,memo);
      (g[c.pier]||g.other)[c.k].push({b:b,c:c});
      if(!fcPierOn(c.pier)) return;
      if(c.k==='run')nRun++; else if(c.k==='free')nFree++; });
    var h='<div class="fc-c'+(isT?' today':'')+(isP?' past':'')+'" onclick="fcOpenDay(\''+ds+'\')" '
      +'title="'+ds+' · open in Boat Operation">'
      +'<div class="fc-ch"><span class="dn">'+dn+'</span>'
      +'<span class="k run">'+nRun+'</span><span class="k free'+(nFree?'':' z')+'">'+nFree+'</span></div>';
    if(typeof bookingV2IsWeatherClosed==='function'){
      (typeof ROUTES!=='undefined'?ROUTES:[]).forEach(function(r){ if(r.active===false) return;
        try{ if(bookingV2IsWeatherClosed(r.id, ds))
          h+='<div class="fc-wx">&#9928; Closed · '+e((typeof _calName==='function')?_calName(r):(r.name||r.id))+'</div>'; }catch(_){} });
    }
    var quiet=[];
    FC_PIER.forEach(function(p){
      if(p[0]==='shop'||p[0]==='other') return;
      if(!fcPierOn(p[0])) return;
      var x=g[p[0]];
      if(!x.run.length && !x.free.length){ if(x.off.length) quiet.push(p[1]); return; }
      h+='<div class="fc-pg"><div class="fc-pgh"><span class="fc-pb" style="background:'+p[3]+'">'+p[1]+'</span>'
        +'<span class="fc-pgn">free '+x.free.length+' · out '+x.run.length+'</span></div>';
      /* §freeFirst · เรือว่างก่อน */
      h+='<div class="fc-rl fr"><span class="rn"><i class="dot"></i>Free</span><span class="bs">'
        +(x.free.length?x.free.map(function(o){ return fcChip(o.b,o.c,'free'); }).join('')
                       :'<span class="none">&mdash; none</span>')+'</span></div>';
      var byR={}; x.run.forEach(function(o){ var k=o.c.chr?'__chr':o.c.rid; (byR[k]=byR[k]||[]).push(o); });
      Object.keys(byR).forEach(function(k){ var arr=byR[k], c0=arr[0].c;
        h+='<div class="fc-rl"><span class="rn"><i style="background:'+(k==='__chr'?'#6B289A':c0.color)+'"></i>'
          +(k==='__chr'?('&#9875; Charter'+(c0.ag?(' · <em>'+e(c0.ag)+'</em>'):'')):e(c0.routeFull))+'</span>'
          +'<span class="bs">'+arr.map(function(o){ return fcChip(o.b,o.c); }).join('')+'</span></div>'; });
      h+='</div>';
    });
    if(quiet.length) h+='<div class="fc-quiet">'+quiet.join(' · ')+' &mdash; no boats ready</div>';
    cells+=h+'</div>';
  });
  return '<div class="fc-calw"><div class="fc-cal">'
    +['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(function(w){ return '<div class="fc-wh">'+w+'</div>'; }).join('')
    +cells+'</div></div>';
}
/* ══ §fcMob (2026-10-13) · Fleet Calendar บนโทรศัพท์ ══════════════════════════════════
   ที่มา · เจ้าของ "ขอดูว่าถ้าไปอยู่ในโทรศัพท์จะเป็นอย่างไร" → mockup → "ลงแอปจริง"
   สองมุมมอง · By day = เลือกวันจากแถบ 7 วัน แล้วไล่ดูทีละท่า (เรือว่างก่อน → โปรแกรม → ลำ)
              By boat = ตารางลำ × 7 วัน แยกตามท่าที่ลำอยู่วันแรก · แถว Free ขึ้นก่อน ลำที่ว่างขึ้นก่อน
   ข้อมูลทุกช่องมาจาก fcCell / fcLoadMap ตัวเดียวกับจอคอม · ไม่มีกติกาใหม่ */
var FC_MOB_BP=700;
function fcIsMobile(){ try{ return (window.innerWidth||1200)<=FC_MOB_BP; }catch(_){ return false; } }
(function(){ try{
  var was=null, t=null;
  window.addEventListener('resize', function(){
    clearTimeout(t); t=setTimeout(function(){
      var now=fcIsMobile(); if(was===null){ was=now; return; }
      if(now!==was){ was=now; var v=document.getElementById('view-fleetcal');
        if(v && v.offsetParent!==null && typeof renderFleetCal==='function') renderFleetCal(); }
    }, 180); });
}catch(_){} })();
window.fcMobMode=function(m){ _fc.mob=(m==='boat')?'boat':'day'; renderFleetCal(); };
window.fcMobDay=function(ds){ _fc.sel=ds; renderFleetCal(); };
window.fcMobShift=function(d){ _fc.mfrom=fcAddDays(_fc.mfrom||fcToday_(), (+d||0)*7);
  _fc.sel=_fc.mfrom; renderFleetCal(); };
window.fcMobToday=function(){ _fc.mfrom=fcToday_(); _fc.sel=_fc.mfrom; renderFleetCal(); };
function fcMobileHtml(){
  var e=(typeof escapeHTML==='function')?escapeHTML:function(x){return String(x||'');};
  var TODAY=fcToday_();
  if(!_fc.mob) _fc.mob='day';
  if(!_fc.mfrom) _fc.mfrom=TODAY;
  var days=[], i; for(i=0;i<7;i++) days.push(fcAddDays(_fc.mfrom,i));
  if(!_fc.sel || days.indexOf(_fc.sel)<0) _fc.sel=days[0];
  var boats=fcBoats(), load=fcLoadMap(days), memo={};
  var C={}; days.forEach(function(ds){ C[ds]={}; boats.forEach(function(b){ C[ds][b.id]=fcCell(b,ds,load,memo); }); });
  var WD=['SUN','MON','TUE','WED','THU','FRI','SAT'], MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var piers=FC_PIER.filter(function(p){ return p[0]!=='shop' && p[0]!=='other'; });
  var pierOf=function(c){ return (c.k==='run')?(c.rpier||c.pier):c.pier; };
  var freeOn=function(ds){ var n=0; boats.forEach(function(b){ var c=C[ds][b.id]; if(c.k==='free' && fcPierOn(c.pier)) n++; }); return n; };
  var d0=new Date(days[0]+'T00:00:00'), d6=new Date(days[6]+'T00:00:00');
  var rng=d0.getDate()+(d0.getMonth()!==d6.getMonth()?(' '+MO[d0.getMonth()]):'')+' – '+d6.getDate()+' '+MO[d6.getMonth()]+' '+d6.getFullYear();
  var h='<div class="fm"><div class="fm-top">'
    /* §fcMob2 (2026-10-13) · ภาพจากโทรศัพท์จริง · ปุ่ม ☰ / … ของแถบบนแอปลอยทับมุมขวา ปุ่ม Today หายไปใต้มัน
       ย้าย Today ลงไปแถวสัปดาห์ · หัวเว้นขวาให้ปุ่มของแอป · LOVE ANDAMAN มีบนแถบแอปอยู่แล้ว ไม่ต้องซ้ำ */
    +'<div class="fm-hd"><span class="br"><b>FLEET CALENDAR</b></span></div>'
    +'<div class="fm-seg"><button class="'+(_fc.mob==='day'?'on':'')+'" onclick="fcMobMode(\'day\')">By day</button>'
      +'<button class="'+(_fc.mob==='boat'?'on':'')+'" onclick="fcMobMode(\'boat\')">By boat</button></div>'
    +'<div class="fm-wk"><button aria-label="Previous week" onclick="fcMobShift(-1)">&lsaquo;</button><span class="rg">'+rng+'</span>'
      +'<button aria-label="Next week" onclick="fcMobShift(1)">&rsaquo;</button>'
      +'<button class="fm-btn fm-tdy" onclick="fcMobToday()">Today</button></div>';
  if(_fc.mob==='day'){
    h+='<div class="fm-days">'+days.map(function(ds){ var dt=new Date(ds+'T00:00:00'), f=freeOn(ds);
      return '<button class="fm-day'+(ds===_fc.sel?' on':'')+(ds===TODAY?' t':'')+'" onclick="fcMobDay(\''+ds+'\')">'
        +'<span class="w">'+WD[dt.getDay()]+'</span><span class="d">'+dt.getDate()+'</span>'
        +'<span class="n'+(f?'':' z')+'">'+f+' free</span></button>'; }).join('')+'</div>';
  }
  h+='</div><div class="fm-body">';
  h+='<div class="fm-pills">'+(((typeof laPierScoped==='function')&&laPierScoped())?'':'<button class="fm-pill'+(_fc.pier==='all'?' on':'')+'" onclick="fcSetPier(\'all\')">All piers</button>')   /* §pierScope */
    +FC_PIER.filter(function(p){ return p[0]!=='other'; }).map(function(p){
      return '<button class="fm-pill'+(_fc.pier===p[0]?' on':'')+'" onclick="fcSetPier(\''+p[0]+'\')">'+e(p[2])+'</button>'; }).join('')+'</div>';

  if(_fc.mob==='day'){
    var ds=_fc.sel, nRun=0, nPax=0, nOver=0, nFree=freeOn(ds);
    boats.forEach(function(b){ var c=C[ds][b.id]; if(c.k!=='run' || !fcPierOn(pierOf(c))) return;
      nRun++; nPax+=(c.pax||0); if(fcIsOver(b,c)) nOver++; });
    h+='<div class="fm-tiles"><div class="fm-tile g"><div class="k">Free boats</div><div class="v">'+nFree+'</div></div>'
      +'<div class="fm-tile"><div class="k">Running</div><div class="v">'+nRun+' <small>· '+nPax+' pax</small></div></div>'
      +'<div class="fm-tile'+(nOver?' r':'')+'"><div class="k">Overbooked</div><div class="v">'+nOver+'</div></div></div>';
    piers.forEach(function(p){
      var pk=p[0]; if(!fcPierOn(pk)) return;
      var free=[], run=[], off=[];
      boats.forEach(function(b){ var c=C[ds][b.id];
        if(c.k==='run' && pierOf(c)===pk) run.push({b:b,c:c});
        else if(c.k==='free' && c.pier===pk) free.push({b:b,c:c});
        else if(c.k==='off' && c.pier===pk) off.push(b); });
      if(!free.length && !run.length && !off.length) return;
      h+='<section class="fm-card"><div class="fm-ph"><span class="pb" style="background:'+p[3]+'">'+p[1]+'</span>'+e(p[2])
        +'<span class="r"><span class="f'+(free.length?'':' z')+'">'+free.length+' free</span> · '+run.length+' out</span></div>';
      h+='<div class="fm-free'+(free.length?'':' z')+'"><div class="t">Free at pier'+(free.length?'':' · none')+'</div>'
        +(free.length?('<div class="l">'+free.map(function(o){ return '<span class="fm-av">'+e(o.b.name)+' <small>'+fcCap(o.b,o.c)+' seats</small></span>'; }).join('')+'</div>')
                     :'<div class="s">Every boat here is assigned or unavailable on this day</div>')+'</div>';
      var byR={}, order=[];
      run.forEach(function(o){ var k=o.c.chr?'__chr':o.c.rid; if(!byR[k]){ byR[k]=[]; order.push(k); } byR[k].push(o); });
      order.sort(function(a,b){ if(a==='__chr'||b==='__chr') return a===b?0:(a==='__chr'?1:-1);
        return (typeof laRouteOrdCmp==='function')?laRouteOrdCmp(a,b):0; });
      order.forEach(function(k){ var arr=byR[k], c0=arr[0].c, ov=arr.reduce(function(s2,o){ return s2+Math.max(0,(o.c.pax||0)-fcCap(o.b,o.c)); },0);
        h+='<div class="fm-pg'+(ov?' ov':'')+'"><div class="t"><i style="background:'+(k==='__chr'?'#7C3AED':c0.color)+'"></i>'
          +(k==='__chr'?'Charter':e(c0.routeFull))+(ov?('<span class="tag">+'+ov+' over</span>'):'')+'</div>'
          +arr.map(function(o){ var cap=fcCap(o.b,o.c), pax=o.c.pax||0, held=o.c.chr&&!pax, pct=fcPct(pax,cap);
            return '<div class="fm-b"><span class="nm">'+e(o.b.name)+'</span><span class="bar"><i style="width:'
              +(held?100:Math.max(pax?6:100,Math.min(100,pct)))+'%;background:'+(held?'#7C3AED':(o.c.chr?'#7C3AED':fcFill(pct)))+'"></i></span>'
              +'<span class="n" style="color:'+(held||o.c.chr?'#6D28D9':fcInk(pct))+'">'+(held?'Held':(pax+'<small>/'+cap+'</small>'))+'</span></div>'; }).join('')
          +'</div>'; });
      if(off.length) h+='<div class="fm-note">Out of service '+off.length+' · '+off.map(function(b){ return e(b.name); }).join(' · ')+'</div>';
      h+='</section>';
    });
    if(fcPierOn('shop')){ var shop=boats.filter(function(b){ return C[ds][b.id].pier==='shop'; });
      if(shop.length) h+='<section class="fm-card"><div class="fm-ph"><span class="pb" style="background:#854F0B">SHOP</span>In shop'
        +'<span class="r">'+shop.length+'</span></div><div class="fm-note" style="border-top:0">'+shop.map(function(b){ return e(b.name); }).join(' · ')+'</div></section>'; }
  } else {
    var cell=function(b,c){
      if(c.k==='free') return '<div class="fm-gc" style="background:#DCFCE7;border-color:#4ADE80;color:#065F46" title="Free at pier">FREE</div>';
      if(c.k==='off') return '<div class="fm-gc" style="background:#F3F4F6;border:1px dashed #9CA3AF;color:#6B7280" title="Unavailable">SHOP</div>';
      var cap=fcCap(b,c), pax=c.pax||0, held=c.chr&&!pax, pct=fcPct(pax,cap);
      var bg='#F8FAFC', bd='#E5E7EB', fg='#6B7280';
      if(c.chr){ bg='#F5F3FF'; bd='#C4B5FD'; fg='#6D28D9'; }
      else if(pax>cap&&cap){ bg='#FEE2E2'; bd='#FCA5A5'; fg='#B91C1C'; }
      else if(pct>=90){ bg='#FFEDD5'; bd='#FDBA74'; fg='#C2410C'; }
      else if(pct>=50){ bg='#FEF3C7'; bd='#FCD34D'; fg='#92400E'; }
      else if(pax>0){ bg='#ECFEFF'; bd='#A5F3FC'; fg='#0E7490'; }
      var code=rcode(c);
      return '<div class="fm-gc" style="background:'+bg+';border-color:'+bd+';color:'+fg+'" title="'+e(c.chr?'Charter':c.routeFull)+' · '+(held?'held':(pax+'/'+cap))+'">'
        +e(code)+'<span>'+(held?'held':pax)+'</span></div>';
    };
    /* รหัสโปรแกรมในช่องแคบ · ตัวอักษรท่า + ลำดับใน Program Config (T1 T2 … V1 …) · ไม่ซ้ำกันแน่นอน
       ตัวย่อจากชื่อ (fcAbbr) ชนกัน · "Similan … Speedboat" กับ "… Catamaran" ได้ "S" ทั้งคู่ */
    var RC={};
    FC_PIER.forEach(function(p){ var L=String(p[1]||'?').charAt(0), n=0;
      (typeof ROUTES!=='undefined'?ROUTES:[]).filter(function(r){ return r && r.pier===p[0]; })
        .sort(function(a,b){ return (typeof laRouteOrdCmp==='function')?laRouteOrdCmp(a,b):0; })
        .forEach(function(r){ RC[r.id]=L+(++n); }); });
    var rcode=function(c){ return c.chr?'CH':(RC[c.rid]||fcAbbr(c.routeFull||'')); };
    var codes={};
    h+='<div class="fm-card" style="padding:8px 8px 10px"><div class="fm-g"><div class="fm-gh" style="text-align:left;padding-left:4px">'+rng.replace(/ \d{4}$/,'')+'</div>'
      +days.map(function(ds){ var dt=new Date(ds+'T00:00:00'); return '<div class="fm-gh'+(ds===TODAY?' t':'')+'">'+WD[dt.getDay()]+'<b>'+dt.getDate()+'</b></div>'; }).join('');
    var dormAll=[];
    piers.concat([['shop','SHOP','In shop','#854F0B']]).forEach(function(p){
      var pk=p[0]; if(!fcPierOn(pk)) return;
      var list=boats.filter(function(b){ return C[days[0]][b.id].pier===pk; });
      var dorm=list.filter(function(b){ return days.every(function(ds){ return C[ds][b.id].k==='off'; }); });
      list=list.filter(function(b){ return dorm.indexOf(b)<0; });
      dorm.forEach(function(b){ dormAll.push(b); });
      if(!list.length) return;
      var rank=function(b){ var c=C[days[0]][b.id]; return c.k==='free'?0:c.k==='run'?1:2; };
      list.sort(function(a,b){ return (rank(a)-rank(b)) || String(a.name).localeCompare(String(b.name)); });
      h+='<div class="fm-gp"><span class="pb" style="background:'+p[3]+'">'+p[1]+'</span>'+e(p[2])+'</div>';
      if(pk!=='shop') h+='<div class="fm-gf">Free</div>'+days.map(function(ds){ var n=0;
          boats.forEach(function(b){ var c=C[ds][b.id]; if(c.k==='free' && c.pier===pk) n++; });
          return '<div class="fm-gfc'+(n?'':' z')+'">'+n+'</div>'; }).join('');
      list.forEach(function(b){
        h+='<div class="fm-gb"><span>'+e(b.name)+'</span><small>'+(b.cap||0)+' seats</small></div>'
          +days.map(function(ds){ var c=C[ds][b.id]; if(c.k==='run') codes[rcode(c)]=c.chr?'Charter':(c.routeFull||''); return cell(b,c); }).join('');
      });
      h+='<div class="fm-sep"></div>';
    });
    h+='</div>'+(dormAll.length?('<div style="font-size:12px;color:#6B7280;padding:6px 4px 0">Out of service all week · '+dormAll.map(function(b){ return e(b.name); }).join(' · ')+'</div>'):'')+'</div>';
    var ks=Object.keys(codes).sort(function(a,b){ var x=a.replace(/\d+$/,''), y=b.replace(/\d+$/,'');
      return x===y ? ((+a.slice(x.length)||0)-(+b.slice(y.length)||0)) : (x==='CH'?1:y==='CH'?-1:x.localeCompare(y)); });
    if(ks.length) h+='<div class="fm-card fm-lg">'+ks.map(function(k){ return '<span><b>'+e(k)+'</b> '+e(codes[k])+'</span>'; }).join('')+'</div>';
  }
  h+='<div class="fm-ro">Read-only · assign boats in Boat Operation</div></div></div>';
  return h;
}
function renderFleetCal(){
  if(typeof laMyPier==='function' && laMyPier()) _fc.pier=laMyPier();   /* §pierScope · ล็อกท่า */
  fcInit();
  var host=document.getElementById('fc-host'); if(!host) return;
  var TODAY=fcToday_(), boats=fcBoats();
  var load=fcLoadMap([TODAY]), memo={};
  /* §fcMob · จอโทรศัพท์ใช้มุมมองของตัวเอง (By day / By boat) · ตาราง 14 คอลัมน์อ่านไม่ได้ในจอ 390 */
  if(fcIsMobile()){ host.innerHTML=FC_CSS+fcMobileHtml(); return; }
  var nRun=0,nFree=0,nOff=0,nOver=0;
  boats.forEach(function(b){ var c=fcCell(b,TODAY,load,memo);
    if(!fcPierOn(c.pier)) return;
    if(c.k==='run'){ nRun++; if(fcIsOver(b,c)) nOver++; } else if(c.k==='free')nFree++; else nOff++; });
  var MO=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
  var WDL=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var isMo=(_fc.mode==='mo');
  var adt=new Date((isMo?(_fc.ym+'-01'):_fc.from)+'T00:00:00');
  var rangeLbl=isMo?(MO[adt.getMonth()]+' '+adt.getFullYear()):(_fc.from+' → +'+(fcNDays()-1));
  var tdt=new Date(TODAY+'T00:00:00');
  host.innerHTML=''+FC_CSS
  +'<div class="fc-top"><div class="fc-tl">'
    +'<button class="fc-arw" onclick="fcShift(-1)" title="Previous period">&lsaquo;</button>'
    +'<span class="d">'+tdt.getDate()+'</span>'
    +'<span><b class="wk">'+WDL[tdt.getDay()]+'</b><span class="w">'+MO[tdt.getMonth()].slice(0,3)+' '+tdt.getFullYear()+'</span></span>'
    +'<button class="fc-arw" onclick="fcShift(1)" title="Next period">&rsaquo;</button>'
    +'<button class="fc-tb" onclick="fcToday()">Today</button></div>'
    +'<span class="fc-brand"><i>LOVE ANDAMAN</i><b>FLEET CALENDAR</b></span>'
    +'<div class="fc-tr"><span class="fc-chip g">Free at pier <b>'+nFree+'</b></span>'
    +'<span class="fc-chip">Running <b>'+nRun+'</b></span>'
    +'<span class="fc-chip r">Unavailable <b>'+nOff+'</b></span>'
    +(nOver?'<span class="fc-chip o">Overbooked <b>'+nOver+'</b></span>':'')
    +'<span class="fc-seg">'
      +'<button class="'+(_fc.mode==='m7'?'on':'')+'" onclick="fcSetMode(\'m7\')">7 days</button>'
      +'<button class="'+(_fc.mode==='m14'?'on':'')+'" onclick="fcSetMode(\'m14\')">14 days</button>'
      +'<button class="'+(isMo?'on':'')+'" onclick="fcSetMode(\'mo\')">Month</button>'
    +'</span></div>'
  +'</div>'
  +'<div class="fc-piers">'
    +'<span class="fc-pp'+(_fc.pier==='all'?' on':'')+'" onclick="fcSetPier(\'all\')">All piers</span>'
    +FC_PIER.filter(function(p){ return p[0]!=='other'; }).map(function(p){
        return '<span class="fc-pp'+(_fc.pier===p[0]?' on':'')+'" onclick="fcSetPier(\''+p[0]+'\')">'
          +'<i style="background:'+p[3]+'"></i>'+p[2]+'</span>'; }).join('')
  +'</div>'
  +'<div class="fc-card">'
    +'<div class="fc-ch2">'+(isMo?'Month view':('Matrix · '+fcNDays()+' days'))
      +'<span class="pill">'+rangeLbl+'</span>'
      +'<span class="lg">'
        +(isMo?'<span>each cell: pier → free boats → program → boat</span>':'')
        +'<span><i class="fc-lgb" style="background:#CBD5E1"></i>no bookings</span>'
        +'<span><i class="fc-lgb" style="background:#0891B2"></i>under 50%</span>'
        +'<span><i class="fc-lgb" style="background:#D97706"></i>50–89%</span>'
        +'<span><i class="fc-lgb" style="background:#EA580C"></i>90%+</span>'
        +'<span><i class="fc-lgb" style="background:#DC2626"></i>overbooked</span>'
        +'<span><i class="fc-lgb" style="background:#7C3AED"></i>charter</span>'
        +'<span>numbers = pax on board / capacity</span>'
        +'<span class="ro">read-only · assign boats in <b>Boat Operation</b></span>'
      +'</span></div>'
    +(isMo?fcMonthHtml():fcMatrixHtml())
  +'</div>';
}

// Fleet status for a date · returns { assigned:[], available:[], unavailable:[] }
function bop2FleetStatus(dateStr){
  const out = { assigned: [], available: [], unavailable: [] };
  if(typeof BOATS === 'undefined') return out;
  BOATS.forEach(b => {
    if(b.retired) return;
    if(_bop2.pier !== 'all' && getBoatCurrentPier(b, dateStr) !== _bop2.pier) return;   // §boatPierDate
    /* §boatEff · อ่านสด · เรือที่ยังมีใบงานค้างจะไม่หลุดเข้ามาให้เลือก
       แม้ตารางสถานะจะถูกตั้งเป็น available ไว้ก็ตาม */
    const _cs = boatEffStatus(b, dateStr);
    const st = _cs.s;
    if(st !== 'available'){
      // Enrich reason with active project info if any
      /* §chWin · เรือเช่านอกช่วง · บอกให้ตรงว่า "ไม่ได้เช่าวันนี้"
         ไม่ใช่ "unavailable" เฉย ๆ ซึ่งอ่านเหมือนเรือเสีย */
      let reason = _cs.noCharter ? 'ไม่ได้เช่าวันนี้' : (st === 'fixing' ? 'Fixing' : st);
      if(_cs.noCharter){ out.unavailable.push({ boat:b, reason }); return; }
      /* §boatWhy · ต้องอ่านออกว่า "ต้องไปปิดใบไหน เรือถึงจะกลับมา"
         ของเดิมใบซ่อมไม่โชว์เลขเลย · เรือลำหนึ่งมีใบค้าง 10 ใบ ขึ้นแค่ "Fixing"
         คนเลยไปแก้ตารางสถานะแทน ซึ่งเป็นชั้นที่ใบงานทับอยู่ · วนไม่จบ */
      const _blk = (typeof boatJobBlock === 'function') ? boatJobBlock(b.id, dateStr) : { jobs: [] };
      const _mjNos = (_blk.jobs || []).filter(j => j && j.kind === 'mj').map(j => j.no).filter(Boolean);
      let _overdue = false;
      /* §boatLogWins · ของเดิมหยิบโปรเจกต์ใบไหนก็ได้ที่ยังเปิดอยู่มาขึ้นเป็นเหตุผล
         ทั้งที่ใบนั้นอาจไม่ใช่ตัวที่กันเรืออยู่จริง · ให้ตรงกับชั้นที่กันจริงเท่านั้น */
      const _prjNos = (_blk.jobs || []).filter(j => j && j.kind === 'prj').map(j => j.no).filter(Boolean);
      if(_prjNos.length && typeof FL_PROJECTS!=='undefined' && FL_PROJECTS){
        const proj = FL_PROJECTS.find(p=>p.boatId===b.id && _prjNos.indexOf(p.no)>=0);
        if(proj){
          const tag = proj.status==='on_hold' ? '[HOLD]' : '[PROJ]';
          const kind = proj.type==='drydock'?'Drydock':proj.type==='overhaul'?'Overhaul':'Project';
          /* actualTo ก่อน planTo · ถ้ามีวันจบจริงแล้วให้ใช้ตัวนั้น */
          const _end = proj.actualTo || proj.planTo || '';
          let _tail = _end ? (' → ' + _end) : ' · Open';
          if(_end && _end < dateStr){
            /* §boatWhy · ใบเลยกำหนดแล้วแต่ยังไม่ถูกปิด · ยังกันเรือไว้เหมือนเดิม
               ปล่อยเองเพราะวันในแผนผ่านไป = เสี่ยงส่งแขกลงเรือที่ยังอยู่ในอู่
               แต่ต้องบอกว่าเลยมากี่วัน คนจะได้รู้ว่าทางแก้คือไปปิดใบ */
            const _n = Math.round((new Date(dateStr) - new Date(_end)) / 86400000);
            _tail += ' · เลยกำหนด ' + _n + ' วัน · ใบยังไม่ปิด';
            _overdue = true;
          }
          reason = tag + ' ' + proj.no + ' · ' + kind + _tail;
        }
      }
      if(_mjNos.length){
        reason += ' · ซ่อม ' + _mjNos.slice(0,3).join(', ')
                + (_mjNos.length > 3 ? (' +อีก ' + (_mjNos.length - 3) + ' ใบ') : '');
      }
      out.unavailable.push({ boat:b, reason, overdue:_overdue, jobNos:_mjNos });
      return;
    }
    const op = TRIPS[dateStr]?.[b.id];
    if(op && op.route){
      const route = ROUTES.find(r => r.id === op.route);
      const seats = getSeatsConsumed(op.route, dateStr);
      const isCharter = !!op.charterBookingId || op.type === 'charter';
      out.assigned.push({ boat:b, route, type: op.type, charterBookingId: op.charterBookingId, seats, capacity: bop2Cap(b, dateStr), isCharter });
    } else {
      /* §ovnHold · เรือที่ถูกเหมาไปค้างเกาะและยังไม่กลับ · วันระหว่างทางไม่มี trip
         ถ้าไม่กันตรงนี้ ลำนั้นขึ้นในรายการ "ว่าง" ให้จ่ายงานอื่นทับได้
         ทั้งที่เรือยังจอดอยู่ที่เกาะ · ตัวช่วยอยู่ใน 08-app.js (grep §ovnHold) */
      const _ovH = (typeof bkOvnHoldOn === 'function') ? bkOvnHoldOn(b.id, dateStr) : null;
      if(_ovH){
        out.unavailable.push({ boat:b, reason:'เหมาลำค้างเกาะ · กลับ ' + _ovH.to, ovnHold:_ovH });
        return;
      }
      out.available.push({ boat:b });
    }
  });
  return out;
}

// ─── Boat color palette · stable per-boat color for dots + name pills ───
const BOP2_BOAT_PALETTE = [
  '#1B6BC9','#1D9E75','#7F77DD','#D77033','#0F6E56','#A05A1A',
  '#B05285','#6B289A','#3C7AB3','#168F6C','#5A8F1F','#C97A2D',
  '#4E5A9C','#1F8AB3','#7E1FA0','#386641','#9C4221','#0E7490'
];
function bop2BoatColor(boatId){
  if(!boatId) return '#999';
  let h = 0;
  for(let i=0; i<boatId.length; i++) h = (h * 31 + boatId.charCodeAt(i)) & 0x7fffffff;
  return BOP2_BOAT_PALETTE[h % BOP2_BOAT_PALETTE.length];
}

// ─── Scan route×date for slots that have pax but no boat assigned ───
/* ══ §bopSwap (2026-11-09) · owner "เรือไอรีน่าไปถึงเกาะแล้วตัวเรือมีปัญหา ต้องส่งเรือใหม่ไปเปลี่ยน ·
   Zeus ไปสุรินทร์มีปัญหา ต้องส่ง Achilles ไปเปลี่ยน · ต้องบันทึกและแก้ไขเหตุการณ์แบบนี้ยังไง เพราะกระทบหลายส่วน"
   ของเดิมมีแต่ Replace / Unassign ซึ่งเขียนทับเหมือนเรือใหม่วิ่งมาตั้งแต่เช้า ประวัติว่าเรือเดิมออกไปแล้วเสียหายไป
   ตอนนี้: ทริปเดียวมีสองลำ
     TRIPS[d][เรือเดิม].swap = { id, to, t1, t2, place, cause, engine, mode:'all'|'part', moved:{bkId:pax}, stay:{bkId:pax}, by, note, at, logId }
     TRIPS[d][เรือกู้]      = { route, type:'rescue', rescueFor:เรือเดิม, prev:<งานเดิมของเรือกู้วันนั้น หรือ null> }
     booking ทุกใบบนเรือเดิม · ops(วันนั้น).swapEv = { id, from, to, pax:<ที่ย้าย> }   (ธงไว้ดูตอนร้องเรียน/ชดเชย · ไม่แตะ boatId)
   เรือกู้ไม่นับเป็นที่นั่ง (getAssignedBoatsForRouteDate ข้าม type rescue) · เรือเดิมตั้งเป็น "ซ่อม" ตั้งแต่วันถัดไป (ถ้าติ๊ก)
   ยกเลิกบันทึกได้ (ผิด/กดพลาด) · คืนงานเดิมของเรือกู้ ลบธง และลบแถวสถานะที่บันทึกนี้เพิ่ม */
const BOP2_SW_CAUSE=['เครื่องยนต์','ตัวเรือ','ทริม / ไฮดรอลิก','ใบพัด / เพลา','ระบบไฟฟ้า','น้ำมัน / เชื้อเพลิง','อื่นๆ'];
function bop2SwE(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
function bop2SwBoat(id){ return (typeof BOATS!=='undefined'?BOATS:[]).find(x=>x && x.id===id) || null; }
function bop2SwName(id){ const b=bop2SwBoat(id); return (b && b.name) || id || '-'; }
/* เหตุการณ์ของช่องนั้น · [{from, op, ev}] */
function bop2SwapOn(routeId, d){
  const day=(typeof TRIPS!=='undefined' && TRIPS[d]) || {};
  return Object.keys(day).filter(bid=>day[bid] && day[bid].route===routeId && day[bid].swap).map(bid=>({ from:bid, op:day[bid], ev:day[bid].swap }));
}
function bop2SwCanRecord(d){ if(!d || d>TODAY_STR) return false; let x=TODAY_STR; for(let i=0;i<7;i++) x=fmt(addDays(new Date(x+'T12:00:00'),-1)); return d>=x; }
function bop2SwRef(b){ return (b && (b.voucherRef||b.code||b.id)) || '-'; }
function bop2SwAgent(b){ const a=(typeof sbGetAgent==='function' && b && b.agentId) ? sbGetAgent(b.agentId) : null; return a ? (a.name||a.code||a.id) : ((b && b.b2cChannel) || 'B2C'); }
/* บุคกิ้งบนเรือเดิมวันนั้น · ใบที่จัดลงลำนี้ + ใบของเส้นทางนี้ที่ยังไม่ได้จัดลำ */
function bop2SwBookings(d, routeId, fromId){
  const out=[];
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(b=>{
    if(!b || ['cancelled','rejected','cancelled_weather'].includes(b.status)) return;
    if(typeof bkHasTripOn==='function' && !bkHasTripOn(b, d)) return;
    const onRoute=(b.trips||[]).filter(t=>t && t.date===d && t.routeId===routeId);
    let pax=(typeof bkBoatPaxOnBoat==='function') ? bkBoatPaxOnBoat(b, d, fromId) : 0;
    if(!pax && onRoute.length && typeof bkBoatIdsOn==='function' && !bkBoatIdsOn(b, d).length)
      pax=onRoute.reduce((n,t)=>n+((typeof bookingV2PaxAllTot==='function') ? bookingV2PaxAllTot(t.pax||{}) : 0), 0);
    if(pax>0) out.push({ b:b, pax:pax });
  });
  return out.sort((a,z)=>z.pax-a.pax);
}
/* งานของเรือแต่ละลำวันนั้น (ไว้ขึ้นในตัวเลือกเรือกู้) */
function bop2SwJob(id, d, routeId){
  const op=(TRIPS[d]||{})[id]; const b=bop2SwBoat(id);
  if(op && (op.type==='charter' || op.charterBookingId || (typeof opLocked==='function' && opLocked(op)))) return { block:true, txt:'เหมาลำ / ล็อคทั้งลำ' };
  if(op && op.type==='rescue') return { block:true, txt:'เป็นเรือกู้อยู่แล้ว' };
  if(op && op.swap) return { block:true, txt:'เพิ่งเสียกลางทาง' };
  if(op && op.route===routeId) return { block:false, txt:'อยู่รอบนี้อยู่แล้ว', same:true };
  if(op){ const r=(ROUTES||[]).find(x=>x && x.id===op.route); const ab=(typeof baAssignedBookings==='function') ? baAssignedBookings(d, id) : {count:0,pax:0};
    return { block:false, busy:true, route:op.route, txt:'จัดไว้ '+((r&&r.name)||op.route)+(ab.pax?(' ('+ab.pax+' pax)'):''), pax:ab.pax }; }
  if(b && typeof getCurStatus==='function' && getCurStatus(b, d).s!=='available') return { block:false, warn:true, txt:'สถานะไม่พร้อม' };
  return { block:false, free:true, txt:'ว่าง' };
}
function bop2SwClose(){ const m=document.getElementById('bop2-sw-modal'); if(m) m.remove(); }
function bop2SwShell(inner, w){
  bop2SwClose(); if(typeof bop2CloseCellPopover==='function') bop2CloseCellPopover();
  const wrap=document.createElement('div'); wrap.id='bop2-sw-modal';
  wrap.style.cssText='position:fixed;inset:0;background:rgba(20,35,63,.5);z-index:100040;display:flex;align-items:center;justify-content:center;padding:16px;font-family:"DM Sans","Noto Sans Thai",sans-serif';
  wrap.innerHTML='<div style="background:#fff;border-radius:14px;width:'+(w||600)+'px;max-width:97vw;max-height:92vh;overflow:auto;box-shadow:0 18px 50px rgba(0,0,0,.28)">'+inner+'</div>';
  wrap.addEventListener('click', e=>{ if(e.target===wrap) bop2SwClose(); });
  document.body.appendChild(wrap); return wrap;
}
const BOP2_SW_L='display:block;font-size:10.5px;font-weight:800;color:#6B7785;letter-spacing:.05em;margin:10px 0 4px';
const BOP2_SW_I='display:block;width:100%;box-sizing:border-box;padding:7px 9px;font-size:12.5px;border:1px solid #D9DDE4;border-radius:8px;font-family:inherit;background:#fff';
/* ── ฟอร์มบันทึก ── */
function bop2SwapOpen(d, fromId){
  const op=(TRIPS[d]||{})[fromId]; if(!op){ alert('ไม่พบเรือลำนี้ในวันนั้น'); return; }
  if(op.swap) return bop2SwapView(d, fromId);
  if(!bop2SwCanRecord(d)){ alert('บันทึกเปลี่ยนเรือกลางทางได้เฉพาะวันนี้และย้อนหลังไม่เกิน 7 วัน'); return; }
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')) return;
  const E=bop2SwE, routeId=op.route, rt=(ROUTES||[]).find(x=>x && x.id===routeId) || {name:routeId, pier:''};
  const A=bop2SwBoat(fromId) || {name:fromId};
  const capA=(typeof boatCapFor==='function' && boatCapFor(fromId, d)) || (+A.cap||0);
  const bks=bop2SwBookings(d, routeId, fromId), tot=bks.reduce((n,x)=>n+x.pax,0);
  window._bop2Sw={ d:d, from:fromId, route:routeId, bks:bks };
  const cands=(typeof BOATS!=='undefined'?BOATS:[]).filter(b=>b && !b.retired && b.id!==fromId).map(b=>{
    const j=bop2SwJob(b.id, d, routeId), pierOk=!rt.pier || (typeof getBoatCurrentPier!=='function') || getBoatCurrentPier(b, d)===rt.pier;
    return { b:b, j:j, pierOk:pierOk, cap:(typeof boatCapFor==='function' && boatCapFor(b.id, d)) || (+b.cap||0), rank:(j.block?9:0)+(j.free?0:j.same?1:j.busy?3:5)+(pierOk?0:2) };
  }).sort((a,z)=>a.rank-z.rank || String(a.b.name).localeCompare(String(z.b.name)));
  window._bop2Sw.cands=cands; window._bop2Sw.tot=tot;
  const opts=bop2SwOpts(false);
  const rows=bks.map((x,i)=>'<tr><td style="padding:5px 4px"><input type="checkbox" data-swck="'+i+'" checked onchange="bop2SwCalc()"></td>'
      +'<td style="padding:5px 4px;font-family:\'DM Mono\',monospace;font-size:11.5px">'+E(bop2SwRef(x.b))+'</td>'
      +'<td style="padding:5px 4px;font-size:11.5px">'+E(bop2SwAgent(x.b))+'<div style="font-size:10px;color:#9B9088">'+E(x.b.customerName||'')+'</div></td>'
      +'<td style="padding:5px 4px;text-align:right">'+x.pax+'</td>'
      +'<td style="padding:5px 4px;text-align:right"><input type="number" min="0" max="'+x.pax+'" value="'+x.pax+'" data-swpx="'+i+'" oninput="bop2SwCalc()" style="width:58px;padding:3px 5px;border:1px solid #D9DDE4;border-radius:6px;text-align:right;font-family:inherit"></td></tr>').join('');
  const html='<div style="padding:16px 20px 10px;border-bottom:1px solid #EEE">'
      +'<div style="font-size:17px;font-weight:800;color:#3730A3">&#128257; เปลี่ยนเรือกลางทาง</div>'
      +'<div style="font-size:12px;color:#6B7785;margin-top:2px">'+E(rt.name)+' · '+E(typeof bop2OvfD==='function'?bop2OvfD(d):d)+' · บันทึกเหตุที่เกิดแล้ว · ไม่แตะเรือของ booking (ขาไปยังเป็นเรือเดิม)</div></div>'
    +'<div style="padding:4px 20px 14px">'
      +'<div style="display:flex;gap:10px;align-items:flex-end">'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">เรือที่มีปัญหา</span><div style="'+BOP2_SW_I+';background:#F6F5F2">'+E(A.name)+' · '+capA+' ที่ · '+tot+' pax</div></div>'
        +'<div style="font-size:20px;color:#3730A3;padding-bottom:6px">&rarr;</div>'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">เรือที่ส่งไปแทน</span><select id="bop2sw-to" style="'+BOP2_SW_I+'" onchange="bop2SwCalc()">'+opts+'</select>'
          +'<label style="display:flex;gap:5px;align-items:center;font-size:10.5px;color:#6B7785;margin-top:4px"><input type="checkbox" id="bop2sw-all" onchange="bop2SwOptsRedo()"> แสดงทุกลำ (ท่าอื่น / ไม่พร้อม)</label></div></div>'
      +'<div id="bop2sw-warn"></div>'
      +'<div style="display:flex;gap:10px">'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">เวลาที่แจ้งเสีย</span><input type="time" id="bop2sw-t1" style="'+BOP2_SW_I+'"></div>'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">เรือกู้ออกจากท่า</span><input type="time" id="bop2sw-t0" style="'+BOP2_SW_I+'"></div>'   /* §pjSwap */
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">เรือใหม่ถึง / เปลี่ยนเสร็จ</span><input type="time" id="bop2sw-t2" style="'+BOP2_SW_I+'"></div>'
        +'<div style="flex:1.4"><span style="'+BOP2_SW_L+'">จุดที่เปลี่ยน</span><input id="bop2sw-place" placeholder="เกาะ / อ่าว" style="'+BOP2_SW_I+'"></div></div>'
      +'<div style="display:flex;gap:10px">'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">สาเหตุ</span><select id="bop2sw-cause" style="'+BOP2_SW_I+'">'+BOP2_SW_CAUSE.map(c=>'<option>'+E(c)+'</option>').join('')+'</select></div>'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">เครื่อง / จุดที่มีปัญหา</span><input id="bop2sw-engine" placeholder="เช่น เครื่องซ้าย · MJ-295" style="'+BOP2_SW_I+'"></div></div>'
      +'<span style="'+BOP2_SW_L+'">ลูกค้าย้ายไปเรือใหม่</span>'
      +'<div id="bop2sw-mode" style="display:flex;border:1px solid #D9DDE4;border-radius:9px;overflow:hidden;font-size:12px;font-weight:700">'
        +'<span data-m="all" onclick="bop2SwMode(\'all\')" style="flex:1;text-align:center;padding:7px;cursor:pointer;background:#3730A3;color:#fff">ทั้งลำ</span>'
        +'<span data-m="part" onclick="bop2SwMode(\'part\')" style="flex:1;text-align:center;padding:7px;cursor:pointer">บางส่วน</span></div>'
      +(bks.length
        ? '<table style="width:100%;border-collapse:collapse;margin-top:6px;font-size:12px"><tr style="font-size:10px;color:#6B7785;text-align:left"><th></th><th>Booking</th><th>Agent · ลูกค้า</th><th style="text-align:right">pax</th><th style="text-align:right">ย้าย</th></tr>'+rows+'</table>'
        : '<div style="font-size:11.5px;color:#9B6B00;margin-top:6px">ไม่พบ booking ที่ผูกกับเรือลำนี้ / เส้นทางนี้วันนั้น · บันทึกเหตุการณ์ได้ แต่จะไม่มีใบรายชื่อขากลับ</div>')
      +'<div id="bop2sw-sum" style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-top:6px"></div>'
      +'<div style="display:flex;gap:10px">'
        +'<div style="flex:1"><span style="'+BOP2_SW_L+'">ผู้สั่งการ</span><input id="bop2sw-by" value="'+E(((window.LA_ME||{}).name)||((window.LA_ME||{}).username)||'')+'" style="'+BOP2_SW_I+'"></div>'
        +'<div style="flex:2"><span style="'+BOP2_SW_L+'">หมายเหตุ</span><input id="bop2sw-note" placeholder="เช่น ลูกค้ารอบนเกาะ ~1.5 ชม. · แจกน้ำเพิ่ม" style="'+BOP2_SW_I+'"></div></div>'
      +'<label style="display:flex;gap:7px;align-items:center;font-size:12px;margin-top:10px"><input type="checkbox" id="bop2sw-st" checked> ตั้งสถานะ '+E(A.name)+' เป็น "ซ่อม" ตั้งแต่วันถัดไป (วันที่จัดไว้จะขึ้น 🔧 เปลี่ยนเรือ)</label>'
    +'</div>'
    +'<div style="padding:12px 20px;background:#FAFAF8;border-top:1px solid #EEE;display:flex;justify-content:flex-end;gap:8px">'
      +'<button onclick="bop2SwClose()" style="padding:9px 16px;border:1px solid #D9DDE4;background:#fff;border-radius:9px;font-weight:700;font-size:12.5px;font-family:inherit;cursor:pointer">ยกเลิก</button>'
      +'<button onclick="bop2SwapSave()" style="padding:9px 16px;border:0;background:#3730A3;color:#fff;border-radius:9px;font-weight:800;font-size:12.5px;font-family:inherit;cursor:pointer">บันทึกเหตุการณ์</button></div>';
  bop2SwShell(html, 620);
  window._bop2Sw.mode='all'; bop2SwMode('all');
}
/* §bopSwapFlt · ตัวเลือกเรือกู้ */
function bop2SwOpts(all){
  const S=window._bop2Sw||{}, E=bop2SwE, C=S.cands||[], tot=+S.tot||0;
  const op=c=>'<option value="'+E(c.b.id)+'"'+(c.j.block?' disabled':'')+'>'+E(c.b.name)+' · '+c.cap+' ที่'+(tot && c.cap && c.cap<tot?' (ไม่พอ '+tot+')':'')+' · '+E(c.j.txt)+(c.pierOk?'':' · อยู่ท่าอื่น')+'</option>';
  const free=C.filter(c=>!c.j.block && c.pierOk && (c.j.free || c.j.same)).sort((a,z)=>((z.cap>=tot)-(a.cap>=tot)) || (z.cap-a.cap));   /* พอทั้งลำก่อน · ลำใหญ่ก่อน */
  const busy=C.filter(c=>!c.j.block && c.pierOk && c.j.busy).sort((a,z)=>(a.j.pax||0)-(z.j.pax||0));
  let h='<option value="">— เลือกเรือ —</option>';
  if(free.length) h+='<optgroup label="ว่าง · ท่าเดียวกัน ('+free.length+')">'+free.map(op).join('')+'</optgroup>';
  if(busy.length) h+='<optgroup label="มีงานวันนี้ · ต้องดึงจากรอบอื่น ('+busy.length+')">'+busy.map(op).join('')+'</optgroup>';
  if(all){ const rest=C.filter(c=>free.indexOf(c)<0 && busy.indexOf(c)<0);
    if(rest.length) h+='<optgroup label="ท่าอื่น / ไม่พร้อม / ใช้ไม่ได้ ('+rest.length+')">'+rest.map(op).join('')+'</optgroup>'; }
  if(!free.length && !busy.length && !all) h+='<option value="" disabled>ไม่มีเรือพร้อมที่ท่านี้ · ติ๊ก "แสดงทุกลำ"</option>';
  return h;
}
function bop2SwOptsRedo(){
  const sel=document.getElementById('bop2sw-to'), all=!!(document.getElementById('bop2sw-all')||{}).checked; if(!sel) return;
  const keep=sel.value; sel.innerHTML=bop2SwOpts(all);
  if(keep && Array.from(sel.options).some(o=>o.value===keep && !o.disabled)) sel.value=keep;
  bop2SwCalc();
}
function bop2SwMode(m){
  const S=window._bop2Sw; if(!S) return; S.mode=m;
  document.querySelectorAll('#bop2sw-mode [data-m]').forEach(el=>{ const on=el.getAttribute('data-m')===m; el.style.background=on?'#3730A3':'#fff'; el.style.color=on?'#fff':'#1A2A33'; });
  (S.bks||[]).forEach((x,i)=>{ const ck=document.querySelector('[data-swck="'+i+'"]'), px=document.querySelector('[data-swpx="'+i+'"]');
    if(m==='all'){ if(ck){ ck.checked=true; ck.disabled=true; } if(px){ px.value=x.pax; px.disabled=true; } }
    else { if(ck) ck.disabled=false; if(px) px.disabled=false; } });
  bop2SwCalc();
}
function bop2SwMoved(){
  const S=window._bop2Sw||{}, moved={}, stay={}; let nm=0, ns=0;
  (S.bks||[]).forEach((x,i)=>{
    const ck=document.querySelector('[data-swck="'+i+'"]'), px=document.querySelector('[data-swpx="'+i+'"]');
    let n=(S.mode==='all') ? x.pax : ((ck && ck.checked) ? Math.max(0, Math.min(x.pax, parseInt(px && px.value,10)||0)) : 0);
    if(n>0){ moved[x.b.id]=n; nm+=n; } if(x.pax-n>0){ stay[x.b.id]=x.pax-n; ns+=x.pax-n; }
  });
  return { moved:moved, stay:stay, nm:nm, ns:ns };
}
function bop2SwCalc(){
  const S=window._bop2Sw; if(!S) return;
  const to=(document.getElementById('bop2sw-to')||{}).value||'', M=bop2SwMoved();
  const sum=document.getElementById('bop2sw-sum');
  if(sum) sum.innerHTML='<span style="color:#3730A3">ขึ้น '+bop2SwE(to?bop2SwName(to):'เรือใหม่')+' '+M.nm+' คน</span><span style="color:#6B7785">อยู่กับ '+bop2SwE(bop2SwName(S.from))+' '+M.ns+' คน</span>';
  const w=document.getElementById('bop2sw-warn'); if(!w) return;
  let h='';
  if(to){
    const j=bop2SwJob(to, S.d, S.route), cap=(typeof boatCapFor==='function' && boatCapFor(to, S.d)) || (+((bop2SwBoat(to)||{}).cap)||0);
    if(j.busy) h+='<div style="margin-top:8px;background:#FEF6E7;border:1px solid #E8C77A;border-radius:9px;padding:7px 10px;font-size:11.5px;color:#7A4A00">&#9888; '+bop2SwE(bop2SwName(to))+' '+bop2SwE(j.txt)+' วันนี้ · ส่งไปแล้วรอบนั้นจะ<b>ไม่มีเรือ</b> → ขึ้นในการ์ด "ต้องจัดเรือ"'+(j.pax?' · booking ที่จัดลงลำนี้ยังผูกกับลำนี้ ต้องจัดใหม่เอง':'')+'</div>';
    if(j.warn) h+='<div style="margin-top:8px;background:#FEF6E7;border:1px solid #E8C77A;border-radius:9px;padding:7px 10px;font-size:11.5px;color:#7A4A00">&#9888; สถานะของ '+bop2SwE(bop2SwName(to))+' วันนั้นไม่ใช่ "พร้อม" · ตรวจอีกครั้ง</div>';
    if(cap && M.nm>cap) h+='<div style="margin-top:8px;background:#EFF0FC;border:1px solid #BEC2EE;border-radius:9px;padding:7px 10px;font-size:11.5px;color:#3730A3">ย้าย '+M.nm+' คน แต่ '+bop2SwE(bop2SwName(to))+' มี '+cap+' ที่</div>';
  }
  w.innerHTML=h;
}
/* เรือกู้ที่ถูกดึงมาจากเส้นทางนี้วันนั้น (งานเดิม prev.route) */
function bop2SwTakenFrom(routeId, d){
  const day=(typeof TRIPS!=='undefined' && TRIPS[d]) || {};
  return Object.keys(day).filter(bid=>day[bid] && day[bid].type==='rescue' && day[bid].prev && day[bid].prev.route===routeId);
}
/* ══ §bopNoBoat (2026-11-09) · รอบที่มีคนจองแต่ยังไม่ได้วางเรือเลย ไม่เคยขึ้น "ยังไม่มีเรือ"
   เพราะ getAllotment คืน seatsConsumed=0 ทันทีเมื่อเส้นทางไม่มีเรือ (ไม่แก้ที่นั่น · หน้าขายใช้ค่านั้นอยู่)
   นับคนเองเฉพาะหน้านี้ · ข้ามระนอง (owner: ทริประนองเปิด Open แล้วจัดเรือใกล้วันเดินทาง) และวันที่ผ่านแล้ว / ปิด / ยกเลิกอากาศ */
function bop2NbPax(r, d){
  if(!r || r.pier==='ranong' || bop2OvfSkip(r, d)) return 0;
  const memo=(window._bop2NbMemo=window._bop2NbMemo||{}), k=r.id+'|'+d;
  if(k in memo) return memo[k];
  return (memo[k]=(typeof getSeatsConsumed==='function') ? (+getSeatsConsumed(r.id, d)||0) : 0);
}
/* ══ §bopSwap2 · สรุปเปลี่ยนเรือกลางทางของช่วงที่ดู · ค่าเรือกู้มาจาก Trip P&L (pxTrip ของเรือกู้) */
function bop2SwList(dates){
  const out=[];
  (dates||[]).forEach(d=>{ const day=(TRIPS||{})[d]||{};
    Object.keys(day).forEach(bid=>{ const op=day[bid]; if(!op || !op.swap) return;
      const r=(ROUTES||[]).find(x=>x && x.id===op.route) || {name:op.route};
      let cost=null; try{ if(typeof pxTrip==='function'){ const t=pxTrip(d, op.swap.to); cost=(t && t.rescue) ? t.cost : null; } }catch(_){}
      const mins=(op.swap.t1 && op.swap.t2) ? (function(){ const a=op.swap.t1.split(':').map(Number), b=op.swap.t2.split(':').map(Number); const m=(b[0]*60+b[1])-(a[0]*60+a[1]); return m>=0?m:null; })() : null;
      out.push({ d:d, from:bid, to:op.swap.to, route:r.name, ev:op.swap, cost:cost, wait:mins });
    }); });
  return out;
}
function bop2SwLogOpen(){
  const E=bop2SwE, dates=bop2GetDates(), L=bop2SwList(dates);
  const byBoat={}; L.forEach(x=>{ const k=x.from; const B=byBoat[k]=byBoat[k]||{ n:0, cost:0, causes:{} }; B.n++; B.cost+=(+x.cost||0); B.causes[x.ev.cause||'-']=1; });
  const th='padding:6px;font-size:10px;font-weight:800;color:#6B7785;text-align:left;border-bottom:1px solid #EEE';
  const td='padding:6px;font-size:12px;border-bottom:1px solid #F3F1EC';
  const tot=L.reduce((a,x)=>a+(+x.cost||0),0);
  const html='<div style="padding:16px 20px 8px;border-bottom:1px solid #EEE"><div style="font-size:17px;font-weight:800;color:#3730A3">&#128257; เปลี่ยนเรือกลางทาง</div>'
      +'<div style="font-size:12px;color:#6B7785;margin-top:2px">'+E(dates[0])+' – '+E(dates[dates.length-1])+' · '+L.length+' ครั้ง · ค่าเรือกู้รวม ฿'+Math.round(tot).toLocaleString()+'</div></div>'
    +'<div style="padding:10px 20px 14px">'
      +'<div style="font-size:12.5px;font-weight:800;color:#12518F;margin:4px 0">แยกตามเรือ</div>'
      +'<table style="width:100%;border-collapse:collapse"><tr><th style="'+th+'">เรือ</th><th style="'+th+';text-align:right">ครั้ง</th><th style="'+th+'">สาเหตุ</th><th style="'+th+';text-align:right">ค่าเรือกู้</th></tr>'
      +Object.keys(byBoat).sort((a,b)=>byBoat[b].n-byBoat[a].n).map(k=>'<tr><td style="'+td+';font-weight:700">'+E(bop2SwName(k))+'</td><td style="'+td+';text-align:right">'+byBoat[k].n+'</td><td style="'+td+'">'+E(Object.keys(byBoat[k].causes).join(', '))+'</td><td style="'+td+';text-align:right">฿'+Math.round(byBoat[k].cost).toLocaleString()+'</td></tr>').join('')
      +'</table>'
      +'<div style="font-size:12.5px;font-weight:800;color:#12518F;margin:14px 0 4px">ทุกครั้ง</div>'
      +'<table style="width:100%;border-collapse:collapse"><tr><th style="'+th+'">วันที่</th><th style="'+th+'">เส้นทาง</th><th style="'+th+'">เรือ</th><th style="'+th+'">สาเหตุ</th><th style="'+th+';text-align:right">ย้าย</th><th style="'+th+';text-align:right">รอเรือ</th><th style="'+th+';text-align:right">ค่าเรือกู้</th></tr>'
      +L.map(x=>'<tr style="cursor:pointer" onclick="bop2SwapView(\''+x.d+'\',\''+x.from+'\')"><td style="'+td+';white-space:nowrap">'+E(bop2OvfD(x.d))+'</td><td style="'+td+'">'+E(x.route)+'</td><td style="'+td+';white-space:nowrap">'+E(bop2SwName(x.from))+' &rarr; <b style="color:#3730A3">'+E(bop2SwName(x.to))+'</b></td><td style="'+td+'">'+E((x.ev.cause||'')+(x.ev.engine?(' · '+x.ev.engine):''))+'</td><td style="'+td+';text-align:right">'+(+x.ev.pax||0)+'</td><td style="'+td+';text-align:right">'+(x.wait!=null?(x.wait+' นาที'):'—')+'</td><td style="'+td+';text-align:right">'+(x.cost!=null?('฿'+Math.round(x.cost).toLocaleString()):'—')+'</td></tr>').join('')
      +'</table>'
      +'<div style="font-size:10.5px;color:#9B9088;margin-top:8px">ค่าเรือกู้ = น้ำมัน + กัปตัน + เด็กเรือ (+ ค่าเช่า ถ้าเป็นเรือเช่า) ของเรือกู้ ตามหน้า Trip P&L · มีน้ำมันจริงในใบงานเรือ = ใช้ของจริง</div>'
    +'</div>'
    +'<div style="padding:12px 20px;background:#FAFAF8;border-top:1px solid #EEE;display:flex;justify-content:flex-end"><button onclick="bop2SwClose()" style="padding:9px 16px;border:0;background:#3730A3;color:#fff;border-radius:9px;font-weight:800;font-size:12px;font-family:inherit;cursor:pointer">ปิด</button></div>';
  bop2SwShell(html, 720);
}
/* §swRelease · id ของแถวสถานะ "ซ่อม" ที่บันทึกเปลี่ยนกลางทางของเรือลำนี้ตั้งไว้ */
function bop2SwRowIds(boatId){
  const out=[]; try{ Object.keys((typeof TRIPS!=='undefined'&&TRIPS)||{}).forEach(d=>{ const o=TRIPS[d] && TRIPS[d][boatId]; if(o && o.swap && o.swap.logId) out.push(o.swap.logId); }); }catch(_){}
  return out;
}
/* ปลดแถวเหล่านั้น · คืนจำนวนแถวที่ปลด · removedFrom = วันเริ่มของแถวที่ลบ (ไว้ต่อแถวพร้อมใช้ที่ถูกตัดสั้น) */
function bop2SwRelease(b, today){
  const ids=bop2SwRowIds(b && b.id); if(!ids.length || !Array.isArray(b.log)) return { n:0, removedFrom:[] };
  let n=0; const removedFrom=[];
  b.log=b.log.filter(l=>{
    if(!l || ids.indexOf(l.id)<0 || l.s!=='fixing') return true;
    if(l.to && l.to<today) return true;
    n++;
    if((l.from||'')>=today){ removedFrom.push(l.from); return false; }
    l.to=laDayBefore(today); return true;
  });
  return { n:n, removedFrom:removedFrom };
}
function bop2SwNext(d){ return fmt(addDays(new Date(d+'T12:00:00'), 1)); }
function bop2SwapSave(){
  const S=window._bop2Sw; if(!S) return;
  const g=id=>{ const e=document.getElementById(id); return e ? (e.type==='checkbox' ? e.checked : String(e.value||'').trim()) : ''; };
  const to=g('bop2sw-to'); if(!to){ alert('เลือกเรือที่ส่งไปแทน'); return; }
  const day=TRIPS[S.d]=TRIPS[S.d]||{}, opA=day[S.from]; if(!opA){ alert('ไม่พบเรือเดิมในวันนั้นแล้ว · รีเฟรชแล้วลองใหม่'); return; }
  const j=bop2SwJob(to, S.d, S.route); if(j.block){ alert(bop2SwName(to)+' ใช้ไม่ได้ · '+j.txt); return; }
  const M=bop2SwMoved();
  const ev={ id:'sw'+Date.now(), to:to, t1:g('bop2sw-t1'), t0:g('bop2sw-t0'), t2:g('bop2sw-t2'), place:g('bop2sw-place'), cause:g('bop2sw-cause'), engine:g('bop2sw-engine'),
    mode:S.mode||'all', moved:M.moved, stay:M.stay, pax:M.nm, by:g('bop2sw-by'), note:g('bop2sw-note'), at:new Date().toISOString(), logId:null };
  /* เรือกู้ · จำงานเดิมไว้คืนตอนยกเลิกบันทึก */
  const prev=day[to] ? JSON.parse(JSON.stringify(day[to])) : null;
  day[to]={ route:S.route, type:'rescue', rescueFor:S.from, booked:0, prev:prev };
  opA.swap=ev;
  /* §btSwap2 · ไม่เขียนธงลงบุคกิ้งแล้ว (ops.swapEv ไม่อยู่ใน field_mapping · หายตอนขึ้นฐาน) · หน้าอื่นอ่าน ev.moved/ev.stay จาก TRIPS
     ใบที่อยู่เรือเดิมทั้งใบ (ไม่ย้าย) ต้องอยู่ใน stay ด้วย ไม่งั้นหน้า By trip จะไม่รู้ว่าใบนั้นอยู่ลำที่เสีย */
  const nbk=0;
  /* สถานะเรือเดิม · ซ่อมตั้งแต่วันถัดไป (ถ้ายังพร้อมอยู่) */
  if(g('bop2sw-st')){
    const A=bop2SwBoat(S.from), from=bop2SwNext(S.d);
    if(A && (typeof getStoredStatus!=='function' || (getStoredStatus(A, from)||{}).s==='available')){
      A.log=A.log||[]; if(typeof autoClosePrevLog==='function') autoClosePrevLog(A, from, null);
      const row={ id:'sl'+Date.now(), s:'fixing', from:from, to:null, loc:'', note:'เสียกลางทาง '+S.d+' · '+ev.cause+(ev.engine?(' · '+ev.engine):'')+(ev.place?(' · '+ev.place):''), reason:ev.cause, swapId:ev.id };
      A.log.push(row); ev.logId=row.id; flAudMark([row.id],'c'); save('config');   /* §flAud */
    }
  }
  save('operations');
  bop2SwClose(); renderOp();
  setTimeout(()=>bop2SwapView(S.d, S.from), 50);
}
/* ── ดูเหตุการณ์ + ใบรายชื่อขากลับ ── */
function bop2SwManifest(d, fromId){
  const op=(TRIPS[d]||{})[fromId], ev=op && op.swap; if(!ev) return null;
  const by=id=>(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).find(b=>b && b.id===id);
  const L=m=>Object.keys(m||{}).map(id=>({ b:by(id), id:id, pax:m[id] })).filter(x=>x.pax>0);
  return { ev:ev, on:L(ev.moved), stay:L(ev.stay) };
}
function bop2SwListHtml(list, title, color){
  const E=bop2SwE, n=list.reduce((a,x)=>a+x.pax,0);
  return '<div style="margin-top:10px"><div style="font-size:12px;font-weight:800;color:'+color+'">'+E(title)+' · '+n+' คน</div>'
    +(list.length ? '<table style="width:100%;border-collapse:collapse;font-size:11.5px;margin-top:4px">'+list.map(x=>'<tr><td style="padding:4px;border-bottom:1px solid #F0EEE9;font-family:\'DM Mono\',monospace">'+E(x.b?bop2SwRef(x.b):x.id)+'</td><td style="padding:4px;border-bottom:1px solid #F0EEE9">'+E(x.b?bop2SwAgent(x.b):'')+'</td><td style="padding:4px;border-bottom:1px solid #F0EEE9">'+E((x.b&&x.b.customerName)||'')+'</td><td style="padding:4px;border-bottom:1px solid #F0EEE9;text-align:right;font-weight:700">'+x.pax+'</td></tr>').join('')+'</table>'
      : '<div style="font-size:11px;color:#9B9088">—</div>')
    +'</div>';
}
function bop2SwapView(d, fromId){
  const op=(TRIPS[d]||{})[fromId]; if(!op || !op.swap){ alert('ไม่พบบันทึกเปลี่ยนเรือของลำนี้'); return; }
  const E=bop2SwE, ev=op.swap, M=bop2SwManifest(d, fromId), rt=(ROUTES||[]).find(x=>x && x.id===op.route) || {name:op.route};
  const kv=(k,v)=>v?('<div style="display:flex;gap:8px;font-size:12px;padding:3px 0"><span style="width:110px;color:#6B7785;flex-shrink:0">'+k+'</span><span>'+E(v)+'</span></div>'):'';
  const html='<div style="padding:16px 20px 8px;border-bottom:1px solid #EEE"><div style="font-size:17px;font-weight:800;color:#3730A3">&#128257; '+E(bop2SwName(fromId))+' &rarr; '+E(bop2SwName(ev.to))+'</div>'
      +'<div style="font-size:12px;color:#6B7785;margin-top:2px">'+E(rt.name)+' · '+E(typeof bop2OvfD==='function'?bop2OvfD(d):d)+' · เปลี่ยนเรือกลางทาง</div></div>'
    +'<div id="bop2sw-print" style="padding:8px 20px 14px">'
      +kv('เวลา', 'แจ้งเสีย '+(ev.t1||'?')+(ev.t0?(' · เรือกู้ออก '+ev.t0):'')+(ev.t2?(' · เปลี่ยนเสร็จ '+ev.t2):''))+kv('จุดที่เปลี่ยน', ev.place)+kv('สาเหตุ', ev.cause+(ev.engine?(' · '+ev.engine):''))
      +kv('ย้ายลูกค้า', ev.mode==='part'?'บางส่วน':'ทั้งลำ')+kv('ผู้สั่งการ', ev.by)+kv('หมายเหตุ', ev.note)
      +kv('สถานะเรือเดิม', ev.logId?('ซ่อม ตั้งแต่ '+bop2SwNext(d)):'ไม่ได้เปลี่ยน')
      +'<div style="margin-top:8px;font-size:13px;font-weight:800;color:#12518F">ใบรายชื่อขากลับ</div>'
      +bop2SwListHtml(M.on, 'ขึ้น '+bop2SwName(ev.to), '#3730A3')
      +bop2SwListHtml(M.stay, 'อยู่กับ '+bop2SwName(fromId), '#6B7785')
    +'</div>'
    +'<div style="padding:12px 20px;background:#FAFAF8;border-top:1px solid #EEE;display:flex;gap:8px;flex-wrap:wrap">'
      +'<button onclick="bop2SwapUndo(\''+d+'\',\''+fromId+'\')" style="padding:9px 14px;border:1px solid #E3B7B2;background:#fff;color:#A32D2D;border-radius:9px;font-weight:700;font-size:12px;font-family:inherit;cursor:pointer">ยกเลิกบันทึกนี้</button>'
      +'<span style="flex:1"></span>'
      +'<button onclick="bop2SwPrint()" style="padding:9px 14px;border:1px solid #D9DDE4;background:#fff;border-radius:9px;font-weight:700;font-size:12px;font-family:inherit;cursor:pointer">พิมพ์ใบรายชื่อ</button>'
      +'<button onclick="bop2SwClose()" style="padding:9px 16px;border:0;background:#3730A3;color:#fff;border-radius:9px;font-weight:800;font-size:12px;font-family:inherit;cursor:pointer">ปิด</button></div>';
  bop2SwShell(html, 560);
}
function bop2SwPrint(){
  const el=document.getElementById('bop2sw-print'); if(!el) return;
  const w=window.open('', '_blank'); if(!w){ alert('เบราว์เซอร์บล็อกหน้าต่างใหม่ · อนุญาต pop-up แล้วลองอีกครั้ง'); return; }
  const t=(document.querySelector('#bop2-sw-modal div div')||{}).innerText||'';
  w.document.write('<html><head><meta charset="utf-8"><title>ใบรายชื่อขากลับ</title></head><body style="font-family:sans-serif;padding:20px"><h2 style="margin:0 0 6px">'+bop2SwE(t.split('\n')[0]||'')+'</h2>'+el.innerHTML+'</body></html>');
  w.document.close(); setTimeout(()=>{ try{ w.print(); }catch(_){} }, 300);
}
function bop2SwapUndo(d, fromId){
  const day=TRIPS[d]||{}, opA=day[fromId], ev=opA && opA.swap; if(!ev) return;
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')) return;
  if(!confirm('ยกเลิกบันทึก "'+bop2SwName(fromId)+' → '+bop2SwName(ev.to)+'" ?\n\n· '+bop2SwName(ev.to)+' กลับไปงานเดิมของวันนั้น\n· ลบธงบน booking'+(ev.logId?('\n· ลบสถานะ "ซ่อม" ที่บันทึกนี้ตั้งไว้'):'')+'\n\nใช้เมื่อบันทึกผิด / กดพลาด')) return;
  const opB=day[ev.to];
  if(opB && opB.type==='rescue' && opB.rescueFor===fromId){ if(opB.prev) day[ev.to]=opB.prev; else delete day[ev.to]; }
  delete opA.swap;
  let nbk=0;
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(b=>{ if(!b || typeof bkOpsRead!=='function') return; const o=bkOpsRead(b, d); if(o && o.swapEv && o.swapEv.id===ev.id){ delete o.swapEv; nbk++; } });
  if(ev.logId){ const A=bop2SwBoat(fromId); if(A && Array.isArray(A.log)){ const i=A.log.findIndex(x=>x && x.id===ev.logId); if(i>=0){ A.log.splice(i,1); save('config'); } } }
  save('operations');
  if(nbk && typeof acctPersistBookings==='function') acctPersistBookings();
  bop2SwClose(); renderOp();
}
/* ══ §bopOvf (2026-11-09) · owner "จู่ๆเรือเสีย เราก็ปลดเรือออก แต่มันมีบางวันบุคกิ้งล้นแล้ว
   อยากรู้ว่าวันไหนที่ลูกค้าล้นจำนวนที่นั่งแล้ว เราจะได้วางแผนหาเรือหรือย้ายลูกค้าต่อ" ═══════════════════
   ที่นั่งจริงของรอบ = ความจุรวมของเรือที่วิ่งได้วันนั้น (สถานะพร้อม · อยู่ท่าเดียวกัน · ไม่ใช่เหมาลำ)
   ล้น = จอง (seatsConsumed) มากกว่าที่นั่งจริง · ไม่นับวันที่ผ่านแล้ว / ปิดโปรแกรม / ยกเลิกเพราะอากาศ / ทัวร์บก
   ไม่มีเรือวิ่งได้เลย = อยู่ในรายการ "ยังไม่มีเรือ" เดิมแล้ว ไม่นับซ้ำ */
function bop2OvfCap(routeId, d, drop, add){
  const al=getAllotment(routeId, d); let cap=0, n=0; const names=[], lost=[];
  (al.assignedBoats||[]).forEach(a=>{
    const b=a.boat; if(!b || a.type==='charter' || a.charterBookingId) return;
    if(drop && b.id===drop) return;
    if(!((TRIPS[d]||{})[b.id]||{}).swap && ((typeof getCurStatus==='function' && getCurStatus(b,d).s!=='available') || bop2PierIssue(b, routeId, d))){ lost.push(b.name||b.id); return; }   /* §bopSwap */
    cap+=(+a.capacity||0); n++; names.push(b.name||b.id);
  });
  if(add){ const B=(typeof BOATS!=='undefined'?BOATS:[]).find(x=>x && x.id===add);
    if(B){ cap+=((typeof boatCapFor==='function' && boatCapFor(add,d)) || (+B.cap||0)); n++; names.push(B.name||add); } }
  const booked=+al.seatsConsumed||0;
  return { cap:cap, n:n, booked:booked, over:booked-cap, names:names, lost:lost, al:al };
}
function bop2OvfSkip(r, d){
  if(!r || bop2IsPast(d)) return true;
  if(typeof laIsLandRoute==='function' && laIsLandRoute(r)) return true;
  const ds=(typeof getDayStatus==='function') ? getDayStatus(r, d) : null;
  if(ds && ds.type==='closed') return true;
  if(typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(r.id, d)) return true;
  return false;
}
function bop2Overflow(routeId, d){
  const memo=(window._bop2OvfMemo=window._bop2OvfMemo||{}), k=routeId+'|'+d;
  if(k in memo) return memo[k];
  const r=(typeof ROUTES!=='undefined'?ROUTES:[]).find(x=>x && x.id===routeId); let out=null;
  if(!bop2OvfSkip(r, d)){
    const o=bop2OvfCap(routeId, d);
    if(o.n>0 && o.cap>0 && o.over>0) out=Object.assign(o, { routeId:routeId, routeName:r.name, color:r.color, pier:r.pier, dateStr:d });
  }
  return (memo[k]=out);
}
function bop2OverflowList(routes, dates){
  const out=[]; routes.forEach(r=>dates.forEach(d=>{ const o=bop2Overflow(r.id, d); if(o) out.push(o); }));
  return out.sort((a,b)=> a.dateStr<b.dateStr ? -1 : a.dateStr>b.dateStr ? 1 : b.over-a.over);
}
function bop2Next30(){ const out=[]; let d=TODAY_STR; for(let i=0;i<30;i++){ out.push(d); d=bop2RpNext(d); } return out; }
function bop2OvfDays(list){ return Array.from(new Set(list.map(x=>x.dateStr))).length; }
const BOP2_OVF_TH=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
function bop2OvfD(ds){ const x=new Date(ds+'T12:00:00'); return x.getDate()+' '+BOP2_OVF_TH[x.getMonth()]; }
function bop2OvfEsc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
/* ไปที่ช่องนั้น · วันอยู่นอกเดือน/สัปดาห์ที่ดู → เลื่อนมุมมองไปก่อน */
function bop2OvfGo(routeId, d){
  if(!bop2GetDates().includes(d)){
    const x=new Date(d+'T12:00:00');
    if(_bop2.viewMode==='week'){ const w=x.getDay(); _bop2.anchor=addDays(new Date(x.getFullYear(), x.getMonth(), x.getDate()), w===0?-6:1-w); }
    else _bop2.anchor=new Date(x.getFullYear(), x.getMonth(), 1);
  }
  bop2SelectCell(routeId, d);
}
function bop2OvfToggle(){ _bop2.ovfOnly=!_bop2.ovfOnly; renderOp(); }
/* ผลกระทบถ้าถอดเรือ drop (และใส่ add แทน) ในวันเหล่านี้ · เอาเฉพาะวันที่ไม่พอเพิ่มขึ้นจากเดิม */
function bop2OvfImpact(days, drop, add){
  const out=[];
  (days||[]).forEach(x=>{
    const r=(typeof ROUTES!=='undefined'?ROUTES:[]).find(y=>y && y.id===x.route);
    if(bop2OvfSkip(r, x.d)) return;
    const b=bop2OvfCap(x.route, x.d), a=bop2OvfCap(x.route, x.d, drop, add);
    if(a.over>0 && a.over>Math.max(0, b.over)) out.push({ d:x.d, route:x.route, routeName:r.name, booked:a.booked, capBefore:b.cap, capAfter:a.cap, over:a.over });
  });
  return out;
}
function bop2OvfTable(rows){
  const th='padding:5px 7px;font-size:10px;font-weight:800;color:#6B7785;text-align:left;border-bottom:1px solid #EEE';
  const td='padding:5px 7px;font-size:11.5px;border-bottom:1px solid #F3F1EC';
  return '<table style="width:100%;border-collapse:collapse;margin-top:6px"><tr><th style="'+th+'">วันที่</th><th style="'+th+'">เส้นทาง</th><th style="'+th+';text-align:right">จอง</th><th style="'+th+';text-align:right">ที่นั่งหลังปลด</th><th style="'+th+';text-align:right">ไม่พอ</th></tr>'
    + rows.map(r=>'<tr><td style="'+td+';white-space:nowrap">'+bop2OvfD(r.d)+'</td><td style="'+td+'">'+bop2OvfEsc(r.routeName)+'</td><td style="'+td+';text-align:right;font-weight:700">'+r.booked+'</td><td style="'+td+';text-align:right">'+r.capAfter+' <span style="color:#9B9088;font-size:10px">(เดิม '+r.capBefore+')</span></td><td style="'+td+';text-align:right;font-weight:800;color:#3730A3">&minus;'+r.over+'</td></tr>').join('')
    + '</table>';
}
/* แผ่นเตือนก่อนปลดเรือ · 3 ปุ่ม (ไม่ใช้ confirm() · มือถือกลืนได้ ดู §lkRelSheet) */
function bop2OvfSheet(o){
  try{ const old=document.getElementById('bop2-ovf-ask'); if(old) old.remove(); }catch(_){}
  const ov=document.createElement('div'); ov.id='bop2-ovf-ask';
  ov.style.cssText='position:fixed;inset:0;background:rgba(20,35,63,.45);z-index:100050;display:flex;align-items:center;justify-content:center;padding:16px;font-family:"DM Sans","Noto Sans Thai",sans-serif';
  const nd=bop2OvfDays(o.rows.map(r=>({dateStr:r.d})));
  ov.innerHTML='<div style="background:#fff;border-radius:14px;width:520px;max-width:96vw;max-height:88vh;overflow:auto;padding:18px 20px 16px;box-shadow:0 18px 50px rgba(0,0,0,.25)">'
    +'<div style="font-size:15px;font-weight:800;color:#3730A3">&#9888; ปลด '+bop2OvfEsc(o.boat)+' แล้วที่นั่งไม่พอ '+nd+' วัน</div>'
    +'<div style="font-size:12px;color:#6B7785;margin-top:4px;line-height:1.5">ลูกค้าที่จองไว้จะเกินที่นั่งของเรือที่เหลือ · หาเรือแทนก่อน หรือปลดเลยแล้ววางแผนย้ายลูกค้าทีหลัง (วันเหล่านี้จะขึ้นในการ์ด "ต้องจัดเรือ")</div>'
    + bop2OvfTable(o.rows)
    +'<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px">'
      +'<button type="button" data-k="no" style="padding:10px 16px;border:1px solid #DCDFE5;border-radius:10px;background:#fff;color:#3a4453;font-weight:700;font-size:12.5px;font-family:inherit;cursor:pointer">ยกเลิก</button>'
      +(o.onFind?'<button type="button" data-k="find" style="padding:10px 16px;border:1.5px solid #0F6E56;border-radius:10px;background:#fff;color:#0F6E56;font-weight:700;font-size:12.5px;font-family:inherit;cursor:pointer">หาเรือแทนก่อน</button>':'')
      +'<button type="button" data-k="go" style="padding:10px 16px;border:none;border-radius:10px;background:#A32D2D;color:#fff;font-weight:700;font-size:12.5px;font-family:inherit;cursor:pointer">ปลดเลย · รู้แล้วว่าไม่พอ '+nd+' วัน</button>'
    +'</div></div>';
  document.body.appendChild(ov);
  const close=()=>{ try{ ov.remove(); }catch(_){} };
  ov.onclick=ev=>{ if(ev.target===ov) close(); };
  ov.querySelector('[data-k="no"]').onclick=close;
  const f=ov.querySelector('[data-k="find"]'); if(f) f.onclick=()=>{ close(); try{ o.onFind(); }catch(e){ console.warn('bopOvf find', e); } };
  ov.querySelector('[data-k="go"]').onclick=()=>{ close(); try{ o.onGo(); }catch(e){ console.warn('bopOvf go', e); } };
}
/* ปุ่ม Unassign ในป๊อปอัปช่อง / แผงขวา · ไม่กระทบที่นั่ง = ถามแบบเดิม · กระทบ = แผ่นเตือน */
function bop2UnassignAsk(date, boatId, closePop){
  const B=(typeof BOATS!=='undefined'?BOATS:[]).find(x=>x && x.id===boatId) || {};
  const op=TRIPS[date] && TRIPS[date][boatId];
  const imp=op ? bop2OvfImpact([{ d:date, route:op.route }], boatId, null) : [];
  const go=()=>{ bop2UnassignBoat(date, boatId); if(closePop && typeof bop2CloseCellPopover==='function') bop2CloseCellPopover(); };
  if(!imp.length){ if(confirm('Unassign '+(B.name||boatId)+'?')) go(); return; }
  bop2OvfSheet({ boat:B.name||boatId, rows:imp, onGo:go, onFind:()=>{
    if(closePop && typeof bop2CloseCellPopover==='function') bop2CloseCellPopover();
    _bop2.selDate=date; _bop2.selRoute=op.route;
    bop2OpenModal('replaceRange');
    const sf=document.getElementById('bop2rp-from'), d1=document.getElementById('bop2rp-d1');
    if(sf){ sf.value=boatId; } if(d1){ d1.value=date; }
    bop2ReplacePreview();
    const st=document.getElementById('bop2rp-to'); if(st) try{ st.focus(); }catch(_){}
  } });
}
/* แถบรายการวันที่ที่นั่งไม่พอ (30 วันข้างหน้า) · อยู่เหนือแถบต่ำกว่าจุดคุ้มทุน */
function bop2OvfBanner(list){
  if(!list.length) return '';
  const nd=bop2OvfDays(list);
  return '<div style="background:#EFF0FC;border:1px solid #BEC2EE;border-radius:12px;padding:8px 12px;margin:0 0 10px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11.5px">'
    +'<b style="color:#3730A3">&#9888; ที่นั่งไม่พอ '+nd+' วัน</b><span style="color:#9B9088">30 วันข้างหน้า · กดเพื่อไปที่ช่อง</span>'
    + list.slice(0,10).map(x=>'<span onclick="bop2OvfGo(\''+x.routeId+'\',\''+x.dateStr+'\')" title="'+bop2OvfEsc(x.routeName+' · จอง '+x.booked+' · ที่นั่ง '+x.cap+(x.lost.length?(' · ไม่พร้อม: '+x.lost.join(', ')):''))+'" style="cursor:pointer;background:#fff;border:1px solid #BEC2EE;border-radius:8px;padding:2px 8px;white-space:nowrap"><b>'+bop2OvfD(x.dateStr)+'</b> '+bop2OvfEsc(x.routeName)+' <b style="color:#3730A3">+'+x.over+'</b></span>').join('')
    +(list.length>10?'<span style="color:#9B9088">และอีก '+(list.length-10)+' รายการ</span>':'')
    +'</div>';
}
/* ทางแก้ของแต่ละรายการ · 1) เรือว่างที่ท่านั้นวันนั้น (ลำเล็กสุดที่พอ) 2) รอบพี่น้อง (เส้นทางตระกูลเดียวกัน ท่าเดียวกัน) ยังว่าง 3) หาเรือเช่า/พาร์ทเนอร์ */
function bop2OvfFix(x){
  const free=(bop2FreeByPier(x.dateStr)[x.pier]||[]).map(b=>({ b:b, cap:(typeof boatCapFor==='function' && boatCapFor(b.id, x.dateStr)) || (+b.cap||0) }));
  const fit=free.filter(f=>f.cap>=x.over).sort((a,b)=>a.cap-b.cap)[0];
  const pick=fit || free.slice().sort((a,b)=>b.cap-a.cap)[0];
  if(pick) return { kind:'boat', boat:pick.b, cap:pick.cap, enough:!!fit };
  const fam=(typeof bookingV2RouteFamily==='function') ? bookingV2RouteFamily(x.routeId) : null;
  if(fam && fam.id){
    const sib=(typeof ROUTES!=='undefined'?ROUTES:[]).filter(r=>r && r.id!==x.routeId && r.active!==false && r.pier===x.pier
      && (bookingV2RouteFamily(r.id)||{}).id===fam.id && !bop2OvfSkip(r, x.dateStr))
      .map(r=>({ r:r, al:getAllotment(r.id, x.dateStr) })).filter(o=>o.al.hasAllotment && o.al.seatsAvailable>0)
      .sort((a,b)=>b.al.seatsAvailable-a.al.seatsAvailable)[0];
    if(sib) return { kind:'move', route:sib.r, free:sib.al.seatsAvailable };
  }
  return { kind:'rent' };
}
function bop2OvfCardItems(list){
  if(!list.length) return '';
  const E=bop2OvfEsc, btn='font-weight:700;font-size:10px;font-family:inherit;padding:3px 9px;border-radius:7px;cursor:pointer;white-space:nowrap';
  return '<div style="padding:7px 13px 3px;border-top:1px solid rgba(0,0,0,.06);font-size:10px;font-weight:800;color:#3730A3;letter-spacing:.04em">ที่นั่งไม่พอ · 30 วันข้างหน้า</div>'
    + list.slice(0,6).map(x=>{
      const fx=bop2OvfFix(x), pct=Math.max(4, Math.min(100, Math.round(x.cap/Math.max(1,x.booked)*100)));
      let fix='';
      if(fx.kind==='boat') fix='<span style="flex:1;color:#0F6E56">เรือว่าง: <b>'+E(fx.boat.name||fx.boat.id)+'</b> '+fx.cap+' ที่'+(fx.enough?'':' (ยังไม่พอทั้งหมด)')+'</span>'
        +'<button onclick="event.stopPropagation();bop2AssignBoat(\''+x.routeId+'\',\''+x.dateStr+'\',\''+fx.boat.id+'\')" style="'+btn+';border:none;background:#0F6E56;color:#fff">จัดเรือนี้</button>';
      else if(fx.kind==='move') fix='<span style="flex:1;color:#12518F">ย้ายรอบ: <b>'+E(fx.route.name)+'</b> ว่าง '+fx.free+' ที่</span>'
        +'<button onclick="event.stopPropagation();bop2OvfGo(\''+fx.route.id+'\',\''+x.dateStr+'\')" style="'+btn+';border:1px solid #12518F;background:#fff;color:#12518F">ดูรอบนั้น</button>';
      else fix='<span style="flex:1;color:#9B6B00">ไม่มีเรือว่างที่ท่า · หาเรือเช่า / พาร์ทเนอร์ หรือย้ายลูกค้า</span>';
      return '<div style="padding:7px 13px;border-top:1px solid rgba(0,0,0,.05);cursor:pointer" onclick="bop2OvfGo(\''+x.routeId+'\',\''+x.dateStr+'\')" title="'+E(x.routeName+' · '+x.dateStr)+'">'
        +'<div style="display:flex;align-items:center;gap:8px">'
          +'<span style="font:700 10px/1 \'DM Mono\',monospace;color:#3730A3;background:#EFF0FC;padding:4px 7px;border-radius:6px;flex-shrink:0">'+x.dateStr.slice(8)+'/'+x.dateStr.slice(5,7)+'</span>'
          +'<span style="flex:1;min-width:0;font-size:11.5px;font-weight:600;color:#2C2C2A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+E(x.routeName)+'</span>'
          +'<span style="font:800 10.5px/1 \'DM Mono\',monospace;color:#3730A3;flex-shrink:0">เกิน '+x.over+' คน</span></div>'
        +'<div style="font-size:10px;color:#6B7785;margin:4px 0 3px">จอง '+x.booked+' · ที่นั่ง '+x.cap+(x.lost.length?(' · เพราะ '+E(x.lost.join(', '))+' ไม่พร้อม'):'')+'</div>'
        +'<div style="height:4px;border-radius:3px;background:#D9DBF6;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:#0F6E56"></div></div>'
        +'<div style="display:flex;align-items:center;gap:6px;margin-top:5px;font-size:10.5px">'+fix+'</div>'
        +'</div>';
    }).join('')
    + (list.length>6 ? '<div style="padding:6px 13px 10px;font-size:11px;color:#9B9088;font-style:italic">และอีก '+(list.length-6)+' รายการ · ดูในแถบสีแดงเหนือตาราง</div>' : '');
}
function bop2RouteDaysNeedingBoats(routes, dates){
  const out = [];
  routes.forEach(r => {
    dates.forEach(d => {
      const ds = (typeof getDayStatus === 'function') ? getDayStatus(r, d) : null;
      if(ds && ds.type === 'closed') return;
      const al = getAllotment(r.id, d);
      const assigned = al.assignedBoats||[];
      // an assigned boat only counts if it's actually usable that day (a broken/unavailable boat after assignment doesn't)
      const usable = assigned.filter(a => {
        const b=a.boat; return b && (typeof getCurStatus!=='function' || getCurStatus(b,d).s==='available');
      });
      if(assigned.length > 0 && usable.length === 0 && !bop2SwapOn(r.id, d).length){   /* §bopSwap */
        // boat WAS assigned but is now broken/unavailable → reassign (flag even with 0 pax · the schedule is invalid)
        const brokenNames = assigned.map(a=>a.boat&&a.boat.name).filter(Boolean);
        out.push({ routeId: r.id, routeName: r.name, color: r.color, dateStr: d, paxCount: al.seatsConsumed,
                   reason: 'boat_broken', boats: brokenNames });
      } else if(assigned.length === 0 && bop2SwTakenFrom(r.id, d).length && getSeatsConsumed(r.id, d) > 0){   /* §bopSwap · เรือถูกส่งไปกู้ */
        out.push({ routeId: r.id, routeName: r.name, color: r.color, dateStr: d, paxCount: getSeatsConsumed(r.id, d),
                   reason: 'rescue_took', boats: bop2SwTakenFrom(r.id, d).map(bop2SwName) });
      } else if(assigned.length === 0 && (al.seatsConsumed > 0 || bop2NbPax(r, d) > 0)){   /* §bopNoBoat */
        // pax exist but no boat assigned at all
        out.push({ routeId: r.id, routeName: r.name, color: r.color, dateStr: d, paxCount: al.seatsConsumed || bop2NbPax(r, d),
                   reason: 'no_boat', boats: [] });
      }
    });
  });
  return out;
}

// ─── Boats assigned to a specific route+date (used by heatmap cells) ───
function bop2BoatsOnRouteDate(routeId, dateStr){
  if(!TRIPS[dateStr]) return [];
  const out = [];
  Object.entries(TRIPS[dateStr]).forEach(([bid, op]) => {
    if(op.route !== routeId) return;
    const b = (typeof BOATS !== 'undefined') ? BOATS.find(x => x.id === bid) : null;
    if(b) out.push({ boat: b, isCharter: !!op.charterBookingId || op.type === 'charter' });
  });
  return out;
}

// ─── BULK ACTIONS ───
function bop2CopyWeekToNext(){
  const dates = bop2GetDates();
  const offset = dates.length;
  const period = _bop2.viewMode === 'month' ? 'month' : 'week';
  if(!confirm('Copy ' + offset + ' days to next ' + period + '? Existing assignments at the target are kept (no overwrite). Charter slots are skipped.')) return;
  let copied = 0, skipped = 0, blocked = 0;
  dates.forEach(d => {
    if(!TRIPS[d]) return;
    const tgt = fmt(addDays(new Date(d), offset));
    if(bop2GuardPast(tgt, true)) return;   // §bopPastLock · ปลายทางเป็นวันเก่า (ย้อนสัปดาห์อยู่) ข้ามไป
    if(!TRIPS[tgt]) TRIPS[tgt] = {};
    Object.entries(TRIPS[d]).forEach(([bid, op]) => {
      if(opLocked(op)) { skipped++; return; }                                   /* §bkLock */
      if(TRIPS[tgt][bid]) { skipped++; return; }
      if(!bop2CanPlace((BOATS||[]).find(x => x.id === bid), op.route, tgt)) { blocked++; return; }   /* §bopPier */
      TRIPS[tgt][bid] = { route: op.route, type: op.type || 'normal', booked: 0 };
      copied++;
    });
  });
  save('operations');
  alert('Copied ' + copied + ' assignments. Skipped ' + skipped + ' (existing/charter).'
    + (blocked ? (' Not copied ' + blocked + ' (boat at another pier or not available that day).') : ''));
  bop2ShiftWeek(offset);
}
function bop2CopyDayToWeek(){
  if(!_bop2.selDate){ alert('Select a day cell first by clicking on the heatmap.'); return; }
  const src = _bop2.selDate;
  if(!TRIPS[src] || Object.keys(TRIPS[src]).length === 0){ alert('Selected day has no boat assignments to copy.'); return; }
  const dates = bop2GetDates().filter(d => d !== src);
  if(!confirm('Copy ' + src + ' assignments to ' + dates.length + ' other day(s) in view? Existing target assignments are kept.')) return;
  let copied = 0, skipped = 0, blocked = 0;
  dates.forEach(d => {
    if(bop2GuardPast(d, true)) { skipped++; return; }   // §bopPastLock
    if(!TRIPS[d]) TRIPS[d] = {};
    Object.entries(TRIPS[src]).forEach(([bid, op]) => {
      if(opLocked(op)) { skipped++; return; }                                   /* §bkLock */
      if(TRIPS[d][bid]) { skipped++; return; }
      if(!bop2CanPlace((BOATS||[]).find(x => x.id === bid), op.route, d)) { blocked++; return; }   /* §bopPier */
      TRIPS[d][bid] = { route: op.route, type: op.type || 'normal', booked: 0 };
      copied++;
    });
  });
  save('operations');
  alert('Copied to ' + copied + ' slot(s). Skipped ' + skipped + '.'
    + (blocked ? (' Not copied ' + blocked + ' (boat at another pier or not available that day).') : ''));
  renderOp();
}
// ═══════════════════════════════════════════════════════════════
// BULK MODAL INFRA (4 actions: Assign-range · Templates · Swap · Weekday pattern)
// ═══════════════════════════════════════════════════════════════
function bop2LoadTemplates(){
  try { const d = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); return Array.isArray(d.bop2_templates) ? d.bop2_templates : []; }
  catch(e){ return []; }
}
function bop2SaveTemplates(arr){
  try { const d = JSON.parse(localStorage.getItem(LS_KEY) || '{}'); d.bop2_templates = arr; localStorage.setItem(LS_KEY, JSON.stringify(d)); }
  catch(e){ console.warn('template save failed', e); }
}
function bop2OpenModal(type){
  bop2CloseModal();
  const wrap = document.createElement('div');
  wrap.id = 'bop2-modal';
  wrap.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:"DM Sans",sans-serif';
  let body = '';
  if(type === 'assignRange') body = bop2AssignRangeForm();
  else if(type === 'saveTemplate') body = bop2SaveTemplateForm();
  else if(type === 'templates') body = bop2TemplatesForm();
  else if(type === 'swap') body = bop2SwapForm();
  else if(type === 'weekdayPattern') body = bop2WeekdayPatternForm();
  else if(type === 'replaceRange') body = bop2ReplaceForm();   /* §bopReplace */
  wrap.innerHTML = '<div style="background:#fff;border-radius:8px;max-width:560px;width:100%;max-height:88vh;overflow:auto">' + body + '</div>';
  wrap.addEventListener('click', e => { if(e.target === wrap) bop2CloseModal(); });
  document.body.appendChild(wrap);
  if(type === 'replaceRange') bop2ReplacePreview();
}
function bop2CloseModal(){
  const m = document.getElementById('bop2-modal');
  if(m) m.remove();
}

// ─── #1 ASSIGN BOAT TO RANGE ────────────────────────────────────
// §bopBulkDate · ป้ายท่าแบบย่อ · เดิมเขียน TL/VP อย่างเดียว ระนองเลยขึ้น VP ผิด
function bop2PierAbbr(p){ return p==='tublamu'?'TL':p==='panwa'?'VP':p==='ranong'?'RN':p==='shop'?'อู่':(p||'?'); }
function bop2PierName(p){ return p==='tublamu'?'ท่าทับละมุ':p==='panwa'?'ท่าวิสิษฐ์พันวา':p==='ranong'?'ท่าระนอง':(p||'—'); }
// Build boat options filtered by pier · with status indicator
// §bopBulkDate · ทั้ง "ท่า" และ "สถานะ" ต้องอ่าน ณ วันที่ที่จะ assign ไม่ใช่วันนี้
//   ไม่ส่ง ds มา = ใช้วันที่ที่เลือกบนปฏิทิน แล้วค่อยตกไปที่วันนี้
//   เดิมอ่าน TODAY เสมอ · เรือที่ยังอยู่อู่วันนี้แต่กลับมาใช้เดือนหน้าจึงถูกกรองทิ้ง
//   ทั้งท่าเลยว่าง แล้วขึ้น "no boats at this pier" ทั้งที่แผงขวาบอกว่ามีเรือพร้อม
function bop2AssignBoatOptsFor(pier, ds){
  ds = ds || (typeof _bop2 !== 'undefined' && _bop2.selDate) || TODAY_STR;
  const boats = BOATS.filter(b => !b.retired && getBoatCurrentPier(b, ds) === pier);
  if(boats.length === 0){
    return '<option value="" disabled>— ไม่มีเรือที่' + bop2PierName(pier) + ' ในวันที่ ' + ds + ' —</option>';
  }
  return boats.map(b => {
    const st = getCurStatus(b, ds).s;
    let suffix = '';
    if(st === 'fixing') suffix = ' · 🔧 fixing';
    else if(st === 'unavailable') suffix = ' · N/A';
    return '<option value="'+b.id+'"'+(st !== 'available' ? ' style="color:#aaa"' : '')+'>'+b.name+' · '+bop2Cap(b, ds)+' pax · '+bop2PierAbbr(pier)+suffix+'</option>';
  }).join('');
}
function bop2UpdateAssignBoatOpts(){
  const routeSel = document.getElementById('bop2ar-route');
  const boatSel = document.getElementById('bop2ar-boat');
  if(!routeSel || !boatSel) return;
  const opt = routeSel.options[routeSel.selectedIndex];
  const pier = opt?.dataset.pier;
  if(!pier) return;
  // §bopBulkDate · โหลดรายชื่อเรือตามวันเริ่มของช่วงที่กรอกไว้
  const fromEl = document.getElementById('bop2ar-from');
  boatSel.innerHTML = bop2AssignBoatOptsFor(pier, (fromEl && fromEl.value) || undefined);
}
function bop2AssignRangeForm(){
  // §bopBulkDate · ตั้งต้นที่วันที่ซึ่งผู้ใช้เลือกไว้บนปฏิทิน ไม่ใช่วันนี้
  //   เปิดหน้าอยู่เดือน ต.ค. แต่กล่องเด้งมาเป็นวันนี้ ต้องแก้มือทุกครั้ง
  //   และรายชื่อเรือด้านล่างก็จะโหลดผิดวันตามไปด้วย
  const today = (typeof _bop2 !== 'undefined' && _bop2.selDate) || TODAY_STR;
  /* §calMarine · Boat Operation เป็นหน้าฝั่งเรือ · §routeKind ระบุชื่อหน้านี้ไว้ตรง ๆ
     ว่าทัวร์บกห้ามเข้า แต่ฟอร์มนี้ไม่เคยกรอง · วัด 2026-09-14 ได้ 57 เส้นทาง (บก 43) */
  const activeRoutes = ROUTES.filter(r => r.active !== false && !laIsLandRoute(r));
  const initialRoute = activeRoutes[0];
  const initialPier = initialRoute?.pier || 'tublamu';
  const routeOpts = activeRoutes.map(r => '<option value="'+r.id+'" data-pier="'+r.pier+'">'+r.name+' · '+bop2PierAbbr(r.pier)+'</option>').join('');   // §bopBulkDate
  const boatOpts = bop2AssignBoatOptsFor(initialPier, today);
  return `
    <div style="padding:18px 20px;border-bottom:1px solid #eee">
      <div style="font-size:18px;font-weight:700;color:#0F6E56">🎯 Assign boat to date range</div>
      <div style="font-size:11px;color:var(--ink-soft);margin-top:3px">Quick-deploy one boat to one route across many days · boats are filtered by route's pier</div>
    </div>
    <div style="padding:18px 20px;display:grid;gap:12px">
      <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">ROUTE
        <select id="bop2ar-route" onchange="bop2UpdateAssignBoatOpts()" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">${routeOpts}</select>
      </label>
      <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">BOAT (at route's pier only)
        <select id="bop2ar-boat" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">${boatOpts}</select>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">FROM
          <input type="date" id="bop2ar-from" value="${today}" onchange="bop2UpdateAssignBoatOpts()" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
        </label>
        <label style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">TO
          <input type="date" id="bop2ar-to" value="${today}" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
        </label>
      </div>
      <label style="display:flex;align-items:center;gap:7px;font-size:12px"><input type="checkbox" id="bop2ar-overwrite"> Overwrite existing non-charter assignments</label>
      <div style="padding:8px 10px;background:#FFF6E5;border-radius:4px;font-size:10px;color:#A05A1A;line-height:1.4">⚠ Charter slots are always preserved (booking is tied to the boat).<br>⚠ Days where the boat is fixing / unavailable are auto-skipped.</div>
    </div>
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;display:flex;justify-content:flex-end;gap:8px">
      <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;transition:all .12s" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
      <button onclick="bop2ApplyAssignRange()" style="padding:8px 18px;background:#0F6E56;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(15,110,86,.22)">Apply</button>
    </div>
  `;
}
function bop2ApplyAssignRange(){
  const bid = document.getElementById('bop2ar-boat').value;
  const rid = document.getElementById('bop2ar-route').value;
  const from = document.getElementById('bop2ar-from').value;
  const to = document.getElementById('bop2ar-to').value;
  const overwrite = document.getElementById('bop2ar-overwrite').checked;
  if(!bid || !rid || !from || !to){ alert('Please fill all fields'); return; }
  if(from > to){ alert('From date must be on or before To date'); return; }
  const boat = BOATS.find(b => b.id === bid);
  if(!boat){ alert('Boat not found'); return; }
  let applied = 0, skipped = 0, chartered = 0, statusBlocked = 0, pastSkip = 0, pierBlocked = 0;
  const start = new Date(from), end = new Date(to);
  for(let d = new Date(start); d <= end; d.setDate(d.getDate()+1)){
    const ds = fmt(d);
    if(bop2GuardPast(ds, true)){ pastSkip++; continue; }   // §bopPastLock
    // Skip if boat is fixing / unavailable on this date
    const st = (typeof getCurStatus === 'function') ? getCurStatus(boat, ds).s : 'available';
    if(st !== 'available'){ statusBlocked++; continue; }
    if(bop2PierIssue(boat, rid, ds)){ pierBlocked++; continue; }               /* §bopPier */
    if(!TRIPS[ds]) TRIPS[ds] = {};
    if(opLocked(TRIPS[ds][bid])){ chartered++; continue; }                      /* §bkLock */
    if(TRIPS[ds][bid] && !overwrite){ skipped++; continue; }
    TRIPS[ds][bid] = { route: rid, type: 'normal', booked: 0 };
    applied++;
  }
  save('operations');
  bop2CloseModal();
  const parts = ['Applied to ' + applied + ' day(s)'];
  if(pierBlocked > 0) parts.push(pierBlocked + ' skipped (boat at another pier that day)');   /* §bopPier */
  if(skipped > 0) parts.push(skipped + ' kept existing');
  if(chartered > 0) parts.push(chartered + ' chartered (preserved)');
  if(statusBlocked > 0) parts.push(statusBlocked + ' skipped (boat not ready)');
  if(pastSkip > 0) parts.push(pastSkip + ' ข้าม (วันผ่านมาแล้ว)');   // §bopPastLock
  alert(parts.join(' · '));
  renderOp();
}

// ─── #2 SAVE WEEK AS TEMPLATE ───────────────────────────────────
function bop2SaveTemplateForm(){
  const dates = bop2GetDates();
  const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const pattern = {0:{},1:{},2:{},3:{},4:{},5:{},6:{}};
  dates.forEach(d => {
    if(!TRIPS[d]) return;
    const dow = new Date(d).getDay();
    Object.entries(TRIPS[d]).forEach(([bid, op]) => {
      if(opLocked(op)) return;                                                  /* §bkLock */
      pattern[dow][bid] = { route: op.route, type: op.type || 'normal' };
    });
  });
  const totalSlots = Object.values(pattern).reduce((s,p) => s + Object.keys(p).length, 0);
  let previewHTML = '';
  for(let i = 1; i <= 7; i++){
    const dow = i % 7;
    const slots = Object.entries(pattern[dow]);
    if(slots.length === 0) continue;
    previewHTML += '<div style="font-weight:700;margin-top:6px;color:var(--bk-navy)">'+WD[dow]+':</div>';
    slots.forEach(([bid, op]) => {
      const b = BOATS.find(x => x.id === bid);
      const r = ROUTES.find(x => x.id === op.route);
      previewHTML += '<div style="padding-left:14px">'+(b?.name||bid)+' → '+(r?.name||op.route)+'</div>';
    });
  }
  if(!previewHTML) previewHTML = '<div style="font-style:italic;color:var(--ink-soft)">no assignments to capture in current view</div>';
  return `
    <div style="padding:18px 20px;border-bottom:1px solid #eee">
      <div style="font-size:18px;font-weight:700;color:#0F6E56">💾 Save current view as template</div>
      <div style="font-size:11px;color:var(--ink-soft);margin-top:3px">Capture this ${dates.length}-day pattern by weekday — reuse for any future period</div>
    </div>
    <div style="padding:18px 20px">
      <div style="padding:10px 12px;background:#f5f3ef;border-radius:4px;font-size:11px;color:var(--ink-soft);margin-bottom:14px">
        <b style="color:var(--bk-navy)">${totalSlots} slot(s)</b> across weekdays will be captured. Charter slots are skipped.
      </div>
      <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">TEMPLATE NAME
        <input type="text" id="bop2st-name" placeholder="e.g. High season weekly pattern" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit;box-sizing:border-box">
      </label>
      <details style="margin-top:14px" open><summary style="font-size:11px;font-weight:700;cursor:pointer;color:var(--ink-soft);letter-spacing:.06em">PATTERN PREVIEW</summary>
        <div style="margin-top:8px;font-size:11px;background:#fafafa;padding:10px;border-radius:4px;line-height:1.6;max-height:200px;overflow:auto">${previewHTML}</div>
      </details>
      <input type="hidden" id="bop2st-pattern" value='${JSON.stringify(pattern).replace(/'/g, "&apos;")}'>
    </div>
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;display:flex;justify-content:space-between;align-items:center">
      <button onclick="bop2CloseModal();bop2OpenModal('templates')" style="font-size:11px;background:none;border:none;cursor:pointer;color:var(--bk-navy);text-decoration:underline;font-family:inherit">View saved →</button>
      <div style="display:flex;gap:8px">
        <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;transition:all .12s" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
        <button onclick="bop2ApplySaveTemplate()" style="padding:8px 18px;background:#0F6E56;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(15,110,86,.22)">Save</button>
      </div>
    </div>
  `;
}
function bop2ApplySaveTemplate(){
  const name = document.getElementById('bop2st-name').value.trim();
  const patternStr = document.getElementById('bop2st-pattern').value.replace(/&apos;/g, "'");
  if(!name){ alert('Please enter a template name'); return; }
  let pattern; try { pattern = JSON.parse(patternStr); } catch(e){ alert('Pattern parse error'); return; }
  const totalSlots = Object.values(pattern).reduce((s,p) => s + Object.keys(p).length, 0);
  if(totalSlots === 0){ alert('No assignments in current view to save'); return; }
  const templates = bop2LoadTemplates();
  templates.unshift({ id: 't_' + Date.now(), name: name, createdAt: new Date().toISOString(), pattern: pattern });
  bop2SaveTemplates(templates);
  bop2CloseModal();
  alert('Template "' + name + '" saved.');
}

// ─── #2b TEMPLATES LIST + APPLY ─────────────────────────────────
function bop2TemplatesForm(){
  const tpls = bop2LoadTemplates();
  const today = TODAY_STR;
  const next = fmt(addDays(new Date(today), 30));
  return `
    <div style="padding:18px 20px;border-bottom:1px solid #eee;display:flex;justify-content:space-between;align-items:baseline">
      <div>
        <div style="font-size:18px;font-weight:700;color:#0F6E56">📋 Apply template</div>
        <div style="font-size:11px;color:var(--ink-soft);margin-top:3px">Re-apply a saved weekday pattern to any date range</div>
      </div>
      <button onclick="bop2CloseModal();bop2OpenModal('saveTemplate')" style="font-size:11px;background:none;border:1px solid var(--border);padding:5px 10px;border-radius:4px;cursor:pointer;color:var(--bk-navy);font-weight:600;font-family:inherit">+ Save current</button>
    </div>
    <div style="padding:18px 20px">
      ${tpls.length === 0 ? '<div style="text-align:center;padding:30px;color:var(--ink-soft);font-style:italic">No saved templates yet.<br>Click "+ Save current" to capture the current view.</div>' : `
        <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">TEMPLATE
          <select id="bop2tpl-id" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
            ${tpls.map(t => '<option value="'+t.id+'">'+t.name+' · saved '+(t.createdAt||'').slice(0,10)+'</option>').join('')}
          </select>
        </label>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px">
          <label style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">FROM
            <input type="date" id="bop2tpl-from" value="${today}" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
          </label>
          <label style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">TO
            <input type="date" id="bop2tpl-to" value="${next}" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
          </label>
        </div>
        <label style="display:flex;align-items:center;gap:7px;font-size:12px;margin-top:10px"><input type="checkbox" id="bop2tpl-overwrite"> Overwrite existing non-charter assignments</label>
        <div style="margin-top:14px;padding:8px 10px;background:#FFF6E5;border-radius:4px;font-size:10px;color:#A05A1A">⚠ Charter slots are always preserved. Existing non-charter assignments are kept unless Overwrite is checked.</div>
      `}
    </div>
    ${tpls.length > 0 ? `
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;display:flex;justify-content:space-between;align-items:center">
      <button onclick="bop2DeleteTemplate()" style="font-size:11px;background:none;border:none;cursor:pointer;color:#a32d2d;font-family:inherit">Delete selected</button>
      <div style="display:flex;gap:8px">
        <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;transition:all .12s" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
        <button onclick="bop2ApplyTemplate()" style="padding:8px 18px;background:#0F6E56;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(15,110,86,.22)">Apply</button>
      </div>
    </div>` : `
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;text-align:right">
      <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Close</button>
    </div>`}
  `;
}
function bop2ApplyTemplate(){
  const tid = document.getElementById('bop2tpl-id').value;
  const from = document.getElementById('bop2tpl-from').value;
  const to = document.getElementById('bop2tpl-to').value;
  const overwrite = document.getElementById('bop2tpl-overwrite').checked;
  const tpl = bop2LoadTemplates().find(t => t.id === tid);
  if(!tpl){ alert('Template not found'); return; }
  if(!from || !to || from > to){ alert('Invalid date range'); return; }
  let applied = 0, skipped = 0, chartered = 0, pastSkip = 0, blocked = 0;
  const start = new Date(from), end = new Date(to);
  for(let d = new Date(start); d <= end; d.setDate(d.getDate()+1)){
    const ds = fmt(d);
    if(bop2GuardPast(ds, true)){ pastSkip++; continue; }   // §bopPastLock
    const dow = d.getDay();
    const slots = tpl.pattern[dow] || {};
    Object.entries(slots).forEach(([bid, op]) => {
      if(!TRIPS[ds]) TRIPS[ds] = {};
      if(opLocked(TRIPS[ds][bid])){ chartered++; return; }                      /* §bkLock */
      if(TRIPS[ds][bid] && !overwrite){ skipped++; return; }
      if(!bop2CanPlace((BOATS||[]).find(x => x.id === bid), op.route, ds)){ blocked++; return; }   /* §bopPier */
      TRIPS[ds][bid] = { route: op.route, type: op.type || 'normal', booked: 0 };
      applied++;
    });
  }
  save('operations');
  bop2CloseModal();
  alert('Applied ' + applied + ' slots from "' + tpl.name + '". Skipped ' + skipped + '. Chartered ' + chartered + '.'
    + (blocked ? (' Not applied ' + blocked + ' (boat at another pier or not available that day).') : '')
    + (pastSkip>0 ? (' ข้าม ' + pastSkip + ' วัน (ผ่านมาแล้ว).') : ''));   // §bopPastLock
  renderOp();
}
function bop2DeleteTemplate(){
  const tid = document.getElementById('bop2tpl-id').value;
  const tpls = bop2LoadTemplates();
  const tpl = tpls.find(t => t.id === tid);
  if(!tpl) return;
  if(!confirm('Delete template "' + tpl.name + '"?')) return;
  bop2SaveTemplates(tpls.filter(t => t.id !== tid));
  bop2CloseModal();
  bop2OpenModal('templates');
}

// ─── #3 SWAP TWO BOATS ──────────────────────────────────────────
function bop2SwapForm(){
  const date = _bop2.selDate || TODAY_STR;
  const assigned = TRIPS[date] ? Object.entries(TRIPS[date]).map(([bid, op]) => {
    const b = BOATS.find(x => x.id === bid);
    const r = ROUTES.find(x => x.id === op.route);
    return { bid: bid, name: (b?.name || bid), routeName: (r?.name || op.route), isCharter: !!op.charterBookingId };
  }).filter(a => !a.isCharter) : [];
  const opts = assigned.map(a => '<option value="'+a.bid+'">'+a.name+' → '+a.routeName+'</option>').join('');
  return `
    <div style="padding:18px 20px;border-bottom:1px solid #eee">
      <div style="font-size:18px;font-weight:700;color:#0F6E56">🔄 Swap boats on a day</div>
      <div style="font-size:11px;color:var(--ink-soft);margin-top:3px">Exchange route assignments between two non-charter boats</div>
    </div>
    <div style="padding:18px 20px;display:grid;gap:12px">
      <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">DATE
        <input type="date" id="bop2sw-date" value="${date}" onchange="_bop2.selDate=this.value;bop2OpenModal('swap')" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
      </label>
      ${assigned.length < 2 ? `<div style="padding:20px;background:#FDE7E7;border-radius:4px;color:#a32d2d;font-size:12px;text-align:center">Only ${assigned.length} non-charter boat(s) assigned this day. Need at least 2 to swap.</div>` : `
        <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">BOAT A
          <select id="bop2sw-a" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">${opts}</select>
        </label>
        <div style="text-align:center;font-size:22px;color:var(--bk-navy)">⇅</div>
        <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">BOAT B
          <select id="bop2sw-b" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">${opts}</select>
        </label>
        <div style="padding:8px 10px;background:#FFF6E5;border-radius:4px;font-size:10px;color:#A05A1A">⚓ Charter slots cannot be swapped — the booking is tied to that specific boat.</div>
      `}
    </div>
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;display:flex;justify-content:flex-end;gap:8px">
      <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;transition:all .12s" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
      ${assigned.length >= 2 ? '<button onclick="bop2ApplySwap()" style="padding:8px 18px;background:#0F6E56;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(15,110,86,.22)">Swap</button>' : ''}
    </div>
  `;
}
function bop2ApplySwap(){
  const date = document.getElementById('bop2sw-date').value;
  const a = document.getElementById('bop2sw-a').value;
  const b = document.getElementById('bop2sw-b').value;
  if(a === b){ alert('Select two different boats'); return; }
  if(bop2GuardPast(date)) return;   // §bopPastLock
  if(!TRIPS[date] || !TRIPS[date][a] || !TRIPS[date][b]){ alert('One or both boats are no longer assigned on this day'); return; }
  if(opLocked(TRIPS[date][a]) || opLocked(TRIPS[date][b])){ alert('Cannot swap a boat that is chartered or held whole'); return; }   /* §bkLock */
  {                                                                            /* §bopPier */
    const _A = (BOATS||[]).find(x => x.id === a), _B = (BOATS||[]).find(x => x.id === b);
    const _wa = bop2PierIssue(_A, TRIPS[date][b].route, date), _wb = bop2PierIssue(_B, TRIPS[date][a].route, date);
    if(_wa || _wb){
      const _x = _wa ? _A : _B, _p = _wa || _wb;
      alert('Cannot swap - ' + ((_x && _x.name) || '?') + ' is at ' + bop2PierEn(_p) + ' on ' + date + ', so it cannot take the other boat\'s programme.');
      return;
    }
  }
  const tmpR = TRIPS[date][a].route, tmpT = TRIPS[date][a].type;
  TRIPS[date][a].route = TRIPS[date][b].route; TRIPS[date][a].type = TRIPS[date][b].type;
  TRIPS[date][b].route = tmpR; TRIPS[date][b].type = tmpT;
  save('operations');
  bop2CloseModal();
  alert('Swapped.');
  renderOp();
}

// ─── §bopReplace · REPLACE A BOAT OVER A DATE RANGE ─────────────
/* §bopReplace (2026-10-12) · owner, Boat Operation ม.ค. 2027 แถว Whale Shark เต็มไปด้วย 🔧 เปลี่ยนเรือ:
     "อันนี้เรา วางเรือไว้ แล้วจู่ๆเรือเสีย ต้องปลดเรือออกทั้งแถวทีเดียวยังไง" → เลือก "เปลี่ยนเป็นเรืออื่น"
   ของเดิมต้อง Unassign แล้ว Assign ใหม่ทีละวัน (Clear month ล้างทุกเรือ ใช้ไม่ได้)
   ต่อวันในช่วง: ช่องของเรือเสียย้ายไปเรือใหม่ (เส้นทาง/ประเภทเดิม) และบุคกิ้งที่จัดลงเรือเสียวันนั้นย้ายตาม
   ไม่แตะวันที่: ผ่านมาแล้ว · เหมาลำ/ล็อคทั้งลำ · เรือใหม่มีงานแล้ว · เรือใหม่อยู่อีกท่า/ไม่พร้อม · คนเกินที่นั่งเรือใหม่
   วันที่ข้าม เลือกได้ว่าจะถอดเรือเสียออก (ไปขึ้น "ต้องจัดเรือ") หรือคงไว้ · ไม่เลือกเรือแทน = ถอดออกอย่างเดียว */
const BOP2_RP_WHY = { past:'วันผ่านมาแล้ว', locked:'เหมาลำ / ล็อคทั้งลำ', busy:'เรือใหม่มีงานแล้ว', pier:'เรือใหม่อยู่อีกท่า',
  status:'เรือใหม่ไม่พร้อม', cap:'คนเกินที่นั่งเรือใหม่', none:'ไม่ได้เลือกเรือแทน' };
function bop2RpNext(ds){ const p=String(ds).split('-').map(Number); return fmt(new Date(p[0], p[1]-1, p[2]+1, 12, 0, 0)); }
function bop2ReplacePlan(fromId, toId, d1, d2){
  const A=(BOATS||[]).find(x=>x && x.id===fromId), B=toId ? (BOATS||[]).find(x=>x && x.id===toId) : null;
  const out={ move:[], skip:[], A:A, B:B };
  if(!A || !d1 || !d2 || d2<d1) return out;
  const tol=(typeof BA_CAP_TOL!=='undefined') ? BA_CAP_TOL : 2;
  for(let d=d1, n=0; d<=d2 && n<400; d=bop2RpNext(d), n++){
    const op=TRIPS[d] && TRIPS[d][fromId]; if(!op) continue;
    const r={ d:d, route:op.route, pax:(typeof baAssignedPax==='function') ? baAssignedPax(d, fromId) : 0 };
    if(bop2IsPast(d)) r.why='past';
    else if(opLocked(op)) r.why='locked';
    else if(!B) r.why='none';
    else if(TRIPS[d][toId]) r.why='busy';
    else if(bop2PierIssue(B, op.route, d)) r.why='pier';
    else if(typeof getCurStatus==='function' && getCurStatus(B, d).s!=='available') r.why='status';
    else if(typeof boatCapFor==='function'){
      const cap=boatCapFor(toId, d), cur=(typeof baAssignedPax==='function') ? baAssignedPax(d, toId) : 0;
      if(cap>0 && r.pax+cur>cap+tol) r.why='cap';
    }
    (r.why ? out.skip : out.move).push(r);
  }
  return out;
}
/* บุคกิ้งที่จัดลงเรือเสียในวันนั้น (ทั้งลำ หรือก้อนที่แยกลำ) ย้ายไปเรือใหม่ · คืนจำนวนบุคกิ้งที่ย้าย */
function bop2RpMoveBookings(d, fromId, toId){
  let n=0;
  (typeof SB_BOOKINGS!=='undefined' ? SB_BOOKINGS : []).forEach(b=>{
    if(!b || ['cancelled','rejected','cancelled_weather'].includes(b.status)) return;
    if(typeof bkHasTripOn==='function' && !bkHasTripOn(b, d)) return;
    if(typeof bkOpsRead!=='function' || typeof bkOpsFor!=='function') return;
    if(typeof bkUpgPromise==='function' && bkUpgPromise(b, d)){ (window._bop2Kept=window._bop2Kept||[]).push((b.voucherRef||b.code||b.id)+' '+d); return; }   /* §upgPromise · สัญญาลูกค้าไว้ = ไม่ย้ายตาม */
    const o=bkOpsRead(b, d); let hit=false;
    if(Array.isArray(o.boatSplits)) o.boatSplits.forEach(s=>{ if(s && s.boatId===fromId){ s.boatId=toId; hit=true; } });
    if(o.boatId===fromId){ bkOpsFor(b, d).boatId=toId; hit=true; }
    if(hit) n++;
  });
  return n;
}
function bop2RpVal(id){ const e=document.getElementById(id); return e ? (e.type==='checkbox' ? e.checked : e.value) : ''; }
function bop2ReplaceForm(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const sel=(_bop2 && _bop2.selDate) || TODAY_STR;
  const from=(sel<TODAY_STR) ? TODAY_STR : sel;
  /* ถึง = วันสุดท้ายของเดือน/สัปดาห์ที่เปิดดูอยู่ · ถ้าเลือกวันนอกช่วงที่ดู ใช้ 30 วันถัดไป */
  const vd=bop2GetDates(); let to=vd[vd.length-1] || from;
  if(to<from){ to=from; for(let i=0;i<30;i++) to=bop2RpNext(to); }
  /* เรือเสียตั้งต้น · ช่องที่เลือกไว้ (🔧) เอาเรือที่ไม่พร้อมของช่องนั้น ไม่งั้นเอาเรือลำแรกของช่องนั้น */
  let pre='';
  const day=TRIPS[sel] || {};
  const inCell=Object.keys(day).filter(bid=>!_bop2.selRoute || (day[bid] && day[bid].route===_bop2.selRoute));
  const bad=inCell.find(bid=>{ const b=(BOATS||[]).find(x=>x.id===bid); return b && typeof getCurStatus==='function' && getCurStatus(b, sel).s!=='available'; });
  pre=bad || inCell[0] || '';
  const boats=(BOATS||[]).filter(b=>b && !b.retired).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  const opt=(b, on)=>'<option value="'+esc(b.id)+'"'+(on?' selected':'')+'>'+esc(b.name)+' · '+bop2PierAbbr(b.pier)+(bop2Cap(b, sel)?(' · '+bop2Cap(b, sel)+' pax'):'')+'</option>';
  const L='display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em';
  const I='display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit';
  return `
    <div style="padding:18px 20px;border-bottom:1px solid #eee">
      <div style="font-size:18px;font-weight:700;color:#0F6E56">🔧 Replace a boat over a date range</div>
      <div style="font-size:11px;color:var(--ink-soft);margin-top:3px">เรือเสีย · ย้ายทุกวันที่จัดไว้ในช่วงนี้ไปเรือลำอื่นทีเดียว · บุคกิ้งที่จัดลงเรือย้ายตาม</div>
    </div>
    <div style="padding:18px 20px;display:grid;gap:12px" oninput="bop2ReplacePreview()" onchange="bop2ReplacePreview()">
      <label style="${L}">BOAT THAT BROKE
        <select id="bop2rp-from" style="${I}">${boats.map(b=>opt(b, b.id===pre)).join('')}</select>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label style="${L}">FROM<input type="date" id="bop2rp-d1" value="${from}" min="${TODAY_STR}" style="${I}"></label>
        <label style="${L}">TO<input type="date" id="bop2rp-d2" value="${to}" min="${TODAY_STR}" style="${I}"></label>
      </div>
      <label style="${L}">REPLACE WITH
        <select id="bop2rp-to" style="${I}"><option value="">— ไม่ใส่เรือแทน · ถอดออกอย่างเดียว —</option>${boats.map(b=>opt(b, false)).join('')}</select>
      </label>
      <label style="display:flex;align-items:center;gap:7px;font-size:12px"><input type="checkbox" id="bop2rp-drop"> วันที่ใส่เรือแทนไม่ได้ ให้ถอดเรือเสียออก (ไปขึ้น "ต้องจัดเรือ")</label>
      <div id="bop2rp-prev" style="padding:9px 11px;background:#F4F8F5;border-radius:6px;font-size:11.5px;line-height:1.5;color:#1A2A33"></div>
    </div>
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;display:flex;justify-content:flex-end;gap:8px">
      <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit">Cancel</button>
      <button id="bop2rp-go" onclick="bop2ApplyReplace()" style="padding:8px 18px;background:#0F6E56;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(15,110,86,.22)">Apply</button>
    </div>
  `;
}
function bop2ReplacePreview(){
  const box=document.getElementById('bop2rp-prev'); if(!box) return;
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const A=bop2RpVal('bop2rp-from'), B=bop2RpVal('bop2rp-to'), d1=bop2RpVal('bop2rp-d1'), d2=bop2RpVal('bop2rp-d2');
  /* ไม่เลือกเรือแทน = ถอดออกอย่างเดียว · ติ๊กให้และล็อคไว้ · เลือกเรือแล้วคืนค่าที่ผู้ใช้ติ๊กเอง (ตั้งต้น = ไม่ติ๊ก) */
  const dl=document.getElementById('bop2rp-drop');
  if(dl){
    if(!B && !dl.disabled){ dl.dataset.u=dl.checked?'1':''; dl.checked=true; dl.disabled=true; }
    else if(B && dl.disabled){ dl.checked=dl.dataset.u==='1'; dl.disabled=false; }
  }
  const drop=bop2RpVal('bop2rp-drop');
  if(A && B && A===B){ box.innerHTML='<b style="color:#A32D2D">เลือกเรือคนละลำ</b>'; return; }
  const P=bop2ReplacePlan(A, B, d1, d2);
  const nm=(P.A && P.A.name) || A, n=P.move.length+P.skip.length;
  if(!n){ box.innerHTML=esc(nm)+' ไม่มีวันที่จัดไว้ในช่วงนี้'; return; }
  const sd=ds=>{ const x=new Date(ds+'T12:00:00'); return x.getDate()+' '+['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'][x.getMonth()]; };
  const g={}; P.skip.forEach(s=>{ (g[s.why]=g[s.why]||[]).push(s.d); });
  const canDrop=P.skip.filter(s=>s.why!=='past' && s.why!=='locked').length;
  let h='<b>'+esc(nm)+'</b> จัดไว้ <b>'+n+'</b> วันในช่วงนี้';
  if(B) h+='<br>✓ เปลี่ยนเป็น <b>'+esc((P.B&&P.B.name)||B)+'</b> ได้ <b>'+P.move.length+'</b> วัน';
  Object.keys(g).forEach(k=>{ h+='<br>· ข้าม '+g[k].length+' วัน · '+BOP2_RP_WHY[k]+' <span style="color:#6B7785">('+g[k].slice(0,6).map(sd).join(', ')+(g[k].length>6?' …':'')+')</span>'; });
  /* §bopOvf · วันที่ที่นั่งจะไม่พอหลังเปลี่ยน/ถอด */
  const _imp=bop2OvfImpact(P.move.map(m=>({ d:m.d, route:m.route })), A, B)
    .concat((drop||!B) ? bop2OvfImpact(P.skip.filter(x=>x.why!=='past' && x.why!=='locked').map(x=>({ d:x.d, route:x.route })), A, null) : [])
    .sort((a,b)=>a.d<b.d?-1:1);
  window._bop2RpImpact=_imp;
  if(canDrop) h+='<br>'+((drop||!B) ? '<b style="color:#A32D2D">ถอดออก '+canDrop+' วัน</b> · ไปขึ้นในรายการ "ต้องจัดเรือ"' : 'วันที่ข้าม ' + canDrop + ' วัน ยังเป็น '+esc(nm)+' อยู่ (ติ๊กด้านบนถ้าจะถอดออก)');
  if(_imp.length) h+='<div style="margin-top:8px;padding:8px 10px;background:#EFF0FC;border:1px solid #BEC2EE;border-radius:8px"><b style="color:#3730A3">&#9888; ที่นั่งไม่พอ '+bop2OvfDays(_imp.map(r=>({dateStr:r.d})))+' วัน หลังเปลี่ยน</b>'+bop2OvfTable(_imp)+'</div>';
  box.innerHTML=h;
}
function bop2ApplyReplace(){
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')) return;
  const A=bop2RpVal('bop2rp-from'), B=bop2RpVal('bop2rp-to'), d1=bop2RpVal('bop2rp-d1'), d2=bop2RpVal('bop2rp-d2');
  const drop=!B || !!bop2RpVal('bop2rp-drop');
  if(!A){ alert('Pick the boat that broke'); return; }
  if(B && A===B){ alert('Pick two different boats'); return; }
  if(!d1 || !d2 || d2<d1){ alert('Check the date range'); return; }
  const P=bop2ReplacePlan(A, B, d1, d2);
  const dropList=drop ? P.skip.filter(s=>s.why!=='past' && s.why!=='locked') : [];
  if(!P.move.length && !dropList.length){ alert('Nothing to change in this range.'); return; }
  const an=(P.A && P.A.name) || A, bn=(P.B && P.B.name) || B;
  if(!confirm((P.move.length ? ('Move '+an+' -> '+bn+' on '+P.move.length+' day(s), with its bookings.\n') : '')
    + (dropList.length ? ('Remove '+an+' from '+dropList.length+' day(s) (no replacement).\n') : '')
    + (P.skip.length-dropList.length>0 ? ('Leave '+(P.skip.length-dropList.length)+' day(s) as they are.\n') : '')
    + ((window._bop2RpImpact||[]).length ? ('\n⚠ ที่นั่งไม่พอ '+window._bop2RpImpact.length+' รอบ: '+window._bop2RpImpact.slice(0,8).map(r=>bop2OvfD(r.d)+' '+r.routeName+' -'+r.over).join(', ')+'\n') : '')   /* §bopOvf */
    + '\nContinue?')) return;
  let nb=0; window._bop2Kept=[];   /* §upgPromise */
  P.move.forEach(m=>{
    TRIPS[m.d][B]=Object.assign({}, TRIPS[m.d][A]);
    delete TRIPS[m.d][A];
    nb+=bop2RpMoveBookings(m.d, A, B);
  });
  dropList.forEach(s=>{ if(TRIPS[s.d] && TRIPS[s.d][A] && !opLocked(TRIPS[s.d][A])){ delete TRIPS[s.d][A]; if(!Object.keys(TRIPS[s.d]).length) delete TRIPS[s.d]; } });
  save('operations');
  if(nb && typeof acctPersistBookings==='function') acctPersistBookings();
  bop2CloseModal();
  alert('Done. ' + (P.move.length ? (P.move.length+' day(s) now on '+bn+' ('+nb+' booking(s) moved). ') : '')
    + (dropList.length ? (dropList.length+' day(s) removed - see the list of trips that need a boat.') : '')
    + ((window._bop2Kept||[]).length ? ('\n\nNOT moved - '+window._bop2Kept.length+' GUARANTEED booking(s) promised '+an+': '+window._bop2Kept.join(', ')+'\nRe-assign each one yourself and tell the customer.') : ''));
  renderOp();
}

// ─── #4 APPLY PATTERN BY WEEKDAY ────────────────────────────────
function bop2UpdateWeekdayBoatOpts(){
  const routeSel = document.getElementById('bop2wp-route');
  const boatSel = document.getElementById('bop2wp-boat');
  if(!routeSel || !boatSel) return;
  const opt = routeSel.options[routeSel.selectedIndex];
  const pier = opt?.dataset.pier;
  if(!pier) return;
  const fromEl = document.getElementById('bop2wp-from');   // §bopBulkDate
  boatSel.innerHTML = bop2AssignBoatOptsFor(pier, (fromEl && fromEl.value) || undefined);
}
function bop2WeekdayPatternForm(){
  const today = (typeof _bop2 !== 'undefined' && _bop2.selDate) || TODAY_STR;   // §bopBulkDate
  const next = fmt(addDays(new Date(today), 30));
  /* §calMarine · Boat Operation เป็นหน้าฝั่งเรือ · §routeKind ระบุชื่อหน้านี้ไว้ตรง ๆ
     ว่าทัวร์บกห้ามเข้า แต่ฟอร์มนี้ไม่เคยกรอง · วัด 2026-09-14 ได้ 57 เส้นทาง (บก 43) */
  const activeRoutes = ROUTES.filter(r => r.active !== false && !laIsLandRoute(r));
  const initialPier = activeRoutes[0]?.pier || 'tublamu';
  const boatOpts = bop2AssignBoatOptsFor(initialPier, today);
  const routeOpts = activeRoutes.map(r => '<option value="'+r.id+'" data-pier="'+r.pier+'">'+r.name+' · '+bop2PierAbbr(r.pier)+'</option>').join('');   // §bopBulkDate
  return `
    <div style="padding:18px 20px;border-bottom:1px solid #eee">
      <div style="font-size:18px;font-weight:700;color:#0F6E56">📅 Apply pattern by weekday</div>
      <div style="font-size:11px;color:var(--ink-soft);margin-top:3px">e.g. "every Mon &amp; Wed in June → Andaman Ryder on Similan"</div>
    </div>
    <div style="padding:18px 20px;display:grid;gap:12px">
      <div>
        <div style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em;margin-bottom:5px">WEEKDAYS (click to select multiple)</div>
        <div id="bop2wp-dow-row" style="display:flex;gap:5px">
          ${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((n,i) => {
            const val = (i+1) % 7;
            const sel = val === 1; // default Monday
            return '<button type="button" data-dow="'+val+'" onclick="this.classList.toggle(\'on\');this.style.background=this.classList.contains(\'on\')?\'var(--bk-navy)\':\'#fff\';this.style.color=this.classList.contains(\'on\')?\'#fff\':\'var(--ink)\'" class="'+(sel?'on':'')+'" style="flex:1;padding:9px 0;border:1px solid var(--border);border-radius:4px;cursor:pointer;font-size:11px;font-weight:600;font-family:inherit;background:'+(sel?'var(--bk-navy)':'#fff')+';color:'+(sel?'#fff':'var(--ink)')+'">'+n+'</button>';
          }).join('')}
        </div>
      </div>
      <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">ROUTE
        <select id="bop2wp-route" onchange="bop2UpdateWeekdayBoatOpts()" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">${routeOpts}</select>
      </label>
      <label style="display:block;font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">BOAT (at route's pier only)
        <select id="bop2wp-boat" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">${boatOpts}</select>
      </label>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <label style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">FROM
          <input type="date" id="bop2wp-from" value="${today}" onchange="bop2UpdateWeekdayBoatOpts()" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
        </label>
        <label style="font-size:11px;font-weight:700;color:var(--ink-soft);letter-spacing:.06em">TO
          <input type="date" id="bop2wp-to" value="${next}" style="display:block;width:100%;padding:8px;font-size:13px;border:1px solid var(--border);border-radius:4px;margin-top:4px;font-family:inherit">
        </label>
      </div>
      <label style="display:flex;align-items:center;gap:7px;font-size:12px"><input type="checkbox" id="bop2wp-overwrite"> Overwrite existing non-charter assignments</label>
    </div>
    <div style="padding:14px 20px;background:#fafafa;border-top:1px solid #eee;display:flex;justify-content:flex-end;gap:8px">
      <button onclick="bop2CloseModal()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;transition:all .12s" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
      <button onclick="bop2ApplyWeekdayPattern()" style="padding:8px 18px;background:#0F6E56;color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(15,110,86,.22)">Apply</button>
    </div>
  `;
}
function bop2ApplyWeekdayPattern(){
  const dowBtns = document.querySelectorAll('#bop2wp-dow-row button.on');
  const dows = Array.from(dowBtns).map(b => parseInt(b.dataset.dow));
  const bid = document.getElementById('bop2wp-boat').value;
  const rid = document.getElementById('bop2wp-route').value;
  const from = document.getElementById('bop2wp-from').value;
  const to = document.getElementById('bop2wp-to').value;
  const overwrite = document.getElementById('bop2wp-overwrite').checked;
  if(dows.length === 0){ alert('Select at least one weekday'); return; }
  if(!bid || !rid || !from || !to || from > to){ alert('Fill all fields with a valid range'); return; }
  const boat = BOATS.find(b => b.id === bid);
  if(!boat){ alert('Boat not found'); return; }
  let applied = 0, skipped = 0, chartered = 0, totalDays = 0, statusBlocked = 0, pastSkip = 0, pierBlocked = 0;
  const start = new Date(from), end = new Date(to);
  for(let d = new Date(start); d <= end; d.setDate(d.getDate()+1)){
    if(!dows.includes(d.getDay())) continue;
    totalDays++;
    const ds = fmt(d);
    if(bop2GuardPast(ds, true)){ pastSkip++; continue; }   // §bopPastLock
    const st = (typeof getCurStatus === 'function') ? getCurStatus(boat, ds).s : 'available';
    if(st !== 'available'){ statusBlocked++; continue; }
    if(bop2PierIssue(boat, rid, ds)){ pierBlocked++; continue; }               /* §bopPier */
    if(!TRIPS[ds]) TRIPS[ds] = {};
    if(opLocked(TRIPS[ds][bid])){ chartered++; continue; }                      /* §bkLock */
    if(TRIPS[ds][bid] && !overwrite){ skipped++; continue; }
    TRIPS[ds][bid] = { route: rid, type: 'normal', booked: 0 };
    applied++;
  }
  save('operations');
  bop2CloseModal();
  const parts = ['Found ' + totalDays + ' matching day(s)', 'Applied ' + applied];
  if(pierBlocked > 0) parts.push(pierBlocked + ' skipped (boat at another pier that day)');   /* §bopPier */
  if(skipped > 0) parts.push(skipped + ' kept existing');
  if(chartered > 0) parts.push(chartered + ' chartered');
  if(statusBlocked > 0) parts.push(statusBlocked + ' skipped (boat not ready)');
  if(pastSkip > 0) parts.push(pastSkip + ' ข้าม (วันผ่านมาแล้ว)');   // §bopPastLock
  alert(parts.join(' · '));
  renderOp();
}

function bop2ShowBulkMenu(ev){
  bop2CloseBulkMenu();
  const btn = ev.currentTarget;
  const rect = btn.getBoundingClientRect();
  const menu = document.createElement('div');
  menu.id = 'bo-bulk-menu';
  menu.style.cssText = 'position:absolute;background:#fff;border:0;border-radius:18px;box-shadow:0 12px 32px rgba(15,110,86,.14),0 2px 6px rgba(0,0,0,.04);padding:8px;min-width:288px;z-index:9998;font-family:"DM Sans",sans-serif;top:'+(rect.bottom+window.scrollY+8)+'px;left:'+Math.max(8, rect.right+window.scrollX-288)+'px';
  const period = _bop2.viewMode === 'month' ? 'month' : 'week';
  const selDateLbl = _bop2.selDate || '—';
  // Build item helper · returns HTML for one row
  const item = (iconBg, iconSvg, title, subtitle, onclick, color) => {
    const txtColor = color || '#1A2A33';
    return '<button '
      + 'onclick="'+onclick+'" '
      + 'onmouseover="this.style.background=\'#F4F8F5\'" onmouseout="this.style.background=\'transparent\'" '
      + 'style="display:flex;align-items:center;gap:11px;width:100%;padding:9px 11px;background:transparent;border:0;border-radius:12px;cursor:pointer;text-align:left;font-family:inherit;transition:background .12s">'
      +   '<span style="display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:10px;background:'+iconBg+';flex-shrink:0">'+iconSvg+'</span>'
      +   '<span style="flex:1;min-width:0">'
      +     '<div style="font-size:12px;font-weight:600;color:'+txtColor+';line-height:1.2">'+title+'</div>'
      +     '<div style="font-size:10px;color:#6B7785;font-weight:500;margin-top:1px;line-height:1.2">'+subtitle+'</div>'
      +   '</span>'
      +   '<span style="color:#A8B5AC;font-size:11px;flex-shrink:0">›</span>'
      + '</button>';
  };
  const sectionLbl = (txt) => '<div style="font-size:9px;font-weight:700;color:#A8B5AC;letter-spacing:.08em;text-transform:uppercase;padding:10px 13px 4px">'+txt+'</div>';
  // SVG icons · monoline 16px
  const iconTarget   = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F6E56" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>';
  const iconCal      = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F6E56" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>';
  const iconBookmark = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F6E56" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>';
  const iconSwap     = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0F6E56" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3l4 4-4 4M20 7H8M8 21l-4-4 4-4M4 17h12"/></svg>';
  const iconCopy     = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A6914" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const iconRefresh  = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A6914" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>';
  const iconTrash    = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C44A36" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>';
  menu.innerHTML = ''
    // Header
    + '<div style="padding:10px 13px 6px">'
    +   '<div style="font-size:14px;font-weight:700;color:#1A2A33;letter-spacing:-.01em">Bulk actions</div>'
    +   '<div style="font-size:10px;color:#6B7785;margin-top:2px">Selected: <b style="color:#0F6E56;font-family:Manrope,sans-serif">'+selDateLbl+'</b></div>'
    + '</div>'
    + sectionLbl('Schedule')
    + item('#DDF0E5', iconTarget,   'Assign boat to range',    'one boat × one route × many days', "bop2CloseBulkMenu();bop2OpenModal('assignRange')")
    + item('#DDF0E5', iconCal,      'Pattern by weekday',      'e.g. every Mon → Andaman Ryder', "bop2CloseBulkMenu();bop2OpenModal('weekdayPattern')")
    + item('#DDF0E5', iconBookmark, 'Templates',               'save / load weekly pattern',     "bop2CloseBulkMenu();bop2OpenModal('templates')")
    + item('#DDF0E5', iconSwap,     'Swap two boats',          'exchange routes on one day',     "bop2CloseBulkMenu();bop2OpenModal('swap')")
    + item('#DDF0E5', iconSwap,     'Replace a boat (range)',  'boat broke · move its days to another boat', "bop2CloseBulkMenu();bop2OpenModal('replaceRange')")
    + sectionLbl('Quick copy')
    + item('#FFF3C4', iconCopy,     'Copy view → next '+period, 'duplicate to following period',  "bop2CloseBulkMenu();bop2CopyWeekToNext()")
    + item('#FFF3C4', iconRefresh,  'Copy selected day → view', 'replicate one day to all',       "bop2CloseBulkMenu();bop2CopyDayToWeek()")
    + sectionLbl('Reset')
    + item('#FFE2DC', iconTrash,    'Clear '+period,            'remove all non-charter slots',   "bop2CloseBulkMenu();bop2ClearWeek()", '#C44A36');
  document.body.appendChild(menu);
  setTimeout(() => document.addEventListener('mousedown', bop2BulkMenuOutside), 0);
}
function bop2BulkMenuOutside(e){
  const m = document.getElementById('bo-bulk-menu');
  if(!m || !m.contains(e.target)) bop2CloseBulkMenu();
}
function bop2CloseBulkMenu(){
  const m = document.getElementById('bo-bulk-menu');
  if(m) m.remove();
  document.removeEventListener('mousedown', bop2BulkMenuOutside);
}
function bop2ShowNeedsList(){
  const list = window._bop2NeedsBoats || [];
  if(list.length === 0){ alert('No unassigned route-days right now.'); return; }
  // Jump to first one and select it
  const first = list[0];
  _bop2.selDate = first.dateStr;
  _bop2.selRoute = first.routeId;
  const lines = list.slice(0,15).map(x => x.dateStr + '  ' + (x.routeName||x.routeId) + '  (' + x.paxCount + ' pax)' + (x.reason==='boat_broken' ? '  ⚠ เรือเสีย/ถอด: '+((x.boats||[]).join(', ')||'-')+' — จัดเรือใหม่' : '  · ยังไม่จัดเรือ'));
  alert('Route-days needing boats (' + list.length + '):\n\n' + lines.join('\n') + (list.length > 15 ? '\n... and ' + (list.length - 15) + ' more' : '') + '\n\nJumping to first one in drill panel.');
  renderOp();
}
function bop2ClearWeek(){
  const dates = bop2GetDates();
  if(!confirm('Clear all NON-CHARTER assignments from ' + dates.length + ' days in view? Charter bookings are preserved.')) return;
  let cleared = 0;
  dates.forEach(d => {
    if(!TRIPS[d]) return;
    Object.keys(TRIPS[d]).forEach(bid => {
      if(opLocked(TRIPS[d][bid])) return;                                       /* §bkLock */
      delete TRIPS[d][bid];
      cleared++;
    });
    if(Object.keys(TRIPS[d]).length === 0) delete TRIPS[d];
  });
  save('operations');
  alert('Cleared ' + cleared + ' assignment(s).');
  renderOp();
}

function renderOp(){
  bop2Init();
  const host = document.getElementById('bop2-host');
  if(!host) return;
  host.innerHTML = bop2RenderShell();
  if(_bop2.dnd && typeof bopDMount==='function') try{ bopDMount(host); }catch(e){ console.error('[bopDnd] render', e); }   /* §bopDnd */
  try{ if(typeof wxAfterRender==='function') wxAfterRender(bop2GetDates()); }catch(e){ console.warn('[wx] after render', e.message); }   /* §wx */
  try{ if(typeof chOwnOpMark==='function') chOwnOpMark(host); }catch(e){ console.warn('[chOwnOp]', e.message); }   /* §chOwnOp · 07-charter.js */
}

function bop2RenderShell(){
  const escapeHTML = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const dates = bop2GetDates();
  const f = new Date(dates[0]), l = new Date(dates[dates.length-1]);
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const WD = ['S','M','T','W','T','F','S']; // short for month mode
  const WDFull = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const periodLbl = _bop2.viewMode === 'week'
    ? `${f.getDate()} ${MON[f.getMonth()]} – ${l.getDate()} ${MON[l.getMonth()]} ${f.getFullYear()}`
    : `${MON[f.getMonth()]} ${f.getFullYear()}`;
  /* §bopMid · ป้ายช่วงเวลาของตัวตาราง · แถบบนสุดอยู่ห่างจากตาราง 300px
     แคปเฉพาะตารางส่งให้คนอื่นแล้วเดือนไม่ติดไปด้วย
     โหมดเดือนใช้ชื่อเดือนเต็ม อ่านทีเดียวจบ ไม่ต้องแปล Sep เอง */
  const MONFULL = ['January','February','March','April','May','June',
                   'July','August','September','October','November','December'];
  const gridPeriodLbl = _bop2.viewMode === 'week'
    ? periodLbl
    : `${MONFULL[f.getMonth()]} ${f.getFullYear()}`;
  const isMonth = _bop2.viewMode === 'month';
  /* §bop3col · ตารางอยู่คอลัมน์กลางที่แคบลงกว่าเดิม · บีบให้ 31 วันพอดีจอ */
  const labelCol = isMonth ? 146 : 200;
  const dayColMin = isMonth ? 22 : 50;
  // Routes filtered by pier
  const allRoutes = ROUTES.filter(r => r.active !== false && !laIsLandRoute(r));   // §otherPier · ทัวร์บกไม่มีเรือให้จัด
  if(typeof laMyPier==='function' && laMyPier()) _bop2.pier=laMyPier();   /* §pierScope · ล็อกท่า */
  const routes = _bop2.pier === 'all' ? allRoutes : allRoutes.filter(r => r.pier === _bop2.pier);
  // Group by pier for display
  const tublamuRoutes = routes.filter(r => r.pier === 'tublamu');
  const panwaRoutes = routes.filter(r => r.pier === 'panwa');
  const ranongRoutes = routes.filter(r => r.pier === 'ranong');
  const hasRanongRoutes = allRoutes.some(r => r.pier === 'ranong');
  // KPI · totals
  let totalPax = 0, totalSlots = 0, deployedBoats = new Set();
  dates.forEach(d => {
    routes.forEach(r => {
      const al = getAllotment(r.id, d);
      totalPax += al.seatsConsumed;
      al.assignedBoats.forEach(a => deployedBoats.add(a.boatId));
      if(al.hasAllotment) totalSlots++;
    });
  });
  // ─── Unassigned scan · used by alert banner ───
  window._bop2NbMemo = {}; window._bop2OvfMemo = {};                            /* §bopNoBoat */
  const needsBoats = bop2RouteDaysNeedingBoats(routes, dates);
  const needsToday = needsBoats.filter(x => x.dateStr === TODAY_STR).length;
  const needsBroken = needsBoats.filter(x => x.reason === 'boat_broken').length;
  window._bop2NeedsBoats = needsBoats; // cached for bop2ShowNeedsList()
  window._bop2FreeMemo = {};                                                     /* §bopOvf */
  const ovf30 = bop2OverflowList(routes, bop2Next30());
  const ovfView = bop2OverflowList(routes, dates);
  if(!ovfView.length) _bop2.ovfOnly = false;
  // ─── Fleet legend boats · only those deployed in current view ───
  const legendBoats = [];
  const seenBoatIds = new Set();
  dates.forEach(d => {
    if(!TRIPS[d]) return;
    Object.entries(TRIPS[d]).forEach(([bid, op]) => {
      if(seenBoatIds.has(bid)) return;
      const b = (typeof BOATS !== 'undefined') ? BOATS.find(x => x.id === bid) : null;
      if(b) { legendBoats.push({ boat: b, isCharter: !!op.charterBookingId || op.type === 'charter' }); seenBoatIds.add(bid); }
    });
  });
  // ─── Fleet status for selected date · used by BULK-row summary + AVAILABLE strip + popover ───
  const _selDate = _bop2.selDate || TODAY_STR;
  const _selDt = new Date(_selDate);
  const _MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const _WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const _selDateLbl = `${_WD[_selDt.getDay()]} ${_MON[_selDt.getMonth()]} ${_selDt.getDate()}`;
  const _fleet = bop2FleetStatus(_selDate);

  return `
    <style>
      /* ─── Mint dashboard palette ─────────────────────────────── */
      /* §bopSkin · เปลือกน้ำเงิน + การ์ดขาวลอย · ค่าเดียวกับ .dv-fr ในหน้า Dashboard */
      #view-operation{padding:18px;background:#16265C;font-family:'DM Sans',sans-serif;color:#1A2A33;min-height:100%}
      #view-operation .bop2-hd{display:flex;align-items:flex-end;justify-content:space-between;margin-bottom:14px;gap:12px;flex-wrap:wrap}
      /* §bopHdr · แถบบนตาม mockup */
      #view-operation .bop2-top{display:flex;align-items:center;gap:9px;margin:-4px 0 13px;flex-wrap:wrap}
      #view-operation .bop2-top-d{font-size:24px;font-weight:800;letter-spacing:-.02em;line-height:1;color:#fff;font-variant-numeric:tabular-nums}
      #view-operation .bop2-top-w{line-height:1.15;display:inline-block}
      #view-operation .bop2-top-w b{display:block;font-size:13px;font-weight:700;color:#fff}
      #view-operation .bop2-top-w i{display:block;font-size:8.5px;font-weight:700;letter-spacing:.14em;color:#9AA2C8;text-transform:uppercase;font-style:normal}
      /* §bopMid · กลางของแถบจริง · flex:1 เดิมคือกลางของช่องที่เหลือ
         ก้อนซ้าย ~350px ก้อนขวา ~470px จึงเบ้ซ้าย ~60px
         ครอบสองข้างแล้วให้กว้างเท่ากัน กลางจึงตรงเอง ไม่ต้องใช้ absolute
         (absolute วัดแล้วชิปทับ wordmark ตั้งแต่ราว 1330px ลงมา) */
      #view-operation .bop2-dbar{flex:1 1 0;display:flex;align-items:center;gap:9px}
      #view-operation .bop2-chips{flex:1 1 0;display:flex;align-items:center;gap:9px;
        flex-wrap:wrap;justify-content:flex-end}
      #view-operation .bop2-top-brand{flex:none;text-align:center;white-space:nowrap}
      #view-operation .bop2-top-brand i{display:block;font-size:9px;font-weight:700;letter-spacing:.34em;
        color:#8E97C4;font-style:normal;margin-bottom:2px;white-space:nowrap}
      #view-operation .bop2-top-brand b{display:block;font-size:16px;font-weight:800;letter-spacing:.30em;
        color:#fff;white-space:nowrap}
      #view-operation .bop2-chip{height:26px;padding:0 12px;border-radius:13px;display:inline-flex;align-items:center;
        font-size:11px;font-weight:700;background:rgba(255,255,255,.10);color:#E8EBF7;border:1px solid rgba(255,255,255,.10)}
      #view-operation .bop2-chip b{font-weight:800;margin-left:5px}
      #view-operation .bop2-chip.g{background:#D8F4E8;color:#0C6B47;border-color:transparent}
      #view-operation .bop2-chip.r{background:#FBE0DD;color:#A8362B;border-color:transparent}
      @media (max-width:1100px){ #view-operation .bop2-top-brand{display:none} }
      #view-operation .bop2-hd h1{font-size:22px;font-weight:800;color:#fff;margin:0 0 2px;letter-spacing:-.015em}
      #view-operation .bop2-hd p{font-size:11.5px;color:#9aa8cf;margin:0;font-weight:500}
      /* Stat tiles */
      /* §bopSkin · การ์ดขาวเหมือนกันหมด · ใส่สีที่ตัวเลขอย่างเดียว ตามหน้า Dashboard
         ค่ามุม/ขอบ/เงา ถอดจาก .dv-c ตรง ๆ · สีพื้นที่เขียนไว้ใน inline style ถูกทับด้วย !important */
      #view-operation .bo-tile{background:#fff !important;color:#1A2A33 !important;
        border:1px solid rgba(0,0,0,.09);border-radius:12px;box-shadow:0 6px 22px rgba(2,10,30,.10);
        padding:13px 15px;min-height:84px;display:flex;flex-direction:column;justify-content:space-between}
      #view-operation .bo-tile-lbl{font-size:9.5px;color:#b0aaa0 !important;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
      #view-operation .bo-tile-num{font-family:'Manrope','DM Mono',monospace;font-size:24px;font-weight:800;line-height:1;color:#3a3a36 !important;letter-spacing:-.02em}
      #view-operation .bo-tile > div:last-child{font-size:9px !important;color:#b6b1a8 !important;font-weight:600}
      /* ใบที่สองกับสาม · ให้สีเฉพาะตัวเลข */
      #view-operation .bo-tile:nth-child(2) .bo-tile-num{color:#0c6b47 !important}
      #view-operation .bo-tile:nth-child(3) .bo-tile-num{color:#12518f !important}
      /* ใบแจ้งเตือน · เก็บพื้นชมพูจาง ๆ ให้ยังสะดุดตา แต่ไม่ตะโกนทั้งใบ */
      #view-operation .bo-tile:nth-child(4){background:linear-gradient(100deg,#fdf4f3,#fff 62%) !important}
      #view-operation .bo-tile:nth-child(4) *{color:#c43a2e !important}
      #view-operation .bo-tile:nth-child(4) > div:last-child{color:#d08a80 !important}
      #view-operation .bo-tile:nth-child(4) div[style*="border-radius:50%"]{background:rgba(196,58,46,.07) !important}
      /* Buttons · pill style */
      #view-operation .bo-btn{padding:7px 14px;font-size:11px;font-weight:600;background:#fff;border:1px solid rgba(15,110,86,.18);border-radius:22px;cursor:pointer;font-family:inherit;color:#0F6E56;transition:all .15s}
      #view-operation .bo-btn:hover{background:#DDF0E5;border-color:#0F6E56}
      #view-operation .bo-btn.primary{background:#0F6E56;color:#fff;border-color:#0F6E56}
      #view-operation .bo-btn.primary:hover{background:#0B5946}
      #view-operation .bo-btn.icon{width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:13px}
      /* Pill segmented toggle */
      #view-operation .bo-seg{display:inline-flex;background:#F1F5F1;border-radius:18px;padding:3px}
      #view-operation .bo-seg button{background:transparent;border:0;padding:5px 14px;border-radius:14px;font-size:11px;font-weight:600;color:#6B7785;cursor:pointer;font-family:inherit;transition:all .12s}
      #view-operation .bo-seg button.on{background:#0F6E56;color:#fff;box-shadow:0 1px 3px rgba(15,110,86,.18)}
      /* Pier filter pills */
      #view-operation .bo-pier-pill{padding:6px 14px;font-size:11px;font-weight:600;background:#fff;border:1px solid rgba(0,0,0,.07);border-radius:16px;cursor:pointer;color:#6B7785;font-family:inherit;transition:all .12s}
      #view-operation .bo-pier-pill:hover{border-color:#0F6E56;color:#0F6E56}
      #view-operation .bo-pier-pill.on{background:#0F6E56;color:#fff;border-color:#0F6E56}
      /* Card · main container */
      #view-operation .bo-card{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;
        box-shadow:0 6px 22px rgba(2,10,30,.10);padding:13px 15px}
      /* Heatmap · soft pastel rounded */
      #view-operation .bop2-grid{display:grid;gap:5px;background:transparent;border:0;border-radius:0;overflow:visible;margin:0}
      #view-operation .bop2-cell{background:transparent;padding:5px 6px;font-size:11px;line-height:1.3;min-height:36px;display:flex;align-items:center;justify-content:center;border-radius:0;border:0}
      #view-operation .bop2-cell-h{background:transparent;font-weight:600;font-size:10px;color:#6B7785;letter-spacing:.04em;min-height:0;padding:0}
      #view-operation .bop2-cell-route{justify-content:flex-start;font-weight:600;font-size:11px;cursor:default;background:transparent;padding:6px 8px;color:#1A2A33}
      #view-operation .bop2-cell-day{cursor:pointer;font-family:'Manrope','DM Mono',monospace;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;letter-spacing:-.01em;transition:transform .12s}
      #view-operation .bop2-cell-day:hover{transform:scale(1.04);z-index:1}
      #view-operation .bop2-cell-day{border-radius:8px !important}
      #view-operation .bop2-cell-day.sel{box-shadow:0 0 0 2px #173a2c;font-weight:700}
      #view-operation .bop2-cell-pier{background:transparent;font-size:9px;color:#6B7785;font-weight:700;letter-spacing:.08em;padding:10px 4px 4px}
      /* Day header circular pill */
      #view-operation .bo-day-h{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 2px;cursor:default}
      #view-operation .bo-day-h .wd{font-size:9px;color:#6B7785;font-weight:500}
      #view-operation .bo-day-h .num{width:25px;height:25px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Manrope','DM Mono',monospace;font-size:10.5px;font-weight:700;color:#8a837a;background:#f1eee9;transition:all .12s}
      #view-operation .bo-day-h.today .wd{color:#0F6E56;font-weight:700}
      #view-operation .bo-day-h.today .num{background:#0F6E56;color:#fff;font-weight:800}
      #view-operation .bo-day-h.sel .wd{color:#0c6b47;font-weight:700}
      /* §bopSkin · วันที่เลือก เดิมเป็นเหลืองสด · เปลี่ยนเป็นเขียวเข้มให้เข้าชุดกับปุ่มหลัก */
      #view-operation .bo-day-h.sel .num{background:#173a2c;color:#fff;font-weight:800;box-shadow:0 0 0 3px #d8f4e8}
      #view-operation .bo-day-h.alert .wd{color:#C44A36;font-weight:700}
      /* §bopSkin · เดิมเป็นวงส้มทึบ · ทั้งเดือนที่ยังไม่ได้จัดเรือเลยดูเหมือนไฟไหม้
         เปลี่ยนเป็นพื้นชมพูอ่อนตัวอักษรแดง · ยังเห็นชัดแต่ไม่กลบวันอื่น */
      #view-operation .bo-day-h.alert .num{background:#fbe0dd;color:#c43a2e;font-weight:800}
      /* Bulk dropdown */
      #view-operation #bo-bulk-menu{position:absolute;background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:6px;min-width:240px;z-index:500;font-family:inherit}
      #view-operation #bo-bulk-menu button{display:flex;align-items:center;gap:9px;width:100%;padding:8px 12px;background:transparent;border:0;border-radius:8px;font-size:11px;font-weight:600;color:#1A2A33;cursor:pointer;text-align:left;font-family:inherit}
      #view-operation #bo-bulk-menu button:hover{background:#F1F5F1}
      #view-operation #bo-bulk-menu .sep{height:1px;background:#E5EDE7;margin:4px 8px}
      /* Legend */
      #view-operation .bo-legend{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:10px;color:#9b9088}
      /* §bopSkin · ตัวหนังสือที่ลอยอยู่บนพื้นน้ำเงิน ต้องอ่านออก */
      #view-operation > .bop2-hd p, #view-operation > div > .bo-pier-pill{color:inherit}
      #view-operation .bo-legend-chip{display:inline-flex;align-items:center;gap:5px;color:#1A2A33;font-weight:500}
      #view-operation .bo-legend-chip span.box{width:11px;height:11px;border-radius:3px}
      /* ─── §bopMob · จอแคบ ─────────────────────────────────────
         heatmap เดือนกว้าง ~1,000px เสมอ · บนมือถือมันคือการเลื่อนแนวนอน
         พอเลื่อนไปสองวันชื่อเส้นทางก็หลุดจอ เหลือแต่ตัวเลขที่ไม่รู้ว่าแถวของใคร
         → ตรึงคอลัมน์ชื่อไว้ซ้าย · บีบคอลัมน์วันให้เห็นได้มากขึ้นอีก 2 วัน */
      @media (max-width:820px){
        #view-operation{padding:12px 10px}
        /* !important จำเป็น · ค่าตั้งต้นเขียนไว้ใน inline style ซึ่งชนะ stylesheet เสมอถ้าไม่ประกาศ important */
        #view-operation .bop2-grid.is-month{--bop2-label:112px !important;--bop2-day:24px !important}
        #view-operation .bop2-grid.is-week{--bop2-label:132px !important;--bop2-day:44px !important}
        #view-operation .bop2-cell-route,
        #view-operation .bop2-cell-h:first-child{position:sticky;left:0;z-index:3;background:#fff}
        #view-operation .bop2-cell-pier{justify-content:flex-start;padding-left:0}
        #view-operation .bop2-cell-pier > span{position:sticky;left:0;background:#fff;padding:3px 8px 3px 2px;border-radius:6px}
      }
    </style>
    <!-- §bopHdr · แถบบนตาม mockup · วันที่ซ้าย wordmark กลาง ชิปสรุปขวา -->
    <div class="bop2-top">
      <span class="bop2-dbar">
      <button class="bo-btn icon" onclick="bop2ShiftWeek(-7)" title="${isMonth?'เดือนก่อนหน้า':'สัปดาห์ก่อนหน้า'}">&lsaquo;</button>
      <span class="bop2-top-d">${(new Date(_selDate)).getDate()}</span>
      <span class="bop2-top-w">
        <b>${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][(new Date(_selDate)).getDay()]}</b>
        <i>${escapeHTML(periodLbl)}</i>
      </span>
      <button class="bo-btn icon" onclick="bop2ShiftWeek(7)" title="${isMonth?'เดือนถัดไป':'สัปดาห์ถัดไป'}">&rsaquo;</button>
      <button class="bo-btn primary" onclick="bop2GoToday()" style="margin-left:2px">Today</button>
      </span>

      <!-- §rcSkin · ช่องกลาง = "คุณอยู่หน้าไหน" · แบรนด์เป็นตัวเล็กคร่อมบน
           ต้องเปลี่ยนพร้อมหน้า Re-confirm ไม่งั้นสองหน้าใช้กติกาคนละอย่าง -->
      <span class="bop2-top-brand"><i>LOVE ANDAMAN</i><b>BOAT OPERATION</b></span>

      <span class="bop2-chips">
      <span class="bop2-chip">${isMonth?'ทริปเดือนนี้':'ทริปสัปดาห์นี้'}<b>${totalSlots}</b></span>
      <span class="bop2-chip g">เรือออกงาน<b>${deployedBoats.size}/${BOATS.filter(b=>!b.retired).length}</b></span>
      <span class="bop2-chip">pax<b>${totalPax}</b></span>
      ${needsBoats.length
        ? `<span class="bop2-chip r" onclick="bop2ShowNeedsList()" style="cursor:pointer">&#9888; ยังไม่มีเรือ<b>${needsBoats.length}</b> &rsaquo;</span>`
        : `<span class="bop2-chip g">&#10003; มีเรือครบ</span>`}
      ${(() => { const _n = bop2SwList(dates).length; return _n ? `<span class="bop2-chip" onclick="bop2SwLogOpen()" style="cursor:pointer;background:#EFF0FC;color:#3730A3;border-color:#BEC2EE" title="เรือเสียกลางทาง · ส่งเรือลำอื่นไปเปลี่ยน · ช่วงที่ดูอยู่">&#128257; เปลี่ยนกลางทาง<b>${_n}</b> &rsaquo;</span>` : ''; })()}
      ${ovf30.length ? `<span class="bop2-chip" onclick="bop2OvfGo('${ovf30[0].routeId}','${ovf30[0].dateStr}')" style="cursor:pointer;background:#EFF0FC;color:#3730A3;border-color:#BEC2EE" title="ลูกค้าเกินที่นั่งของเรือที่วิ่งได้ · 30 วันข้างหน้า">&#9888; ที่นั่งไม่พอ<b>${bop2OvfDays(ovf30)}</b> วัน &rsaquo;</span>` : ''}
      </span>
    </div>

    <!-- §bop3col · Main 3-col layout · ซ้ายสถิติ กลางตาราง ขวากองเรือ -->
    <div class="bop2-3col" style="display:grid;grid-template-columns:272px minmax(0,1fr) 306px;gap:13px;align-items:start">

    <!-- §bopMock · Col 1 · การ์ดสรุปใบเดียว โครงเดียวกับ Boat Operating ในหน้า Dashboard -->
    <div style="display:flex;flex-direction:column;gap:13px">

      <div class="bo-card" style="padding:0">
        <div style="display:flex;align-items:center;gap:8px;padding:11px 13px 9px">
          <span style="font-size:13.5px;font-weight:800;color:#12518F;letter-spacing:-.01em">Boat Operation</span>
          <span style="flex:1"></span>
          <span style="font-size:9.5px;font-weight:800;padding:3px 9px;border-radius:8px;background:#E6F4EE;color:#0F6E56">${deployedBoats.size} / ${BOATS.filter(b=>!b.retired).length} พร้อม</span>
        </div>
        <div style="display:flex;padding:2px 4px 12px">
          <div style="flex:1;text-align:center;padding:0 4px;border-right:1px solid rgba(0,0,0,.05)">
            <span style="font-size:21px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:#3A3A36;display:block;line-height:1.1">${totalSlots}</span>
            <span style="font-size:9.5px;font-weight:600;color:#9B9088;display:block;margin-top:3px">${isMonth?'ทริปเดือนนี้':'ทริปสัปดาห์นี้'}</span>
            <span style="font-size:9px;font-weight:600;color:#B6B1A8;display:block">${allRoutes.length} เส้นทาง</span>
          </div>
          <div style="flex:1;text-align:center;padding:0 4px;border-right:1px solid rgba(0,0,0,.05)">
            <span style="font-size:21px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:#0C6B47;display:block;line-height:1.1">${totalPax}</span>
            <span style="font-size:9.5px;font-weight:600;color:#9B9088;display:block;margin-top:3px">pax</span>
            <span style="font-size:9px;font-weight:600;color:#B6B1A8;display:block">${totalSlots} ช่อง</span>
          </div>
          <div style="flex:1;text-align:center;padding:0 4px;${needsBoats.length?'cursor:pointer':''}" ${needsBoats.length?'onclick="bop2ShowNeedsList()"':''}>
            <span style="font-size:21px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:${needsBoats.length?'#C43A2E':'#B6B1A8'};display:block;line-height:1.1">${needsBoats.length}</span>
            <span style="font-size:9.5px;font-weight:600;color:#9B9088;display:block;margin-top:3px">ยังไม่มีเรือ</span>
            <span style="font-size:9px;font-weight:600;color:#B6B1A8;display:block">route-day</span>
          </div>
        </div>
        <div style="font-size:9.5px;font-weight:800;color:#B0AAA0;letter-spacing:.07em;padding:0 13px 5px;text-transform:uppercase">ท่าเรือ</div>
        ${[['tublamu','TL','Tub Lamu','#185FA5',tublamuRoutes.length],
           ['panwa','VP','Visit Panwa','#0F6E56',panwaRoutes.length],
           ['ranong','RN','Ranong','#BA7517',ranongRoutes.length]]
          .filter(p => p[4] > 0 || p[0] === _bop2.pier)
          .map(p => {
            const nB = BOATS.filter(b => !b.retired && (typeof getBoatCurrentPier==='function' ? getBoatCurrentPier(b,_selDate) : b.pier) === p[0]).length;
            return `<div style="display:flex;align-items:center;gap:9px;padding:7px 13px;border-top:1px solid rgba(0,0,0,.05);cursor:pointer" onclick="bop2SetPier('${p[0]}')">
              <span style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font:800 9px/1 'DM Sans';color:#fff;flex-shrink:0;background:${p[3]}">${p[1]}</span>
              <span style="flex:1;min-width:0">
                <span style="font-size:12px;font-weight:800;color:#2C2C2A;display:block">${p[2]}</span>
                <span style="font-size:9.5px;font-weight:600;color:#9B9088">${p[4]} เส้นทาง · ${nB} ลำ</span>
              </span>
              <span style="font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;color:${nB?'#0C6B47':'#B6B1A8'}">${nB}<small style="font-size:8.5px;font-weight:600;color:#B6B1A8;display:block;text-align:right">ลำ</small></span>
            </div>`;
          }).join('')}
      </div>

      <!-- §bop3col · เรือที่ออกวันนี้ · สร้างจาก _fleet.assigned ที่คำนวณไว้แล้ว
           ของเดิมข้อมูลนี้ซ่อนอยู่ในแผงขวาที่ต้องเลื่อนลงไปดู -->
      <div class="bo-card" style="padding:0">
        <div style="display:flex;align-items:center;gap:8px;padding:11px 13px 9px">
          <span style="font-size:13.5px;font-weight:800;color:#12518F;letter-spacing:-.01em">เรือที่ออกวันนี้</span>
          <span style="flex:1"></span>
          <span style="font-size:9.5px;font-weight:800;padding:3px 9px;border-radius:8px;background:#F2EFEA;color:#9B9088">${_fleet.assigned.length} ลำ</span>
        </div>
        ${_fleet.assigned.length ? (() => {
          /* §bopOutPier (2026-10-03) · ผู้ใช้ขอ "แยกท่าเรือ แล้วแบ่งเรือออกมา แต่ไม่ต้องใหญ่มาก"
             ของเดิมเรือทุกท่าเรียงปนกันเป็นรายการเดียว · จัดกลุ่มตามท่าที่เรือออก (ท่าของเส้นทางที่วางไว้
             ไม่มีเส้นทางจึงถอยไปใช้ท่าที่เรืออยู่วันนั้น) · หัวกลุ่มเป็นแถบบาง ๆ บรรทัดเดียว: ชื่อท่า · จำนวนลำ · pax รวม
             ลำดับท่าตาม laPierRank (ทับละมุ → พันวา → ระนอง) · ลำดับเรือในท่าเท่าเดิม */
          const _pOf = a => (a.route && a.route.pier) || getBoatCurrentPier(a.boat, _selDate) || 'other';
          const _g = {}, _ord = [];
          _fleet.assigned.forEach(a => { const p = _pOf(a); if(!_g[p]){ _g[p] = []; _ord.push(p); } _g[p].push(a); });
          _ord.sort((x, y) => ((typeof laPierRank==='function') ? laPierRank(x) - laPierRank(y) : 0));
          return _ord.map(p => `
        <div data-bopout-pier="${p}" data-n="${_g[p].length}" style="display:flex;align-items:center;gap:6px;padding:4px 13px;background:#F6F8FB;border-top:1px solid rgba(0,0,0,.05);font-size:9px;font-weight:800;letter-spacing:.07em;text-transform:uppercase;color:#12518F">
          <span>${escapeHTML((typeof PIER_LABELS!=='undefined' && PIER_LABELS[p]) || ((typeof laPierName==='function') ? laPierName(p) : p))}</span>
          <span style="flex:1"></span>
          <span style="font-weight:700;letter-spacing:0;text-transform:none;color:#6B7785">${_g[p].length} ลำ · ${_g[p].reduce((t, a) => t + (+a.seats||0), 0)} pax</span>
        </div>` + _g[p].map(a => `
        <div data-bopout-boat="${a.boat.id}" data-pier="${p}" style="display:flex;align-items:center;gap:9px;padding:7px 13px;border-top:1px solid rgba(0,0,0,.05)">
          <span style="width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font:800 9px/1 'DM Sans';color:#fff;flex-shrink:0;background:${a.isCharter?'#6B289A':bop2BoatColor(a.boat.id)}">${escapeHTML(String(a.boat.name||'').replace(/[^A-Za-z0-9]/g,'').slice(0,2).toUpperCase()||'--')}</span>
          <span style="flex:1;min-width:0">
            <span style="font-size:12px;font-weight:800;color:#2C2C2A;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.isCharter?'⚓ ':''}${escapeHTML(a.boat.name||'')}</span>
            <span style="font-size:9.5px;font-weight:600;color:#9B9088;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHTML((a.route&&a.route.name)||'—')}</span>${(() => {   /* §bopPier */
              const _wp = a.route ? bop2PierIssue(a.boat, a.route.id, _selDate) : '';
              return _wp ? `<span class="bop2-pier-warn" title="Boat Status puts this boat at ${escapeHTML(bop2PierEn(_wp))} on this day - change the boat, or fix the pier in Boat Status" style="font-size:9.5px;font-weight:800;color:#A32D2D;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">&#9888; อยู่ ${escapeHTML(bop2PierEn(_wp))} วันนี้ · ต้องเปลี่ยนเรือ</span>` : ''; })()}
          </span>
          <span style="font-size:15px;font-weight:800;font-variant-numeric:tabular-nums;color:${a.seats>0?'#0C6B47':'#B6B1A8'};flex-shrink:0;text-align:right">${a.seats}<small style="font-size:8.5px;font-weight:600;color:#B6B1A8;display:block">/${a.capacity}</small></span>
        </div>`).join('')).join(''); })() : `<div style="padding:11px 13px 14px;font-size:11px;color:#9B9088;font-style:italic;border-top:1px solid rgba(0,0,0,.05)">ยังไม่มีเรือออกวันนี้</div>`}
      </div>
    </div>

    <!-- Col 2 · ตาราง · ปุ่มกรองท่าย้ายเข้ามาอยู่ในการ์ดเดียวกัน
         เพราะมันกรองเฉพาะตาราง ของเดิมลอยอยู่นอกการ์ดเลยอ่านเหมือนกรองทั้งหน้า -->
    <div class="bo-card" style="padding:0 14px 10px">
      <!-- §bopTb (2026-11-16) · owner: "ปรับตรงนี้ให้กระชับหน่อย และจัดกรุ๊ปให้ใช้งานง่าย มันเริ่มรก"
           เดิม 3 ชั้น (หัว · ปุ่ม 9 ตัวเรียงยาว · สัญลักษณ์ 2 บรรทัด) → แถวเดียว จัดเป็น 3 กลุ่ม
             ท่า (segmented) · มุมมอง Week / Month / ลาก (segmented) · เครื่องมือ (Bulk · Cancelled · สัญลักษณ์)
           สัญลักษณ์พับไว้เป็นค่าตั้งต้น กดเปิดได้ จำค่าไว้ในเครื่อง · ปุ่ม "ที่นั่งไม่พอ" เป็นปุ่มกดจึงย้ายมาอยู่แถวนี้ -->
      <style>
        #view-operation .bop-tb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:11px 0 10px}
        #view-operation .bop-tt{font-size:13.5px;font-weight:800;color:#12518F;letter-spacing:-.01em;white-space:nowrap}
        #view-operation .bop-mo{font-size:11.5px;font-weight:800;color:#0F6E56;letter-spacing:.06em;background:#E4F2EB;padding:3px 9px;border-radius:8px;text-transform:uppercase;white-space:nowrap}
        #view-operation .bop-sg{display:inline-flex;align-items:center;background:#F1F4F2;border-radius:999px;padding:3px;gap:2px}
        #view-operation .bop-sg span{padding:5px 12px;border-radius:999px;font-size:12px;font-weight:600;color:#4B5563;cursor:pointer;white-space:nowrap;line-height:1.2}
        #view-operation .bop-sg span:hover{color:#1C4A30}
        #view-operation .bop-sg span.on{background:#1C4A30;color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.18)}
        #view-operation .bop-tl{border:1px solid #E2E5E1;background:#fff;border-radius:999px;padding:5px 11px;font-size:11.5px;font-weight:600;color:#4B5563;cursor:pointer;white-space:nowrap}
        #view-operation .bop-tl:hover{border-color:#B7C7BD;color:#1C4A30}
        #view-operation .bop-tl.on{background:#F1F4F2}
        #view-operation .bop-ovf{cursor:pointer}
        #view-operation .bo-legend.bop-lg{margin:0 0 10px;padding:8px 10px;border-radius:10px;background:#FAFAF8;border:1px solid #EFEDE8}
      </style>
      <div class="bop-tb">
        <span class="bop-tt">ตารางจัดเรือ</span>
        <span class="bop-mo">${_bop2.dnd ? '7 DAYS' : escapeHTML(gridPeriodLbl)}</span>
        <span class="bop-sg">${((typeof laPierScoped==='function')&&laPierScoped()) ? `<span class="on">${_bop2.pier==='tublamu'?'Tub Lamu':_bop2.pier==='panwa'?'Visit Panwa':'Ranong'}</span>` : `
          <span class="${_bop2.pier==='all'?'on':''}" onclick="bop2SetPier('all')">All piers</span>
          <span class="${_bop2.pier==='tublamu'?'on':''}" onclick="bop2SetPier('tublamu')">Tub Lamu</span>
          <span class="${_bop2.pier==='panwa'?'on':''}" onclick="bop2SetPier('panwa')">Visit Panwa</span>
          ${hasRanongRoutes || _bop2.pier==='ranong' ? `<span class="${_bop2.pier==='ranong'?'on':''}" onclick="bop2SetPier('ranong')">Ranong</span>` : ''}`}</span>
        <span class="bop-sg">
          <span class="${(!isMonth&&!_bop2.dnd)?'on':''}" onclick="bop2SetViewMode('week')">Week</span>
          <span class="${(isMonth&&!_bop2.dnd)?'on':''}" onclick="bop2SetViewMode('month')">Month</span>
          <span class="${_bop2.dnd?'on':''}" onclick="${_bop2.dnd?'':'bopDToggle()'}" title="จัดเรือแบบลาก · 7 วัน · ลากชื่อเรือเพื่อจัดหรือสลับ">ลากจัดเรือ</span>
        </span>
        ${ovfView.length ? `<span class="bo-legend-chip bop-ovf" onclick="bop2OvfToggle()" title="กดเพื่อจางช่องอื่น ดูเฉพาะวันที่ที่นั่งไม่พอ" style="cursor:pointer;border-radius:8px;padding:2px 7px;${_bop2.ovfOnly?'background:#3730A3;color:#fff':'background:#EFF0FC;color:#3730A3'}"><span class="box" style="background:#EFF0FC;border:2px solid #3730A3"></span>ที่นั่งไม่พอ · ${_bop2.ovfOnly?'ดูทั้งหมด':('ดูเฉพาะ '+ovfView.length)}</span>` : ''}
        <span style="flex:1"></span>
        <span class="bop-tl" onclick="bop2ShowBulkMenu(event)">+ Bulk</span>
        ${typeof tcxHistOpen==='function'?'<span class="bop-tl" onclick="tcxHistOpen()" title="Cancelled trips · reasons and history">Cancelled trips</span>':''}
        ${_bop2.dnd ? '' : `<span class="bop-tl ${bop2LgOpen()?'on':''}" onclick="bop2LgTog()">สัญลักษณ์ ${bop2LgOpen()?'▴':'▾'}</span>`}
      </div>
      ${(!_bop2.dnd && bop2LgOpen()) ? `<div class="bo-legend bop-lg">
        <span class="bo-legend-chip" style="font-weight:700;color:#6B7785">pax ที่จองแล้ว · สีตาม % ที่ขายได้</span>
        <!-- §bop3col · legend ชุดเดียวกับปฏิทิน Seats available ในหน้า Dashboard -->
        <span class="bo-legend-chip"><span class="box" style="background:#CFE9AC"></span>เต็ม</span>
        <span class="bo-legend-chip"><span class="box" style="background:#E8F5D8"></span>ขายดี</span>
        <span class="bo-legend-chip"><span class="box" style="background:#FAF0C8"></span>กลาง ๆ</span>
        <span class="bo-legend-chip"><span class="box" style="background:#FBE1C6"></span>ขายได้น้อย</span>
        <span class="bo-legend-chip"><span class="box" style="background:#FBE9E9"></span>ว่างเยอะ</span>
        <span class="bo-legend-chip"><span class="box" style="background:#EFE9FA"></span>⚓ เหมาลำ</span>
        <span class="bo-legend-chip"><span class="box" style="background:#E4F2EB;border:1px dashed #8FCFB4"></span>${laT('เรือว่าง · ยังไม่จัด')}</span>
        <span class="bo-legend-chip"><span class="box" style="background:#FBE4E0;color:#C44A36;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:9px;line-height:1">—</span>Closed</span>
        <span class="bo-legend-chip"><span class="box" style="background:repeating-linear-gradient(45deg,#FFE2DC,#FFE2DC 3px,#fff 3px,#fff 6px);border:1px dashed #C44A36"></span>No boat ⚠</span>
        ${typeof TCX_R!=='undefined'?Object.keys(TCX_R).map(k=>`<span class="bo-legend-chip"><span class="box" style="background:${TCX_R[k].bg};border:1px solid ${TCX_R[k].bd};color:${TCX_R[k].fg};display:inline-flex;align-items:center;justify-content:center;font-size:9px;line-height:1">${TCX_R[k].ic}</span>CXL ${TCX_R[k].en.toLowerCase()}</span>`).join('')+'<span class="bo-legend-chip"><span class="box" style="background:#fff;border:1.5px dashed #C53A2E"></span>Below break-even (3 days)</span>':''}
        <span class="bo-legend-chip"><span class="box" style="background:#3730A3;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:8px;line-height:1">&#128257;</span>เปลี่ยนเรือกลางทาง</span>
        <style>#view-operation .bop2-grid.ovf-only .bop2-cell-day[data-route]:not([data-ovf]){opacity:.25}</style>
        <span class="bo-legend-chip"><span class="box" style="background:repeating-linear-gradient(45deg,#FBE3BE,#FBE3BE 3px,#fff 3px,#fff 6px);border:1px dashed #BA7517"></span>&#128295; เปลี่ยนเรือ</span>
        ${legendBoats.length > 0 ? `<span style="margin-left:auto;font-size:10px;color:#6B7785;font-weight:600">${legendBoats.length} boat${legendBoats.length===1?'':'s'} in view</span>` : ''}
      </div>` : ''}
      ${bop2OvfBanner(ovf30)}
      ${typeof tcxBelowBannerLazy==='function'?tcxBelowBannerLazy(tublamuRoutes.concat(panwaRoutes, ranongRoutes)):(typeof tcxBelowBanner==='function'?tcxBelowBanner(tublamuRoutes.concat(panwaRoutes, ranongRoutes)):'')}
      <div style="overflow-x:auto">
      <div class="bop2-grid ${isMonth?'is-month':'is-week'}${_bop2.ovfOnly?' ovf-only':''}" style="position:relative;--bop2-label:${labelCol}px;--bop2-day:${dayColMin}px;grid-template-columns:var(--bop2-label) repeat(${dates.length}, minmax(var(--bop2-day), 1fr));min-width:calc(var(--bop2-label) + ${dates.length} * (var(--bop2-day) + 5px))">
        <div class="bop2-cell bop2-cell-h">Route</div>
        ${dates.map(d => {
          const dt = new Date(d);
          const isToday = d === TODAY_STR;
          const isSel = d === _bop2.selDate;
          const needs = needsBoats.some(x => x.dateStr === d);
          const wkLbl = isMonth ? WD[dt.getDay()] : WDFull[dt.getDay()];
          const cls = isToday ? 'today' : (isSel ? 'sel' : (needs ? 'alert' : ''));
          return `<div class="bo-day-h ${cls}" onclick="bop2SelectDate('${d}')" style="cursor:pointer" title="เลือกวันที่ ${d}"><div class="wd">${wkLbl}</div><div class="num">${dt.getDate()}</div></div>`;
        }).join('')}
        ${(() => { window._bop2FreeMemo = {}; return ''; })()}
        ${tublamuRoutes.length ? `<div class="bop2-cell bop2-cell-pier" style="grid-column:1/-1"><span>TUB LAMU · ${tublamuRoutes.length} route${tublamuRoutes.length===1?'':'s'}</span></div>` : ''}
        ${tublamuRoutes.map(r => (typeof wxRowFor==='function' ? wxRowFor(r, dates, tublamuRoutes) : '') + bop2RenderHeatmapRow(r, dates)).join('')}
        ${tublamuRoutes.length ? bop2RenderFreeRow('tublamu', dates) : ''}
        ${panwaRoutes.length ? `<div class="bop2-cell bop2-cell-pier" style="grid-column:1/-1"><span>VISIT PANWA · ${panwaRoutes.length} route${panwaRoutes.length===1?'':'s'}</span></div>` : ''}
        ${panwaRoutes.map(r => (typeof wxRowFor==='function' ? wxRowFor(r, dates, panwaRoutes) : '') + bop2RenderHeatmapRow(r, dates)).join('')}
        ${panwaRoutes.length ? bop2RenderFreeRow('panwa', dates) : ''}
        ${ranongRoutes.length ? `<div class="bop2-cell bop2-cell-pier" style="grid-column:1/-1"><span>RANONG · ${ranongRoutes.length} route${ranongRoutes.length===1?'':'s'}</span></div>` : ''}
        ${ranongRoutes.map(r => (typeof wxRowFor==='function' ? wxRowFor(r, dates, ranongRoutes) : '') + bop2RenderHeatmapRow(r, dates)).join('')}
        ${ranongRoutes.length ? bop2RenderFreeRow('ranong', dates) : ''}
        ${(() => {
          /* §bopColMark · กรอบครอบทั้งคอลัมน์ ตั้งแต่หัววันที่ถึงแถวสุดท้าย
             ของเดิมทำเครื่องหมายไว้ที่หัวคอลัมน์อย่างเดียว · ไล่สายตาลงมาสองสามแถว
             ก็ไม่รู้แล้วว่าอยู่คอลัมน์ไหน · โหมดเดือน 31 วันหลงง่ายมาก

             ทำเป็น overlay absolute ในตัวตาราง · top:0;bottom:0
             กินความสูงจริงของตารางเองโดยไม่ต้องรู้ว่ามีกี่แถว
             (ใช้ grid-row:1/-1 ไม่ได้ ตารางนี้ไม่ได้ประกาศ grid-template-rows
              แถวเป็น implicit หมด · -1 เลยชี้กลับมาที่เส้น 1 คือสูงแถวเดียว)
             ตำแหน่งแนวนอนคำนวณจากสูตร track ตรง ๆ · ทุกคอลัมน์วันกว้างเท่ากัน */
          const _n = dates.length;
          if(!_n) return '';
          const _w    = `((100% - var(--bop2-label) - ${_n} * 5px) / ${_n})`;
          const _left = i => `calc(var(--bop2-label) + 5px + ${i} * (${_w} + 5px) - 2px)`;
          const _iToday = dates.indexOf(TODAY_STR);
          const _iSel   = dates.indexOf(_bop2.selDate);
          const mk = (i, style) => (i < 0) ? '' :
            `<div style="position:absolute;top:0;bottom:0;left:${_left(i)};width:calc(${_w} + 4px);pointer-events:none;z-index:3;border-radius:9px;${style}"></div>`;
          return (_iToday !== _iSel ? mk(_iToday, 'border:1.5px dashed rgba(214,178,0,.75)') : '')
               + mk(_iSel, 'border:2px solid #E3C400;box-shadow:0 0 0 3px rgba(227,196,0,.20)');
        })()}
      </div>
      </div>

      <!-- §bopMock · แถบสรุปล่าง · บอกวันที่เลือกกับยอดของวันนั้น พร้อมปุ่มลัด -->
      <div style="display:flex;align-items:center;gap:10px;padding:10px 0 2px;border-top:1px solid rgba(0,0,0,.05);flex-wrap:wrap">
        <span style="font-size:11px;color:#9B9088;font-weight:600">วันที่เลือก · <b style="color:#2C2C2A;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">${escapeHTML(_selDateLbl)}</b></span>
        <span style="font-size:11px;color:#9B9088;font-weight:600"><b style="color:#2C2C2A;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">${_fleet.assigned.reduce((t,a)=>t+(+a.seats||0),0)}</b> pax · <b style="color:#2C2C2A;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">${_fleet.assigned.length}</b> ทริป</span>
        <span style="flex:1"></span>
        ${needsBoats.length ? `<span style="font-size:11px;color:#C43A2E;font-weight:600"><b style="font-size:15px;font-weight:800;font-variant-numeric:tabular-nums">${needsBoats.length}</b> วันยังไม่มีเรือ</span>` : ''}
        <button class="bo-btn primary" onclick="bop2SelectDate('${_selDate}')" style="border-radius:8px">จัดเรือวันนี้</button>
      </div>
    </div>

    <!-- §bopMock · Col 3 · แผงกองเรือ + รายการที่ต้องจัดเรือ -->
    <div style="display:flex;flex-direction:column;gap:13px">
    ${typeof wxCardHtml==='function' ? wxCardHtml(_selDate, _bop2.pier==='all' ? null : [_bop2.pier]).replace('id="wx-card"', 'id="wx-card" data-piers="'+(_bop2.pier==='all' ? '' : _bop2.pier)+'"') : ''}

    <!-- Right: fleet calendar panel -->
    <div class="bo-card" style="padding:16px;align-self:start">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
        <div style="width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#0F6E56,#1D9E75);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:12px;font-family:Manrope,sans-serif">${_bop2.pier==='tublamu'?'TL':_bop2.pier==='panwa'?'VP':_bop2.pier==='ranong'?'RN':'AL'}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:700;color:#1A2A33">${_bop2.pier==='tublamu'?'Tub Lamu Fleet':_bop2.pier==='panwa'?'Visit Panwa Fleet':_bop2.pier==='ranong'?'Ranong Fleet':'All Piers Fleet'}</div>
          <div style="font-size:10px;color:#6B7785">${_fleet.assigned.length+_fleet.available.length+_fleet.unavailable.length} boats · ${_fleet.available.length} ready</div>
        </div>
      </div>

      <div style="font-size:18px;font-weight:700;color:#1A2A33;letter-spacing:-.01em">${escapeHTML(_selDateLbl)}</div>
      <div style="font-size:10px;color:#6B7785;margin-bottom:14px">fleet status</div>

      ${(() => {
        const sd = new Date(_selDate);
        const y = sd.getFullYear(), m = sd.getMonth();
        const firstDay = new Date(y, m, 1).getDay();
        const last = new Date(y, m+1, 0).getDate();
        let calHtml = `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center;font-size:8px;color:#6B7785;font-weight:600;margin-bottom:4px;letter-spacing:.04em">
          <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
        </div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:1px;text-align:center;font-family:Manrope,DM Mono,monospace;font-size:10px">`;
        for(let i=0; i<firstDay; i++) calHtml += '<div></div>';
        for(let d=1; d<=last; d++){
          const ds = fmt(new Date(y, m, d, 12));
          const isToday = ds === TODAY_STR;
          const isSelD = ds === _selDate;
          const hasNeed = needsBoats.some(x => x.dateStr === ds);
          const hasTrip = !!(TRIPS[ds] && Object.keys(TRIPS[ds]).length > 0);
          let st = 'color:#1A2A33;font-weight:500';
          if(isSelD) st = 'background:#FFD93D;color:#2F2410;border-radius:50%;font-weight:700;box-shadow:0 2px 6px rgba(255,217,61,.4)';
          else if(isToday) st = 'background:#0F6E56;color:#fff;border-radius:50%;font-weight:700';
          else if(hasNeed) st = 'background:#FF7560;color:#fff;border-radius:50%;font-weight:700';
          else if(hasTrip) st = 'color:#1A2A33;font-weight:600;position:relative';
          const dotHTML = (!isSelD && !isToday && !hasNeed && hasTrip) ? '<span style="position:absolute;bottom:1px;left:50%;transform:translateX(-50%);width:3px;height:3px;background:#0F6E56;border-radius:50%"></span>' : '';
          calHtml += `<div style="padding:5px 0;cursor:pointer;${st}" onclick="_bop2.selDate='${ds}';renderOp()">${d}${dotHTML}</div>`;
        }
        calHtml += '</div>';
        return calHtml;
      })()}

      <div style="font-size:10px;color:#6B7785;font-weight:700;margin-top:14px;padding-bottom:6px;border-bottom:1px solid #E5EDE7;letter-spacing:.04em;text-transform:uppercase">Trips · ${escapeHTML(_selDateLbl)}</div>
      ${(() => {
        const tripsByRoute = {};
        _fleet.assigned.forEach(a => {
          const rid = a.route?.id; if(!rid) return;
          if(!tripsByRoute[rid]) tripsByRoute[rid] = { route: a.route, boats: [], isCharter: a.isCharter, seats: a.seats, capacity: 0 };
          tripsByRoute[rid].boats.push(a.boat);
          tripsByRoute[rid].capacity += (a.capacity || 0);
        });
        const entries = Object.values(tripsByRoute);
        if(entries.length === 0) return '<div style="padding:14px 0;font-size:11px;color:#6B7785;font-style:italic;text-align:center">no boats assigned this day</div>';
        entries.sort((a, b) => (a.route.times?.[0] || '99').localeCompare(b.route.times?.[0] || '99'));
        return '<div style="margin-top:10px">' + entries.map(e => {
          const time = e.route.times?.[0] || '—';
          const pct = e.capacity > 0 ? (e.seats / e.capacity) : 0;
          const tier = e.isCharter ? 'charter' : (pct >= 0.9 ? 'full' : (pct >= 0.7 ? 'tight' : 'open'));
          const palette = ({
            open:    { bg:'#DDF0E5', bd:'#0F6E56', text:'#0F6E56' },
            tight:   { bg:'#FFF3C4', bd:'#FFD93D', text:'#8A6914' },
            full:    { bg:'#FFE2DC', bd:'#FF7560', text:'#C44A36' },
            charter: { bg:'#F0E8FB', bd:'#7E4FA0', text:'#6B289A' }
          })[tier];
          const lbl = e.isCharter ? `⚓ ${e.route.name}` : e.route.name;
          return `<div style="display:grid;grid-template-columns:38px 1fr;gap:7px;margin-bottom:5px;cursor:pointer" onclick="_bop2.selRoute='${e.route.id}';renderOp()">
            <div style="font-size:9px;color:#6B7785;font-family:Manrope,sans-serif;padding-top:8px;text-align:right;font-weight:600">${time}</div>
            <div style="background:${palette.bg};border-left:3px solid ${palette.bd};border-radius:8px;padding:7px 9px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                <span style="font-size:11px;font-weight:700;color:${palette.text};overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(lbl)}</span>
                <span style="font-size:9px;color:${palette.text};font-family:Manrope,sans-serif;font-weight:600;flex-shrink:0">${e.boats.length}b · ${e.seats}/${e.capacity}</span>
              </div>
            </div>
          </div>`;
        }).join('') + '</div>';
      })()}

      <div style="font-size:10px;color:#6B7785;font-weight:700;margin-top:14px;padding-bottom:6px;border-bottom:1px solid #E5EDE7;letter-spacing:.04em;text-transform:uppercase">Available · ${_fleet.available.length}</div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">
        ${_fleet.available.length === 0 ? '<span style="font-size:10px;color:#6B7785;font-style:italic">All boats deployed</span>' : _fleet.available.map(a => {
          const c = bop2BoatColor(a.boat.id);
          return `<span style="padding:3px 9px;background:#F1F5F1;border-radius:12px;font-size:10px;font-weight:600;display:inline-flex;align-items:center;gap:5px;color:${c}"><span style="width:7px;height:7px;border-radius:50%;background:${c}"></span>${escapeHTML(a.boat.name)} · ${bop2Cap(a.boat, _selDate)}</span>`;
        }).join('')}
      </div>
    </div>

      <!-- §bopMock · รายการที่ต้องจัดเรือ · กางไว้เลย ไม่ต้องกดเปิด popup
           ใช้ needsBoats ที่คำนวณไว้อยู่แล้ว ไม่ได้เพิ่มการคำนวณใหม่ -->
      <div class="bo-card" style="padding:0">
        <div style="display:flex;align-items:center;gap:8px;padding:11px 13px 9px">
          <span style="font-size:13.5px;font-weight:800;color:#12518F;letter-spacing:-.01em">ต้องจัดเรือ</span>
          <span style="flex:1"></span>
          <span style="font-size:9.5px;font-weight:800;padding:3px 9px;border-radius:8px;background:${(needsBoats.length+ovf30.length)?'#FBE9E9':'#E6F4EE'};color:${(needsBoats.length+ovf30.length)?'#C43A2E':'#0F6E56'}">${needsBoats.length+ovf30.length} รายการ</span>
        </div>
        ${needsBoats.length ? needsBoats.slice(0,8).map(n => `
        <div style="display:flex;align-items:center;gap:8px;padding:7px 13px;border-top:1px solid rgba(0,0,0,.05);cursor:pointer" onclick="bop2SelectCell('${n.routeId}','${n.dateStr}')" title="${escapeHTML(n.routeName)} · ${n.dateStr}">
          <span style="font:700 10px/1 'DM Mono',monospace;color:#C43A2E;background:#FBE9E9;padding:4px 7px;border-radius:6px;flex-shrink:0">${n.dateStr.slice(8)}/${n.dateStr.slice(5,7)}</span>
          <span style="flex:1;min-width:0;font-size:11.5px;font-weight:600;color:#2C2C2A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${n.reason==='boat_broken'?'⚠ ':''}${escapeHTML(n.routeName)}</span>
          <span style="font:700 10px/1 'DM Mono',monospace;color:#9B9088;flex-shrink:0">${n.paxCount} pax</span>
        </div>`).join('') : ''}
        ${needsBoats.length > 8
          ? `<div style="padding:9px 13px 12px;font-size:11px;color:#9B9088;font-style:italic;border-top:1px solid rgba(0,0,0,.05);cursor:pointer" onclick="bop2ShowNeedsList()">และอีก ${needsBoats.length-8} รายการ · แตะเพื่อดูทั้งหมด</div>`
          : ((needsBoats.length||ovf30.length) ? '' : `<div style="padding:11px 13px 14px;font-size:11px;color:#0F6E56;font-style:italic;border-top:1px solid rgba(0,0,0,.05)">ทุก booking มีเรือครบแล้ว</div>`)}
        ${bop2OvfCardItems(ovf30)}
      </div>
    </div>

    </div>
  `;
}

/* ══ §bopFree (2026-10-03) · แถว "เรือว่าง · ยังไม่จัด" ท้ายกลุ่มของแต่ละท่า ═══════════════════
   ผู้ใช้ถามจากหน้า Boat Operation · "ในตัว Matrix จะทำยังไงให้เห็นว่าเรือว่างที่ยังไม่ Deploy มีอะไรบ้าง"
   ของเดิมรู้ได้ทีละวัน ต้องกดเลือกวันแล้วไปอ่านรายการ AVAILABLE ทางขวา · วางแผนทั้งเดือนต้องกดสามสิบครั้ง
   แถวนี้ใช้กติกาเดียวกับรายการทางขวาเป๊ะ (bop2FleetStatus().available): พร้อมใช้วันนั้น · ไม่ได้วางบนเส้นทางไหน
   · ไม่ได้ค้างเกาะ · เรือเช่านอกช่วงไม่นับ · แยกตามท่าที่เรืออยู่ "ในวันนั้น" (getBoatCurrentPier)
   ตัวเลขในช่อง = จำนวนลำ · ชี้ค้างดูชื่อเรือกับความจุ · กดแล้วเลือกวันนั้น (รายการทางขวาตามไป) */
function bop2FreeByPier(dateStr){
  const memo = (window._bop2FreeMemo = window._bop2FreeMemo || {});
  if(memo[dateStr]) return memo[dateStr];
  const keep = _bop2.pier; let av = [];
  try{ _bop2.pier = 'all'; av = bop2FleetStatus(dateStr).available || []; } finally{ _bop2.pier = keep; }
  const out = {};
  av.forEach(x => { const p = getBoatCurrentPier(x.boat, dateStr); (out[p] = out[p] || []).push(x.boat); });
  Object.keys(out).forEach(p => out[p].sort((a,b) => (+b.cap||0) - (+a.cap||0)));
  return (memo[dateStr] = out);
}
function bop2RenderFreeRow(pier, dates){
  const esc = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const isMonth = _bop2.viewMode === 'month';
  const capOf = (b, d) => (typeof boatCapFor === 'function') ? (boatCapFor(b.id, d) || (+b.cap||0)) : (+b.cap||0);
  let row = `<div class="bop2-cell bop2-cell-route" data-bopfree-label="${pier}" title="${esc(laT('เรือที่พร้อมใช้แต่ยังไม่ได้วางบนเส้นทางไหนของวันนั้น'))}" style="padding:2px 8px 2px 0;background:transparent">
    <div style="border-left:3px dashed #1D9E75;border-radius:2px;padding:2px 0 2px 9px;width:100%;display:flex;align-items:center;min-height:26px;line-height:1.25">
      <span style="font-size:${isMonth?'10.5':'11'}px;font-weight:700;color:#0F6E56">${esc(laT('เรือว่าง · ยังไม่จัด'))}</span>
    </div></div>`;
  dates.forEach(d => {
    const list = bop2FreeByPier(d)[pier] || [], n = list.length;
    const names = list.map(b => (b.name||b.id) + ' (' + capOf(b, d) + ')');
    const tip = n ? (laT('เรือว่าง · ยังไม่จัด') + ' ' + n + ' · ' + names.join(', ')) : laT('ไม่มีเรือว่างที่ท่านี้');
    const inner = !n ? '<span style="color:#C9C2BA;font-weight:600">&middot;</span>'
      : (isMonth ? `<span>${n}</span>`
                 : `<span style="display:flex;flex-direction:column;gap:1px;align-items:center;font-size:10px;font-weight:700;line-height:1.25;font-family:'DM Sans',sans-serif">${list.map(b => `<span style="white-space:nowrap">${esc(b.name||b.id)} <b style="font-weight:600;opacity:.7">${capOf(b, d)}</b></span>`).join('')}</span>`);
    row += `<div class="bop2-cell bop2-cell-day${d===TODAY_STR?' today':''}" data-bopfree="${pier}" data-date="${d}" data-n="${n}" data-names="${esc(list.map(b => b.name||b.id).join('|'))}" onclick="bop2SelectDate('${d}')" title="${esc(tip)}" style="background:${n?'#E4F2EB':'transparent'};color:#0F6E56;border:1px dashed ${n?'#8FCFB4':'#E5E0D8'};border-radius:10px;min-height:${isMonth?'30px':'34px'};padding:3px">${inner}</div>`;
  });
  return row;
}
function bop2RenderHeatmapRow(route, dates){
  const escapeHTML = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const isMonth = _bop2.viewMode === 'month';
  // Pick white or dark text based on route color brightness
  const contrastText = (hex) => {
    const c = String(hex||'#777').replace('#','');
    if(c.length < 6) return '#1A2A33';
    const r = parseInt(c.substr(0,2),16), g = parseInt(c.substr(2,2),16), b = parseInt(c.substr(4,2),16);
    const lum = (0.299*r + 0.587*g + 0.114*b) / 255;
    return lum > 0.58 ? '#1A2A33' : '#fff';
  };
  // lighten a hex toward white by amt (0..1)
  const _bop2Lighten = (hex,amt) => { const c=String(hex||'#777').replace('#',''); if(c.length<6) return hex; const r=parseInt(c.substr(0,2),16),g=parseInt(c.substr(2,2),16),b=parseInt(c.substr(4,2),16); const mix=v=>Math.round(v+(255-v)*amt); return '#'+[mix(r),mix(g),mix(b)].map(x=>x.toString(16).padStart(2,'0')).join(''); };
  const pillBg = _bop2Lighten(route.color, 0.5);   // softened 50%
  const txtColor = contrastText(pillBg);            // dark text on the pale pill
  // Route name as colored card · full name with wrap (max 2 lines)
  /* §bopHdr · ของเดิมเป็นชิปสีทึบเต็มก้อน แย่งสายตากับตัวเลขในตารางซึ่งเป็นพระเอก
     mockup ใช้แถบสีบาง 3px แล้วตามด้วยตัวหนังสือธรรมดา · สีประจำเส้นทางยังอยู่ครบ */
  let row = `<div class="bop2-cell bop2-cell-route" title="${escapeHTML(route.name)}" style="padding:2px 8px 2px 0;background:transparent">
    <div style="border-left:3px solid ${route.color};border-radius:2px;padding:2px 0 2px 9px;width:100%;display:flex;align-items:center;min-height:26px;line-height:1.25">
      <span style="font-size:${isMonth?'11':'11.5'}px;font-weight:600;color:#2C2C2A;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-overflow:ellipsis;word-break:break-word;letter-spacing:-.005em">${escapeHTML(route.name)}</span>
    </div>
  </div>`;
  dates.forEach(d => {
    const dt = new Date(d);
    const isWeekend = dt.getDay() === 0 || dt.getDay() === 6;
    const dayStatus = getDayStatus(route, d);
    const isClosed = dayStatus && dayStatus.type === 'closed';
    const isToday = d === TODAY_STR;
    const isSel = _bop2.selRoute === route.id && _bop2.selDate === d;
    if(isClosed){
      row += `<div class="bop2-cell" style="background:#FBE4E0;color:#C44A36;font-size:13px;font-weight:700;padding:2px;border-radius:10px;min-height:32px" title="Program closed (off-season)">—</div>`;
      return;
    }
    const al = getAllotment(route.id, d);
    const boats = bop2BoatsOnRouteDate(route.id, d);
    const hasCharter = al.charterCapacity > 0;
    const pct = al.fillPct;
    const todayClass = isToday ? ' today' : '';
    const selClass = isSel ? ' sel' : '';

    // boats that can actually run that day (status available) — a boat broken/unavailable after being assigned doesn't count
    /* §bopRanFix (2026-11-26) · owner ดูช่อง Oceanus 9 พ.ย. (ลายขีด + ประแจ): "ตัวเลขจำนวน ลค ก็ควรขึ้นปกติ และอาจจะต้องมีสัญลักษณ์บอกก็พอ อันนี้งง"
       เรือวิ่งทริปวันนั้นแล้ว เจอปัญหาตอนเย็น เปิดงานซ่อมวันเดียวกัน → สถานะเป็น Fixing ตั้งแต่วันนั้น → ช่องขึ้น "ต้องเปลี่ยนเรือ" ทั้งที่ทริปจบไปแล้ว
       ถ้ามีหลักฐานว่าเรือวิ่งวันนั้นจริง (บันทึกน้ำมัน/ชั่วโมงเครื่องของวันนั้น · หรือสถานะจดว่า "วิ่งวันนี้แล้ว") = นับเป็นเรือที่ใช้ได้ของวันนั้น
       ช่องแสดงตัวเลขปกติ + ประแจเล็กข้างตัวเลข บอกว่าเริ่มซ่อมวันนั้นหลังวิ่ง · วันในอนาคตไม่เข้าเงื่อนไขนี้ (ยังต้องเปลี่ยนเรือ) */
    const _ranFix = (bo) => { try{
        if(!bo.boat || d > TODAY_STR) return false;
        const st = (typeof getCurStatus==='function') ? getCurStatus(bo.boat,d) : null;
        if(!st || st.s==='available') return false;
        const fd = (typeof FL_DAILY!=='undefined' && FL_DAILY && FL_DAILY[d]) ? FL_DAILY[d][bo.boat.id] : null;
        const logged = !!(fd && ((+fd.fuel>0) || (fd.trips && Object.keys(fd.trips).length)));
        return logged || (String(st.note||'').indexOf('วิ่งวันนี้แล้ว')>=0 && st.from===d);
      }catch(_){ return false; } };
    const usableBoats = boats.filter(bo => bo.boat && (typeof getCurStatus!=='function' || getCurStatus(bo.boat,d).s==='available' || _ranFix(bo))
      && !bop2PierIssue(bo.boat, route.id, d));                                 /* §bopPier · อยู่อีกท่า = วิ่งไม่ได้เหมือนกัน */
    const _fxBoats = boats.filter(_ranFix);
    const _fxMark = _fxBoats.length ? `<span title="${escapeHTML(_fxBoats.map(b=>b.boat.name).join(', '))} · วิ่งทริปวันนี้แล้ว เริ่มซ่อมหลังวิ่ง" style="font-size:8px;margin-left:2px;vertical-align:1px">&#128295;</span>` : '';

    // ─── ALERT STATE · boat WAS assigned but is now broken/unavailable → must reassign (flag even with 0 pax — the schedule is invalid) ───
    if(boats.length > 0 && usableBoats.length === 0){
      const stripes = 'repeating-linear-gradient(45deg,#FBE3BE,#FBE3BE 5px,#fff 5px,#fff 10px)';
      const brokenNm = boats.map(b=>{ const _wp=bop2PierIssue(b.boat, route.id, d); return b.boat.name + (_wp ? (' (at '+bop2PierEn(_wp)+')') : ''); }).join(', ');   /* §bopPier */
      const cellContent = isMonth
        ? `<div style="font-family:Manrope,sans-serif;font-size:11px;color:#A35A00;font-weight:700">${al.seatsConsumed}</div><div style="font-size:11px;line-height:1;margin-top:1px">&#128295;</div>`
        : `<div style="font-size:14px;line-height:1">&#128295;</div><div style="font-size:9px;color:#A35A00;font-weight:700;line-height:1.1;margin-top:2px;text-align:center">${al.seatsConsumed} pax</div><div style="font-size:9px;color:#A35A00;line-height:1.1;text-align:center">เปลี่ยนเรือ</div>`;
      const minH = isMonth ? '32px' : '52px';
      row += `<div class="bop2-cell bop2-cell-day${todayClass}${selClass}" data-route="${route.id}" data-date="${d}" style="background:${stripes};border:1px dashed #BA7517;border-radius:10px;min-height:${minH};padding:3px;flex-direction:column;justify-content:center" onclick="bop2SelectCell('${route.id}','${d}')" title="${escapeHTML(route.name)} · ${d} · ${al.seatsConsumed} pax · ${boats.every(b=>bop2PierIssue(b.boat, route.id, d)) ? 'เรืออยู่อีกท่าวันนี้ (Boat Status)' : 'เรือเสีย/ไม่พร้อม'}: ${escapeHTML(brokenNm)} — ต้องเปลี่ยนเรือ">${cellContent}</div>`;
      return;
    }

    // ─── ALERT STATE · pax exist but no boat assigned ───
    const _rtk = (boats.length === 0) ? bop2SwTakenFrom(route.id, d) : [];   /* §bopSwap */
    const _nbPax = al.seatsConsumed || (_rtk.length ? getSeatsConsumed(route.id, d) : (boats.length === 0 ? bop2NbPax(route, d) : 0));   /* §bopNoBoat */
    if(_nbPax > 0 && boats.length === 0){
      const stripes = 'repeating-linear-gradient(45deg,#FFE2DC,#FFE2DC 5px,#fff 5px,#fff 10px)';
      const cellContent = isMonth
        ? `<div style="font-family:Manrope,sans-serif;font-size:11px;color:#C44A36;font-weight:700">${_nbPax}</div><div style="font-size:11px;color:#C44A36;line-height:1;margin-top:1px">⚠</div>`
        : `<div style="font-size:14px;color:#C44A36;line-height:1">⚠</div><div style="font-size:9px;color:#C44A36;font-weight:700;line-height:1.1;margin-top:2px;text-align:center">${_nbPax} pax</div><div style="font-size:9px;color:#C44A36;line-height:1.1;text-align:center">no boat</div>`;
    const minH = isMonth ? '32px' : '52px';
      row += `<div class="bop2-cell bop2-cell-day${todayClass}${selClass}" data-route="${route.id}" data-date="${d}" style="background:${stripes};border:1px dashed #C44A36;border-radius:10px;min-height:${minH};padding:3px;flex-direction:column;justify-content:center" onclick="bop2SelectCell('${route.id}','${d}')" title="${escapeHTML(route.name)} · ${d} · ${_nbPax} pax · NO BOAT ASSIGNED${_rtk.length?(" · "+_rtk.map(bop2SwName).join(", ")+" ไปเป็นเรือกู้"):""}">${cellContent}</div>`;
      return;
    }

    // ─── NORMAL HEATMAP STATES · soft pastel mint dashboard palette ───
    /* §bopSkin · สเกลเดียวกับปฏิทิน Seats available ในหน้า Dashboard
       ของเดิมกลับด้านกัน · เต็ม 90% ขึ้นไปเป็นแดง 70% เป็นเหลือง ต่ำกว่านั้นเขียว
       แปลว่ายิ่งขายดียิ่งแดง · คนที่ดูหน้าแรกมาก่อนจะอ่านกลับหัวทันที
       ตอนนี้ ขายดี = เขียว · ว่างเยอะ = ชมพู เหมือนกันทั้งสองหน้า */
    let bg = isWeekend ? '#F5F3EF' : '#F1EEE9', color = '#c0bab0';
    if(al.hasAllotment){
      if(hasCharter && al.availableCapacity === 0){ bg = '#EFE9FA'; color = '#5B3FA5'; }
      else if(pct >= 85 || al.isFull){ bg = '#CFE9AC'; color = '#3d5c17'; }   /* เต็ม */
      else if(pct >= 55){ bg = '#E8F5D8'; color = '#4a7020'; }                /* ขายดี */
      else if(pct >= 30){ bg = '#FAF0C8'; color = '#8a6b12'; }                /* กลาง ๆ */
      else if(pct >= 10){ bg = '#FBE1C6'; color = '#9c5a1c'; }                /* ขายได้น้อย */
      else { bg = '#FBE9E9'; color = '#a8483f'; }                             /* ว่างเยอะ */
    }

    let cellInner = '';
    if(!al.hasAllotment){
      // No boats, no pax · just a dot
      cellInner = `<div style="font-size:${isMonth?'10':'13'}px;color:#c0bdb3">·</div>`;
    } else if(isMonth){
      // Month: pax number + colored dots row
      const paxStr = (hasCharter && al.availableCapacity === 0) ? '⚓' : String(al.seatsConsumed);
      const dots = boats.map(b => bop2PierIssue(b.boat, route.id, d)                /* §bopPier */
        ? `<span title="${escapeHTML(b.boat.name)} is at ${bop2PierEn(bop2PierIssue(b.boat, route.id, d))} this day" style="font-size:8px;line-height:5px;color:#C44A36;font-weight:800">!</span>`
        : `<span style="width:5px;height:5px;border-radius:50%;background:${b.isCharter?'#6B289A':bop2BoatColor(b.boat.id)};${b.isCharter?'box-shadow:inset 0 0 0 1px #fff':''}"></span>`).join('');
      cellInner = `<div style="font-family:Manrope,sans-serif;font-size:11px;color:${color};font-weight:700;line-height:1">${paxStr}${_fxMark}</div>${dots ? `<div style="display:flex;gap:1px;margin-top:2px">${dots}</div>` : ''}`;
    } else {
      // Week: pax number + full boat names stacked
      const paxStr = (hasCharter && al.availableCapacity === 0) ? '⚓ Charter' : `${al.seatsConsumed}`;
      const names = boats.slice(0,3).map(b => {
        const _wp = bop2PierIssue(b.boat, route.id, d);                          /* §bopPier */
        const c = _wp ? '#C44A36' : b.isCharter ? '#6B289A' : bop2BoatColor(b.boat.id);
        const ic = _wp ? '⚠ ' : b.isCharter ? '⚓ ' : '';
        return `<div${_wp ? ` title="${escapeHTML(b.boat.name)} is at ${bop2PierEn(_wp)} this day - change the boat"` : ''} style="font-size:9px;color:${c};font-weight:600;${_wp?'text-decoration:line-through;':''}line-height:1.15;text-align:center;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${ic}${escapeHTML(b.boat.name)}</div>`;
      }).join('');
      const more = boats.length > 3 ? `<div style="font-size:8px;color:${color};font-style:italic">+${boats.length-3}</div>` : '';
      cellInner = `<div style="font-family:Manrope,sans-serif;font-size:13px;color:${color};font-weight:700;line-height:1">${paxStr}${_fxMark}</div><div style="margin-top:3px;width:100%">${names}${more}</div>`;
    }

    const _wxClosed=(typeof bookingV2IsWeatherClosed==='function')&&bookingV2IsWeatherClosed(route.id,d);
    let _tcx=null, _tcxLow=null;   /* §tripCxl */
    if(_wxClosed){ _tcx=(typeof tcxCellHtml==='function')?tcxCellHtml(route.id,d):{bg:'#FBE4E0',bd:'#C44A36',inner:'<div style="font-size:13px;line-height:1">&#9928;</div><div style="font-size:7px;color:#A32D2D;font-weight:700;line-height:1;margin-top:1px">CANCEL</div>',title:''}; cellInner=_tcx.inner; }
    else if(typeof tcxBelow==='function'){ _tcxLow=tcxBelow(route.id,d,al);
      if(_tcxLow) cellInner = '<span style="position:absolute;top:-6px;right:-4px;font-size:8.5px;font-weight:800;background:#C53A2E;color:#fff;border-radius:7px;padding:0 4px;line-height:14px;white-space:nowrap">'+(_tcxLow.days===0?'today':(_tcxLow.days+'d'))+'</span>'+cellInner; }
    /* §bopSwap · ช่องที่มีเปลี่ยนเรือกลางทาง · ป้าย 🔁 มุมขวาล่าง · สัปดาห์ขึ้นชื่อ เดิม(ขีดฆ่า) → เรือกู้ */
    const _sw = (!_tcx) ? bop2SwapOn(route.id, d) : [];
    if(_sw.length){
      const _swb = '<span style="position:absolute;bottom:-6px;right:-4px;font-size:9px;font-weight:800;background:#3730A3;color:#fff;border-radius:7px;padding:0 4px;line-height:14px;white-space:nowrap">&#128257;</span>';
      if(isMonth) cellInner = cellInner + _swb;
      else {
        const _num = cellInner.slice(0, cellInner.indexOf('</div>')+6);
        cellInner = _num + '<div style="margin-top:3px;width:100%">' + _sw.map(x => '<div style="font-size:9px;line-height:1.2;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"><span style="color:#9B9088;text-decoration:line-through">'+escapeHTML(bop2SwName(x.from))+'</span> <b style="color:#3730A3">&rarr; '+escapeHTML(bop2SwName(x.ev.to))+'</b></div>').join('') + '</div>' + _swb;
      }
    }
    /* §bopOvf · ลูกค้าเกินที่นั่งของเรือที่วิ่งได้ · กรอบแดง ตัวเลขจอง/ที่นั่ง ป้าย +N มุมซ้ายบน (มุมขวาเป็นของป้ายคุ้มทุน) */
    const _ovf = (!_tcx && al.hasAllotment) ? bop2Overflow(route.id, d) : null;
    if(_ovf){
      const _bd = '<span style="position:absolute;top:-6px;left:-4px;font-size:8.5px;font-weight:800;background:#3730A3;color:#fff;border-radius:7px;padding:0 4px;line-height:14px;white-space:nowrap">+'+_ovf.over+'</span>';
      const _num = '<div style="font-family:Manrope,sans-serif;font-size:'+(isMonth?'12':'15')+'px;color:#3730A3;font-weight:800;line-height:1">'+_ovf.booked+'<span style="font-size:'+(isMonth?'8':'10')+'px;font-weight:600;color:#3730A3;opacity:.8">/'+_ovf.cap+'</span></div>';
      const _keep = _tcxLow ? cellInner.slice(0, cellInner.indexOf('</span>')+7) : '';
      cellInner = _keep + _bd + _num + (isMonth ? '' : ('<div style="font-size:8.5px;color:#3730A3;font-weight:700;margin-top:2px">ที่นั่งไม่พอ</div>'+(_ovf.names.length?('<div style="font-size:8.5px;color:#6B7785;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+escapeHTML(_ovf.names.join(', '))+'</div>'):'')));
    }
    const minH = isMonth ? '32px' : '52px';
    const padding = isMonth ? '3px' : '5px 4px';
    row += `<div class="bop2-cell bop2-cell-day${todayClass}${selClass}" data-route="${route.id}" data-date="${d}"${_ovf?' data-ovf="1"':''} style="background:${_tcx?_tcx.bg:(_tcxLow?'#fff':bg)};${_sw.length?'position:relative;':''}${_ovf?'background:#EFF0FC;box-shadow:inset 0 0 0 2px #3730A3;position:relative;':''}${_tcx?('box-shadow:inset 0 0 0 1.5px '+_tcx.bd+';'):''}${_tcxLow?'box-shadow:inset 0 0 0 1.5px #C53A2E;outline:1.5px dashed #C53A2E;outline-offset:-1.5px;position:relative;':''}border-radius:10px;min-height:${minH};padding:${padding};flex-direction:column;justify-content:center" onclick="bop2SelectCell('${route.id}','${d}')" title="${_tcx&&_tcx.title?escapeHTML(_tcx.title):(escapeHTML(route.name)+' · '+d+(al.hasAllotment ? ` · ${al.seatsConsumed}/${al.availableCapacity}${al.charterCapacity>0?` +${al.charterCapacity}⚓`:''} · ${boats.length} boat${boats.length===1?'':'s'}` : ' · no boat assigned')+(_tcxLow?(' · below break-even '+_tcxLow.bk+'/'+_tcxLow.be+' · decide in '+_tcxLow.days+' day(s)'):'')+(_sw.length?(' · เปลี่ยนเรือกลางทาง: '+_sw.map(x=>bop2SwName(x.from)+' → '+bop2SwName(x.ev.to)+(x.ev.cause?(' ('+x.ev.cause+')'):'')).join(', ')):'')+(_ovf?(' · ที่นั่งไม่พอ: จอง '+_ovf.booked+' / ที่นั่ง '+_ovf.cap+' · เกิน '+_ovf.over+(_ovf.lost.length?(' · ไม่พร้อม: '+_ovf.lost.join(', ')):'')):''))}">${cellInner}</div>`;
  });
  return row;
}

function bop2RenderDrill(){
  const escapeHTML = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const route = ROUTES.find(r => r.id === _bop2.selRoute);
  if(!route || !_bop2.selDate){
    return `<div class="bop2-card"><div class="bop2-card-body" style="text-align:center;color:var(--ink-soft);padding:24px;font-style:italic">Click a heatmap cell to drill into a route + day</div></div>`;
  }
  const al = getAllotment(route.id, _bop2.selDate);
  const dt = new Date(_bop2.selDate);
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dateLbl = `${WD[dt.getDay()]} ${MON[dt.getMonth()]} ${dt.getDate()}`;

  let body = '';
  if(!al.hasAllotment){
    body = `<div style="padding:24px;text-align:center;color:var(--ink-soft);font-style:italic">No boat assigned to ${escapeHTML(route.name)} on this date.</div>`;
  } else {
    // Capacity bar (combined: charter + seat used)
    const seatPct = al.availableCapacity > 0 ? Math.round(al.seatsConsumed / al.availableCapacity * 100) : 0;
    const charterPct = al.totalCapacity > 0 ? Math.round(al.charterCapacity / al.totalCapacity * 100) : 0;
    const usePct = al.totalCapacity > 0 ? Math.round((al.charterCapacity + al.seatsConsumed) / al.totalCapacity * 100) : 0;
    body += `
      <div style="margin-bottom:10px">
        <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px">
          <span style="font-weight:600">${al.assignedBoats.length} boat${al.assignedBoats.length===1?'':'s'} assigned</span>
          <span style="font-family:Manrope,sans-serif;font-variant-numeric:tabular-nums;color:var(--ink-soft);font-size:11px">${al.seatsConsumed + al.charterCapacity}/${al.totalCapacity} total cap</span>
        </div>
        <div class="bop2-bar" style="height:6px">
          ${charterPct > 0 ? `<div class="bop2-bar-fill" style="width:${charterPct}%;background:#AFA9EC"></div>` : ''}
          <div class="bop2-bar-fill" style="width:${Math.max(0, usePct - charterPct)}%;background:${seatPct >= 90 ? '#a32d2d' : seatPct >= 70 ? '#EF9F27' : '#1D9E75'}"></div>
        </div>
      </div>
    `;
    body += al.assignedBoats.map(a => {
      const boat = a.boat;
      const isCharter = a.charterBookingId || a.type === 'charter';
      const seats = getSeatsConsumed(route.id, _bop2.selDate);
      const boatPct = boat.cap > 0 ? Math.round(seats / boat.cap * 100) : 0;
      const charterCard = `
        <div class="bop2-boat-card charter">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-size:12px;font-weight:700;color:#6B289A">⚓ ${escapeHTML(boat.name)}</span>
            <span style="font-family:Manrope,sans-serif;font-size:11px;color:#6B289A;font-variant-numeric:tabular-nums">${boat.cap}/${boat.cap} · charter</span>
          </div>
          <div style="font-size:10px;color:#6B289A;margin-top:4px">Booking: ${escapeHTML(a.charterBookingId || '—')}</div>
          <button class="bop2-add-btn" style="margin-top:6px;color:#a32d2d" onclick="if(confirm('Unassign chartered boat?')){bop2UnassignBoat('${_bop2.selDate}','${boat.id}')}">Unassign</button>
        </div>
      `;
      const seatCard = `
        <div class="bop2-boat-card">
          <div style="display:flex;justify-content:space-between;align-items:baseline">
            <span style="font-size:12px;font-weight:700">${escapeHTML(boat.name)}</span>
            <span style="font-family:Manrope,sans-serif;font-size:11px;color:${boatPct >= 90 ? '#a32d2d' : boatPct >= 70 ? '#A05A1A' : '#0F6E56'};font-variant-numeric:tabular-nums">${seats}/${boat.cap} · ${boatPct}%</span>
          </div>
          <div class="bop2-bar"><div class="bop2-bar-fill" style="width:${Math.min(100, boatPct)}%;background:${boatPct >= 90 ? '#a32d2d' : boatPct >= 70 ? '#EF9F27' : '#1D9E75'}"></div></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
            <span style="font-size:10px;color:var(--ink-soft)">${boat.cap - seats} seats remaining</span>
            <button class="bop2-add-btn" style="color:#a32d2d" onclick="bop2UnassignAsk('${_bop2.selDate}','${boat.id}')">Unassign</button>
          </div>
        </div>
      `;
      return isCharter ? charterCard : seatCard;
    }).join('');
  }
  // Add boat buttons · available boats only
  const fleet = bop2FleetStatus(_bop2.selDate);
  const addBtns = fleet.available.map(a => `<button class="bop2-add-btn" onclick="bop2AssignBoat('${route.id}','${_bop2.selDate}','${a.boat.id}')">+ ${escapeHTML(a.boat.name)} · ${a.boat.cap}</button>`).join('');
  const addSection = addBtns ? `
    <div style="border-top:1px solid var(--border);padding:10px 14px;background:#fafafa;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
      <span style="font-size:10px;color:var(--ink-soft);font-weight:700;letter-spacing:.06em;margin-right:4px">ADD BOAT:</span>
      ${addBtns}
    </div>
  ` : '';

  return `
    <div class="bop2-card">
      <div class="bop2-card-hd">
        <div>
          <div style="font-size:9px;color:var(--bk-navy);font-weight:700;letter-spacing:.08em">DRILL · ${escapeHTML(dateLbl)}</div>
          <div style="font-size:14px;font-weight:700;color:var(--ink);margin-top:2px"><span style="display:inline-block;width:8px;height:8px;background:${route.color};border-radius:50%;margin-right:6px;vertical-align:middle"></span>${escapeHTML(route.name)}</div>
        </div>
        ${al.hasAllotment ? `<span style="background:#E1F5EE;color:#0F6E56;font-size:10px;font-weight:700;padding:3px 9px;border-radius:3px;letter-spacing:.06em">${al.state.toUpperCase()}</span>` : ''}
      </div>
      <div class="bop2-card-body">${body}</div>
      ${addSection}
    </div>
  `;
}

function bop2RenderFleetPool(){
  const escapeHTML = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  if(!_bop2.selDate) return '<div></div>';
  const fleet = bop2FleetStatus(_bop2.selDate);
  const dt = new Date(_bop2.selDate);
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const WD = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dateLbl = `${WD[dt.getDay()]} ${MON[dt.getMonth()]} ${dt.getDate()}`;

  return `
    <div class="bop2-card">
      <div class="bop2-card-hd">
        <div>
          <div style="font-size:9px;color:var(--bk-navy);font-weight:700;letter-spacing:.08em">FLEET POOL · ${escapeHTML(dateLbl)}</div>
          <div style="font-size:13px;font-weight:700;color:var(--ink);margin-top:2px">${fleet.assigned.length} assigned · ${fleet.available.length} available · ${fleet.unavailable.length} N/A</div>
        </div>
      </div>
      <div>
        <div class="bop2-pool-section" style="background:#FFF6E5;color:#A05A1A">ASSIGNED · ${fleet.assigned.length}</div>
        ${fleet.assigned.length === 0 ? '<div style="padding:8px 12px;font-size:10px;color:var(--ink-soft);font-style:italic">no boats assigned</div>' : ''}
        ${fleet.assigned.map(a => {
          const isCharter = a.isCharter;
          const pct = a.capacity > 0 ? Math.round(a.seats / a.capacity * 100) : 0;
          return `
            <div class="bop2-pool-row" onclick="bop2SelectCell('${a.route?.id||''}','${_bop2.selDate}')" style="cursor:pointer">
              <div style="width:8px;height:8px;border-radius:50%;background:${isCharter?'#6B289A':pct>=70?'#EF9F27':'#1D9E75'};flex-shrink:0"></div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:600;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHTML(a.boat.name)}</div>
                <div style="font-size:9px;color:${isCharter?'#6B289A':'var(--ink-soft)'};font-family:'Manrope',sans-serif;font-variant-numeric:tabular-nums">→ ${escapeHTML(a.route?.name||'?')} · ${isCharter?'⚓ charter':`${a.seats}/${a.capacity}`}</div>
              </div>
            </div>
          `;
        }).join('')}

        <div class="bop2-pool-section" style="background:#E1F5EE;color:#0F6E56">AVAILABLE · ${fleet.available.length}</div>
        ${fleet.available.length === 0 ? '<div style="padding:8px 12px;font-size:10px;color:var(--ink-soft);font-style:italic">no boats available</div>' : ''}
        ${fleet.available.map(a => `
          <div class="bop2-pool-row">
            <div style="width:8px;height:8px;border-radius:50%;background:#9FE1CB;border:1.5px solid #0F6E56;flex-shrink:0"></div>
            <div style="flex:1;min-width:0">
              <div style="font-weight:600;font-size:11px">${escapeHTML(a.boat.name)}</div>
              <div style="font-size:9px;color:var(--ink-soft)">${escapeHTML((p=>p==='tublamu'?'Tub Lamu':p==='panwa'?'Visit Panwa':p==='ranong'?'Ranong':(p||'—'))(getBoatCurrentPier(a.boat)))} · ${a.boat.cap} cap · ready</div>
            </div>
            ${_bop2.selRoute ? `<button class="bop2-add-btn" onclick="bop2AssignBoat('${_bop2.selRoute}','${_bop2.selDate}','${a.boat.id}')" title="Assign to selected route">+</button>` : ''}
          </div>
        `).join('')}

        ${fleet.unavailable.length > 0 ? `
          <div class="bop2-pool-section" style="background:#FDE7E7;color:#a32d2d">UNAVAILABLE · ${fleet.unavailable.length}</div>
          ${fleet.unavailable.map(a => `
            <div class="bop2-pool-row" style="opacity:.7">
              <div style="width:8px;height:8px;border-radius:50%;background:#E24B4A;flex-shrink:0"></div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:600;font-size:11px">${escapeHTML(a.boat.name)}</div>
                <div style="font-size:9px;color:var(--ink-soft)">${escapeHTML(a.reason)}</div>
              </div>
            </div>
          `).join('')}
        ` : ''}
      </div>
    </div>
  `;
}

function parseOpKey(k){const i=k.indexOf('__');return{ds:k.slice(0,i),bid:k.slice(i+2)};}

// Portal dropdown state
let portalState={open:false,key:'',mode:''};
const portal=document.getElementById('dd-portal');

function closeAllDd(){
  portal.classList.remove('open');
  portal.innerHTML='';
  portalState={open:false,key:'',mode:''};
}

function openPortal(anchorEl,key,mode){
  const rect=anchorEl.getBoundingClientRect();
  const {ds,bid}=parseOpKey(key);
  const b=getBoat(bid);
  const op=getOp(ds,bid);
  let html='';
  if(mode==='route'){
    const pierRoutes=ROUTES.filter(rt=>rt.pier===getBoatCurrentPier(b, ds)).filter(rt=>{var _s=getDayStatus(rt,ds);return !_s||_s.type==='open';});   // §boatPierDate
    html=pierRoutes.map(rt=>`
      <div class="dd-item${op.route===rt.id?' on':''}" data-action="route" data-key="${key}" data-rid="${rt.id}">
        <div class="dd-dot" style="background:${rt.color}"></div>${rt.name}
      </div>`).join('');
    if(op.route) html+=`<div class="dd-divider"></div><div class="dd-item" data-action="route" data-key="${key}" data-rid="">— ล้าง</div>`;
  } else {
    html=`
      <div class="dd-item${op.type==='early'?' on':''}" data-action="type" data-key="${key}" data-type="early">Early</div>
      <div class="dd-item${op.type==='normal'?' on':''}" data-action="type" data-key="${key}" data-type="normal">Normal</div>
      <div class="dd-item${op.type==='charter'?' on':''}" data-action="type" data-key="${key}" data-type="charter">Charter</div>
      <div class="dd-divider"></div>
      <div class="dd-item" data-action="type" data-key="${key}" data-type="normal">— รีเซ็ต (Normal)</div>`;
  }
  portal.innerHTML=html;
  portal.style.top=(rect.bottom+window.scrollY+4)+'px';
  portal.style.left=(rect.left+window.scrollX)+'px';
  portal.classList.add('open');
  portalState={open:true,key,mode};
}

// ── Attach ALL global listeners ONCE ──
function initOpListeners(){
  // close on outside click
  document.addEventListener('click',function(e){
    if(portal.contains(e.target)) return;
    if(e.target.closest('[data-dd]')) return;
    closeAllDd();
  });

  // portal item clicks
  portal.addEventListener('click',function(e){
    const item=e.target.closest('[data-action]');
    if(!item) return;
    e.stopPropagation();
    const {ds,bid}=parseOpKey(item.dataset.key);
    if(item.dataset.action==='route'){
      getOp(ds,bid).route=item.dataset.rid||null;
    } else {
      getOp(ds,bid).type=item.dataset.type;
    }
    closeAllDd(); save(); renderOp();
  });

  // step buttons — delegated via document
  document.addEventListener('click',function(e){
    const btn=e.target.closest('#matrix-tbl [data-step]');
    if(!btn) return;
    const key=btn.dataset.key;
    const step=parseInt(btn.dataset.step);
    const {ds,bid}=parseOpKey(key);
    const b=getBoat(bid);if(!b)return;
    const op=getOp(ds,bid);
    const v=Math.min(Math.max((op.booked||0)+step,0),b.cap);
    op.booked=v;
    // update input display
    const inp=btn.closest('.stepper').querySelector('.op-inp');
    if(inp) inp.value=v;
    const pct=Math.round(v/b.cap*100);
    const free=b.cap-v;
    const badge=btn.closest('.cell-line').querySelector('.op-free');
    if(badge){badge.textContent=(pct>=95?'✕':free)+'v/'+b.cap;badge.className='op-free '+(pct>=95?'full':pct>=70?'warn':'ok');}
    save();
  });
  document.addEventListener('click',function(e){
    const trigger=e.target.closest('#matrix-tbl [data-dd]');
    if(!trigger) return;
    e.stopPropagation();
    const key=trigger.dataset.key;
    const mode=trigger.dataset.dd;
    if(portalState.open && portalState.key===key && portalState.mode===mode){
      closeAllDd(); return;
    }
    openPortal(trigger,key,mode);
  });
}

function attachOpHandlers(){
  const tbl=document.getElementById('matrix-tbl');
  if(!tbl) return;
  tbl.querySelectorAll('.op-inp').forEach(inp=>{
    inp.addEventListener('input',()=>{
      const {ds,bid}=parseOpKey(inp.dataset.key);
      const b=getBoat(bid);if(!b)return;
      const v=Math.min(Math.max(parseInt(inp.value)||0,0),b.cap);
      getOp(ds,bid).booked=v;
      const pct=Math.round(v/b.cap*100);
      const free=b.cap-v;
      const badge=inp.closest('.cell-line').querySelector('.op-free');
      if(badge){badge.textContent=(pct>=95?'✕':free)+'v/'+b.cap;badge.className='op-free '+(pct>=95?'full':pct>=70?'warn':'ok');}
      save();
    });
  });
}

// ══════════════════════════════════════
// SETTINGS / ROUTES
// ══════════════════════════════════════
const ROUTE_COLORS=['#378ADD','#3B6D11','#E24B4A','#7F77DD','#BA7517','#0F6E56','#D4537E','#888780'];
let editRouteId=null,selLoc='tublamu',timeRows=[];

// ══════════════════════════════════════
// PROGRAMS (Settings) — Season system
// ══════════════════════════════════════
let selProgId=null;
let showSeasonForm=false;
let addSeasonType='open';
let progEditMode=false; // Modify mode toggle · read-only by default to prevent accidents

function getRouteStatusNow(r){
  if(!r.seasons||!r.seasons.length) return null;
  return r.seasons.find(s=>s.from<=TODAY_STR&&s.to>=TODAY_STR)||null;
}
function isRouteActiveToday(r){
  const s=getRouteStatusNow(r);
  return s&&s.type==='open';
}

// Status of a specific day — checks override first, then seasons
function getDayStatus(r,dateStr){
  if(r.overrides&&r.overrides[dateStr]) return {type:r.overrides[dateStr],source:'override'};
  if(!r.seasons||!r.seasons.length) return null;
  const s=r.seasons.find(s=>s.from<=dateStr&&s.to>=dateStr);
  if(s) return {type:s.type,source:'season',seasonId:s.id};
  // §Outside all defined seasons (2026-07-24): if the route declares any OPEN window, a date in none
  //   of them is off-season → closed. Previously returned null and callers assumed open, so an
  //   open-season-only route (e.g. Day Trip - Se La Va, open Dec-Apr) showed year-round in the
  //   Booking Calendar / Boat Op. Routes with only closed seasons keep null (open by default).
  if(r.seasons.some(x=>x.type==='open')) return {type:'closed',source:'outside-season'};
  return null;
}

// ═══════════════════════════════════════════════════════════════
// ALLOTMENT helpers · derived from TRIPS (boat ops) + SB_BOOKINGS
// ═══════════════════════════════════════════════════════════════
// Source of truth:
//   TRIPS[date][boatId] = { route, type, charterBookingId?, ... }
//     → which boats are assigned to which routes on which dates
//   SB_BOOKINGS = bookings array
//     → consumes seats from the assigned boats' total capacity

// Sum pax for a single booking trip (handles mixed FR + TH + legacy shape)
function getTripPaxTotal(trip){
  if(!trip || !trip.pax) return 0;
  const p = trip.pax;
  return (p.ad||0)+(p.ad_fr||0)+(p.ad_th||0)
       +(p.chd||0)+(p.chd_fr||0)+(p.chd_th||0)
       +(p.inf||0)+(p.inf_fr||0)+(p.inf_th||0)
       +(p.foc||0)+(p.foc_fr||0)+(p.foc_th||0);
}

/* ══ §Sales Board · pax ต่อเซลล์/ต่อเอเยนต์ รายเดือน ═══════════════════════════════════════════════
   เข้าเป้าด้วย "จำนวน pax ที่เดินทางในเดือนนั้น" — นับตามเดือนของ trip ไม่ใช่วันที่จอง
   (จองล่วงหน้าเดือน มิ.ย. แต่เดินทาง ก.ค. → นับเข้า ก.ค.) · ตัด booking ยกเลิกออก
   1 booking หลาย trip ข้ามเดือน (OVN) → แต่ละ trip นับเข้าเดือนของตัวเอง ไม่นับซ้ำ           */
const _SB_CXL = ['cancelled','rejected','cancelled_weather'];
function _ymOf(d){ return String(d||'').slice(0,7); }
/* FOC (free-of-charge) pax ต่อ trip · แยกออกมาโชว์ในตาราง — pax รวมยังนับ FOC เหมือนเดิม (ไม่เปลี่ยน metric) */
function getTripFoc(t){ const p=(t&&t.pax)||{}; return (+p.foc||0)+(+p.foc_fr||0)+(+p.foc_th||0); }
function salesPaxAgg(ym){
  const bySales = {}, byAgent = {}, focBySales = {}, focByAgent = {};
  (typeof SB_BOOKINGS!=='undefined' ? SB_BOOKINGS : []).forEach(b=>{
    if(_SB_CXL.includes(b.status)) return;
    const ag = (typeof sbGetAgent==='function') ? sbGetAgent(b.agentId) : null;
    const sid = ag ? ag.sales : null;
    (b.trips||[]).forEach(t=>{
      if(_ymOf(t.date)!==ym) return;
      const px = (typeof getTripPaxTotal==='function') ? getTripPaxTotal(t) : 0;
      if(!px) return;
      const foc = getTripFoc(t);
      if(b.agentId){ byAgent[b.agentId]=(byAgent[b.agentId]||0)+px; if(foc) focByAgent[b.agentId]=(focByAgent[b.agentId]||0)+foc; }
      if(sid){       bySales[sid]=(bySales[sid]||0)+px;             if(foc) focBySales[sid]=(focBySales[sid]||0)+foc; }
    });
  });
  return { bySales, byAgent, focBySales, focByAgent };
}
function salesTargetFor(salesId, ym){
  const s = (typeof sbGetSales==='function') ? sbGetSales(salesId) : null;
  const t = s && s.targets;
  return (t && +t[ym]) || 0;
}
/* แก้เป้า · เก็บลง SB_SALES แล้ว persist (read-modify-write) · admin เท่านั้น (คุมที่ปุ่มใน UI) */
function salesSetTarget(salesId, ym, pax){
  const s = (typeof sbGetSales==='function') ? sbGetSales(salesId) : null;
  if(!s) return;
  s.targets = s.targets || {};
  const n = Math.max(0, parseInt(pax)||0);
  if(n) s.targets[ym] = n; else delete s.targets[ym];
  if(typeof sbSalesPersist==='function') sbSalesPersist();
}
/* §ติดตามแล้ว · เซลล์ติ๊กว่าจัดการเอเยนต์รายนี้ในเดือนนี้แล้ว (โทรแล้ว/เสนอแล้ว)
   เก็บบน SB_SALES.followup = {"YYYY-MM::agentId": true} — sync ข้ามเครื่อง/วัน · ผจก.เห็นด้วย */
/* kind = '' (ติดตามเอเยนต์) หรือ 'foc' (ติดตาม feedback ของ FOC) — เก็บแยก namespace ในคีย์เดียวกัน */
function _fuKey(ym, agentId, kind){ return (kind?kind+':':'')+ym+'::'+agentId; }
function salesIsFollowed(salesId, ym, agentId, kind){
  const s=(typeof sbGetSales==='function')?sbGetSales(salesId):null;
  return !!(s && s.followup && s.followup[_fuKey(ym,agentId,kind)]);
}
function salesToggleFollow(salesId, ym, agentId, kind){
  const s=(typeof sbGetSales==='function')?sbGetSales(salesId):null; if(!s) return;
  s.followup = s.followup || {};
  const k=_fuKey(ym,agentId,kind);
  if(s.followup[k]) delete s.followup[k]; else s.followup[k]=true;
  if(typeof sbSalesPersist==='function') sbSalesPersist();
  if(typeof renderSalesBoard==='function'){ _sbSig=null; renderSalesBoard(); }
}
/* §salesBk · Sales Board "bookings" per salesperson in trip month ym ({salesId: n}) and one
   salesperson's pax / sold value by route (person view donuts: {routePax, routeVal, value}).
   Summed from SB_BOOKINGS here; ops/27-ops-sales-board.js replaces both (SB_BOOKINGS is only a
   partial cache on operation-backend, so a browser sum would undercount). */
function salesBookingCounts(ym){
  const out = {};
  (typeof SB_BOOKINGS!=='undefined' ? SB_BOOKINGS : []).forEach(b=>{
    if(_SB_CXL.includes(b.status) || !b.agentId) return;
    const sid = ((typeof sbGetAgent==='function' ? sbGetAgent(b.agentId) : null) || {}).sales; if(!sid) return;
    if((b.trips||[]).some(t=>_ymOf(t.date)===ym)) out[sid] = (out[sid]||0) + 1;
  });
  return out;
}
function salesPersonMix(salesId, ym){
  const routePax = {}, routeVal = {}; let value = 0;
  (typeof SB_BOOKINGS!=='undefined' ? SB_BOOKINGS : []).forEach(b=>{
    if(_SB_CXL.includes(b.status) || !b.agentId || ((typeof sbGetAgent==='function' ? sbGetAgent(b.agentId) : null) || {}).sales !== salesId) return;
    const mt = (b.trips||[]).filter(t=>_ymOf(t.date)===ym); if(!mt.length) return;
    const tot = +((b.priceBreakdown||{}).total)||0; value += tot;   /* §มูลค่าที่ขายได้ · priceBreakdown.total (ยอดหลังส่วนลด) */
    const bpax = mt.reduce((s,t)=>s+(getTripPaxTotal(t)||0),0)||1;    /* กระจายมูลค่าลงเส้นทางตามสัดส่วน pax */
    mt.forEach(t=>{ const px=getTripPaxTotal(t)||0, rid=t.routeId||'?';
      if(px) routePax[rid]=(routePax[rid]||0)+px;
      if(tot) routeVal[rid]=(routeVal[rid]||0)+tot*(px/bpax); });
  });
  return { routePax, routeVal, value };
}
/* prev-month helper สำหรับ trend (โต/ตกลง) */
function _ymShift(ym, n){ const p=ym.split('-').map(Number); const d=new Date(p[0], p[1]-1+n, 1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); }

/* §สตรีค · จำนวนเดือน "ถึงเป้า" ติดต่อกันนับถอยหลังจากเดือน ym (รวมเดือน ym ถ้าถึง)
   ถึงเป้า = pax เดือนนั้น ≥ เป้าเดือนนั้น · เดือนที่ไม่ตั้งเป้า = ตัดสตรีค (ไม่รู้ว่าถึงไหม)
   จำกัด 24 เดือนกันวนไกลเกิน */
function salesStreak(salesId, ym){
  let n=0, cur=ym;
  for(let i=0;i<24;i++){
    const tgt=salesTargetFor(salesId, cur); if(!tgt) break;
    const pax=(salesPaxAgg(cur).bySales[salesId])||0;
    if(pax>=tgt){ n++; cur=_ymShift(cur,-1); } else break;
  }
  return n;
}

/* §จัดหมวด + badge ของเอเยนต์ · เกณฑ์ที่เคาะ: โต ≥+25% · ตก ≥−20% · ฐานเดือนก่อนต้อง ≥5 คนถึงนับ %
   คืน {cat, pct, badge, note} · cat: 'up'|'down'|'new'|'gone'|'flat'
   ฐานต่ำ (<5) แต่โตเยอะ = ไม่ขึ้น 'up' (กัน +1671%) แต่ไปอยู่ flat/new ตามจริง — โชว์เป็นจำนวนไม่ใช่ % */
const SB_GROW_MIN=25, SB_DROP_MIN=-20, SB_BASE_MIN=5;
function agentTrend(p, pp){
  if(pp<=0 && p>0)  return { cat:'new',  pct:null, badge:'ใหม่',        note:'เพิ่งเริ่มเดือนนี้' };
  if(pp>0  && p<=0) return { cat:'gone', pct:null, badge:'-'+fmtNum(pp), note:'เดือนก่อน '+fmtNum(pp)+' คน → เดือนนี้ 0' };
  if(pp<SB_BASE_MIN){ /* ฐานน้อยเกินคิด % ไม่ได้ · โชว์ส่วนต่างเป็นจำนวน */
    const d=p-pp; return { cat:'flat', pct:null, badge:(d>0?'+':'')+fmtNum(d), note:'เดือนก่อน '+fmtNum(pp)+' คน' };
  }
  const pct=Math.round((p/pp-1)*100);
  if(pct>=SB_GROW_MIN) return { cat:'up',   pct, badge:'+'+pct+'%', note:'เดือนก่อน '+fmtNum(pp)+' คน' };
  if(pct<=SB_DROP_MIN) return { cat:'down', pct, badge:pct+'%',     note:'เดือนก่อน '+fmtNum(pp)+' คน' };
  return { cat:'flat', pct, badge:(pct>0?'+':'')+pct+'%', note:'เดือนก่อน '+fmtNum(pp)+' คน' };
}
function fmtNum(n){ return Math.round(n||0).toLocaleString(); }

// Sum seat-mode pax for a route on a date (across all bookings)
// Excludes: cancelled bookings, charter-mode trips
// §pendSeat · booking ที่รออนุมัติ · กันที่นั่งไว้หรือเปล่า ขึ้นกับว่าพักไว้เพราะอะไร
//   เกิน capacity = ที่นั่งไม่มีอยู่จริง → ไม่กัน (ไม่งั้นคงเหลือติดลบและบังที่ขายได้จริง)
//   เหตุผลอื่น (ส่วนลดรอยืนยัน · B2C sync · ขายวันที่ปิด) = ที่นั่งมีจริง → กันไว้
function bkPendHoldsSeat(bk){
  if(!bk || bk.status!=='pending_approval') return true;
  var ap=bk.approval||{};
  var overCap = (Array.isArray(ap.over) && ap.over.length>0) || (+ap.totOver>0);
  return !overCap;
}
/* §ovnRead · ขากลับของใบ "เหมาลำค้างเกาะ" ต้องไม่กินที่นั่งของกองรวม
   คน 12 คนนั้นกลับด้วยเรือที่เหมาไว้ ไม่ได้ไปนั่งเรือรอบปกติ

   เดิมพึ่ง bkOvnHealSpans() แปลง bookingMode ของขากลับจาก seat → charter
   แต่ตัวซ่อมนั้นทำงานเฉพาะตอนเปิดหน้า By trip date และ "ไม่ได้เซฟ sb_bookings"
   (มันเซฟแค่ TRIPS) · ผลคือทุกหน้าที่เปิดก่อน By trip date เห็นที่นั่งหายไปดื้อ ๆ
   วัดกับใบ BK-26090351-ENOG (Zeus 16–19 ก.ย. r10) ได้:
     ก่อนซ่อม 19 ก.ย. ขายแล้ว 22 / ว่าง 43   ← 12 ที่นี้ไม่มีอยู่จริง
     หลังซ่อม 19 ก.ย. ขายแล้ว 10 / ว่าง 55
   จึงย้ายมาตัดที่ "ตอนอ่าน" แทน · ไม่ต้องรอให้ใครเปิดหน้าไหนก่อน
   และไม่ต้องแก้ข้อมูลเพื่อให้ตัวเลขถูก

   เงื่อนไขแคบมากโดยตั้งใจ: ต้องมีขาไปในใบเดียวกันที่เป็นเหมาลำจริง มีเรือจริง
   เส้นทางเดียวกัน และ ovnReturnDate ตรงกับวันของขากลับ
   ถ้าเป็นการค้างเกาะแบบซื้อที่นั่ง (ขาไปเป็น seat) จะไม่เข้าเงื่อนไข = ยังกินที่นั่งตามเดิม */
function bkIsCharterOvnLeg(bk, t){
  if(!bk || !t || !t.ovnLeg) return false;
  return (bk.trips||[]).some(function(o){
    return o && o!==t && o.bookingMode==='charter' && o.charterBoatId
        && (o.routeId||'')===(t.routeId||'') && (o.ovnReturnDate||'')===(t.date||'');
  });
}
/* §gscIdx (2026-10-31) · Boat Operation called getSeatsConsumed ~1,000× per render and each call walked all
   9,000 bookings (≈1.1 s of a 2–7 s render). One pass builds seats per route|date; the index lives only for the
   current synchronous tick (setTimeout 0 clears it) and is dropped on every persist, so nothing can go stale across
   a user action. excludeBkId (booking editor) keeps the exact per-call path. */
var _gscIdx = null;
function gscIdxClear(){ _gscIdx = null; }
function _gscIndex(){
  if(_gscIdx) return _gscIdx;
  const idx = {};
  SB_BOOKINGS.forEach(bk => {
    if(!bk || bk.status === 'cancelled' || bk.status === 'rejected' || bk.status === 'cancelled_weather') return;
    if(!bkPendHoldsSeat(bk)) return;
    if(bk.schemaVer === 2 && Array.isArray(bk.trips)){
      bk.trips.forEach(t => {
        if(!t || !t.routeId || !t.date) return;
        if(t.bookingMode === 'charter') return;
        if(bkIsCharterOvnLeg(bk, t)) return;
        let _seat = getTripPaxTotal(t);
        if(typeof ckLostByType === 'function'){ const _L = ckLostByType(bk, t.date); if(_L && _L.total > 0) _seat = Math.max(0, _seat - _L.total); }
        const k = t.routeId + '|' + t.date; idx[k] = (idx[k] || 0) + _seat;
      });
    } else if(bk.programId && bk.travelDate){
      const p = bk.pax || {}; const k = bk.programId + '|' + bk.travelDate;
      idx[k] = (idx[k] || 0) + (p.adult||0) + (p.child||0) + (p.infant||0);
    }
  });
  _gscIdx = idx; setTimeout(gscIdxClear, 0);
  return idx;
}
function getSeatsConsumed(routeId, dateStr, excludeBkId){
  if(!routeId || !dateStr) return 0;
  if(typeof SB_BOOKINGS === 'undefined' || !Array.isArray(SB_BOOKINGS)) return 0;
  if(!excludeBkId) return _gscIndex()[routeId + '|' + dateStr] || 0;   /* §gscIdx */
  let total = 0;
  SB_BOOKINGS.forEach(bk => {
    if(excludeBkId && bk.id === excludeBkId) return;   // exclude the booking being edited (don't count its own seats against itself)
    if(bk.status === 'cancelled' || bk.status === 'rejected' || bk.status === 'cancelled_weather') return;
    if(!bkPendHoldsSeat(bk)) return;   // §pendSeat · รออนุมัติเพราะเกิน cap = ที่นั่งยังไม่มีอยู่จริง
    // v2 bookings with trips[]
    if(bk.schemaVer === 2 && Array.isArray(bk.trips)){
      bk.trips.forEach(t => {
        if(t.routeId !== routeId || t.date !== dateStr) return;
        if(t.bookingMode === 'charter') return;  // charter consumes whole boat, not seats
        if(bkIsCharterOvnLeg(bk, t)) return;     // §ovnRead · ขากลับของใบเหมา · อยู่บนเรือที่เหมาไว้แล้ว
        // §check-in · คนที่ No-show / CXL หน้างานไม่ได้ใช้ที่นั่งจริง → หักออกจากที่นั่งที่ถูกใช้
        let _seat = getTripPaxTotal(t);
        if(typeof ckLostByType === 'function'){ const _L = ckLostByType(bk, dateStr); if(_L && _L.total > 0) _seat = Math.max(0, _seat - _L.total); }
        total += _seat;
      });
    } else if(bk.programId === routeId && bk.travelDate === dateStr){
      // legacy v1 booking · assume seat mode · convert pax shape
      const p = bk.pax || {};
      total += (p.adult||0) + (p.child||0) + (p.infant||0);
    }
  });
  return total;
}

// Booked pax + routes for a specific boat on a date, from sales bookings (Daily Fleet Log auto-PAX).
// Counts physical heads aboard (ad+chd+inf+foc) of non-cancelled v2 bookings assigned to that boat (bk.ops.boatId).
function flBoatBookingsFor(boatId, dateStr){
  const out = { pax:0, routes:{}, trips:0 };
  if(!boatId || !dateStr || typeof SB_BOOKINGS === 'undefined' || !Array.isArray(SB_BOOKINGS)) return out;
  /* §drFast (2026-10-28) · owner "ดูการติ๊กวันที่ มันดีเลย์" · หน้า Daily Fleet Log เรียกฟังก์ชันนี้ ~20-30 ครั้งต่อ render
     แต่ละครั้งไล่ SB_BOOKINGS ทั้งก้อน (หลายหมื่นใบ) · ใบที่ไม่มีทริปในวันนั้นให้ 0 อยู่แล้ว (ทั้งทาง split และทาง ops)
     → ตอน render ที่ flRenderDR เปิดดัชนีไว้ ใช้เฉพาะใบที่มีทริปวันนั้น · นอก render ทำเหมือนเดิมทุกอย่าง */
  const _ix=(typeof window!=='undefined')?window._flBkDayIdx:null;
  const _src=(_ix && _ix.ds===dateStr && _ix.arr===SB_BOOKINGS)?_ix.list:SB_BOOKINGS;
  _src.forEach(bk => {
    if(!bk || ['cancelled','rejected','cancelled_weather'].includes(bk.status)) return;
    /* §flSplitPax (2026-10-24) · owner (ใบบันทึกประจำวันเรือ · Visit Panwa) "อันนี้บัคมาจากการแยกลงเรือไหม"
       ใบที่แยกลงหลายลำ (§boatSplit) เคยนับทั้งใบให้ลำหลัก (ops.boatId = ก้อนแรก) · ลำที่สองได้ 0 → ขึ้น "ไม่ออก"
       เคสจริง: Hermetis 121 คน (เรือ 65 ที่) · Achilles ไม่ออก · ตอนนี้แต่ละลำนับเฉพาะก้อนที่อยู่บนลำนั้น (bkBoatPaxOnBoat) */
    const _sp = (typeof bkBoatSplits === 'function') ? bkBoatSplits(bk, dateStr) : null;
    if(_sp){
      const share = (typeof bkBoatPaxOnBoat === 'function') ? bkBoatPaxOnBoat(bk, dateStr, boatId) : 0;
      if(!share) return;
      const t0 = (bk.trips||[]).find(t => t && t.date === dateStr);
      out.pax += share;
      if(t0 && t0.routeId) out.routes[t0.routeId] = (out.routes[t0.routeId]||0) + share;
      return;
    }
    if(bkOpsRead(bk, dateStr).boatId !== boatId) return;                            // per-day boat
    if(bk.schemaVer === 2 && Array.isArray(bk.trips)){
      bk.trips.forEach(t => {
        if(t.date !== dateStr) return;
        const p = (typeof getTripPaxTotal === 'function') ? getTripPaxTotal(t) : 0;
        out.pax += p;
        if(t.routeId) out.routes[t.routeId] = (out.routes[t.routeId]||0) + p;
      });
    }
  });
  out.trips = Object.keys(out.routes).length;
  return out;
}

// Returns the assigned-boat entries (Boat Operation TRIPS) for route+date
// Each entry: { boatId, boat, route, type, charterBookingId, capacity }
function getAssignedBoatsForRouteDate(routeId, dateStr){
  if(!routeId || !dateStr) return [];
  if(typeof TRIPS === 'undefined') return [];
  const dayOps = TRIPS[dateStr] || {};
  const out = [];
  Object.keys(dayOps).forEach(bid => {
    const op = dayOps[bid];
    if(!op || op.route !== routeId) return;
    if(op.type === 'rescue') return;   /* §bopSwap · เรือกู้ไปรับลูกค้าที่มีที่นั่งอยู่แล้ว ไม่ใช่ที่นั่งใหม่ */
    const boat = (typeof BOATS !== 'undefined') ? BOATS.find(b => b.id === bid) : null;
    if(!boat) return;
    // §boatSplit · เรือที่ถูกเหมาจริงอาจยังไม่ถูกธงใน Boat Operation (ลำที่ 2+ ของใบที่แยกลำ)
    //   ไม่เช็คตรงนี้ = getAllotment นับลำที่เหมาไปแล้วเป็นที่นั่งว่าง แล้วขายซ้ำ
    const _chMap=(typeof baCharterBoatMapMemo==='function')?baCharterBoatMapMemo(dateStr):new Map();
    const _chBk=_chMap.get(bid)||null;
    out.push({
      boatId: bid,
      boat,
      route: op.route,
      type: (op.type === 'charter' || _chBk) ? 'charter' : (op.type || 'normal'),
      charterBookingId: op.charterBookingId || _chBk,
      capacity: (typeof boatCapFor==='function') ? boatCapFor(bid, dateStr) : (boat.cap || 0)   // §cap override รายวัน
    });
  });
  return out;
}

// Check if a specific boat is chartered on a given date
function isBoatChartered(boatId, dateStr){
  if(typeof TRIPS === 'undefined') return false;
  const op = TRIPS?.[dateStr]?.[boatId];
  return !!(op && (op.type === 'charter' || op.charterBookingId));
}

// Compute allotment for a route+date
// Returns:
//   {
//     routeId, dateStr,
//     hasAllotment: bool      · true if at least 1 boat is assigned
//     assignedBoats: [...]    · all boats assigned to this route+date
//     charteredBoats: [...]   · subset that are chartered
//     totalCapacity:  Σ caps  · sum of all assigned boat capacities
//     charterCapacity: Σ caps · sum of chartered boat capacities (locked)
//     availableCapacity:      · total - chartered (seat pool)
//     seatsConsumed:          · pax in seat-mode bookings
//     seatsAvailable:         · seat pool minus consumed (final number)
//     fillPct: 0..100         · usage % of seat pool
//     isFull: bool            · seatsAvailable <= 0
//     state: 'open'|'tight'|'full'|'no-allotment'
//   }
function getAllotment(routeId, dateStr, excludeBkId){
  const result = {
    routeId, dateStr,
    hasAllotment: false,
    assignedBoats: [], charteredBoats: [],
    totalCapacity: 0, charterCapacity: 0, availableCapacity: 0,
    seatsConsumed: 0, seatsAvailable: 0,
    fillPct: 0, isFull: false, state: 'no-allotment'
  };
  if(!routeId || !dateStr) return result;
  /* §otherPier · โปรแกรมบก ไม่มีเรือ จึงนับที่นั่งจากเรือไม่ได้ · ใช้ route.dailyCap แทน
     หมายเหตุ: การใส่ตัวเลขทำให้ด่านกันที่เคยปิดอยู่กลับมาทำงานอีกครั้ง · เกินโควตา = เข้าคิวอนุมัติ
     ไม่มีเพดานตามทะเบียนแบบเรือ (licensePax) · รถเช่าเพิ่มคันได้ จึงตั้ง license = cap */
  if(typeof laIsLandRoute === 'function' && laIsLandRoute(routeId)){
    const _lr = (typeof ROUTES !== 'undefined' && Array.isArray(ROUTES)) ? ROUTES.find(x => x && x.id === routeId) : null;
    const _cap = Math.max(0, Number(_lr && _lr.dailyCap) || 0);
    if(_cap <= 0) return result;   // ยังไม่ตั้งโควตา = ปล่อยขายเหมือนเดิม
    result.isLand = true;
    result.hasAllotment = true;
    result.totalCapacity = _cap;
    result.licenseTotal = _cap; result.charterLicense = 0;
    result.availableCapacity = _cap;
    result.licenseCapacity = _cap;
    result.seatsConsumed = getSeatsConsumed(routeId, dateStr, excludeBkId);
    result.lockedSeats = (typeof bookingV2LockedTotal === 'function') ? bookingV2LockedTotal(routeId, dateStr) : 0;
    result.seatsAvailable = Math.max(0, _cap - result.seatsConsumed - result.lockedSeats);
    result.licenseAvailable = Math.max(0, _cap - result.seatsConsumed);
    result.fillPct = Math.round((result.seatsConsumed + result.lockedSeats) / _cap * 100);
    result.isFull = result.seatsAvailable <= 0;
    result.state = result.isFull ? 'full' : (result.fillPct >= 80 ? 'tight' : 'open');
    return result;
  }
  const assigned = getAssignedBoatsForRouteDate(routeId, dateStr);
  result.assignedBoats = assigned;
  if(assigned.length === 0) return result;
  result.hasAllotment = true;
  result.licenseTotal = 0; result.charterLicense = 0;   // real registered seats (boat.licensePax) — physical max
  assigned.forEach(a => {
    result.totalCapacity += a.capacity;
    const lp = (a.boat && a.boat.licensePax) || a.capacity;   // fall back to cap if no license figure
    result.licenseTotal += lp;
    if(a.type === 'charter' || a.charterBookingId){
      result.charteredBoats.push(a);
      result.charterCapacity += a.capacity;
      result.charterLicense += lp;
    }
  });
  result.availableCapacity = result.totalCapacity - result.charterCapacity;   // company cap · seat pool
  result.licenseCapacity  = result.licenseTotal - result.charterLicense;      // real seats · seat pool
  result.seatsConsumed = getSeatsConsumed(routeId, dateStr, excludeBkId);
  // Seat locks reserve seats out of the sellable pool (hard) · drawing a lock moves it from locked→booked so no double-count
  result.lockedSeats = (typeof bookingV2LockedTotal==='function') ? bookingV2LockedTotal(routeId, dateStr) : 0;
  result.seatsAvailable = Math.max(0, result.availableCapacity - result.seatsConsumed - result.lockedSeats);
  result.licenseAvailable = Math.max(0, result.licenseCapacity - result.seatsConsumed);   // physical headroom (license − consumed)
  result.fillPct = result.availableCapacity > 0
    ? Math.round((result.seatsConsumed + result.lockedSeats) / result.availableCapacity * 100)
    : 0;
  result.isFull = result.seatsAvailable <= 0;
  if(result.availableCapacity <= 0 && result.charterCapacity > 0) result.state = 'all-chartered';
  else if(result.isFull) result.state = 'full';
  else if(result.fillPct >= 80) result.state = 'tight';
  else result.state = 'open';
  return result;
}

// Returns list of seat-mode bookings on a route+date · for displacement modal
function getBookingsForRouteDate(routeId, dateStr){
  if(!routeId || !dateStr) return [];
  if(typeof SB_BOOKINGS === 'undefined' || !Array.isArray(SB_BOOKINGS)) return [];
  const out = [];
  SB_BOOKINGS.forEach(bk => {
    if(bk.status === 'cancelled' || bk.status === 'rejected' || bk.status === 'cancelled_weather') return;
    if(bk.schemaVer === 2 && Array.isArray(bk.trips)){
      bk.trips.forEach(t => {
        if(t.routeId !== routeId || t.date !== dateStr) return;
        if(t.bookingMode === 'charter') return;
        const pax = getTripPaxTotal(t);
        if(pax > 0){
          out.push({
            bookingId: bk.id,
            customerName: bk.leadPax || '—',
            pax,
            voucherRef: bk.voucherRef || '',
            status: bk.status,
            agentName: bk.agentId ? (sbGetAgent(bk.agentId)?.name || bk.agentId) : '—'
          });
        }
      });
    } else if(bk.programId === routeId && bk.travelDate === dateStr){
      const p = bk.pax || {};
      const pax = (p.adult||0) + (p.child||0) + (p.infant||0);
      if(pax > 0){
        out.push({
          bookingId: bk.id,
          customerName: bk.customerName || '—',
          pax,
          voucherRef: '',
          status: bk.status || 'confirmed',
          agentName: '—'
        });
      }
    }
  });
  return out;
}

// Returns list of boats currently chartered on a date (across all routes)
// Useful for: "VIP-CN chartered 'Andaman Ryder' on Jun 15" display
function getChartersOnDate(dateStr){
  if(typeof TRIPS === 'undefined') return [];
  const dayOps = TRIPS[dateStr] || {};
  const out = [];
  Object.keys(dayOps).forEach(bid => {
    const op = dayOps[bid];
    if(!op || (op.type !== 'charter' && !op.charterBookingId)) return;
    const boat = (typeof BOATS !== 'undefined') ? BOATS.find(b => b.id === bid) : null;
    if(!boat) return;
    out.push({
      boatId: bid, boatName: boat.name, capacity: boat.cap,
      routeId: op.route || null,
      charterBookingId: op.charterBookingId || null
    });
  });
  return out;
}

// Toggle override for a day — cycles through: clear → opposite of season → clear
function toggleDayOverride(rid,dateStr){
  const r=ROUTES.find(x=>x.id===rid);if(!r)return;
  if(!r.overrides) r.overrides={};
  const status=getDayStatus(r,dateStr);
  if(r.overrides[dateStr]){
    delete r.overrides[dateStr]; // clear override
  } else if(status){
    r.overrides[dateStr]=status.type==='open'?'closed':'open';
  } else {
    r.overrides[dateStr]='open'; // no season, default to open
  }
  save('config');
  progReleaseBoats(rid);   /* §closeRelease */
  renderSettings();
}
/* §closeRelease (2026-11-05) · owner: "User เข้าไปปิดเส้นทาง แต่เรือถูก Deploy ไว้ พอปิดแล้วเรือค้างอยู่ในเส้นทางนั้นเลย"
   ปิดวัน/ฤดูกาล = ซ่อนจากตาราง แต่ TRIPS[วัน][ลำ].route ยังชี้เส้นทางเดิม → เรือดูเหมือนติดงาน จัดไปเส้นอื่นไม่ได้ และมองไม่เห็นว่าจะถอดตรงไหน
   ตอนนี้ทุกครั้งที่แก้วันเปิด/ปิดหรือฤดูกาลของเส้นทาง · กวาดวันที่ "ปิด" ตั้งแต่วันนี้ไป (ไม่แตะอดีต) แล้วถอดเรือที่จัดไว้บนเส้นทางนี้ออก
   ไม่ถอด · ลำที่ล็อกด้วยเหมาลำ/กันที่ให้เอเจนต์ (opLocked) · ใบจองที่ผูกเรือนั้นยังอยู่ จะขึ้นธง "เรือถูกถอด · จัดใหม่" ตามกติกาเดิม */
function progReleaseBoats(rid, from, to){
  const r=(ROUTES||[]).find(x=>x.id===rid); if(!r || typeof TRIPS==='undefined' || !TRIPS) return [];
  const today=(typeof bookingV2LocalYMD==='function')?bookingV2LocalYMD(new Date()):new Date().toISOString().slice(0,10);
  from=(from && from>today)?from:today;
  const out=[];
  Object.keys(TRIPS).forEach(ds=>{
    if(ds<from || (to && ds>to)) return;
    const day=TRIPS[ds]; if(!day) return;
    Object.keys(day).forEach(bid=>{
      const op=day[bid]; if(!op || op.route!==rid) return;
      if(typeof opLocked==='function' && opLocked(op)) return;
      const st=getDayStatus(r, ds); if(!st || st.type!=='closed') return;
      delete day[bid]; out.push({date:ds, bid});
    });
    if(!Object.keys(day).length) delete TRIPS[ds];
  });
  if(out.length){
    save('operations');
    const nm=b=>(((typeof BOATS!=='undefined'?BOATS:[]).find(x=>x.id===b))||{}).name||b;
    const msg='ถอดเรือออกจาก '+(r.name||rid)+' ในวันที่ปิด '+out.length+' รายการ · '+[...new Set(out.map(x=>nm(x.bid)))].join(', ');
    if(typeof flShowToast==='function') flShowToast(msg); else console.info('[closeRelease]', msg);
  }
  return out;
}
/* §closeNoWarn · สถานะของวันนั้น "หลังกดหนึ่งครั้ง" จะเป็นอะไร (2026-09-24)
   จำลองโดยไม่แตะข้อมูลจริง · ล้าง override ชั่วคราวแล้วคืนทันที
   ไม่มีฤดูกาลคร่อมเลย = เปิด · ตามกติกาเดิมของ getDayStatus ที่คืน null แล้วให้ผู้เรียกถือว่าเปิด */
function _dayStatusAfterToggle(r, dateStr){
  const had = r.overrides && Object.prototype.hasOwnProperty.call(r.overrides, dateStr);
  if(had){
    /* ล้าง override → กลับไปดูฤดูกาลข้างใต้ · ส่ง "สำเนาที่ตัดวันนั้นออก" ให้ getDayStatus คิด
       จะได้ไม่ต้องเขียนกติกาหาฤดูกาลซ้ำอีกชุด (อ่านที่เดียว ใช้สองที่)
       ⚠ ห้ามลบแล้วใส่คืนของจริง · ลำดับคีย์ในออบเจกต์จะสลับ แล้ว JSON ที่เซฟลงเซิร์ฟเวอร์
         จะเปลี่ยนทุกครั้งที่แค่กดดู ทั้งที่เนื้อหาเท่าเดิม */
    const c = {}; for(const k in r) c[k] = r[k];
    c.overrides = {};
    for(const k in (r.overrides || {})) if(k !== dateStr) c.overrides[k] = r.overrides[k];
    const after = getDayStatus(c, dateStr);
    return after ? after.type : 'open';
  }
  const cur = getDayStatus(r, dateStr);
  return cur ? (cur.type === 'open' ? 'closed' : 'open') : 'open';
}
// Guarded · checks booking impact when toggling a day to CLOSED
function toggleDayOverrideGuarded(rid, dateStr){
  if(!progEditMode) return; // must be in edit mode
  const r = ROUTES.find(x => x.id === rid); if(!r) return;
  /* §closeNoWarn · เคยข้ามคำเตือนทั้งดุ้นเมื่อวันนั้นมี override อยู่แล้ว
     เหตุผลเดิมคือ "ล้าง override = ย้อนกลับ ย้อนกลับไม่เซอร์ไพรส์ใคร" ซึ่งไม่จริง
     วันที่อยู่นอกทุกฤดูกาล (ช่องว่างระหว่างฤดู) ถูกเปิดขายด้วย override
     การล้าง override จึงเท่ากับ "ปิดวันนั้น" เต็ม ๆ และเงียบสนิท
     ของจริงที่เจอ · Whale Shark Phi Phi Maiton Sunset ช่วง 1–14 ต.ค. 2026
     อยู่ในช่องว่างระหว่างฤดู 30 ก.ย. กับ 15 ต.ค. · เปิดไว้ด้วย override ทั้ง 14 วัน
     มี booking ยืนยันแล้ว 8 ใบ 23 คน · กดปิดได้โดยไม่มีอะไรเตือนสักคำ
     ตอนนี้จึงเทียบสถานะ "ก่อน → หลัง" ของการกด ไม่ได้ดูว่าการเปลี่ยนมาจากทางไหน */
  const status = getDayStatus(r, dateStr);
  const before = status ? status.type : 'open';
  const willBeClosed = (before === 'open') && (_dayStatusAfterToggle(r, dateStr) === 'closed');
  if(!willBeClosed){
    toggleDayOverride(rid, dateStr);
    return;
  }
  // Check booking impact for this single day
  const impact = progCountBookingImpact(rid, dateStr, dateStr);
  if(impact.bookings.length === 0 && impact.trips.filter(t => !t.isCharter).length === 0){
    toggleDayOverride(rid, dateStr);
    return;
  }
  progShowImpactModalForDay(rid, dateStr, r.name, impact);
}
function progShowImpactModalForDay(rid, dateStr, routeName, impact){
  const existing = document.getElementById('prog-impact-modal');
  if(existing) existing.remove();
  const fmtD = s => s ? new Date(s).toLocaleDateString('en-US',{day:'numeric',month:'short',year:'numeric'}) : '—';
  const charterTrips = impact.trips.filter(t => t.isCharter);
  const normalTrips  = impact.trips.filter(t => !t.isCharter);
  const overlay = document.createElement('div');
  overlay.id = 'prog-impact-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:"DM Sans",sans-serif';
  const bookingsHTML = impact.bookings.length === 0 ? '' : `
    <div style="margin-top:14px">
      <div style="font-size:11px;font-weight:700;color:#C44A36;letter-spacing:.04em;text-transform:uppercase;margin-bottom:6px">⚠ Customer bookings affected · ${impact.bookings.length} · ${impact.totalPax} pax</div>
      <div style="max-height:140px;overflow-y:auto;border:1px solid #F0D5CE;border-radius:8px;background:#FFFAF8">
        ${impact.bookings.map(b => `<div style="display:flex;justify-content:space-between;padding:6px 10px;border-bottom:1px solid #F5E5E0;font-size:11px"><span style="font-weight:600;color:#1A2A33">${b.ref}</span><span style="color:#6B7785">${b.leadName||'—'}</span><span style="color:#C44A36;font-weight:600;font-family:Manrope,sans-serif">${b.pax} pax</span></div>`).join('')}
      </div>
    </div>`;
  const tripsHTML = normalTrips.length === 0 ? '' : `
    <div style="margin-top:12px">
      <div style="font-size:11px;font-weight:700;color:#8A6914;letter-spacing:.04em;text-transform:uppercase;margin-bottom:6px">⚠ Boat assignments will be lost · ${normalTrips.length}</div>
      <div style="max-height:90px;overflow-y:auto;border:1px solid #F0D9A0;border-radius:8px;background:#FFF6E5">
        ${normalTrips.map(t => `<div style="padding:5px 10px;border-bottom:1px solid #F0E2C0;font-size:11px;color:#1A2A33">${t.boatName}</div>`).join('')}
      </div>
    </div>`;
  const charterHTML = charterTrips.length === 0 ? '' : `
    <div style="margin-top:12px;padding:8px 10px;background:#F0E8FB;border:1px solid #D7B5F0;border-radius:8px">
      <div style="font-size:11px;font-weight:700;color:#6B289A;margin-bottom:3px">⚓ ${charterTrips.length} charter slot(s) on this day</div>
      <div style="font-size:10px;color:#6B289A">Charter is tied to a booking · cancel/reschedule the booking first</div>
    </div>`;
  overlay.innerHTML = `
    <div style="background:#fff;border-radius:14px;max-width:500px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 16px 40px rgba(0,0,0,.18)">
      <div style="padding:18px 20px;border-bottom:1px solid #F0EAE3">
        <div style="display:flex;align-items:center;gap:9px">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#FFE2DC;color:#C44A36;font-size:20px">⚠</span>
          <div style="flex:1">
            <div style="font-size:16px;font-weight:700;color:#C44A36">Close this day · impact warning</div>
            <div style="font-size:11px;color:#6B7785;margin-top:2px">${routeName} · ${fmtD(dateStr)}</div>
          </div>
        </div>
      </div>
      <div style="padding:18px 20px">
        <div style="font-size:12px;color:#1A2A33;line-height:1.5">Closing this day hides existing bookings from the schedule (bookings are kept). <b>Boats deployed on this route that day are taken off</b> so they are free for other routes · charter / agent-held boats stay.</div>
        ${bookingsHTML}
        ${tripsHTML}
        ${charterHTML}
        <div style="margin-top:14px;padding:10px 12px;background:#F4F8F5;border-radius:8px;font-size:11px;color:#1A2A33;line-height:1.5"><b style="color:#0F6E56">Recommended:</b> cancel/refund/reschedule affected bookings before closing.</div>
      </div>
      <div style="padding:14px 20px;background:#FAFBFA;border-top:1px solid #F0EAE3;display:flex;justify-content:flex-end;gap:8px">
        <button onclick="document.getElementById('prog-impact-modal').remove()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
        <button onclick="document.getElementById('prog-impact-modal').remove();toggleDayOverride('${rid}','${dateStr}')" style="padding:8px 18px;background:#C44A36;color:#fff;border:0;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(196,74,54,.22)">Close anyway</button>
      </div>
    </div>
  `;
  overlay.addEventListener('click', e => { if(e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

// Calendar month state for Programs detail panel
let calMonthStr=null; // 'YYYY-MM' — null means current month
function calNavMonth(delta){
  const base=calMonthStr?new Date(calMonthStr+'-01'):new Date();
  base.setMonth(base.getMonth()+delta);
  calMonthStr=`${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}`;
  renderSettings();
}
function calNavYear(delta){
  const base=calMonthStr?new Date(calMonthStr+'-01'):new Date();
  base.setFullYear(base.getFullYear()+delta);
  calMonthStr=`${base.getFullYear()}-${String(base.getMonth()+1).padStart(2,'0')}`;
  renderSettings();
}
function calResetToday(){calMonthStr=null;renderSettings();}

// ══ Drag-to-reorder · shared by Programs (per pier) and Markets ══════════════
// Rows opt in with: draggable="true" data-sort-id="<id>" data-sortgroup="<group>"
// Reordering is CONSTRAINED to the same group (a Panwa route can never land in Tub Lamu).
const LA_GRIP = '<span class="la-grip" title="ลากเพื่อจัดลำดับ" style="flex:none;display:flex;align-items:center;justify-content:center;width:16px;align-self:stretch;cursor:grab;color:#c2ccc7;user-select:none"><svg width="10" height="16" viewBox="0 0 10 16" fill="currentColor"><circle cx="2" cy="3" r="1.25"/><circle cx="8" cy="3" r="1.25"/><circle cx="2" cy="8" r="1.25"/><circle cx="8" cy="8" r="1.25"/><circle cx="2" cy="13" r="1.25"/><circle cx="8" cy="13" r="1.25"/></svg></span>';
let _laDragJustEnded = false;
function laMakeSortable(container, itemSel, onReorder){
  if(!container || container._laSortWired) return;
  container._laSortWired = true;
  let dragEl = null;
  container.addEventListener('dragstart', e=>{
    const it = e.target.closest(itemSel); if(!it) return;
    dragEl = it; it.style.opacity = '.45';
    try{ e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain', it.dataset.sortId||''); }catch(_){}
  });
  container.addEventListener('dragover', e=>{
    if(!dragEl) return;
    const it = e.target.closest(itemSel);
    if(!it || it===dragEl) return;
    if((it.dataset.sortgroup||'') !== (dragEl.dataset.sortgroup||'')) return;  // same pier / group only
    e.preventDefault();
    const r = it.getBoundingClientRect();
    it.parentNode.insertBefore(dragEl, ((e.clientY - r.top) > r.height/2) ? it.nextSibling : it);
  });
  container.addEventListener('drop', e=>{ e.preventDefault(); });
  container.addEventListener('dragend', ()=>{
    if(!dragEl) return;
    dragEl.style.opacity='';
    const grp = dragEl.dataset.sortgroup||'';
    dragEl = null;
    _laDragJustEnded = true; setTimeout(()=>{ _laDragJustEnded=false; }, 80);   // don't let the drop fire a row click
    const ids = [...container.querySelectorAll(itemSel)]
      .filter(x => (x.dataset.sortgroup||'') === grp)
      .map(x => x.dataset.sortId);
    if(typeof onReorder==='function') onReorder(ids, grp);
  });
}

// Stable order helper · a record with no `sort` yet keeps its current position (pre-migration data)
function laBySort(a,b){ const x=(a&&a.sort), y=(b&&b.sort); if(x==null&&y==null) return 0; if(x==null) return 1; if(y==null) return -1; return x-y; }
function laApplySort(arr){ if(Array.isArray(arr) && arr.some(r=>r&&r.sort!=null)) arr.sort(laBySort); return arr; }

/* §laSortSync · ยืนยันลำดับก่อนวาดทุกครั้ง · ถ้ามีทางเข้าอื่นที่ยังไม่ได้เรียง จะได้ไม่หลุด
   เรียงเฉพาะตอนที่ลำดับเพี้ยนจริง ๆ จะได้ไม่ไปรบกวน reference ของ array โดยไม่จำเป็น */
function laEnsureSorted(arr){
  if(!Array.isArray(arr) || !arr.some(function(r){ return r && r.sort != null; })) return false;
  var ok = true;
  for(var i=1; i<arr.length; i++){ if(laBySort(arr[i-1], arr[i]) > 0){ ok = false; break; } }
  if(ok) return false;
  arr.sort(laBySort); return true;
}
// Programs: reorder ROUTES *within one pier* — routes of other piers keep their exact slots
function stApplyRouteOrder(ids, pier){
  if(!Array.isArray(ids) || !ids.length || !pier) return;
  const byId={}; ROUTES.forEach(r=>{ byId[r.id]=r; });
  const ordered = ids.map(id=>byId[id]).filter(r=>r && r.pier===pier);
  const inPier  = ROUTES.filter(r=>r.pier===pier);
  if(ordered.length !== inPier.length) return;   // safety: bail rather than lose a route
  let k=0;
  const next = ROUTES.map(r => r.pier===pier ? ordered[k++] : r);
  ROUTES.length=0; next.forEach(r=>ROUTES.push(r));
  ROUTES.forEach((r,i)=>{ r.sort = i; });        // explicit order → survives reload (scalar col · diffed as a normal field)
  save('config');                                        // → localStorage → auto-sync to server
  renderSettings();
  const pn = pier==='panwa'?'VISIT PANWA':pier==='tublamu'?'TUB LAMU':pier.toUpperCase();
  if(typeof laSaveToast==='function') laSaveToast({kind:'success', title:'บันทึกลำดับ Program แล้ว', status:pn, sub:ordered.length+' โปรแกรม', dur:2600});
}

// Markets: reorder SB_MARKETS (drives the Markets list + the Market dropdown on +Agent)
function tmApplyMarketOrder(ids){
  if(!Array.isArray(ids) || !ids.length) return;
  const byId={}; SB_MARKETS.forEach(m=>{ byId[m.id]=m; });
  const next = ids.map(id=>byId[id]).filter(Boolean);
  SB_MARKETS.forEach(m=>{ if(next.indexOf(m)<0) next.push(m); });   // keep any straggler
  if(next.length !== SB_MARKETS.length) return;                     // safety: bail rather than lose a market
  SB_MARKETS = next;
  SB_MARKETS.forEach((m,i)=>{ m.sort = i; });                       // explicit order → survives reload
  if(typeof sbMarketsPersist==='function') sbMarketsPersist();      // → localStorage → auto-sync to server
  renderTeamMkt();
  if(typeof laSaveToast==='function') laSaveToast({kind:'success', title:'บันทึกลำดับ Market แล้ว', status:SB_MARKETS.length+' MARKETS', dur:2600});
}

/* ══ §progRedesign (2026-10-07) · หน้า Programs โฉมใหม่ ══════════════════════════════
   แถบบนแบบ Boat Operation (วันที่ซ้าย · wordmark กลาง · ชิปสรุปขวา) บนพื้น navy
   รายการซ้ายกระชับ มีแท็บท่า + ค้นหา + กรองตามสถานะ · ปุ่มแก้/ลบย้ายไปอยู่ในแผงรายละเอียด
   ตัวกรองทั้งหมดเป็นการซ่อน/โชว์แถวใน DOM เท่านั้น ไม่ได้ตัดแถวออกจากรายการ
   ⚠ ต้องเป็นแบบนี้ · ลากเรียงลำดับ (stApplyRouteOrder) อ่าน id ของทุกแถวในท่าเดียวกันจาก DOM
     ถ้ากรองด้วยการไม่วาดแถว ลำดับที่ส่งไปจะไม่ครบ (ตัวกันจะ bail = ลากแล้วไม่บันทึก) */
function progApplyFilter(){
  const box=document.getElementById('prog-list-box'); if(!box) return;
  const q=String(window._progQ||'').trim().toLowerCase(), st=window._progStat||'', pr=window._progPier||'all';
  let shown=0;
  box.querySelectorAll('.prog-grp').forEach(function(g){
    const okP=(pr==='all'||g.dataset.pier===pr); let n=0;
    g.querySelectorAll('.route-row-item').forEach(function(el){
      const ok=okP && (!st||el.dataset.pstat===st) && (!q||(el.dataset.q||'').indexOf(q)>=0);
      el.style.display=ok?'flex':'none'; if(ok) n++; });
    g.style.display=(okP && (n>0 || (!q && !st)))?'':'none'; shown+=n; });
  const em=document.getElementById('prog-nomatch'); if(em) em.style.display=shown?'none':'block';
  document.querySelectorAll('[data-progpier]').forEach(function(b){ const on=(b.dataset.progpier===pr);
    b.style.background=on?'#0F1B3D':'#fff'; b.style.color=on?'#fff':'#0F1B3D'; b.style.borderColor=on?'#0F1B3D':'#CFCFC8'; });
  document.querySelectorAll('[data-progstat]').forEach(function(b){ b.style.boxShadow=(b.dataset.progstat===st)?'0 0 0 2px #fff':'none'; });
  if(typeof window._progListFit==='function') window._progListFit();
}
function progSetPier(p){ window._progPier=p||'all'; progApplyFilter(); }
function progSetStat(v){ window._progStat=(v && window._progStat!==v)?v:''; progApplyFilter(); }
function progSetQ(v){ window._progQ=v||''; progApplyFilter(); }
function renderSettings(){
  const wrap=document.getElementById('prog-pink-wrap');
  if(!wrap){
    // legacy path — fallback to old render if wrap not found
    return renderSettingsLegacy();
  }
  laEnsureSorted(ROUTES);   /* §laSortSync · ลำดับที่ลากไว้ต้องชนะลำดับแถวที่เซิร์ฟเวอร์ส่งมา */
  const dim={bg:'#F4F2EE',ink:'#1A1A1A',ink2:'#666',ink3:'#999',ink4:'#bbb',ink5:'#ccc',line:'rgba(0,0,0,.04)'};
  const SVG_PINK={accent:'#E03B7E',soft:'#FCE5EC',text:'#9F1B4F'};
  const fmtD=s=>s?new Date(s).toLocaleDateString('en-US',{day:'numeric',month:'short',year:'2-digit'}):'—';

  // KPI counts
  const totalProg=ROUTES.length;
  const openToday=ROUTES.filter(r=>isRouteActiveToday(r)).length;
  const closedToday=ROUTES.filter(r=>{const s=getRouteStatusNow(r);return s&&s.type==='closed';}).length;
  const noData=totalProg-openToday-closedToday;

  // Pier groups (needed for kpiStrip + list)
  /* §otherPier · เดิม if(groups[r.pier]) — ท่าที่ไม่มีในลิสต์ถูกทิ้งเงียบ ๆ
     เคยเกิดกับระนองมาแล้วรอบหนึ่ง และกับ other อีกรอบ · คราวนี้สร้าถังให้ตามค่าที่เจอจริง
     ค่าแปลกที่ไม่รู้จักก็ยังโผล่ แก้ได้ ดีกว่าหายไปโดยไม่บอก */
  const PIER_ORDER=LA_PIER_ORDER;   /* §pierOne · ตารางเดียวกับช่องเลือกทริป */
  const groups={}; PIER_ORDER.forEach(p=>{ groups[p]=[]; });
  /* §routeKind · โปรแกรมบกเข้าถัง land ตาม kind ไม่ใช่ตาม pier · pier ของมันว่างแล้ว */
  ROUTES.forEach(r=>{ const _p = laIsLandRoute(r) ? LAND_PIER : (r.pier||LAND_PIER); (groups[_p]=groups[_p]||[]).push(r); });
  const tlCount=(groups.tublamu||[]).length;
  const vpCount=(groups.panwa||[]).length;

  // §progRedesign · แถบบน · โครงและค่าสีชุดเดียวกับ .bop2-top ของหน้า Boat Operation
  const escP=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const _pd=new Date(TODAY_STR+'T00:00:00');
  const _chip='height:28px;padding:0 12px;border-radius:14px;display:inline-flex;align-items:center;font:700 11.5px inherit;font-family:inherit;border:1px solid transparent;cursor:pointer';
  const headerBar=`<style>
    #view-settings{padding:18px 18px 0;background:#16265C;min-height:100%;font-family:'DM Sans','IBM Plex Sans Thai',sans-serif}
    #view-settings > .page-hd{display:none}
    #view-settings #prog-pink-wrap{background:transparent !important;margin:0 !important;padding:0 !important}
    #view-settings #prog-q::placeholder{color:#B4BCDD}
    /* §progSticky (2026-10-07) · แถบบนตรึงไว้ตอนเลื่อน · กินเต็มขอบ (margin ติดลบเท่า padding ของหน้า) พื้นทึบ
       ไม่งั้นแถวรายการกับปฏิทินจะเลื่อนลอดให้เห็นข้างหลังตัวหนังสือ
       กล่องรายการซ้ายตรึงต่อจากใต้แถบนี้ · ความสูงแถบวัดจริงใน _progListFit เพราะแถบขึ้นสองบรรทัดได้บนจอแคบ */
    #view-settings #prog-top{position:sticky;top:0;z-index:6;margin:-18px -18px 11px;padding:13px 18px 11px;
      background:#16265C;box-shadow:0 6px 14px -8px rgba(2,10,30,.55)}
    @media (max-width:1100px){ #view-settings .prog-brand{display:none} }
    @media (max-width:820px){ #view-settings{padding:12px 10px 64px} #view-settings .prog-2col{grid-template-columns:1fr !important}
      #view-settings #prog-top{position:static;margin:-12px -10px 10px;padding:12px 10px 10px} }
  </style>
  <div id="prog-top" style="display:flex;align-items:center;gap:9px 12px;flex-wrap:wrap">
    <span style="flex:1 1 0;min-width:270px;display:flex;align-items:center;gap:9px">
      <span style="font-size:24px;font-weight:800;letter-spacing:-.02em;line-height:1;color:#fff;font-variant-numeric:tabular-nums">${_pd.getDate()}</span>
      <span style="line-height:1.15;display:inline-block">
        <b style="display:block;font-size:13px;font-weight:700;color:#fff">${['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][_pd.getDay()]}</b>
        <i style="display:block;font-size:9.5px;font-weight:700;letter-spacing:.14em;color:#B4BCDD;text-transform:uppercase;font-style:normal">${MONTHS_EN[_pd.getMonth()]} ${_pd.getFullYear()} · status today</i>
      </span>
      <input id="prog-q" type="search" aria-label="Search programs" placeholder="Search ${totalProg} programs" value="${escP(window._progQ||'')}" oninput="progSetQ(this.value)"
        style="margin-left:8px;width:210px;max-width:100%;height:36px;box-sizing:border-box;padding:0 14px;border:1px solid rgba(255,255,255,.30);border-radius:18px;background:rgba(255,255,255,.10);font:500 12.5px inherit;font-family:inherit;color:#fff;outline-color:#fff">
    </span>
    <span class="prog-brand" style="flex:none;text-align:center;white-space:nowrap">
      <i style="display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#B4BCDD;font-style:normal;margin-bottom:2px">LOVE ANDAMAN</i>
      <b style="display:block;font-size:16px;font-weight:800;letter-spacing:.30em;color:#fff">PROGRAMS</b>
    </span>
    <span style="flex:1 1 0;min-width:270px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end">
      <button onclick="progSetStat('')" title="Show all programs" style="${_chip};background:rgba(255,255,255,.10);color:#E8EBF7;border-color:rgba(255,255,255,.14)">Programs<b style="font-weight:800;margin-left:6px">${totalProg}</b></button>
      <button data-progstat="open" onclick="progSetStat('open')" title="Show only programs open today" style="${_chip};background:#D8F4E8;color:#0A5C3D">Open today<b style="font-weight:800;margin-left:6px">${openToday}</b></button>
      <button data-progstat="closed" onclick="progSetStat('closed')" title="Show only programs closed today" style="${_chip};background:#FBE0DD;color:#8E2A20">Closed today<b style="font-weight:800;margin-left:6px">${closedToday}</b></button>
      <button data-progstat="none" onclick="progSetStat('none')" title="Show only programs with no season set" style="${_chip};background:#FBEBD3;color:#7A4300">No season set<b style="font-weight:800;margin-left:6px">${noData}</b></button>
      <button onclick="openRouteModal()" style="height:36px;padding:0 16px;border:none;border-radius:18px;background:#fff;color:#16265C;font:700 12px inherit;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>เพิ่มโปรแกรม
      </button>
    </span>
  </div>`;
  const kpiStrip='';

  const PIER_INFO={
    tublamu:{label:'Tub Lamu Pier',accent:'#0F6E56',bg:'#E1F5EE',color:'#0F6E56'},
    panwa:{label:'Visit Panwa',accent:'#185FA5',bg:'#E6F1FB',color:'#185FA5'},
    ranong:{label:'Ranong Pier',accent:'#BA7517',bg:'#FAEEDA',color:'#854F0B'},
    other:{label:'Other · ไม่ใช้ท่าเรือ',accent:'#5B289A',bg:'#F3EAFB',color:'#5B289A'}   // §otherPier
  };

  // Build list panel · §progRedesign · แถวกระชับ · หัวกลุ่มตามท่า · ครอบด้วย .prog-grp ให้ตัวกรองซ่อนทั้งกลุ่มได้
  const fmtP=s=>s?new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const _pierKeys=PIER_ORDER.filter(pk => pk==='tublamu' || pk==='panwa' || (groups[pk]||[]).length)
    .concat(Object.keys(groups).filter(pk => !PIER_ORDER.includes(pk) && (groups[pk]||[]).length));
  let listHtml='';
  _pierKeys.forEach(pier=>{
    const rows=groups[pier]||[];
    const pi=PIER_INFO[pier] || {label:pier,accent:'#5A5A52',bg:'#F1F0EC',color:'#5A5A52'};   // §otherPier · ค่าที่ไม่รู้จักก็ยังมีหัวข้อ
    listHtml+=`<div class="prog-grp" data-pier="${escP(pier)}">
      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:9px 14px 6px;background:#FAFAF7;border-bottom:1px solid #ECEBE6">
        <span style="font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#3E4658">${escP(pi.label)}</span>
        <span style="font-size:11px;color:#5B6170">${rows.length} programs</span>
      </div>`;
    if(!rows.length){
      listHtml+=`<div style="padding:14px;font-size:11.5px;color:#5B6170;text-align:center;border-bottom:1px solid #ECEBE6">ยังไม่มีโปรแกรม</div></div>`;
      return;
    }
    rows.forEach(r=>{
      const cur=getRouteStatusNow(r);
      const isOpen=cur&&cur.type==='open';
      const isClosed=cur&&cur.type==='closed';
      const statusColor=isOpen?'#1D9E75':isClosed?'#A32D2D':dim.ink4;
      const pill=isOpen?['Open','#DDF1EA','#0B5A43']:isClosed?['Closed','#FBE3E0','#8E2019']:['No season','#FBEBD3','#7A4300'];
      const subTxt=cur ? `${isOpen?'Open':'Closed'} ${fmtP(cur.from)} – ${fmtP(cur.to)}` : 'No season set';
      const isSel=selProgId===r.id;
      listHtml+=`<div class="route-row-item" data-rid="${r.id}" data-pstat="${isOpen?'open':isClosed?'closed':'none'}" data-q="${escP(((r.name||'')+' '+(r.islands||'')).toLowerCase())}" draggable="true" data-sort-id="${r.id}" data-sortgroup="${pier}" title="${escP(r.islands||'')}" style="display:flex;align-items:stretch;gap:9px;min-height:50px;box-sizing:border-box;padding:7px 12px 7px 6px;cursor:pointer;border-bottom:1px solid #ECEBE6;background:${isSel?'#E8F3FB':'#fff'};${isSel?'box-shadow:inset 3px 0 0 #1272B3;':''}">
        ${LA_GRIP}
        <span style="flex:none;width:4px;border-radius:2px;background:${r.color||statusColor}"></span>
        <span style="flex:1;min-width:0;align-self:center">
          <span style="display:block;font-size:13px;font-weight:600;line-height:1.3;color:#0F1B3D">${escP(r.name)}</span>
          <span style="display:block;margin-top:1px;font-size:11px;color:#5B6170">${subTxt}</span>
        </span>
        <span style="flex:none;align-self:center;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600;background:${pill[1]};color:${pill[2]}">${pill[0]}</span>
      </div>`;
    });
    listHtml+=`</div>`;
  });
  const _tab=(k,l,n)=>`<button data-progpier="${escP(k)}" onclick="progSetPier('${escP(k)}')" style="min-height:32px;padding:0 11px;border-radius:16px;border:1px solid #CFCFC8;background:#fff;color:#0F1B3D;font:600 12px inherit;font-family:inherit;cursor:pointer">${escP(l)} <span style="font:400 11.5px 'DM Mono',monospace;opacity:.75">${n}</span></button>`;
  const pierTabs=_tab('all','All',totalProg)+_pierKeys.map(pk=>_tab(pk, ((PIER_INFO[pk]||{}).label||pk).replace(/ Pier$/,'').replace(/ · .*$/,''), (groups[pk]||[]).length)).join('');
  /* §progScroll (2026-10-03) · หน้า Programs เลื่อนติด ๆ ขัด ๆ
     ผู้ใช้แจ้ง "ดูการ Scroll ในหน้านี้หน่อย ติด ๆ ขัด ๆ" · วัดแล้ว: รายการซ้าย 57 โปรแกรมสูง ~4,700px
     ส่วนแผงรายละเอียดขวา (ปฏิทิน 12 เดือน) สูง ~1,350px ถูกตรึงไว้ (sticky) ทั้งที่สูงกว่าจอ
     ครึ่งล่างของปฏิทินจึงค้างอยู่นอกจอ เลื่อนเท่าไหร่ก็ไม่ขึ้น จนกว่าจะเลื่อนสุดรายการ 5,000px
     สลับกัน · รายการซ้ายเป็นกล่องเลื่อนของตัวเอง สูงเท่าจอ ตรึงไว้ · แผงขวาไหลตามหน้าปกติ
     เลื่อนบนรายการ = เลื่อนรายการ (ไม่ลากหน้าไปด้วย) · เลื่อนบนปฏิทิน = เลื่อนหน้า เห็นครบทั้งปี */
  const listPanel=`<div id="prog-list-box" style="background:#fff;border-radius:12px;border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 40px rgba(2,10,30,.34);position:sticky;top:14px;max-height:calc(100vh - 28px);overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin">
    <div style="position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;background:#fff;border-bottom:1px solid #ECEBE6">${pierTabs}</div>
    ${listHtml}
    <div id="prog-nomatch" style="display:none;padding:22px 14px;text-align:center;font-size:12px;color:#5B6170">No programs match this filter.</div>
  </div>`;

  // Detail panel placeholder
  const detailPanel=`<div id="prog-detail-mount" style="background:white;border-radius:12px;border:1px solid rgba(255,255,255,.14);box-shadow:0 14px 40px rgba(2,10,30,.34);overflow:hidden;min-height:400px"></div>`;

  /* §progScroll · กดเลือกโปรแกรม = วาดใหม่ทั้งหน้า · กล่องรายการเป็นตัวใหม่ ตำแหน่งเลื่อนกลับเป็น 0
     จำไว้ก่อนแล้วคืนให้ ไม่งั้นเลือกโปรแกรมท้าย ๆ ทีไร รายการเด้งกลับบนสุดทุกครั้ง */
  const _keepList=(document.getElementById('prog-list-box')||{}).scrollTop||0;
  /* §progFit · แผงขวาเลื่อนในตัวเองแล้ว · กดสลับวันในเดือนท้าย ๆ = วาดใหม่ทั้งหน้า ต้องคืนตำแหน่งเลื่อน ไม่งั้นเด้งกลับบนสุดทุกคลิก */
  const _keepDet=(window._progDetFor===selProgId) ? ((document.getElementById('prog-detail-mount')||{}).scrollTop||0) : 0;
  wrap.innerHTML=`${headerBar}${kpiStrip}<div class="prog-2col" style="display:grid;grid-template-columns:380px minmax(0,1fr);gap:13px;align-items:start">${listPanel}${detailPanel}</div>`;
  progApplyFilter();   // §progRedesign · วาดใหม่ทั้งหน้าทุกครั้งที่เลือกโปรแกรม · ตัวกรองที่ค้างไว้ต้องกลับมาเหมือนเดิม

  /* §progScroll · กล่องรายการต้องจบในจอเสมอ · ตอนหน้ายังไม่เลื่อน กล่องเริ่มใต้หัวหน้า+แถบ KPI (~250px)
     ถ้าสูงเท่าจอเต็ม ๆ ท้ายกล่องจะหลุดใต้จอ โปรแกรมสุดท้ายมองไม่เห็น · วัดจากตำแหน่งจริงทุกครั้งที่หน้าเลื่อน */
  window._progListFit=function(){ const lb=document.getElementById('prog-list-box'); if(!lb||!lb.offsetParent) return;
    /* ท้ายหน้า · แผงขวาจบก่อนขอบจอ กล่องรายการต้องจบพร้อมกัน ไม่งั้น sticky ดันหัวกล่องขึ้นไปนอกจอ */
    const gp=lb.parentElement.getBoundingClientRect(), dm=document.getElementById('prog-detail-mount');
    /* จอแคบ (แท็บเล็ตแนวตั้ง / มือถือ) · สองแผงเรียงบน-ล่าง · กล่องรายการสูงแค่ ~45% ของจอ ไม่ตรึง
       และปล่อยให้เลื่อนต่อไปที่หน้าได้ ไม่งั้นนิ้วที่ปัดบนรายการจะลงไปหาปฏิทินข้างล่างไม่ได้ */
    const stack=!!dm&&dm.getBoundingClientRect().left<lb.getBoundingClientRect().right-4;
    lb.style.position=stack?'static':'sticky'; lb.style.overscrollBehavior=stack?'auto':'contain';
    if(stack){ const hs=Math.max(260, Math.round(window.innerHeight*0.45))+'px'; if(lb.style.maxHeight!==hs) lb.style.maxHeight=hs;
      if(dm){ dm.style.maxHeight='none'; dm.style.overflowY='visible'; } return; }
    /* §progFit (2026-10-07) · ผู้ใช้: "ควรตรึงขอบบนของ Header ก่อน ส่วนข้อมูลขวา ถ้าล้นค่อยมี Scroll down"
       รอบก่อนตรึงแค่แถบบน แต่หน้ายังเลื่อนได้ → หัวการ์ดสองใบเลื่อนขึ้นไปซุกใต้แถบ โดนตัดครึ่ง
       ตอนนี้หน้าไม่เลื่อนแล้ว · การ์ดสองใบสูงพอดีจอ (จากใต้แถบบนถึงขอบล่าง) แต่ละใบเลื่อนข้างในตัวเองเมื่อเนื้อหาล้น
       วัดจากตำแหน่งจริงของกริดตอนหน้ายังไม่เลื่อน (gp.top + scrollY) · แถบขึ้นสองบรรทัดก็ยังพอดี */
    const pt=document.getElementById('prog-top');
    const pin=(pt && getComputedStyle(pt).position==='sticky') ? Math.round(pt.getBoundingClientRect().height)+11 : 14;
    const pinPx=pin+'px'; if(lb.style.top!==pinPx) lb.style.top=pinPx;
    const absTop=gp.top+(window.scrollY||0);
    /* เผื่อ padding ล่างของ <main> ที่ครอบหน้าอยู่ · ไม่เผื่อ = หน้าจะยาวเกินจอไปเท่านั้นพอดี แล้วกลับมาเลื่อนได้อีก */
    const _mn=document.querySelector('main.main');
    const tail=Math.max(14, _mn ? (parseFloat(getComputedStyle(_mn).paddingBottom)||0) : 0)+2;
    const h=Math.max(320, Math.round(window.innerHeight-absTop-tail))+'px';
    if(lb.style.maxHeight!==h) lb.style.maxHeight=h;
    if(dm){ if(dm.style.maxHeight!==h) dm.style.maxHeight=h; dm.style.overflowY='auto'; dm.style.overflowX='hidden';
      dm.style.overscrollBehavior='contain'; dm.style.scrollbarWidth='thin'; } };
  if(!window._progListFitOn){ window._progListFitOn=1; let _q=0;
    const _f=()=>{ if(_q) return; _q=requestAnimationFrame(()=>{ _q=0; window._progListFit&&window._progListFit(); }); };
    window.addEventListener('scroll',_f,{passive:true}); window.addEventListener('resize',_f,{passive:true}); }
  window._progListFit();
  if(_keepList){ const _lb=document.getElementById('prog-list-box'); if(_lb) _lb.scrollTop=_keepList; }
  // Drag-to-reorder programs (constrained to the same pier)
  laMakeSortable(wrap, '.route-row-item', stApplyRouteOrder);

  // Wire up click handlers
  wrap.querySelectorAll('.route-row-item').forEach(el=>{
    el.addEventListener('click',e=>{
      if(_laDragJustEnded) return;                       // a drag just finished — don't also select the row
      if(e.target.closest('.la-grip')) return;           // grip is for dragging only
      if(e.target.closest('.rri-edit')||e.target.closest('.rri-del')) return;
      selProgId=el.dataset.rid;
      showSeasonForm=false;
      renderSettings();
    });
  });
  wrap.querySelectorAll('.rri-edit').forEach(btn=>{
    btn.addEventListener('click',e=>{e.stopPropagation();openRouteModal(btn.dataset.rid);});
  });
  wrap.querySelectorAll('.rri-del').forEach(btn=>{
    btn.addEventListener('click',e=>{e.stopPropagation();delRoute(btn.dataset.rid);});
  });

  renderProgDetailPink();
  window._progDetFor=selProgId;
  window._progListFit();
  if(_keepDet){ const _dm=document.getElementById('prog-detail-mount'); if(_dm) _dm.scrollTop=_keepDet; }
}

function renderProgDetailPink(){
  const mount=document.getElementById('prog-detail-mount');
  if(!mount)return;
  const dim={bg:'#F4F2EE',ink:'#1A1A1A',ink2:'#666',ink3:'#999',ink4:'#bbb',ink5:'#ccc',line:'rgba(0,0,0,.04)'};
  const SVG_PINK={accent:'#E03B7E',soft:'#FCE5EC',text:'#9F1B4F'};
  const fmtD=s=>s?new Date(s).toLocaleDateString('en-US',{day:'numeric',month:'short',year:'2-digit'}):'—';

  const r=ROUTES.find(x=>x.id===selProgId);
  if(!r){
    mount.innerHTML=`<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:400px;color:${dim.ink3};gap:10px">
      <div style="width:48px;height:48px;border-radius:50%;background:${dim.bg};display:flex;align-items:center;justify-content:center;color:${dim.ink4}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
      </div>
      <div style="font-size:12px;color:${dim.ink3}">เลือกโปรแกรมเพื่อจัดการ seasons</div>
    </div>`;
    return;
  }

  const cur=getRouteStatusNow(r);
  const isOpen=cur&&cur.type==='open';
  const isClosed=cur&&cur.type==='closed';
  const next=(r.seasons||[]).filter(s=>s.from>TODAY_STR).sort((a,b)=>a.from.localeCompare(b.from))[0];

  const statusColor=isOpen?'#1D9E75':isClosed?'#A32D2D':dim.ink4;
  const statusBg=isOpen?'#E1F5EE':isClosed?'#FCEBEB':'#F4F2EE';
  const statusText=isOpen?'#0F6E56':isClosed?'#A32D2D':dim.ink3;
  const statusLabel=isOpen?'OPEN':isClosed?'CLOSED':'NO DATA';

  // Header strip · §progRedesign · พื้นขาว · ปุ่มแยกตามหน้าที่ (แก้รายละเอียด / แก้วันเปิด-ปิด / ลบ)
  const escP=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const fmtP=s=>s?new Date(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const pillLbl=isOpen?'Open':isClosed?'Closed':'No season set';
  const pillBg=isOpen?'#DDF1EA':isClosed?'#FBE3E0':'#FBEBD3';
  const pillFg=isOpen?'#0B5A43':isClosed?'#8E2019':'#7A4300';
  const pierLbl=({tublamu:'Tub Lamu Pier',panwa:'Visit Panwa',ranong:'Ranong Pier'})[r.pier] || (laIsLandRoute(r)?'Other':(r.pier||'—'));
  const _hdYear=(calMonthStr?new Date(calMonthStr+'-01'):new Date()).getFullYear();
  const _hdOv=Object.keys(r.overrides||{}).filter(d=>d.startsWith(`${_hdYear}-`)).length;
  const _btn='height:36px;padding:0 15px;border-radius:18px;font:600 12px inherit;font-family:inherit;cursor:pointer';
  const _fact=(l,v,c)=>`<div style="flex:1 1 150px;padding:9px 14px;border-right:1px solid #ECEBE6"><div style="font-size:11px;color:#5B6170">${l}</div><div style="margin-top:2px;font-size:13.5px;font-weight:600;color:${c||'#0F1B3D'}">${v}</div></div>`;
  const headerStrip=`<div style="padding:16px 20px;border-bottom:1px solid #ECEBE6;background:#fff">
    <div style="display:flex;align-items:flex-start;gap:12px;flex-wrap:wrap">
      <span style="flex:none;width:8px;align-self:stretch;min-height:44px;border-radius:4px;background:${r.color||statusColor}"></span>
      <div style="flex:1;min-width:220px">
        <div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap">
          <span style="font-size:21px;font-weight:700;letter-spacing:-.01em;color:#0F1B3D">${escP(r.name)}</span>
          <span style="background:${pillBg};color:${pillFg};padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">${pillLbl}</span>
        </div>
        <div style="font-size:12px;color:#5B6170;margin-top:3px">${escP(pierLbl)} · ${escP(r.islands||'—')}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
        <button onclick="openRouteModal('${r.id}')" style="${_btn};background:#fff;color:#0F1B3D;border:1px solid #CFCFC8">Edit details</button>
        ${progEditMode
          ? `<button onclick="toggleProgEdit(false)" style="${_btn};background:#0B6B4F;color:#fff;border:1px solid #0B6B4F;font-weight:700">Done editing</button>`
          : `<button onclick="toggleProgEdit(true)" style="${_btn};background:#1272B3;color:#fff;border:1px solid #1272B3">Edit seasons &amp; days</button>`
        }
        <button onclick="delRoute('${r.id}')" aria-label="Delete program" title="Delete program" style="width:36px;height:36px;border-radius:18px;background:#fff;border:1px solid #CFCFC8;color:#8E2019;cursor:pointer;display:inline-flex;align-items:center;justify-content:center">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    </div>
    <div style="display:flex;flex-wrap:wrap;margin-top:14px;border:1px solid #ECEBE6;border-radius:10px;overflow:hidden">
      ${_fact('Today', pillLbl, pillFg)}
      ${_fact('Current period', cur?`${fmtP(cur.from)} – ${fmtP(cur.to)}`:'—')}
      ${_fact('Next change', next?`${next.type==='open'?'Opens':'Closes'} ${fmtP(next.from)}`:'—')}
      ${_fact(`Days set by hand · ${_hdYear}`, `<span style="font-family:'DM Mono',monospace;font-weight:500">${_hdOv}</span>`)}
    </div>
    ${progEditMode
      ? `<div style="margin-top:10px;padding:8px 12px;background:#FFF6E5;border:1px solid #F0D9A0;border-radius:8px;font-size:11.5px;color:#8A4B00;font-weight:600">Edit mode · changes affect bookings &amp; boat assignments</div>`
      : ''
    }
  </div>`;

  // Seasons list
  const seasons=(r.seasons||[]).slice().sort((a,b)=>a.from.localeCompare(b.from));
  const pastSeasons=seasons.filter(s=>s.to<TODAY_STR);
  const currentSeasons=seasons.filter(s=>s.from<=TODAY_STR&&s.to>=TODAY_STR);
  const futureSeasons=seasons.filter(s=>s.from>TODAY_STR);

  /* §progSeasonUI (2026-10-07) · ผู้ใช้: "ตรงนี้หลุดดีไซน์ไป" · ส่วน Seasons ยังเป็นโฉมเก่า (ปุ่มชมพู ป้ายเล็ก วันที่ย่อปีสองหลัก)
     ปรับให้ใช้ชุดเดียวกับส่วนบนของการ์ด: ป้ายสถานะ วันที่เต็ม ปุ่มลบมีไอคอนถังขยะ */
  const buildSeasonRow=(s)=>{
    const isCur=s.from<=TODAY_STR&&s.to>=TODAY_STR;
    const isPast=s.to<TODAY_STR;
    const isFuture=s.from>TODAY_STR;
    const isO=s.type==='open';
    return `<div style="display:flex;align-items:center;gap:12px;min-height:44px;padding:6px 20px;border-bottom:1px solid #ECEBE6;background:${isCur?'#F3F8FC':'#fff'};opacity:${isPast?0.6:1}">
      <span style="flex:none;min-width:54px;text-align:center;background:${isO?'#DDF1EA':'#FBE3E0'};color:${isO?'#0B5A43':'#8E2019'};padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">${isO?'Open':'Closed'}</span>
      <span style="font-size:13px;font-weight:500;color:#0F1B3D;flex:1">${fmtP(s.from)} – ${fmtP(s.to)}</span>
      ${isCur?`<span style="background:#0F1B3D;color:#fff;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">Current</span>`:isFuture?`<span style="background:#F1F0EC;color:#3E4658;padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600">Upcoming</span>`:''}
      ${progEditMode ? `<button onclick="delSeason('${r.id}','${s.id}')" aria-label="Delete season" title="Delete this season" style="flex:none;width:32px;height:32px;border-radius:16px;background:#fff;border:1px solid #CFCFC8;color:#8E2019;cursor:pointer;display:inline-flex;align-items:center;justify-content:center">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/></svg>
      </button>` : ''}
    </div>`;
  };

  // Build sections
  const _secH=(t)=>`<div style="font-size:11px;font-weight:700;color:#3E4658;text-transform:uppercase;letter-spacing:.08em;padding:9px 20px 6px;background:#FAFAF7;border-bottom:1px solid #ECEBE6">${t}</div>`;
  let seasonsHtml='';
  if(currentSeasons.length) seasonsHtml+=_secH('Current')+currentSeasons.map(buildSeasonRow).join('');
  if(futureSeasons.length)  seasonsHtml+=_secH(`Upcoming · ${futureSeasons.length}`)+futureSeasons.map(buildSeasonRow).join('');
  if(pastSeasons.length)    seasonsHtml+=_secH(`Past · ${pastSeasons.length}`)+pastSeasons.map(buildSeasonRow).join('');
  if(!seasonsHtml){
    seasonsHtml=`<div style="padding:22px 20px;text-align:center;color:#5B6170;font-size:12.5px;border-top:1px solid #ECEBE6">ยังไม่มี Season — กด เพิ่ม Season เพื่อเริ่มตั้งค่า</div>`;
  }

  // §progSeasonModal · ฟอร์มเพิ่ม Season ย้ายไปเป็น popup (progSeasonModalOpen) · ไม่มีฟอร์มฝังท้ายการ์ดแล้ว
  const addFormHtml='';

  // Calendar timeline — full year view, 12 months grid
  const calBase=calMonthStr?new Date(calMonthStr+'-01'):new Date();
  const calYear=calBase.getFullYear();
  const overrideCount=Object.keys(r.overrides||{}).filter(d=>d.startsWith(`${calYear}-`)).length;

  const MONTH_NAMES=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  function buildMiniMonth(monthIdx){
    const firstDay=new Date(calYear,monthIdx,1).getDay();
    const daysInMonth=new Date(calYear,monthIdx+1,0).getDate();
    let cells='', nClosedHand=0;
    for(let i=0;i<firstDay;i++) cells+=`<div></div>`;
    for(let d=1;d<=daysInMonth;d++){
      const ds=`${calYear}-${String(monthIdx+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const st=getDayStatus(r,ds);
      const isToday=ds===TODAY_STR;
      const isOverride=!!(r.overrides&&r.overrides[ds]);
      /* §progRedesign · สี่สถานะแยกกันด้วยความเข้ม ไม่ใช่แค่สี
           เปิด = เขียวอ่อน · ปิดตาม Season = เทา · ปิดเองรายวัน = แดงทึบ · เปิดเองรายวัน = เขียวอ่อนมีขอบ */
      let bg='transparent',fg='#9A9A92',ring='none';
      if(st){
        if(st.type==='open'){ bg='#DDF1EA'; fg='#0B3D2E'; if(isOverride) ring='inset 0 0 0 1.5px #0B6B4F'; }
        else if(isOverride){ bg='#A1271F'; fg='#FFFFFF'; nClosedHand++; }
        else { bg='#ECEBE6'; fg='#5B6170'; }
      }
      if(isToday) ring='inset 0 0 0 2px #0F1B3D'+((st&&st.type!=='open'&&isOverride)?', inset 0 0 0 3px #fff':'');
      const dayClickHandler = progEditMode ? `onclick="toggleDayOverrideGuarded('${r.id}','${ds}')"` : '';
      const dayCursor = progEditMode ? 'pointer' : 'default';
      const dayHover = progEditMode ? "onmouseover=\"this.style.transform='scale(1.15)';this.style.zIndex='5'\" onmouseout=\"this.style.transform='';this.style.zIndex=''\"" : '';
      cells+=`<div ${dayClickHandler} title="${ds}${isOverride?' · set by hand':''}${progEditMode?'':' · read-only · click Edit seasons and days'}" style="position:relative;height:26px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:${isToday||(isOverride&&st&&st.type!=='open')?600:400};color:${fg};background:${bg};box-shadow:${ring};border-radius:4px;cursor:${dayCursor};transition:transform .1s;font-family:'DM Mono',monospace" ${dayHover}>${d}</div>`;
    }
    const isCurrentMonth=(new Date().getFullYear()===calYear)&&(new Date().getMonth()===monthIdx);
    return `<div>
      <div style="font-size:11px;font-weight:700;color:#0F1B3D;text-transform:uppercase;letter-spacing:.06em;margin-bottom:5px;display:flex;align-items:baseline;justify-content:space-between;gap:6px">
        <span>${MONTH_NAMES[monthIdx]}${isCurrentMonth?` <span style="background:#0F1B3D;color:#fff;padding:1px 5px;border-radius:4px;font-size:8.5px;letter-spacing:.04em;vertical-align:1px">NOW</span>`:''}</span>
        ${nClosedHand?`<span style="font-size:10.5px;font-weight:600;color:#8E2019;text-transform:none;letter-spacing:0">${nClosedHand} closed</span>`:''}
      </div>
      <!-- §progWd · ผู้ใช้แจ้ง "ตัวย่อของวันให้เห็นแยกกันหน่อย บางที User งง" · ใช้สองตัวอักษร ไม่ซ้ำกันสักวัน -->
      <div data-progwd="1" style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px;font-size:9.5px;color:#5B6170;text-align:center;margin-bottom:3px;font-weight:600">
        <span style="color:#A63A1C">Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span style="color:#A63A1C">Sa</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${cells}</div>
    </div>`;
  }

  let monthsHtml='';
  for(let m=0;m<12;m++) monthsHtml+=buildMiniMonth(m);

  const _lg=(sw,l)=>`<span style="display:inline-flex;align-items:center;gap:6px"><span style="width:16px;height:16px;border-radius:4px;box-sizing:border-box;${sw}"></span>${l}</span>`;
  const _nav='width:32px;height:32px;background:#fff;border:1px solid #CFCFC8;border-radius:8px;cursor:pointer;color:#0F1B3D;display:inline-flex;align-items:center;justify-content:center';
  const calendarHtml=`<div style="padding:14px 20px 18px;background:white">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:8px">
        <button onclick="calNavYear(-1)" aria-label="Previous year" style="${_nav}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg></button>
        <span style="font-size:16px;font-weight:500;min-width:52px;text-align:center;font-family:'DM Mono',monospace;color:#0F1B3D">${calYear}</span>
        <button onclick="calNavYear(1)" aria-label="Next year" style="${_nav}"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg></button>
        ${calMonthStr&&new Date().getFullYear()!==calYear?`<button onclick="calResetToday()" style="height:32px;background:#fff;border:1px solid #CFCFC8;border-radius:8px;padding:0 10px;cursor:pointer;color:#0F1B3D;font:600 11.5px inherit;font-family:inherit">This year</button>`:''}
        ${overrideCount?`<span style="background:#F1F0EC;color:#3E4658;padding:2px 8px;border-radius:6px;font-size:11px;font-weight:600">${overrideCount} day${overrideCount>1?'s':''} set by hand</span>`:''}
      </div>
      <div style="display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;font-size:11.5px;color:#3E4658">
        ${_lg('background:#DDF1EA','Open')}
        ${_lg('background:#ECEBE6','Closed (season)')}
        ${_lg('background:#A1271F','Closed by hand')}
        ${_lg('background:#DDF1EA;border:1.5px solid #0B6B4F','Opened by hand')}
        ${_lg('border:2px solid #0F1B3D','Today')}
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px 20px">${monthsHtml}</div>
    <div style="margin-top:12px;font-size:11.5px;color:#5B6170">${progEditMode?'คลิกที่วันใดวันหนึ่งเพื่อสลับสถานะ open/closed · ระบบจะเตือนถ้ามี booking ในวันนั้น':'Read-only · กดปุ่ม Edit seasons &amp; days ด้านบนเพื่อเริ่มแก้'}</div>
  </div>`;

  mount.innerHTML=`${headerStrip}
    ${calendarHtml}
    <div style="border-top:1px solid #ECEBE6">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 20px">
        <span style="font-size:13px;font-weight:700;color:#0F1B3D">Seasons <span style="font:400 12.5px 'DM Mono',monospace;color:#5B6170">${seasons.length}</span></span>
        <button onclick="progAddSeason()" title="${progEditMode?'Add a season':'Turns on edit mode and opens the season form'}" style="height:36px;padding:0 15px;border-radius:18px;background:#fff;color:#0F1B3D;border:1px solid #CFCFC8;font:600 12px inherit;font-family:inherit;cursor:pointer;display:inline-flex;align-items:center;gap:6px">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>เพิ่ม Season
        </button>
      </div>
      <div>${seasonsHtml}</div>
      ${addFormHtml}
    </div>`;

  /* §progSeasonModal · popup เป็นลูกของ body · หน้าวาดใหม่เมื่อไหร่ก็ตามที่ฟอร์มถูกปิด (บันทึก/ยกเลิก) popup ต้องหายตาม */
  if(!showSeasonForm){ const _sm=document.getElementById('prog-season-modal'); if(_sm) _sm.remove(); }
  if(showSeasonForm) setSeasonType(addSeasonType);
}

// Legacy fallback (kept for backward compat)
function renderSettingsLegacy(){
  laEnsureSorted(ROUTES);   /* §laSortSync */
  ROUTES.forEach(r=>{ if(groups[r.pier]) groups[r.pier].push(r); });
  const pm={tublamu:{label:'Tub Lamu Pier',dot:'var(--ocean-mid)'},panwa:{label:'Visit Panwa',dot:'var(--green)'},ranong:{label:'Ranong Pier',dot:'var(--amber)'}};
  const fmtD=s=>s?new Date(s).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'2-digit'}):'—';
  let html='';
  ['tublamu','panwa'].forEach(pier=>{
    const rows=groups[pier]||[];
    html+=`<div class="pier-group-hd"><div class="pgd" style="background:${pm[pier].dot}"></div><span class="pgd-label">${pm[pier].label}</span><span class="pgd-count">${rows.length} โปรแกรม</span></div>`;
    if(!rows.length) html+=`<div style="padding:12px 18px;font-size:11px;color:var(--ink-soft)">ยังไม่มีโปรแกรม</div>`;
    rows.forEach(r=>{
      const cur=getRouteStatusNow(r);
      const isOpen=cur&&cur.type==='open';
      const isClosed=cur&&cur.type==='closed';
      const badgeHtml=cur
        ?(isOpen?`<span class="pill pill-green">Open</span>`:`<span class="pill pill-red">Closed</span>`)
        :`<span class="pill pill-gray">ไม่มีข้อมูล</span>`;
      const isSel=selProgId===r.id;
      html+=`<div class="route-row-item${isSel?' selected':''}" data-rid="${r.id}" style="${isSel?'background:var(--ocean-50)':''}">
        <div class="rri-dot" style="background:${r.color};opacity:${isOpen?1:.5}"></div>
        <div style="flex:1;min-width:0">
          <div style="display:flex;align-items:center;gap:7px">
            <div class="rri-name" style="opacity:${isOpen?1:.65}">${r.name}</div>
            ${badgeHtml}
          </div>
          <div class="rri-sub">${r.islands}</div>
          ${cur?`<div style="font-size:10px;color:var(--ink-soft);margin-top:2px;font-family:'DM Mono',monospace">${fmtD(cur.from)} → ${fmtD(cur.to)}</div>`:''}
        </div>
        <div class="row-acts">
          <div class="act-btn rri-edit" data-rid="${r.id}"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></div>
          <div class="act-btn del rri-del" data-rid="${r.id}"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg></div>
        </div>
      </div>`;
    });
  });
  const listEl=document.getElementById('prog-list-main');
  listEl.innerHTML=html;
  listEl.querySelectorAll('.route-row-item').forEach(el=>{
    el.addEventListener('click',e=>{
      if(e.target.closest('.act-btn')) return;
      selProgId=el.dataset.rid;
      showSeasonForm=false;
      renderSettings();
      renderProgDetail();
    });
  });
  listEl.querySelectorAll('.rri-edit').forEach(btn=>{
    btn.addEventListener('click',e=>{e.stopPropagation();openRouteModal(btn.dataset.rid);});
  });
  listEl.querySelectorAll('.rri-del').forEach(btn=>{
    btn.addEventListener('click',e=>{e.stopPropagation();delRoute(btn.dataset.rid);});
  });
  renderProgDetail();
}

function renderProgDetail(){
  const r=ROUTES.find(x=>x.id===selProgId);
  document.getElementById('prog-detail-empty').style.display=r?'none':'flex';
  const content=document.getElementById('prog-detail-content');
  if(!r){content.style.display='none';return;}
  content.style.display='flex';

  const fmtD=s=>s?new Date(s).toLocaleDateString('th-TH',{day:'numeric',month:'short',year:'numeric'}):'ไม่กำหนด';
  const cur=getRouteStatusNow(r);
  const next=(r.seasons||[]).filter(s=>s.from>TODAY_STR).sort((a,b)=>a.from.localeCompare(b.from))[0];

  const statusBadge=cur
    ?(cur.type==='open'?`<span class="pill pill-green" style="font-size:11px">🟢 Open วันนี้</span>`:`<span class="pill pill-red" style="font-size:11px">🔴 Closed วันนี้</span>`)
    :`<span class="pill pill-gray" style="font-size:11px">ไม่มีข้อมูลวันนี้</span>`;

  const seasonsHtml=(r.seasons||[]).map(s=>{
    const isCur=s.from<=TODAY_STR&&s.to>=TODAY_STR;
    const dotColor=s.type==='open'?'var(--green)':'var(--red)';
    return `<div style="display:flex;align-items:center;gap:10px;padding:9px 16px;border-bottom:1px solid var(--border);background:${isCur?'rgba(45,138,94,.04)':''}">
      <div style="width:8px;height:8px;border-radius:50%;background:${dotColor};flex-shrink:0"></div>
      <span style="font-size:11px;font-weight:500;color:${s.type==='open'?'var(--green-dark)':'var(--red)'};width:50px;flex-shrink:0">${s.type==='open'?'Open':'Closed'}</span>
      <span style="font-size:11px;color:var(--ink);font-family:'DM Mono',monospace;flex:1">${fmtD(s.from)} → ${fmtD(s.to)}</span>
      ${isCur?`<span class="pill pill-blue" style="font-size:9px">วันนี้</span>`:''}
      ${progEditMode?`<button class="btn-xs del" onclick="delSeason('${r.id}','${s.id}')">ลบ</button>`:''}
    </div>`;
  }).join('');

  const addFormHtml=showSeasonForm?`
    <div style="padding:12px 16px;background:var(--sand);border-top:1px solid var(--border)">
      <div class="form-label" style="margin-bottom:8px">เพิ่ม Season ใหม่</div>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <div onclick="setSeasonType('open')" id="sst-open" style="flex:1;padding:6px;text-align:center;border-radius:var(--r-sm);cursor:pointer;border:1px solid var(--green);background:var(--green-light)">
          <div style="font-size:11px;font-weight:500;color:var(--green-dark)">Open</div>
        </div>
        <div onclick="setSeasonType('closed')" id="sst-closed" style="flex:1;padding:6px;text-align:center;border-radius:var(--r-sm);cursor:pointer;border:1px solid var(--border);background:var(--white)">
          <div style="font-size:11px;font-weight:500;color:var(--ink-soft)">Closed</div>
        </div>
      </div>
      <div class="form-2" style="margin-bottom:8px">
        <div><label class="form-label">วันที่เริ่ม</label><input type="date" id="new-season-from" style="width:100%"></div>
        <div><label class="form-label">วันที่สิ้นสุด</label><input type="date" id="new-season-to" style="width:100%"></div>
      </div>
      <div style="display:flex;gap:6px;justify-content:flex-end">
        <button class="btn btn-ghost btn-sm" onclick="cancelSeasonForm()">ยกเลิก</button>
        <button class="btn btn-primary btn-sm" onclick="saveNewSeasonGuarded('${r.id}')">บันทึก</button>
      </div>
    </div>`:'';

  content.innerHTML=`
    <div style="padding:14px 16px 12px;border-bottom:1px solid var(--border)">
      <div style="display:flex;align-items:flex-start;justify-content:space-between">
        <div>
          <div style="font-size:14px;font-weight:600;color:var(--ink)">${r.name}</div>
          <div style="font-size:11px;color:var(--ink-soft);margin-top:2px">${r.pier==='tublamu'?'Tub Lamu Pier':'Visit Panwa'}</div>
          <div style="margin-top:6px">${statusBadge}</div>
          ${next?`<div style="font-size:10px;color:var(--ink-soft);margin-top:4px">ถัดไป: ${next.type==='open'?'Open':'Closed'} ${fmtD(next.from)}</div>`:''}
        </div>
      </div>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 16px 6px">
      <span style="font-size:10px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--ink-soft)">Seasons</span>
      <div style="display:flex;gap:6px;align-items:center">
        ${progEditMode
          ? `<button class="btn btn-primary btn-sm" onclick="startSeasonForm()" style="font-size:11px;padding:4px 10px">+ เพิ่ม Season</button>
             <button onclick="toggleProgEdit(false)" style="font-size:11px;padding:5px 12px;background:#0F6E56;color:#fff;border:0;border-radius:14px;cursor:pointer;font-weight:600;font-family:inherit">✓ Done</button>`
          : `<button onclick="toggleProgEdit(true)" style="font-size:11px;padding:5px 12px;background:#fff;color:#6B7785;border:1px solid #DDE2DE;border-radius:14px;cursor:pointer;font-weight:600;font-family:inherit;display:inline-flex;align-items:center;gap:5px">✎ Modify</button>`
        }
      </div>
    </div>
    ${!progEditMode ? `<div style="margin:0 16px 6px;padding:6px 10px;background:#F4F8F5;border:1px solid #DDE2DE;border-radius:8px;font-size:10px;color:#6B7785;display:flex;align-items:center;gap:6px">🔒 <span>Read-only · click <b>Modify</b> to enable edits</span></div>` : `<div style="margin:0 16px 6px;padding:6px 10px;background:#FFF6E5;border:1px solid #F0D9A0;border-radius:8px;font-size:10px;color:#A05A1A;display:flex;align-items:center;gap:6px">✎ <span>Edit mode · changes affect bookings & boat assignments</span></div>`}
    <div style="flex:1;overflow-y:auto">
      ${seasonsHtml||'<div style="padding:16px;font-size:12px;color:var(--ink-soft)">ยังไม่มี season</div>'}
    </div>
    ${addFormHtml}
  `;
  if(showSeasonForm) setSeasonType(addSeasonType);
}

function toggleProgEdit(on){
  progEditMode = !!on;
  showSeasonForm = false; // close any open form when toggling
  renderSettings();
}

function startSeasonForm(){showSeasonForm=true;renderSettings();}
/* §progAddSeason (2026-10-07) · ผู้ใช้ถาม "ปุ่ม add season หายไปไหม" · ปุ่มเดิมโผล่เฉพาะตอนอยู่ในโหมดแก้ไข คนหาไม่เจอ
   ตอนนี้โชว์ตลอด · กดแล้วเข้าโหมดแก้ไข (แถบเตือนสีเหลืองขึ้นตามปกติ) และเปิดฟอร์มให้เลย
   ฟอร์มอยู่ท้ายแผงขวาซึ่งเลื่อนในตัวเอง · ต้องเลื่อนให้เห็น ไม่งั้นกดแล้วเหมือนไม่มีอะไรเกิดขึ้น */
function progAddSeason(){
  progEditMode=true; showSeasonForm=true;
  renderSettings();
  progSeasonModalOpen();
}
/* §progSeasonModal (2026-10-07) · ผู้ใช้: "ขอเป็น ปุ่มแอด Season ให้เป็น Popup เด้งขึ้นแทน"
   ใช้ id เดิมของฟอร์ม (new-season-from / new-season-to / sst-open / sst-closed) ตั้งใจ
   saveNewSeasonGuarded · saveNewSeason · setSeasonType · หน้าต่างเตือนผลกระทบ booking อ่านจาก id พวกนี้อยู่แล้ว
   จึงไม่ต้องแตะตรรกะบันทึกหรือการเตือนเลย · popup เป็นแค่เปลือกใหม่ของฟอร์มเดิม
   ปิด = cancelSeasonForm() → showSeasonForm=false → renderProgDetailPink ลบ popup ให้เอง
   หน้าต่างเตือนผลกระทบ (z-index 9999) ขึ้นทับ popup นี้ (4000) ได้ตามปกติ */
function progSeasonModalOpen(){
  const r=ROUTES.find(x=>x.id===selProgId); if(!r) return;
  const old=document.getElementById('prog-season-modal'); if(old) old.remove();
  const esc=(x)=>String(x==null?'':x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const el=document.createElement('div');
  el.id='prog-season-modal';
  el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true');
  el.style.cssText="position:fixed;inset:0;z-index:4000;display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;background:rgba(10,18,48,.56);font-family:'DM Sans','IBM Plex Sans Thai',sans-serif";
  const lbl='display:block;font-size:12.5px;font-weight:600;color:#3D3D38';
  const inp="display:block;width:100%;box-sizing:border-box;margin-top:6px;height:44px;padding:0 12px;border:1.5px solid #C9CCD6;border-radius:10px;font:500 14px 'DM Mono',monospace;color:#0F1B3D;background:#fff;outline-color:#16265C";
  const seg='flex:1;padding:8px 10px;text-align:center;border-radius:8px;cursor:pointer;border:1.5px solid rgba(0,0,0,.04);background:white';
  el.innerHTML='<div style="width:460px;max-width:100%;background:#fff;border-radius:16px;box-shadow:0 24px 70px rgba(2,10,30,.45);overflow:hidden;color:#0F1B3D">'
    +'<div style="padding:20px 22px 0">'
    +'<div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#5F5F58;font-weight:700">Programs · Season</div>'
    +'<div style="margin-top:3px;font-size:21px;font-weight:700;letter-spacing:-.01em">เพิ่ม Season</div>'
    +'<div style="margin-top:2px;font-size:13px;color:#5B6170">'+esc(r.name)+'</div>'
    +'<div style="margin-top:16px;'+lbl.replace('display:block;','')+'">ประเภท</div>'
    +'<div style="display:flex;gap:8px;margin-top:6px">'
    +'<div id="sst-open" role="button" tabindex="0" onclick="setSeasonType(\'open\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();setSeasonType(\'open\')}" style="'+seg+'"><div style="font-size:13px;font-weight:600;color:#999;display:flex;align-items:center;justify-content:center;gap:6px;min-height:26px"><span style="width:7px;height:7px;border-radius:50%;background:#1D9E75"></span>Open</div></div>'
    +'<div id="sst-closed" role="button" tabindex="0" onclick="setSeasonType(\'closed\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();setSeasonType(\'closed\')}" style="'+seg+'"><div style="font-size:13px;font-weight:600;color:#999;display:flex;align-items:center;justify-content:center;gap:6px;min-height:26px"><span style="width:7px;height:7px;border-radius:50%;background:#A32D2D"></span>Closed</div></div>'
    +'</div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">'
    +'<div><label for="new-season-from" style="'+lbl+'">วันที่เริ่ม</label><input type="date" id="new-season-from" style="'+inp+'"></div>'
    +'<div><label for="new-season-to" style="'+lbl+'">วันที่สิ้นสุด</label><input type="date" id="new-season-to" style="'+inp+'"></div>'
    +'</div>'
    +'<div id="prog-season-hint" style="min-height:18px;margin-top:8px;font-size:12px;color:#5F5F58">ถ้าเลือก Closed แล้วช่วงนั้นมี booking หรือเรือที่จัดไว้ ระบบจะเตือนก่อนบันทึก</div>'
    +'</div>'
    +'<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px;padding:14px 22px;background:#F7F7F5;border-top:1px solid #E2E2DC">'
    +'<button type="button" onclick="cancelSeasonForm()" style="height:40px;padding:0 18px;border-radius:10px;border:1px solid #D9D9D2;background:#fff;color:#3D3D38;font:600 13.5px inherit;font-family:inherit;cursor:pointer">ยกเลิก</button>'
    +'<button type="button" onclick="progSeasonModalSave()" style="height:40px;padding:0 18px;border-radius:10px;border:1px solid #16265C;background:#16265C;color:#fff;font:600 13.5px inherit;font-family:inherit;cursor:pointer">บันทึก Season</button>'
    +'</div></div>';
  el.addEventListener('mousedown', function(e){ if(e.target===el) cancelSeasonForm(); });
  el.addEventListener('keydown', function(e){
    if(e.key==='Escape'){ e.preventDefault(); cancelSeasonForm(); }
    else if(e.key==='Enter' && e.target && e.target.tagName==='INPUT'){ e.preventDefault(); progSeasonModalSave(); }
  });
  document.body.appendChild(el);
  setSeasonType(addSeasonType);
  const f=document.getElementById('new-season-from'); if(f) f.focus();
}
function progSeasonModalSave(){
  const f=document.getElementById('new-season-from'), t=document.getElementById('new-season-to'), h=document.getElementById('prog-season-hint');
  if(!f||!t) return;
  const bad=(el,msg)=>{ el.style.borderColor='#B3261E'; if(h){ h.style.color='#B3261E'; h.textContent=msg; } el.focus(); };
  f.style.borderColor='#C9CCD6'; t.style.borderColor='#C9CCD6';
  if(!f.value){ bad(f,'กรุณาระบุวันที่เริ่ม'); return; }
  if(!t.value){ bad(t,'กรุณาระบุวันที่สิ้นสุด'); return; }
  if(f.value>t.value){ bad(t,'วันที่สิ้นสุดต้องไม่ก่อนวันที่เริ่ม'); return; }
  saveNewSeasonGuarded(selProgId);   // ตรรกะเดิมทั้งหมด · บันทึกเลย หรือเปิดหน้าต่างเตือนผลกระทบก่อน
}
function cancelSeasonForm(){showSeasonForm=false;renderSettings();}
function setSeasonType(t){
  addSeasonType=t;
  const o=document.getElementById('sst-open');
  const c=document.getElementById('sst-closed');
  if(!o||!c) return;
  const baseStyle='flex:1;padding:8px 10px;text-align:center;border-radius:8px;cursor:pointer;';
  if(t==='open'){
    o.style.cssText=baseStyle+'border:1.5px solid #1D9E75;background:#E1F5EE';
    o.querySelector('div').style.color='#0F6E56';
    c.style.cssText=baseStyle+'border:1.5px solid rgba(0,0,0,.04);background:white';
    c.querySelector('div').style.color='#999';
  } else {
    c.style.cssText=baseStyle+'border:1.5px solid #A32D2D;background:#FCEBEB';
    c.querySelector('div').style.color='#A32D2D';
    o.style.cssText=baseStyle+'border:1.5px solid rgba(0,0,0,.04);background:white';
    o.querySelector('div').style.color='#999';
  }
}
function saveNewSeason(rid){
  const from=document.getElementById('new-season-from').value;
  const to=document.getElementById('new-season-to').value;
  if(!from||!to){alert('กรุณาระบุวันที่');return;}
  const r=ROUTES.find(x=>x.id===rid);if(!r)return;
  if(!r.seasons) r.seasons=[];
  r.seasons.push({id:'s'+Date.now(),type:addSeasonType,from,to});
  r.seasons.sort((a,b)=>a.from.localeCompare(b.from));
  showSeasonForm=false;
  save('config');renderSettings();
}

// ─── Guarded save: warns if closing dates with existing bookings/assignments ───
/* §closeImpact · เลขที่ใบจองที่คนอ่านออก · ชุดเดียวกับที่ทั้งระบบใช้ */
function _impRef(bk){ return (bk && (bk.voucherRef || bk.code || bk.ref || bk.id)) || '—'; }
function progCountBookingImpact(routeId, from, to){
  // Scan SB_BOOKINGS for trips in range × route
  const affectedBookings = [];
  let totalPax = 0;
  if(typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS)){
    SB_BOOKINGS.forEach(bk => {
      if(bk.status === 'cancelled' || bk.status === 'rejected' || bk.status === 'cancelled_weather') return;
      /* §closeImpact · ใบรุ่นเก่า · วันอยู่ที่ travelDate เส้นทางอยู่ที่ programId
         ใช้เกณฑ์ชุดเดียวกับ getAllotment() ที่นับที่นั่งของใบรุ่นเก่าอยู่แล้ว */
      if(bk.schemaVer !== 2 || !Array.isArray(bk.trips)){
        if(bk.programId === routeId && bk.travelDate >= from && bk.travelDate <= to){
          const p = bk.pax || {};
          const pax = (p.adult||0) + (p.child||0) + (p.infant||0);
          affectedBookings.push({ bookingId: bk.id, ref: _impRef(bk), date: bk.travelDate, pax,
                                  leadName: bk.leadPax || bk.customerName || '—', legacy:true });
          totalPax += pax;
        }
        return;
      }
      bk.trips.forEach(t => {
        if(t.routeId !== routeId) return;
        if(t.date < from || t.date > to) return;
        const pax = (typeof getTripPaxTotal === 'function') ? getTripPaxTotal(t) : ((t.ad||0) + (t.chd||0));
        affectedBookings.push({ bookingId: bk.id, ref: _impRef(bk), date: t.date, pax, leadName: bk.leadPax || '—' });
        totalPax += pax;
      });
    });
  }
  // Scan TRIPS for boat assignments on this route in range
  const affectedTrips = [];
  Object.entries(TRIPS || {}).forEach(([ds, dayOps]) => {
    if(ds < from || ds > to) return;
    Object.entries(dayOps).forEach(([bid, op]) => {
      if(op.route !== routeId) return;
      const boat = (typeof BOATS !== 'undefined') ? BOATS.find(b => b.id === bid) : null;
      affectedTrips.push({ date: ds, boatId: bid, boatName: boat?.name || bid, isCharter: !!op.charterBookingId });
    });
  });
  return { bookings: affectedBookings, totalPax, trips: affectedTrips };
}

function saveNewSeasonGuarded(rid){
  const from=document.getElementById('new-season-from').value;
  const to=document.getElementById('new-season-to').value;
  if(!from||!to){alert('กรุณาระบุวันที่');return;}
  if(from>to){alert('วันที่เริ่มต้องมาก่อนวันที่สิ้นสุด');return;}
  // For OPEN seasons · no impact check needed (opening doesn't hide bookings)
  if(addSeasonType !== 'closed'){
    saveNewSeason(rid);
    return;
  }
  // For CLOSED seasons · check what gets hidden
  const impact = progCountBookingImpact(rid, from, to);
  const r = ROUTES.find(x => x.id === rid);
  const routeName = r?.name || rid;
  if(impact.bookings.length === 0 && impact.trips.filter(t => !t.isCharter).length === 0){
    // Safe · no bookings or non-charter assignments · proceed normally
    saveNewSeason(rid);
    progReleaseBoats(rid); renderSettings();   /* §closeRelease · กวาดเรือที่ค้างจากการปิดครั้งก่อนด้วย */
    return;
  }
  // Show warning modal
  progShowImpactModal(rid, from, to, routeName, impact);
}

function progShowImpactModal(rid, from, to, routeName, impact){
  // Remove any existing modal
  const existing = document.getElementById('prog-impact-modal');
  if(existing) existing.remove();
  const fmtD = s => s ? new Date(s).toLocaleDateString('en-US',{day:'numeric',month:'short',year:'numeric'}) : '—';
  const charterTrips = impact.trips.filter(t => t.isCharter);
  const normalTrips  = impact.trips.filter(t => !t.isCharter);
  const overlay = document.createElement('div');
  overlay.id = 'prog-impact-modal';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:20px;font-family:"DM Sans",sans-serif';
  const bookingsHTML = impact.bookings.length === 0 ? '' : `
    <div style="margin-top:14px">
      <div style="font-size:11px;font-weight:700;color:#C44A36;letter-spacing:.04em;text-transform:uppercase;margin-bottom:6px">⚠ Customer bookings affected · ${impact.bookings.length} · ${impact.totalPax} pax</div>
      <div style="max-height:140px;overflow-y:auto;border:1px solid #F0D5CE;border-radius:8px;background:#FFFAF8">
        ${impact.bookings.slice(0,10).map(b => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-bottom:1px solid #F5E5E0;font-size:11px">
            <span style="font-weight:600;color:#1A2A33">${b.ref}</span>
            <span style="color:#6B7785;font-family:Manrope,sans-serif">${b.date}</span>
            <span style="color:#C44A36;font-weight:600;font-family:Manrope,sans-serif">${b.pax} pax</span>
          </div>
        `).join('')}
        ${impact.bookings.length > 10 ? `<div style="padding:6px 10px;font-size:10px;color:#6B7785;font-style:italic;text-align:center">+ ${impact.bookings.length - 10} more</div>` : ''}
      </div>
    </div>`;
  const tripsHTML = normalTrips.length === 0 ? '' : `
    <div style="margin-top:12px">
      <div style="font-size:11px;font-weight:700;color:#8A6914;letter-spacing:.04em;text-transform:uppercase;margin-bottom:6px">⚠ Boat assignments will be silently lost · ${normalTrips.length}</div>
      <div style="max-height:100px;overflow-y:auto;border:1px solid #F0D9A0;border-radius:8px;background:#FFF6E5">
        ${normalTrips.slice(0,8).map(t => `
          <div style="display:flex;justify-content:space-between;padding:5px 10px;border-bottom:1px solid #F0E2C0;font-size:11px">
            <span style="color:#1A2A33">${t.boatName}</span>
            <span style="color:#8A6914;font-family:Manrope,sans-serif">${t.date}</span>
          </div>
        `).join('')}
        ${normalTrips.length > 8 ? `<div style="padding:5px 10px;font-size:10px;color:#6B7785;font-style:italic;text-align:center">+ ${normalTrips.length - 8} more</div>` : ''}
      </div>
    </div>`;
  const charterHTML = charterTrips.length === 0 ? '' : `
    <div style="margin-top:12px;padding:8px 10px;background:#F0E8FB;border:1px solid #D7B5F0;border-radius:8px">
      <div style="font-size:11px;font-weight:700;color:#6B289A;margin-bottom:3px">⚓ ${charterTrips.length} charter booking(s) in this range</div>
      <div style="font-size:10px;color:#6B289A">Charter slots tied to customer bookings · cannot be silently closed · please cancel/reschedule the booking first</div>
    </div>`;
  overlay.innerHTML = `
    <div style="background:#fff;border-radius:14px;max-width:520px;width:100%;max-height:88vh;overflow:auto;box-shadow:0 16px 40px rgba(0,0,0,.18)">
      <div style="padding:18px 20px;border-bottom:1px solid #F0EAE3">
        <div style="display:flex;align-items:center;gap:9px">
          <span style="display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:#FFE2DC;color:#C44A36;font-size:20px">⚠</span>
          <div style="flex:1">
            <div style="font-size:16px;font-weight:700;color:#C44A36">Close period · impact warning</div>
            <div style="font-size:11px;color:#6B7785;margin-top:2px">${routeName} · ${fmtD(from)} → ${fmtD(to)}</div>
          </div>
        </div>
      </div>
      <div style="padding:18px 20px">
        <div style="font-size:12px;color:#1A2A33;line-height:1.5">Closing this date range will mark <b>${routeName}</b> as off-season. The system will <b>hide existing bookings &amp; boat assignments</b> from the schedule — but the underlying data still exists.</div>
        ${bookingsHTML}
        ${tripsHTML}
        ${charterHTML}
        <div style="margin-top:14px;padding:10px 12px;background:#F4F8F5;border-radius:8px;font-size:11px;color:#1A2A33;line-height:1.5">
          <b style="color:#0F6E56">Recommended:</b> handle the affected bookings <i>before</i> closing — cancel, refund, or reschedule them via Booking page.
        </div>
      </div>
      <div style="padding:14px 20px;background:#FAFBFA;border-top:1px solid #F0EAE3;display:flex;justify-content:space-between;align-items:center;gap:8px">
        <span style="font-size:10px;color:#6B7785">Data stays · only display hides</span>
        <div style="display:flex;gap:8px">
          <button onclick="document.getElementById('prog-impact-modal').remove()" style="padding:8px 18px;border:1.5px solid #C44A36;background:#fff;color:#C44A36;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit" onmouseover="this.style.background='#FFE2DC'" onmouseout="this.style.background='#fff'">Cancel</button>
          <button onclick="progConfirmCloseAnyway('${rid}')" style="padding:8px 18px;background:#C44A36;color:#fff;border:0;border-radius:8px;cursor:pointer;font-size:12px;font-weight:700;font-family:inherit;box-shadow:0 2px 6px rgba(196,74,54,.22)">Close anyway</button>
        </div>
      </div>
    </div>
  `;
  overlay.addEventListener('click', e => { if(e.target === overlay) overlay.remove(); });
  document.body.appendChild(overlay);
}

function progConfirmCloseAnyway(rid){
  const modal = document.getElementById('prog-impact-modal');
  if(modal) modal.remove();
  saveNewSeason(rid);
  progReleaseBoats(rid); renderSettings();   /* §closeRelease */
}
function delSeason(rid,sid){
  const r=ROUTES.find(x=>x.id===rid);if(!r)return;
  const s=(r.seasons||[]).find(x=>x.id===sid);if(!s)return;
  const fmtD=d=>d?new Date(d).toLocaleDateString('en-US',{day:'numeric',month:'short',year:'2-digit'}):'—';
  const typeLabel=s.type==='open'?'Open':'Closed';
  const msg=`ลบ Season นี้?\n\n${typeLabel} · ${fmtD(s.from)} → ${fmtD(s.to)}\nโปรแกรม: ${r.name}\n\nการลบนี้ไม่สามารถยกเลิกได้`;
  if(!confirm(msg))return;
  r.seasons=(r.seasons||[]).filter(x=>x.id!==sid);
  save('config'); progReleaseBoats(rid); renderSettings();   /* §closeRelease · ลบฤดูเปิด = วันนั้นปิด */
}

let selProgramStatus='active';
function pickProgramStatus(v){selProgramStatus=v;}
/* §famField · ตัวเลือกกลุ่มโปรแกรมในหน้าต่างแก้ไขเส้นทาง
   ค่าที่ยังไม่เคยตั้ง (familyId == null) จะโชว์ผลเดาจากชื่อไว้ให้ก่อน · กดบันทึกคือยืนยันค่านั้น
   ต่างจาก "— ไม่มีกลุ่ม —" ซึ่งแปลว่าตั้งใจไม่ผูกกลุ่ม (เก็บเป็น '') และจะไม่ถูกเดาทับอีก */
function _famFillRouteSelect(r){
  const sel=document.getElementById('fm-route-family');
  if(!sel) return;
  const FAMS=(typeof _BKV2_FAMILIES!=='undefined')?_BKV2_FAMILIES:[];
  let cur='';
  if(r){
    if(r.familyId!=null) cur=r.familyId;
    else { const g=(typeof bookingV2RouteFamilyGuess==='function')?bookingV2RouteFamilyGuess(r):null; cur=g?g.id:''; }
  }
  const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  sel.innerHTML='<option value="">— ไม่มีกลุ่ม · จะไม่ขึ้นปฏิทิน Booking —</option>'
    +FAMS.map(f=>'<option value="'+esc(f.id)+'"'+(f.id===cur?' selected':'')+'>'+esc(f.name)+'</option>').join('');
}
function openRouteModal(id){
  editRouteId=id||null;
  const r=id?ROUTES.find(x=>x.id===id):null;
  document.getElementById('route-modal-title').textContent=r?'แก้ไขโปรแกรม':'เพิ่มโปรแกรม';
  document.getElementById('fm-route-name').value=r?r.name:'';
  document.getElementById('fm-route-islands').value=r?r.islands:'';
  /* §routeCode · รหัสย่อ · ว่าง = ใช้รหัสที่ระบบตั้งให้ (โชว์เป็นตัวอย่างในช่อง) */
  (function(){ var el=document.getElementById('fm-route-code'); if(!el) return;
    var M=(typeof laRouteCodeMap==='function')?laRouteCodeMap():null;
    el.value=(r&&M&&M.man[r.id])?(typeof laRouteCodeNorm==='function'?laRouteCodeNorm(M.man[r.id]):M.man[r.id]):'';
    el.placeholder=(r&&M&&M.auto[r.id])?('ระบบตั้งให้: '+M.auto[r.id]):'ระบบตั้งให้จากชื่อ'; })();
  timeRows=r?[...r.times]:['08:00'];
  _famFillRouteSelect(r);   // §famField · ต้องมาก่อน pickLoc · ตั้งค่าให้ select ที่ยังไม่มี option ไม่มีผล
  pickLoc(r ? (laIsLandRoute(r) ? KIND_LAND : (r.pier||'tublamu')) : 'tublamu');   /* §routeKind */
  var _capEl=document.getElementById('fm-route-cap');   // §otherPier
  if(_capEl) _capEl.value=(r && r.dailyCap!=null && r.dailyCap!=='') ? r.dailyCap : '';
  renderTimeRows();
  openModal('route-modal');
  setTimeout(()=>document.getElementById('fm-route-name').focus(),50);
}
/* §routeKind · สี่ปุ่มเดิม แต่ปุ่มที่ 4 ไม่ใช่ท่า — มันตั้ง kind='land' แล้วปล่อย pier ว่าง
   selLoc เก็บท่าจริง · selKind เก็บชนิด · โปรแกรมบกจึงมี pier='' ไม่ใช่ 'other' อีกต่อไป */
var selKind = 'marine';
function pickLoc(v){
  var isLand = (v === KIND_LAND || v === LAND_PIER);   /* รับ 'other' เดิมได้ด้วย · onclick เก่าใน HTML ที่ cache ไว้ */
  selKind = isLand ? KIND_LAND : KIND_MARINE;
  selLoc  = isLand ? '' : v;
  document.getElementById('loc-tublamu').className='loc-opt'+(selLoc==='tublamu'?' sel-tl':'');
  document.getElementById('loc-panwa').className='loc-opt'+(selLoc==='panwa'?' sel-pn':'');
  document.getElementById('loc-ranong').className='loc-opt'+(selLoc==='ranong'?' sel-rn':'');
  var _ct=document.getElementById('loc-other');
  if(_ct) _ct.className='loc-opt'+(isLand?' sel-ot':'');
  var _cr=document.getElementById('fm-route-cap-row');
  if(_cr) _cr.style.display=isLand?'':'none';   /* โควตาใช้กับโปรแกรมบกเท่านั้น */
  /* §famDefault · เลือกโปรแกรมบกแล้วยังไม่ได้เลือกกลุ่ม → ตั้ง Transfer ให้
     ค่าตั้งต้นเดิมคือ "ไม่มีกลุ่ม" ซึ่งแปลว่าเส้นทางจะไม่โผล่ในปฏิทิน · เคยเกิดมาแล้ว
     ไม่ทับค่าที่เลือกไว้แล้ว · City Tour ต้องเลือกเอง เพราะเดาแทนไม่ได้ว่าจะเอาอันไหน */
  var _fs=document.getElementById('fm-route-family');
  if(_fs && isLand && !_fs.value){
    var _lf=(typeof _BKV2_FAMILIES!=='undefined')?_BKV2_FAMILIES.filter(function(f){return f.id==='transfer';})[0]:null;
    if(_lf) _fs.value=_lf.id;
  }
}
function renderTimeRows(){
  document.getElementById('fm-times-wrap').innerHTML=timeRows.map((t,i)=>`
    <div class="time-row-inp">
      <input type="time" value="${t}" onchange="timeRows[${i}]=this.value" style="flex:1">
      ${timeRows.length>1?`<div class="rm-time" onclick="removeTime(${i})"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></div>`:''}
    </div>`).join('');
}
function addTimeRow(){timeRows.push('08:00');renderTimeRows();}
function removeTime(i){timeRows.splice(i,1);renderTimeRows();}
function saveRoute(){
  const name=document.getElementById('fm-route-name').value.trim();if(!name)return;
  const islands=document.getElementById('fm-route-islands').value.trim();
  const times=timeRows.filter(t=>t);
  const famId=(document.getElementById('fm-route-family')||{}).value||'';   // §famField · '' = ตั้งใจไม่ผูกกลุ่ม
  /* §otherPier · โควตาเก็บเฉพาะโปรแกรมบก · ว่าง/ศูนย์ = null (ไม่จำกัด) ไม่ใช่ 0 */
  const _capRaw=(document.getElementById('fm-route-cap')||{}).value;
  const dailyCap=(selKind===KIND_LAND && String(_capRaw==null?'':_capRaw).trim()!=='' && Number(_capRaw)>0) ? Math.round(Number(_capRaw)) : null;
  if(editRouteId){
    const r=ROUTES.find(x=>x.id===editRouteId);
    if(r){r.name=name;r.islands=islands;r.times=times;r.pier=selLoc;r.kind=selKind;r.familyId=famId;r.dailyCap=dailyCap;}   /* §routeKind */
  } else {
    var _nid='r'+Date.now();
    ROUTES.push({id:_nid,name,islands,times,color:ROUTE_COLORS[ROUTES.length%ROUTE_COLORS.length],pier:selLoc,kind:selKind,familyId:famId,dailyCap:dailyCap,seasons:[]});
  }
  /* §routeCode · รหัสย่อที่ตั้งเอง */
  try{ var _ce=document.getElementById('fm-route-code');
    if(_ce && typeof laRouteCodeSave==='function'){ var _cw=laRouteCodeSave(editRouteId||_nid, _ce.value); if(_cw) alert(_cw); } }catch(_){ }
  closeModal('route-modal');renderSettings();save('config');
}
function delRoute(id){
  const r=ROUTES.find(x=>x.id===id);if(!r)return;
  const seasonCount=(r.seasons||[]).length;
  const msg=`ลบโปรแกรมนี้?\n\n${r.name}\n${r.islands||''}${seasonCount?`\n\n⚠️ มี ${seasonCount} season ที่จะถูกลบไปด้วย`:''}\n\nการลบนี้ไม่สามารถยกเลิกได้`;
  if(!confirm(msg))return;
  ROUTES=ROUTES.filter(r=>r.id!==id);
  if(selProgId===id) selProgId=null;
  renderSettings();save('config');
}

// ══════════════════════════════════════
// MODAL HELPERS
// ══════════════════════════════════════
function openModal(id){document.getElementById(id).classList.add('open');}
function closeModal(id){document.getElementById(id).classList.remove('open');}
document.querySelectorAll('.modal-overlay').forEach(m=>{
  m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open');});
});

// ══════════════════════════════════════
// INIT
// ══════════════════════════════════════
/* §rfSoft · ปุ่ม ↻ Refresh เดิมเรียก save() ซึ่งเป็นการ "ดันข้อมูลขึ้น" ไม่ใช่ "ดึงลง"
   ไม่มีบรรทัดไหนอ่านของใหม่จากเซิร์ฟเวอร์เลย · แถม version ขยับทุกครั้งที่กด
   เครื่องคนอื่นเลยเด้งแถบ "มีข้อมูลใหม่จากคนอื่น" ทั้งที่ไม่มีใครแก้อะไร
   ตัวที่ทำถูกมีอยู่แล้วคือ _laSoftRefresh() · ดึงของใหม่แล้ววาดหน้าเดิมซ้ำ ไม่กระเด็นออกจากหน้า */
function refreshData(){
  if(typeof window._laSoftRefresh==='function'){ window._laSoftRefresh(); return; }
  location.reload();
}

function exportHTML(){
  // ดึง HTML ของหน้าปัจจุบันจาก DOM (ไม่ใช้ fetch · ทำงานใน artifact preview ได้)
  try {
    // 1. ดึง HTML ทั้งหน้าจาก DOM
    let html = '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
    
    // 2. ดึง LocalStorage ทั้งก้อน
    let dataSnapshot = {};
    try {
      const raw = localStorage.getItem(LS_KEY);
      if(raw) dataSnapshot = JSON.parse(raw);
    } catch(e){ console.error('Export: cannot read LocalStorage', e); }
    
    // 3. แทนที่ DEFAULT_ROUTES / DEFAULT_BOATS (backward compat)
    html=html.replace(
      /const DEFAULT_ROUTES = \[[\s\S]*?\];/,
      `const DEFAULT_ROUTES = ${JSON.stringify(ROUTES,null,2)};`
    );
    html=html.replace(
      /const DEFAULT_BOATS = \[[\s\S]*?\];/,
      `const DEFAULT_BOATS = ${JSON.stringify(BOATS,null,2)};`
    );
    
    // 4. bump DATA_VERSION
    const newVer='export_'+Date.now();
    html=html.replace(
      /const DATA_VERSION = '[^']*';/,
      `const DATA_VERSION = '${newVer}';`
    );
    
    // 5. ฝัง snapshot ของ LocalStorage ทั้งหมด · auto-restore เมื่อเปิดไฟล์
    const snapshotJson = JSON.stringify(dataSnapshot);
    const exportTime = new Date().toISOString();
    const restoreScript = `
<script>
// ════ AUTO-RESTORE FROM EXPORT ════
// ไฟล์นี้ export มาวันที่ ${exportTime}
(function(){
  try {
    var LS_KEY = 'loveandaman_v2';
    var EXPORT_VERSION = '${newVer}';
    var INITIAL_DATA = ${snapshotJson};
    var existing = localStorage.getItem(LS_KEY);
    var shouldRestore = false;
    if(!existing){
      shouldRestore = true;
    } else {
      try {
        var existingData = JSON.parse(existing);
        if(existingData._exportVersion !== EXPORT_VERSION){
          shouldRestore = true;
        }
      } catch(e){ shouldRestore = true; }
    }
    if(shouldRestore){
      INITIAL_DATA._exportVersion = EXPORT_VERSION;
      INITIAL_DATA._exportedAt = '${exportTime}';
      localStorage.setItem(LS_KEY, JSON.stringify(INITIAL_DATA));
      console.log('[Export Restore] โหลด data จาก exported file (' + EXPORT_VERSION + ')');
    }
  } catch(e){
    console.error('[Export Restore] failed:', e);
  }
})();
</` + `script>
`;
    if(html.includes('</head>')){
      html = html.replace('</head>', restoreScript + '</head>');
    } else if(html.includes('<body')){
      html = html.replace(/<body/, restoreScript + '<body');
    } else {
      html = restoreScript + html;
    }
    
    // 6. Download
    const blob=new Blob([html],{type:'text/html;charset=utf-8'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    const now = new Date();
    const ts = now.toISOString().slice(0,10) + '_' + 
               String(now.getHours()).padStart(2,'0') + 
               String(now.getMinutes()).padStart(2,'0');
    a.download=`loveandaman_${ts}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
    
    // 7. แจ้ง user
    const itemCount = Object.keys(dataSnapshot).reduce((sum,k)=> {
      const v = dataSnapshot[k];
      return sum + (Array.isArray(v) ? v.length : 0);
    }, 0);
    const datasetCount = Object.keys(dataSnapshot).filter(k => Array.isArray(dataSnapshot[k])).length;
    const sizeKB = (blob.size / 1024).toFixed(0);
    alert(`✓ Export สำเร็จ\n\nไฟล์: loveandaman_${ts}.html (${sizeKB} KB)\nรวม ${itemCount} รายการใน ${datasetCount} datasets\n\nเปิดไฟล์ที่เครื่องอื่นได้ → data จะ restore อัตโนมัติ`);
  } catch(err){
    console.error('Export failed:', err);
    alert('Export ล้มเหลว: ' + err.message);
  }
}

function resetAllData(){
  if(typeof laIsAdmin==='function' && !laIsAdmin()){ alert('ล้างข้อมูลได้เฉพาะ admin'); return; }   // §guard
  if(!confirm('ล้างข้อมูลทั้งหมดและกลับเป็น demo data ใช่ไหม?')) return;
  localStorage.removeItem(LS_KEY);
  location.reload();
}

// One-click data backup -> downloads a timestamped JSON to the Downloads folder.
function flBackupData(){
  try{
    if(typeof save==='function') save();
    if(typeof flSave==='function') flSave();
    const raw=localStorage.getItem(LS_KEY)||'{}';
    const n=new Date();
    const ts=n.toISOString().slice(0,10)+'_'+String(n.getHours()).padStart(2,'0')+String(n.getMinutes()).padStart(2,'0');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
    a.download='backup_'+ts+'.json';
    a.click();
    URL.revokeObjectURL(a.href);
    const d=JSON.parse(raw);
    alert('Backup OK: backup_'+ts+'.json\n\nMemos: '+((d.fleet_memos||[]).length)+'   Inventory: '+((d.fleet_inventory||[]).length)+'\n\nNow move this file from Downloads into the data_exports folder.');
  }catch(e){
    alert('Backup failed: '+e.message);
  }
}
// Import a backup JSON (from flBackupData) → overwrites this browser's localStorage[LS_KEY] → reload.
// Lets you move data between origins/devices (e.g. localhost → the Railway URL). One-way snapshot.
function flImportData(){
  if(typeof laIsAdmin==='function' && !laIsAdmin()){ alert('นำเข้าข้อมูลได้เฉพาะ admin'); return; }   // §guard
  const inp=document.createElement('input');
  inp.type='file'; inp.accept='.json,application/json';
  inp.onchange=()=>{
    const f=inp.files&&inp.files[0]; if(!f) return;
    const r=new FileReader();
    r.onload=()=>{
      try{
        const txt=String(r.result||'');
        const obj=JSON.parse(txt);
        if(!obj||typeof obj!=='object'||Array.isArray(obj)){ alert('Import failed: ไฟล์นี้ไม่ใช่ข้อมูล backup ที่ถูกต้อง'); return; }
        const nBk=(obj.sb_bookings||[]).length, nAg=(obj.sb_agents||[]).length, nMj=(obj.fleet_maintenance||[]).length;
        if(!confirm('นำเข้าข้อมูลจาก "'+f.name+'"?\n\nBookings: '+nBk+'   Agents: '+nAg+'   Maintenance: '+nMj+'   Datasets: '+Object.keys(obj).length+'\n\n⚠ จะเขียนทับข้อมูลทั้งหมดในเบราว์เซอร์นี้')) return;
        localStorage.setItem(LS_KEY, txt);
        alert('Import OK ✓\n\nกำลังรีโหลดหน้าเพื่อแสดงข้อมูล');
        location.reload();
      }catch(e){ alert('Import failed: '+e.message+'\n\n(ไฟล์ต้องเป็น backup_xxx.json ที่ได้จากปุ่ม Backup)'); }
    };
    r.readAsText(f);
  };
  inp.click();
}

updateDate();
seed();
save();
initOpListeners();
// Defer renderDash until DOMContentLoaded so FL_* arrays (declared in later script tags
// like FL_MAINT, FL_ENGINES) are populated. setTimeout(0) can fire between inline scripts
// in Chrome, causing ReferenceError. DOMContentLoaded is fired only after ALL inline scripts run.
function _safeRenderDash(){ try{ renderDash(); }catch(e){ console.error('renderDash failed:',e); } }
(window.laDomReady||function(f){f()})(_safeRenderDash);   // §domReady · after DOMContentLoaded, i.e. after every (deferred) script: FL_MAINT etc. exist

/* ══ §docNo (2026-11-14) · เลขเอกสาร MO / MJ / INC ออกที่เซิร์ฟเวอร์
   owner "ตรวจหน่อย และเกิดขึ้นได้อย่างไร" (MO-377 ซ้ำ 2 ใบ · กมลณัฐ กับ Ruk กดสร้างห่างกัน 1.4 วินาที)
   เดิมแต่ละเครื่องคิดเลขเอง = เลขสูงสุดที่เครื่องนั้นเห็น + 1 · กดพร้อมกันได้เลขเดียวกัน
   ตอนนี้: ถาม POST /api/v1/_docno (เซิร์ฟเวอร์ล็อกแล้วจองเลขถัดไป) · แบบ synchronous ให้ตัวสร้างเดิมทุกตัวใช้ได้โดยไม่ต้องรื้อเป็น async
   ต่อเซิร์ฟเวอร์ไม่ได้ (ออฟไลน์ / ไม่มีสิทธิ์) → ใช้เลขที่เครื่องคิดเอง (เลขสูงสุด + 1 ที่ยังว่าง) เหมือนเดิม ══ */
var _laDocNoUsed={};
function laDocArr(kind){ return kind==='MO'?(typeof FL_MEMOS!=='undefined'?FL_MEMOS:[]):kind==='MJ'?(typeof FL_MAINT!=='undefined'?FL_MAINT:[]):(typeof FL_INCIDENTS!=='undefined'?FL_INCIDENTS:[]); }
function laDocFmt(kind,n){ return kind+'-'+String(n).padStart(3,'0'); }
function laDocTaken(kind,n){ var no=laDocFmt(kind,n); return (_laDocNoUsed[kind]||{})[n] || laDocArr(kind).some(function(x){ return x && x.no===no; }); }
/* เลขที่เครื่องคิดเอง · ใช้แสดงตัวอย่างก่อนกดสร้าง และเป็นตัวสำรองตอนต่อเซิร์ฟเวอร์ไม่ได้ */
function laDocNoLocal(kind){
  var mx=laDocArr(kind).reduce(function(m,x){ var v=parseInt(String((x&&x.no)||'').replace(/\D/g,''),10); return (v>m)?v:m; },0);
  var n=mx; do{ n++; }while(laDocTaken(kind,n)); return n;
}
function laDocNoPeek(kind){ return laDocFmt(kind, laDocNoLocal(kind)); }
function laDocNo(kind){
  kind=String(kind||'').toUpperCase();
  var loc=laDocNoLocal(kind), n=loc, src='local';
  try{
    var x=new XMLHttpRequest(); x.open('POST','/api/v1/_docno',false); x.setRequestHeader('Content-Type','application/json');
    x.send(JSON.stringify({kind:kind, min:loc}));
    if(x.status===200){ var r=JSON.parse(x.responseText||'{}'); if(r && +r.n>0){ n=+r.n; src='server'; } }
  }catch(_){ }
  while(laDocTaken(kind,n)) n++;          // กันไว้อีกชั้น · เลขที่เครื่องนี้มีอยู่แล้วหรือออกไปแล้วในรอบนี้
  (_laDocNoUsed[kind]=_laDocNoUsed[kind]||{})[n]=1;
  try{ console.log('[docNo] '+laDocFmt(kind,n)+' ('+src+')'); }catch(_){ }
  return laDocFmt(kind,n);
}

/* ══ §bopDnd (2026-11-16) · จัดเรือแบบลาก ในหน้า Boat Operation ══════════════════════
   owner: "เพิ่มมุมมองให้คล้ายกับของ Fleet calendar สำหรับการ Deploy เรือ ให้ User ลากสลับได้" → mockup → "โอเค ทำ"
   แถว = โปรแกรม · คอลัมน์ = 7 วัน · ชิปเรือมีที่นั่ง · แถวบน Free at pier · แถวล่าง Out of service
   ลากได้ภายในวันเดียวกัน:
     วางบนเรืออีกลำ (ที่จัดอยู่)   = สลับ · ลูกค้าตามโปรแกรม (ลูกค้าของลำ A ไปลำ B และกลับกัน)
     ลากเรือว่างวางบนเรือที่จัดอยู่ = แทน · เรือว่างรับลูกค้าทั้งหมด · ลำเดิมกลับไปจอด
     วางบนช่องว่างของโปรแกรม     = จัดเรือลงโปรแกรม (เรือที่มีลูกค้าอยู่ ย้ายด้วยวิธีนี้ไม่ได้ ต้องสลับ)
     วางบนแถว Free at pier        = ถอดออก (เฉพาะเรือที่ยังไม่มีลูกค้า)
   ไม่แตะข้อมูลจนกว่าจะกด "บันทึก" · ทำบนสำเนาของ TRIPS ของวันที่แตะ + แผนย้ายบุคกิ้ง
   ตอนบันทึก ถ้าวันไหนมีคนอื่นแก้ TRIPS ไปแล้ว (เทียบกับตอนเริ่มลาก) ไม่บันทึก ให้ย้อนกลับแล้วลากใหม่
   ย้ายบุคกิ้งด้วย bop2RpMoveBookings (ตัวเดียวกับ Replace boat) · ใบที่สัญญาลูกค้าไว้ (bkUpgPromise) ไม่ย้าย แจ้งรายชื่อ
   ห้าม: วันที่ผ่านมาแล้ว · เหมาลำ / ล็อคทั้งลำ · บันทึกเปลี่ยนเรือกลางทาง · เรืออยู่อีกท่า · วันปิดโปรแกรม
   ที่นั่งเกิน (เกิน cap + BA_CAP_TOL) = เตือนแล้วให้ยืนยัน (ไม่ห้าม) */
var _bopD = { start:'', work:{}, base:{}, map:{}, log:[] };
function bopDOn(){ return !!(typeof _bop2!=='undefined' && _bop2.dnd); }
function bopDToggle(){
  if(_bop2.dnd && bopDPending() && !confirm('มีการจัดเรือที่ยังไม่บันทึก '+_bopD.log.length+' รายการ · ออกจากโหมดลากแล้วทิ้งรายการเหล่านี้?')) return;
  if(_bop2.dnd) bopDReset(true);
  _bop2.dnd=!_bop2.dnd;
  if(_bop2.dnd && !_bopD.start) _bopD.start=((_bop2.selDate||TODAY_STR)<TODAY_STR)?TODAY_STR:(_bop2.selDate||TODAY_STR);
  renderOp();
}
function bopDPending(){ return _bopD.log.length>0; }
function bopDReset(silent){ _bopD.work={}; _bopD.base={}; _bopD.map={}; _bopD.log=[]; if(!silent) renderOp(); }
function bopDShift(n){
  if(n===0){ _bopD.start=TODAY_STR; renderOp(); return; }
  var d=new Date((_bopD.start||TODAY_STR)+'T12:00:00'); d.setDate(d.getDate()+n);
  _bopD.start=fmt(d); renderOp();
}
function bopDDays(){
  var s=_bopD.start||TODAY_STR, out=[], d=new Date(s+'T12:00:00');
  for(var i=0;i<7;i++){ out.push(fmt(d)); d.setDate(d.getDate()+1); }
  return out;
}
function bopDOps(d){ return _bopD.work[d] || (TRIPS[d]||{}); }
function bopDEnsure(d){
  if(_bopD.work[d]) return _bopD.work[d];
  _bopD.base[d]=JSON.stringify(TRIPS[d]||{});
  _bopD.work[d]=JSON.parse(_bopD.base[d]);
  _bopD.map[d]={};
  return _bopD.work[d];
}
/* ลูกค้าบนแต่ละลำ ตามข้อมูลจริง (ก่อนลาก) · ใช้ ckBksOn เร็วกว่าไล่บุคกิ้งทั้งก้อน */
var _bopDPaxMemo={};
function bopDOrigPax(d){
  var k=d+'|'+String(window.__savedAt||0);
  if(_bopDPaxMemo[k]) return _bopDPaxMemo[k];
  var m={};
  ((typeof ckBksOn==='function')?ckBksOn(d):(SB_BOOKINGS||[])).forEach(function(b){
    if(!b || ['cancelled','rejected','cancelled_weather'].indexOf(b.status)>=0) return;
    var ids=(typeof bkBoatIdsOn==='function')?bkBoatIdsOn(b,d):[];
    ids.forEach(function(id){ if(!id) return; var p=(typeof bkBoatPaxOnBoat==='function')?bkBoatPaxOnBoat(b,d,id):0; if(p>0) m[id]=(m[id]||0)+p; });
  });
  return (_bopDPaxMemo[k]=m);
}
function bopDOwner(d, o){ var M=_bopD.map[d]; return (M && M[o]!=null) ? M[o] : o; }
function bopDPax(d, bid){
  var P=bopDOrigPax(d), n=0;
  Object.keys(P).forEach(function(o){ if(bopDOwner(d,o)===bid) n+=P[o]; });
  return n;
}
function bopDBoat(id){ return (BOATS||[]).find(function(x){ return x && x.id===id; }); }
function bopDName(id){ var b=bopDBoat(id); return (b&&b.name)||id; }
function bopDRouteName(id){ var r=(ROUTES||[]).find(function(x){ return x && x.id===id; }); return (r&&r.name)||id; }
function bopDFixed(op){ return !op || opLocked(op) || !!op.swap || op.type==='rescue' || op.type==='charter'; }
/* §bopDChHeld (2026-11-25) · owner: "สบายดีทัวร์เป็นเหมาลำเหมือนกัน · มาจาก B2C sync เลือกเรือไม่ได้ · ต้องแก้ที่ระบบ"
   กระดานนี้รู้ว่าเหมาลำจากช่องของเรือ (op.type / charterBookingId) อย่างเดียว
   ใบเหมาลำจาก B2C เข้ามาโดยไม่มีเรือเหมา (b2c-map: charterBoatId = null · ops เลือกเรือในแอป)
   พอจัดเรือให้ทีหลัง ช่องของเรือยังเป็น "รอบปกติ" · ชิปจึงไม่มี ⚓ หน้าตาเหมือนเรือขายที่นั่ง และลากได้
   (สบายดีทัวร์ 26 พ.ย. · b2c_LOV-1601617_1) · ยอดที่นั่งขายถูกอยู่แล้ว เพราะ getAllotment ดูจากใบจองด้วย
   ถามตัวเดียวกับที่ getAllotment ใช้ (baCharterBoatIds) · ลำที่มีใบเหมาลำอยู่ = เหมาลำ ไม่ว่าผูกเรือด้วยวิธีไหน */
function bopDHeld(d, bid){
  try{ return (typeof baCharterBoatIds==='function') && !!bid && baCharterBoatIds(d).has(bid); }catch(_){ return false; }
}
function bopDDayLbl(d){ var t=new Date(d+'T12:00:00'); return ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][t.getDay()]+' '+t.getDate(); }
function bopDStatusOk(b, d){
  try{
    var s=boatEffStatus(b, d); if(!s || s.s!=='available' || s.noCharter) return false;
    if(typeof bkOvnHoldOn==='function' && bkOvnHoldOn(b.id, d)) return false;
    return true;
  }catch(_){ return false; }
}

/* ── คิดผลของการวาง · ไม่แตะข้อมูล · คืน {ok, kind, text, warn, apply()} ── */
function bopDPlan(src, tgt){
  var d=src.d, out={ ok:false, text:'', warn:'' };
  if(!tgt || tgt.d!==d){ out.text='ลากได้ภายในวันเดียวกันเท่านั้น'; return out; }
  if(bop2IsPast(d)){ out.text='วันที่ผ่านมาแล้ว แก้ไม่ได้'; return out; }
  var W=bopDOps(d), sOp=src.bid?W[src.bid]:null;
  var S=bopDBoat(src.bid); if(!S){ return out; }
  var cap=function(id){ return bop2Cap(bopDBoat(id), d); };
  var tol=(typeof BA_CAP_TOL!=='undefined')?BA_CAP_TOL:2;
  var capTxt=function(id, pax){ var c=cap(id); var over=(c>0 && pax>c+tol);
    if(over) out.warn+=(out.warn?' · ':'')+bopDName(id)+' '+pax+'/'+c+' เกินที่นั่ง';
    return pax+'/'+c+(over?' ✕':' ✓'); };
  var pierChk=function(boat, rid){ var p=bop2PierIssue(boat, rid, d); return p?(boat.name+' อยู่ที่ '+bop2PierEn(p)+' วันนั้น'):''; };
  if(tgt.kind==='chip'){
    if(tgt.bid===src.bid){ return out; }
    var tOp=W[tgt.bid], T=bopDBoat(tgt.bid); if(!T) return out;
    if(sOp && (bopDFixed(sOp) || bopDHeld(d, src.bid))){ out.text='ลำนี้เหมาลำ / ล็อค / อยู่ในบันทึกเปลี่ยนเรือ · ลากไม่ได้'; return out; }
    if(tOp && (bopDFixed(tOp) || bopDHeld(d, tgt.bid))){ out.text=T.name+' เหมาลำ / ล็อค / อยู่ในบันทึกเปลี่ยนเรือ · สลับไม่ได้'; return out; }
    var sp=bopDPax(d, src.bid), tp=bopDPax(d, tgt.bid);
    if(sOp && tOp){
      if(sOp.route===tOp.route){ out.text='ทั้งสองลำอยู่โปรแกรมเดียวกัน · ไม่มีอะไรเปลี่ยน'; return out; }
      var e1=pierChk(S, tOp.route), e2=pierChk(T, sOp.route); if(e1||e2){ out.text=e1||e2; return out; }
      out.ok=true; out.kind='swap';
      out.text='<b>สลับเรือ · '+bopDDayLbl(d)+'</b><br>'+S.name+' → '+bopDRouteName(tOp.route)+' · รับ '+tp+' คน '+capTxt(src.bid,tp)
        +'<br>'+T.name+' → '+bopDRouteName(sOp.route)+' · รับ '+sp+' คน '+capTxt(tgt.bid,sp)
        +((sp||tp)?'<br><span class="w">ลูกค้า '+(sp+tp)+' คนย้ายลำตามโปรแกรม</span>':'');
      out.log=bopDDayLbl(d)+' · '+S.name+' ⇄ '+T.name;
      out.apply=function(){ var w=bopDEnsure(d), a=w[src.bid], b=w[tgt.bid], r=a.route, ty=a.type;
        a.route=b.route; a.type=b.type; b.route=r; b.type=ty; bopDSwapOwners(d, src.bid, tgt.bid); };
      return out;
    }
    if(!sOp && tOp){   /* เรือว่าง → แทนลำที่จัดอยู่ */
      var e=pierChk(S, tOp.route); if(e){ out.text=e; return out; }
      out.ok=true; out.kind='replace';
      out.text='<b>เปลี่ยนเรือ · '+bopDDayLbl(d)+'</b><br>'+S.name+' → '+bopDRouteName(tOp.route)+' · รับ '+tp+' คน '+capTxt(src.bid,tp)
        +'<br>'+T.name+' → Free at pier'+(tp?'<br><span class="w">ลูกค้า '+tp+' คนย้ายไป '+S.name+'</span>':'');
      out.log=bopDDayLbl(d)+' · '+S.name+' แทน '+T.name+' · '+bopDRouteName(tOp.route);
      out.apply=function(){ var w=bopDEnsure(d); w[src.bid]=Object.assign({}, w[tgt.bid]); delete w[tgt.bid]; bopDMoveOwners(d, tgt.bid, src.bid); };
      return out;
    }
    if(sOp && !tOp){   /* เรือที่จัดอยู่ → วางบนเรือว่าง = เรือว่างแทน */
      var e3=pierChk(T, sOp.route); if(e3){ out.text=e3; return out; }
      out.ok=true; out.kind='replace';
      out.text='<b>เปลี่ยนเรือ · '+bopDDayLbl(d)+'</b><br>'+T.name+' → '+bopDRouteName(sOp.route)+' · รับ '+sp+' คน '+capTxt(tgt.bid,sp)
        +'<br>'+S.name+' → Free at pier'+(sp?'<br><span class="w">ลูกค้า '+sp+' คนย้ายไป '+T.name+'</span>':'');
      out.log=bopDDayLbl(d)+' · '+T.name+' แทน '+S.name+' · '+bopDRouteName(sOp.route);
      out.apply=function(){ var w=bopDEnsure(d); w[tgt.bid]=Object.assign({}, w[src.bid]); delete w[src.bid]; bopDMoveOwners(d, src.bid, tgt.bid); };
      return out;
    }
    out.text='ทั้งสองลำว่างอยู่ · ไม่มีอะไรเปลี่ยน'; return out;
  }
  if(tgt.kind==='route'){
    if(tgt.closed){ out.text='โปรแกรมปิดวันนี้'; return out; }
    if(sOp && (bopDFixed(sOp) || bopDHeld(d, src.bid))){ out.text='ลำนี้เหมาลำ / ล็อค / อยู่ในบันทึกเปลี่ยนเรือ · ลากไม่ได้'; return out; }
    if(sOp && sOp.route===tgt.route) return out;
    var e4=pierChk(S, tgt.route); if(e4){ out.text=e4; return out; }
    var p0=bopDPax(d, src.bid);
    if(sOp && p0>0){ out.text=S.name+' มีลูกค้า '+p0+' คนอยู่ · ย้ายโปรแกรมแบบนี้ไม่ได้ · ลากไปวางบนเรืออีกลำเพื่อสลับแทน'; return out; }
    out.ok=true; out.kind=sOp?'move':'assign';
    out.text='<b>'+(sOp?'ย้ายเรือ':'จัดเรือ')+' · '+bopDDayLbl(d)+'</b><br>'+S.name+' → '+bopDRouteName(tgt.route)+' (ที่นั่ง '+cap(src.bid)+')';
    out.log=bopDDayLbl(d)+' · '+S.name+' → '+bopDRouteName(tgt.route);
    out.apply=function(){ var w=bopDEnsure(d); if(w[src.bid]) w[src.bid].route=tgt.route; else w[src.bid]={ route:tgt.route, type:'normal', booked:0 }; };
    return out;
  }
  if(tgt.kind==='free'){
    if(!sOp) return out;
    if(bopDFixed(sOp) || bopDHeld(d, src.bid)){ out.text='ลำนี้เหมาลำ / ล็อค / อยู่ในบันทึกเปลี่ยนเรือ · ถอดไม่ได้'; return out; }
    var p1=bopDPax(d, src.bid);
    if(p1>0){ out.text=S.name+' มีลูกค้า '+p1+' คน · ถอดออกไม่ได้ · ลากเรือว่างมาวางทับเพื่อเปลี่ยนแทน'; return out; }
    out.ok=true; out.kind='unassign';
    out.text='<b>ถอดเรือ · '+bopDDayLbl(d)+'</b><br>'+S.name+' ออกจาก '+bopDRouteName(sOp.route)+' → Free at pier';
    out.log=bopDDayLbl(d)+' · ถอด '+S.name+' ออกจาก '+bopDRouteName(sOp.route);
    out.apply=function(){ var w=bopDEnsure(d); delete w[src.bid]; };
    return out;
  }
  return out;
}
/* เจ้าของลูกค้า (ลำที่บุคกิ้งจะไปอยู่) · map[orig] = ลำปัจจุบัน */
function bopDSwapOwners(d, a, b){
  var M=_bopD.map[d]||(_bopD.map[d]={}), P=bopDOrigPax(d);
  Object.keys(P).forEach(function(o){ var c=bopDOwner(d,o); if(c===a) M[o]=b; else if(c===b) M[o]=a; });
}
function bopDMoveOwners(d, from, to){
  var M=_bopD.map[d]||(_bopD.map[d]={}), P=bopDOrigPax(d);
  Object.keys(P).forEach(function(o){ if(bopDOwner(d,o)===from) M[o]=to; });
}

/* ── ลาก ── */
var _bopDDrag=null;
function bopDTgt(el){
  var c=el && el.closest ? el.closest('[data-bopd]') : null; if(!c) return null;
  var k=c.getAttribute('data-bopd');
  return { kind:k, d:c.getAttribute('data-d'), bid:c.getAttribute('data-bid')||'', route:c.getAttribute('data-route')||'',
           closed:c.getAttribute('data-closed')==='1', el:c };
}
function bopDDragStart(ev, d, bid){
  _bopDDrag={ d:d, bid:bid };
  try{ ev.dataTransfer.effectAllowed='move'; ev.dataTransfer.setData('text/plain', bid); }catch(_){}
  setTimeout(function(){ var e=ev.target; if(e && e.classList) e.classList.add('src'); }, 0);
}
function bopDDragEnd(ev){
  _bopDDrag=null; bopDTip(null);
  document.querySelectorAll('#bopd-root .over, #bopd-root .src').forEach(function(x){ x.classList.remove('over'); x.classList.remove('bad'); x.classList.remove('src'); });
}
function bopDOver(ev){
  if(!_bopDDrag) return;
  var t=bopDTgt(ev.target); if(!t) { bopDTip(null); return; }
  var P=bopDPlan(_bopDDrag, t);
  document.querySelectorAll('#bopd-root .over').forEach(function(x){ if(x!==t.el){ x.classList.remove('over'); x.classList.remove('bad'); } });
  if(!P.ok && !P.text){ bopDTip(null); return; }
  ev.preventDefault();
  try{ ev.dataTransfer.dropEffect=P.ok?'move':'none'; }catch(_){}
  t.el.classList.add('over'); t.el.classList.toggle('bad', !P.ok || !!P.warn);
  bopDTip(P, ev.clientX, ev.clientY);
}
function bopDDrop(ev){
  if(!_bopDDrag) return;
  ev.preventDefault();
  var t=bopDTgt(ev.target), src=_bopDDrag;
  bopDDragEnd(ev);
  if(!t) return;
  var P=bopDPlan(src, t);
  if(!P.ok){ if(P.text) alert(String(P.text).replace(/<br>/g,'\n').replace(/<[^>]+>/g,'')); return; }
  if(P.warn && !confirm('⚠ '+P.warn+'\n\nยังจะจัดแบบนี้ไหม? (บันทึกจริงตอนกด "บันทึก")')) return;
  P.apply();
  _bopD.log.push(P.log+(P.warn?' · ⚠ เกินที่นั่ง':''));
  renderOp();
}
function bopDTip(P, x, y){
  var el=document.getElementById('bopd-tip');
  if(!P){ if(el) el.style.display='none'; return; }
  if(!el){ el=document.createElement('div'); el.id='bopd-tip'; document.body.appendChild(el); }
  el.className=P.ok?(P.warn?'warn':''):'bad';
  el.innerHTML=(P.ok?P.text:('<b>วางไม่ได้</b><br>'+P.text))+(P.warn?'<br><span class="w">⚠ '+P.warn+' · จะถามยืนยันก่อน</span>':'')
    +(P.ok?'<small>ปล่อยเมาส์เพื่อจัด · ยังไม่บันทึกจนกว่าจะกดบันทึก</small>':'');
  el.style.display='block';
  var w=300, L=Math.min(window.innerWidth-w-12, (x||0)+18), T=Math.min(window.innerHeight-140, (y||0)+14);
  el.style.left=L+'px'; el.style.top=T+'px';
}

/* ── บันทึก ── */
function bopDSave(){
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')) return;
  var days=Object.keys(_bopD.work); if(!days.length){ bopDReset(); return; }
  var stale=days.filter(function(d){ return JSON.stringify(TRIPS[d]||{})!==_bopD.base[d]; });
  if(stale.length){ alert('มีคนแก้การจัดเรือของ '+stale.map(bopDDayLbl).join(', ')+' ไปแล้วระหว่างที่คุณลากอยู่\nกด "ย้อนกลับ" แล้วลากใหม่บนข้อมูลล่าสุด'); return; }
  var past=days.filter(bop2IsPast); if(past.length){ alert('วันที่ผ่านมาแล้วแก้ไม่ได้: '+past.join(', ')); return; }
  if(!confirm('บันทึกการจัดเรือ '+_bopD.log.length+' รายการ?\n\n'+_bopD.log.join('\n'))) return;
  var nb=0; window._bop2Kept=[];
  days.forEach(function(d){
    var W=_bopD.work[d];
    if(Object.keys(W).length) TRIPS[d]=W; else delete TRIPS[d];
    var M=_bopD.map[d]||{}, mv=Object.keys(M).filter(function(o){ return M[o]!==o; });
    mv.forEach(function(o){ bop2RpMoveBookings(d, o, '__bopd_'+o); });
    mv.forEach(function(o){ nb+=bop2RpMoveBookings(d, '__bopd_'+o, M[o]); });
  });
  save('operations');
  if(nb && typeof acctPersistBookings==='function') acctPersistBookings();
  var kept=(window._bop2Kept||[]).slice(), n=_bopD.log.length;
  bopDReset(true); _bopDPaxMemo={};
  renderOp();
  if(typeof flShowToast==='function') flShowToast('บันทึกการจัดเรือ '+n+' รายการ'+(nb?(' · ย้ายบุคกิ้ง '+nb+' ใบ'):''));
  if(kept.length) alert('ไม่ได้ย้าย '+kept.length+' บุคกิ้งที่สัญญาเรือไว้กับลูกค้า: '+kept.join(', ')+'\nจัดเรือให้เองทีละใบ แล้วแจ้งลูกค้า');
}

/* ── วาด ── */
function bopDChip(d, bid, op, pierKey){
  var b=bopDBoat(bid); if(!b) return '';
  var E=function(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var past=bop2IsPast(d), held=op?bopDHeld(d,bid):false, fixed=op?(bopDFixed(op)||held):false;   /* §bopDChHeld */
  var pax=op?bopDPax(d,bid):0, cap=bop2Cap(b,d), r=cap?pax/cap:0;
  var col=(typeof bop2BoatColor==='function')?bop2BoatColor(bid):'#64748B';
  var bc=!pax?'#CBD5E1':(r<.5?'#0891B2':(r<.9?'#D97706':(r<=1?'#EA580C':'#DC2626')));
  var orig=(TRIPS[d]||{})[bid], changed=_bopD.work[d] && (JSON.stringify(orig||null)!==JSON.stringify(op||null) || (op && bopDPax(d,bid)!==(bopDOrigPax(d)[bid]||0)));
  var drag=!past && !fixed;
  var tip=b.name+' · '+(op?(bopDRouteName(op.route)+' · '+pax+'/'+cap+' คน'):('ว่าง · '+cap+' ที่นั่ง'))
    +(fixed?(' · '+((op.charterBookingId||held)?'เหมาลำ':op.boatLockId?'ล็อคทั้งลำ':'บันทึกเปลี่ยนเรือ')+' · ลากไม่ได้'):'')+(past?' · วันผ่านมาแล้ว':'');
  return '<div class="ch'+(op?'':' fr')+(fixed?' fx':'')+(changed?' pend':'')+'" data-bopd="chip" data-d="'+d+'" data-bid="'+E(bid)+'"'
    +(drag?(' draggable="true" ondragstart="bopDDragStart(event,\''+d+'\',\''+E(bid)+'\')" ondragend="bopDDragEnd(event)"'):'')
    +' title="'+E(tip)+'">'
    +(drag?'<span class="gr">⋮⋮</span>':'')+'<i class="dt" style="background:'+col+'"></i><b>'+E(b.name)+'</b>'
    +(op?('<span class="pc" style="color:'+(r>1?'#DC2626':'#B45309')+'">'+pax+'/'+cap+'</span><i class="br"><b style="width:'+Math.min(100,Math.round(r*100))+'%;background:'+bc+'"></b></i>')
        :('<span class="pc fr">'+cap+'</span>'))
    +(fixed?'<span class="lk">'+((op.charterBookingId||held)?'⚓':op.swap||op.type==='rescue'?'🔁':'🔒')+'</span>':'')
    +'</div>';
}
function bopDHtml(){
  var E=function(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); };
  var days=bopDDays();
  var allR=ROUTES.filter(function(r){ return r && r.active!==false && !(typeof laIsLandRoute==='function' && laIsLandRoute(r)); });
  if(typeof laMyPier==='function' && laMyPier()) _bop2.pier=laMyPier();
  var piers=_bop2.pier==='all'?['tublamu','panwa','ranong']:[_bop2.pier];
  /* §bopDnd2 (2026-11-16) · owner: "แยกท่าเรือให้เห็นชัดเจนขึ้น" → "เพิ่มระยะห่างของ Free boat" → "ทำให้สวยหน่อย" → mockup v3
     ท่าเป็นกล่องของตัวเอง (แถบสีท่าขอบซ้าย · หัวไล่สีอ่อน · ป้าย ว่าง/ออก ต่อวัน)
     Free at pier เป็นลานจอดเต็มความกว้าง แยกจากตารางโปรแกรม · แต่ละวันเป็นช่องจอดเส้นประ */
  var PN={ tublamu:['TL','Tub Lamu','#185FA5','#EAF2FB'], panwa:['VP','Visit Panwa','#7C3AED','#F4EEFE'], ranong:['RN','Ranong','#00646E','#E2F3F3'] };
  var MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], WD=['SUN','MON','TUE','WED','THU','FRI','SAT'];
  var FS={};
  days.forEach(function(d){ var keep=_bop2.pier; try{ _bop2.pier='all'; FS[d]=bop2FleetStatus(d); } finally{ _bop2.pier=keep; } });
  var freeOf=function(d, pk){ var ops=bopDOps(d);
    return (BOATS||[]).filter(function(b){ return b && !b.retired && !ops[b.id] && getBoatCurrentPier(b,d)===pk && bopDStatusOk(b,d); })
      .sort(function(a,b){ return bop2Cap(b,d)-bop2Cap(a,d); }); };
  var cols='grid-template-columns:232px repeat(7,minmax(118px,1fr))';
  var h='<div id="bopd-root" ondragover="bopDOver(event)" ondrop="bopDDrop(event)">';
  h+='<div class="bopd-bar"><button onclick="bopDShift(-7)" title="7 วันก่อนหน้า">‹</button><b>'+bopDDayLbl(days[0])+' '+MON[new Date(days[0]+'T12:00:00').getMonth()]+' → '+bopDDayLbl(days[6])+' '+MON[new Date(days[6]+'T12:00:00').getMonth()]+'</b>'
    +'<button onclick="bopDShift(7)" title="7 วันถัดไป">›</button><button onclick="bopDShift(0)">Today</button>'
    +'<span class="hint"><b>ลากชื่อเรือ</b> · วางบนเรืออีกลำ = สลับ (ลูกค้าตามโปรแกรม) · เรือว่างวางทับ = เปลี่ยนแทน · วางช่องว่าง = จัดลงโปรแกรม · ลากกลับลานจอด = ถอด · ลากได้ในวันเดียวกัน</span></div>';
  h+='<div class="bopd-scroll"><div class="bopd-in">';
  h+='<div class="hd" style="'+cols+'"><div class="lb">PIER · PROGRAM</div>';
  days.forEach(function(d){ var t=new Date(d+'T12:00:00'), ops=bopDOps(d), nb=Object.keys(ops).length, px=0;
    Object.keys(ops).forEach(function(id){ px+=bopDPax(d,id); });
    h+='<div class="dh'+(d===TODAY_STR?' on':'')+(bop2IsPast(d)?' past':'')+'"><small>'+WD[t.getDay()]+'</small><b>'+t.getDate()+'</b><span>'+nb+' boats · '+px+' pax</span></div>'; });
  h+='</div>';
  piers.forEach(function(pk){
    var R=allR.filter(function(r){ return r.pier===pk; }); if(!R.length) return;
    var P=PN[pk]||[pk,pk,'#64748B','#F1F5F9'];
    h+='<section class="pier" style="--pc:'+P[2]+';--ps:'+P[3]+'">';
    h+='<div class="ph" style="'+cols+'"><div class="lb"><span class="ab">'+P[0]+'</span><b>'+P[1]+'</b><small>'+R.length+' programs</small></div>';
    days.forEach(function(d){
      var ops=bopDOps(d), out=0; Object.keys(ops).forEach(function(id){ var b=bopDBoat(id); if(b && getBoatCurrentPier(b,d)===pk) out++; });
      var fr=freeOf(d,pk).length;
      h+='<div class="st"><span class="pl '+(fr?'ok':'zero')+'">'+fr+' ว่าง</span><span class="pl out">'+out+' ออก</span></div>'; });
    h+='</div>';
    h+='<div class="dock" style="'+cols+'"><div class="lb"><span class="dk">⚓</span><div><b>Free at pier</b><small>ลากไปวางในโปรแกรม</small></div></div>';
    days.forEach(function(d){ var L=freeOf(d,pk);
      h+='<div class="slot'+(L.length?'':' empty')+'" data-bopd="free" data-d="'+d+'">'
        +(L.length?L.map(function(b){ return bopDChip(d,b.id,null,pk); }).join(''):'<span class="nf">ไม่มีเรือว่าง</span>')+'</div>'; });
    h+='</div><div class="prog">';
    R.forEach(function(r){
      h+='<div class="rw" style="'+cols+'"><div class="lb" title="'+E(r.name)+'"><i class="rb" style="background:'+E(r.color||'#64748B')+'"></i><span>'+E(r.name)+'</span></div>';
      days.forEach(function(d){
        var ds=(typeof getDayStatus==='function')?getDayStatus(r,d):null, closed=!!(ds && ds.type==='closed');
        var ops=bopDOps(d), ids=Object.keys(ops).filter(function(id){ return ops[id] && ops[id].route===r.id; });
        h+='<div class="cl'+(closed&&!ids.length?' cz':'')+'" data-bopd="route" data-d="'+d+'" data-route="'+E(r.id)+'"'+(closed?' data-closed="1"':'')+'>'
          +ids.map(function(id){ return bopDChip(d,id,ops[id],pk); }).join('')+'</div>';
      });
      h+='</div>';
    });
    var anyU=false, uh='';
    days.forEach(function(d){
      /* §bopDnd3 (2026-11-16) · owner: "เรือเช่า อันที่ไม่ active ไม่ต้องขึ้นก็ได้" · เรือเช่าวันที่ไม่ได้เช่า ไม่ใช่เรือเสีย ไม่ต้องโชว์ */
      var U=(FS[d].unavailable||[]).filter(function(x){
        if(x.reason==='ไม่ได้เช่าวันนี้') return false;
        try{ if(boatEffStatus(x.boat,d).noCharter) return false; }catch(_){}
        var p=getBoatCurrentPier(x.boat,d); return p===pk || (p==='shop' && (x.boat.pier||x.boat.homePier)===pk); });
      if(U.length) anyU=true;
      uh+='<div class="cl">'+U.map(function(x){ var job=(x.jobNos&&x.jobNos.length)?x.jobNos[0]:'';
        return '<span class="oo'+(job?' mj':'')+'" title="'+E(x.boat.name+' · '+(x.reason||''))+'">'+E(x.boat.name)+(job?' <i>'+E(job)+'</i>':'')+'</span>'; }).join('')+'</div>';
    });
    if(anyU) h+='<div class="rw oos" style="'+cols+'"><div class="lb"><span class="wr">🔧</span><span>Out of service</span></div>'+uh+'</div>';
    h+='</div></section>';
  });
  h+='</div></div>';
  if(bopDPending()){
    h+='<div class="bopd-tray"><span class="n">'+_bopD.log.length+'</span><b>ยังไม่บันทึก</b><ul>'
      +_bopD.log.map(function(t){ return '<li>'+E(t)+'</li>'; }).join('')+'</ul>'
      +'<button onclick="bopDReset()">ย้อนกลับทั้งหมด</button><button class="pri" onclick="bopDSave()">บันทึก '+_bopD.log.length+' รายการ</button></div>';
  }
  h+='</div>';
  return h;
}
function bopDCSS(){ var H='#bopd-root'; return '<style id="bopd-css">'
 +H+'{font-family:inherit;color:#0F1B3D;-webkit-font-smoothing:antialiased}'
 +H+' .bopd-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 10px}'
 +H+' .bopd-bar button{border:1px solid #E2E8F0;background:#fff;border-radius:999px;padding:4px 12px;font:600 12px inherit;cursor:pointer;color:#3E4658}'
 +H+' .bopd-bar button:hover{border-color:#B7C7BD;color:#1C4A30}'
 +H+' .bopd-bar b{font-size:13px}'+H+' .bopd-bar .hint{font-size:11px;color:#6B7689;flex:1 1 300px}'+H+' .bopd-bar .hint b{font-size:11px;color:#0F1B3D}'
 +H+' .bopd-scroll{overflow-x:auto;padding-bottom:2px}'+H+' .bopd-in{min-width:1060px}'
 +H+' .hd,'+H+' .ph,'+H+' .rw,'+H+' .dock{display:grid}'
 +H+' .lb{min-width:0}'
 +H+' .hd{position:sticky;top:0;z-index:4;background:#fff;border-bottom:1px solid #E6EAF0;padding-bottom:3px}'
 +H+' .hd .lb{padding:8px 14px;font-size:9.5px;letter-spacing:.08em;color:#8792A6;font-weight:700;display:flex;align-items:flex-end}'
 +H+' .dh{text-align:center;padding:5px 3px 7px;border-radius:12px 12px 0 0}'+H+' .dh small{display:block;font-size:9.5px;color:#8792A6;font-weight:700;letter-spacing:.06em}'
 +H+' .dh b{display:block;font-size:20px;line-height:1.1;font-weight:800;margin:1px 0}'+H+' .dh span{font-size:10px;color:#6B7689}'
 +H+' .dh.on{background:linear-gradient(#EEF4FF,#F7FAFF)}'+H+' .dh.on b,'+H+' .dh.on small{color:#1D4ED8}'
 +H+' .dh.on::after{content:"";display:block;height:3px;border-radius:2px;background:#1D4ED8;margin:5px 28% -7px}'+H+' .dh.past{opacity:.5}'
 +H+' .pier{margin-top:14px;border-radius:16px;background:#fff;border:1px solid #E6EAF0;overflow:hidden;box-shadow:inset 4px 0 0 var(--pc)}'
 +H+' .ph{background:linear-gradient(90deg,var(--ps),#fff 70%);align-items:center}'
 +H+' .ph .lb{padding:11px 12px 11px 18px;display:flex;align-items:center;gap:9px}'
 +H+' .ph .ab{background:var(--pc);color:#fff;border-radius:8px;font-size:10.5px;font-weight:800;padding:4px 8px;letter-spacing:.04em;box-shadow:0 4px 10px -4px var(--pc);flex:none}'
 +H+' .ph .lb b{font-size:15.5px;font-weight:800;color:var(--pc);letter-spacing:-.01em;white-space:nowrap}'+H+' .ph .lb small{font-size:10.5px;color:#8792A6;font-weight:600;white-space:nowrap}'
 +H+' .st{display:flex;justify-content:center;gap:4px;padding:9px 0;flex-wrap:wrap}'
 +H+' .pl{font-size:10px;font-weight:700;border-radius:999px;padding:2px 7px;line-height:1.5;white-space:nowrap}'
 +H+' .pl.ok{background:#DDF5E8;color:#0A6B49}'+H+' .pl.zero{background:#FDECEC;color:#B91C1C}'+H+' .pl.out{background:#F1F4F8;color:#6B7689;font-weight:600}'
 +H+' .dock{background:#F3FBF7;border-top:1px solid #D3EEE1;border-bottom:1px solid #D3EEE1;padding:9px 4px 9px 0;margin-bottom:12px;box-shadow:0 12px 0 #fff}'
 +H+' .dock .lb{display:flex;align-items:center;gap:9px;padding:0 10px 0 16px}'
 +H+' .dock .dk{width:28px;height:28px;border-radius:9px;background:#0A6B49;color:#fff;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 4px 10px -4px #0A6B49;flex:none}'
 +H+' .dock .lb b{display:block;font-size:12.5px;color:#0A6B49;font-weight:800}'+H+' .dock .lb small{display:block;font-size:10px;color:#5E8F7A}'
 +H+' .slot{margin:0 4px;border:1.5px dashed #A7DCC4;border-radius:11px;padding:6px;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;min-height:44px;background:rgba(255,255,255,.55);transition:background .12s,border-color .12s}'
 +H+' .slot.empty{border-color:#E3EDE8;background:transparent;align-items:center;justify-content:center}'
 +H+' .slot .ch{border-color:#9FD9BD;box-shadow:0 2px 6px -2px rgba(10,107,73,.25);padding:5px 9px}'
 +H+' .slot.over{border-color:#1D4ED8;background:#EEF4FF}'+H+' .slot.over.bad{border-color:#DC2626;background:#FDECEC}'
 +H+' .prog{border-top:1px solid #E6EAF0}'
 +H+' .rw{border-top:1px solid #F1F3F7}'+H+' .rw:first-child{border-top:0}'
 +H+' .rw .lb{padding:7px 12px 7px 18px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:9px;color:#1F2A44;line-height:1.25}'
 +H+' .rw .lb span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}'
 +H+' .rb{width:4px;height:18px;border-radius:3px;flex:none}'
 +H+' .rw.oos{background:#F8F9FB;border-top:1px solid #EEF1F6}'+H+' .rw.oos .lb{color:#8792A6}'+H+' .wr{font-size:12px}'
 +H+' .cl{padding:4px;display:flex;flex-direction:column;gap:4px;min-height:38px;border-radius:9px;transition:background .12s}'
 +H+' .rw.oos .cl{flex-direction:row;flex-wrap:wrap;align-content:flex-start}'
 +H+' .cl.cz{background:repeating-linear-gradient(45deg,#F7F7F5 0 5px,#fff 5px 10px);margin:3px}'
 +H+' .cl.over{background:#EEF4FF;box-shadow:inset 0 0 0 2px #1D4ED8}'+H+' .cl.over.bad{background:#FDECEC;box-shadow:inset 0 0 0 2px #DC2626}'
 +H+' .dt{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none}'
 +H+' .ch{position:relative;display:flex;align-items:center;gap:5px;background:#fff;border:1px solid #E1E6EE;border-radius:9px;padding:5px 7px 9px 4px;font-size:11.5px;box-shadow:0 1px 2px rgba(15,27,61,.05);min-width:0}'
 +H+' .ch[draggable=true]{cursor:grab}'+H+' .ch[draggable=true]:hover{border-color:#B9C6D8;box-shadow:0 4px 10px -4px rgba(15,27,61,.25)}'
 +H+' .ch.fr{padding:5px 9px 5px 4px}'+H+' .ch b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
 +H+' .ch .pc{margin-left:auto;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}'+H+' .ch .pc.fr{color:#0A6B49}'
 +H+' .ch .gr{color:#C3CAD5;font-size:9px;letter-spacing:-2px;width:7px;flex:none}'
 +H+' .ch .br{position:absolute;left:14px;right:7px;bottom:4px;height:3px;border-radius:2px;background:#EEF1F6}'+H+' .ch .br b{display:block;height:3px;border-radius:2px}'
 +H+' .ch.fx{background:#F7F5FF;border-color:#E2DBFB}'+H+' .ch .lk{font-size:10px}'
 +H+' .ch.pend{border:1.5px dashed #D97706;background:#FFF8EB}'
 +H+' .ch.src{opacity:.35}'+H+' .ch.over{outline:2.5px solid #1D4ED8;outline-offset:1px;background:#EEF4FF}'+H+' .ch.over.bad{outline-color:#DC2626;background:#FDECEC}'
 +H+' .nf{font-size:10.5px;color:#B6C4BD}'
 +H+' .oo{font-size:10px;color:#6B7689;border:1px solid #E6EAF0;border-radius:7px;padding:2px 7px;background:#fff;white-space:nowrap}'
 +H+' .oo.mj{background:repeating-linear-gradient(135deg,#F7E3BF 0 5px,#fff 5px 8px);border-color:#E6B566;color:#5C4310;font-weight:700}'+H+' .oo i{font-style:normal;color:#7A4300}'
 +H+' .bopd-tray{position:sticky;bottom:0;margin-top:12px;display:flex;align-items:center;gap:10px;background:#FFF8EB;border:1px solid #F6D9A8;border-radius:12px;padding:9px 12px;font-size:12px;z-index:5;box-shadow:0 -6px 16px -10px rgba(0,0,0,.25)}'
 +H+' .bopd-tray .n{background:#D97706;color:#fff;border-radius:999px;padding:1px 8px;font-weight:800}'
 +H+' .bopd-tray ul{list-style:none;display:flex;gap:4px 14px;flex-wrap:wrap;flex:1;margin:0;padding:0;color:#3E4658}'
 +H+' .bopd-tray button{border-radius:9px;padding:7px 14px;font:700 12px inherit;border:1px solid #D5DAE3;background:#fff;cursor:pointer;white-space:nowrap}'
 +H+' .bopd-tray button.pri{background:#1C4A30;color:#fff;border-color:#1C4A30}'
 +'#bopd-tip{position:fixed;z-index:9999;display:none;width:300px;background:#0F1B3D;color:#fff;border-radius:10px;padding:9px 11px;font-size:11.5px;line-height:1.55;pointer-events:none;box-shadow:0 14px 30px -8px rgba(0,0,0,.45)}'
 +'#bopd-tip b{color:#86EFAC}#bopd-tip.bad b{color:#FCA5A5}#bopd-tip .w{color:#FCD34D}#bopd-tip small{display:block;color:#AAB4C8;font-size:10px;margin-top:3px}'
 +'</style>'; }
function bopDMount(host){
  if(!host) return;
  var g=host.querySelector('.bop2-grid'); if(!g) return;
  var wrap=g.parentElement;
  wrap.innerHTML=bopDCSS()+bopDHtml();
  wrap.style.overflowX='visible';
  var lg=host.querySelector('.bo-legend'); if(lg) lg.style.display='none';
}
window.addEventListener('beforeunload', function(e){ try{ if(bopDOn() && bopDPending()){ e.preventDefault(); e.returnValue=''; } }catch(_){} });
