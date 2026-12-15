function bookingV2SetTripField(idx, key, val){
  if(!_bkV2.newBooking) return;
  const t = _bkV2.newBooking.trips[idx];
  if(!t) return;
  // ─── Validate · prevent picking a date when the route's program is closed ───
  if(key === 'date' && val && t.routeId && typeof ROUTES !== 'undefined' && typeof getDayStatus === 'function'){
    const route = ROUTES.find(r => r.id === t.routeId);
    if(route){
      const status = getDayStatus(route, val);
      if(status && status.type === 'closed'){
        alert('Program "' + route.name + '" is closed on ' + val + '.\nPlease pick another date or change the route.');
        bookingV2Render(); // re-render to reset the date input visual to previous value
        return;
      }
    }
  }
  // ─── Same check when route changes · existing date might now be invalid ───
  if(key === 'routeId' && val && t.date && typeof ROUTES !== 'undefined' && typeof getDayStatus === 'function'){
    const route = ROUTES.find(r => r.id === val);
    if(route){
      const status = getDayStatus(route, t.date);
      if(status && status.type === 'closed'){
        if(!confirm('Heads up · "' + route.name + '" is closed on ' + t.date + '.\nThe trip date will be cleared. Continue?')){
          bookingV2Render();
          return;
        }
        t.date = ''; // clear conflicting date
      }
    }
  }
  t[key] = val;
  if(key === 'routeId' && typeof bookingV2NtRepick === 'function') bookingV2NtRepick(_bkV2.newBooking);   // §ntPierFix
  // When route changes · re-resolve pickup time from new route × current area (unless user manually edited)
  if(key === 'routeId' && !t.pickupTimeEdited){
    const areaId = _bkV2.newBooking.pickupAreaId;
    t.pickupTime = (val && areaId) ? (bookingV2GetPickupTime(val, areaId, t.date) || '') : '';
  }
  // When trip zone changes · propagate to booking-level pickupZoneFilter + clear/auto-pick area
  if(key === 'zone'){
    const d = _bkV2.newBooking;
    d.pickupZoneFilter = val;
    // If current pickup area doesn't match new zone · clear it
    const curArea = d.pickupAreaId ? (typeof bookingV2GetArea === 'function' ? bookingV2GetArea(d.pickupAreaId) : null) : null;
    if(curArea && curArea.zone !== val) d.pickupAreaId = null;
    // No-Transfer auto-routing based on this trip's route
    if(val === 'NoTransfer'){
      const route = (t.routeId && typeof ROUTES !== 'undefined') ? ROUTES.find(r => r.id === t.routeId) : null;
      const targetArea = bookingV2NtAreaForRoute(route);   // §ntPierFix · ไม่มีโปรแกรม = ยังไม่ใส่ท่า (เดิมได้ท่าแรก = Grand Andaman)
      d.pickupAreaId = targetArea ? targetArea.id : null;
    }
  }
  bookingV2Render();
}
