/* §b2cZoneSave (2026-12-29, LOV-1425815) · ใบ B2C · ทริปเป็นของ B2C จึงคัดชุดเดิมกลับตอนบันทึก
   แต่โซนรับกับเวลารับของทริปเป็นของฝั่งเรา ฟอร์มให้แก้และขึ้นในรายการ CHANGES แล้ว · เดิมถูกทับหายเงียบ ๆ
   kept = ทริปที่จะบันทึก · form = ทริปในฟอร์ม · opened = ทริปตอนเปิดฟอร์ม
   เอาเฉพาะช่องที่คนแก้ในฟอร์ม · จำนวนคน/ราคา/วัน/เรือ ไม่แตะ · ขากลับค้างคืนไม่แตะ (โซนของมันคือฝั่งส่ง) */
function bookingV2B2CTripPickup(kept, form, opened){
  var S=function(v){ return String(v==null?'':v); };
  var at=function(list, t, i){
    list=list||[];
    if(t.opsTripId) return list.find(function(x){ return x && x.opsTripId===t.opsTripId; }) || null;
    var x=list[i]; return (x && x.routeId===t.routeId && x.date===t.date) ? x : null;
  };
  (kept||[]).forEach(function(t, i){
    if(!t || t.ovnLeg) return;
    var f=at(form, t, i), o=at(opened, t, i); if(!f || !o) return;
    if(f.zone && S(f.zone)!==S(o.zone)) t.zone=f.zone;
    if(S(f.pickupTime)!==S(o.pickupTime)) t.pickupTime=S(f.pickupTime);
  });
  return kept;
}
