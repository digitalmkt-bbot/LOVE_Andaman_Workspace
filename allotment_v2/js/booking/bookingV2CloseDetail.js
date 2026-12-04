/* §vcBack2 (2026-12-04) · owner: Pier Check-in → By trip → VC → "Back to list" landed on Pier Check-in.
   "Back to list" steps back one entry in the browser history (below). The step is not instant: the browser runs it a moment
   later and the list is drawn after it. A second press (double click, or a tap again while the page is still busy) arrived
   before that, saw the detail still open and stepped back once more, past By trip to the page before it (Pier Check-in).
   Now one press per open: a press while the first one is still going back does nothing. */
var _bkV2CloseBusy = null;   // { id, at } · a Back to list on its way
function bookingV2CloseDetail(){
  /* §vcBack · the detail page has its own browser-history entry (11-router.js) · going back through it closes the detail and
     leaves no extra "Back" step behind. The router's popstate closes it and puts the list back where it was. If that did not
     happen (router off / refused), close here as before. */
  try{
    const id=_bkV2.detailId, hs=history.state;
    if(_bkV2CloseBusy && _bkV2CloseBusy.id===id && Date.now()-_bkV2CloseBusy.at<2000) return;   /* §vcBack2 */
    if(id && !_bkV2.newBooking && hs && hs.laDetail===id && window.laRouter){
      _bkV2CloseBusy={ id:id, at:Date.now() };
      history.back();
      setTimeout(()=>{ _bkV2CloseBusy=null; if(_bkV2.detailId===id && !_bkV2.newBooking){ _bkV2.detailId=null; bookingV2Render(); bookingV2ListBack(); } }, 500);
      return;
    }
  }catch(_){}
  _bkV2.detailId = null;
  bookingV2Render();
  try{ bookingV2ListBack(); }catch(_){}   /* §vcBack */
}
