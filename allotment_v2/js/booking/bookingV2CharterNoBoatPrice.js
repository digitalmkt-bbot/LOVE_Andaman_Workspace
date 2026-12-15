/* §chNoBoat (owner 2026-12-15 "แล้วราคามันจะไม่ดึงมาให้เหรอ") · ใบเหมาที่ยังไม่เลือกเรือ เลือกแค่ "ประเภทเรือ" แล้วดึงเรทเหมาของเอเจนต์มาให้
   เซิร์ฟเวอร์คิดเรทจากเรือจริงเท่านั้น (ยังไม่มีเรือ = ไม่รู้ประเภท) จึงส่งยอดตามเรทของประเภทที่เลือกไปเป็น "ราคาที่ตกลง" (manual)
   ยอดนี้อยู่ต่อแม้ไปเลือกเรือทีหลังที่ By trip · คืน null เมื่อไม่ใช่กรณีนี้ (ส่งตามเดิม) */
function bookingV2CharterNoBoatPrice(t){
  if(!t || t.bookingMode!=='charter' || t.charterBoatId || !t.charterBoatType || t.charterPriceMode==='manual') return null;
  const sub = (typeof bookingV2TripSubtotal==='function') ? bookingV2TripSubtotal(t) : null;
  if(!sub || !sub.isCharter || !(sub.rateTotal > 0)) return null;
  const note = String(t.charterPriceNote||'').trim();
  return { charterPriceMode:'manual', charterPriceManual:Math.round(sub.rateTotal),
           charterPriceNote: note || ('Rate · ' + t.charterBoatType + ' · boat to be picked') };
}
