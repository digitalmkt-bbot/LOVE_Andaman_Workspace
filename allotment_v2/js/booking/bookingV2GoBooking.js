/* §goBk (2026-11-04) · owner: "ลค B2B เลื่อนวัน แล้วกดปุ่ม ไปดูบุคกิ้งที่เลื่อนวัน ไปหน้านั้นจริง แต่ต้องเลื่อนหาอีก · ควรไปแล้วเด้งเจอบุคกิ้งนั้นเลย"
   ไปวันนั้น → รอหน้าวาดเสร็จ → เลื่อนแถวของใบนั้นมากลางจอ + กระพริบเหลือง
   หาไม่เจอเพราะตัวกรองท่า/กลุ่มเส้นทางซ่อนอยู่ = ล้างตัวกรองให้แล้วหาอีกรอบ · ยังไม่เจอก็บอก (ไม่เงียบ) */
/* §bkSaveGo (2026-12-15) · owner: "เวลาจองเสร็จ เด้งวันที่เดินทาง ควรเด้งไปที่โปรแกรมที่จองด้วย"
   opts (optional, 3rd arg) · used by bookingV2CommitBooking after a new booking is saved
     rid   the booked programme: a pier / family filter that would hide it is moved to that programme's pier BEFORE the
           first draw (the person had "Tub Lamu" on and booked Panwa → lands on Panwa, not on a page without the booking)
     tries how long to look (× 120 ms) · a fresh save may wait for the day to load from the server
   The look stops on its own when the person has moved on (form reopened after a refused save, a detail opened, other tab). */
function bookingV2GoBooking(date, bkId, opts){
  if(typeof bookingV2Tab2PickDay!=='function') return;
  opts=opts||{};
  if(opts.rid){ try{
    var _rt=(typeof getRoute==='function'?getRoute(opts.rid):null)||((typeof ROUTES!=='undefined'&&ROUTES)||[]).find(function(r){ return r&&r.id===opts.rid; });
    var _mine=(typeof laMyPier==='function')&&laMyPier();
    if(!_mine && _bkV2T2Pier!=='all' && (!_rt || _rt.pier!==_bkV2T2Pier)) _bkV2T2Pier=(_rt&&_rt.pier)||'all';
    if(_bkV2T2Family && typeof bookingV2RouteFamily==='function' && ((bookingV2RouteFamily(opts.rid)||{}).id)!==_bkV2T2Family) _bkV2T2Family='';
  }catch(_){} }
  var maxN=Math.max(25, +opts.tries||0);
  if(!document.getElementById('t2-goflash-css')){ var st=document.createElement('style'); st.id='t2-goflash-css';
    st.textContent='@keyframes t2GoFlash{0%,35%{background:#FFE58A}100%{background:transparent}}tr.t2-goflash>td{animation:t2GoFlash 3.2s ease}tr.t2-goflash{outline:2px solid #E0A800;outline-offset:-2px}';
    document.head.appendChild(st); }
  bookingV2Tab2PickDay(date);
  var id=String(bkId||''), q=(window.CSS&&CSS.escape)?CSS.escape(id):id.replace(/"/g,'\\"'), n=0, cleared=false;
  (function seek(){
    if(typeof _bkV2!=='undefined' && _bkV2 && (_bkV2.tab!=='bytrip' || _bkV2.newBooking || _bkV2.detailId)) return;   /* moved on */
    var tr=document.querySelector('tr.t2-row[data-al="'+q+'"]')||document.querySelector('tr.t2-row[data-al^="'+q+'#"]');
    if(tr){
      /* หน้าเพิ่งวาด · ตัวคืนตำแหน่งเลื่อน (bookingV2KeepScroll) อาจดึงกลับในเฟรมถัดไป → เลื่อนซ้ำอีกครั้ง */
      /* §bkSaveGo · opts.rid (after a save): the day is often drawn again in the next second or two (server answers, layer view)
         → keep putting the programme back on screen and the flash on the new row until ~2.5 s, unless the person scrolls first */
      var moved=false, done=false, stop=function(){ moved=true; };
      if(opts.rid) ['wheel','touchstart','keydown','mousedown'].forEach(function(ev){ window.addEventListener(ev, stop, {once:true, passive:true, capture:true}); });
      var go=function(){ try{ var t2=document.querySelector('tr.t2-row[data-al="'+q+'"]')||document.querySelector('tr.t2-row[data-al^="'+q+'#"]')||tr;
        if(!done && !t2.classList.contains('t2-goflash')) t2.classList.add('t2-goflash');   /* the page was redrawn meanwhile: flash the new row */
        if(moved) return;
        /* the programme's title band at the top with the booking below it, when both fit on screen */
        var band=null; if(opts.rid){ var tb=t2.closest('table'); (tb?tb.querySelectorAll('tr.t2-pband'):[]).forEach(function(b){ if(b.compareDocumentPosition(t2) & 4) band=b; }); }
        if(band && (t2.getBoundingClientRect().bottom - band.getBoundingClientRect().top) < window.innerHeight*0.75){
          var hd=band.closest('table') && band.closest('table').querySelector('thead'); (hd && (band.getBoundingClientRect().top - hd.getBoundingClientRect().bottom) < 8 ? hd : band).scrollIntoView({block:'start'});
        } else t2.scrollIntoView({block:'center'});
      }catch(_){} };
      go(); (opts.rid ? [250, 700, 1200, 1800, 2500] : [250, 700]).forEach(function(ms){ setTimeout(go, ms); });
      setTimeout(function(){ done=true; ['wheel','touchstart','keydown','mousedown'].forEach(function(ev){ window.removeEventListener(ev, stop, {capture:true}); });
        document.querySelectorAll('tr.t2-goflash').forEach(function(t3){ t3.classList.remove('t2-goflash'); }); }, opts.rid ? 4000 : 3000);
      return;
    }
    if(n===4 && !cleared && ((typeof _bkV2T2Pier!=='undefined' && _bkV2T2Pier!=='all') || (typeof _bkV2T2Family!=='undefined' && _bkV2T2Family))){
      cleared=true; try{ _bkV2T2Pier='all'; _bkV2T2Family=''; }catch(_){} if(typeof bookingV2RenderKeep==='function') bookingV2RenderKeep();
    }
    if(++n<maxN){ setTimeout(seek, 120); return; }
    try{ if(typeof laSaveToast==='function') laSaveToast({kind:'neutral', title:'Booking not on this page', sub:id+' · '+date}); }catch(_){}
  })();
}
