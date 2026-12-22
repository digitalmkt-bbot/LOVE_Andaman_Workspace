/* §btQWait (2026-12-22) · owner "การค้นหา ช้า ดีเลย์" · every letter typed redrew the whole By-trip page (~0.3 s on a 244-booking
   day), so the letters themselves appeared late. While typing (typing = 1, from the box's oninput) the page is drawn once,
   BT_Q_WAIT ms after the last letter. The text is kept at once, so a redraw for data in between already uses it (and
   cancels the wait, see bookingV2RenderKeep). Other callers (the x button, a jump to a booking) still draw at once. */
const BT_Q_WAIT = 250;
var _bkV2QTimer = null;
function bookingV2Tab2SetQ(v, typing){
  _bkV2T2Q = String(v||'');
  clearTimeout(_bkV2QTimer); _bkV2QTimer = null;
  if(typing){
    _bkV2QTimer = setTimeout(function(){
      _bkV2QTimer = null;
      if(_bkV2.tab==='bytrip' && !_bkV2.newBooking && !_bkV2.detailId && document.getElementById('bt-q')) bookingV2RenderKeep();
    }, BT_Q_WAIT);
    return;
  }
  bookingV2RenderKeep();
  try{ var el=document.getElementById('bt-q'); if(el){ el.focus(); el.setSelectionRange(el.value.length,el.value.length); } }catch(_){}
}
