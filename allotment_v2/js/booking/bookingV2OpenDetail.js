// ═══════════════════════════════════════════════════════════════
// P3 · Booking Detail · view / FOC approval / cancel / edit
// ═══════════════════════════════════════════════════════════════
function bookingV2OpenDetail(id){
  if(bkLimProg()) return;   /* §bkLim */
  if(!id) return;
  if(typeof laPierScoped==='function' && laPierScoped()){ const _b=(SB_BOOKINGS||[]).find(x=>x&&x.id===id); if(_b && !laBkOk(_b)){ alert('This booking belongs to another pier.'); return; } }   /* §pierScope */
  /* §bkNavMatch (2026-12-15) · owner: a boat booking opened while on "Transfer & City Tour" kept that menu lit ("สองแถบนี้ใช้อันเดียวกันเหรอ").
     Both menus are the same Booking page with a filter. A booking opens under the menu it belongs to: Transfer only / land trips →
     Transfer & City Tour, boat trips → Booking (laOpenBooking switches the menu, then calls back here with it matching). */
  try{
    const _bk=(SB_BOOKINGS||[]).find(x=>x&&x.id===id);
    if(_bk && typeof laOpenBooking==='function' && typeof _bkV2CityTourOnly!=='undefined'){
      const _land=_bk.bookingType==='transfer_only' || (typeof laIsLandRoute==='function' && (_bk.trips||[]).length>0 && (_bk.trips||[]).every(t=>laIsLandRoute(t.routeId)));
      const _lim=typeof window.laLimited==='function' && window.laLimited('lim-bkct');
      if(!_lim && _land!==!!_bkV2CityTourOnly && !bookingV2OpenDetail._switching){
        bookingV2OpenDetail._switching=true;
        try{ laOpenBooking({citytour:_land, detail:id}); }finally{ bookingV2OpenDetail._switching=false; }
        return;
      }
    }
  }catch(_){}
  try{ const _m=bookingV2ListMark(); if(_m) _bkV2.listMark=_m; }catch(_){}   /* §vcBack */
  _bkV2.detailId = id;
  bookingV2Render();
  // scroll top
  try { document.querySelector('main')?.scrollTo({top:0,behavior:'instant'}); } catch(e){}
  window.scrollTo({top:0});
}
/* §vcBack (2026-12-03) · owner: "กด VC เข้าไปดู แล้วพอกดกลับ มันจะเด้งกลับเป็นอันบนเลย"
   Opening a booking (the VC button on By trip, a row in All bookings) swaps the whole list for the detail page and scrolls to
   the top; "Back to list" drew the list again from the top, so the person scrolled down to find their place every time.
   Before the list goes away, remember where it was: the row that was clicked (and the other rows on screen, in case that one
   is gone by then) with its height on screen, plus every scrolled box (the same snapshot _laRerender keeps). On the way back
   (the Back button, or the browser's Back through §vcBack in 11-router.js) the list is drawn, then that row is put back at the
   same height, so a booking another desk added above it while the detail was open does not shift the view. Only when the list
   is the same tab / day / programme as when it was left. Put again a few times while the board settles (its sticky header and
   late layout move rows); stops as soon as the person scrolls themself (_laUserMoveAt, §scrollYank). */
function bookingV2ListMark(){
  if(typeof _bkV2==='undefined' || !_bkV2 || _bkV2.detailId || _bkV2.newBooking) return null;
  const host=document.getElementById('bkv2-host');
  if(!host || !host.querySelector('.bkv2-topcard')) return null;   // the list is not what is on screen
  let list=[];
  try{ if(typeof _laAnchorSnap==='function') list=_laAnchorSnap()||[]; }catch(_){}
  try{   // the clicked row first · window.event = the click that called bookingV2OpenDetail
    const ev=window.event, t=ev&&ev.target, tr=(t&&t.closest)?t.closest('tr[data-al]'):null;
    if(tr && host.contains(tr)){
      const key=tr.getAttribute('data-al'); let n=0;
      const rows=document.querySelectorAll('.view.active tr[data-al]');
      for(let i=0;i<rows.length;i++){ if(rows[i].getAttribute('data-al')===key) n++; if(rows[i]===tr) break; }
      list=[{id:key, n:n, top:tr.getBoundingClientRect().top}].concat(list);
    }
  }catch(_){}
  const mn=document.querySelector('main');
  return { tab:_bkV2.tab, date:_bkV2.filterDate, route:_bkV2.filterRoute, list:list,
           inner:(typeof _laScrollSnap==='function'?_laScrollSnap():[]), sc:mn?mn.scrollTop:0, scw:window.scrollY||0 };
}
function bookingV2ListBack(){
  const m=_bkV2.listMark; _bkV2.listMark=null;
  if(!m || _bkV2.detailId || _bkV2.newBooking) return false;
  if(m.tab!==_bkV2.tab || m.date!==_bkV2.filterDate || m.route!==_bkV2.filterRoute) return false;
  /* own row hold, not _laAnchorBack: that one treats any scroll since its last put as the person's own and keeps it, and the
     browser's Back restores the old page offset by itself (history.scrollRestoration) right after popstate · with new rows
     above, that offset is the wrong row. The person's own scrolling is told apart by real input (_laUserMoveAt) instead. */
  const t0=Date.now(), list=(m.list&&m.list.length)?m.list:[];
  let held=false;
  const put=()=>{ try{
    if(_bkV2.detailId || _bkV2.newBooking) return;            // opened something else meanwhile
    if(typeof _laScrollBack==='function') _laScrollBack(m.inner);
    for(let i=0;i<list.length;i++){
      const a=list[i], r=(typeof _laAnchorFind==='function')?_laAnchorFind(a):null; if(!r) continue;
      const d=r.getBoundingClientRect().top-a.top;
      if(Math.abs(d)>=1){
        const mn=document.querySelector('main'), useMain=!!(mn && mn.scrollHeight>mn.clientHeight+1 && !(window.scrollY>0) && mn.scrollTop>0);
        if(useMain) mn.scrollTop+=d; else window.scrollTo(window.scrollX||0, (window.scrollY||0)+d);
      }
      held=true; return;
    }
    if(held) return;                                         // held a row before · it is only redrawing · don't jump to the old number
    const mn=document.querySelector('main'); if(mn && m.sc) mn.scrollTop=m.sc;
    if(m.scw) window.scrollTo(0, m.scw);
  }catch(_){} };
  put();
  requestAnimationFrame(()=>{ put(); requestAnimationFrame(put); });
  [80,250,600,1200].forEach(ms=>setTimeout(()=>{ if(typeof _laUserMoveAt!=='undefined' && _laUserMoveAt>t0) return; put(); }, ms));
  return true;
}
