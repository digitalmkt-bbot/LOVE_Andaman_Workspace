// Prefill the lock form from Calendar (selected day · optional route) and open inline modal
function bookingV2LockFromCalendar(routeId, date){
  _bkV2LockEditId = null;
  _bkV2LockForm = bookingV2LockExpFresh({ ..._bkV2LockForm, scope:'day', routeId:routeId||'', date:date||'', dateFrom:'', dateTo:'', dow:[], qty:'', reason:'' });   // §lkExp16
  _bkV2LockModalOpen = true;
  bookingV2Render();
}
