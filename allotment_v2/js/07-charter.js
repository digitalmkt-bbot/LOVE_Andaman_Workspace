/* ══ §chEdit · เพิ่มและแก้ไขเรือ ในหน้า Boat Status ═══════════════════════════════
   เดิมกล่องนี้มีแต่ "เพิ่ม" · เรือเช่าที่กรอกผิดตั้งแต่แรกแก้ไม่ได้เลยสักช่อง
   เจอจริง · LKC777 ใส่ประเภทเป็น Catamaran ไว้ แล้วเลือกลงใบจองไม่ได้
   ทางแก้ตอนนั้นคือไปเพิ่มประเภท Catamaran เข้าไปในระบบ ทั้งที่ควรแก้ที่ตัวเรือ

   ปุ่ม ✎ ข้างชื่อเรือในแผงขวาก็กดแล้วเงียบมานาน · startEditName/Cap/Type
   ไปสั่ง element ของแผงเก่า (#bdp) ซึ่ง renderBoats ซ่อนแล้วย้ายไปไว้ท้าย body
   input ที่มันสั่งให้โผล่จึงโผล่ในที่ที่ไม่มีใครมองเห็น · ตอนนี้ชี้มาที่กล่องนี้แทน

   กล่องเดียวสองหน้าที่
     เพิ่ม   · openCharterModal()        → เรือเช่าใหม่ พร้อมช่วงเช่าช่วงแรก
     แก้ไข   · openBoatEdit(boatId)      → ชื่อ ประเภท ที่นั่ง ท่า (+ ช่วงเช่า ถ้าเป็นเรือเช่า)
   เรือบริษัทไม่มีบล็อกช่วงเช่า · สถานะของเรือบริษัทแก้ที่ไทม์ไลน์ด้านขวาเหมือนเดิม
   ═══════════════════════════════════════════════════════════════════════════════ */
var _chEditId = '';                       // '' = โหมดเพิ่ม · มีค่า = กำลังแก้ลำนั้น
var _chEditLogId = '';                    // ช่วงเช่าที่กล่องนี้กำลังแก้อยู่ · '' = สร้างช่วงใหม่

const CH_PIER_LOC = { tublamu:'Tub Lamu Pier', panwa:'Visit Panwa', ranong:'Ranong Pier',rawai:'Rawai Pier' };

/* ช่วงเช่าที่ควรเอาขึ้นมาให้แก้ · ไล่จากที่คนถามถึงบ่อยที่สุด
   ช่วงที่คลุมวันนี้ → ช่วงถัดไปที่ใกล้ที่สุด → ช่วงล่าสุดที่ผ่านมาแล้ว
   ไม่มีสักช่วง = คืน null แล้วให้กล่องสร้างช่วงใหม่ให้ */
function chPickPeriod(b){
  const L = (b && Array.isArray(b.log)) ? b.log.filter(e=>e&&e.from) : [];
  if(!L.length) return null;
  const now = (typeof TODAY_STR!=='undefined') ? TODAY_STR : new Date().toISOString().slice(0,10);
  const cur = L.find(e=>e.from<=now && (!e.to||e.to>=now));
  if(cur) return cur;
  const next = L.filter(e=>e.from>now).sort((a,b2)=>a.from.localeCompare(b2.from))[0];
  if(next) return next;
  return L.slice().sort((a,b2)=>String(b2.to||b2.from).localeCompare(String(a.to||a.from)))[0] || null;
}

function chSetPierPill(val){
  document.getElementById('ch-pier').value = val;
  document.querySelectorAll('#ch-pier-pills .loc-pill').forEach(p=>{
    p.classList.toggle('on', /tublamu/.test(p.getAttribute('onclick'))?val==='tublamu'
      : /panwa/.test(p.getAttribute('onclick'))?val==='panwa'
      : /ranong/.test(p.getAttribute('onclick'))?val==='ranong'
      : /rawai/.test(p.getAttribute('onclick'))?val==='rawai' : false);   /* §rawaiPier */
  });
}

function chSyncDates(){
  const fromInp=document.getElementById('ch-from'), toInp=document.getElementById('ch-to');
  fromInp.onchange=()=>{ if(!toInp.value||toInp.value<fromInp.value) toInp.value=fromInp.value; };
}

/* §chEng (2026-12-11) · จำนวนเครื่องยนต์ของเรือเช่า · '' = ยังไม่ระบุ */
function chSetEng(n){
  var v=(+n>=1&&+n<=5)?String(+n):'';
  var h=document.getElementById('ch-eng'); if(h) h.value=v;
  document.querySelectorAll('#ch-eng-pills .loc-pill').forEach(function(p){ p.classList.toggle('on', p.getAttribute('data-e')===v); });
}
function chEngVal(){ var h=document.getElementById('ch-eng'); var n=parseInt(h&&h.value,10); return (n>=1&&n<=5)?n:0; }
function chEngShow(on){ var r=document.getElementById('ch-eng-row'); if(r) r.style.display=on?'':'none'; }

function openCharterModal(){
  _chEditId=''; _chEditLogId='';
  document.getElementById('ch-edit-id').value='';
  document.getElementById('ch-title').textContent='เพิ่มเรือเช่า';
  document.getElementById('ch-sub').textContent='เพิ่มเพื่อ Availability เท่านั้น — ไม่แสดงใน Company Asset';
  document.getElementById('ch-hint').style.display='none';
  document.getElementById('ch-period').style.display='';
  ['ch-name','ch-note'].forEach(id=>document.getElementById(id).value='');
  document.getElementById('ch-cap').value='40';
  document.getElementById('ch-type').value='Speedboat';
  chgFormLoad(null, true);   /* §chGrp */
  chSetEng(0); chEngShow(true);   /* §chEng · เรือเช่าใหม่ ต้องเลือกเอง */
  document.getElementById('ch-from').value=TODAY_STR;
  document.getElementById('ch-to').value=TODAY_STR;
  chSetPierPill('tublamu');
  chOwnLoad(true);   /* §chOwn · เรือเช่าใหม่ เริ่มที่ "ยังไม่จอง" */
  if(typeof chCapSummary==='function') chCapSummary(null);   /* §capHist2 · เพิ่มเรือเช่าใหม่ ไม่มีช่วงที่นั่ง */
  openModal('charter-modal');
  chSyncDates();
}

/* แก้ไขเรือที่มีอยู่ · ใช้ได้ทั้งเรือเช่าและเรือบริษัท */
function openBoatEdit(id, logId){   /* logId · §chOwn เปิดช่วงที่ระบุ (ปุ่ม จองกับเจ้าของแล้ว) */
  const b=(typeof getBoat==='function')?getBoat(id):null;
  if(!b){ alert('Boat not found'); return; }
  const isCharter = b.ownership==='charter';
  _chEditId=b.id;
  document.getElementById('ch-edit-id').value=b.id;
  document.getElementById('ch-title').textContent = isCharter?'แก้ไขเรือเช่า':'แก้ไขข้อมูลเรือ';
  document.getElementById('ch-sub').textContent   = isCharter
    ? 'แก้ได้ทั้งข้อมูลเรือและช่วงวันที่เช่า'
    : 'ชื่อ ประเภท ที่นั่ง และท่าประจำ — สถานะแก้ที่ไทม์ไลน์ด้านขวา';
  document.getElementById('ch-name').value=b.name||'';
  document.getElementById('ch-type').value=b.type||'Speedboat';
  document.getElementById('ch-cap').value=b.cap||0;
  chSetPierPill(b.pier||'tublamu');
  chSetEng(b.engineCount||0); chEngShow(isCharter);   /* §chEng */
  chgFormLoad(b, isCharter);   /* §chGrp · เจ้าของเรือ */

  const period=document.getElementById('ch-period');
  const hint=document.getElementById('ch-hint');
  if(!isCharter){
    _chEditLogId='';
    period.style.display='none';
    hint.style.display='none';
  } else {
    period.style.display='';
    const p=(logId&&(b.log||[]).find(e=>e&&e.id===logId))||chPickPeriod(b);
    _chEditLogId=p?(p.id||''):'';
    document.getElementById('ch-from').value=p?(p.from||''):TODAY_STR;
    document.getElementById('ch-to').value=p?(p.to||''):TODAY_STR;
    document.getElementById('ch-note').value=p?(p.note||''):'';
    chOwnLoad(!p);   /* §chOwn */
    /* บอกให้ชัดว่ากำลังแก้ช่วงไหน · เรือเช่าหลายลำมีหลายช่วง
       ถ้าไม่บอก คนแก้จะนึกว่าแก้ทั้งลำ แล้วงงว่าทำไมช่วงอื่นไม่เปลี่ยน */
    const n=(b.log||[]).filter(e=>e&&e.from).length;
    const now=(typeof TODAY_STR!=='undefined')?TODAY_STR:'';
    let which='';
    if(!p) which='ลำนี้ยังไม่มีช่วงเช่าเลย · บันทึกแล้วจะสร้างช่วงแรกให้';
    else if(logId&&p.id===logId) which='กำลังแก้ช่วง '+chOwnRange(p);
    else if(p.from<=now&&(!p.to||p.to>=now)) which='กำลังแก้ช่วงที่คลุมวันนี้';
    else if(p.from>now) which='วันนี้ไม่อยู่ในช่วงเช่าไหนเลย · กำลังแก้ช่วงถัดไปที่ใกล้ที่สุด';
    else which='วันนี้ไม่อยู่ในช่วงเช่าไหนเลย · กำลังแก้ช่วงล่าสุดที่ผ่านมาแล้ว';
    hint.innerHTML = which + (n>1?(' · ลำนี้มี '+n+' ช่วง'):'')
      + '<br>ช่วงอื่นเพิ่มหรือแก้ได้ที่ปฏิทินและรายการสถานะในแผงด้านขวา';
    hint.style.display='';
  }
  if(typeof chCapSummary==='function') chCapSummary(b);   /* §capHist2 · สรุป + ปุ่มเปิดหน้าต่างจัดการที่นั่ง (ตัวจัดการอยู่ Company Asset) */
  openModal('charter-modal');
  chSyncDates();
}

function chSelPier(val,el){
  document.getElementById('ch-pier').value=val;
  document.querySelectorAll('#ch-pier-pills .loc-pill').forEach(p=>p.classList.remove('on'));
  el.classList.add('on');
}

