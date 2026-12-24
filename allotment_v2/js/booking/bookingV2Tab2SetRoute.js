/* §btPickGo (2026-12-24) · owner "กดอันไหน ไปอันนั้นเลย" · a trip pressed while another programme was still picked asked for bookings of
   both at once: the card said 76 booked and the list said "No trips match this filter". The pick of another programme is now released.
   A pick of the trip's own programme stays, so pressing the trip again goes back to the whole programme. */
function bookingV2Tab2SetRoute(rid){
  _bkV2.filterRoute = rid || null;
  if(rid && _bkV2T2Family && ((bookingV2RouteFamily(rid)||{}).id)!==_bkV2T2Family) _bkV2T2Family = '';
  bookingV2RenderKeep();
  if(rid) bookingV2Tab2PickShow();
}
/* Search text that matches nothing in what was just picked is dropped, so the pick shows its bookings. Text that does match stays. */
function bookingV2Tab2PickShow(){
  if(!String(_bkV2T2Q||'').trim() || !document.querySelector('#view-booking .bkv2-empty')) return;
  _bkV2T2Q = '';
  bookingV2RenderKeep();
}
