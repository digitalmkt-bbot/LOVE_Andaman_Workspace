// Active locks on a trip · day-scope match exact date · month-scope match the month · skip locks past their per-date release cutoff
/* §bkOpenFast · one By-trip redraw asked this ~300 times, each a pass over every lock ever made (4,048 on 2026-12-09).
   bookingV2Render keeps an answer per trip for the length of one draw (window._bkV2LocksMemo); nothing writes a lock mid-draw. */
function bookingV2LocksFor(routeId, date){
  const memo = window._bkV2LocksMemo;
  if(memo){ const k = routeId + '|' + date; const hit = memo[k] || (memo[k] = bookingV2LocksForScan(routeId, date)); return hit.slice(); }
  return bookingV2LocksForScan(routeId, date);
}
function bookingV2LocksForScan(routeId, date){
  return SB_SEAT_LOCKS.filter(l => {
    /* §bkLock · ใบชนิดเรือทั้งลำไม่กันที่นั่งจากพูล · มันเอาเรือออกจากพูลไปแล้ว
       ถ้าปล่อยให้หลุดเข้ามา qty ของมันจะถูกหักจากที่นั่งซ้ำอีกรอบ (ดูเทส nodouble) */
    if(bookingV2IsBoatLock(l)) return false;
    if(l.routeId!==routeId || l.status!=='active') return false;
    // §lkBulk · ล็อกที่กินหลายวัน · เทียบวันที่จริง + วันในสัปดาห์ที่ติ๊กไว้
    if(bookingV2LockSpansDays(l)){
      const rg = bookingV2LockRange(l);
      if(!(rg.from && date >= rg.from && date <= rg.to)) return false;
      if(!bookingV2LockDowOk(l, date)) return false;
    } else if(l.date!==date){ return false; }
    /* §lkNoAuto · เลยกำหนดปล่อยไม่ตัดทิ้งแล้ว · ตัดเฉพาะรอบที่มีคนกดปล่อยจริง */
    if(bookingV2LockRoundReleased(l, date)) return false;
    return true;
  });
}
