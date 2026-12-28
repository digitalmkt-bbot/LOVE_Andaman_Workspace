function bookingV2LockSetField(field, val){
  _bkV2LockForm[field] = val;
  if(field==='expiry' || field==='expiryTime'){ _bkV2LockForm.expiryAuto = false; const n=document.getElementById('bkv2-lk-expn'); if(n) n.textContent=''; }   // §lkExp16
  if(field==='date') bookingV2LockExpFollow();
  if(field==='holderType' || field==='routeId' || field==='scope') bookingV2Render();
}
