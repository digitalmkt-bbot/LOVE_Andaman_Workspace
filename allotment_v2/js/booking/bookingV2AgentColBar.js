/* §ddAgCol2 (2026-12-19) · owner "พอเลือกแล้ว ให้สีติดมาด้วยเลย" · แท่งสีของเอเจ้นที่เลือกแล้ว อยู่หน้าข้อความในช่อง Agent
   สีเดียวกับแท่งในรายการค้นหา (§ddAgCol) และป้ายเอเจ้นใน By trip / Van check-in · พิมพ์ใหม่ = ซ่อนแท่งจนกว่าจะเลือกอีกครั้ง */
function bookingV2AgentColBar(agentId){
  if(!agentId) return '';
  const c = (typeof bookingV2AgentColor === 'function' ? bookingV2AgentColor(agentId) : '') || '#64748B';
  return `<span id="bkv2-agent-col" aria-hidden="true" style="position:absolute;left:14px;top:50%;transform:translateY(-50%);width:6px;height:20px;border-radius:3px;background:${c};box-shadow:inset 0 0 0 1px rgba(0,0,0,.08);pointer-events:none;z-index:1"></span>`;
}
function bookingV2AgentColBarPad(agentId){ return agentId ? 'padding-left:30px;' : ''; }
