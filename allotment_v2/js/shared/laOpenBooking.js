/* §vue1open (2026-11-30) · the one way other screens open Booking at a given tab / day / programme.
   Before this, each jump-in (router URL, embed landing, B2C "go to", Executive Board) wrote legacy's _bkV2 by hand,
   each a little differently. When a Booking sub-area moves to Vue, only this file changes to open the Vue page.

   laBookingState(o) · sets legacy Booking state only, no page switch, no redraw (the router and embed own their own nav)
   laOpenBooking(o)  · laBookingState + switch to the Booking page (or redraw it if it is already open)

   o.tab       'cal' | 'bytrip' | 'all' | 'locks' | 'approvals' | 'cancel' · absent = keep
   o.date      'YYYY-MM-DD' · By Trip day; also moves the By Trip month strip there · absent = keep
   o.route     route id, or null to clear the programme filter · absent = keep
   o.citytour  true = the "Transfer / City Tour" Booking page (laOpenBooking only)
   o.lavoya    true = the "Lavoya Island" Booking page (laOpenBooking only)
   o.detail    a booking's legacy id: open its detail page (laOpenBooking only)
   Any open booking detail / new-booking form / edit is closed, as every jump-in did.

   _bkV2 is a top-level var in 08-app.js (also window._bkV2) and _bkV2T2Cursor a top-level let (NOT on window: setting
   window._bkV2T2Cursor did nothing), so both are named bare here. They exist by call time: this file only declares
   functions and loads before 08-app.js (js/shared/). */
function laBookingState(o){
  o = o || {};
  if(typeof _bkV2 === 'undefined' || !_bkV2) return false;
  if(o.tab) _bkV2.tab = o.tab;
  if(o.date){
    _bkV2.filterDate = o.date;
    try{ _bkV2T2Cursor = String(o.date).slice(0, 7); }catch(_){}
  }
  if(o.route !== undefined) _bkV2.filterRoute = o.route || null;
  _bkV2.detailId = null; _bkV2.newBooking = null; _bkV2.editingId = null; _bkV2.editFromDoc = null;   /* §dcEditBack */
  return true;
}
/* §vue1day (2026-11-30) · the By Trip day on screen, 'YYYY-MM-DD' or '' · for code outside Booking that asks "which day
   is shown?" (the change feed: does another desk's save touch it). Legacy's answer today (bookingV2Tab2ActiveDate: the
   picked day, else the nearest upcoming trip); the Vue page's day once By Trip runs in Vue. By Trip's own code keeps
   calling bookingV2Tab2ActiveDate and goes with it. */
function laBookingDay(){
  try{ return typeof bookingV2Tab2ActiveDate === 'function' ? String(bookingV2Tab2ActiveDate() || '') : ''; }catch(_){ return ''; }
}
function laOpenBooking(o){
  o = o || {};
  // Dashboard no longer preloads locks. Keep drill-down state and detail reads
  // behind that dependency too (nav alone cannot defer the code after it).
  var O = window.laOps, L = O && O.locks;
  if(O && O.enabled() && L && L.ensureReady && !L.isReady()){
    L.ensureReady().then(function(){ laOpenBooking(o); }, function(e){ O.fail('Seat locks did not load', e); });
    return true;
  }
  if(!laBookingState(o)) return false;
  var want = !!o.citytour, wantLv = !!o.lavoya, el = null;   /* §lavoyaPage · o.lavoya true = the Lavoya Island Booking page */
  try{
    var all = document.querySelectorAll('.nav-item[data-view="booking"]');
    for(var i = 0; i < all.length; i++){ if((all[i].dataset.citytour === '1') === want && (all[i].dataset.lavoya === '1') === wantLv){ el = all[i]; break; } }
  }catch(_){}
  // a different page (or the other Booking page) → nav() switches and draws; already there → draw in place
  if(el && !el.classList.contains('active') && typeof nav === 'function') nav(el);
  else if(typeof bookingV2Render === 'function') bookingV2Render();
  /* §vue2d · o.detail = a booking's legacy id (the server row's external_id, else its id): open its detail. The ops adapter
     (40-ops-bookings.js) reads it from the server first when this browser does not hold it. */
  if(o.detail && typeof bookingV2OpenDetail === 'function'){ try{ bookingV2OpenDetail(String(o.detail)); }catch(e){ console.warn('[laOpenBooking] detail failed', e); } }
  return true;
}
