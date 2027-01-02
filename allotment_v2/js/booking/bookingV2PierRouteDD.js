/* §pierRouteDD (2027-01-02) · รายการเลือกเส้นทางแยกตามท่าเรือ ตัวเดียวใช้ทั้งฟอร์มล็อกเรือทั้งลำ ('boat') และล็อกที่นั่ง ('seat')
   owner "เหมือนตัวล็อคยังไม่เปลี่ยนนะ" · หัวกลุ่ม optgroup ในเมนูของ macOS โดนตัดครึ่งล่างและจาง CSS แก้ไม่ได้ จึงวาดรายการเอง
   สถานะเปิดจำไว้ที่ตัวแปร · จอวาดใหม่ตอนข้อมูลเข้า รายการจะไม่หุบเอง
   รายการเป็น position:fixed · ฟอร์มเตี้ยกว่ารายการก็ไม่โดนขอบฟอร์มตัด */
var _bkRouteDDOpen='';
var _BK_ROUTEDD_SET={
  boat:function(id){ bookingV2BoatLockSet('routeId',id); },
  seat:function(id){ bookingV2LockSetField('routeId',id); }
};
/* o = { routes, value, cls, style, disabled, tint } · routes กรองมาแล้ว · เรียงท่า → ลำดับหน้า Program Config ที่นี่ */
function bookingV2PierRouteDD(key,o){
  const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const PTAG={tublamu:['#00BCDF','#000F4C'],panwa:['#000F4C','#fff'],ranong:['#E7E5FB','#4B3FB0'],rawai:['#FBE9E4','#C90900']};   /* สีเดียวกับตารางเรต (laRatePierRow) */
  const R=(o.routes||[]).slice();
  if(typeof laRouteOrdCmp==='function') R.sort((a,c)=>laRouteOrdCmp(a.id,c.id));
  const P=[]; R.forEach(r=>{ const p=r.pier||''; if(P.indexOf(p)<0) P.push(p); });
  const cur=R.find(r=>r.id===o.value), tint=o.tint||'#F3EBFA', open=!o.disabled && _bkRouteDDOpen===key;
  const list=P.map(p=>{ const t=PTAG[p]||['#EEF1F6','#4A5368'];
    return `<div role="group"><div style="padding:4px 8px 6px"><span style="display:inline-block;background:${t[0]};color:${t[1]};font-size:12px;font-weight:700;line-height:1.5;padding:2px 11px;border-radius:999px">${E((typeof laPierName==='function')?laPierName(p||'other'):(p||'-'))}</span></div>`
      + R.filter(r=>(r.pier||'')===p).map(r=>{ const on=r.id===o.value, bg=on?tint:'transparent';
          return `<button type="button" role="option" aria-selected="${on}" data-rid="${E(r.id)}" onclick="bookingV2PierRoutePick('${key}',this.dataset.rid)" onmouseover="this.style.background='${tint}'" onmouseout="this.style.background='${bg}'" style="display:block;width:100%;text-align:left;border:none;border-radius:7px;background:${bg};color:var(--ink);font-family:inherit;font-size:12.5px;font-weight:${on?700:400};line-height:1.45;padding:5px 10px;cursor:pointer">${E(r.name)}</button>`; }).join('')
      + '</div>'; }).join('');
  if(open && typeof requestAnimationFrame==='function') requestAnimationFrame(bookingV2PierRoutePlace);   /* วาดใหม่ทั้งที่เปิดอยู่ · หาตำแหน่งอีกรอบ */
  return `<div data-routedd="${key}">
    <button type="button" ${o.disabled?'disabled':''} aria-haspopup="listbox" aria-expanded="${open}" onclick="bookingV2PierRouteToggle('${key}')" class="${o.cls||''}" style="${o.style||''};width:100%;box-sizing:border-box;display:flex;align-items:center;gap:8px;text-align:left;cursor:${o.disabled?'not-allowed;opacity:.6':'pointer'}">
      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${cur?E(cur.name):'— เลือกเส้นทาง —'}</span>
      <svg width="11" height="7" viewBox="0 0 11 7" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M1 1l4.5 4.5L10 1"/></svg>
    </button>
    <div data-list role="listbox" style="display:${open?'grid':'none'};position:fixed;z-index:9999;width:min(580px,calc(100vw - 24px));box-sizing:border-box;overflow:auto;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));align-content:start;gap:12px 8px;background:#fff;border:1px solid var(--border);border-radius:12px;box-shadow:0 14px 40px rgba(15,23,42,.24);padding:10px 8px">${list}</div>
  </div>`;
}
/* วางใต้ช่อง · ที่ข้างล่างไม่พอก็เลื่อนขึ้นให้เห็นครบ ไม่ให้ล้นจอ */
function bookingV2PierRoutePlace(){
  const w=_bkRouteDDOpen && document.querySelector('[data-routedd="'+_bkRouteDDOpen+'"]'); if(!w) return;
  const L=w.querySelector('[data-list]'), b=w.querySelector('[aria-haspopup]').getBoundingClientRect(), M=12;
  L.style.maxHeight=(innerHeight-2*M)+'px';
  L.style.left=Math.max(M,Math.min(b.left,innerWidth-L.offsetWidth-M))+'px';
  L.style.top=Math.max(M,Math.min(b.bottom+5,innerHeight-L.offsetHeight-M))+'px';
}
function bookingV2PierRouteToggle(key){
  _bkRouteDDOpen=(_bkRouteDDOpen===key)?'':key;
  document.querySelectorAll('[data-routedd]').forEach(w=>{ const on=w.dataset.routedd===_bkRouteDDOpen;
    w.querySelector('[data-list]').style.display=on?'grid':'none';
    w.querySelector('[aria-haspopup]').setAttribute('aria-expanded',String(on)); });
  bookingV2PierRoutePlace();
}
function bookingV2PierRoutePick(key,id){ _bkRouteDDOpen=''; _BK_ROUTEDD_SET[key](id); }
if(typeof document!=='undefined' && document.addEventListener){
  document.addEventListener('mousedown',function(e){
    if(_bkRouteDDOpen && !(e.target.closest && e.target.closest('[data-routedd]'))) bookingV2PierRouteToggle(_bkRouteDDOpen);
  },true);
  document.addEventListener('keydown',function(e){
    if(_bkRouteDDOpen && e.key==='Escape'){ e.stopPropagation(); bookingV2PierRouteToggle(_bkRouteDDOpen); }
  },true);
  document.addEventListener('scroll',function(e){
    if(_bkRouteDDOpen && !(e.target.closest && e.target.closest('[data-list]'))) bookingV2PierRoutePlace();
  },true);
  if(typeof window!=='undefined' && window.addEventListener) window.addEventListener('resize',bookingV2PierRoutePlace);
}
