/* §lkExp16 (2026-12-28) · owner "วันปลดล็อกให้ขึ้น default เป็นก่อนวันเดินทาง เวลา 16.00 · user เปลี่ยนได้"
   ล็อกใหม่แบบรายวัน · หมดอายุ = วันก่อนเดินทาง 16:00 (เวลาไทย) และตามวันเดินทางไปจนกว่าคนจะแก้ช่องหมดอายุเอง (expiryAuto)
   ถ้า 16:00 ของวันก่อนเดินทางผ่านไปแล้ว ปล่อยว่างไว้ · เติมไปล็อกก็หมดอายุทันทีและกดสร้างไม่ได้
   แก้ล็อกเดิม (EditOpen) ไม่แตะ */
const LOCK_EXP_TIME = '16:00';
function bookingV2LockExpDefault(date){
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||''));
  if(!m) return { expiry:'', expiryTime:'', passed:false };
  const day = new Date(Date.UTC(+m[1], +m[2]-1, +m[3]-1)).toISOString().slice(0,10);
  if(Date.now() >= Date.parse(day+'T'+LOCK_EXP_TIME+':00+07:00')) return { expiry:'', expiryTime:'', passed:true };
  return { expiry:day, expiryTime:LOCK_EXP_TIME, passed:false };
}
/* เปิดฟอร์มล็อกใหม่ · ค่าปล่อยคืนกลับเป็นค่าเริ่มต้นเสมอ ไม่ค้างจากล็อกก่อนหน้าหรือจากใบที่เพิ่งเปิดแก้ */
function bookingV2LockExpFresh(f){
  const d = bookingV2LockExpDefault(f.date);
  return { ...f, expiry:d.expiry, expiryTime:d.expiryTime, expiryAuto:true, releaseDaysBefore:'1', releaseTime:LOCK_EXP_TIME };
}
function bookingV2LockExpNote(f){
  return (f.expiryAuto && bookingV2LockExpDefault(f.date).passed) ? 'เลย '+LOCK_EXP_TIME+' ของวันก่อนเดินทางแล้ว · ใส่เวลาปล่อยเอง' : '';
}
/* เปลี่ยนวันเดินทาง · แก้เฉพาะช่องหมดอายุ ไม่วาดฟอร์มใหม่ (คนอาจกำลังพิมพ์วันที่อยู่) */
function bookingV2LockExpFollow(){
  const f = _bkV2LockForm; if(!f.expiryAuto) return;
  const d = bookingV2LockExpDefault(f.date);
  f.expiry = d.expiry; f.expiryTime = d.expiryTime;
  const set = (id,k,v)=>{ const el=document.getElementById(id); if(el) el[k]=v; };
  set('bkv2-lk-exp','value',d.expiry); set('bkv2-lk-expt','value',d.expiryTime); set('bkv2-lk-expn','textContent',bookingV2LockExpNote(f));
}
