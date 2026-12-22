/* ══ §staffFriend (2026-12-22) · Friend Rate ของพนักงาน ═══════════════════════════════
   เจ้าของ: "Friend Rate เพิ่มยังไง และตอนใช้ กำหนดแบบไหน" → เลือกในช่อง Purpose ของบัญชี STAFF
   ใบที่ Purpose = friend คิดจากชุดราคา rt_staff_friend · ใบพนักงานแบบอื่นใช้ชุดของบัญชี STAFF เหมือนเดิม
   เซิร์ฟเวอร์ตัดสินด้วยกติกาเดียวกัน (operation_backend src/domain/staff.ts STAFF_FRIEND_RATE)
   ไฟล์นี้ให้ฟอร์มโชว์ชุดเดียวกับที่เซิร์ฟเวอร์จะคิด · id ต้องตรงกันทั้งสองฝั่ง */
var LA_STAFF_FRIEND_RT = 'rt_staff_friend';
function bookingV2IsStaffFriend(d){
  if(!d || d.staffPurpose!=='friend' || !d.agentId) return false;
  const a = (typeof sbGetAgent==='function') ? sbGetAgent(d.agentId) : null;
  return d.agentId==='a_staff' || !!(a && a.code==='STAFF');
}
function bookingV2StaffFriendRT(){
  return (typeof SB_RATE_TYPES!=='undefined' ? SB_RATE_TYPES||[] : []).find(function(r){ return r.id===LA_STAFF_FRIEND_RT && r.active!==false; }) || null;
}
/* ชุดราคาหลักของใบในฟอร์ม ณ วันเดินทาง · ใบ friend ไม่ดูตารางฤดูกาลของบัญชี STAFF */
function bookingV2FormMainRt(d, date){
  if(bookingV2IsStaffFriend(d)) return bookingV2StaffFriendRT();
  return (typeof laMainRtFor==='function') ? laMainRtFor(d.agentId, date) : null;
}
/* เรียกหลังเปลี่ยน Purpose · ตั้งชุดราคาของใบให้ตรง Purpose
   ตอนแก้ใบเก่า: สลับไป/กลับจาก friend = ไม่มีเรทเดิมให้ยึด · สลับกลับมาเป็นแบบที่บันทึกไว้ = ยึดเรทเดิมต่อ */
function bookingV2StaffPurposeRate(d){
  if(!d || !d.agentId) return;
  const a = (typeof sbGetAgent==='function') ? sbGetAgent(d.agentId) : null;
  const friend = bookingV2IsStaffFriend(d);
  const old = _bkV2.editingId ? (SB_BOOKINGS||[]).find(function(b){ return b.id===_bkV2.editingId; }) : null;
  if(old && old.agentId===d.agentId && bookingV2IsStaffFriend(old)===friend){
    if(!d._rtKeep && typeof bookingV2RtKeepInit==='function') bookingV2RtKeepInit(d, old);
    d.rateTypeRef = old.rateTypeRef || (friend ? LA_STAFF_FRIEND_RT : ((a && a.rateTypeId) || null));
    return;
  }
  delete d._rtKeep;
  d.rateTypeRef = friend ? LA_STAFF_FRIEND_RT : ((a && a.rateTypeId) || null);
}
