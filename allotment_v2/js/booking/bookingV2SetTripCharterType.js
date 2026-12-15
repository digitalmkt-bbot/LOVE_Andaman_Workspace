/* §chNoBoat · ยังไม่เลือกเรือ: เลือกประเภทเรือเพื่อดึงเรทเหมา (กดซ้ำ = ยกเลิก) · กลับไปโหมด RATE ให้ราคาตามเรท */
function bookingV2SetTripCharterType(idx, type){
  const t = _bkV2.newBooking && _bkV2.newBooking.trips[idx];
  if(!t) return;
  t.charterBoatType = (type && t.charterBoatType !== type) ? type : null;
  t.charterPriceMode = t.charterBoatType ? 'rate' : t.charterPriceMode;
  bookingV2Render();
}
