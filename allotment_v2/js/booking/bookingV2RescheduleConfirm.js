function bookingV2RescheduleConfirm(bookingId){
  const from=(document.getElementById('bkr-from')||{}).value||'';
  const nd=(document.getElementById('bkr-newdate')||{}).value||'';
  const reason=((document.getElementById('bkr-reason')||{}).value||'').trim();
  const ct=(document.querySelector('input[name=bkr-charge]:checked')||{}).value||'none';
  const amt=(document.getElementById('bkr-amt')||{}).value||0;
  const collect=(document.querySelector('input[name=bkr-collect]:checked')||{}).value||'invoice';
  if(!nd){ alert('Please pick the new date'); return; }
  if(nd===from){ alert('New date is the same as the current date'); return; }
  if(!reason){ alert('Please enter a reschedule reason'); return; }
  if(ct==='partial' && !(Number(amt)>0)){ alert('Please enter the partial charge amount'); return; }
  const editPickup=!!(document.getElementById('bkr-editpickup')||{}).checked;
  const panel=document.getElementById('bkr-passengers'), move=panel?.move;
  if(move){
    if(move.busy) return;
    const bk=SB_BOOKINGS.find(b=>b.id===bookingId);
    if(move.blocked || !bk?.opsId || !window.laOps?.enabled() || typeof laOpsBookingAction!=='function'){
      alert('Check the active no-show and refresh the booking.'); return;
    }
    const scope=document.getElementById('bkr-scope').value;
    const body={from_date:from,to_date:nd,reason,charge_type:ct,charge_amount:Number(amt)||0,collect,
      scope,trip_id:move.tripId,note:move.noShow?.note||null};
    if(scope==='some'){
      body.move_pax={};
      let count=0;
      for(const input of panel.querySelectorAll('[data-cell]')){
        const n=Number(input.value);
        if(!Number.isInteger(n) || n<0 || n>Number(input.max)){ alert('Check passenger counts.'); return; }
        if(n) body.move_pax[input.dataset.cell]=n;
        count+=n;
      }
      if(!count || count>=move.booked || count>move.limit){ alert('Select only the no-show passengers to move.'); return; }
    }
    move.busy=true;
    return laOpsBookingAction(bookingId,'reschedule-noshow',body,()=>{},'Reschedule no-show',true).then(saved=>{
      if(!saved) return;
      if(document.getElementById('bkr-passengers')===panel) acctModalClose();
      if(typeof laSaveToast==='function') laSaveToast({kind:'neutral',title:'เลื่อนวันเดินทางแล้ว',id:bookingId,sub:from+' → '+nd});
      move.noShow?.saved?.();
      if(editPickup && typeof bookingV2EditBooking==='function') bookingV2EditBooking(bookingId);
    }).finally(()=>{ move.busy=false; });
  }
  acctModalClose();
  /* §opsAction · server first · the new day is capacity-checked there before anything moves here */
  const _apply=function(){
    bookingV2RescheduleBooking(bookingId, { fromDate:from, newDate:nd, chargeType:ct, chargeAmount:amt, collect, reason });
    if(typeof laSaveToast==='function') laSaveToast({kind:'neutral', title:'เลื่อนวันเดินทางแล้ว', id:bookingId, status:'RESCHEDULED',
      sub:from+' → '+nd+(ct==='none'?'':(' · ค่าปรับ '+(ct==='full'?'เต็มจำนวน':'บางส่วน')))});
    if(editPickup && typeof bookingV2EditBooking==='function'){ bookingV2EditBooking(bookingId); }
    else if(typeof bookingV2Render==='function') bookingV2Render();
  };
  if(typeof laOpsBookingAction==='function')
    laOpsBookingAction(bookingId, 'reschedule', { from_date:from, to_date:nd, reason, charge_type:ct, charge_amount:Number(amt)||0, collect }, _apply, 'Reschedule');
  else _apply();
}