function saveCharterBoat(){
  const name=document.getElementById('ch-name').value.trim();if(!name){alert('กรุณาระบุชื่อเรือ');return;}
  const pier=document.getElementById('ch-pier').value;
  const type=document.getElementById('ch-type').value;
  const cap=parseInt(document.getElementById('ch-cap').value)||0;
  if(!(cap>0)){alert('กรุณาระบุจำนวนที่นั่ง');return;}

  /* ── โหมดแก้ไข ─────────────────────────────────────────────────────── */
  if(_chEditId){
    const b=(typeof getBoat==='function')?getBoat(_chEditId):null;
    if(!b){alert('Boat not found');return;}
    if(typeof chCapPreSave==='function' && !chCapPreSave()) return;   /* §capHist · ตรวจช่วงที่นั่งก่อนแก้อะไร */
    const isCharter=b.ownership==='charter';
    if(isCharter){
      const from=document.getElementById('ch-from').value;
      const to=document.getElementById('ch-to').value;
      if(!from){alert('กรุณาระบุวันที่เริ่ม');return;}
      if(!to){alert('กรุณาระบุวันที่สิ้นสุด');return;}
      if(to<from){alert('วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่ม');return;}
      const note=document.getElementById('ch-note').value.trim();
      b.log=Array.isArray(b.log)?b.log:[];
      /* §chEdit · ช่วงเช่าซ้อนกันเองไม่มีความหมาย · ลำหนึ่งวันหนึ่งเช่าอยู่หรือไม่เช่า
         และตัวอ่านสถานะใช้ find() ตัวแรกที่เจอชนะ · ช่วงที่ซ้อนอยู่ข้างหลังจึงเงียบหายไปเฉย ๆ
         เตือนพร้อมบอกว่าไปชนใบไหน แล้วให้คนตัดสิน · ยืดก่อนค่อยไปตัดอีกใบก็เป็นลำดับที่ใช้จริง */
      const clash=b.log.filter(x=>x&&x.from&&x.id!==_chEditLogId)
                       .filter(x=>x.from<=to&&(!x.to||x.to>=from));
      if(clash.length){
        const lines=clash.slice(0,3).map(x=>x.from+' - '+(x.to||'open')).join(', ');
        if(!confirm('This range overlaps another charter period on this boat ('+lines+').\n'
                   +'Overlapping periods hide each other - only the first one is read.\n\nSave anyway?')) return;
      }
      let e=_chEditLogId?b.log.find(x=>x&&x.id===_chEditLogId):null;
      let _chNew=false; if(!e){ e={id:'sl'+Date.now(),s:'available'}; b.log.push(e); _chNew=true; }
      /* ที่ตั้งของช่วงนั้น · เขียนทับเฉพาะตอนที่มันยังเป็นค่าที่ระบบเติมให้จากท่าเดิม
         ถ้ามีคนไปตั้งที่ตั้งละเอียดไว้เอง (อู่ ท่าอื่น จังหวัดอื่น) อย่าไปลบของเขา */
      const oldAuto=CH_PIER_LOC[b.pier]||b.pier;
      if(!e.loc||e.loc===oldAuto) e.loc=CH_PIER_LOC[pier]||pier;
      e.from=from; e.to=to; e.note=note;
      if(typeof flAudMark==='function') flAudMark([e.id], _chNew?'c':'u');   /* §flAud */
    }
    if(typeof flAudMark==='function') flAudMark([b.id],'u');
    b.name=name; b.type=type; b.cap=cap; b.pier=pier;
    if(isCharter) b.owner=chgFormVal()||null;   /* §chGrp */
    if(isCharter && chEngVal()) b.engineCount=chEngVal();   /* §chEng · แก้ไข: ไม่บังคับ (ลำเก่าที่ยังไม่ระบุ บันทึกเรื่องอื่นได้ตามเดิม) */
    if(typeof chCapApply==='function') chCapApply(b);   /* §capHist · ช่วงที่นั่ง + ที่นั่งตามทะเบียน */
    closeModal('charter-modal');
    _chEditId=''; _chEditLogId='';
    if(typeof renderBoats==='function') renderBoats();
    save('config');
    return;
  }

  /* ── โหมดเพิ่ม ─────────────────────────────────────────────────────── */
  if(!chEngVal()){alert('กรุณาเลือกจำนวนเครื่องยนต์');return;}   /* §chEng */
  const from=document.getElementById('ch-from').value;
  const to=document.getElementById('ch-to').value;
  if(!from){alert('กรุณาระบุวันที่เริ่ม');return;}
  if(!to){alert('กรุณาระบุวันที่สิ้นสุด');return;}
  if(to<from){alert('วันที่สิ้นสุดต้องไม่น้อยกว่าวันที่เริ่ม');return;}
  const note=document.getElementById('ch-note').value.trim();
  BOATS.push({
    id:'b'+Date.now(),
    name,
    type,
    pier,
    cap,
    engineCount:chEngVal(),   /* §chEng */
    ownership:'charter',
    owner:chgFormVal()||null,   /* §chGrp */
    log:[{id:'sl'+Date.now(),s:'available',from,to,loc:CH_PIER_LOC[pier]||pier,note}]
  });
  { const _nb=BOATS[BOATS.length-1]; if(typeof flAudMark==='function') flAudMark([_nb.id, _nb.log[0].id],'c'); }   /* §flAud · ใครกด + เรือเช่า */
  closeModal('charter-modal');renderBoats();save('config');
}

/* ══ §capHist (2026-11-14) · ส่วน "ที่นั่งตามช่วงวันที่" ในหน้าต่างแก้ไขเรือ
   แก้ในร่าง _chCapDraft ก่อน · กดบันทึกของหน้าต่างค่อยเขียนลง boat.capHist + licensePax แล้ว save('config')
   ช่วงถาวร = ไม่ใส่วันจบ (ใช้ไปจนมีช่วงใหม่) · ช่วงชั่วคราว = มีวันจบ ครบแล้วกลับไปค่าก่อนหน้าเอง
   ตัวเลือกช่วงที่ใช้ในแต่ละวัน = boatCapHistPick (08-app.js) · server ใช้กติกาเดียวกัน (migration 048) ══ */
