/* ═════════════════════════════════════════════════════════════════
   §daySales (2026-12-30) · By trip: the open day's "+ ขายเพิ่ม" sales, GET /v1/tour-sales?date=

   The row's sale tag (bookingV2RenderTab2, extrasChips) is drawn from SB_EXTRAS, which held only the bookings whose sale box
   was opened in this window: a longtail sold on one machine had no tag on the others. One small read per day fills it.
   Pier Check-in needs no read of its own: its GET /v1/pier-money answer carries the same sales (44-ops-pier-money.js).

   Read again only when the day is drawn after a booking or payment of that day changed, and at most once in GAP_MS after
   another desk's save. A failed read keeps what the page has and waits FAIL_MS.

   Load order: after 36-ops-day-actions.js. Classic script.
   ═════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var GAP_MS = 10000, FAIL_MS = 30000;
  var days = {};     // date -> { at, stale, busy, next, sig, timer }

  function enabled(){ return !!(O.enabled && O.enabled()); }
  function showing(date){
    if(O.activeView && O.activeView() && O.activeView() !== 'booking') return false;
    var st = window._bkV2;
    if(!st || st.tab !== 'bytrip' || st.newBooking || st.detailId) return false;
    return typeof window.bookingV2Tab2ActiveDate !== 'function' || window.bookingV2Tab2ActiveDate() === date;
  }
  function redraw(date){
    if(!showing(date)) return;
    if(typeof window.bookingV2RedrawAfterLoad === 'function') window.bookingV2RedrawAfterLoad(function(){ return showing(date); });
    else if(typeof window.bookingV2Render === 'function') window.bookingV2Render();
  }
  function ensure(date){
    var D = O.dayActions; if(!enabled() || !date || !D || !D.applyDaySales) return;
    var d = days[date] || (days[date] = { at: 0, stale: true, busy: false, next: 0, sig: '[]', timer: null });
    if(d.busy || !d.stale) return;
    var wait = d.next - Date.now();
    if(wait > 0){
      if(!d.timer) d.timer = setTimeout(function(){ d.timer = null; if(showing(date)) ensure(date); }, wait);
      return;
    }
    d.busy = true; d.stale = false;
    var seq = D.salesSeq();
    O.get('/v1/tour-sales', { date: date }).then(function(res){
      var rows = (res && res.tour_sales) || [], sig = JSON.stringify(rows);
      d.busy = false; d.next = Date.now() + GAP_MS;
      if(!D.applyDaySales(date, rows, null, seq)){ d.stale = true; d.next = 0; ensure(date); return; }   // a sale was saved here meanwhile: ask again
      if(sig !== d.sig){ d.sig = sig; redraw(date); }
      if(d.stale && showing(date)) ensure(date);        // a change came in while the read was out: once more, after the gap
    }, function(e){
      d.busy = false; d.stale = true; d.next = Date.now() + FAIL_MS;
      try{ console.warn('[ops] On-tour sales of ' + date + ' did not load', e); }catch(_){}
    });
  }

  var orig = window.bookingV2RenderTab2;
  if(typeof orig === 'function'){
    window.bookingV2RenderTab2 = function(){
      var out = orig.apply(this, arguments);
      try{ ensure(window.bookingV2Tab2ActiveDate()); }catch(_){}
      return out;
    };
  }

  O.onWrite(function(kind){
    kind = String(kind || '');
    if(!/^(remote:)?(booking|pier)/.test(kind) || /pier_cash/.test(kind)) return;
    var only = O.writeDays ? O.writeDays(kind) : null, own = !O.ownWrite || O.ownWrite(kind);
    Object.keys(days).forEach(function(k){
      if(only && only.indexOf(k) < 0) return;
      days[k].stale = true; if(own) days[k].next = 0;
    });
  });
  O.daySales = { ensure: ensure };
})();
