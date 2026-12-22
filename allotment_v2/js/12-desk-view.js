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
  /* §deskViewLand (2026-12-22) · owner (iPhone จริง แนวนอน): "ปรับป๊อปอัพ ปรับหน้าจอ ให้เล็กลงหน่อย"
     แนวนอนจอกว้าง 926 แต่สูงแค่ 428 · ถ้ายังบอกว่าหน้ากว้าง 1280 ทุกอย่างถูกขยาย 0.72 เท่า
     เห็นหน้าได้สูงแค่ราว 590px → แถบหัวซ้อนกัน ปุ่มลอยใหญ่คับจอ
     → แนวนอนใช้ความกว้างที่ทำให้เห็นสูงราว 800px (iPhone ≈ 1700) · แนวตั้ง 1280 เท่าเดิม
     --la-dv-k = หน้าถูกย่อกี่เท่า · ปุ่มลอยคูณค่านี้ ขนาดที่ตาเห็นจึงเท่ากันทั้งสองแนว */
  var curW=0;
  function apply(){
    try{
      var s=window.screen||{}, lo=Math.max(s.width||0,s.height||0), sh=Math.min(s.width||0,s.height||0);
      var land=false;
      try{ land = window.matchMedia ? window.matchMedia('(orientation: landscape)').matches : (window.innerWidth>window.innerHeight); }catch(_){}
      var w = land ? Math.max(W, Math.min(1920, Math.round(800*lo/(sh||1)/20)*20)) : W;
      var k = w/((land?lo:sh)||w);
      document.documentElement.style.setProperty('--la-dv-k', String(Math.round(k*100)/100));
      if(w===curW) return;
      curW=w;
      var mt=document.querySelector('meta[name="viewport"]');
      if(mt) mt.setAttribute('content','width='+w+', viewport-fit=cover');
    }catch(_){}
  }
  if(desk){
    try{ document.documentElement.classList.add('la-deskview'); }catch(_){}
    apply();
    window.addEventListener('orientationchange', function(){ apply(); setTimeout(apply,250); });
    window.addEventListener('resize', apply);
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
      /* ปุ่มลอย "กลับหน้ามือถือ" (โหมดเดสก์ท็อปบนมือถือ) · มุมขวาล่าง ไม่ทับกลางจอ
         ทุกขนาดคูณ --la-dv-k (หน้าถูกย่อกี่เท่า) → ที่ตาเห็นราวตัวหนังสือ 10px ทั้งแนวตั้งและแนวนอน */
      '.la-dv-back{--k:var(--la-dv-k,3);position:fixed;right:calc(10px*var(--k));bottom:calc(10px*var(--k) + env(safe-area-inset-bottom));z-index:9000;'+
        'display:flex;align-items:center;gap:calc(5px*var(--k));padding:calc(6px*var(--k)) calc(10px*var(--k));border-radius:999px;cursor:pointer;border:none;'+
        'font:700 calc(10px*var(--k))/1 Inter,"IBM Plex Sans Thai",sans-serif;color:#fff;background:#000F4C;'+
        'box-shadow:0 calc(3px*var(--k)) calc(10px*var(--k)) rgba(0,15,76,.3);-webkit-tap-highlight-color:transparent;opacity:.88}'+
      '.la-dv-back svg{width:calc(13px*var(--k));height:calc(13px*var(--k));color:#00BCDF}'+
      '.la-dv-back .x{margin-left:calc(3px*var(--k));padding-left:calc(7px*var(--k));border-left:calc(1px*var(--k)) solid rgba(255,255,255,.25);font-weight:600;font-size:calc(13px*var(--k));line-height:.8;opacity:.8}'+
      '.la-dv-back.min{padding:calc(7px*var(--k));opacity:.6}.la-dv-back.min b,.la-dv-back.min .x{display:none}'+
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