var _chCapDraft=null, _chCapBoatId='';
function chCapE(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function chCapD(ds){ var x=/^(\d{4})-(\d{2})-(\d{2})/.exec(ds||''); if(!x) return '—';
  return (+x[3])+' '+['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'][+x[2]-1]+' '+x[1]; }
function chCapToday(){ return (typeof TODAY_STR!=='undefined'&&TODAY_STR)||new Date().toISOString().slice(0,10); }
function chCapPick(date){ return (typeof boatCapHistPick==='function')?boatCapHistPick(_chCapDraft||[],date):null; }
function chCapBaseVal(){ var el=document.getElementById('capm-base'); return parseInt(el&&el.value,10)||0; }
function chCapLicVal(){ var el=document.getElementById('ch-lic'); return parseInt(el&&el.value,10)||0; }
/* §capHist2 · หน้าต่างจัดการที่นั่งของเรือ (เปิดจาก Company Asset › Boats · หรือปุ่มในหน้าต่างแก้ไขเรือของ Boat Status)
   แก้ในร่าง · กดบันทึกของหน้าต่างนี้ = เขียน cap ตั้งต้น + capHist + licensePax แล้ว save('config') */
function capMgrOpen(boatId){
  var b=(typeof getBoat==='function')?getBoat(boatId):null; if(!b){ alert('Boat not found'); return; }
  var old=document.getElementById('capm-ov'); if(old) old.remove();
  var ov=document.createElement('div'); ov.id='capm-ov';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(10,18,48,.56);display:flex;align-items:flex-start;justify-content:center;padding:4vh 12px;overflow:auto';
  ov.innerHTML='<div style="background:#fff;border-radius:16px;width:min(640px,100%);box-shadow:0 24px 70px rgba(2,10,30,.45);font-family:\'DM Sans\',\'IBM Plex Sans Thai\',sans-serif;color:#0F1B3D">'
    +'<div style="padding:18px 22px 6px;display:flex;align-items:flex-start;gap:12px"><div style="flex:1"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#8A8F9C">COMPANY ASSET · BOAT</div>'
      +'<div style="font-size:19px;font-weight:800">💺 ที่นั่ง · '+chCapE(b.name||b.id)+'</div><div style="font-size:12px;color:#6B7385;margin-top:2px">'+chCapE(b.type||'')+' · ตั้งที่นั่งตามช่วงวันที่ · วันที่ผ่านมาแล้วไม่เปลี่ยนตาม</div></div>'
      +'<button type="button" onclick="capMgrClose()" style="border:1px solid #E4E1D9;background:#fff;border-radius:50%;width:34px;height:34px;font-size:18px;cursor:pointer;line-height:1">×</button></div>'
    +'<div style="padding:8px 22px 4px"><label style="font-size:11px;font-weight:600;color:#6B7385">ที่นั่งตั้งต้น (Capacity) · ใช้กับวันที่ไม่มีช่วงไหนคลุม</label>'
      +'<div style="display:flex;align-items:center;gap:10px;margin-top:4px"><input id="capm-base" type="number" min="1" value="'+(+b.cap||0)+'" style="width:110px;border:1px solid #E4E1D9;border-radius:9px;padding:8px 11px;font-size:18px;font-weight:800;font-family:\'DM Mono\',monospace;background:#FBFAF7">'
      +'<span style="font-size:11px;color:#A0570A">แก้ค่านี้ = มีผลทุกวันที่ไม่มีช่วง รวมวันที่ผ่านมา · ถ้าเปลี่ยนจริงให้เพิ่มเป็นช่วงด้านล่างแทน</span></div></div>'
    +'<div id="capm-host" style="padding:6px 22px 0"></div>'
    +'<div style="padding:12px 22px 18px;display:flex;justify-content:flex-end;gap:8px;border-top:1px solid #F0EDE6"><button type="button" onclick="capMgrClose()" style="border:1px solid #E4E1D9;background:#fff;color:#5F5E5A;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit">ยกเลิก</button>'
      +'<button type="button" onclick="capMgrSave()" style="border:none;background:#0F1B3D;color:#fff;border-radius:10px;padding:10px 22px;font-size:13px;font-weight:700;cursor:pointer;font-family:inherit">บันทึก</button></div>'
    +'</div>';
  ov.addEventListener('mousedown',function(e){ if(e.target===ov) capMgrClose(); });
  document.body.appendChild(ov);
  _chCapBoatId=b.id;
  _chCapDraft=JSON.parse(JSON.stringify(Array.isArray(b.capHist)?b.capHist:[]));
  document.getElementById('capm-host').dataset.lic=String(+b.licensePax||'');
  document.getElementById('capm-base').oninput=function(){ if(_chCapDraft) chCapRender(); };
  chCapRender();
}
function capMgrClose(){ var ov=document.getElementById('capm-ov'); if(ov) ov.remove(); _chCapDraft=null; _chCapBoatId=''; }
function capMgrSave(){
  var b=(typeof getBoat==='function')?getBoat(_chCapBoatId):null; if(!b){ capMgrClose(); return; }
  var base=chCapBaseVal(); if(!(base>0)){ alert('ใส่ที่นั่งตั้งต้นก่อนครับ'); return; }
  if(!chCapPreSave()) return;
  if(base!==(+b.cap||0) && !confirm('เปลี่ยนที่นั่งตั้งต้นจาก '+(+b.cap||0)+' เป็น '+base+'\n\nค่านี้มีผลกับทุกวันที่ไม่มีช่วงคลุม รวมวันที่ผ่านมาแล้ว\nถ้าตั้งใจเปลี่ยนตั้งแต่วันหนึ่งเป็นต้นไป ให้ยกเลิกแล้วเพิ่มเป็นช่วงแทน\n\nยืนยันเปลี่ยนค่าตั้งต้น?')) return;
  b.cap=base;
  chCapApply(b);
  if(typeof flAudMark==='function') flAudMark([b.id],'u');
  capMgrClose();
  if(typeof save==='function') save('config');
  try{ if(typeof flRenderAsset==='function') flRenderAsset(); }catch(_){}
  try{ if(typeof renderBoats==='function') renderBoats(); }catch(_){}
}
/* บรรทัดสรุปใต้ช่อง Capacity ในหน้าต่างแก้ไขเรือ (Boat Status) */
function chCapSummary(b){
  var host=document.getElementById('ch-caphist'); if(!host) return;
  _chCapDraft=null;
  if(!b){ host.innerHTML=''; host.style.display='none'; return; }
  var today=chCapToday(), H=Array.isArray(b.capHist)?b.capHist:[];
  var now=(typeof boatCapHistPick==='function')?boatCapHistPick(H,today):null;
  var fut=H.filter(function(h){ return h&&h.from>today; }).sort(function(a,z){ return a.from<z.from?-1:1; })[0];
  host.style.display='';
  host.innerHTML='<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:#F6FAFE;border:1px solid #CFE0EF;border-radius:10px;padding:8px 12px;margin:-4px 0 12px;font-size:12px;color:#33405A">'
    +'<span>💺 ขายวันนี้ <b style="font-family:\'DM Mono\',monospace">'+(now?(+now.cap):(+b.cap||0))+'</b>'+(now?(' <span style="color:#6B7385">ตามช่วง '+chCapE(now.reason||'')+'</span>'):'')
    +(fut?(' · ถัดไป <b style="font-family:\'DM Mono\',monospace;color:#0C447C">'+(+fut.cap)+'</b> ตั้งแต่ '+chCapD(fut.from)):'')
    +(b.licensePax?(' · ทะเบียน '+(+b.licensePax)):'')+'</span>'
    +'<button type="button" onclick="closeModal(\'charter-modal\');capMgrOpen(\''+chCapE(b.id)+'\')" style="margin-left:auto;border:1px solid #CFE0EF;background:#fff;color:#185FA5;border-radius:8px;padding:5px 10px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit">จัดการช่วงที่นั่ง ›</button></div>';
}
function chCapRender(){
  var host=document.getElementById('capm-host'); if(!host||!_chCapDraft) return;
  var keep={}; ['chc-from','chc-to','chc-cap','chc-reason','chc-note','ch-lic'].forEach(function(id){ var el=document.getElementById(id); if(el) keep[id]=el.value; });
  var today=chCapToday(), base=chCapBaseVal();
  var hNow=chCapPick(today), capNow=hNow?(+hNow.cap):base;
  var fut=_chCapDraft.filter(function(h){ return h&&h.from>today; }).sort(function(a,b){ return a.from<b.from?-1:1; })[0];
  var lic=(keep['ch-lic']!=null)?keep['ch-lic']:(host.dataset.lic||'');
  var kpi=function(t,v,s,c){ return '<div style="flex:1;min-width:120px;background:#fff;border:1px solid #E1EAF3;border-radius:10px;padding:8px 11px"><div style="font-size:10px;color:#6B7385;font-weight:700">'+t+'</div><div style="font-size:22px;font-weight:800;font-family:\'DM Mono\',monospace;line-height:1.2;'+(c||'')+'">'+v+'</div><div style="font-size:10px;color:#8A8F99">'+s+'</div></div>'; };
  var rows=_chCapDraft.map(function(h,i){ return {h:h,i:i}; }).sort(function(a,b){ return a.h.from<b.h.from?1:(a.h.from>b.h.from?-1:0); });
  var rowHtml=rows.map(function(x){ var h=x.h, act=(hNow===h), tmp=!!h.to, past=(h.to&&h.to<today);
      var tag=act?'<span style="background:#DDF1EA;color:#0B5A43">ใช้อยู่</span>':(h.from>today?'<span style="background:#E6F1FB;color:#0C447C">ถัดไป</span>':(past?'<span style="background:#EEF0F4;color:#8A8F99">จบแล้ว</span>':''));
      return '<div style="display:grid;grid-template-columns:132px 46px 1fr 22px;gap:8px;align-items:start;padding:8px 10px;border-top:1px solid #EEF2F7;'+(tmp?'background:#FDF6F4;':'')+'">'
        +'<div style="font-family:\'DM Mono\',monospace;font-size:11.5px;line-height:1.5">'+chCapD(h.from)+(h.to?(' –<br>'+chCapD(h.to)):' →')
          +'<div style="margin-top:2px">'+(tag?tag.replace('<span style="','<span style="font-family:inherit;font-size:9.5px;font-weight:700;border-radius:4px;padding:1px 6px;'):'')+(tmp?' <span style="font-size:9.5px;font-weight:700;border-radius:4px;padding:1px 6px;background:#FBE1DC;color:#A32D2D">ชั่วคราว</span>':'')+'</div></div>'
        +'<div style="font-family:\'DM Mono\',monospace;font-weight:800;font-size:15px;text-align:center;'+(tmp?'color:#A32D2D':'')+'">'+(+h.cap)+'</div>'
        +'<div style="font-size:12px;line-height:1.45"><b>'+chCapE(h.reason||'—')+'</b>'+(h.note?('<div style="font-size:11px;color:#6B7385">Note: '+chCapE(h.note)+'</div>'):'')
          +'<div style="font-size:10px;color:#9AA1AE">'+chCapE(h.by||'')+(h.at?(' · '+chCapE(String(h.at).slice(0,10))):'')+'</div></div>'
        +'<button type="button" onclick="chCapDel('+x.i+')" title="ลบช่วงนี้" style="border:none;background:transparent;color:#B0B6C2;font-size:16px;cursor:pointer;line-height:1">×</button></div>'; }).join('');
  var inp='border:1px solid #E4E1D9;border-radius:8px;padding:7px 9px;font-size:12.5px;background:#FBFAF7;width:100%;box-sizing:border-box;font-family:inherit';
  var lb='font-size:10.5px;font-weight:600;color:#6B7385;display:block;margin-bottom:3px';
  host.innerHTML='<div style="border:1.5px solid #CFE0EF;background:#F6FAFE;border-radius:12px;padding:12px 14px;margin:4px 0 12px">'
    +'<div style="font-size:13px;font-weight:800;margin-bottom:8px">💺 ที่นั่งตามช่วงวันที่ <span style="font-size:10.5px;font-weight:500;color:#6B7385">วันก่อนช่วงยังใช้ค่าเดิม · ตัวเลขย้อนหลังไม่เปลี่ยน</span></div>'
    +'<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
      +kpi('ที่นั่งขาย · วันนี้', capNow, hNow?('ตามช่วง '+chCapE(hNow.reason||'')):'ค่าตั้งต้น (Capacity ด้านบน)')
      +kpi(fut?('ตั้งแต่ '+chCapD(fut.from)):'ช่วงถัดไป', fut?(+fut.cap):'—', fut?((+fut.cap-capNow>=0?'+':'')+(+fut.cap-capNow)+' จากวันนี้'):'ยังไม่มี', fut?'color:#0C447C':'color:#B0B6C2')
      +'<div style="flex:1;min-width:120px;background:#fff;border:1px solid #E1EAF3;border-radius:10px;padding:8px 11px"><div style="font-size:10px;color:#6B7385;font-weight:700">ตามทะเบียน (เพดาน)</div>'
        +'<input id="ch-lic" type="number" min="0" value="'+chCapE(lic)+'" placeholder="—" style="width:80px;border:1px solid #E4E1D9;border-radius:7px;padding:3px 7px;font-size:18px;font-weight:800;font-family:\'DM Mono\',monospace;margin:2px 0"><div style="font-size:10px;color:#8A8F99">ขายเกินนี้ไม่ได้</div></div>'
    +'</div>'
    +'<div style="background:#fff;border:1px solid #E1EAF3;border-radius:10px;overflow:hidden">'
      +'<div style="display:grid;grid-template-columns:132px 46px 1fr 22px;gap:8px;padding:6px 10px;background:#FAFBFD;font-size:10px;font-weight:700;color:#8A8F99;text-transform:uppercase;letter-spacing:.04em"><span>ช่วงวันที่</span><span style="text-align:center">ที่นั่ง</span><span>เหตุผล · Note</span><span></span></div>'
      +rowHtml
      +'<div style="display:grid;grid-template-columns:132px 46px 1fr 22px;gap:8px;padding:8px 10px;border-top:1px solid #EEF2F7;color:#6B7385;font-size:12px"><span style="font-size:11px">ค่าตั้งต้น'+(!hNow?' <span style="font-size:9.5px;font-weight:700;border-radius:4px;padding:1px 6px;background:#DDF1EA;color:#0B5A43">ใช้อยู่</span>':'')+'</span><span style="font-family:\'DM Mono\',monospace;font-weight:800;font-size:15px;text-align:center">'+base+'</span><span style="font-size:11px">วันที่ไม่มีช่วงไหนคลุม · แก้ที่ช่อง Capacity ด้านบน (มีผลทุกวันที่ไม่มีช่วง รวมวันที่ผ่านมา)</span><span></span></div>'
    +'</div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr 76px;gap:8px;margin-top:10px">'
      +'<div><label style="'+lb+'">ตั้งแต่วันที่ *</label><input id="chc-from" type="date" style="'+inp+'" value="'+chCapE(keep['chc-from']||'')+'"></div>'
      +'<div><label style="'+lb+'">ถึงวันที่ <span style="font-weight:500;color:#A6AAB3">· ว่าง = ไม่มีกำหนด</span></label><input id="chc-to" type="date" style="'+inp+'" value="'+chCapE(keep['chc-to']||'')+'"></div>'
      +'<div><label style="'+lb+'">ที่นั่ง *</label><input id="chc-cap" type="number" min="1" style="'+inp+';text-align:center" value="'+chCapE(keep['chc-cap']||'')+'"></div>'
      +'<div style="grid-column:1/3"><label style="'+lb+'">เหตุผล *</label><input id="chc-reason" type="text" placeholder="เช่น เสริมเก้าอี้ 4 ตัว · ถอดเก้าอี้ส่งซ่อม" style="'+inp+'" value="'+chCapE(keep['chc-reason']||'')+'"></div>'
      +'<div style="display:flex;align-items:flex-end"><button type="button" onclick="chCapAdd()" style="width:100%;white-space:nowrap;border:1px solid #CFE0EF;background:#fff;color:#185FA5;border-radius:8px;padding:8px 6px;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit">+ เพิ่มช่วง</button></div>'
      +'<div style="grid-column:1/4"><label style="'+lb+'">Note</label><textarea id="chc-note" rows="2" placeholder="รายละเอียดเพิ่ม · เลขใบตรวจ · นัดอู่ · ใครอนุมัติ" style="'+inp+';resize:vertical">'+chCapE(keep['chc-note']||'')+'</textarea></div>'
    +'</div>'
    +'<div style="margin-top:9px;font-size:11px;color:#7A4300;background:#FBEBD3;border-radius:8px;padding:7px 10px;line-height:1.55">ไม่ใส่วันจบ = ใช้ไปเรื่อยๆ จนมีช่วงใหม่ · ใส่วันจบ = ครบแล้วกลับไปค่าก่อนหน้าเอง · ช่วงที่ซ้อนกัน ช่วงชั่วคราวชนะ<br>กด <b>+ เพิ่มช่วง</b> แล้วกด <b>บันทึก</b> ด้านล่างจึงจะบันทึกจริง · ปรับเฉพาะวันที่ Boat Operation / By trip ยังใช้ได้และอยู่เหนือช่วง</div>'
    +'</div>';
}
function chCapReadForm(strict){
  var g=function(id){ var el=document.getElementById(id); return el?String(el.value||'').trim():''; };
  var f={from:g('chc-from'), to:g('chc-to'), cap:parseInt(g('chc-cap'),10)||0, reason:g('chc-reason'), note:g('chc-note')};
  var any=!!(f.from||f.to||f.cap||f.reason||f.note);
  if(!any) return {empty:true};
  var lic=chCapLicVal();
  if(!f.from) return {err:'ใส่วันที่เริ่มของช่วงก่อนครับ'};
  if(f.to && f.to<f.from) return {err:'วันจบต้องไม่ก่อนวันเริ่ม'};
  if(!(f.cap>0)) return {err:'ใส่จำนวนที่นั่งของช่วงนี้ก่อนครับ'};
  if(lic>0 && f.cap>lic) return {err:'ที่นั่ง '+f.cap+' เกินที่นั่งตามทะเบียน ('+lic+') · ถ้าทะเบียนเปลี่ยนแล้ว แก้ช่อง "ตามทะเบียน" ก่อน'};
  if(!f.reason) return {err:'ใส่เหตุผลด้วยครับ · จะได้รู้ทีหลังว่าทำไมที่นั่งเปลี่ยน'};
  return {row:f};
}
function chCapAdd(){
  var r=chCapReadForm(true);
  if(r.empty){ alert('กรอกช่วงที่จะเพิ่มก่อนครับ'); return false; }
  if(r.err){ alert(r.err); return false; }
  var f=r.row, today=chCapToday();
  if(f.from<today && !confirm('ช่วงนี้เริ่มก่อนวันนี้ ('+chCapD(f.from)+')\n\nที่ว่าง / Fill % / จุดคุ้มทุนของวันที่ผ่านมาในช่วงนี้จะเปลี่ยนตาม\nยืนยันใส่ย้อนหลัง?')) return false;
  var by=((typeof laBy==='function')&&laBy())||((typeof ME!=='undefined'&&ME&&(ME.name||ME.username)))||'—';
  _chCapDraft.push({id:'ch'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), from:f.from, to:f.to||null, cap:f.cap, reason:f.reason, note:f.note||'', by:by, at:new Date().toISOString()});
  ['chc-from','chc-to','chc-cap','chc-reason','chc-note'].forEach(function(id){ var el=document.getElementById(id); if(el) el.value=''; });
  chCapRender(); return true;
}
function chCapDel(i){
  var h=_chCapDraft&&_chCapDraft[i]; if(!h) return;
  var today=chCapToday();
  var msg=(h.from<today)?('ลบช่วง '+chCapD(h.from)+(h.to?(' – '+chCapD(h.to)):' →')+' ('+h.cap+' ที่นั่ง)?\n\nช่วงนี้มีผลกับวันที่ผ่านมาแล้ว · ลบแล้วตัวเลขย้อนหลังของวันเหล่านั้นจะกลับไปใช้ค่าก่อนหน้า'):('ลบช่วง '+chCapD(h.from)+' ('+h.cap+' ที่นั่ง)?');
  if(!confirm(msg)) return;
  _chCapDraft.splice(i,1); chCapRender();
}
/* เรียกจาก saveCharterBoat ก่อนแก้อะไร · ช่วงที่กรอกค้างไว้แต่ยังไม่กด + ให้เพิ่มให้เลย (กันลืม) · false = หยุดบันทึก */
function chCapPreSave(){
  if(!_chCapDraft) return true;
  var r=chCapReadForm(true);
  if(r.err){ alert('ช่วงที่นั่งที่กรอกไว้ยังไม่ครบ: '+r.err); return false; }
  if(r.row){ if(!chCapAdd()) return false; }
  var lic=chCapLicVal(), base=chCapBaseVal();
  if(lic>0 && base>lic && !confirm('Capacity '+base+' มากกว่าที่นั่งตามทะเบียน ('+lic+') · ระบบจะขายได้แค่ '+lic+'\nบันทึกต่อ?')) return false;
  return true;
}
function chCapApply(b){
  if(!_chCapDraft || !b || b.id!==_chCapBoatId) return;
  b.capHist=_chCapDraft.slice();
  var lic=chCapLicVal(); if(lic>0) b.licensePax=lic;
  _chCapDraft=null;
}

