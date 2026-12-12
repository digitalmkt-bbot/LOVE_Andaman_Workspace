// FOC approve/reject
function bookingV2FocApprove(bookingId, opts){
  // §apprAsk (2026-12-12) · opts.ok = already confirmed in the app's own sheet (bookingV2ApprAsk): no browser confirm / prompt
  const sheet = !!(opts && opts.ok);
  const bk = SB_BOOKINGS.find(b => b.id === bookingId);
  if(!bk || !bk.focApproval) return;
  if(bk.focApproval.status !== 'pending'){ alert('FOC is not pending'); return; }
  // §focQuoteGuard · the server approves FOC only on pending_foc; a quote must be confirmed first
  if(bk.status !== 'pending_foc'){ alert('บุคกิ้งนี้ยังเป็น '+bk.status+' · กด Edit แล้วบันทึกเป็น Confirm ก่อน จากนั้นจึงอนุมัติ FOC ได้'); return; }
  // FOC reason is REQUIRED to approve — prompt for it if missing
  let reason = (bk.focApproval.reason||bk.focReason||'').trim();
  if(sheet){
    reason = String(opts.reason||reason||'').trim();
    if(!reason) return;
    if(!(bk.focApproval.reason||'').trim() && !(bk.focReason||'').trim()){ bk.focApproval.reason = reason; bk.focReason = reason; }
  } else if(!reason){
    reason = (prompt('FOC reason is required to approve.\nEnter a reason:', '')||'').trim();
    if(!reason){ alert('FOC reason is required — approval cancelled.'); return; }
    bk.focApproval.reason = reason;
    if(!bk.focReason) bk.focReason = reason;
  } else {
    if(!confirm(`Approve ${bk.focApproval.count} FOC pax for ${bk.id}?\n\nReason: ${reason}`)) return;
  }
  bk.focApproval.status = 'approved';
  bk.focApproval.approvedAt = new Date().toISOString();
  bk.focApproval.approvedBy = (typeof _bkV2MeName==='function' && _bkV2MeName()) || 'RM';
  bk.status = 'confirmed';
  bookingV2AddHistory(bk,'foc','FOC approved · '+bk.focApproval.count+' pax · booking confirmed','FOC');
  if(sheet){ bookingV2Render(); setTimeout(bookingV2PersistBookings, 60); }   // draw first: the save of the whole list is the slow part
  else { bookingV2PersistBookings(); bookingV2Render(); }
}
