/* ══════════════════════════════════════════════════════════════════════════
   §deskView (2026-12-22) · owner: "ตัวที่เป็นหน้ามือถือ พอเปิดเบราว์เซอร์
   สามารถทำให้กดเป็น Version desktop ได้ไหม"

   หน้ามือถือของแอปนี้ไม่ใช่อีกเว็บหนึ่ง · เป็นหน้าเดียวกันที่ CSS (@media max-width)
   กับ JS (innerWidth / matchMedia) จัดใหม่เมื่อจอแคบ → ถ้าบอกเบราว์เซอร์ว่าหน้านี้
   กว้าง 1280 ทุกกฎจอแคบจะไม่ทำงาน ได้หน้าเดสก์ท็อปทั้งหน้า ย่อให้พอดีจอ ซูมสองนิ้วได้
   (วิธีเดียวกับ "ขอเว็บไซต์เวอร์ชันเดสก์ท็อป" ของเบราว์เซอร์ แต่จำไว้ให้ ไม่ต้องกดทุกครั้ง)

   ไฟล์นี้ต้องอยู่ต่อจาก <meta name="viewport"> ใน <head> · ตั้งความกว้างก่อนวาดจอครั้งแรก
   จำค่าใน localStorage ต่อเครื่อง · เปลี่ยนโหมด = โหลดหน้าใหม่ (JS หลายจุดอ่านความกว้างตอนเริ่ม)
   เครื่องจอใหญ่ (คอม) กับโหมด ?embed=1 = ไม่ทำอะไรเลย
   revert = ลบ <script> ของไฟล์นี้ออกจาก allotment_v2.html
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  var KEY='la_desk_view', W=1280;
  function small(){ try{ var s=window.screen||{}; var m=Math.min(s.width||9999, s.height||9999); return m>0 && m<=820; }catch(_){ return false; } }
  function on(){ try{ return localStorage.getItem(KEY)==='1'; }catch(_){ return false; } }
  if(window.__laEmbed || !small()){ window.laDeskView=function(){}; return; }
  var desk=on();
  if(desk){
    try{
      var mt=document.querySelector('meta[name="viewport"]');
      if(mt) mt.setAttribute('content','width='+W+', viewport-fit=cover');
      document.documentElement.classList.add('la-deskview');
    }catch(_){}
  }
  window.laDeskView=function(want){
    try{ if(want) localStorage.setItem(KEY,'1'); else localStorage.removeItem(KEY); }catch(_){}
    try{ location.reload(); }catch(_){}
  };
  var ICO_PC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
  var ICO_PH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M11 18.5h2"/></svg>';
  function css(){
    if(document.getElementById('la-deskview-css')) return;
    var st=document.createElement('style'); st.id='la-deskview-css';
    st.textContent=
      /* ปุ่มในลิ้นชักเมนู (โหมดมือถือ) */
      '.la-dv-btn{display:flex;align-items:center;gap:9px;margin:10px 4px 4px;padding:11px 12px;border-radius:12px;cursor:pointer;'+
        'font:700 13px/1.2 Inter,"IBM Plex Sans Thai",sans-serif;color:#000F4C;background:#E6F8FC;border:1px solid #9FE3F1;'+
        '-webkit-tap-highlight-color:transparent;flex:none}'+
      '.la-dv-btn svg{width:18px;height:18px;flex:none;color:#00A5C4}'+
      '.la-dv-btn small{display:block;font-weight:500;font-size:10.5px;color:#5A6685;margin-top:2px}'+
      '.la-dv-btn:active{transform:scale(.98)}'+
      /* ปุ่มลอย "กลับหน้ามือถือ" (โหมดเดสก์ท็อปบนมือถือ) · หน้าถูกย่อราว 3 เท่า จึงต้องตัวใหญ่ */
      '.la-dv-back{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9000;'+
        'display:flex;align-items:center;gap:12px;padding:16px 28px;border-radius:999px;cursor:pointer;border:none;'+
        'font:800 28px/1 Inter,"IBM Plex Sans Thai",sans-serif;color:#fff;background:#000F4C;'+
        'box-shadow:0 10px 30px rgba(0,15,76,.35);-webkit-tap-highlight-color:transparent;opacity:.94}'+
      '.la-dv-back svg{width:34px;height:34px;color:#00BCDF}'+
      '.la-dv-back .x{margin-left:8px;padding-left:16px;border-left:2px solid rgba(255,255,255,.25);font-weight:600;font-size:30px;line-height:1;opacity:.8}'+
      '.la-dv-back.min{padding:16px 18px;opacity:.75}.la-dv-back.min b,.la-dv-back.min .x{display:none}'+
      '@media print{.la-dv-back,.la-dv-btn{display:none !important}}';
    document.head.appendChild(st);
  }
  function build(){
    try{
      css();
      if(desk){
        if(document.getElementById('la-dv-back')) return;
        var b=document.createElement('button'); b.type='button'; b.id='la-dv-back'; b.className='la-dv-back';
        b.innerHTML=ICO_PH+'<b>กลับหน้ามือถือ</b><span class="x" title="ย่อปุ่ม">×</span>';
        try{ if(sessionStorage.getItem('la_dv_min')==='1') b.classList.add('min'); }catch(_){}
        b.addEventListener('click',function(e){
          var x=e.target && e.target.closest ? e.target.closest('.x') : null;
          if(x){ b.classList.add('min'); try{ sessionStorage.setItem('la_dv_min','1'); }catch(_){} return; }
          window.laDeskView(false);
        });
        document.body.appendChild(b);
      }else{
        if(document.getElementById('la-dv-btn')) return;
        var sb=document.querySelector('.sidebar'); if(!sb) return;
        var d=document.createElement('div'); d.id='la-dv-btn'; d.className='la-dv-btn'; d.setAttribute('role','button');
        d.innerHTML=ICO_PC+'<span>Desktop version<small>ดูหน้าจอแบบคอมพิวเตอร์</small></span>';
        d.addEventListener('click',function(){ window.laDeskView(true); });
        var ft=sb.querySelector('.sidebar-footer');
        if(ft) sb.insertBefore(d, ft); else sb.appendChild(d);
      }
    }catch(_){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