/* ══ §bmRedesign (2026-11-14) · หน้าต่าง Edit เรือ (Company Asset) · แถบลัด + การ์ดที่นั่ง ══ */
function bmGo(id){ var el=document.getElementById(id); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); }
function bmSeatCheck(){
  var w=document.getElementById('fm-boat-capwarn'); if(!w) return;
  var cap=parseInt((document.getElementById('fm-boat-cap')||{}).value,10)||0, lic=parseInt((document.getElementById('fm-boat-licensepax')||{}).value,10)||0;
  if(lic>0 && cap>lic){ w.style.display='block'; w.textContent='ที่นั่งขาย '+cap+' มากกว่าผู้โดยสารตามใบอนุญาต '+lic+' · ระบบจะขายได้แค่ '+lic+' ที่นั่ง'; }
  else { w.style.display='none'; w.textContent=''; }
}
function bmCapSummary(b){
  var host=document.getElementById('fm-boat-capsum'); if(!host) return;
  var lp=document.getElementById('fm-boat-licensepax');
  if(lp && !lp._bmHook){ lp._bmHook=1; lp.addEventListener('input',bmSeatCheck); }
  if(!b){ host.innerHTML='<div>เรือใหม่ · บันทึกเรือก่อน แล้วค่อยตั้งช่วงที่นั่ง (ถ้ามี) ที่ Company Asset › 💺 ที่นั่ง</div>'; bmSeatCheck(); return; }
  var today=chCapToday(), H=Array.isArray(b.capHist)?b.capHist:[];
  var now=(typeof boatCapHistPick==='function')?boatCapHistPick(H,today):null;
  var fut=H.filter(function(h){ return h&&h.from>today; }).sort(function(a,z){ return a.from<z.from?-1:1; })[0];
  host.innerHTML='<div>💺 ขายวันนี้ <b style="font-family:\'DM Mono\',monospace;font-size:15px">'+(now?(+now.cap):(+b.cap||0))+'</b>'
      +(now?(' <span style="color:#6B7385">ตามช่วง '+chCapE(now.reason||'')+'</span>'):' <span style="color:#6B7385">= ตั้งต้น</span>')+'</div>'
    +'<div>'+(fut?('ถัดไป <b style="font-family:\'DM Mono\',monospace;color:#0C447C">'+(+fut.cap)+'</b> ตั้งแต่ '+chCapD(fut.from)+(fut.reason?(' · '+chCapE(fut.reason)):'')):'<span style="color:#8A8F9C">ยังไม่มีช่วงถัดไป</span>')
      +' · ทั้งหมด '+H.length+' ช่วง</div>'
    +'<button type="button" onclick="closeModal(\'boat-modal\');window._editBoatId=null;capMgrOpen(\''+chCapE(b.id)+'\')" title="สิ่งที่แก้ในหน้าต่างนี้แต่ยังไม่บันทึกจะไม่ถูกเก็บ">จัดการช่วงที่นั่ง ›</button>';
  bmSeatCheck();
}

/* ══ §chOwn (2026-11-29) · เรือเช่าที่เปิดขายแล้ว แต่ยังไม่ได้จองกับเจ้าของเรือ ══════════════════
   owner: "บางครั้งเราเปิดไป แต่ยังไม่ได้จอง ... ทำเป็นแค่สัญลักษณ์สีเฉยๆ ก็ได้ ไม่ต้องถึงขั้นไปแก้ข้อมูล"
   ไม่เพิ่มช่องใหม่ใน backend · ใช้ช่องหมายเหตุของช่วงเช่า (status-log note) ที่มีอยู่แล้ว
   ช่วงเช่าไหนหมายเหตุขึ้นต้นด้วย CH_OWN_TAG = ยังไม่จอง → ขึ้นสีเหลืองเส้นประทุกที่ในหน้า Boat Status
   (แถวรายการ · หัวกลุ่มเรือเช่า · ป้ายบนสุด · แผงขวา · ช่องปฏิทิน) · กด "จองแล้ว" = ลบคำนี้ออกจากหมายเหตุ
   คนพิมพ์ "ยังไม่จองเจ้าของ" ลงหมายเหตุเองก็ได้ผลเหมือนกัน · ไม่กระทบการขายที่นั่ง เป็นแค่ป้ายเตือน */
