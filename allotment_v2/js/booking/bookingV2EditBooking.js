function bookingV2EditBooking(bookingId){
  try{ _bkV2.editFromDoc = null; }catch(_){}   /* §dcEditBack · เปิดจากที่ไหนก็ตาม เริ่มจากไม่ได้มาจากหน้าตรวจเอกสาร (docCheckEditBk ตั้งธงเองหลังบรรทัดนี้) */
  const bk = SB_BOOKINGS.find(b => b.id === bookingId);
  if(!bk){ alert('Booking not found'); return; }
  if(bk.schemaVer !== 2){ alert('Legacy bookings cannot be edited · please cancel and recreate'); return; }
  if(['cancelled','completed','rejected'].includes(bk.status)){
    if(!confirm(`This booking is ${bk.status}. Edit anyway?`)) return;
    /* the person said OK here · the server's 409 booking_closed is not asked a second time */
    if(typeof window.laOpsEditAgreed === 'function') window.laOpsEditAgreed(bk.id, true);
  } else if(typeof window.laOpsEditAgreed === 'function') window.laOpsEditAgreed(bk.id, false);
  const _lk = bookingV2EditLockActive(bk);
  if(_lk && !confirm('⚠ '+_lk.by+' กำลังแก้ไข booking นี้อยู่ (เปิดเมื่อ ~'+_lk.mins+' นาทีที่แล้ว)\n\nถ้าแก้พร้อมกัน คนที่บันทึกทีหลังจะทับงานของอีกคน\n\nเปิดแก้ไขต่อหรือไม่?')) return;
  // Deep-clone bk into _bkV2.newBooking shape
  const clone = JSON.parse(JSON.stringify(bk));
  delete clone.editLock;
  (clone.trips||[]).forEach(t => { if(t && t.ovnOf==='boatback' && !t.ovnLeg) t.ovnBoatBack = 1; });   /* §ovnBoatBack3 · ธงจากคอลัมน์ → ช่องติ๊กในฟอร์ม */
  // Normalize arrays the relational backend drops when empty ([] → 0 child rows → key missing on
  // reload). Form renderers/calc read these without guards → "reading 'forEach'" crash on edit.
  ['addOns','passengers','adjustments','feeItems','altPickups'].forEach(k => { if(!Array.isArray(clone[k])) clone[k] = []; });
  // §b2cEdit · ใบจาก B2C ไม่มีและไม่ควรมี Rate Type · ยอดเงินคือของจริงจากต้นทาง
  //   ใส่เป็นราคาตายตัวเท่ากับยอดของ B2C เพื่อไม่ให้เครื่องคิดเรทคิดใหม่เป็น ฿0
  //   แล้วจำค่าตั้งต้นของช่องที่ B2C เป็นเจ้าของไว้ เทียบตอนบันทึกว่า ops แตะช่องไหนบ้าง
  if(bookingV2IsB2CBk(clone)){
    clone.priceMode = 'manual';
    clone.manualTotal = Number(clone.total || (clone.priceBreakdown && clone.priceBreakdown.total) || 0);
    clone._b2cSnap = bookingV2B2CSnap(clone);
  }
  /* §focType · ใบเก่าเก็บเหตุผลไว้ใน focApproval.reason อย่างเดียว → แยกกลับเป็นประเภท + หมายเหตุให้ฟอร์ม */
  { const fa = clone.focApproval || {}; const sp = focReasonSplit(clone.focType || fa.type || '', fa.reason || clone.focReason || ''); clone.focType = sp.type; clone.focReason = sp.note; }
  bookingV2RtKeepInit(clone, bk);   /* §rtKeep */
  _bkV2.newBooking = clone;
  _bkV2.editingId = bk.id;
  try{ _bkV2.editSnap = { id:bk.id, bk:JSON.parse(JSON.stringify(bk)) }; }catch(_){ _bkV2.editSnap = null; }   /* §nbDiff · ภาพก่อนแก้ ไว้เทียบว่าแก้อะไรไปบ้าง */
  _bkV2.detailId = null;
  /* §rtKeep · ยังไม่ได้แก้อะไรเลย ยอดก็ไม่เท่าที่บันทึกไว้แล้ว = ราคาในชุดถูกแก้หลังใบนี้บันทึก */
  if(clone._rtKeep){ try{
    const _q0 = bookingV2CalcQuote().grandTotal;
    if(Math.round(_q0) !== Math.round(clone._rtKeep.total)) clone._rtKeep.drift = { was:clone._rtKeep.total, now:_q0 };
  }catch(_){} }
  bookingV2SetEditLock(bk.id);   // stamp + sync so others see "being edited"
  bookingV2Render();
  try { document.querySelector('main')?.scrollTo({top:0,behavior:'instant'}); } catch(e){}
  window.scrollTo({top:0});
}
