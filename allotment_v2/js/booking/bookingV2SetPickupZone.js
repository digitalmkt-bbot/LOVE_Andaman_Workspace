// Zone segmented control · clears area + auto-assigns for NoTransfer
function bookingV2SetPickupZone(zone){
  if(!_bkV2.newBooking) return;
  const d = _bkV2.newBooking;
  d.pickupZoneFilter = zone;
  // If current area doesn't match new zone → clear it
  const curArea = d.pickupAreaId ? (typeof bookingV2GetArea === 'function' ? bookingV2GetArea(d.pickupAreaId) : null) : null;
  if(curArea && curArea.zone !== zone) d.pickupAreaId = null;
  // No-Transfer auto-routing · pick the matching pier-based area from first trip's route
  if(zone === 'NoTransfer'){
    const firstTrip = d.trips?.[0];
    const route = (firstTrip?.routeId && typeof ROUTES !== 'undefined') ? ROUTES.find(r => r.id === firstTrip.routeId) : null;
    const targetPier = route?.pier; // 'tublamu' or 'panwa'
    /* §ntPierFix · ไม่หยิบ "ท่าแรกในรายการ" อีกแล้ว (เคยได้ Grand Andaman ทั้งที่ทริปออกพันวา เมื่อกด No Transfer ก่อนเลือกโปรแกรม)
       ยังไม่มีโปรแกรม = ยังไม่ใส่ท่า · เลือกโปรแกรมแล้ว bookingV2NtRepick ใส่ให้ */
    const targetArea = bookingV2NtAreaForRoute(route);
    d.pickupAreaId = targetArea ? targetArea.id : null;
  }
  bookingV2Render();
}

/* §ntPierFix (2026-12-15) · ท่า self-arrive ของ No Transfer ต้องตรงกับท่าที่โปรแกรมออก
   BK-26124257-0Y9V (Whale Shark Maiton · ออก Visit Panwa) ถูกบันทึกเป็น Grand Andaman Pier เพราะ
   กด No Transfer ก่อนเลือกโปรแกรม → ไม่รู้ท่า → เดิมหยิบ ntAreas[0] (= Grand Andaman) แล้วเลือกโปรแกรมทีหลังก็ไม่เปลี่ยนให้
   ตอนนี้: จับคู่จาก area.pier ก่อน แล้วค่อยดูชื่อ (panwa / tub lamu / ranong = Grand Andaman) · ไม่เจอ = ไม่ใส่ (ไม่เดา) */
function bookingV2NtAreaForRoute(route){
  if(route && typeof route !== 'object') route = (typeof ROUTES !== 'undefined') ? ROUTES.find(r => r.id === route) : null;
  const pier = route && route.pier;
  if(!pier || typeof SB_PICKUP_AREAS === 'undefined') return null;
  const ntAreas = (SB_PICKUP_AREAS || []).filter(a => a && (a.zone === 'NoTransfer' || a.zone === 'NT') && a.active !== false);
  const byPier = ntAreas.find(a => a.pier === pier);
  if(byPier) return byPier;
  const re = pier === 'panwa' ? /panwa/i : pier === 'tublamu' ? /tublamu|tub.?lamu/i : pier === 'ranong' ? /ranong|grand.?andaman/i : null;
  return re ? (ntAreas.find(a => !a.pier && (re.test(a.id) || re.test(a.name))) || null) : null;
}
/* เลือก/เปลี่ยนโปรแกรมทีหลัง → ถ้าใบนี้เป็น No Transfer ให้ท่า self-arrive ตามโปรแกรมใหม่ (ไปรับ-ส่งที่ท่าเดิมด้วย ถ้าเป็นท่าเดียวกัน) */
function bookingV2NtRepick(d){
  if(!d) return;
  const cur = d.pickupAreaId ? (typeof bookingV2GetArea === 'function' ? bookingV2GetArea(d.pickupAreaId) : null) : null;
  const curNT = !!(cur && (cur.zone === 'NoTransfer' || cur.zone === 'NT'));
  if(!(d.pickupZoneFilter === 'NoTransfer' || curNT)) return;
  if(d.pickupAreaId && !curNT) return;                       // จุดรับจริง (เช่นรถส่วนตัว) · ไม่แตะ
  const t = (d.trips || []).find(x => x && x.routeId);
  const area = t ? bookingV2NtAreaForRoute(t.routeId) : null;
  if(!area || area.id === d.pickupAreaId) return;
  const was = d.pickupAreaId;
  d.pickupAreaId = area.id;
  if(was && d.dropoffAreaId === was) d.dropoffAreaId = area.id;
}