var CH_OWN_TAG = 'ยังไม่จองเจ้าของ';   /* หมายเหตุเก่าที่มี ⏳ นำหน้ายังอ่านได้ (CH_OWN_RE) */
var CH_OWN_RE = /\s*⏳?\s*ยังไม่จองเจ้าของ\s*(·\s*)?/g;
/* สีบานเย็น · owner ขอเปลี่ยนจากเหลือง (ซ้ำกับ Fixing) และไม่เอาอิโมจินาฬิกา */
var CH_OWN_AMB = { bg:'#FBE8FA', bd:'#C026D3', tx:'#86198F', stripe:'#F5C6F2' };
function chOwnPending(e){ return !!(e && /ยังไม่จองเจ้าของ/.test(String(e.note||''))); }
function chOwnStrip(note){ return String(note||'').replace(CH_OWN_RE,' ').replace(/\s+/g,' ').trim(); }
function chOwnNote(note, pending){ var rest=chOwnStrip(note); return pending ? (CH_OWN_TAG + (rest?(' · '+rest):'')) : rest; }
/* ช่วงเช่าที่ยังไม่จองและยังไม่จบ ที่ใกล้วันนี้ที่สุด · null = ไม่มีอะไรต้องเตือน */
function chOwnPeriod(b){
  if(!b || b.ownership!=='charter' || !Array.isArray(b.log)) return null;
  var now=chCapToday();
  return b.log.filter(function(e){ return e && e.from && (!e.to || e.to>=now) && chOwnPending(e); })
    .sort(function(a,z){ return String(a.from).localeCompare(String(z.from)); })[0] || null;
}
function chOwnCount(){
  return (typeof BOATS!=='undefined'&&Array.isArray(BOATS)?BOATS:[]).filter(function(b){ return !b.retired && chOwnPeriod(b); }).length;
}
function chOwnRange(e){ return chCapD(e.from) + (e.to&&e.to!==e.from?(' – '+chCapD(e.to)):(e.to?'':' →')); }
var CH_OWN_ICON='';
/* ป้ายเล็กต่อท้ายชื่อเรือในรายการ */
function chOwnChip(b){
  var p=chOwnPeriod(b); if(!p) return '';
  var later=p.from>chCapToday();
  return '<span title="ยังไม่ได้จองกับเจ้าของเรือ · ช่วงเช่า '+chCapE(chOwnRange(p))+'" style="display:inline-flex;align-items:center;gap:3px;padding:1px 7px;border-radius:8px;font-size:9.5px;font-weight:700;background:'+CH_OWN_AMB.bg+';color:'+CH_OWN_AMB.tx+';border:1px dashed '+CH_OWN_AMB.bd+'">'
    + CH_OWN_ICON + 'ยังไม่จองเจ้าของ' + (later?(' · เริ่ม '+chCapE(chCapD(p.from))):'') + '</span>';
}
/* แถบในแผงขวา · ปุ่มเปิดหน้าต่างแก้ไขช่วงนั้น โดยเลือก "จองแล้ว" ไว้ให้ · กดบันทึกอีกครั้งจึงบันทึกจริง */
function chOwnBanner(b){
  var p=chOwnPeriod(b); if(!p) return '';
  return '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px;background:'+CH_OWN_AMB.bg+';border:1px dashed '+CH_OWN_AMB.bd+';color:'+CH_OWN_AMB.tx+';border-radius:10px;padding:5px 6px 5px 10px;font-size:11.5px">'
    + '<span><b>ยังไม่ได้จองกับเจ้าของเรือ</b> · ช่วงเช่า ' + chCapE(chOwnRange(p)) + '</span>'
    + '<button type="button" onclick="openBoatEdit(\''+chCapE(b.id)+'\',\''+chCapE(p.id||'')+'\');chOwnSet(0)" style="margin-left:auto;height:26px;padding:0 12px;border-radius:13px;border:none;background:#0F6E56;color:#fff;font:700 11.5px inherit;font-family:inherit;cursor:pointer">✓ จองกับเจ้าของแล้ว</button></div>';
}
/* ปุ่มสองปุ่มในหน้าต่างเพิ่ม/แก้ไขเรือเช่า */
function chOwnSet(pending){
  var inp=document.getElementById('ch-own'); if(inp) inp.value=pending?'1':'0';
  document.querySelectorAll('#ch-own-pills .loc-pill').forEach(function(p){ p.classList.toggle('on', p.getAttribute('data-own')===(pending?'1':'0')); });
}
/* เรียกตอนเปิดหน้าต่าง · แยกคำเตือนออกจากช่องหมายเหตุ ไปไว้ที่ปุ่มแทน */
function chOwnLoad(isNew){
  var n=document.getElementById('ch-note'); if(!n) return;
  var pending = isNew ? true : /ยังไม่จองเจ้าของ/.test(n.value);
  n.value=chOwnStrip(n.value);
  chOwnSet(pending);
}
/* ปุ่มบันทึกของหน้าต่าง · ใส่คำเตือนกลับเข้าหมายเหตุชั่วขณะ ให้ตัวบันทึกเดิม (และตัวส่ง server) อ่านไป แล้วคืนช่องให้เหมือนเดิม
   ตัวบันทึกทั้งสองแบบอ่านช่อง ch-note ทันทีตอนเรียก จึงคืนค่าได้เลยหลังเรียก แม้ตัวส่ง server จะทำงานต่อแบบ async */
function chSaveCharter(){
  var n=document.getElementById('ch-note'), own=document.getElementById('ch-own');
  var period=document.getElementById('ch-period');
  if(!n || !own || (period && period.style.display==='none')) return saveCharterBoat();
  var shown=n.value;
  n.value=chOwnNote(shown, own.value==='1');
  try{ return saveCharterBoat(); } finally { n.value=shown; }
}

/* ══ §chOwnCell (2026-11-29) · owner: "ทำไมไม่ทำให้กดตรงวันที่เลย"
   เรือเช่า · กดวันที่ในปฏิทินที่อยู่ในช่วงเช่า → กล่องเล็กข้างช่องนั้น สลับ ยังไม่จอง / จองแล้ว ได้ทันที (ทั้งช่วงเช่า)
   ยังมีลิงก์ "เพิ่ม / แก้สถานะวันนี้" = พฤติกรรมเดิมของการกดช่อง · ช่องนอกช่วงเช่า กดแล้วเหมือนเดิม
   บันทึก = PATCH …/status-log/{id} ส่งวันเดิม + หมายเหตุใหม่ (ทางเดียวกับหน้าต่างแก้ไขเรือเช่า) */
function chOwnPopClose(){ var o=document.getElementById('chown-pop'); if(o) o.remove(); document.removeEventListener('mousedown', chOwnPopOut, true); }
function chOwnPopOut(e){ var o=document.getElementById('chown-pop'); if(o && !o.contains(e.target)) chOwnPopClose(); }
function chOwnPop(boatId, logId, ds, anchor, markOnly){   /* markOnly · §bopRent เปิดจากกระดานลาก ไม่มีลิงก์ไปฟอร์มของหน้า Boat Status */
  var b=(typeof getBoat==='function')?getBoat(boatId):null; if(!b) return false;
  var e=(b.log||[]).find(function(x){ return x && x.id===logId; }); if(!e) return false;
  chOwnPopClose();
  var pend=chOwnPending(e);
  var btn=function(on, val, txt, onBg, onFg, onBd){
    return '<button type="button" onclick="chOwnMark(\''+chCapE(boatId)+'\',\''+chCapE(logId)+'\','+val+')" style="flex:1;height:34px;border-radius:17px;font:700 12px inherit;font-family:inherit;cursor:pointer;'
      +(on?('background:'+onBg+';color:'+onFg+';border:1.5px '+(val?'dashed ':'solid ')+onBd):'background:#fff;color:#3E4658;border:1px solid #CFCFC8')+'">'+txt+'</button>';
  };
  var o=document.createElement('div'); o.id='chown-pop';
  o.style.cssText='position:fixed;z-index:9500;width:270px;background:#fff;border:1px solid #E4E1D9;border-radius:12px;box-shadow:0 14px 40px rgba(2,10,30,.28);padding:12px 12px 10px;font-family:\'DM Sans\',\'IBM Plex Sans Thai\',sans-serif;color:#0F1B3D';
  o.innerHTML='<div style="font-size:10.5px;font-weight:700;letter-spacing:.06em;color:#8A8F9C">เรือเช่า · '+chCapE(b.name||'')+'</div>'
    +'<div style="font-size:13px;font-weight:700;margin:2px 0 8px">ช่วงเช่า '+chCapE(chOwnRange(e))+'</div>'
    +'<div style="font-size:11px;color:#6B7385;margin-bottom:6px">จองกับเจ้าของเรือแล้วหรือยัง</div>'
    +'<div style="display:flex;gap:6px">'
      +btn(pend,1,'ยังไม่จอง',CH_OWN_AMB.bg,CH_OWN_AMB.tx,CH_OWN_AMB.bd)
      +btn(!pend,0,'✓ จองแล้ว','#EAF6F1','#0F6E56','#0F6E56')
    +'</div>'
    +'<div style="display:flex;justify-content:space-between;align-items:center;margin-top:9px;font-size:11.5px">'
      +(markOnly?'<span style="color:#8A8F9C">มีผลทั้งช่วงเช่านี้</span>':'<a href="javascript:void(0)" onclick="chOwnPopClose();bsCellClick(\''+chCapE(ds)+'\',\''+chCapE(logId)+'\',1)" style="color:#185FA5;font-weight:600;text-decoration:none">+ เพิ่ม / แก้สถานะวันที่ '+chCapE(chCapD(ds))+'</a>')
      +'<button type="button" onclick="chOwnPopClose()" style="border:none;background:none;color:#8A8F9C;cursor:pointer;font-size:16px;line-height:1">×</button></div>'
    +(markOnly?chOwnPopCxl(b,ds):'');   /* §bopCxl */
  document.body.appendChild(o);
  var r=anchor&&anchor.getBoundingClientRect?anchor.getBoundingClientRect():{left:innerWidth/2-135,right:innerWidth/2+135,top:innerHeight/2,bottom:innerHeight/2};
  var w=o.offsetWidth, h=o.offsetHeight;
  var left=Math.min(Math.max(8, r.left+(r.right-r.left)/2-w/2), innerWidth-w-8);
  var top=(r.bottom+6+h<innerHeight)?(r.bottom+6):Math.max(8, r.top-h-6);
  o.style.left=left+'px'; o.style.top=top+'px';
  setTimeout(function(){ document.addEventListener('mousedown', chOwnPopOut, true); },0);
  return true;
}
/* ══ §bopCxl (2026-12-30) · owner (ภาพกระดานลากจัดเรือ): "ให้เราสามารถกดยกเลิกเรือจากหน้านี้เลยได้ไหม มันก็จะลิ้งไปที่ Boat Status ได้เลย"
   กดใบเรือเช่าบนกระดานลาก → กล่องเดิม (จอง / ยังไม่จอง) มีปุ่ม "ยกเลิกเรือเช่าวันนี้" + ลิงก์ไปหน้า Boat Status ของลำนั้น
   ปุ่มเปิดกล่องยกเลิกตัวเดียวกับหน้า Boat Status (chCxlOpen) · เขียนแถวสถานะชุดเดียวกัน สองหน้าจึงตรงกันเอง
   เรือที่ยังอยู่ในโปรแกรมวันนั้น (ทั้งที่บันทึกแล้วและที่ลากค้างไว้) ปุ่มกดไม่ได้ บอกว่าต้องทำอะไรก่อน */
