/* §b2cGo (2026-11-29) · owner: "B2C changes · ไปที่ Sun 10 Jan → กดแล้วไม่เด้งไป"
   Before: picked the day, then looked once (after 120 ms) for the booking's strip row in the table it was already on.
     · a transfer / city-tour booking (land route) is never in the marine By trip table, and the marine booking never
       in the Transfer / City Tour one → no row → nothing happened
     · a pier / route-group filter hiding the booking, or a new day still loading after 120 ms → same
     · a listed booking whose trips are not loaded gave no date → the button returned without doing anything at all
   Now: go to the Booking page that holds the booking's route (marine or Transfer / City Tour), then
   bookingV2GoBooking (§goBk): waits for the day to draw, clears the pier / group filter if needed, centres + flashes
   the row, and says so (toast) when the booking still is not there. */
function bookingV2B2CGo(id, date){
  const bk=(SB_BOOKINGS||[]).find(b=>b && b.id===id); if(!bk) return;
  const d=bookingV2B2CTripDate(bk) || date || ''; if(!d) return;
  bookingV2B2CClose();
  const trips=(bk.trips||[]).filter(Boolean);
  const t=trips.find(x=>x.date===d) || trips[0] || null;
  const rid=(t && t.routeId) || bk.programId || '';
  try{ _bkV2.tab='bytrip'; _bkV2.detailId=null; _bkV2.newBooking=null; }catch(e){}
  /* the page that shows this route · land routes live only on Booking – Transfer / City Tour (§cityTourView) */
  if(rid && typeof laIsLandRoute==='function' && typeof _bkV2CityTourOnly!=='undefined'){
    const land=!!laIsLandRoute(rid);
    if(land!==_bkV2CityTourOnly){
      const el=document.querySelector(land?'.nav-item[data-view="booking"][data-citytour="1"]':'.nav-item[data-view="booking"]:not([data-citytour])');
      const blocked=land && typeof window.laLimited==='function' && window.laLimited('lim-bkct');
      if(el && !blocked && el.style.display!=='none' && typeof nav==='function'){
        try{ _bkV2.filterDate=d; }catch(e){}
        nav(el);
      } else if(typeof bookingV2OpenDetail==='function'){
        bookingV2OpenDetail(id); return;   // cannot open that page · show the booking itself
      }
    }
  }
  if(typeof bookingV2GoBooking==='function') bookingV2GoBooking(d, id);
  else bookingV2Tab2PickDay(d);
}
