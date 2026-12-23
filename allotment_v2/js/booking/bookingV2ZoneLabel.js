function bookingV2ZoneLabel(z){   /* §rnZone */
  if(z==='__NOZONE__') return '\u26a0 '+((typeof laT==='function')?laT('ยังไม่มีโซนรับ'):'ยังไม่มีโซนรับ');
  return ({ PK:'Phuket', KL:'Khao Lak', RN:'Ranong', NoTransfer:'Own transportation', NT:'Own transportation' })[z] || z || 'Own transportation';
}
/* §noPickZone (2026-12-23) · owner: "ทำไมกดรับแล้ว บุคกิ้งไปอยู่ เดินทางเอง" (AS-ADE-2026-120016) · a booking from the Agent Portal has a hotel
   but no pickup area, so no zone; By trip read an empty zone as Own transportation and nobody was told to arrange a van.
   true = a hotel is written, nobody ticked self-arrive, and the zone is simply missing. Display only: the booking is not changed. */
function bookingV2NoPickZone(b){
  return !!b && b.pickupSelf!==true && String(b.hotelName||'').replace(/[\s\-–—.]/g,'').length>2;
}