function chOwnCxlBlock(boatId, ds){
  var name=function(op){ return (op&&op.route&&typeof bopDRouteName==='function')?bopDRouteName(op.route):'โปรแกรม'; };
  var now=(typeof bopDOps==='function')?bopDOps(ds)[boatId]:null;
  var saved=(typeof TRIPS!=='undefined'&&TRIPS[ds])?TRIPS[ds][boatId]:null;
  if(now && (bopDFixed(now)||bopDHeld(ds,boatId))) return 'เรืออยู่ใน '+name(now)+' แบบเหมาลำ / ล็อคทั้งลำ / เปลี่ยนเรือ · เอาเรือออกจากรายการนั้นก่อน จึงยกเลิกได้';
  var px=now?bopDPax(ds,boatId):0;
  if(px>0) return 'เรืออยู่ใน '+name(now)+' มีลูกค้า '+px+' คน · ลากเรือว่างมาวางทับเพื่อเปลี่ยนแทน แล้วบันทึกก่อน';
  if(now) return 'เรืออยู่ใน '+name(now)+' · ลากกลับ Free at pier แล้วบันทึกก่อน จึงยกเลิกได้';
  if(saved) return 'ถอดออกจาก '+name(saved)+' แล้วแต่ยังไม่บันทึก · กดบันทึกการจัดเรือก่อน';
  return '';
}
function chOwnPopCxl(b, ds){
  var why=chOwnCxlBlock(b.id, ds), a=chCapE(b.id), d=chCapE(ds);
  return '<div style="border-top:1px solid #EEF1F6;margin-top:9px;padding-top:9px">'
    +'<button type="button" id="chown-cxl"'+(why?' disabled':'')+' onclick="chOwnPopClose();chCxlOpen(\''+a+'\',\''+d+'\')" style="width:100%;height:34px;border-radius:17px;font:700 12px inherit;font-family:inherit;'
      +(why?'border:1px solid #E3E7EF;background:#F6F8FB;color:#9AA1AE;cursor:not-allowed':'border:1px solid #A8362B;background:#fff;color:#A8362B;cursor:pointer')+'">✕ ยกเลิกเรือเช่าวันที่ '+chCapE(chCapD(ds))+'</button>'
    +(why?'<div style="font-size:11px;line-height:1.5;color:#6B7385;margin-top:6px">'+chCapE(why)+'</div>':'')
    +(!chOwnCanStatus()?'':'<a href="javascript:void(0)" onclick="chOwnGoStatus(\''+a+'\')" style="display:block;text-align:center;margin-top:8px;font-size:11.5px;color:#185FA5;font-weight:600;text-decoration:none">ดูในหน้า Boat Status ›</a>')+'</div>';
}
function chOwnCanStatus(){ var el=document.querySelector('.nav-item[data-view="fl-boatstatus"]'); return !!el && el.style.display!=='none' && typeof boatSwGo==='function'; }   /* ไม่มีสิทธิ์หน้า Boat Status = ไม่มีลิงก์ (แบบเดียวกับ §boatSw) */
function chOwnGoStatus(boatId){
  chOwnPopClose();
  if(!chOwnCanStatus()) return;
  if(typeof selBoatId!=='undefined') selBoatId=boatId;
  boatSwGo('fl-boatstatus');
  if(typeof selectBoat==='function') selectBoat(boatId);
}
/* §bopCxlRc (2026-12-30) · owner: "ให้เป็นคลิกขวาได้ไหม" · คลิกขวาที่ใบ = กล่องเดียวกัน · คลิกซ้ายที่ใบไม่เปิดอะไร (กันกดพลาดตอนลาก) · กด ✓ / ! ยังเปิดได้ (จอสัมผัสไม่มีคลิกขวา) */
function chOwnChipPop(el){ var m=el.querySelector('.ow[role=button]'); if(m) chOwnDragPop(m); }
function chOwnMark(boatId, logId, pending){
  var b=(typeof getBoat==='function')?getBoat(boatId):null; if(!b) return;
  var e=(b.log||[]).find(function(x){ return x && x.id===logId; }); if(!e) return;
  chOwnPopClose();
  if(chOwnPending(e)===!!pending) return;
  var note=chOwnNote(e.note, !!pending);
  var done=function(){ e.note=note||null; if(typeof flAudMark==='function') flAudMark([e.id],'u'); if(typeof renderBoats==='function') renderBoats();
    var op=document.getElementById('view-operation'); if(op && op.classList.contains('active') && typeof renderOp==='function') renderOp();   /* §bopRent */ };
  var O=window.laOps;
  if(!(O && O.enabled && O.enabled())){ done(); if(typeof save==='function') save('config'); return; }
  var path='/v1/boats/'+encodeURIComponent(boatId)+'/status-log/'+encodeURIComponent(logId);
  O.anyway(function(extra){
    return O.queue(function(){ return O.patch(path, Object.assign({ from_date:e.from, to_date:e.to, note:note||null }, extra||{})); });
  }, { charter_overlap:{ flag:'overlap_anyway' }, open_work:{ flag:'plan_ahead' } }, {}).then(function(){
    done(); if(O.wrote) O.wrote('boat');
  }).catch(function(err){ if(err && err.declined) return; O.fail('Could not save the charter period', err); });
}

/* ══ §chOwnOp (2026-11-29) · owner: "ในหน้า boat operation ขึ้นกรอบของวันนั้นๆเพื่อช่วยเตือนด้วยได้ไหม ว่าเรือยังไม่ได้จอง"
   หน้า Boat Operation · วันที่มีเรือเช่าที่ยังไม่จองกับเจ้าของ (ช่วงเช่าที่ติด CH_OWN_TAG คลุมวันนั้น) ได้กรอบเหลืองเส้นประ
     · หัววันที่ในตาราง + จุดสี · ปฏิทินเล็กทางขวา
     · ช่องเส้นทางที่วางเรือลำนั้นไว้ · ช่อง "เรือว่าง · ยังไม่จัด" ที่มีเรือลำนั้น
     · ชิปเรือในรายการ Available ของวันที่เลือก · คำอธิบายสีในแถบ legend
   ทำหลังวาดเสร็จ (renderOp เรียก chOwnOpMark) · ไม่แตะตัวคำนวณของตารางเลย · ชี้ค้างดูชื่อเรือได้ทุกจุด */
function chOwnBoatsOn(ds){
  var pier=(typeof _bop2!=='undefined'&&_bop2&&_bop2.pier)||'all';
  return (typeof BOATS!=='undefined'&&Array.isArray(BOATS)?BOATS:[]).filter(function(b){
    if(!b || b.retired || b.ownership!=='charter' || !Array.isArray(b.log)) return false;
    if(!b.log.some(function(e){ return e && e.from && e.from<=ds && (!e.to || e.to>=ds) && chOwnPending(e); })) return false;
    if(pier==='all') return true;
    var p=''; try{ p=(typeof getBoatCurrentPier==='function')?getBoatCurrentPier(b,ds):b.pier; }catch(_){ p=b.pier; }
    return p===pier;
  });
}
function chOwnOpCss(){
  if(document.getElementById('chown-op-css')) return;
  var s=document.createElement('style'); s.id='chown-op-css';
  s.textContent='.chown-op{position:relative;outline:2px dashed '+CH_OWN_AMB.bd+' !important;outline-offset:-2px}'
    +'.chown-op-b{position:absolute;bottom:-5px;left:-4px;min-width:10px;height:10px;box-sizing:border-box;font-size:8px;font-weight:800;background:'+CH_OWN_AMB.bd+';color:#fff;border:1.5px solid #fff;border-radius:6px;padding:0 2px;line-height:7px;text-align:center;white-space:nowrap;pointer-events:none;z-index:2}'
    +'.bo-day-h.chown-op{border-radius:10px;background:'+CH_OWN_AMB.bg+'}'
    +'.chown-op-cal{outline:1.5px dashed '+CH_OWN_AMB.bd+';outline-offset:-1px;border-radius:50%}';
  document.head.appendChild(s);
}
function chOwnOpMark(host){
  host=host||document.getElementById('bop2-host'); if(!host) return;
  var memo={}, on=function(ds){ return memo[ds]||(memo[ds]=chOwnBoatsOn(ds)); };
  var dateOf=function(el,attr){ var m=/'(\d{4}-\d{2}-\d{2})'/.exec(el.getAttribute(attr)||''); return m?m[1]:''; };
  var tip=function(list){ return 'เรือเช่ายังไม่จองกับเจ้าของ: '+list.map(function(b){ return b.name||b.id; }).join(', '); };
  var mark=function(el, list, badge){
    el.classList.add('chown-op');
    el.title=(el.title?el.title+' · ':'')+tip(list);
    if(badge && !el.querySelector('.chown-op-b')) el.insertAdjacentHTML('beforeend','<span class="chown-op-b">'+(list.length>1?list.length:'')+'</span>');
  };
  var any=false;
  chOwnOpCss();
  /* หัววันที่ */
  host.querySelectorAll('.bo-day-h[onclick*="bop2SelectDate"]').forEach(function(h){
    var ds=dateOf(h,'onclick'); var L=ds?on(ds):[]; if(L.length){ any=true; mark(h,L,true); }
  });
  /* ช่องเส้นทาง · เฉพาะลำที่วางบนเส้นทางนั้นจริง */
  host.querySelectorAll('.bop2-cell-day[data-route][data-date]').forEach(function(c){
    var ds=c.getAttribute('data-date'), L=on(ds); if(!L.length) return;
    var bs=[]; try{ bs=(bop2BoatsOnRouteDate(c.getAttribute('data-route'), ds)||[]).map(function(x){ return x&&x.boat&&x.boat.id; }); }catch(_){}
    var hit=L.filter(function(b){ return bs.indexOf(b.id)>=0; }); if(hit.length) mark(c,hit,true);
  });
  /* แถวเรือว่าง · ยังไม่จัด */
  host.querySelectorAll('[data-bopfree][data-date]').forEach(function(c){
    var ds=c.getAttribute('data-date'), L=on(ds); if(!L.length) return;
    var names=String(c.getAttribute('data-names')||'').split('|');
    var hit=L.filter(function(b){ return names.indexOf(b.name||b.id)>=0; }); if(hit.length) mark(c,hit,true);
  });
  /* ปฏิทินเล็กทางขวา */
  host.querySelectorAll('[onclick^="_bop2.selDate="]').forEach(function(c){
    var ds=dateOf(c,'onclick'); var L=ds?on(ds):[]; if(L.length){ c.classList.add('chown-op-cal'); c.title=tip(L); }
  });
  /* ชิปเรือใน Available ของวันที่เลือก */
  var sel=(typeof _bop2!=='undefined'&&_bop2&&_bop2.selDate)||'';
  var Ls=sel?on(sel):[];
  if(Ls.length) host.querySelectorAll('span').forEach(function(sp){
    if(sp.children.length!==1 || !/ · \d+$/.test(sp.textContent||'')) return;
    var nm=(sp.textContent||'').replace(/ · \d+$/,'');
    var b=Ls.find(function(x){ return (x.name||x.id)===nm; }); if(!b) return;
    sp.style.background=CH_OWN_AMB.bg; sp.style.border='1px dashed '+CH_OWN_AMB.bd; sp.title=tip([b]);
  });
  /* คำอธิบายสี */
  if(any){
    var lg=host.querySelector('.bo-legend-chip'); 
    if(lg && !host.querySelector('.chown-op-lg')) lg.parentElement.insertAdjacentHTML('beforeend','<span class="bo-legend-chip chown-op-lg" style="color:'+CH_OWN_AMB.tx+'"><span class="box" style="background:'+CH_OWN_AMB.bg+';border:1.5px dashed '+CH_OWN_AMB.bd+'"></span>เรือเช่ายังไม่จองเจ้าของ</span>');
  }
}

/* ══ §bopRent (2026-12-22) · owner (ภาพกระดานลากจัดเรือ): "อันไหนเป็น เรือเช่า ใส่สีกรอบแยกให้ด้วย และทำสัญลักษณ์ ให้รู้ว่าอันนี้จองแล้ว กับยังไม่จอง"
   ใบเรือเช่าทุกใบ = กรอบสีบานเย็น (สีเดียวกับป้ายเรือเช่าที่อื่น)
     จองกับเจ้าของแล้ว = กรอบทึบ + วงกลมเขียว ✓ · ยังไม่จอง (หมายเหตุมี CH_OWN_TAG) = กรอบประ พื้นชมพู + วงกลมชมพู !
     ไม่มีช่วงเช่าคลุมวันนั้น = กรอบอย่างเดียว ไม่เดาสถานะ
   กดสัญลักษณ์ = กล่องเดิมของหน้า Boat Status (chOwnPop) สลับสถานะได้เลย · วันผ่านมาแล้วกดไม่ได้ */
