/* ══ §btBoatPick (2026-10-13) · เลือกเรือได้จากหน้า By trip date โดยไม่ต้องเปิดโหมดเรือ ══════
   ที่มา · owner "สามารถให้เลือกเรือในหน้า By trip date ได้โดยไม่ต้องเปิดโหมดเรือแล้วได้ไหม"
   ช่อง Boat ของแถวกลายเป็นปุ่ม · กดแล้วเปิดตัวเลือกเรือตัวเดียวกับโหมดเรือ (bookingV2BoatPicker)
   บันทึกผ่าน bookingV2AssignBoat ตัวเดิม · ด่าน cap / เรือเหมาลำ / บุคกิ้งแยกลำ ทำงานเหมือนเดิมทุกอย่าง
   ไม่เปิดให้กด: ไม่มีสิทธิ์แก้ใบจอง · ใบยกเลิก · แถวพักค้างเกาะ (§chBoatOff · เหมาลำกดได้แล้วทั้งมีและไม่มีเรือ)
   §bpk2 · Upgrade / แยกลงหลายลำ อยู่ท้ายตัวเลือกเรือแล้ว · ติ๊กหลายแถวแล้วจัดทีเดียวยังอยู่ในโหมดเรือ */
function bookingV2BoatPickWrap(bk, rid, a, r, has, inner){
  try{
    if(!bk || !r || r.cxl || r.ovnHoldRow) return inner;   /* §bpk2 · แถวแยกลงหลายลำก็กดได้แล้ว (ในตัวเลือกมีปุ่มแก้การแยก) */
    /* §chB2cPick (2026-12-05) · owner "เคสเหมาลำที่มาจาก B2C ต้องเปิด Boat จะสามารถเลือกเรือได้ · ขอให้เลือกได้เหมือนเคสอื่น"
       ใบเหมาลำจาก B2C เข้ามาโดยยังไม่มีเรือ (ops เลือกเรือในแอป) · ช่องนี้เคยปิดให้กดทุกใบเหมาลำ จึงต้องเปิดโหมด Boat ก่อน
       ตอนนี้ใบเหมาลำที่ยังไม่มีเรือกด + ได้เลย · เลือกแล้ว server ตั้งเป็นเรือเหมาของใบ (PATCH trip-ops → setCharterBoat)
       ใบเหมาลำที่มีเรือแล้วยังล็อกเหมือนเดิม (เปลี่ยนเรือเหมาที่ Edit booking) */
    /* §chBoatOff (2026-12-18) · owner "ทำไมถึงถอดเรือออกไม่ได้" (LOV-7492784 · Tadeo) · ใบเหมาลำที่มีเรือแล้วเคยล็อกไว้
       ให้ไปเปลี่ยนที่ Edit booking · แต่ใบ B2C ส่วน Trips แก้ไม่ได้ (แก้ที่ B2C) เลยไม่เหลือที่ไหนให้ถอด/เปลี่ยน
       ตอนนี้กดได้ทุกใบเหมาลำ · เลือกลำอื่น = เปลี่ยนเรือเหมา · ถอด = กลับเป็นเหมาลำที่ยังไม่มีเรือ (server ตรวจเหมือนฟอร์มจอง) */
    if(typeof acctCanEditBookings === 'function' && !acctCanEditBookings()) return inner;
    if(typeof bookingV2BoatPicker !== 'function') return inner;
    var q = function(v){ return String(v==null?'':v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/'/g,'&#39;').replace(/</g,'&lt;'); };
    var on = 'event.stopPropagation();bookingV2BoatPicker(this,\''+q(bk.id)+'\',\''+q(rid)+'\')';
    var sv = (typeof laOpsBoatSaving === 'function' && laOpsBoatSaving(bk.id, r.date || (typeof bookingV2Tab2ActiveDate==='function' ? bookingV2Tab2ActiveDate() : ''))) ? ' bsv' : '';   /* §boatNow */
    return has
      ? '<button type="button" class="t2-bpk'+sv+'" onclick="'+on+'" title="'+q(laT('กดเพื่อเปลี่ยนเรือ'))+'">'+inner+'</button>'
      : '<button type="button" class="t2-bpk add'+sv+'" onclick="'+on+'" title="'+q(laT('กดเพื่อเลือกเรือ'))+'" aria-label="'+q(laT('เลือกเรือ'))+'">+</button>'   /* §btBoatPick · owner "เลือกเรือ ให้เป็นปุ่ม + พอ" */;
  }catch(_){ return inner; }
}
