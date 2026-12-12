/* ══ §lockMissAsk (2026-12-12) · owner "ปรับ UI" on the native confirm "เอเจนต์นี้มี seat lock ที่ยังไม่ได้ใช้" ══════
   The save-time reminder used the browser's own confirm(): "ops.loveandaman.com says", OK / Cancel, and the text had to
   explain that Cancel meant "go back and press ใช้ lock ก่อน". Now an in-app sheet in the Re-confirm look (navy #000F4C,
   cyan #00BCDF, Inter) with the two real choices as buttons:
     · "⚡ ใช้ lock ก่อน"            → draws the lock for every trip listed (bookingV2AutoDrawLocks, the server's proposal
                                       when it has answered) and leaves the form open to check before saving again
     · "จองจาก pool ทั่วไป"          → onPool(): the caller saves again, skipping this one question
     · ✕ / Esc / click outside        → nothing happens, back to the form (same as the old Cancel)
   rows: [{ idx, route, date, free, pax }] */
function bookingV2LockMissAsk(rows, onPool){
  rows = Array.isArray(rows) ? rows : [];
  var old = document.getElementById('bk-lkm'); if(old) try{ old.remove(); }catch(_){}
  var e = function(x){ return String(x==null?'':x).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  if(!document.getElementById('bk-lkm-css')){
    var st = document.createElement('style'); st.id = 'bk-lkm-css';
    st.textContent = ''
      + '#bk-lkm{position:fixed;inset:0;z-index:100050;background:rgba(0,15,76,.38);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:18px;font-family:Inter,"Noto Sans Thai",system-ui,sans-serif;animation:bkLkmFade .14s ease-out}'
      + '@keyframes bkLkmFade{from{opacity:0}to{opacity:1}}@keyframes bkLkmUp{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:none}}'
      + '#bk-lkm .lkm-card{width:520px;max-width:100%;max-height:calc(100vh - 36px);overflow:auto;background:#fff;border-radius:18px;box-shadow:0 24px 60px rgba(0,15,76,.28),0 2px 8px rgba(0,15,76,.08);animation:bkLkmUp .18s ease-out}'
      + '#bk-lkm .lkm-hd{display:flex;gap:14px;align-items:flex-start;padding:22px 22px 14px;position:relative}'
      + '#bk-lkm .lkm-ic{flex:0 0 44px;height:44px;border-radius:12px;background:#FFF4E0;color:#B45309;display:flex;align-items:center;justify-content:center}'
      + '#bk-lkm .lkm-k{font-size:10.5px;font-weight:700;letter-spacing:.14em;color:#00A3C4;text-transform:uppercase}'
      + '#bk-lkm .lkm-t{font-size:17px;font-weight:800;color:#000F4C;line-height:1.35;margin-top:3px}'
      + '#bk-lkm .lkm-s{font-size:13px;color:#5B6478;line-height:1.55;margin-top:5px}'
      + '#bk-lkm .lkm-x{position:absolute;top:14px;right:14px;width:32px;height:32px;border-radius:9px;border:none;background:transparent;color:#8A93A6;font-size:20px;line-height:1;cursor:pointer}'
      + '#bk-lkm .lkm-x:hover{background:#F1F4F9;color:#000F4C}'
      + '#bk-lkm .lkm-list{margin:0 22px;border:1px solid #E6EAF2;border-radius:12px;background:#F6F8FB;overflow:hidden}'
      + '#bk-lkm .lkm-row{display:grid;grid-template-columns:1fr auto;gap:4px 12px;align-items:center;padding:11px 14px}'
      + '#bk-lkm .lkm-row+.lkm-row{border-top:1px solid #E6EAF2}'
      + '#bk-lkm .lkm-rn{font-size:14px;font-weight:700;color:#000F4C;min-width:0}'
      + '#bk-lkm .lkm-rd{font-size:12px;color:#5B6478;grid-column:1}'
      + '#bk-lkm .lkm-rd b{font-weight:600;color:#2A3350}'
      + '#bk-lkm .lkm-free{grid-column:2;grid-row:1 / span 2;font-size:12.5px;font-weight:800;color:#9A4A00;background:#FFEBC8;border-radius:999px;padding:5px 11px;white-space:nowrap}'
      + '#bk-lkm .lkm-note{margin:12px 22px 0;font-size:12px;color:#5B6478;line-height:1.55;display:flex;gap:7px}'
      + '#bk-lkm .lkm-note i{font-style:normal;color:#00A3C4;font-weight:800}'
      + '#bk-lkm .lkm-ft{display:grid;grid-template-columns:1fr 1.25fr;gap:10px;padding:18px 22px 20px}'
      + '#bk-lkm .lkm-b{min-height:48px;border-radius:12px;font:700 14px Inter,"Noto Sans Thai",system-ui,sans-serif;cursor:pointer;padding:8px 14px;line-height:1.25}'
      + '#bk-lkm .lkm-b small{display:block;font-size:11px;font-weight:500;opacity:.78;margin-top:2px}'
      + '#bk-lkm .lkm-pool{background:#fff;color:#000F4C;border:1.5px solid #CBD3E1}'
      + '#bk-lkm .lkm-pool:hover{border-color:#000F4C;background:#F6F8FB}'
      + '#bk-lkm .lkm-use{background:#000F4C;color:#fff;border:none;box-shadow:0 4px 14px rgba(0,15,76,.22)}'
      + '#bk-lkm .lkm-use:hover{background:#0A1E6B}'
      + '#bk-lkm .lkm-use span{color:#00DCFF}'
      + '@media(max-width:520px){#bk-lkm .lkm-ft{grid-template-columns:1fr}#bk-lkm .lkm-use{order:-1}}';
    document.head.appendChild(st);
  }
  var tot = rows.reduce(function(s,r){ return s + (Number(r.free)||0); }, 0);
  var lockSvg = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/><circle cx="12" cy="16" r="1.3" fill="currentColor"/></svg>';
  var ov = document.createElement('div'); ov.id = 'bk-lkm';
  ov.setAttribute('role','dialog'); ov.setAttribute('aria-modal','true'); ov.setAttribute('aria-labelledby','bk-lkm-t');
  ov.innerHTML = '<div class="lkm-card">'
    + '<div class="lkm-hd"><div class="lkm-ic">'+lockSvg+'</div><div style="min-width:0;padding-right:26px">'
      + '<div class="lkm-k">Seat lock · ยังไม่ได้ใช้</div>'
      + '<div class="lkm-t" id="bk-lkm-t">เอเจนต์นี้มีที่นั่ง lock ว่างอยู่'+(tot?(' '+tot+' ที่'):'')+'</div>'
      + '<div class="lkm-s">booking นี้ยังไม่ได้ดึงจาก lock · ถ้าจองต่อ ระบบจะตัดที่นั่งจาก pool ทั่วไป และ lock ของเอเจนต์จะยังค้างอยู่</div>'
    + '</div><button type="button" class="lkm-x" data-k="x" aria-label="ปิด">×</button></div>'
    + '<div class="lkm-list">' + rows.map(function(r){
        return '<div class="lkm-row"><div class="lkm-rn">'+e(r.route)+'</div>'
          + '<div class="lkm-free">lock ว่าง '+e(r.free)+' ที่</div>'
          + '<div class="lkm-rd"><b>'+e(r.dateLabel||r.date)+'</b>'+(r.pax?(' · booking นี้ '+e(r.pax)+' คน'):'')+'</div></div>';
      }).join('') + '</div>'
    + '<div class="lkm-note"><i>i</i><span>กด "ใช้ lock ก่อน" ระบบจะดึง lock ให้อัตโนมัติ แล้วกลับไปที่ฟอร์มให้ตรวจก่อนกดบันทึกอีกครั้ง</span></div>'
    + '<div class="lkm-ft">'
      + '<button type="button" class="lkm-b lkm-pool" data-k="pool">จองจาก pool ทั่วไป<small>ไม่ใช้ lock · lock ยังค้างไว้</small></button>'
      + '<button type="button" class="lkm-b lkm-use" data-k="use"><span>⚡</span> ใช้ lock ก่อน<small>ดึงจาก lock ของเอเจนต์</small></button>'
    + '</div></div>';
  document.body.appendChild(ov);
  var onKey = function(ev){ if(ev.key==='Escape'){ ev.preventDefault(); close(); } };
  var close = function(){ document.removeEventListener('keydown', onKey, true); try{ ov.remove(); }catch(_){} };
  document.addEventListener('keydown', onKey, true);
  ov.addEventListener('click', function(ev){ if(ev.target===ov) close(); });
  ov.querySelector('[data-k="x"]').onclick = close;
  ov.querySelector('[data-k="pool"]').onclick = function(){ close(); try{ if(typeof onPool==='function') onPool(); }catch(err){ console.warn('bookingV2LockMissAsk', err); } };
  ov.querySelector('[data-k="use"]').onclick = function(){
    close();
    try{
      rows.forEach(function(r){ if(r.idx!=null && typeof bookingV2AutoDrawLocks==='function') bookingV2AutoDrawLocks(r.idx); });
      if(typeof laSaveToast==='function') laSaveToast({ kind:'neutral', ic:'⚡', title:'ดึง lock ให้แล้ว', sub:'ตรวจจำนวนที่ดึงในฟอร์ม แล้วกดบันทึกอีกครั้ง', dur:4200 });
      setTimeout(function(){ var c=document.querySelector('[onclick^="bookingV2AutoDrawLocks"]'); if(c && c.scrollIntoView) c.scrollIntoView({behavior:'smooth', block:'center'}); }, 120);
    }catch(err){ console.warn('bookingV2LockMissAsk', err); }
  };
  try{ ov.querySelector('[data-k="use"]').focus(); }catch(_){}
}
