function bookingV2CloseDetail(){
  /* §vcBack · the detail page has its own browser-history entry (11-router.js) · going back through it closes the detail and
     leaves no extra "Back" step behind. The router's popstate closes it and puts the list back where it was. If that did not
     happen (router off / refused), close here as before. */
  try{
    const id=_bkV2.detailId, hs=history.state;
    if(id && !_bkV2.newBooking && hs && hs.laDetail===id && window.laRouter){
      history.back();
      setTimeout(()=>{ if(_bkV2.detailId===id && !_bkV2.newBooking){ _bkV2.detailId=null; bookingV2Render(); bookingV2ListBack(); } }, 500);
      return;
    }
  }catch(_){}
  _bkV2.detailId = null;
  bookingV2Render();
  try{ bookingV2ListBack(); }catch(_){}   /* §vcBack */
}