function chOwnDrag(b, ds, past){
  if(!b || b.ownership!=='charter') return null;
  var e=(typeof getStoredStatus==='function')?getStoredStatus(b,ds):null;
  if(!e || !e.id || !e.from || e.s!=='available') return { cls:' rent', mark:'', tip:' · เรือเช่า · วันนี้ไม่มีช่วงเช่าในระบบ' };
  var pend=chOwnPending(e), txt=pend?'ยังไม่ได้จองกับเจ้าของเรือ':'จองกับเจ้าของเรือแล้ว';
  return { cls:' rent'+(pend?' rent-no':''), tip:' · เรือเช่า · '+txt+(past?'':' · คลิกขวาเพื่อเปลี่ยน / ยกเลิกเรือเช่า'),
    at:past?'':' oncontextmenu="event.preventDefault();chOwnChipPop(this)"',   /* §bopCxl · §bopCxlRc คลิกขวา */
    mark:'<span class="ow '+(pend?'no':'ok')+'"'+(past?'':' role="button" draggable="false" data-b="'+chCapE(b.id)+'" data-l="'+chCapE(e.id)+'" data-day="'+chCapE(ds)+'" onclick="event.stopPropagation();chOwnDragPop(this)"')
      +' title="'+txt+(past?'':' · กดเพื่อเปลี่ยน')+'">'+(pend?'!':'✓')+'</span>' };
}
function chOwnDragPop(el){
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')) return;
  chOwnPop(el.getAttribute('data-b'), el.getAttribute('data-l'), el.getAttribute('data-day'), el, true);
}
function chOwnDragLegend(){
  return '<span class="rlg"><span><i class="bx"></i>เรือเช่า</span><span><i class="ow ok">✓</i>จองแล้ว</span><span><i class="ow no">!</i>ยังไม่จอง</span></span>';
}
function chOwnDragCSS(H){   /* ไม่ทับสีตอนลาก (.over) และตอนรอบันทึก (.pend) */
  var C='#view-operation '+H, A=CH_OWN_AMB;
  return C+' .ch.rent.rent.rent:not(.pend){border:1.5px solid '+A.bd+'}'
    +C+' .ch.rent-no.rent-no.rent-no:not(.pend){border-style:dashed}'
    +C+' .ch.rent-no:not(.pend):not(.over){background:'+A.bg+'}'
    +H+' .ow{flex:none;width:14px;height:14px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:9.5px;font-weight:800;font-style:normal;line-height:1;color:#fff}'
    +H+' .ow.ok{background:#0F6E56}'+H+' .ow.no{background:'+A.bd+'}'
    +H+' .ch .ow{position:absolute;top:-6px;right:-5px;z-index:3;width:16px;height:16px;box-sizing:border-box;border:1.5px solid #fff}'   /* เกาะมุมใบ ไม่กินที่ชื่อเรือ */
    +H+' .ow[role=button]{cursor:pointer}'+H+' .ow[role=button]:hover{box-shadow:0 0 0 3px rgba(0,188,223,.35)}'
    +C+' .hd .lb{flex-direction:column;align-items:flex-start;justify-content:center;gap:7px}'
    +H+' .rlg{display:inline-flex;align-items:center;gap:9px;font-size:10.5px;font-weight:600;letter-spacing:0;color:#3E4658;white-space:nowrap}'
    +H+' .rlg>span{display:inline-flex;align-items:center;gap:4px}'
    +H+' .rlg .bx{width:18px;height:12px;border-radius:4px;border:1.5px solid '+A.bd+';background:#fff}';
}

/* ══ §chCxl (2026-12-11) · ปุ่ม "ยกเลิกเรือเช่า" ในหน้า Boat Status ═══════════════════════════════
   owner: "เพิ่มอันนี้ กรณียกเลิกเรือ น่าจะปุ่มยกเลิกเรือเช่าเลยดีไหม"
   เดิมพนักงานยกเลิกเรือเช่ารายวันด้วย Change status → Unavailable → อื่นๆ → พิมพ์ "CXL" ในหมายเหตุ
   (BMP มีแถวแบบนี้ ~17 แถวตั้งแต่ ต.ค.) · วันยกเลิกจึงขึ้นสีแดงเหมือนเรือเสีย และนับเป็น "unavail"
   ปุ่มนี้: เลือกวัน + เหตุผล → แถว "เช่า" (available) ของวันนั้นกลายเป็น Unavailable · อื่นๆ
   หมายเหตุขึ้นต้นด้วย "ยกเลิกเรือเช่า" · ไม่เพิ่มช่องใหม่ใน backend (แบบเดียวกับ §chOwn)
   แถวเช่าที่คร่อมเกินช่วง ถูกตัดให้เหลือเฉพาะวันที่ยกเลิก แล้วสร้างแถวเช่าส่วนที่เหลือคืนให้
   ปฏิทิน/ประวัติแสดงวันยกเลิกเป็นสีเทา "ยกเลิกเช่า" (แถว CXL เก่าก็อ่านได้)
   ที่นั่ง: วันยกเลิก = ไม่พร้อมใช้ → ออกจากที่นั่งขายเหมือนเดิม
   ค่าเช่า: เรือเช่ารายวันคิดค่าเช่าเฉพาะวันที่ถูกจัดลงทริป · เรือที่ยังถูกจัดลงทริปในวันนั้น ยกเลิกไม่ได้
   (ต้องเอาออกจากทริปที่ Boat Operation ก่อน · server เช็คใน ops/22-ops-fleet-boats.js) */
