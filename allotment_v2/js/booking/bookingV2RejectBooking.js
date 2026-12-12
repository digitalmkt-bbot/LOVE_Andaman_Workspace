function bookingV2RejectBooking(id, opts){
  const sheet = !!(opts && opts.ok);   // §apprAsk · confirmed in the app's own sheet
  const b=(SB_BOOKINGS||[]).find(x=>x.id===id); if(!b) return;
  bookingV2EnsureApproval(b);
  const _rr=b.approval.reason||'';
  const by=sheet ? ((typeof _bkV2MeName==='function' && _bkV2MeName()) || 'approver') : prompt('ไม่อนุมัติบุคกิ้ง '+id+' ('+bookingV2PendLabel(_rr)+')\nชื่อผู้ไม่อนุมัติ:',''); if(by===null) return;
  if(!by.trim()){ alert('กรุณาใส่ชื่อผู้ไม่อนุมัติ'); return; }
  const note=sheet ? String(opts.note||'') : (prompt('เหตุผล (ไม่บังคับ):','')||'');
  b.approval.status='rejected'; b.approval.approvedBy=by.trim(); b.approval.approvedAt=new Date().toISOString(); b.approval.note=note.trim();
  b.status='rejected';
  if(typeof bookingV2AddHistory==='function') bookingV2AddHistory(b,'cancel','Over-capacity rejected by '+by.trim()+(note.trim()?(' · '+note.trim()):''),'Approval');
  if(sheet){ if(typeof bookingV2Render==='function') bookingV2Render(); setTimeout(acctPersistBookings, 60); }
  else { acctPersistBookings(); if(typeof bookingV2Render==='function') bookingV2Render(); }
  if(sheet && typeof bookingV2ApprToast==='function') return;   // §apprToast · the sheet shows its own slim notice
  if(typeof laSaveToast==='function') laSaveToast({kind:'error', title:'ไม่อนุมัติ (rejected)', id, status:'REJECTED', sub:'โดย '+by.trim()+(note.trim()?(' · '+note.trim()):'')});
}