var CH_CXL_TAG = 'ยกเลิกเรือเช่า';
var CH_CXL_RE = /^\s*(ยกเลิกเรือเช่า|ยกเลิกเช่า|CXL|CLX)/i;
var CH_CXL_REASONS = ['ลูกค้าไม่ถึง / ไม่เต็มลำ','มีเรือพอแล้ว','ลูกค้ายกเลิก','อากาศ / คลื่นลม','เจ้าของเรือยกเลิก','อื่นๆ'];
var CH_CXL_COL = { bg:'#D9DCE3', bgF:'#ECEEF2', tx:'#3E4658', bd:'#9AA1AE', chip:'#E6E8EE' };
var CH_CXL_LOC = { tublamu:['Phang Nga','Tub Lamu Pier'], panwa:['Phuket','Visit Panwa Pier'], ranong:['Ranong','Grand Andaman Pier'] };
function chCxlIs(e){ return !!(e && e.s==='unavailable' && CH_CXL_RE.test(String(e.note||''))); }
function chCxlWhy(e){ return String((e&&e.note)||'').replace(CH_CXL_RE,'').replace(/^\s*[·:\-–]\s*/,'').trim(); }
function chCxlAdd(ds,n){ var d=new Date(ds+'T00:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
/* แถวเช่า (available) ที่คร่อมช่วงที่จะยกเลิก */
function chCxlRows(b, from, to){
  return ((b&&b.log)||[]).filter(function(e){ return e && e.id && e.from && e.s==='available' && e.from<=to && (!e.to || e.to>=from); })
    .sort(function(a,z){ return String(a.from).localeCompare(String(z.from)); });
}
/* วันที่เช่าไว้ที่ใกล้วันนี้ที่สุด (ตั้งค่าเริ่มของกล่อง) */
function chCxlNextDay(b){
  var now=chCapToday();
  var L=((b&&b.log)||[]).filter(function(e){ return e && e.s==='available' && e.from && (!e.to || e.to>=now); })
    .sort(function(a,z){ return String(a.from).localeCompare(String(z.from)); });
  if(!L.length) return now;
  return L[0].from>now ? L[0].from : now;
}
function chCxlNote(reason, note){ return CH_CXL_TAG+(reason&&reason!=='อื่นๆ'?' · '+reason:'')+(note?' · '+note:''); }
/* แผนการเขียน · patch = แถวเดิมกลายเป็นวันยกเลิก · post = ส่วนเช่าที่เหลือก่อน/หลังช่วง */
function chCxlPlan(b, from, to, reason, note){
  var ops=[], cut=[], txt=chCxlNote(reason, note);
  var dl=CH_CXL_LOC[b.pier]||CH_CXL_LOC.tublamu;
  chCxlRows(b, from, to).forEach(function(e){
    var s=e.from<from?from:e.from, t=(!e.to||e.to>to)?to:e.to;
    var loc={ loc:e.loc||null, province:e.province||dl[0], loc_type:e.locType||e.loc_type||dl[1], detail:e.detail||null };
    if(!loc.loc) loc.loc=(typeof fmtLoc==='function')?fmtLoc(loc.province,loc.loc_type,loc.detail):loc.loc_type;
    ops.push({ op:'patch', id:e.id, body:Object.assign({ status:'unavailable', from_date:s, to_date:t, reason:'other', note:txt }, loc) });
    if(e.from<s) ops.push({ op:'post', body:Object.assign({ status:'available', from_date:e.from, to_date:chCxlAdd(s,-1), reason:null, note:e.note||null }, loc) });
    if(!e.to || e.to>t) ops.push({ op:'post', body:Object.assign({ status:'available', from_date:chCxlAdd(t,1), to_date:e.to||null, reason:null, note:e.note||null }, loc) });
    cut.push({ from:s, to:t, was:e.note||'' });
  });
  return { ops:ops, cut:cut, note:txt };
}
function chCxlD(ds){ return (typeof chCapD==='function')?chCapD(ds):ds; }
function chCxlRange(f,t){ return f===t?chCxlD(f):(chCxlD(f)+' – '+chCxlD(t)); }

function chCxlOpen(boatId, ds, dsTo){
  var b=(typeof getBoat==='function')?getBoat(boatId):null; if(!b) return;
  if(b.ownership!=='charter'){ alert('ปุ่มนี้ใช้กับเรือเช่าเท่านั้น'); return; }
  var E=chCapE, day=ds||chCxlNextDay(b);
  var old=document.getElementById('ch-cxl-ov'); if(old) old.remove();
  var ov=document.createElement('div');
  ov.id='ch-cxl-ov'; ov.setAttribute('data-boat',b.id);
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(0,15,76,.38);display:flex;align-items:center;justify-content:center;padding:16px;font-family:Inter,"IBM Plex Sans Thai",sans-serif';
  ov.onclick=function(e){ if(e.target===ov) ov.remove(); };
  var inp='display:block;width:100%;box-sizing:border-box;margin-top:4px;height:38px;padding:0 10px;border:1px solid #D5DAE3;border-radius:9px;font:500 13px inherit;font-family:inherit;color:#0F1B3D;background:#fff';
  var lb='font-size:11.5px;font-weight:600;color:#3E4658';
  ov.innerHTML='<div style="background:#fff;border-radius:14px;width:min(520px,100%);max-height:92vh;overflow:auto;box-shadow:0 18px 50px rgba(0,15,76,.25)">'
    +'<div style="padding:18px 20px 12px;border-bottom:1px solid #EEF1F6;display:flex;align-items:flex-start;gap:10px"><div style="flex:1">'
      +'<div style="font-size:11.5px;color:#8A93A6;font-weight:600">ยกเลิกเรือเช่า</div>'
      +'<div style="font-size:19px;font-weight:700;color:#000F4C;margin-top:3px">'+E(b.name)+' <span style="font-size:12px;font-weight:500;color:#6B7385">'+E(b.type||'')+(b.cap?' · '+b.cap+' PAX':'')+'</span></div>'
      +'<div style="width:28px;height:3px;background:#00BCDF;border-radius:2px;margin-top:8px"></div></div>'
      +'<button type="button" onclick="document.getElementById(\'ch-cxl-ov\').remove()" style="border:1px solid #E3E7EF;background:#fff;border-radius:50%;width:32px;height:32px;font-size:16px;cursor:pointer;color:#3E4658">×</button>'
    +'</div>'
    +'<div style="padding:14px 20px 4px;display:grid;grid-template-columns:1fr 1fr;gap:10px">'
      +'<div><label style="'+lb+'">ตั้งแต่วันที่</label><input id="chx-from" type="date" value="'+E(day)+'" style="'+inp+'"></div>'
      +'<div><label style="'+lb+'">ถึงวันที่</label><input id="chx-to" type="date" value="'+E(dsTo&&dsTo>=day?dsTo:day)+'" style="'+inp+'"></div>'
    +'</div>'
    +'<div id="chx-days" style="margin:8px 20px 0"></div>'
    +'<div style="padding:12px 20px 0"><div style="'+lb+'">เหตุผล</div><div id="chx-why" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">'
      +CH_CXL_REASONS.map(function(r,i){ return '<button type="button" data-r="'+E(r)+'" onclick="chCxlPick(this)" style="height:30px;padding:0 12px;border-radius:15px;border:1px solid '+(i===0?'#000F4C':'#D5DAE3')+';background:'+(i===0?'#000F4C':'#fff')+';color:'+(i===0?'#fff':'#3E4658')+';font:600 12px inherit;font-family:inherit;cursor:pointer">'+E(r)+'</button>'; }).join('')
    +'</div></div>'
    +'<div style="padding:12px 20px 0"><label style="'+lb+'">หมายเหตุ <span style="font-weight:500;color:#8A93A6">(ถ้ามี)</span></label><input id="chx-note" type="text" placeholder="เช่น Tratato ยกเลิกกลัวฝน" style="'+inp+'"></div>'
    +'<div style="margin:12px 20px 0;padding:9px 12px;border-radius:9px;background:#F6F8FB;font-size:11.5px;color:#3E4658;line-height:1.6">'
      +'วันที่ยกเลิก: เรือออกจากที่นั่งขาย · ขึ้นสีเทา <b>ยกเลิกเช่า</b> ในปฏิทิน · ไม่คิดค่าเช่ารายวันใน Trip P&amp;L<br>'
      +'<span style="color:#6B7385">ถ้าเรือยังถูกจัดลงทริปวันนั้น ต้องเอาออกที่ Boat Operation ก่อน</span></div>'
    +'<div id="chx-msg" style="display:none;margin:10px 20px 0;padding:8px 12px;border-radius:8px;background:#FBE3E0;color:#8E2019;font-size:12px;line-height:1.55"></div>'
    +'<div style="display:flex;justify-content:flex-end;gap:8px;padding:14px 20px 18px">'
      +'<button type="button" onclick="document.getElementById(\'ch-cxl-ov\').remove()" style="height:36px;padding:0 16px;border-radius:18px;border:1px solid #CFCFC8;background:#fff;color:#0F1B3D;font:600 12px inherit;font-family:inherit;cursor:pointer">ปิด</button>'
      +'<button type="button" id="chx-go" onclick="chCxlGo()" style="height:36px;padding:0 18px;border-radius:18px;border:1px solid #3E4658;background:#3E4658;color:#fff;font:600 12px inherit;font-family:inherit;cursor:pointer">ยกเลิกเรือเช่า</button>'
    +'</div></div>';
  document.body.appendChild(ov);
  var f=document.getElementById('chx-from'), t=document.getElementById('chx-to');
  f.onchange=function(){ if(!t.value||t.value<f.value) t.value=f.value; chCxlPreview(); };
  t.onchange=function(){ if(t.value<f.value) f.value=t.value; chCxlPreview(); };
  chCxlPreview();
}
function chCxlPick(btn){
  [].slice.call(document.querySelectorAll('#chx-why button')).forEach(function(x){ var on=x===btn; x.style.background=on?'#000F4C':'#fff'; x.style.color=on?'#fff':'#3E4658'; x.style.borderColor=on?'#000F4C':'#D5DAE3'; x.removeAttribute('data-on'); });
  btn.setAttribute('data-on','1');
}
function chCxlReason(){ var on=document.querySelector('#chx-why button[data-on]')||document.querySelector('#chx-why button'); return on?on.getAttribute('data-r'):''; }
/* รายการวันที่เช่าไว้ในช่วงที่เลือก · บอกก่อนกดว่าจะยกเลิกวันไหนบ้าง */
function chCxlPreview(){
  var ov=document.getElementById('ch-cxl-ov'); if(!ov) return;
  var b=getBoat(ov.getAttribute('data-boat')), host=document.getElementById('chx-days'), go=document.getElementById('chx-go');
  var from=document.getElementById('chx-from').value, to=document.getElementById('chx-to').value;
  var P=(from&&to)?chCxlPlan(b, from, to, '', ''):{cut:[]};
  if(go) go.disabled=!P.cut.length, go.style.opacity=P.cut.length?'1':'.45';
  if(!P.cut.length){
    host.innerHTML='<div style="padding:9px 12px;border-radius:9px;border:1px dashed #D5DAE3;font-size:12px;color:#6B7385">ช่วงนี้ไม่มีวันที่เช่าไว้ · ไม่มีอะไรต้องยกเลิก</div>';
    return;
  }
  host.innerHTML='<div style="border:1px solid #E3E7EF;border-radius:10px;overflow:hidden">'
    +'<div style="padding:7px 12px;background:#F6F8FB;font-size:11.5px;font-weight:600;color:#000F4C">วันที่เช่าไว้ ที่จะยกเลิก</div>'
    +P.cut.map(function(c){
      var own=/ยังไม่จองเจ้าของ/.test(c.was), w=chOwnStrip(c.was);
      return '<div style="display:flex;align-items:center;gap:8px;padding:7px 12px;border-top:1px solid #EEF1F6;font-size:12.5px">'
        +'<b style="font-family:\'DM Mono\',monospace;font-weight:600;color:#0F1B3D;white-space:nowrap">'+chCapE(chCxlRange(c.from,c.to))+'</b>'
        +(own?'<span style="font-size:10.5px;font-weight:600;color:'+CH_OWN_AMB.tx+';background:'+CH_OWN_AMB.bg+';border:1px dashed '+CH_OWN_AMB.bd+';border-radius:5px;padding:1px 6px;white-space:nowrap">ยังไม่จองเจ้าของ</span>':'')
        +'<span style="color:#6B7385;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+chCapE(w)+'</span></div>';
    }).join('')
    +'</div>';
}
function chCxlGo(){
  var ov=document.getElementById('ch-cxl-ov'); if(!ov) return;
  var boatId=ov.getAttribute('data-boat');
  var from=document.getElementById('chx-from').value, to=document.getElementById('chx-to').value;
  if(!from||!to){ alert('กรุณาระบุวันที่'); return; }
  var reason=chCxlReason(), note=(document.getElementById('chx-note').value||'').trim();
  if(reason==='อื่นๆ' && !note){ alert('เลือก "อื่นๆ" ใส่หมายเหตุด้วยครับ'); return; }
  var btn=document.getElementById('chx-go'); if(btn){ btn.disabled=true; btn.textContent='กำลังบันทึก…'; }
  var msg=document.getElementById('chx-msg');
  return Promise.resolve(chCxlRun(boatId, from, to, reason, note)).then(function(r){
    if(r && r.ok){ ov.remove();
      var op=document.getElementById('view-operation'); if(op && op.classList.contains('active') && typeof renderOp==='function') renderOp();   /* §bopCxl */
      return r; }
    if(msg){ msg.style.display='block'; msg.innerHTML=(r&&r.message)||'บันทึกไม่สำเร็จ'; }
    if(btn){ btn.disabled=false; btn.textContent='ยกเลิกเรือเช่า'; }
    return r;
  });
}
/* offline (ไม่มี operation-backend) · เขียนลง b.log ในเครื่อง · ทาง server = wrap ใน ops/22-ops-fleet-boats.js */
function chCxlRun(boatId, from, to, reason, note){
  var b=getBoat(boatId); if(!b) return { ok:false, message:'ไม่พบเรือ' };
  var P=chCxlPlan(b, from, to, reason, note);
  if(!P.cut.length) return { ok:false, message:'ช่วงนี้ไม่มีวันที่เช่าไว้' };
  P.ops.forEach(function(o,i){
    var x={ s:o.body.status, from:o.body.from_date, to:o.body.to_date, loc:o.body.loc, province:o.body.province, locType:o.body.loc_type, detail:o.body.detail, note:o.body.note||'', reason:o.body.reason||'' };
    if(o.op==='patch'){ var e=b.log.find(function(z){ return z.id===o.id; }); if(e) Object.assign(e,x); }
    else b.log.push(Object.assign({ id:'sl'+Date.now()+i }, x));
  });
  if(typeof save==='function') save('config');
  try{ if(typeof renderBoats==='function') renderBoats(); }catch(_){}
  return { ok:true, cut:P.cut.length };
}

/* §chCxl2 (2026-12-11) · owner ส่งรูปหน้าต่าง "แก้ไข Status — BMP" แล้วถาม "ควรอยู่ในหน้านี้ไหม"
   พนักงานคลิกวันในปฏิทินแล้วเจอหน้าต่างนี้ก่อน · เรือเช่ามีปุ่ม "✕ ยกเลิกเรือเช่าวันนี้" ซ้ายล่าง
   กดแล้วปิดหน้าต่างนี้ เปิดกล่องยกเลิกเรือเช่าด้วยวันที่ที่อยู่ในฟอร์ม (ทางเดียวกับปุ่มบนหัวเรือ) */
function chCxlStatusSync(){
  var btn=document.getElementById('fm-st-cxl'); if(!btn) return;
  var b=(typeof getBoat==='function'&&typeof selBoatId!=='undefined')?getBoat(selBoatId):null;
  btn.style.display=(b&&b.ownership==='charter'&&!b.retired)?'':'none';
}
function chCxlFromStatus(){
  var b=(typeof getBoat==='function'&&typeof selBoatId!=='undefined')?getBoat(selBoatId):null; if(!b) return;
  var f=(document.getElementById('fm-st-from')||{}).value||'', t=(document.getElementById('fm-st-to')||{}).value||f;
  if(typeof closeModal==='function') closeModal('status-modal');
  chCxlOpen(b.id, f||undefined, t||undefined);
}
