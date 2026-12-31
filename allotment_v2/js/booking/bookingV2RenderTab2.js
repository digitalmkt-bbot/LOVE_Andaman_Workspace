function bookingV2RenderTab2(){
  try{ requestAnimationFrame(function(){ try{ btCuFit(); }catch(_){} }); }catch(_){}   /* §cuFit · ผู้เรียกเอา HTML ไปวางก่อนเฟรมถัดไป */
  if(typeof bookingV2HealOvnLegs==='function') bookingV2HealOvnLegs();   // §OVN · a return leg must never carry a pickup
  /* §ovnSpan · ตัวซ่อมเดิมผมไปแขวนไว้ใน renderVanJobs ซึ่งทำงานต่อเมื่อเปิดหน้าใบงานรถ
     ใบค้างเกาะเป็นเรื่องของเรือ คนที่ต้องเห็นคือคนจ่ายเรือ · ย้ายมาที่หน้า By trip */
  if(typeof bkOvnHealSpans==='function') bkOvnHealSpans();     // §ovnSpan · จองเรือให้ครบช่วงของใบค้างเกาะ
  const esc = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const P = (pax,k)=> bookingV2PaxTot(pax||{}, k);
  // §cityTourView · land trips never need a boat · force off regardless of a stale toggle from the marine page
  const boatMode = !_bkV2CityTourOnly && !!_bkV2.boatAssignMode;   // Boat Assign mode → extra Boat column + auto-assign
  const vanMode = !!_bkV2.vanAssignMode;     // Van Assign mode → extra Van column + pickup time + job order
  const rcMode = !!_bkV2.reconfirmMode;      // Re-Confirm mode → extra Re-confirm column
  const date = bookingV2Tab2ActiveDate();
  // Page-local wording: "same drop-off" at a NoTransfer pier is self-return,
  // even when the trip retains KL for its sold rate. Other pages keep their helpers.
  const bookingV2SelfLegLabel=(bk,d)=>bookingV2ByTripVanFacts(bk,'',d).selfReturn
    ? 'มาเอง · กลับเอง' : window.bookingV2SelfLegLabel(bk,d);
  const bookingV2SelfLegTip=(bk,d)=>bookingV2ByTripVanFacts(bk,'',d).selfReturn
    ? 'ลูกค้ามาเองและกลับเอง · ไม่ต้องจัดรถทั้งสองขา' : window.bookingV2SelfLegTip(bk,d);
  /* §opsByTrip (Q47) · the day's counts, prep and not-yet-arranged boat/van figures come from the server (js/ops/72-ops-by-trip.js); null = legacy counts them */
  const _srvRaw0 = (typeof window.laOpsByTripFor==='function') ? window.laOpsByTripFor(date, !!_bkV2CityTourOnly) : null;
  /* §lavoyaPage · the server's marine day holds Lavoya too: each page gets its own part (figures in Programmes / Notice were both pages' together) */
  const _srvRaw = (_srvRaw0 && !_bkV2CityTourOnly && typeof window.laOpsByTripPage==='function')
    ? window.laOpsByTripPage(_srvRaw0, (typeof _bkV2LavoyaOnly!=='undefined' && _bkV2LavoyaOnly) ? 'rawai' : 'norawai') : _srvRaw0;
  /* §pierNotice2 (2026-12-03) · the pier filter (admin chose Ranong …) cuts the Notice and the Van / Boat / Re-confirm counts too;
     the day header stays the whole day (_srvRaw). A pier login's answer is already cut (§pierNotice). */
  /* §noticePhuket · Panwa / Tub Lamu filter → Notice shows both Phuket piers (no Ranong); All = all piers; Ranong = Ranong only; pier login = own pier */
  const _pfMine = (typeof laMyPier==='function') && laMyPier();
  const _pfSel = _pfMine || ((_bkV2T2Pier==='panwa'||_bkV2T2Pier==='tublamu') ? 'phuket' : (_bkV2T2Pier || 'all'));
  const _pfOk = rid => { if(typeof laRouteIdOk==='function' && !laRouteIdOk(rid)) return false; if(_pfSel==='all') return true; const _r=(typeof getRoute==='function')?getRoute(rid):null; if(!_r) return false; return _pfSel==='phuket' ? _r.pier!=='ranong' : _r.pier===_pfSel; };
  const _srv = (_srvRaw && _pfSel!=='all' && typeof window.laOpsByTripCut==='function') ? window.laOpsByTripCut(_srvRaw, _pfSel) : _srvRaw;
  // By-trip owns exactly one operational date; it must not trigger a broad
  // booking-window preload merely to populate this manifest.
  const dayLoad=typeof bookingV2OpsEnsureDay==='function' ? bookingV2OpsEnsureDay(date) : null;
  /* §btLoadJump · one redraw per burst of answers, after the person stops scrolling, scroll kept (bookingV2RenderKeep.js) */
  /* §btLoadJump · the day's bookings are still on their way: say so, instead of an empty day the person starts scrolling */
  const _dayLoading = !!dayLoad && typeof bookingV2OpsDayStatus==='function' && bookingV2OpsDayStatus(date)==='loading';
  if(dayLoad) dayLoad.then(function(j){
    if(!j) return;
    const still=()=>_bkV2.tab==='bytrip' && bookingV2Tab2ActiveDate()===date && !_bkV2.newBooking && !_bkV2.detailId;
    if(typeof bookingV2RedrawAfterLoad==='function') bookingV2RedrawAfterLoad(still); else if(still()) bookingV2Render();
  });
  /* §btLoadJump · once the day is in, the days either side are read quietly, so ‹ › opens them at once (since §calDayOnly nothing
     else loads a whole month for this page any more). Nothing is drawn for them: the answers wait in the caches. */
  if(!dayLoad && typeof bookingV2OpsEnsureDay==='function'){
    const _pf=window._bkV2DayPrefetched=window._bkV2DayPrefetched||{};
    if(!_pf[date]){ _pf[date]=1;
      setTimeout(function(){ try{
        if(_bkV2.tab!=='bytrip' || bookingV2Tab2ActiveDate()!==date) return;
        [1,-1].forEach(function(n){ const d=new Date(date+'T00:00'); d.setDate(d.getDate()+n); const y=bookingV2LocalYMD(d);
          bookingV2OpsEnsureDay(y);
          if(typeof window.laOpsByTripFor==='function') window.laOpsByTripFor(y, !!_bkV2CityTourOnly); });
      }catch(_){} }, 1200);
    }
  }
  if(typeof bookingV2CharterBoatHeal==='function') bookingV2CharterBoatHeal(date);   // charter booking → ops.boatId = charterBoatId (assigned to its own boat · §59/§50)
  if(typeof bookingV2HealAltSplits==='function') bookingV2HealAltSplits(date);   // §altPickups · ALWAYS ensure auto van-splits exist for รับหลายจุด bookings (so they render as separate rows here too, not only in Van Assign)
  if(typeof bookingV2HealSelfArrivePickup==='function') bookingV2HealSelfArrivePickup(date);   // §self-arrive · ล้างเวลารับรถที่ค้างเมื่อสลับเป็น No-Transfer (เหลือ default "…at pier")
  if(vanMode && typeof bookingV2OpsVansDay==='function') bookingV2OpsVansDay(date);   // §opsHandoff · server van groups for the day (ops mode only; no-op otherwise)
  else { const _VS=window.laOps&&window.laOps.vanJobs; if(_VS&&typeof _VS.ensureStops==='function') _VS.ensureStops(date); }   // §btStops · จุดแวะของวันต้องขึ้นในโหมดปกติด้วย ไม่ใช่เฉพาะโหมดจัดรถ
  /* §roVanNames (2026-11-28) · โหมดอ่านอย่างเดียวไม่เคยโหลดรายชื่อรถ (โหลดเฉพาะตอนเปิดโหมดจัดรถ หรือหน้ารถอื่น ๆ)
     หัวกรุ๊ปที่มีรถแล้วจึงหาชื่อรถไม่เจอ และขึ้น "ยังไม่เลือกรถ" ทั้งที่การ์ด Van บอก all assigned (เจอใน login sales)
     ดึง GET /operations/vans (~30 ms) ครั้งเดียว แล้ววาดใหม่ตอนรายชื่อมาถึง */
  if(!vanMode){ try{ const _VJ=window.laOps&&window.laOps.vanJobs; if(_VJ&&typeof _VJ.ensureCatalogue==='function') _VJ.ensureCatalogue().then(function(ch){ if(ch){ const f=window.bookingV2RenderKeep||window.bookingV2Render; if(typeof f==='function') f(); } }); }catch(_){} }
  if(vanMode && typeof bookingV2VanGroupHeal==='function') bookingV2VanGroupHeal(date);   // keep grouped bookings' vanId in sync (safety net · prevents ตกบุคกิ้ง)
  const dObj = new Date(date + 'T00:00');
  const dateBig = dObj.toLocaleDateString('en-GB',{weekday:'long', day:'numeric', month:'long'});

  // Collect (booking, trip) rows for this date
  const rows = [];
  SB_BOOKINGS.forEach(bk=>{
    if(bk.bookingType==='transfer_only') return; // Render independently by stable journey id, never booking+date.
    if(bk.schemaVer===2){
      /* §ovnRow · วันระหว่างทางของใบเหมาค้างเกาะ · ใบไม่มี trip ในวันนั้น
         แต่เรือกับใบยังผูกกันอยู่ · ตารางเลยว่างเปล่าทั้งที่เรือติดงาน
         ทำแถวจำลองจาก trip ขาไป ให้ใบคาอยู่บนตารางทุกวันจนกว่าเรือจะกลับ
         pax เป็นศูนย์ตั้งใจ · วันนั้นไม่มีใครขึ้นเรือ ถ้าใส่ 12 ยอดคนของวันจะเกินจริง
         จำนวนคนที่อยู่บนเกาะไปอยู่บนป้ายของแถวแทน */
      (bk.trips||[]).forEach(t=>{
        if(_srv && Array.isArray(_srv.ovn_holds)) return;   /* §opsByTripExtras · the server lists the held nights (ovn_holds) · rows are added after this loop */
        if(!t || t.bookingMode!=='charter' || t.ovn!=='return') return;
        if(typeof bkOvnBoatBack==='function' && bkOvnBoatBack(t)) return;   /* §ovnBoatBack4 · เรือกลับท่า · วันระหว่างกลางไม่มีแถว */
        { const _isLand = typeof laIsLandRoute==='function' && laBkPgLand(t.routeId); if(_isLand !== _bkV2CityTourOnly) return; }   // §cityTourView · marine page (flag off) excludes land · land page (flag on) excludes marine
        if(t.date===date || !t.ovnReturnDate || t.ovnReturnDate<=t.date) return;
        if(date<=t.date || date>=t.ovnReturnDate) return;
        if((bk.trips||[]).some(x=>x && x.date===date)) return;   /* วันนั้นมี trip จริงอยู่แล้ว */
        var _all=(typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(t.pax||{}):0;
        var _d1=Math.round((new Date(date+'T12:00:00')-new Date(t.date+'T12:00:00'))/864e5)+1;
        var _dn=Math.round((new Date(t.ovnReturnDate+'T12:00:00')-new Date(t.date+'T12:00:00'))/864e5)+1;
        rows.push({bk, t, routeId:t.routeId, zone:'__CHARTER__', pax:{}, charter:true,
          charterBoatId:t.charterBoatId||null, pickupTime:'', subtotal:0,
          cxl:['cancelled','rejected','cancelled_weather'].includes(bk.status),
          ovnHoldRow:{from:t.date, to:t.ovnReturnDate, day:_d1, days:_dn, pax:_all}});
      });
      (bk.trips||[]).forEach(t=>{ if(t.date!==date) return; const _isLand=typeof laIsLandRoute==='function' && laBkPgLand(t.routeId); if(_isLand!==_bkV2CityTourOnly) return; rows.push({bk, t, routeId:t.routeId, zone:(typeof bookingV2EffZone==='function'?bookingV2EffZone(bk,t):(t.zone||bk.pickupZone))||(bookingV2NoPickZone(bk)?'__NOZONE__':'NoTransfer'), pax:t.pax||{}, charter:t.bookingMode==='charter', charterBoatId:t.charterBoatId||null, pickupTime:t.pickupTime||'', subtotal:(typeof tsTripAmount==='function' ? tsTripAmount(bk,t)
   /* §btAmt · ของเดิมเขียน (t.subtotal || bk.total || 0) · "||" ทำให้ขาที่ราคา 0
      (ขากลับค้างคืน · วันที่เพิ่มเข้ามาแล้วยังไม่มีเรต) ตกไปหยิบยอดเต็มของทั้งใบมาแสดง
      ใบ 12 คน 3 วันจึงขึ้น ฿121,800 ทุกแถว = นับซ้ำ 3 รอบในยอดรวมหัวตาราง
      tsTripAmount เป็นตัวเดียวกับที่ Travel Summary ใช้ และกัน ovnLeg ไว้แล้ว
      ที่นี่จึงเรียกใช้ ไม่เขียนกติกาที่สองขึ้นมาอีก */
   : ((bk.trips||[]).length<=1 ? (typeof bk.total==='number'?bk.total:(t.subtotal||0)) : (t.subtotal||0))), cxl:['cancelled','rejected','cancelled_weather'].includes(bk.status)}); });
    } else if(bk.travelDate===date){
      { const _isLand = typeof laIsLandRoute==='function' && laBkPgLand(bk.programId); if(_isLand !== _bkV2CityTourOnly) return; }   // §cityTourView · marine page (flag off) excludes land · land page (flag on) excludes marine
      rows.push({bk, t:null, routeId:bk.programId, zone:bk.transfer||'NoTransfer', pax:{ad:bk.pax?.adult||0, chd:bk.pax?.child||0, inf:bk.pax?.infant||0, foc:0}, charter:false, charterBoatId:null, pickupTime:'', subtotal:bk.total||0, cxl:['cancelled','rejected','cancelled_weather'].includes(bk.status)});
    }
  });

  /* §opsByTripExtras · overnight holding rows from GET /operations/by-trip ovn_holds[] (live bookings; day / days / island heads are the server's) */
  if(_srv && Array.isArray(_srv.ovn_holds) && typeof window.laOpsOvnRows==='function') window.laOpsOvnRows(_srv).forEach(x=>{
    rows.push({bk:x.bk, t:x.t, routeId:x.t.routeId, zone:'__CHARTER__', pax:{}, charter:true, charterBoatId:x.h.charter_boat_id||x.t.charterBoatId||null, pickupTime:'', subtotal:0, cxl:false,
      ovnHoldRow:{from:x.h.from, to:x.h.to, day:x.h.day, days:x.h.days, pax:x.h.island_pax}});
  });
  // ── Filters: pier + program family (+ optional route from calendar drill) ──
  const pierF = ((typeof laMyPier==='function') && laMyPier()) || _bkV2T2Pier || 'all';   /* §pierScope · ผูกกับท่า = ล็อกตัวกรองท่า */
  if(typeof laPierScoped==='function' && laPierScoped()){ for(let _i=rows.length-1;_i>=0;_i--){ if(!laRouteIdOk(rows[_i].routeId) && !(typeof laLandBkOk==='function' && laLandBkOk(rows[_i].bk))) rows.splice(_i,1); } }   /* §pierScope2 · §pierLandRn: a land booking of this pier's zone/order stays · ยอดรวมทั้งวันของคนท่า = เฉพาะท่าตัวเอง */
  const famF = _bkV2T2Family || '';
  const routeF = _bkV2.filterRoute;
  const rowsPier = rows.filter(r=>{ if(pierF==='all') return true; const rt=ROUTES.find(x=>x.id===r.routeId); return rt?.pier===pierF || (typeof laLandBkOk==='function' && laLandBkOk(r.bk, pierF)); });   /* §pierLandRn */
  const transferCandidates = typeof bookingV2TransferGroups==='function'
    ? bookingV2TransferGroups(date,{pierF,famF:'',routeF:'',hit:()=>true,sales:false}) : {};
  /* §btCxlTrip (2026-10-28) · owner "Early 05.30 ถูกตี CXL จำนวนไม่น่าจะต้องเอามานับ และ Notice น่าจะต้องแยกออกมาจากไม่ใส่เรือ"
     ทริปที่ตี CXL จากแท็บ Cancellations อยู่ใน SB_WEATHER_CLOSURES · ใบจองยังสถานะปกติจนกว่าจะเคลียร์ (คืนเงิน/ย้ายวัน/Partner)
     การ์ด Programmes เดิมดูแค่ bookingV2IsRouteOpenOn จึงนับคนของรอบที่ยกเลิกเข้ายอดโปรแกรม/ยอดวัน และขึ้น "ไม่จำกัด" เพราะไม่มีเรือ
     ตอนนี้: รอบที่ยกเลิก = ไม่นับคน · ไม่นับ running · แถวขึ้น "ยกเลิก · เหตุผล" · Notice แยกเป็นบรรทัด "ทริปยกเลิก" ไม่ปนกับ ยังไม่จัดเรือ */
  /* §opsCxlTrip (2026-10-29) · the server says which trip is cancelled and why (routes[].cancelled, routes[].cancelled_trip) · legacy's test only when it has not answered */
  const _btWxSrv = rid => (typeof window.laOpsByTripCxlRoute==='function') ? window.laOpsByTripCxlRoute(_srv, rid) : null;   /* null = no answer · false = runs · {reason, pax, ...} = cancelled */
  const _btWx = rid => { if(!rid) return false; const s=_btWxSrv(rid); if(s!==null) return !!s; return (typeof bookingV2IsWeatherClosed==='function') && bookingV2IsWeatherClosed(rid,date); };
  const _btWxLbl = rid => { const s=_btWxSrv(rid); const k=(s&&s.reason)||((typeof tcxReason==='function')?tcxReason(rid,date):'weather'); const R=(typeof TCX_R!=='undefined'&&TCX_R[k])||{}; return laT('ยกเลิก')+(R.th?(' · '+R.th):''); };
  const _btSkip = r => !!(r.cxl || _btWx(r.routeId));
  // A partner boat can still need our van. Only exclude pickup delegated on this trip.
  const _partnerPickup = r => {
    const p = typeof tcxPtOf==='function' && tcxPtOf(r.bk,date);
    return !!p && p.ev===r.routeId+'|'+date && p.van==='partner';
  };
  /* §bkLockMf (2026-10-02) · เรือที่กันไว้ทั้งลำของวันนี้ แยกตามเส้นทาง
     ที่มา · ผู้ใช้แจ้งว่าล็อกเรือ "ในหน้า Manifest ก็ไม่โชว์" · ลองทำตามแล้วเจอว่า
     แถวในตารางมีอยู่จริง แต่การ์ดหัวหน้าทั้งสามใบพูดคนละเรื่องกับตาราง
       Programmes   "0 routes · No programme on this day"
       Seat Lock    "No seat lock on this day"
       Boats        "ไม่เหลือ booking แล้ว"
     คนอ่านเชื่อหัวหน้าก่อนเลื่อนลงไปดูตาราง · ทั้งสามใบต้องรู้จักใบชนิดนี้ด้วย */
  const _btHoldsAll = (typeof bookingV2BoatLocksOn==='function') ? bookingV2BoatLocksOn(date) : [];
  const _btHoldsOf = rid => _btHoldsAll.filter(l=>l.routeId===rid);
  // program-family options available on this date under the current pier (+ families that have locks)
  const _lockFamIds = (typeof SB_SEAT_LOCKS!=='undefined') ? SB_SEAT_LOCKS.filter(l=>l.status==='active' && bookingV2LocksFor(l.routeId,date).includes(l)).map(l=>bookingV2RouteFamily(l.routeId)?.id) : [];
  const famOpts = (window._BKV2_FAMILIES || []).filter(f =>
    rowsPier.some(r=>bookingV2RouteFamily(r.routeId)?.id===f.id) ||
    Object.keys(transferCandidates).some(rid=>bookingV2RouteFamily(rid)?.id===f.id) ||
    (typeof ROUTES!=='undefined' && ROUTES.some(r=>bookingV2RouteFamily(r.id)?.id===f.id && (bookingV2LocksFor(r.id,date).length>0 || _btHoldsOf(r.id).length>0) && (pierF==='all'||r.pier===pierF)))
  );
  /* §btHead · คำค้นกรองตรงนี้จุดเดียว · voucher / ชื่อ / เบอร์ / โรงแรม / เอเยนต์ */
  const _btQ = String(_bkV2T2Q||'').toLowerCase().trim();
  const _btHit = r => {
    if(!_btQ) return true;
    const b=r.bk||{}; const ag=(typeof sbGetAgent==='function')?(sbGetAgentFor(b)||{}):{};
     const hay=[b.voucherRef,b.code,b.id,(/^b2c_/.test(b.id||'')&&typeof bookingV2DisplayCode==='function')?bookingV2DisplayCode(b):'',b.leadPax,b.customerName,b.phone,b.leadPhone,b.customerPhone,
               b.hotelName,b.pickupHotelName,b.pickupArea,ag.name,ag.code]
      .concat((b.altPickups||[]).map(a=>a&&a.place))
      .concat((b.bookingType==='transfer_only'?b.trips||[]:[]).flatMap(t=>[t.transfer?.pickup,t.transfer?.dropoff,t.transfer?.flight_number]))
      .filter(Boolean).join(' ').toLowerCase();
    return hay.indexOf(_btQ)>=0;
  };
  /* §btQOnly (2026-12-05) · owner "ดูหน้าแสดงผลตอนกด เลข VC" · ค้นแล้วเจอ 1 ใบ แต่ยังเห็นแถวล็อกทุกเจ้า
     และทริปที่ไม่มีใบตรงเลย (Total 0 pax) · ใบที่ตรงจมหาย · ตอนค้น ล็อกขึ้นเฉพาะเจ้าที่ชื่อตรงคำค้น
     ทริปขึ้นเฉพาะที่มีใบหรือล็อกตรงคำค้น */
  const _btLkQ = l => {
    if(!_btQ) return true;
    const nm=(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):String((l&&l.holderId)||'');
    return String(nm||'').toLowerCase().indexOf(_btQ)>=0;
  };
  const _sv = (typeof bookingV2SalesView==='function') && bookingV2SalesView();   /* §salesHead */
  const rowsF = rowsPier.filter(r=>{
    if(famF && (bookingV2RouteFamily(r.routeId)?.id)!==famF) return false;
    if(_sv && !bookingV2SalesRowOk(r)) return false;   /* §salesHead · tiles / Agent ของฉัน filter */
    if(routeF && r.routeId!==routeF) return false;
    if(!_btHit(r)) return false;
    return true;
  });
  /* ══ §btLkHit · booking ที่ดึงที่นั่งจากล็อคของเจ้าที่เลือกไว้ ═══════════════
     ความสัมพันธ์ booking↔ล็อค ไม่ได้เก็บบนตัว booking · อยู่ใน lock.log[]
     ({type:'draw', bookingId, qty}) ซึ่งมี bookingId ครบ 471 จาก 472 รายการดึง
     จึงย้อนกลับได้โดยไม่ต้องแก้โครงสร้างข้อมูล                                  */
  const _btLkSel = String(_bkV2T2Lk||'');
  const _btLkIds = new Set();
  if(_btLkSel){
    (typeof SB_SEAT_LOCKS!=='undefined'?SB_SEAT_LOCKS:[]).forEach(l=>{
      if(!l) return;
      const nm=(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):String(l.holderId||'');
      if(nm!==_btLkSel) return;
      /* เอาเฉพาะการดึงของ "วันนี้" · ล็อคแบบ bulk ใบเดียวถูกดึงข้ามหลายวัน
         ถ้านับทั้งหมดจะได้ 202 booking ทั้งที่วันนี้มีจริงแค่ 3 */
      (l.log||[]).forEach(e=>{ if(!e || e.type!=='draw' || !e.bookingId) return;
        if(e.tripDate && e.tripDate!==date) return;
        _btLkIds.add(String(e.bookingId)); });
    });
  }
  const _btLkCls = id => (_btLkSel && _btLkIds.has(String(id))) ? ' t2-lkhit' : '';
  /* ══ §btLkBand · ใบไหนดึงที่นั่งมาจากล็อกของใคร ═══════════════════════════
     ความสัมพันธ์อยู่ใน lock.log[] ({type:'draw', bookingId, tripDate}) เหมือนที่
     §btLkHit ใช้อยู่ · อ่านที่เดียวกัน ไม่แก้โครงสร้างข้อมูล
     ล็อกรายวันบาง log ไม่มี tripDate (ของเก่า) → ใช้ l.date ของตัวล็อกแทน      */
  const _btDrawMap = {};
  (typeof SB_SEAT_LOCKS!=='undefined'?SB_SEAT_LOCKS:[]).forEach(l=>{
    if(!l) return;
    (l.log||[]).forEach(e=>{
      if(!e || e.type!=='draw' || !e.bookingId) return;
      const d = e.tripDate || (l.scope==='day' ? (l.date||'') : '');
      if(d !== date) return;
      /* ใบเดียวดึงจากหลายล็อกได้ (ที่นั่งไม่พอใบเดียวก็ไล่ดึงต่อ) · เก็บเป็นรายการ
         ไม่ใช่ทับกัน · ทับกันแล้วจะเห็นชื่อเจ้าเดียวทั้งที่ที่นั่งมาจากสองโควตา */
      const k = String(e.bookingId), lk = String(l.id);
      const arr = (_btDrawMap[k] = _btDrawMap[k] || []);
      let hit = arr.find(x=>x.lk===lk);
      if(!hit){ hit = { lk:lk, nm:(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):String(l.holderId||''),
                        c:(typeof bookingV2LockHolderColor==='function')?bookingV2LockHolderColor(l):'#9C9C95', q:0 };
                arr.push(hit); }
      hit.q += (Number(e.qty)||0);
    });
  });
  const _btDrawTag = id => (_btDrawMap[String(id)]||[]).map(d=>{
    const ink=(typeof bookingV2ContrastInk==='function')?bookingV2ContrastInk(d.c):'#fff';
    return `<span class="t2-drawn" style="background:${d.c};color:${ink}" title="${laT('ที่นั่งใบนี้ดึงมาจากล็อกของ')} ${esc(d.nm)} ${laTp('{0} ที่', d.q)}">&#128274; ${esc(d.nm)}</span>`;
  }).join('');

  // ── Manifest column sort (click Agency / Zone header) ──
  const sortCol = _bkV2T2Sort.col, sortDir = _bkV2T2Sort.dir;
  const _sortVal = r => { if(sortCol==='agency'){ const a=sbGetAgent(r.bk&&r.bk.agentId); return (a?(a.name||''):String((r.bk&&r.bk.agentId)||'')).toLowerCase(); } if(sortCol==='zone'){ return String((r.bk&&r.bk.pickupArea)||'').toLowerCase(); } return ''; };
  const _rowCmp = (a,b)=>{ const va=_sortVal(a), vb=_sortVal(b); if(va<vb) return sortDir==='desc'?1:-1; if(va>vb) return sortDir==='desc'?-1:1; return 0; };
  const _sortArrow = c => sortCol===c ? (sortDir==='asc'?' ▲':' ▼') : '';
  /* §btLkHit · นับเฉพาะแถวที่โผล่อยู่บนหน้านี้จริง ๆ · ป้ายบนการ์ดต้องตรงกับที่ตาเห็น */
  const _btLkHitN = _btLkSel ? new Set(rowsF.filter(r=>r.bk && _btLkIds.has(String(r.bk.id))).map(r=>r.bk.id)).size : 0;
  const agencyTh = `<th class="t2-ag" onclick="bookingV2Tab2SetSort('agency')" style="cursor:pointer;user-select:none" title="Sort by agency">Agency${_sortArrow('agency')}</th>`;
  const zoneTh = `<th class="t2-zn" onclick="bookingV2Tab2SetSort('zone')" style="cursor:pointer;user-select:none" title="${laT('ปกติเรียงโซนตามเส้นทางรถเข้าท่า · กดเพื่อเรียง A-Z')}">Zone${_sortArrow('zone')}</th>`;

  // Group by route
  // §pendSeat · แถว "รออนุมัติ" ถูกแยกออกตั้งแต่ตรงนี้ ไม่ใส่ลง groups
  //   โค้ดที่นับ pax / จัดรถ / จัดเรือ / prep ทุกจุดอ่านจาก groups → จึงมองไม่เห็นมันเลย
  //   ปลอดภัยกว่าไล่เติมเงื่อนไขทีละจุด (มีหลายสิบจุด พลาดจุดเดียวตัวเลขก็เพี้ยน)
  const groups = {}, pendGroups = {};
  rowsF.forEach(r=>{
    if(r.bk && r.bk.status==='pending_approval'){ (pendGroups[r.routeId] = pendGroups[r.routeId] || []).push(r); return; }
    (groups[r.routeId] = groups[r.routeId] || []).push(r);
  });
  // Also surface routes that have a seat-lock on this date even with 0 bookings (respect pier + route filter)
  /* §bkLock · ล็อกเรือทั้งลำก็ต้องดันทริปขึ้นกระดานเหมือนล็อกที่นั่ง
     ทริปที่ยังไม่มีใบจองแต่มีเรือถูกกันไว้ทั้งลำ ถ้าไม่ขึ้น เรือจะหายเงียบจากใบงาน */
  const lockRouteIds = (typeof bookingV2LocksFor==='function')
    ? [...new Set((typeof ROUTES!=='undefined'?ROUTES:[]).map(r=>r.id).filter(rid =>
        bookingV2LocksFor(rid, date).length>0
        || (typeof bookingV2BoatLocksOn==='function' && bookingV2BoatLocksOn(date).some(l=>l.routeId===rid))))]
        .filter(rid => {
          // §cityTourView · marine page (flag off) excludes land locks · land page (flag on) excludes marine locks
          if((typeof laIsLandRoute==='function' && laBkPgLand(rid)) !== _bkV2CityTourOnly) return false;
          if(famF && (bookingV2RouteFamily(rid)?.id)!==famF) return false;
          if(routeF && rid!==routeF) return false;
          if(pierF!=='all'){ const rt=ROUTES.find(x=>x.id===rid); if(rt?.pier!==pierF) return false; }
          return true;
        })
    : [];
  /* §btDeploy (2026-10-12) · owner: "มันจะมีวันที่วางเรือไว้แล้ว แต่ยังไม่มีบุคกิ้ง
       ทีนี้รายละเอียดในหน้า By trip date มันจะไม่ขึ้นว่ามีทริปนี้อยู่ เพิ่มให้เห็นได้ไหม"
     กระดานนี้ดึงทริปจากใบจองอย่างเดียว · เรือที่ Boat Operation วางไว้ (TRIPS) แต่ยังไม่มีใครจอง
     จึงหายไปทั้งทริป · ดันเส้นทางพวกนี้ขึ้นมาเหมือนเส้นทางที่มีล็อค · การ์ดเรือขึ้น 0/cap ตามปกติ */
  const deployRouteIds = [...new Set(Object.values((typeof TRIPS!=='undefined' && TRIPS[date]) || {})
      .map(op => op && op.route).filter(Boolean))]
    .filter(rid => {
      if(!(typeof ROUTES!=='undefined' && ROUTES.some(x=>x.id===rid))) return false;
      if((typeof laIsLandRoute==='function' && laBkPgLand(rid)) !== _bkV2CityTourOnly) return false;
      if(famF && (bookingV2RouteFamily(rid)?.id)!==famF) return false;
      if(routeF && rid!==routeF) return false;
      if(pierF!=='all'){ const rt=ROUTES.find(x=>x.id===rid); if(rt?.pier!==pierF) return false; }
      return true;
    });
  // Surface routes a booking was manually rescheduled AWAY from on this date (so the ghost row shows even with 0 active bookings)
  const reschedFromRouteIds = [...new Set((SB_BOOKINGS||[])
      .filter(b=> b.reschedule && b.reschedule.fromDate===date)
      .flatMap(b=> (b.trips||[]).map(t=>t.routeId)).filter(Boolean))]
    .filter(rid => {
      // §cityTourView · marine page (flag off) excludes land reschedules · land page (flag on) excludes marine
      if((typeof laIsLandRoute==='function' && laBkPgLand(rid)) !== _bkV2CityTourOnly) return false;
      if(famF && (bookingV2RouteFamily(rid)?.id)!==famF) return false;
      if(routeF && rid!==routeF) return false;
      if(pierF!=='all'){ const rt=ROUTES.find(x=>x.id===rid); if(rt?.pier!==pierF) return false; }
      return true;
    });
  // Group by program family (main trip), order families by earliest departure · variants kept adjacent
  const _famOf = rid => (bookingV2RouteFamily(rid)?.id) || 'zzz';
  const _timeOf = rid => ROUTES.find(x=>x.id===rid)?.times?.[0] || '99:99';
  /* §btOther · ตารางข้างบนคือกระดานจัดเรือ · โปรแกรมที่ไม่ใช้เรือไม่มีช่องให้กรอก
     จึงดึงออกมาไว้ส่วนล่าง (_btOtherSection) แทนการดันเข้าการ์ดเรือที่เติมไม่ได้ */
  const _isLandRid = rid => (typeof laIsLandRoute==='function') && laIsLandRoute(rid);
  const _allRidsAll = (_sv && typeof bookingV2SalesFilterOn==='function' && bookingV2SalesFilterOn()) ? [...new Set([...Object.keys(groups), ...Object.keys(pendGroups)])]   /* §salesHead3 · filtered: only trips with a selected booking */
    : [...new Set([...Object.keys(groups), ...Object.keys(pendGroups), ...(_btQ?lockRouteIds.filter(rid=>((typeof bookingV2LocksFor==='function')?bookingV2LocksFor(rid,date):[]).some(l=>!l.parentId&&_btLkQ(l)) || _btHoldsOf(rid).some(_btLkQ)):[...lockRouteIds, ...reschedFromRouteIds, ...deployRouteIds])])];   /* §btDeploy · ตอนค้นหา ไม่ดันทริปว่างขึ้นมา · §btQOnly ล็อก/ย้ายวันก็เช่นกัน */
  const _otherRids = _allRidsAll.filter(_isLandRid);
  const _allRids = _allRidsAll.filter(rid => !_isLandRid(rid));
  const _famMinTime = {};
  _allRids.forEach(rid => { const fid=_famOf(rid), t=_timeOf(rid); if(!(fid in _famMinTime) || t < _famMinTime[fid]) _famMinTime[fid]=t; });
  /* §btOrder (2026-10-15) · owner ถามว่าทำไม 19 กับ 20 ต.ค. เรียงไม่เหมือนกัน
     รอบที่ออกเวลาเดียวกัน (Speedboat กับ Catamaran 08:30) เดิมไม่มีกฎ · ลำดับขึ้นกับว่าเจอใบจองของรอบไหนก่อนในข้อมูล
     จึงสลับไปมาวันต่อวัน · owner: "ให้รอบที่ออกเวลาเดียวกันเรียงตามลำดับที่ตั้งไว้" = ลำดับใน ROUTES (หน้าตั้งค่าเส้นทาง) */
  const _btRouteIdx = rid => { const i=(typeof ROUTES!=='undefined'?ROUTES:[]).findIndex(x=>x.id===rid); return i<0?9999:i; };
  /* §btOrderCfg · "ลำดับที่ตั้งไว้" = ลำดับของหน้า Program Config (laRouteOrdCmp: ท่า · เลข sort · ตำแหน่งใน ROUTES)
     ตัวเดียวกับที่เงินสดย่อยใช้ (§pcRouteOrd) · ของรอบแรกใช้ตำแหน่งใน ROUTES ดิบ ไม่สนเลข sort ที่ตั้งในหน้านั้น */
  const _btOrdCmp = (a,b) => (typeof laRouteOrdCmp==='function') ? laRouteOrdCmp(a,b) : (_btRouteIdx(a)-_btRouteIdx(b));
  const routeIds = _allRids.sort((a,b)=>{
    const fa=_famOf(a), fb=_famOf(b);
    if(fa!==fb) return (_famMinTime[fa]||'99').localeCompare(_famMinTime[fb]||'99') || fa.localeCompare(fb);
    return _timeOf(a).localeCompare(_timeOf(b)) || _btOrdCmp(a,b);
  });

  const totalPax = rowsF.reduce((s,r)=> s + (_btSkip(r)?0:(P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'))), 0);

  // ── Filter bar (pier segmented + program dropdown) · original ──
  const _hasRw = (typeof ROUTES!=='undefined'?ROUTES:[]).some(x=>x&&x.pier==='rawai');
  /* §lavoyaPage (2026-12-25) · owner: "ในหน้าโปรแกรม ให้เหลือแต่ท่าเรือราไวย์ · ในหน้าของ Booking เอาท่าเรือราไวย์ออก" · Lavoya page = one Rawai chip, the other pages have no Rawai chip */
  const _lvPg = (typeof _bkV2LavoyaOnly!=='undefined' && !!_bkV2LavoyaOnly);   /* §rawaiPier · ชิปท่า Rawai ขึ้นเมื่อมีโปรแกรมท่านี้ */
  const pierBtn = (val,lbl)=>((typeof laPierScoped==='function')&&laPierScoped()) ? '' : `<button class="${pierF===val?'on':''}" onclick="bookingV2Tab2SetPier('${val}')">${lbl}</button>`;   /* §pierScope */
  const filterBar = `
    <div class="t2-filterbar">
      <div class="t2-seg">${_lvPg ? '<button class="on">Rawai</button>' : (pierBtn('all','All')+pierBtn('tublamu','Tub Lamu')+pierBtn('panwa','Visit Panwa')+pierBtn('ranong','Ranong'))}</div>
      <select class="t2-routesel" onchange="bookingV2Tab2SetFamily(this.value)">
        <option value="">All programs</option>
        ${famOpts.map(f=>`<option value="${f.id}" ${famF===f.id?'selected':''}>${esc(f.name)}</option>`).join('')}
      </select>
      ${(pierF!=='all'||famF||routeF)?`<button class="t2-clearf" onclick="bookingV2Tab2ClearFilters()">Clear filters</button>`:''}
    </div>`;

  // ── Left sidebar · mini calendar + previous/upcoming ──
  // §cityTourView · marine page (flag off) excludes land trips · land page (flag on) excludes marine trips
  const allTrips = bookingV2Tab2AllTrips().filter(t=>(typeof laIsLandRoute==='function' && laBkPgLand(t.routeId))===_bkV2CityTourOnly);
  const tripDates = new Set(allTrips.map(t=>t.date));
  const pad2 = n => String(n).padStart(2,'0');
  const curYM = _bkV2T2Cursor || date.slice(0,7);
  const [cy,cm] = curYM.split('-').map(Number);
  const monthLbl = new Date(cy,cm-1,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});
  const firstDow = new Date(cy,cm-1,1).getDay();
  const daysInM = new Date(cy,cm,0).getDate();
  const todayStr = bookingV2LocalYMD(new Date());
  let calCells = ['S','M','T','W','T','F','S'].map(d=>`<div class="t2-dow">${d}</div>`).join('');
  for(let i=0;i<firstDow;i++) calCells += `<div class="t2-day t2-mute"></div>`;
  for(let d=1; d<=daysInM; d++){
    const ds = `${cy}-${pad2(cm)}-${pad2(d)}`;
    const cls = ['t2-day']; if(ds===date) cls.push('sel'); if(ds===todayStr) cls.push('today');
    calCells += `<div class="${cls.join(' ')}" onclick="bookingV2Tab2PickDay('${ds}')">${d}${tripDates.has(ds)?'<span class="t2-tdot"></span>':''}</div>`;
  }
  const fmtItem = t=>{
    const r = ROUTES.find(x=>x.id===t.routeId); const fam = bookingV2RouteFamily(t.routeId);
    const dd = new Date(t.date+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
    const dep = r?.times?.[0]||'';
    return `<div class="t2-puitem" onclick="bookingV2Tab2PickDay('${t.date}')"><div class="t2-pubar" style="background:${fam?.color||'#8b909c'}"></div><div class="t2-pubody"><div class="t2-punm">${esc(bookingV2RouteShort(t.routeId)||r?.name||t.routeId)}</div><div class="t2-pumeta">${dd}${dep?' · '+dep:''} · ${t.pax}p</div></div></div>`;
  };
  const prevList = allTrips.filter(t=>t.date<date).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6).map(fmtItem).join('') || '<div class="t2-puempty">none</div>';
  const upcList  = allTrips.filter(t=>t.date>date).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6).map(fmtItem).join('') || '<div class="t2-puempty">none</div>';
  const sidebar = `
    <aside class="t2-side">
      <div class="t2-calhead"><span class="t2-calmonth">${monthLbl}</span><span class="t2-calnav"><button class="bkv2-mnav-btn" onclick="bookingV2Tab2MonthShift(-1)">&lsaquo;</button><button class="bkv2-mnav-btn" onclick="bookingV2Tab2MonthShift(1)">&rsaquo;</button></span></div>
      <div class="t2-calgrid">${calCells}</div>
      <div class="t2-pulbl">Previous</div>${prevList}
      <div class="t2-pulbl" style="margin-top:14px">Upcoming</div>${upcList}
    </aside>`;

  // ── Day-level aggregates (whole day · all programs · independent of filters) ──
  const _srvD = (_srvRaw && !_srvRaw.__pier) ? _srvRaw : null;   /* §pierNotice · a pier login's header is its own rows (the server's day is every pier) */
  const _dAD = _srvD ? _srvD.day.pax.ad : rows.reduce((s,r)=>s+(_btSkip(r)?0:P(r.pax,'ad')),0);   /* §opsByTrip */
  const _dCHD = _srvD ? _srvD.day.pax.chd : rows.reduce((s,r)=>s+(_btSkip(r)?0:P(r.pax,'chd')),0);
  const _dINF = _srvD ? _srvD.day.pax.inf : rows.reduce((s,r)=>s+(_btSkip(r)?0:P(r.pax,'inf')),0);
  const _dFOC = _srvD ? _srvD.day.pax.foc : rows.reduce((s,r)=>s+(_btSkip(r)?0:P(r.pax,'foc')),0);
  const _dPax = _dAD+_dCHD+_dINF+_dFOC;
  /* §btLost3 (lk-inbox 2026-10-29) · owner "ทำไมสิมิลันได้ 255 ตอนเช็คอินได้ 248 … ในนี้ให้เห็นด้วยได้ไหมว่ามียกไปเท่าไหร่"
     หน้าเช็คอินนับ "เดินทางจริง" = จอง − No-show/CXL หน้างาน · หน้านี้นับตามใบจอง · ตัวเลขหลักไม่เปลี่ยน
     แถว variant ขึ้นป้ายแดง "CXL n" · n มาจาก server (routes[].checkin_lost, laOpsByTripLost)
     ถ้า server ยังไม่ตอบ (หรือ server เก่าไม่มีช่องนี้) ใช้ ckLostByType ของ browser แบบที่ lk ทำ */
  const _btLostOf = r => { try{ if(_btSkip(r) || typeof ckLostByType!=='function') return 0;
      const L=ckLostByType(r.bk,date); const n=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
      return Math.min(n, Math.max(0,+(L&&L.total)||0)); }catch(_){ return 0; } };
  /* §nsGone (2026-12-02) · owner "ทำไมขึ้นไม่ตรง" · AS-PUK-2026-110061 No-show ครบ 2 คน แล้วทีมรถถอดรถออก
     ใบนั้นขึ้นการ์ดแดง "ยังไม่จัดรถ 1 booking · 2 pax" + "ยังไม่จัดรถ 1 ใบ" ทั้งที่ไม่เหลือใครให้รับแล้ว
     ใบที่ No-show/CXL หน้างานครบทุกคน = ไม่ใช่งานจัดรถ · ไม่นับ ไม่ขึ้นแดง (แถวยังอยู่ให้เห็น) */
  const _btGone = (b, n) => { try{ if(!(n>0) || typeof ckLostByType!=='function') return false;
      const L=ckLostByType(b,date); return (+(L&&L.total)||0) >= n; }catch(_){ return false; } };
  const _btLostRoute = rid => {
    const s=(_srv && typeof window.laOpsByTripLost==='function') ? window.laOpsByTripLost(_srv,rid) : null;
    if(s) return { lost:s.total, booked:s.booked };
    const vr=rowsPier.filter(r=>r.routeId===rid);
    return { lost: vr.reduce((s_,r)=>s_+_btLostOf(r),0),
             booked: vr.reduce((s_,r)=>s_+(_btSkip(r)?0:(P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'))),0) };
  };
  /* §btFix · การ์ด "โปรแกรมวันนี้" เคยอ่านจาก rows (ทั้งวัน) ไม่ผ่านตัวกรองท่าเลย
     กดชิป "ทับละมุ" แล้วโปรแกรมของภูเก็ตยังโผล่อยู่ · ต้องอ่านจาก rowsPier */
  /* §pgNoFam (2026-12-26) · owner "ในนี้ไม่ขึ้น" · Day Trip - SALI had 11 guests on 27 Dec but no programme group (family_id empty),
     and this card is built by group, so the trip was left out without a word. A boat programme with no group now stands as a group of its own,
     under its own name and colour, after the groups. Its header picks the trip (SetRoute): there is no group to filter by. */
  const _btFam = rid => { const f=bookingV2RouteFamily(rid); if(f || _bkV2CityTourOnly) return f;
    const rt=(typeof ROUTES!=='undefined'?ROUTES:[]).find(x=>x.id===rid);
    return rt ? {id:'_r:'+rt.id, name:rt.name||rt.id, color:rt.color||'#8b909c', solo:rt.id} : null; };
  const _famAgg = {};
  rowsPier.forEach(r => { if(r.cxl) return; const f=_btFam(r.routeId); if(!f) return; const a=_famAgg[f.id]=_famAgg[f.id]||{fam:f,pax:0,rids:new Set(),locked:0}; if(_btWx(r.routeId)){ a.rids.add(r.routeId); return; } a.pax += P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'); a.bd=a.bd||{ad:0,chd:0,inf:0,foc:0}; ['ad','chd','inf','foc'].forEach(k=>{ a.bd[k]+=P(r.pax,k); }); a.rids.add(r.routeId); a.lost=(a.lost||0)+_btLostOf(r); });
  (typeof ROUTES!=='undefined'?ROUTES:[]).forEach(rr => { if((typeof laIsLandRoute==='function' && laBkPgLand(rr.id))!==_bkV2CityTourOnly) return; if(pierF!=='all' && rr.pier!==pierF) return; const lk=(typeof bookingV2LockedTotal==='function')?bookingV2LockedTotal(rr.id,date):0; const _bh=_btHoldsOf(rr.id).length; if(lk<=0 && !_bh) return; const f=_btFam(rr.id); if(!f) return; const a=_famAgg[f.id]=_famAgg[f.id]||{fam:f,pax:0,rids:new Set(),locked:0}; a.locked+=lk; a.rids.add(rr.id); });
  /* §btDeploy · ทริปที่วางเรือไว้แล้วแต่ยังไม่มีใบจอง ต้องนับในการ์ดโปรแกรมด้วย ไม่งั้นขึ้น "No programme on this day" */
  Object.values((typeof TRIPS!=='undefined' && TRIPS[date]) || {}).forEach(op => { const rid=op&&op.route; if(!rid) return; const rr=(typeof ROUTES!=='undefined'?ROUTES:[]).find(x=>x.id===rid); if(!rr) return; if((typeof laIsLandRoute==='function' && laBkPgLand(rid))!==_bkV2CityTourOnly) return; if(pierF!=='all' && rr.pier!==pierF) return; const f=_btFam(rid); if(!f) return; const a=_famAgg[f.id]=_famAgg[f.id]||{fam:f,pax:0,rids:new Set(),locked:0}; a.rids.add(rid); });
  /* §btOrder (2026-10-15) · การ์ด Programmes เดิมเรียงโปรแกรมตาม pax มากไปน้อย (ไม่นับล็อก) · ลำดับเลยเปลี่ยนทุกวัน
     (19 ต.ค. Surin 29 > Phi Phi 15 · 20 ต.ค. Phi Phi 35 > Surin 12) · owner: "ตายตัวทุกวัน (Similan → Surin → Phi Phi → …)"
     = ลำดับใน _BKV2_FAMILIES: Similan · Surin · Phi Phi · Krabi + Phang Nga · Whale Shark · Se La Va · Nyaung Oo Phee · Transfer · City Tour · Activities */
  const _btFamIdx = a => { const i=_BKV2_FAMILIES.findIndex(f=>f.id===(a&&a.fam&&a.fam.id)); return i<0?999:i; };
  /* §opsByTrip (Q47) · a programme's head count is the sum of its routes' counts from the server (a booking waiting for approval is not in them) */
  if(_srv) Object.values(_famAgg).forEach(a=>{ a.pax=0; a.rids.forEach(rid=>{ const sr=_srv.routes.find(x=>x.route_id===rid); if(sr) a.pax+=sr.pax.total; }); });
  const _famList = Object.values(_famAgg).sort((a,b)=> _btFamIdx(a)-_btFamIdx(b));
  const _dayLocked = (typeof bookingV2DayLockedTotal==='function') ? bookingV2DayLockedTotal(date) : 0;
  const _lockProgs = _famList.filter(a=>a.locked>0).length;
  const _isToday = date === (typeof bookingV2LocalYMD==='function' ? bookingV2LocalYMD(new Date()) : '');

  // ── Day-level "not fully arranged" check (boats / vans) → compact warning · trip name written inline ──
  const _unRn = id => { const f=(typeof bookingV2RouteFamily==='function')?bookingV2RouteFamily(id):null; return (f&&f.name) || (typeof bookingV2RouteShort==='function'&&bookingV2RouteShort(id)) || (((typeof getRoute==='function'&&getRoute(id))||{}).name) || id; };
  const _PPABBR={speedboat:'SB',catamaran:'CAT',sunset:'SS',premium:'PREM',longtail:'LT',private:'PRIV',early:'EARLY',whale:'WS'};
  const _tripAbbr=s=>{ const k=String(s||'').toLowerCase().trim(); if(!k) return ''; for(const w in _PPABBR){ if(k.includes(w)) return _PPABBR[w]; } const ws=String(s).trim().split(/\s+/); return (ws.length>1?ws.map(w=>w[0]||'').join(''):String(s).slice(0,4)).toUpperCase(); };
  let _wxN=0,_wxPax=0,_wxPend=0; const _wxR={};   /* §btCxlTrip */
  let _tbN=0,_tbPax=0,_tbPend=0; const _tbR={};   /* §turnBack */
  let _unBoatN=0,_unBoatPax=0,_unVanN=0,_unVanPax=0,_unRetN=0,_unRetPax=0,_unRcN=0,_unRcPax=0; const _unBoatR={}, _unVanR={}, _unRetR={}, _unRcR={};
  const _ntNow={};   /* §ntFast · this draw's own flags per booking {l,p,b,v,t,r}, for the overlay on the server's figures below */
  (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(b=>{
    if(['cancelled','rejected','cancelled_weather'].includes(b.status)) return;
    // §cityTourView · marine page (flag off) excludes land trips · land page (flag on) excludes marine trips
    const dts=(b.trips||[]).filter(t=>(t.date||'')===date && (typeof laIsLandRoute==='function' && laBkPgLand(t.routeId))===_bkV2CityTourOnly && _pfOk(t.routeId)); if(!dts.length) return;   /* §pierScope2 · §pierNotice2 */
    const pax=dts.reduce((s,t)=>s+((typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(t.pax||{}):0),0);
    const _lbl=_unRn(dts[0].routeId);
    // §cityTourView · land trips never need a boat · skip the check entirely on the City Tour page
    const _tcxPt=(typeof tcxPtOf==='function')?tcxPtOf(b,date):null;   /* §tcxPartner · ไปกับเรือ Partner */
    { const _tbx=(typeof tbOf==='function')?tbOf(b,date):null; if(_tbx){ _tbN++; _tbPax+=pax; _tbR[_lbl]=(_tbR[_lbl]||0)+pax; if(!(_tbx.money&&_tbx.money.kind&&_tbx.money.kind!=='pending')) _tbPend++; } }   /* §turnBack · นับไว้บอก · แถวยังเช็คตามปกติ */
    if(dts.every(t=>_btWx(t.routeId))){   /* §btCxlTrip · ใบของทริปที่ยกเลิก · ไม่ต้องจัดเรือ/รถ · นับแยก */
      _wxN++; _wxPax+=pax; _wxR[_lbl]=(_wxR[_lbl]||0)+pax;
      if(!(b.weatherResolve && b.weatherResolve.status==='resolved')) _wxPend++;
      return; }
    const hasBoat=_bkV2CityTourOnly || !!_tcxPt || bkOpsRead(b,date).boatId||dts.some(t=>t.charterBoatId);
    const _nf=_ntNow[b.id]={l:_lbl,p:pax,b:0,v:0,t:0,r:0,bt:[]};
    /* §ntFast2 · which boat carries how many heads of this booking, per trip (a split = one entry per boat) · pending approval is out, as on the server */
    if(b.status!=='pending_approval') dts.forEach(t=>{ const _o=bkOpsRead(b,date)||{}, _sp=Array.isArray(_o.boatSplits)?_o.boatSplits:null;
      if(_sp&&_sp.length) _sp.forEach(x=>{ if(x&&x.boatId) _nf.bt.push({r:t.routeId,i:x.boatId,ad:+x.ad||0,chd:+x.chd||0,inf:+x.inf||0,foc:+x.foc||0}); });
      else { const _bi=t.charterBoatId||_o.boatId; if(_bi){ const q=t.pax||{}; _nf.bt.push({r:t.routeId,i:_bi,ad:bookingV2PaxTot(q,'ad'),chd:bookingV2PaxTot(q,'chd'),inf:bookingV2PaxTot(q,'inf'),foc:bookingV2PaxTot(q,'foc')}); } } });
    if(!hasBoat){ _unBoatN++; _unBoatPax+=pax; _unBoatR[_lbl]=(_unBoatR[_lbl]||0)+pax; _nf.b=1; }
    const zone=(dts[0].zone||b.pickupZone||'NoTransfer');
    if(!b.pickupSelf && zone!=='NoTransfer' && zone!=='NT' && !(_tcxPt && _tcxPt.van==='partner')){
      const ops=b.ops||{};
      const vanOk = ops.vanId || (Array.isArray(ops.vanSplits)&&ops.vanSplits.length&&ops.vanSplits.every(s=>s.vanId || (typeof bookingV2SplitIsSelf==='function' && bookingV2SplitIsSelf(s))));   /* §splitOwn · คนที่มาเองไม่ต้องรอรถ */
      if(!vanOk && !_btGone(b,pax)){ _unVanN++; _unVanPax+=pax; _unVanR[_lbl]=(_unVanR[_lbl]||0)+pax; _nf.v=1; }
    }
    if(typeof bookingV2RetInfo==='function'){ const _ri=bookingV2RetInfo(b,date); if(_ri.alert){ _unRetN++; _unRetPax+=pax; _unRetR[_lbl]=(_unRetR[_lbl]||0)+pax; _nf.t=1; } }
    if(!(typeof rcHandled==='function'?rcHandled(b):(b.ops&&b.ops.reconfirm&&b.ops.reconfirm.status==='done'))){ _unRcN++; _unRcPax+=pax; _unRcR[_lbl]=(_unRcR[_lbl]||0)+pax; _nf.r=1; }   // re-confirm not yet done
  });
  /* §ntFast (2026-12-10) · owner on the NOTICE card: "อันนี้ แอบดีเลย์". The Boat / Van / Re-confirm / return-van figures are the server's
     (by-trip, van-board). After a save the page draws at once, but with the answer read BEFORE the save; the new answer is drawn
     by bookingV2RedrawAfterLoad, which waits for the whole burst of reads a save starts (up to ~4.5 s, then 1.5 s between draws).
     So a re-confirm or a boat pick left the card on the old figure for several seconds.
     Overlay: when an answer is first drawn, this draw's own flags per booking are kept with it. While the same answer stays on
     screen, a booking whose own flag has flipped since (re-confirmed, boat or van picked, cancelled) moves that figure by its own
     pax at once. A new answer takes a new snapshot, so the overlay goes back to zero: no flicker, the server stays the source. */
  const _ntBoatD={};   /* §ntFast2 · 'route|boat' -> heads moved {ad,chd,inf,foc} since the answer on screen */
  const _ntOver=(slot,ans,kinds,set)=>{
    if(!ans) return;
    const W=window._btNtSnap=window._btNtSnap||{}; const S=W[slot];
    if(!S || S.ans!==ans || S.date!==date){
      const m=Object.assign({},_ntNow);
      /* §boatNow · a boat shown before the server saved it is not in this answer yet: that booking keeps the flags it had, and is moved below */
      const wait=(S && S.date===date && typeof window.laOpsBoatSaving==='function') ? Object.keys(m).filter(id=>S.m[id] && window.laOpsBoatSaving(id,date)) : [];
      wait.forEach(id=>{ m[id]=S.m[id]; });
      W[slot]={ans:ans,date:date,m:m}; if(!wait.length) return; }
    const M=W[slot].m; Object.keys(M).forEach(id=>{ const o=M[id], n=_ntNow[id];
      kinds.forEach(k=>{ const d=((n&&n[k])||0)-(o[k]||0); if(!d) return; const x=d>0?n:o; set(k,d,x.p,x.l); }); });
  };
  const _ntMove=(k,d,p,l)=>{
    const R=k==='b'?_unBoatR:k==='v'?_unVanR:k==='t'?_unRetR:_unRcR; const v=Math.max(0,(R[l]||0)+d*p); if(v) R[l]=v; else delete R[l];
    if(k==='b'){ _unBoatN=Math.max(0,_unBoatN+d); _unBoatPax=Math.max(0,_unBoatPax+d*p); }
    else if(k==='v'){ _unVanN=Math.max(0,_unVanN+d); _unVanPax=Math.max(0,_unVanPax+d*p); }
    else if(k==='t'){ _unRetN=Math.max(0,_unRetN+d); _unRetPax=Math.max(0,_unRetPax+d*p); }
    else { _unRcN=Math.max(0,_unRcN+d); _unRcPax=Math.max(0,_unRcPax+d*p); }
  };
  if(_srv){   /* §opsByTrip (Q47) · Boat and Van 'not yet arranged' are the server's (pending_approval is out of them); return-van and re-confirm stay legacy */
    const _w=_srv.warnings||{};
    _unBoatN=(_w.boat&&_w.boat.bookings)||0; _unBoatPax=(_w.boat&&_w.boat.pax)||0; Object.keys(_unBoatR).forEach(k=>delete _unBoatR[k]);
    ((_w.boat&&_w.boat.by_route)||[]).forEach(x=>{ const l=_unRn(x.route_id); _unBoatR[l]=(_unBoatR[l]||0)+x.pax; });
    _unVanN=(_w.van&&_w.van.bookings)||0; _unVanPax=(_w.van&&_w.van.pax)||0; Object.keys(_unVanR).forEach(k=>delete _unVanR[k]);
    ((_w.van&&_w.van.by_route)||[]).forEach(x=>{ const l=_unRn(x.route_id); _unVanR[l]=(_unVanR[l]||0)+x.pax; });
    if(_w.reconfirm){   /* §opsByTripExtras · the Re-confirm chip: warnings.reconfirm {bookings, pax, by_route} */
      _unRcN=_w.reconfirm.bookings||0; _unRcPax=_w.reconfirm.pax||0; Object.keys(_unRcR).forEach(k=>delete _unRcR[k]);
      (_w.reconfirm.by_route||[]).forEach(x=>{ const l=_unRn(x.route_id); _unRcR[l]=(_unRcR[l]||0)+x.pax; });
    }
    /* §opsCxlTrip · the Notice line "ทริปยกเลิก" is the server's cancelled_trip {bookings, pax, pending, by_route} */
    const _cx=(typeof window.laOpsByTripCxlDay==='function') ? window.laOpsByTripCxlDay(_srv) : null;
    if(_cx){ _wxN=_cx.bookings; _wxPax=_cx.pax; _wxPend=_cx.pending; Object.keys(_wxR).forEach(k=>delete _wxR[k]);
      _cx.by_route.forEach(x=>{ const l=_unRn(x.route_id); _wxR[l]=(_wxR[l]||0)+x.pax; }); }
    _ntOver('bt'+(_bkV2CityTourOnly?'L':'M'), _srv, _w.reconfirm?['b','v','r']:['b','v'], _ntMove);   /* §ntFast */
    /* §ntFast2 · owner "จัดเรือด้วยนะ จะช้านิดนึงกว่าข้างบนจะอัพเดท": the heads per boat on Boats running are the server's too (routes[].boats[].pax).
       Same overlay: a booking whose boat changed since the answer was drawn moves its heads from the old boat to the new one at once. */
    { const S=(window._btNtSnap||{})['bt'+(_bkV2CityTourOnly?'L':'M')];
      if(S && S.ans===_srv && S.date===date) Object.keys(S.m).forEach(id=>{ const o=S.m[id], n=_ntNow[id], ob=o.bt||[], nb=(n&&n.bt)||[];
        if(JSON.stringify(ob)===JSON.stringify(nb)) return;
        const add=(arr,sg)=>arr.forEach(a=>{ const k=a.r+'|'+a.i, d=_ntBoatD[k]=_ntBoatD[k]||{ad:0,chd:0,inf:0,foc:0}; ['ad','chd','inf','foc'].forEach(q=>{ d[q]+=sg*(a[q]||0); }); });
        add(ob,-1); add(nb,1); }); }
  }
  /* §opsByTripExtras · the return-van chip: the van board's routes[].return_unarranged (this page's marine / land routes only) */
  const _vboard = (typeof window.laOpsVanBoardFor==='function') ? window.laOpsVanBoardFor(date) : null;
  if(_vboard && Array.isArray(_vboard.routes)){
    _unRetN=0; _unRetPax=0; Object.keys(_unRetR).forEach(k=>delete _unRetR[k]);
    _vboard.routes.forEach(r=>{ if((typeof laIsLandRoute==='function' && laBkPgLand(r.route_id))!==_bkV2CityTourOnly) return;
      if(!_pfOk(r.route_id)) return;   /* §pierNotice · §pierNotice2 */
      if(_btWx(r.route_id)) return;   /* §btCxlTrip · a cancelled trip needs no return van */
      (r.return_unarranged||[]).forEach(x=>{ _unRetN++; _unRetPax+=(+x.pax||0); const l=_unRn(r.route_id); _unRetR[l]=(_unRetR[l]||0)+(+x.pax||0); }); });
    _ntOver('vb'+(_bkV2CityTourOnly?'L':'M'), _vboard, ['t'], _ntMove);   /* §ntFast */
  }
  /* §btUnit · ตัวเลขในแถบนี้เป็น "pax" ส่วนเลขบนการ์ดโหมดเป็น "booking"
     ของเดิมสองอันอยู่คนละที่จึงไม่ชนกัน · ตอนนี้อยู่ในหัวเดียวกันแล้ว
     ไม่บอกหน่วยจะอ่านเป็น Re-confirm 4 กับ Phi Phi Bamboo 8 ขัดกันเอง */
  const _brkHtml = m => Object.keys(m).sort((a,b)=>m[b]-m[a]).map(k=>`${esc(k)} <b>${m[k]}</b>`).join(' · ') + ' pax';
  // ⚠ van-group conflict (รถปนกันในกรุ๊ป) → must resolve or a booking ships on the wrong van's job order
  const _vanConf = (typeof bookingV2VanGroupConflicts==='function') ? bookingV2VanGroupConflicts(date) : [];
  const _confTip = _vanConf.map(c=>`${c.routeName} กรุ๊ป ${c.gid}: `+Object.keys(c.vans).map(v=>((typeof vehGet==='function'&&vehGet(v)||{}).name||v)+'×'+c.vans[v]).join(' / ')).join(' · ');
  const _confLbl = _vanConf.map(c=>esc(_unRn(c.routeId))+' ก.'+c.gid).join(' · ');
  /* §rnNotice (2026-12-02) · owner "ส่วน Notice ของระนอง ควรเตือนเรื่อง เอกสาร กับ การออก QR ด้วย" + "ทำเป็นเหมือนแถวแบบเรือ รถ"
     Ranong trips of the day (tmIsRanongRoute, rows already pier-filtered): people whose ตม. data is not complete (tmBkStatus, the row's
     ตม. button rule) and people whose QR is not issued (tmQrStatus, the row's QR tag), per programme, as two more columns of the Notice
     table (chips below → noticeTable in 08-app.js). One booking counted once; cancelled bookings and closed trips left out. */
  let _rnTmN=0,_rnTmPax=0,_rnQrN=0,_rnQrPax=0; const _rnTmR={}, _rnQrR={};
  /* §rnNotice2 (2026-12-03) · owner "อันนี้ให้ขึ้นเฉพาะระนอง พวก ตม QR": only a Ranong login, or the page filtered to Ranong */
  const _rnOnly = ((typeof laMyPier==='function') && laMyPier()==='ranong') || pierF==='ranong';
  if(_rnOnly && typeof tmIsRanongRoute==='function' && typeof tmBkStatus==='function'){ const _seen={};
    rows.forEach(r=>{ if(!r || !r.bk || _btSkip(r) || !tmIsRanongRoute(r.routeId) || _seen[r.bk.id]) return; _seen[r.bk.id]=1;
      try{ const st=tmBkStatus(r.bk); if(!st.n) return; const l=_unRn(r.routeId);
        if(st.miss>0){ _rnTmN++; _rnTmPax+=st.miss; _rnTmR[l]=(_rnTmR[l]||0)+st.miss; }
        const q=(typeof tmQrStatus==='function')?tmQrStatus(r.bk):{n:0,on:0}; if(q.n && q.on<q.n){ _rnQrN++; _rnQrPax+=(q.n-q.on); _rnQrR[l]=(_rnQrR[l]||0)+(q.n-q.on); } }catch(_){} }); }
  /* §gdLangNotice (2026-12-10) · owner "ต้องเอาไปเตือนใน Notice" · ลูกค้าที่ขอไกด์ภาษาที่ 3 (ไม่ใช่ TH/EN) ต้องอยู่ลำเดียวกับไกด์ภาษานั้น
     ฝั่งลูกค้า = pckGuideLangs(b) (ที่เดียวกับป้ายในใบงานไกด์) · ฝั่งเรือ = ใบสั่งงานมัคคุเทศก์ของลำ (goAsn → guide_ids) + ภาษาในทะเบียนไกด์ (goLangsOf)
     ลำที่ยังไม่มีใบสั่งงานไกด์ ไม่ตัดสิน (จัดไกด์ลงเรือกันตอนเย็นวันก่อน) · ใบที่ยังไม่ลงเรือ อยู่ในช่อง "เรือ" อยู่แล้ว
     ทะเบียนไกด์เขียนรหัสเอง (CHN · KOR · GER · FRA) ส่วนใบจองได้ CN · KO · DE · FR → รวบเป็นรหัสเดียวก่อนเทียบ
     §glAck (2026-12-10) · owner "บางลำเราจัดไกด์แยกกัน ให้สามารถกดรับทราบได้" · หนึ่งบรรทัด = หนึ่งลำ × หนึ่งภาษา · กดรับทราบแล้วไม่นับ
       เก็บที่ config gl_ack { "วัน|ลำ|ภาษา": {pax, by, at} } ใช้ร่วมกันทุกเครื่อง · ถ้าลูกค้าภาษานั้นบนลำนั้นเพิ่มเกินที่รับทราบไว้ เตือนใหม่
     นับเป็นคน (pax) · บุ๊กกิ้งที่แยกหลายลำ ดูทีละลำ · รายละเอียดส่งให้ noticeTable (08-app.js) ผ่าน window._glNotice */
  let _glN=0,_glPax=0; const _glR={}, _glTip=[];
  window._glNotice=null;
  if(!_bkV2CityTourOnly && typeof pckGuideLangs==='function' && typeof goAsn==='function'){
    const _GLA={CHN:'CN',ZH:'CN',KOR:'KO',KR:'KO',GER:'DE',DEU:'DE',FRA:'FR',RUS:'RU',ESP:'ES',SPA:'ES',JP:'JA',JPN:'JA',ENG:'EN',THA:'TH',ITA:'IT',POR:'PT'};
    const _gl=c=>{ c=String(c||'').trim().toUpperCase(); return _GLA[c]||c; };
    const _bt={};
    const _boatG=bid=>{ if(_bt[bid]) return _bt[bid];
      let A={g:[]}; try{ A=goAsn(date,bid)||A; }catch(_){}
      const o={has:Array.isArray(A.g)&&A.g.length>0, langs:{}};
      (A.g||[]).forEach(id=>{ const g=(typeof goGuide==='function')?goGuide(id):null; if(!g) return;
        ((typeof goLangsOf==='function')?goLangsOf(g):[]).forEach(c=>{ c=_gl(c); (o.langs[c]=o.langs[c]||[]).push(String(g.nick||g.name||id).trim()); }); });
      return (_bt[bid]=o); };
    const _bName=bid=>{ const bt=(typeof getBoat==='function')?getBoat(bid):null; return (bt&&bt.name)||bid; };
    const _grp={}, _day={};
    (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(b=>{
      if(['cancelled','rejected','cancelled_weather'].includes(b.status)) return;
      const dts=(b.trips||[]).filter(t=>(t.date||'')===date && (typeof laIsLandRoute==='function' && laBkPgLand(t.routeId))===_bkV2CityTourOnly && _pfOk(t.routeId)); if(!dts.length) return;
      if(dts.every(t=>_btWx(t.routeId))) return;
      const rid=dts[0].routeId, O=bkOpsRead(b,date)||{};
      const pax=dts.reduce((s,t)=>s+((typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(t.pax||{}):0),0);
      const parts=(Array.isArray(O.boatSplits)&&O.boatSplits.length>1)
        ? O.boatSplits.map(sp=>({bid:sp.boatId||'', pax:(typeof bkPaxSum==='function'&&typeof bkSplitPax==='function')?bkPaxSum(bkSplitPax(sp)):0}))
        : [{bid:O.boatId||(dts.find(t=>t.charterBoatId)||{}).charterBoatId||'', pax}];
      parts.forEach(pt=>{ if(pt.bid) (_day[rid]=_day[rid]||{})[pt.bid]=1; });   /* ลำของโปรแกรมนี้วันนี้ · ไว้บอกว่าไกด์ภาษานั้นอยู่ลำไหน */
      const need=pckGuideLangs(b).map(_gl).filter(c=>c && c!=='EN' && c!=='TH'); if(!need.length) return;
      parts.forEach(pt=>{ if(!pt.bid || !pt.pax) return; const G=_boatG(pt.bid); if(!G.has) return;
        need.forEach(c=>{ if(G.langs[c]) return; const k=date+'|'+pt.bid+'|'+c;
          const x=(_grp[k]=_grp[k]||{key:k, rid, bid:pt.bid, lang:c, pax:0, who:[]}); x.pax+=pt.pax;
          x.who.push(String(b.leadPax||b.code||b.id).trim()+' '+pt.pax); }); });
    });
    const _keys=Object.keys(_grp);
    if(_keys.length){
      let ack={}; try{ ack=((typeof ctRead==='function')?ctRead('gl_ack'):null)||{}; if(typeof ack==='string') ack=JSON.parse(ack)||{}; }catch(_){ ack={}; }
      const groups=_keys.map(k=>{ const x=_grp[k], a=ack[k];
        x.acked=!!(a && (+a.pax||0)>=x.pax); x.ackBy=a&&a.by||''; x.prog=_unRn(x.rid);
        x.boat={id:x.bid, name:_bName(x.bid), col:(typeof getBoatColor==='function')?getBoatColor(x.bid):null};
        x.has=Object.keys(_day[x.rid]||{}).filter(bid=>_boatG(bid).langs[x.lang]).map(bid=>({id:bid, name:_bName(bid), col:(typeof getBoatColor==='function')?getBoatColor(bid):null, guides:_boatG(bid).langs[x.lang]}));
        return x; }).sort((a,b)=>(a.acked-b.acked)||a.prog.localeCompare(b.prog)||a.boat.name.localeCompare(b.boat.name));
      groups.forEach(x=>{ if(x.acked) return;
        _glPax+=x.pax; _glN++; _glR[x.prog]=(_glR[x.prog]||0)+x.pax;
        _glTip.push(x.boat.name+' · ลูกค้า '+x.lang+' '+x.pax+' คน ไม่มีไกด์ '+x.lang+' · '+(x.has.length?('ไกด์ '+x.lang+' อยู่ '+x.has.map(h=>h.name+' ('+h.guides.join(', ')+')').join(', ')):'ไม่มีไกด์ '+x.lang+' ลำไหนในโปรแกรมนี้')); });
      window._glNotice={date, groups};
    }
  }
  /* §agOnlineBig · NOTICE · owner: "ต้องมีขึ้นใน Notice ด้วยว่า มีบุคกิ้งเข้ามา รอ Approve" แล้ว "Notice ทำเหมือนที่ไม่ได้จัดรถดีกว่า"
     = คอลัมน์ "Agent" ในตาราง ยังไม่ครบ (pax) แบบเดียวกับคอลัมน์ รถ · pax ต่อโปรแกรม · นับทุกวันเดินทาง (Agent มักจองล่วงหน้า)
     ชิปสี #0098BA → 08-app.js noticeTable แปลงเป็นคอลัมน์ · กดแล้วไปแท็บรออนุมัติ
     รายการมาจาก 48-ops-agent-online-alert.js (window.laAgOnlinePend) · ยังไม่ได้ถาม server = ใบรออนุมัติที่โหลดไว้ในเครื่อง */
  const _agOnlL = (Array.isArray(window.laAgOnlinePend) && window.laAgOnlinePend.length) ? window.laAgOnlinePend
    : (SB_BOOKINGS||[]).filter(b=>b && b.status==='pending_approval' && ((b.approval&&b.approval.reason)||((typeof bookingV2PendReason==='function')?bookingV2PendReason(b):''))==='agent_portal')
        .map(b=>{ const t=(b.trips||[])[0]||{}; return {agentId:b.agentId, routeId:t.routeId||'', date:t.date||'', pax:(typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(t.pax||{}):0}; });
  const _agOnlN = _agOnlL.length, _agOnlR = {};
  _agOnlL.forEach(x=>{ const k=_unRn(x.routeId)||'Agent'; _agOnlR[k]=(_agOnlR[k]||0)+(+x.pax||0); });
  const _agOnlTip = _agOnlL.map(x=>{ const a=(typeof sbGetAgent==='function')?sbGetAgent(x.agentId):null; const d=x.date?new Date(x.date+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''; return ((a&&a.name)||x.agentId||'—')+' · '+_unRn(x.routeId)+(d?(' · '+d):'')+' · '+(+x.pax||0)+' pax'; }).join('\n');
  const _unassignBar = (_unBoatN>0||_unVanN>0||_unRetN>0||_vanConf.length>0||_unRcN>0||_rnTmN>0||_rnQrN>0||_glN>0||_agOnlN>0) ? `
      <div class="t2-hd-warn">
        <span class="t2-hd-warnico">&#9888;</span><span class="t2-hd-warntxt">${laT('ยังจัดไม่ครบ')}</span>
        ${_unBoatN>0?`<button class="t2-hd-warnchip" style="background:#C0392B" onclick="if(!_bkV2.boatAssignMode)bookingV2ToggleBoatMode()" title="${laTp('ยังไม่จัดเรือ {0} booking · {1} pax · คลิกเข้าโหมดจัดเรือ', _unBoatN, _unBoatPax)}">Boat · ${_brkHtml(_unBoatR)}</button>`:''}
        ${_unVanN>0?`<button class="t2-hd-warnchip" style="background:#E07C24" onclick="if(!_bkV2.vanAssignMode)bookingV2ToggleVanMode()" title="${laTp('ยังไม่จัดรถ (ขาไป) {0} booking · {1} pax · คลิกเข้าโหมดจัดรถ', _unVanN, _unVanPax)}">Van · ${_brkHtml(_unVanR)}</button>`:''}
        ${_unRetN>0?`<button class="t2-hd-warnchip" style="background:#B8860B" onclick="if(!_bkV2.vanAssignMode)bookingV2ToggleVanMode()" title="${laTp('ยังไม่จัดรถกลับ (ส่งคนละที่) {0} booking · {1} pax · คลิกเข้าโหมดจัดรถ', _unRetN, _unRetPax)}">${laT('รถกลับ')} · ${_brkHtml(_unRetR)}</button>`:''}
        ${_vanConf.length>0?`<button class="t2-hd-warnchip" style="background:#7A1FA2" onclick="if(!_bkV2.vanAssignMode)bookingV2ToggleVanMode()" title="${laT('รถปนกันในกรุ๊ป (booking จะขึ้นใบงานผิดคัน) — เข้าโหมด Van แล้วเลือกรถของกรุ๊ปใหม่ให้เป็นคันเดียว')} · ${esc(_confTip)}">${laT('รถปนกัน')} · ${_confLbl}</button>`:''}
        ${_unRcN>0?`<button class="t2-hd-warnchip" style="background:#185FA5" onclick="if(!_bkV2.reconfirmMode)bookingV2ToggleReconfirmMode()" title="${laTp('ยังไม่ได้ re-confirm {0} booking · {1} pax · คลิกเข้าโหมด Re-Confirm', _unRcN, _unRcPax)}">Re-confirm · ${_brkHtml(_unRcR)}</button>`:''}
        ${_rnTmN>0?`<button class="t2-hd-warnchip" style="background:#0F6E56;cursor:default" title="${laTp('เอกสาร ตม. ยังไม่ครบ {0} booking · {1} คน · กดปุ่ม ตม. ที่แถวเพื่อกรอก', _rnTmN, _rnTmPax)}">${laT('ตม.')} · ${_brkHtml(_rnTmR)}</button>`:''}
        ${_rnQrN>0?`<button class="t2-hd-warnchip" style="background:#5B289A;cursor:default" title="${laTp('ยังไม่ออก QR {0} booking · {1} คน · ติ๊กออกแล้วในตารางกรอก ตม.', _rnQrN, _rnQrPax)}">QR · ${_brkHtml(_rnQrR)}</button>`:''}
        ${_agOnlN>0?`<button class="t2-hd-warnchip" style="background:#0098BA" onclick="bookingV2SwitchTab('approvals')" title="${esc(laTp('Agent จองเอง (Online) รอ Approve {0} booking · ทุกวันเดินทาง · คลิกไปแท็บรออนุมัติ', _agOnlN)+'\n'+_agOnlTip)}">Agent · ${_brkHtml(_agOnlR)}</button>`:''}
        ${_glN>0?`<button class="t2-hd-warnchip" style="background:#0E7490" onclick="if(!_bkV2.boatAssignMode)bookingV2ToggleBoatMode()" title="${esc(_glTip.join('\n'))}">${laT('ไกด์ภาษา')} · ${_brkHtml(_glR)}</button>`:''}
      </div>` : '';

  // §Check-in status · สรุปผลจากหน้าเช็คอินรถ / เช็คอินหน้าท่า ของวันนี้ (อ่านอย่างเดียว · ไม่แตะยอดจอง)
  const _ckBar = (function(){
    if(typeof ckSummary!=='function') return '';
    let vD=0,vT=0,vN=0,pD=0,pT=0,pN=0;
    (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).forEach(b=>{
      if(['cancelled','rejected','cancelled_weather'].includes(b.status)) return;
      // §cityTourView · marine page (flag off) excludes land trips · land page (flag on) excludes marine trips
      const _dts=(b.trips||[]).filter(t=>(t.date||'')===date && _pfOk(t.routeId)); if(!_dts.length) return;   /* §pierScope2 · §pierNotice2 */
      if(!_dts.some(t=>(typeof laIsLandRoute==='function' && laBkPgLand(t.routeId))===_bkV2CityTourOnly)) return;
      const s=ckSummary(b,date); if(!s) return;
      const _o=(typeof bkOpsRead==='function')?bkOpsRead(b,date):(b.ops||{});
      if(_o.vanId){ vT++; if(s.van&&s.van.at){ vD++; vN+=s.vanNoShow; } }
      if(_o.boatId){ pT++; if(s.pier&&s.pier.at){ pD++; pN+=s.pierNoShow; } }
    });
    if(!vD && !pD) return '';
    return `<div style="display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:8px;padding:4px 10px;background:#F1F8F5;border:1px solid #CFE7DC;border-radius:8px">
      <span style="font-size:11px;font-weight:700;color:#0F6E56">&#10003; ${laT('เช็คอินหน้างาน')}</span>
      ${vD?`<button onclick="nav(document.querySelector('[data-view=vancheckin]'))" title="${laT('ไปหน้าเช็คอินรถ')}" style="font-size:10.5px;font-weight:700;color:#fff;background:#0F6E56;border:none;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit">${laT('รถ')} ${vD}/${vT}${vN>0?` · No-show ${vN}`:''}</button>`:''}
      ${pD?`<button onclick="nav(document.querySelector('[data-view=piercheckin]'))" title="${laT('ไปหน้าเช็คอินหน้าท่า')}" style="font-size:10.5px;font-weight:700;color:#fff;background:#185FA5;border:none;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit">${laT('ท่าเรือ')} ${pD}/${pT}${pN>0?` · No-show ${pN}`:''}</button>`:''}
      <span style="font-size:10px;color:#5F7A70">${laT('ป้าย No-show อยู่บนแถว booking · ยอดจอง/ราคาไม่ถูกแก้')}</span>
    </div>`;
  })();

  /* ══ §btHead (2026-09-04) · หัวหน้า By-trip · ยกโครงมาจากเช็คอินหน้าท่า ═══════
     ของเดิมเป็นแถบยาวแถบเดียว: ปุ่มโหมด + การ์ดโปรแกรมทุกตัวเรียงต่อกัน แล้วมีแถบ
     เตือนซ้อนลงมาอีก 2-3 ชั้น · ผลคือความสูงไม่คงที่ (338-520px แล้วแต่วัน) ตรึงไม่ได้
     และ "ที่นั่งว่าง" ซึ่งเป็นตัวเลขที่ต้องตัดสินใจทุกครั้ง ไปอยู่ปลายแถวที่ต้องไถหา

     ของใหม่แบ่งเป็น 3 กรอบ ความสูงคงที่:
       ซ้าย  · โปรแกรมวันนี้ (ท่า + ตระกูล + รอบย่อย + ที่นั่งว่างเป็นชิปสี)
       กลาง  · เรือของทริปที่เลือก (ไม่เลือก = ไล่ให้ดูว่าทริปไหนมีเรืออะไร)
       ขวา   · โหมด/ค้นหา + Seat Lock + Notice

     ไม่มีฟังก์ชันไหนถูกเปลี่ยนพฤติกรรม · ทุกปุ่มยิงเข้าตัวเดิมทั้งหมด
     (bookingV2Tab2SetPier / SetFamily / SetRoute / ToggleVanMode / ToggleBoatMode /
      ToggleReconfirmMode / LockManageOpen / LockFromCalendar)                     */
  const _btSelRid = routeF || null;
  const _btSelFam = _btSelRid ? _btFam(_btSelRid)
                  : (famF ? (((_famList.find(a=>a.fam.id===famF))||{}).fam||null) : null);
  const _btCol  = (_btSelFam && _btSelFam.color) || '';
  const _btTint = t => _btCol && typeof pckTint==='function' ? pckTint(_btCol,t)
                                                            : (t>0.6?'#F6F8FB':'#E6EAF0');   /* §btSnow (2026-12-04) · owner เลือก W2 ขาวหิมะ ตอนเป็น LOVE ANDAMAN (ไม่เลือกโปรแกรม) · เดิม #E9E7E3 / #D6D2CA */
  /* §lavoyaCI (2026-12-26) · owner picked CI yellow (#FBA100) for the header band of the Lavoya page, wordmark in black.
     Only while no programme family is picked: a picked family tints the band its own colour, as on every page. */
  const _btLvBand = !_btCol && (typeof _bkV2LavoyaOnly!=='undefined' && !!_bkV2LavoyaOnly);
  const _btBand = _btLvBand ? '#FBA100' : _btTint(0.82), _btBandB = _btLvBand ? '#E08F00' : _btTint(0.52);

  /* ── ช่วยกัน ─────────────────────────────────────────────────────────── */
  const _btSub = rid => {                       // ชื่อรอบย่อย · ตัดชื่อตระกูลออก
    const rn=(((typeof getRoute==='function'&&getRoute(rid))||{}).name)||rid;
    const fm=(bookingV2RouteFamily(rid)||{}).name||'';
    let x=String(rn).replace(fm,'').replace(/^[\s·\-]*by[\s·\-]*/i,'').replace(/^[\s·\-]+/,'').trim();
    return x || ((typeof bookingV2RouteShort==='function'&&bookingV2RouteShort(rid))||rid);
  };
  const _btDep = rid => (((typeof getRoute==='function'&&getRoute(rid))||{}).times||[])[0]||'';
  const _btPier= rid => { const p=(((typeof getRoute==='function'&&getRoute(rid))||{}).pier)||'';
    return p==='tublamu'?'Tub Lamu':p==='panwa'?'Visit Panwa':p==='ranong'?'Ranong':p==='rawai'?'Rawai':p; };
  /* เรือของทริปหนึ่ง · ลำที่ Boat Operation จัดไว้ + ลำที่มี booking เกาะอยู่จริง */
  /* w6-d · the figures of a boat on a route that day are the server's (GET /operations/by-trip routes[].boats: pax, capacity, over, over_by) */
  const _btSrvBoat = (rid,bid)=>{ const sr=(_srv&&Array.isArray(_srv.routes))?_srv.routes.find(x=>x.route_id===rid):null; return (sr&&Array.isArray(sr.boats))?(sr.boats.find(x=>x.boat_id===bid)||null):null; };
  /* ══ §btBd (2026-10-17) · owner "หน้าโปรแกรม อยากได้เพิ่มที่แยก AD CHD INF FOC แต่จะทำยังไงไม่ให้ดูรก
     · Boat Running ของเรือแต่ละลำ ก็อยากเห็นแยก AD CHD INF FOC"
     ไม่ให้รก: ตัวเลขเล็ก สีจาง ตัวอักษรย่อ A C I F · ประเภทที่เป็น 0 ไม่แสดงเลย (ส่วนใหญ่ INF/FOC เป็น 0)
     โปรแกรมที่วิ่ง variant เดียว แถวหัวไม่แสดงซ้ำ (ตัวเลขเดียวกับแถวล่าง) · ชี้เมาส์ได้ครบสี่ตัว · นับจากใบจองชุดเดียวกับตัวเลข pax ของแถวนั้น (ไม่นับใบยกเลิก) */
  const _btBdOf = list => { const o={ad:0,chd:0,inf:0,foc:0};
    (list||[]).forEach(r=>{ if(_btSkip(r)) return; o.ad+=P(r.pax,'ad'); o.chd+=P(r.pax,'chd'); o.inf+=P(r.pax,'inf'); o.foc+=P(r.pax,'foc'); });
    return o; };
  const _btBdHtml = (o,cls) => { o=o||{};
    const ks=[['ad','A'],['chd','C'],['inf','I'],['foc','F']].filter(x=>(+o[x[0]]||0)>0);
    if(!ks.length) return '';
    return `<span class="bt-bd${cls?' '+cls:''}" title="AD ${+o.ad||0} · CHD ${+o.chd||0} · INF ${+o.inf||0} · FOC ${+o.foc||0}">`
      + ks.map(x=>`<span class="${x[0]}"><b>${+o[x[0]]}</b>${x[1]}</span>`).join('') + '</span>'; };
  /* §btChtrChip · boat carries a private-charter booking (bookingMode 'charter') */
  const _btChtrChip = b => b && b.chtr
    ? '<span class="bt-chtr" title="Private charter" style="display:inline-block;margin:0 4px;padding:1px 6px;border-radius:9px;background:#FCEBD9;color:#9A4A00;font-size:10.5px;font-weight:700;white-space:nowrap;vertical-align:middle">&#9973; เหมาลำ</span>'
    : '';
  /* §rawaiPier · เวลาออก + คำเตือนของเรือแต่ละลำในการ์ด Boats running (เฉพาะโปรแกรมที่ออกตามเวลาลูกค้า) */
  const _btDepSlots = rid => { const fx=(typeof laRouteFlex==='function')?laRouteFlex(rid):null; return (fx&&fx.on) ? bookingV2DepartSlots(groups[rid]||[], date, fx) : null; };
  const _btDepTag = (rid,b) => { const sl=_btDepSlots(rid); if(!sl) return '';
    const mine=sl.filter(x=>x.boats.indexOf(b.id)>=0); if(!mine.length) return '';
    const tm=mine.map(x=>x.time||'ไม่ระบุเวลา').join(' · ');
    const w=[]; mine.forEach(x=>x.warns.forEach(t=>{ if(w.indexOf(t)<0) w.push(t); })); if(mine.length>1) w.push('เรือลำเดียวมี '+mine.length+' เวลาออก');
    return `<span class="bt-dep${w.length?' warn':''}" title="${esc(w.length?w.join(' · '):'พร้อมออก')}">${esc(tm)}${w.length?(' &#9888; '+esc(w[0].replace(/ · .*/,''))):''}</span>`; };
  const _btDepExtra = (rid,cls) => { const sl=_btDepSlots(rid); if(!sl) return '';
    return sl.filter(x=>!x.boats.length).map(x=>`<span class="${cls} bt-depx" title="${esc(x.warns.join(' · '))}">&#9888; ${esc(x.time||'ยังไม่ระบุเวลาออก')} · ${x.pax} pax · ยังไม่จัดเรือ</span>`).join(''); };
  /* §ntFast2 · the server's boats of a trip with the heads moved since its answer (see _ntBoatD) · a boat the answer does not list yet is added */
  const _ntBoatFix = (rid,list) => {
    const ks=Object.keys(_ntBoatD).filter(k=>k.slice(0,rid.length+1)===rid+'|'); if(!ks.length) return list;
    const out=list.map(b=>Object.assign({},b,{bd:b.bd?Object.assign({},b.bd):null}));
    ks.forEach(k=>{ const bid=k.slice(rid.length+1), d=_ntBoatD[k], dn=d.ad+d.chd+d.inf+d.foc; if(!d.ad&&!d.chd&&!d.inf&&!d.foc) return;
      let b=out.find(x=>x.id===bid);
      if(!b){ if(dn<=0) return; const bo=((typeof BOATS!=='undefined'?BOATS:[]).find(x=>x.id===bid))||{};
        const cap=(typeof boatCapFor==='function')?((+boatCapFor(bid,date))||+(bo.capacity||bo.cap||0)||0):(+(bo.capacity||bo.cap||0)||0);
        let c='#5b6472'; if(typeof getBoatColor==='function'){ const _c=getBoatColor(bid); if(_c&&_c.text) c=_c.fill||_c.text; }
        b={id:bid,name:bo.name||bid,col:c,pax:0,bd:{ad:0,chd:0,inf:0,foc:0},cap:cap,over:false,overBy:0,ovn:null,chtr:false}; out.push(b); }
      b.pax=Math.max(0,(+b.pax||0)+dn);
      if(b.bd) ['ad','chd','inf','foc'].forEach(q=>{ b.bd[q]=Math.max(0,(+b.bd[q]||0)+d[q]); });
      b.over=b.cap>0&&b.pax>b.cap; b.overBy=b.over?b.pax-b.cap:0; });
    return out;
  };
  const _btBoats = rid => {
    /* w6-a MARKED EDIT (§opsByTripBoats · ops/91-ops-by-trip-boats.js): the boats of a trip with their heads, seats and "over" are the server's (by-trip routes[].boats) */
    const _sb=(_srv && typeof window.laOpsByTripBoats==='function')?window.laOpsByTripBoats(_srv,rid):null;
    if(_sb) return _ntBoatFix(rid,_sb);
    const acc={}, order=[];
    ((typeof baBoatsForRoute==='function')?baBoatsForRoute(date,rid):[]).forEach(x=>{
      if(acc[x.boatId]) return; acc[x.boatId]={boat:x.boat||{},pax:0,bd:{ad:0,chd:0,inf:0,foc:0}}; order.push(x.boatId); });
    (groups[rid]||[]).forEach(r=>{ if(r.cxl) return;
      const bid = r.charter ? (r.charterBoatId||bkOpsRead(r.bk,date).boatId)
                            : bkOpsRead(r.bk,date).boatId;
      if(!bid) return;
      if(!acc[bid]){ const bo=((typeof BOATS!=='undefined'?BOATS:[]).find(b=>b.id===bid))||{};
        acc[bid]={boat:bo,pax:0,bd:{ad:0,chd:0,inf:0,foc:0}}; order.push(bid); }
      acc[bid].pax += P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
      if(r.charter) acc[bid].chtr=true;   /* §btChtrChip · private charter marker on the boat row */
      ['ad','chd','inf','foc'].forEach(k=>{ acc[bid].bd[k]+=P(r.pax,k); });   /* §btBd */
    });
    /* §ovnSpan · ลำที่ติดใบเหมาค้างเกาะ · วันระหว่างทางไม่มี trip ในใบเลย
       จึงไม่เข้าทั้งทาง baBoatsForRoute (ตัดเรือเหมาออกโดยตั้งใจ) และทางบุคกิ้ง
       ผลคือกระดานวันที่ 17-18 ว่างเปล่า ทั้งที่เรือติดงานอยู่ · เติมเข้ามาเอง
       ไม่ใส่จำนวนคน เพราะวันนั้นไม่มีใครขึ้นเรือ · ป้าย "ค้างเกาะ" บอกแทน */
    if(typeof bkOvnHoldMap==='function'){
      try{ bkOvnHoldMap(date).forEach((h,bid)=>{
        if(h.routeId!==rid) return;
        /* §ovnRow · แถวจำลองของวันระหว่างทางใส่เรือเข้ามาแล้ว (pax 0)
           ติดป้ายค้างเกาะทับให้ · วันที่มีคนเดินทางจริง (ขาไป/ขากลับ) ไม่แตะ */
        if(acc[bid]){ if(!acc[bid].pax) acc[bid].ovn=h; return; }
        const bo=((typeof BOATS!=='undefined'?BOATS:[]).find(b=>b.id===bid))||{};
        acc[bid]={boat:bo,pax:0,ovn:h}; order.push(bid);
      }); }catch(_){}
    }
    return order.map(bid=>{ const a=acc[bid], bo=a.boat||{};
      /* §btCapOvr (2026-10-22) · owner "Cap ที่ปลดเพิ่ม เป็นบัคไหม ของ tadeo" (23 ต.ค. · Tadeo 31/38 แต่ Capacity รวม 74)
         ยอด Capacity ของทริปมาจาก getAllotment ซึ่งใช้ cap รายวัน (BOAT_CAP_OVR) · แถวเรือเคยอ่าน boat.cap ตรง ๆ
         ปลด cap ของวันนั้นเพิ่มแล้ว แถวเรือยังโชว์ cap ปกติ ตัวเลขสองที่จึงไม่ตรงกัน · ใช้ cap ของวันนั้นเหมือนกัน */
      const _cBase=+(bo.capacity||bo.cap||bo.licensePax||0)||0;
      const cap=(typeof boatCapFor==='function' && bid)?((+boatCapFor(bid,date))||_cBase):_cBase;
      let c='#5b6472'; if(typeof getBoatColor==='function'){ const _c=getBoatColor(bid); if(_c&&_c.text) c=_c.fill||_c.text; }   /* §boatFill */
      const _sop=btSwOp(date, bid)||{};   /* §btSwap */
      if(_sop.type==='rescue'){ const _ev=(btSwOp(date,_sop.rescueFor)||{}).swap||{}; const _pr=_sop.prev&&_sop.prev.route?((((typeof getRoute==='function'&&getRoute(_sop.prev.route))||{}).name)||_sop.prev.route):'';
        return {id:bid,name:bo.name||bid,col:c,pax:(+_ev.pax||0),cap:0,over:false,ovn:null,bd:null,rescue:{for:_sop.rescueFor,prev:_pr}}; }
      const _sb=_btSrvBoat(rid,bid);
      if(_sb) return {id:bid,name:bo.name||_sb.boat_name||bid,col:c,pax:+_sb.pax||0,cap:(+_sb.capacity>0?+_sb.capacity:cap),over:!!_sb.over,overBy:+_sb.over_by||0,ovn:a.ovn||null,bd:_sb.pax_by_type||a.bd||null,swap:_sop.swap||null,chtr:!!a.chtr};   /* §opsByTripBd MARKED EDIT · A/C/I/F of a boat is the server's (routes[].boats[].pax_by_type) */
      return {id:bid,name:bo.name||bid,col:c,pax:a.pax,cap:cap,over:cap>0&&a.pax>cap,ovn:a.ovn||null,bd:a.bd||null,swap:_sop.swap||null,chtr:!!a.chtr};
    });
  };

  /* §btGhost (2026-09-24) · ทริปที่ "ค้างอยู่" บนกระดานทั้งที่ไม่เหลือ booking แล้ว
     ผู้ใช้เจอเอง · โปรแกรมเคยวิ่งปกติ แล้วมีเหตุต้องปิด · พอเคลียร์ booking หมด
     แถวยังคาอยู่ ขึ้น 0/0 กับป้ายแดง "full" ซึ่งอ่านว่า "เต็มแล้ว" — คนละเรื่องกับความจริง
     ความจริงคือ "ไม่มีเรือ ไม่มีที่นั่ง" และมันยังอยู่เพราะมีอะไรสักอย่างค้างไว้
     ทริปจะถูกดันขึ้นกระดานได้สามทาง (ดู _allRidsAll ข้างบน) · ล็อกที่นั่ง · ใบที่ย้ายวันออกไป
     · ใบรออนุมัติ · ตัวนี้บอกว่าทางไหน คนจะได้รู้ว่าต้องไปปลดที่ไหน แทนที่จะเดา */
  const _btWhy = rid => {
    const live = (groups[rid]||[]).filter(r=>!r.cxl).length;
    if(live) return null;                       /* ยังมีคนจองอยู่ · ไม่ใช่แถวค้าง */
    const why = [];
    const lks = (typeof bookingV2LocksFor==='function') ? bookingV2LocksFor(rid,date).filter(l=>!l.parentId) : [];
    if(lks.length){
      const left = lks.reduce((n,l)=>n+((typeof bookingV2LockHeldRemaining==='function')?bookingV2LockHeldRemaining(l,date):(+l.qty||0)),0);
      const who  = [...new Set(lks.map(l=>(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):(l.holderId||'')))]
                    .filter(Boolean).slice(0,2).join(' · ');
      why.push({k:'lock', t:laTp('ล็อกที่นั่งค้างไว้ {0} ที่', left)+(who?(' · '+who):''), go:'bookingV2SwitchTab(\'locks\')'});
    }
    const _bh = _btHoldsOf(rid);
    if(_bh.length){
      const who = [...new Set(_bh.map(l=>(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):(l.holderId||'')))]
                    .filter(Boolean).slice(0,2).join(' · ');
      why.push({k:'lock', t:laTp('เรือกันไว้ทั้งลำ {0} ลำ', _bh.length)+(who?(' · '+who):''), go:'bookingV2SwitchTab(\'locks\')'});
    }
    if((pendGroups[rid]||[]).length)
      why.push({k:'pend', t:laTp('ใบรออนุมัติ {0} ใบ', (pendGroups[rid]||[]).length), go:'bookingV2SwitchTab(\'approvals\')'});
    if(reschedFromRouteIds.indexOf(rid)>=0)
      why.push({k:'resch', t:laT('มีใบที่ย้ายวันออกจากวันนี้'), go:''});
    return why.length ? why : [{k:'none', t:laT('ไม่เหลือ booking แล้ว'), go:''}];
  };
  const _btWhyHtml = rid => {
    const w=_btWhy(rid); if(!w) return '';
    return '<div class="bt-ghost">'+w.map(x=>
      '<span class="g'+x.k+'"'+(x.go?(' onclick="event.stopPropagation();'+x.go+'" title="'+laT('ไปจัดการ')+'"'):'')+'>'
      +esc(x.t)+(x.go?' &rarr;':'')+'</span>').join('')+'</div>';
  };

  /* §bkLockMf · เรือที่กันไว้ไม่ใช่ "เรือที่วิ่ง" จึงไม่เข้า _btBoats (ตัวเลขจำนวนลำจะเพี้ยน)
     แต่ต้องเห็นว่าลำไหนหายไปกับใคร · วาดเป็นชิปแยกสีต่อท้ายรายชื่อเรือ */
  const _btHoldChips = (rid, cls) => _btHoldsOf(rid).map(l=>{
    const nm=(typeof bookingV2BoatNameOf==='function')?bookingV2BoatNameOf(l.boatId):String(l.boatId||'');
    const who=(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):String(l.holderId||'');
    return `<span class="${cls} bt-bholdc" style="background:#F3EBFA;border-color:#DCC7EE;color:#53207A" title="${esc(laT('กันทั้งลำ'))} · ${esc(who)}${l.reason?(' · '+esc(l.reason)):''}">&#9973; ${esc(nm)} <span style="font-weight:600;opacity:.85">${esc(laT('กันทั้งลำ'))} · ${esc(who)}</span></span>`;
  }).join('');

  /* ══ กรอบซ้าย · โปรแกรมวันนี้ ════════════════════════════════════════════ */
  const _btPierBtn = (v,l)=>((typeof laPierScoped==='function')&&laPierScoped()) ? '' : `<button class="bt-seg-b${pierF===v?' on':''}" onclick="bookingV2Tab2SetPier('${v}')">${l}</button>`;   /* §pierScope */
  /* §salesHead · sales login (view-only on operations) gets its own header cards · bookingV2SalesHead.js */
  const _sh = _sv && typeof bookingV2SalesHead==='function'
    ? bookingV2SalesHead({date, rows:rowsPier, routeIds:[...new Set((typeof ROUTES!=='undefined'?ROUTES:[]).map(x=>x.id))], esc, P, skip:_btSkip})
    : null;
  /* §trProg · Transfer / City Tour page: Transfer only journeys in the Programmes card (one row per route · click = route filter, like a programme variant) */
  const _btTrProg = (_bkV2CityTourOnly && typeof bookingV2TransferProgSummary==='function') ? bookingV2TransferProgSummary(date, pierF) : [];
  const _btTrProgHtml = _btTrProg.length ? (()=>{
    const pax=_btTrProg.reduce((s,x)=>s+x.pax,0), jn=_btTrProg.reduce((s,x)=>s+x.journeys,0), un=_btTrProg.reduce((s,x)=>s+x.un,0);
    return `<div class="bt-pgf" style="--e:#E8622A;--ink:#E8622A;background:#FFF3EA" title="Transfer only journeys on this day">
      <span class="ar">&#9662;</span><span class="dot"></span><span class="nm">Transfer</span><span class="n">${pax}</span>
      <span class="sp"><span class="bt-tag run">${jn} journey${jn===1?'':'s'}</span>${un>0?`<span class="bt-tag no">${un} ยังไม่จัดรถ</span>`:''}</span></div>`
    + _btTrProg.map(x=>{ const on=(routeF===x.rid);
      return `<div class="bt-pgv${on?' on':''}" onclick="bookingV2Tab2SetRoute('${on?'':esc(x.rid)}')" title="${esc(x.name)} · ${x.bookings} booking · ${x.pax} pax">
        <span class="vn">${esc(x.name)}</span><span>${x.first?('first pickup '+esc(x.first)):''}</span>
        <span class="sp"><span class="bt-seat"><b>${x.pax}</b> pax</span><span class="bt-free ${x.un>0?'low':'ok'}">${x.un>0?(x.un+' ยังไม่จัดรถ'):'จัดรถครบ'}</span></span></div>`; }).join('');
  })() : '';
  /* §pgHideOff (2026-12-24) · owner "Not running ไม่ต้องขึ้นก็ได้"
     A programme that does not run that day is left out of this card and of its counts, also when only a seat lock or a placed boat brought it in
     (the lock stays in the Seat Lock card and in the table). It is still listed while a live or pending booking sits on it, so those guests are not lost.
     A cancelled trip is not "not running": it keeps its row. */
  const _btPgShow = rid => _btWx(rid) || (typeof bookingV2IsRouteOpenOn!=='function') || bookingV2IsRouteOpenOn(rid,date)
    || rowsPier.some(r=>r.routeId===rid && !r.cxl)
    || !!(_srv && _srv.routes.some(x=>x.route_id===rid && x.pax && x.pax.total>0));
  const _btPgFams = _famList.filter(a=>[...a.rids].some(_btPgShow));
  const _btProgBody = _btPgFams.map(a=>{
    const on=a.fam.solo?(routeF===a.fam.solo):(famF===a.fam.id), col=a.fam.color||'#8b909c';
    const rids=[...a.rids].filter(_btPgShow).filter(x=>{ if(pierF==='all') return true;
        const rt=(typeof ROUTES!=='undefined'?ROUTES:[]).find(z=>z.id===x); return rt && rt.pier===pierF; })
      .sort((x,y)=>String(_btDep(x)).localeCompare(String(_btDep(y))) || _btOrdCmp(x,y));   /* §btOrder · เวลาเดียวกัน → ลำดับที่ตั้งไว้ (Program Config) */
    const nRun=rids.filter(r=>!_btWx(r) && ((typeof bookingV2IsRouteOpenOn!=='function')||bookingV2IsRouteOpenOn(r,date))).length;
    /* §famSum (2026-10-13) · owner "ตัวผลรวมที่เป็น Variant เพิ่มจำนวนล็อคทั้งหมดด้วย และผลรวมจะเป็นเท่าไหร่"
       แถวหัวโปรแกรมรวมทุก variant ที่วิ่งวันนี้: 🔒 ล็อกทั้งหมด · รวม = จอง + ล็อก / ที่นั่งทั้งหมด · ว่าง
       ตัวเลขมาจากชุดเดียวกับแถว variant (getAllotment · bookingV2LockedTotal) ผลรวมจึงตรงกับที่บวกด้วยตาเสมอ
       variant ที่ไม่ได้ตั้งโควตา (โปรแกรมบก) นับยอดจอง แต่ไม่มีที่นั่งให้หาร */
    let _fBk=0,_fCap=0,_fLk=0,_fAv=0,_fCapN=0;
    const vars=rids.map(rid=>{
      const open=(typeof bookingV2IsRouteOpenOn!=='function')||bookingV2IsRouteOpenOn(rid,date);
      const ron=(routeF===rid);
      const nm=esc(_btSub(rid)), dep=_btDep(rid), pr=_btPier(rid);
      if(_btWx(rid)){ const _ws=_btWxSrv(rid); const _wn=_ws ? _ws.pax : rowsPier.filter(r=>r.routeId===rid && !r.cxl).reduce((s,r)=>s+P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'),0);   /* §opsCxlTrip · the server's cancelled_trip.pax · (lk's _btBdOf skips these rows, so it showed 0) */
        return `<div class="bt-pgv off" onclick="bookingV2SwitchTab('cancel')" title="${laT('ทริปนี้ถูกยกเลิก · ไม่นับคนเข้ายอด · เปิดแท็บ Cancellations')}"><span class="vn">${nm}</span><span>${esc(dep)}${pr?' · '+esc(pr):''}</span><span class="sp">${_wn?`<span class="bt-seat" style="color:#A32D2D"><b>${_wn}</b> pax</span>`:''}<span class="bt-free none" style="background:#FBE4E0;color:#A32D2D">${esc(_btWxLbl(rid))}</span></span></div>`; }
      if(!open) return `<div class="bt-pgv off"><span class="vn">${nm}</span><span>${esc(dep)}${pr?' · '+esc(pr):''} · not running</span><span class="sp"><span class="bt-free none">&mdash;</span></span></div>`;
      const al=(typeof getAllotment==='function')?getAllotment(rid,date):null;
      /* §noCapSeat · โปรแกรมบกที่ยังไม่ตั้ง dailyCap · getAllotment ตั้งใจ return ศูนย์ทั้งก้อน
         (04-data-core.js · "ยังไม่ตั้งโควตา = ปล่อยขายเหมือนเดิม") แต่การ์ดนี้เคยอ่าน seatsAvailable<=0
         แล้วปั๊ม full สีแดง → "ขายได้ไม่อั้น" กลายเป็น "เต็มแล้ว" กลับหัวกันพอดี
         เคสนี้โชว์แค่ยอดที่จองแล้ว ไม่มีตัวหาร ไม่มีป้ายเต็ม · ต้องเรียก getSeatsConsumed เอง
         เพราะ getAllotment return ก่อนถึงบรรทัดที่คำนวณมัน */
      const _noCap = !al || !al.hasAllotment;
      const bk=_noCap?((typeof getSeatsConsumed==='function')?getSeatsConsumed(rid,date):0):(al.seatsConsumed||0);
      const cap=al?(al.availableCapacity||0):0, av=al?(al.seatsAvailable||0):0;
      const lk=(typeof bookingV2LockedTotal==='function')?bookingV2LockedTotal(rid,date):0;
      const fr=cap>0?av/cap:0;
      const fc = av<=0 ? 'full' : (fr<0.20 ? 'low' : 'ok');
      _fBk+=bk; _fLk+=lk; if(!_noCap){ _fCap+=cap; _fAv+=Math.max(0,av); _fCapN++; }   /* §famSum */
      /* §btLost3 · คนที่ไม่มา/ยกเลิกหน้างานของรอบนี้ (จากหน้าเช็คอิน) · ป้ายแดงเฉพาะรอบที่มี · tooltip บอกตัวเลขเต็ม */
      const _vL=_btLostRoute(rid), _vLost=_vL.lost, _vPax=_vL.booked;
      const _cxlHtml=_vLost>0?`<span class="bt-cxl" title="${laT('จอง')} ${_vPax} · ${laT('ไม่มา/ยกเลิกหน้างาน')} ${_vLost} · ${laT('เดินทางจริง')} ${_vPax-_vLost} (${laT('จากหน้าเช็คอิน')})">CXL ${_vLost}</span>`:'';
      const _seatHtml = _noCap ? `<span class="bt-seat"><b>${bk}</b> booked</span>${_cxlHtml}<span class="bt-free none">${laT('ไม่จำกัด')}</span>`
                               : `<span class="bt-seat"><b>${bk}</b>/${cap}</span>${_cxlHtml}<span class="bt-free ${fc}">${av<=0?'full':(av+' free')}</span>`;
      const _seatTip = _noCap ? `booked ${bk} · ${laT('ไม่ได้ตั้งโควตา (ขายได้ไม่จำกัด)')}` : `booked ${bk}/${cap} · ${av} free`;
      return `<div class="bt-pgv${ron?' on':''}" onclick="bookingV2Tab2SetRoute('${ron?'':rid}')" title="${esc(_btSub(rid))} · ${_seatTip}">
        <span class="vn">${nm}</span><span>${esc(dep)}${pr?' · '+esc(pr):''}</span>${/* §opsByTripBd MARKED EDIT */_btBdHtml((_srv&&typeof window.laOpsByTripBd==='function')?window.laOpsByTripBd(_srv,[rid]):_btBdOf(rowsPier.filter(r=>r.routeId===rid)),'v')}
        <span class="sp">${_btHoldsOf(rid).length?`<span class="bt-lk bt-bhold" style="background:#F3EBFA;color:#53207A;border-color:#DCC7EE" title="${laT('เรือที่กันไว้ทั้งลำให้เอเยนต์ · ไม่อยู่ในพูลขายที่นั่งแล้ว')}">&#9973; ${_btHoldsOf(rid).length}</span>`:''}${lk>0?`<span class="bt-lk">&#128274; ${lk}</span>`:''}${_seatHtml}</span></div>`;
    }).join('');
    return `<div class="bt-pgf${on?' on':''}" style="--e:${col};--ink:${col};background:${(typeof pckTint==='function')?pckTint(col,0.90):'#F5F3F0'}" onclick="${a.fam.solo?`bookingV2Tab2SetRoute('${on?'':a.fam.solo}')`:`bookingV2Tab2SetFamily('${on&&!routeF?'':a.fam.id}')`}" title="Filter ${esc(a.fam.name)}">
      <span class="ar">&#9662;</span><span class="dot"></span>
      <span class="nm">${esc(a.fam.name)}</span><span class="n">${a.pax}</span>${_sh?_sh.famChip(a.fam.id):''}${nRun>1?/* §opsByTripBd MARKED EDIT */_btBdHtml((_srv&&typeof window.laOpsByTripBd==='function')?window.laOpsByTripBd(_srv,rids):a.bd,'f'):''}
      ${(function(){ /* §famSum */
        if(!_fLk && !_fCapN) return '';
        const _tot=_fBk+_fLk, _r=_fCap>0?_fAv/_fCap:0, _c=_fAv<=0?'full':(_r<0.20?'low':'ok');
        const _thai=(typeof window.btcIsOn==='function' && window.btcIsOn());
        const _tip=laT('จอง')+' '+_fBk+' + '+laT('ล็อก')+' '+_fLk+' = '+_tot+(_fCapN?(' / '+_fCap+' · '+laT('ว่าง')+' '+_fAv):'');
        return `<span class="bt-fsum" title="${esc(_tip)}">`
          + (_fLk?`<span class="lk">&#128274; ${_fLk}</span>`:'')
          + `<span class="tt">${laT('รวม')} <b>${_tot}</b>${_fCapN?('/'+_fCap):''}</span>`
          + (_fCapN?`<span class="bt-free ${_c}">${_fAv<=0?(_thai?'เต็ม':'full'):(_thai?('ว่าง '+_fAv):(_fAv+' free'))}</span>`:'')
          + `</span>`; })()}
      <span class="sp"><span class="bt-tag run">${nRun} running</span>${rids.length-nRun>0?`<span class="bt-tag no">${rids.length-nRun} not running</span>`:''}</span></div>${vars}`;
  }).join('') + _btTrProgHtml || '<div class="bt-none">No programme on this day</div>';

  /* §btTune · ชิปท่าเคยกินแถวของตัวเองใต้หัวการ์ด · ย้ายขึ้นไปอยู่แถวเดียวกับชื่อ
     การ์ด คืนที่ให้รายการโปรแกรมอีกหนึ่งบรรทัดเต็ม ๆ */
  const _btProg = `<div class="bt-c bt-prog"><div class="bt-ct"><span class="big">Programmes</span>
      <span class="bt-cntw"><span class="bt-cnt">${_btPgFams.length+_btTrProg.length} route${(_btPgFams.length+_btTrProg.length)===1?'':'s'}</span>${/* §btClrSlot (2026-12-09) · owner "ปรับไม่ให้มันเด้งลงได้ไหม" · Clear used to be one more item after the pier chips: on a card ~540-570px wide it pushed the day total onto a second line and the list jumped down · it now sits on top of the "N routes" pill (same slot, pill hidden while it shows), so the header never changes width */(pierF!=='all'||famF||routeF)?`<button class="bt-clear" onclick="bookingV2Tab2ClearFilters()">Clear</button>`:''}</span>
      <span class="bt-seg">${_lvPg ? '<button class="bt-seg-b on">Rawai</button>' : (_btPierBtn('all','All')+_btPierBtn('panwa','Panwa')+_btPierBtn('tublamu','Tub Lamu')+_btPierBtn('ranong','Ranong'))}</span>
      <span class="sp"></span>
      <span class="bt-daytot"><b>${_srvD ? _srvD.day.bookings : rows.filter(r=>!_btSkip(r)).length}</b> booking &middot; <b>${_dPax}</b> pax<i>${_dAD}A&middot;${_dCHD}C&middot;${_dINF}I&middot;${_dFOC}F</i></span></div>
    <div class="bt-pgbody">${_btProgBody}</div></div>`;

  /* §btTune · ไกด์ / อาหาร / เรือหางยาว ของทริปหนึ่ง · เดิมมีแต่ในตัวกางท้ายตาราง
     การ์ดเรือมีที่ว่างอยู่แล้ว และสามอย่างนี้คือของที่ต้องสั่งล่วงหน้า ควรเห็นตั้งแต่แรก */
  const _btPrep = rid => {
    if(_srv){   /* §opsByTrip (Q47) · prep tallies are the server's */
      const sr=_srv.routes.find(x=>x.route_id===rid), q=(sr&&sr.prep)||{};
      return {lang:Object.assign({},q.languages||{}), veg:q.veg||0, vegan:q.vegan||0, halal:q.halal||0, allerg:q.allergy||0, ltJoin:q.longtail_join||0, ltChtr:q.longtail_charter||0};
    }
    const lang={}; let veg=0,vegan=0,halal=0,allerg=0,ltJoin=0,ltChtr=0;
    (groups[rid]||[]).forEach(r=>{ if(r.cxl) return;
      const t=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
      const gd=r.bk.guides||{}, mm=r.bk.specialMeals||{};
      if(gd.english) lang['EN']=(lang['EN']||0)+t;
      if(gd.russian) lang['RU']=(lang['RU']||0)+t;
      if(gd.chinese) lang['CN']=(lang['CN']||0)+t;
      const ol=(gd.otherLang||'').trim(); if(ol) lang[ol]=(lang[ol]||0)+t;
      veg+=+mm.veg||0; vegan+=+mm.vegan||0; halal+=+mm.halal||0;
      allerg+=(typeof bookingV2AllergyCount==='function')?bookingV2AllergyCount(mm):((mm.allergies||'').trim()?1:0);
      const af=(typeof bookingV2AddOnFlags==='function' && !(typeof bkB2CAddonTo==='function' && bkB2CAddonTo(r.bk)))?bookingV2AddOnFlags(r.bk,rid,date):null;   /* §b2cAddon */
      if(af){ if(af.charter) ltChtr+=(af.charterQty||1); else if(af.join) ltJoin+=t; }
      if(typeof bookingV2LongtailExtraPax==='function') ltJoin+=(bookingV2LongtailExtraPax(r.bk.id,date)||0);
      if(typeof bookingV2LongtailCharterExtraBoats==='function') ltChtr+=(bookingV2LongtailCharterExtraBoats(r.bk.id,date)||0);
    });
    return {lang,veg,vegan,halal,allerg,ltJoin,ltChtr};
  };
  const _btPrepHtml = rid => {
    const p=_btPrep(rid); const out=[];
    Object.keys(p.lang).sort((a,b)=>p.lang[b]-p.lang[a]).forEach(k=>{
      const c=(typeof bookingV2LangColors==='function')?bookingV2LangColors(k):['#EEF2F7','#3a4150'];
      out.push(`<span class="bt-pc" style="background:${c[0]};color:${c[1]}">${esc(k)} &middot; ${p.lang[k]}</span>`); });
    if(p.veg)   out.push(`<span class="bt-pc" style="background:#EAF6EE;color:#0F6E56">${p.veg} veg</span>`);
    if(p.vegan) out.push(`<span class="bt-pc" style="background:#EAF6EE;color:#0F6E56">${p.vegan} vegan</span>`);
    if(p.halal) out.push(`<span class="bt-pc" style="background:#EAF6EE;color:#0F6E56">${p.halal} halal</span>`);
    if(p.allerg)out.push(`<span class="bt-pc" style="background:#FBEAE7;color:#A32D2D">&#9888; ${p.allerg} allergy</span>`);
    if(p.ltJoin)out.push(`<span class="bt-pc" style="background:#F1EFE8;color:#3C3B37">Longtail join &middot; ${p.ltJoin}</span>`);
    if(p.ltChtr)out.push(`<span class="bt-pc" style="background:#EFEAFB;color:#5B289A">Longtail charter &middot; ${p.ltChtr}</span>`);
    return out.length?`<div class="bt-prep"><span class="l">Prep</span>${out.join('')}</div>`:'';
  };

  /* ══ กรอบกลาง · เรือของทริปที่เลือก ══════════════════════════════════════ */
  let _btBoatCard;
  if(_btSelRid){
    const bl=_btBoats(_btSelRid);
    const al=(typeof getAllotment==='function')?getAllotment(_btSelRid,date):null;
    const bkd=al?(al.seatsConsumed||0):0, cp=al?(al.availableCapacity||0):0, av=al?(al.seatsAvailable||0):0;
    const lk=(typeof bookingV2LockedTotal==='function')?bookingV2LockedTotal(_btSelRid,date):0;
    const nOver=bl.filter(b=>b.over).length;
    const rnm=(((typeof getRoute==='function'&&getRoute(_btSelRid))||{}).name)||_btSelRid;
    _btBoatCard = `<div class="bt-c bt-boat${_sv?' bt-sboat':''}" style="--c:${_btCol||'#B9B3AA'}">
      <div class="bt-ct">Boats running<span class="sp"></span>${btBoatGoHTML(_btSelRid,date)}<span class="bt-cnt">${(()=>{ const _n=bl.filter(b=>!b.rescue).length; return _n+' boat'+(_n===1?'':'s'); })()}</span>${btSwChip(_btSelRid,date)}
        ${nOver?`<span class="bt-cnt over">&#9888; ${nOver} over</span>`:''}</div>
      <div class="bt-bnm">${esc(rnm)}<span>${esc(_btDep(_btSelRid))}${_btPier(_btSelRid)?' · '+esc(_btPier(_btSelRid)):''}</span></div>
      <div class="bt-avrow">
        <span class="bt-av"><span class="k">Free</span><span class="v ${cp<=0?(bkd>0?'full':'idle'):(av<=0?'full':(av/cp<0.2?'low':''))}">${cp<=0?'\u2014':av}</span></span><span class="bt-avs"></span>
        <span class="bt-av"><span class="k">Booked</span><span class="v">${bkd}</span>${/* §opsByTripBd MARKED EDIT */_btBdHtml((_srv&&typeof window.laOpsByTripBd==='function')?window.laOpsByTripBd(_srv,[_btSelRid],true):_btBdOf(groups[_btSelRid]),'s')}</span><span class="bt-avs"></span>
        <span class="bt-av"><span class="k">Capacity</span><span class="v dim">${cp}</span></span><span class="bt-avs"></span>
        <span class="bt-av"><span class="k">Locked</span><span class="v lk">${lk}</span></span></div>
      <div class="bt-blist">${bl.length?bl.map(b=>`<span class="bt-brow${b.over?' over':''}"><span class="d" style="background:${b.col}"></span><span class="nm">${esc(b.name)}</span>${_btChtrChip(b)}${btSwBoatTag(b,date)}${_btDepTag(_btSelRid,b)}${b.ovn?'':_btBdHtml(b.bd,'b')}<span class="ld${b.ovn?' ovn':''}">${b.ovn?('\u0e04\u0e49\u0e32\u0e07\u0e40\u0e01\u0e32\u0e30 \u00b7 \u0e01\u0e25\u0e31\u0e1a '+ovnDayTh(b.ovn.to)):(b.pax+(b.cap?('/'+b.cap):'')+(b.over?(' +'+(b.overBy!=null?b.overBy:(b.pax-b.cap))):''))}</span></span>`).join(''):(_btHoldsOf(_btSelRid).length?'':'<span class="bt-none2">No boat assigned to this trip</span>')}${_btDepExtra(_btSelRid,'bt-brow')}${_btHoldChips(_btSelRid,'bt-brow')}</div>
      ${_btWhyHtml(_btSelRid)}${_btPrepHtml(_btSelRid)}</div>`;
  } else {
    const _tg = routeIds.filter(rid=>(typeof bookingV2IsRouteOpenOn!=='function')||bookingV2IsRouteOpenOn(rid,date)).map(rid=>{
      const f=bookingV2RouteFamily(rid)||{}, col=f.color||'#8b909c';
      const bl=_btBoats(rid);
      const al=(typeof getAllotment==='function')?getAllotment(rid,date):null;
      const bkd=al?(al.seatsConsumed||0):0, cp=al?(al.availableCapacity||0):0, av=al?(al.seatsAvailable||0):0;
      const rnm=(((typeof getRoute==='function'&&getRoute(rid))||{}).name)||rid;
      return `<div class="bt-tgp" style="--tc:${col}" onclick="bookingV2Tab2SetRoute('${rid}')" title="Select this trip">
        <div class="bt-tgh"><i></i><span class="nm">${esc(rnm)}</span><span class="tm">${esc(_btDep(rid))}${_btPier(rid)?' · '+esc(_btPier(rid)):''}</span>
          <span class="sm">${bkd}/${cp}<em class="${cp<=0?(bkd>0?'full':'idle'):(av<=0?'full':(av/cp<0.2?'low':'ok'))}">${cp<=0?(bkd>0?laT('ไม่มีเรือ'):laT('ไม่มีที่นั่ง')):(av<=0?'full':(av+' free'))}</em></span></div>
        <div class="bt-tgb">${bl.length?bl.map(b=>`<span class="bt-tbc${b.over?' over':''}"><i style="background:${b.col}"></i>${esc(b.name)}${_btChtrChip(b)}${btSwBoatTag(b,date)}${_btDepTag(rid,b)}<s${b.ovn?' class="ovn"':''}>${b.ovn?('\u0e04\u0e49\u0e32\u0e07\u0e40\u0e01\u0e32\u0e30 \u00b7 \u0e01\u0e25\u0e31\u0e1a '+ovnDayTh(b.ovn.to)):(b.pax+(b.cap?('/'+b.cap):'')+(b.over?(' +'+(b.overBy!=null?b.overBy:(b.pax-b.cap))):''))}</s></span>`).join(''):(_btHoldsOf(rid).length?'':'<span class="bt-tbc none">no boat</span>')}${_btDepExtra(rid,'bt-tbc')}${_btHoldChips(rid,'bt-tbc')}</div>
        ${_btWhyHtml(rid)}${_btPrepHtml(rid)}</div>`;
    }).join('');
    const _nB=routeIds.reduce((n,rid)=>n+_btBoats(rid).length,0);
    const _nT=routeIds.filter(rid=>(typeof bookingV2IsRouteOpenOn!=='function')||bookingV2IsRouteOpenOn(rid,date)).length;
    const _nOv=routeIds.reduce((n,rid)=>n+_btBoats(rid).filter(b=>b.over).length,0);
    _btBoatCard = `<div class="bt-c bt-boat${_sv?' bt-sboat':''}" style="--c:#B9B3AA">
      <div class="bt-ct">Boats running<span class="sp"></span>${btBoatGoHTML('',date)}<span class="bt-cnt">${_nB} boat${_nB===1?'':'s'}<span class="bt-cntt"> &middot; ${_nT} trip${_nT===1?'':'s'}</span></span>
        ${_nOv?`<span class="bt-cnt over">&#9888; ${_nOv} over</span>`:''}</div>
      <div class="bt-tgl">${_tg||'<div class="bt-none">No trip running today</div>'}</div>
      <div class="bt-tgfoot">Pick a programme on the left to see its free seats and assign boats</div></div>`;
  }

  /* ══ กรอบขวา · โหมด / ค้นหา / Seat Lock / Notice ═════════════════════════ */
  const _btMode = (nm,sub,num,kind,col,on,fn,dis)=>
    `<button class="bt-mc ${kind}${on?' on':''}${dis?' dis':''}" style="--mc:${col}" onclick="${dis?'':fn}" title="${esc(nm)}">
       <span class="tx"><span class="t">${nm}</span><span class="s">${sub}</span></span>
       <span class="n">${num}</span>${on?'<span class="x">&times;</span>':''}</button>`;
  /* ปุ่มโหมดยังกดได้ทุกกรณีเหมือนเดิม · ของเดิมไม่เคยล็อกไว้ตามการเลือกโปรแกรม */
  // §cityTourView · land trips never need a boat · hide the Boat pill on the City Tour page
  /* §trOffByTrip · Transfer only bookings are on the Transfer / City Tour page · here only a chip that opens it */
  const _btTr0 = (!_bkV2CityTourOnly && typeof bookingV2TransferDayCount==='function') ? bookingV2TransferDayCount(date, pierF) : null;
  /* §trChipWeb (2026-12-18) · owner: "ปกติ ถ้ามีงานรถรับ มันต้องขึ้นในนี้ด้วยนะ" · ชิปนับแค่ใบ Transfer only
     ใบ Transfer / City Tour จากเว็บเป็นใบธรรมดาบนโปรแกรมบก (laIsLandRoute) ซึ่งอยู่หน้า Transfer & City Tour เหมือนกัน
     จึงนับรวมที่นี่ด้วย: ใบที่ยังมีผล ไม่ใช่มาเอง และยังไม่มีรถไป · ไม่ยุ่งกับยอดการ์ด Van ของหน้าเรือ (ของเซิร์ฟเวอร์) */
  const _btLand = { n:0, un:0 };
  /* §trChipShared (2026-12-23) · owner: "อันนี้ขึ้นผิดไหม ว่ามีค้างอยู่ 2 งาน" (24 Dec · LOV-2190913-2) · a web transfer bought together with
     a private boat rides the van already set on the boat booking: the server says so (rows[].charter_van_ids) and the Transfer page shows
     "จัดรถไปในใบเรือแล้ว", so it is not waiting for a van here either. The land answer is asked for only when a booking would be counted;
     until it arrives (or if it fails) the chip keeps its own count. */
  let _btShared = null;
  const _btSharedVan = b => {
    if(!_btShared){
      _btShared = new Set();
      const s = (typeof window.laOpsByTripFor==='function') ? window.laOpsByTripFor(date, true) : null;
      ((s && s.routes) || []).forEach(rt => (rt.rows||[]).forEach(x => { if(x.charter_van_ids && x.charter_van_ids.length) _btShared.add(x.booking_id); }));
    }
    return _btShared.has(b.opsId || b.id);
  };
  if(!_bkV2CityTourOnly && typeof laIsLandRoute==='function'){
    const _dead=['cancelled','rejected','cancelled_weather'], _seen=new Set();
    (SB_BOOKINGS||[]).forEach(b=>{
      if(!b || b.bookingType==='transfer_only' || _dead.includes(b.status) || ['quote','draft','completed'].includes(b.status)) return;
      (b.trips||[]).forEach(t=>{
        if(!t || t.date!==date || !laIsLandRoute(t.routeId)) return;
        if(pierF && pierF!=='all'){ const rt=ROUTES.find(x=>x.id===t.routeId); if(rt && rt.pier!==pierF && !(typeof laLandBkOk==='function' && laLandBkOk(b, pierF))) return; }   /* §trChipRn · a land programme has no pier (null, legacy 'other'): count it for a pier only when it is that pier's (§pierLandRn) */
        if(!_seen.has(b.id)){ _seen.add(b.id); _btLand.n++; }
        const z=(typeof bookingV2EffZone==='function')?(bookingV2EffZone(b,t)||''):(t.zone||b.pickupZone||'');
        if(b.pickupSelf===true || !z || z==='NoTransfer' || z==='NT') return;
        const o=((typeof bkOpsRead==='function')?bkOpsRead(b,date):b.ops)||{};
        if(!o.vanId && !_btSharedVan(b)) _btLand.un++;
      });
    });
  }
  const _btTr = (_btTr0 || _btLand.n) ? { n:((_btTr0&&_btTr0.n)||0)+_btLand.n, un:((_btTr0&&_btTr0.un)||0)+_btLand.un } : null;
  const _btTrChip = (_btTr && _btTr.n>0)
    ? `<button class="bt-mc bt-trchip ${_btTr.un>0?'warn':'ok'}" style="--mc:#5B289A" onclick="bookingV2TransferOpenPage('${esc(date)}')" title="Open Booking – Transfer / City Tour">
         <span class="tx"><span class="t">Transfer ${_btTr.n} ใบ &rarr;</span><span class="s">${_btTr.un>0?'ยังไม่จัดรถ':'จัดรถครบ'}</span></span>
         <span class="n">${_btTr.un>0?_btTr.un:'&#10003;'}</span></button>` : '';
  /* §lvChip (2026-12-25) · owner: "ในหน้า Booking หลัก ต้องมีเตือน เหมือนของ Transfer ว่ามี trip นี้วันนั้นๆด้วย"
     Lavoya bookings live on their own page (§lavoyaPage); the main Booking page shows a card that opens it: live bookings of the
     day on a Rawai programme, and how many of them have no boat yet. Counted from the bookings this browser holds. */
  const _btLv = { n:0, pax:0, un:0 };
  if(!_bkV2CityTourOnly && !(typeof _bkV2LavoyaOnly!=='undefined' && _bkV2LavoyaOnly) && typeof laIsLavoyaRoute==='function' && (!pierF || pierF==='all' || pierF==='panwa')){
    const _dead=['cancelled','rejected','cancelled_weather','quote','draft'], _seen=new Set();
    (SB_BOOKINGS||[]).forEach(b=>{
      if(!b || b.bookingType==='transfer_only' || _dead.includes(b.status)) return;
      (b.trips||[]).forEach(t=>{
        if(!t || t.date!==date || !laIsLavoyaRoute(t.routeId)) return;
        if(_seen.has(b.id)) return; _seen.add(b.id);
        _btLv.n++; const px=t.pax||b.pax||{}; _btLv.pax += P(px,'ad')+P(px,'chd')+P(px,'inf')+P(px,'foc');   /* same count as the rows (bookingV2PaxTot: Thai / foreign boxes too) */
        const o=((typeof bkOpsRead==='function')?bkOpsRead(b,date):b.ops)||{};
        if(!(b.charterBoatId || o.boatId)) _btLv.un++;
      });
    });
  }
  const _btLvChip = _btLv.n>0
    ? `<button class="bt-mc bt-lvchip ${_btLv.un>0?'warn':'ok'}" style="--mc:#C90900" onclick="laOpenBooking({lavoya:true,tab:'bytrip',date:'${esc(date)}',route:null})" title="Open Booking – Lavoya Island">
         <span class="tx"><span class="t">Lavoya ${_btLv.n} ใบ &rarr;</span><span class="s">${_btLv.un>0?'ยังไม่จัดเรือ':(_btLv.pax+' pax · จัดเรือครบ')}</span></span>
         <span class="n">${_btLv.un>0?_btLv.un:'&#10003;'}</span></button>` : '';
  const _btModes = `<div class="bt-c"><div class="bt-mrow">
      ${_btMode('Van', _unVanN>0?'not assigned':'all assigned', _unVanN>0?_unVanN:'&#10003;', _unVanN>0?'warn':'ok','#0F6E56',vanMode,'bookingV2ToggleVanMode()',false)}
      ${_bkV2CityTourOnly ? '' : _btMode('Boat',_unBoatN>0?'not assigned':'all assigned', _unBoatN>0?_unBoatN:'&#10003;', _unBoatN>0?'warn':'ok','#185FA5',boatMode,'bookingV2ToggleBoatMode()',false)}
      ${_btMode('Re-confirm',_unRcN>0?'not confirmed':'all confirmed', _unRcN>0?_unRcN:'&#10003;', _unRcN>0?'warn':'ok','#7A4A00',rcMode,'bookingV2ToggleReconfirmMode()',false)}
      ${_btTrChip}
      ${_btLvChip}
    </div></div>`;
  const _btSearch = `<div class="bt-c"><div class="bt-srow">
      <span class="bt-sbox"><span class="ic">&#128269;</span>
        <input id="bt-q" value="${esc(_bkV2T2Q)}" placeholder="Search · voucher · name · phone · hotel" oninput="bookingV2Tab2SetQ(this.value,1)">
        ${_btQ?`<button class="clr" onclick="bookingV2Tab2SetQ('')" title="Clear search">&times;</button>`:''}</span>
      ${_btQ?`<span class="bt-shit">${rowsF.filter(r=>!r.cxl).length} rows</span>`:''}</div></div>`;

  /* Seat Lock · 1 แถว = 1 เอเยนต์ (วันหนักจริงมี 15-24 รายการ แต่ยุบแล้วเหลือ 6-8 แถว)
     เจ้าที่ยังเหลือที่ลอยขึ้นบนสุดเสมอ · ข้อมูลจริงบอกว่ามีไม่เกิน 2 เจ้าต่อวัน */
  const _lkBy={};
  let completedUsed=0;
  routeIds.forEach(rid=>{ ((typeof bookingV2LocksFor==='function')?bookingV2LocksFor(rid,date):[]).forEach(l=>{
    if(l.parentId) return;
    if(l.completedState){
      if(l.completedState==='depleted') completedUsed += +l.qty||0;
      return;
    }
    const nm=(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):(l.holderId||'—');
    const a=_lkBy[nm]=_lkBy[nm]||{nm,qty:0,left:0,kids:0,id:l.id};
    a.qty += (+l.qty||0);
    a.left += (typeof bookingV2LockHeldRemaining==='function')?bookingV2LockHeldRemaining(l,date)
            : ((typeof bookingV2LockRemaining==='function')?bookingV2LockRemaining(l,date):0);
    a.kids += ((typeof bookingV2LockChildren==='function')?bookingV2LockChildren(l.id):[]).length;
  }); });
  const _lkList=Object.values(_lkBy).sort((a,b)=>(b.left-a.left)||(b.qty-a.qty));
  const _lkTot=_lkList.reduce((n,a)=>n+a.qty,0), _lkLeft=_lkList.reduce((n,a)=>n+a.left,0);
  const _lkN=routeIds.reduce((n,rid)=>n+((typeof bookingV2LocksFor==='function')?bookingV2LocksFor(rid,date):[]).filter(l=>!l.completedState).length,0);
  /* §bkLockMf · เรือที่กันไว้ทั้งลำ ขึ้นในการ์ดเดียวกัน แต่ไม่บวกเข้ายอดที่นั่ง (คนละหน่วย) */
  const _blCard = _btHoldsAll.filter(l=>routeIds.indexOf(l.routeId)>=0);
  const _blCardHtml = _blCard.map(l=>{
    const nm=(typeof bookingV2LockHolderName==='function')?bookingV2LockHolderName(l):(l.holderId||'—');
    const bn=(typeof bookingV2BoatNameOf==='function')?bookingV2BoatNameOf(l.boatId):String(l.boatId||'');
    const cp=(typeof bookingV2BoatCapOn==='function')?bookingV2BoatCapOn(l.boatId,l.date):0;
    return `<span class="bt-lkr bt-lkboat" style="background:#F3EBFA;border-color:#DCC7EE" onclick="bookingV2BoatLockEditOpen('${l.id}')" title="${esc(laT('กันทั้งลำ'))} · ${esc(bn)} ${cp}${l.reason?(' · '+esc(l.reason)):''}"><i style="background:#6B289A"></i><span class="nm">&#9973; ${esc(nm)}</span><span class="q"><b style="color:#6B289A">${esc(bn)}</b><s>${cp}</s></span></span>`;
  }).join('');
  /* §btLockBtn · โปรแกรมที่ "มีอยู่จริง" ของวันนี้ · routeIds รวมโปรแกรมที่เหลือแต่ใบยกเลิก/ใบที่ย้ายวันออกไปแล้วด้วย
     หน้าจอวาดแค่โปรแกรมเดียว แต่นับได้สอง ฟอร์มจึงไม่ใส่เส้นทางให้ทั้งที่มีให้เลือกอยู่อันเดียว */
  const _btLiveRids = routeIds.filter(rid => (groups[rid]||[]).some(r=>r && !r.cxl) || (pendGroups[rid]||[]).length
    || (typeof bookingV2LocksFor==='function' && bookingV2LocksFor(rid, date).length));
  const _btLock = `<div class="bt-c bt-lockc"><div class="bt-ct">Seat Lock<span class="sp"></span>
      ${_btLkSel?`<span class="bt-lkhi">&#9679; ${_btLkHitN} highlighted</span>`:''}
      ${_blCard.length?`<span class="bt-lkbadge" style="background:#F3EBFA;color:#53207A;border-color:#DCC7EE">&#9973; ${_blCard.length} ${laT('ลำ')}</span>`:''}
      ${_lkLeft>0?`<span class="bt-lkbadge">${_lkLeft} left</span>`:(_blCard.length?'':'<span class="bt-cnt">none left</span>')}
      ${/* §btLockBtn (2026-10-02) · ปุ่มล็อกที่นั่งต้องอยู่ตรงนี้เสมอ
           ของเดิมขึ้นเฉพาะตอนเลือกโปรแกรมทางซ้ายไว้ก่อน · หน้าเปิดมาแบบ "ทุกโปรแกรม" จึงไม่มีปุ่มเลย
           คนจัดงานต้องสลับไปแท็บ Seat Locks ทั้งที่กำลังดูใบงานของวันนั้นอยู่
           เลือกโปรแกรมไว้ = ใส่ให้ · วันนั้นมีโปรแกรมเดียว = ใส่ให้ · หลายโปรแกรม = เปิดฟอร์มให้เลือกเอง วันที่ใส่ให้เสมอ */''}
      <button class="bt-lkbtn" data-btlock="1" onclick="bookingV2LockFromCalendar('${esc(_btSelRid||(_btLiveRids.length===1?_btLiveRids[0]:''))}','${date}')" title="${laT('ล็อกที่นั่งของวันนี้')}">&#128274; + Lock seats</button>
      <button class="bt-lkbtn gh" onclick="bookingV2SwitchTab('locks')">All &rarr;</button></div>
    <div class="bt-lkl">${_lkList.length?_lkList.map(a=>{
      const cls=(a.qty<=0)?'gone':(a.left<=0?'done':'');
      const num=(a.qty<=0)?'<s>released</s>':`<b>${a.left}</b><s>/ ${a.qty}</s>`;
      const _on=(_btLkSel===a.nm);
      return `<span class="bt-lkr ${cls}${_on?' on':''}" onclick="bookingV2Tab2SetLk('${a.id}')" title="Highlight bookings drawn from ${esc(a.nm)}'s lock"><i></i><span class="nm">${esc(a.nm)}</span><span class="q">${num}</span>${a.kids?`<span class="sub">${a.kids} sub</span>`:''}<button class="mg" onclick="event.stopPropagation();bookingV2LockManageOpen('${a.id}')" title="Manage lock · add sub-group / release">&#9881;</button></span>`;
    }).join(''):(_blCard.length?'':'<span class="bt-none2">No seat lock on this day</span>')}${_blCardHtml}</div>
    ${_lkList.length?`<div class="bt-lkfoot"><b>${_lkLeft}</b> locked &middot; <b>${completedUsed+_lkTot-_lkLeft}</b> used &middot; <b>${_lkList.length}</b> holder${_lkList.length===1?'':'s'} &middot; <b>${_lkN}</b> lock${_lkN===1?'':'s'}${_lkList.length>3?`<span class="scr">&#9662; ${_lkList.length-3} more</span>`:''}<span class="hint">${_btLkSel?'Click again to clear highlight':'Click a row to highlight its bookings &middot; &#9881; to manage'}</span></div>`:''}</div>`;

  const _btPendN = (_srv && !_srv.__pier && _srv.day && _srv.day.pending_approval) ? _srv.day.pending_approval.bookings : Object.keys(pendGroups).reduce((n,k)=>n+pendGroups[k].length,0);   /* §opsByTrip (Q47) */
  const _btNotice = `<div class="bt-c bt-notice"><div class="bt-ct">Notice<span class="sp"></span><span class="bt-cnt">today</span></div>
    <div class="bt-ncb">
      ${_unassignBar}
      ${(function(){ var _ov=(typeof bkB2cOvrDay==='function')?bkB2cOvrDay(date).filter(b=>(b.trips||[]).some(t=>t&&t.date===date&&_pfOk(t.routeId))):[]; return _ov.length?`<div class="bt-nc warn" data-b2covr-n="${_ov.length}" onclick="bkB2cOvrDayOpen('${date}')" style="cursor:pointer;background:#FDECEC;border-color:#F5B5B5;color:#9B1C1C"><span class="i">&#9888;</span><span><b>B2C แก้ที่รับ ${_ov.length} ใบ</b><i>ยังใช้ที่รับเดิม (rsvn เคยแก้ไว้) &middot; กดเพื่อเลือกค่าก่อนจัดรถ</i></span></div>`:''; })()}
      ${_btPendN>0?`<div class="bt-nc warn"><span class="i">&#9873;</span><span><b>Pending approval</b> &middot; ${_btPendN} booking<i>Not counted in trip totals &middot; not on van/boat job orders yet</i></span></div>`:''}
      ${_ckBar}
      ${(!_unassignBar && !_btPendN && !_ckBar)?'<div class="bt-nc ok"><span class="i">&#10003;</span><span><b>Nothing pending</b><i>Vans, boats and re-confirm are all done</i></span></div>':''}
      ${_tbN>0?`<div class="bt-nc warn"><span class="i">&#9973;</span><span><b>${laT('ออกเรือแล้วกลับเข้าท่า')}</b> &middot; ${_tbN} booking &middot; ${_tbPax} pax<i>${_brkHtml(_tbR)}${_tbPend?' &middot; <b style="color:#A32D2D">'+laTp('รอตกลงเรื่องเงิน {0} ใบ',_tbPend)+'</b>':''} &middot; ${laT('คนนับว่าเดินทางแล้ว · ดูป้ายที่แถว')}</i></span></div>`:''}
      ${/* §btCxlTrip2 · ล่างสุด · ไม่ใช่เรื่องที่ต้องจัด แค่ให้รู้ว่ามีใบรอเคลียร์ */''}      ${_wxN>0?`<div class="bt-nc warn" style="cursor:pointer" onclick="bookingV2SwitchTab('cancel')" title="${laT('เปิดแท็บ Cancellations')}"><span class="i">&#10006;</span><span><b>${laT('ทริปยกเลิก')}</b> &middot; ${_wxN} booking &middot; ${_wxPax} pax<i>${_brkHtml(_wxR)}${_wxPend?' &middot; '+laTp('รอจัดการ {0} ใบ',_wxPend):''} &middot; ${laT('ไม่นับเข้ายอดวัน · ไม่ต้องจัดเรือ/รถ')}</i></span></div>`:''}
    </div></div>`;

  const header = `${_sh?_sh.style:''}
    <div class="bt-pkh">
      <div class="bt-hdtop">
        <button class="bt-arw" onclick="bookingV2Tab2DateShift(-1)" title="Previous day">&lsaquo;</button>
        <span class="bt-dnum">${esc(String(new Date(date+'T00:00').getDate()))}</span>
        <span class="bt-dgrp"><span class="bt-dwk">${esc(new Date(date+'T00:00').toLocaleDateString('en-GB',{weekday:'long'}))}</span>
          <label class="bt-dmo">${esc(new Date(date+'T00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'}))}
            <input type="date" value="${date}" onclick="event.stopPropagation();try{this.showPicker()}catch(e){}" onchange="if(this.value)bookingV2Tab2PickDay(this.value)"></label></span>
        ${_isToday?('<span class="bt-today"'+((typeof _bkV2LavoyaOnly!=='undefined'&&_bkV2LavoyaOnly)?' style="background:#C90900"':'')+'>TODAY</span>'):`<button class="bt-today gh" onclick="bookingV2Tab2Today()">Go to today</button>`}
        <button class="bt-arw" onclick="bookingV2Tab2DateShift(1)" title="Next day">&rsaquo;</button>
        ${_dayLoading?'<span class="bt-dayload" style="display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:#1683C7;background:#E6F1FB;border-radius:10px;padding:3px 10px">กำลังโหลดข้อมูลวันนี้…</span>':''}
        ${(!_bkV2CityTourOnly && !(typeof _bkV2LavoyaOnly!=='undefined'&&_bkV2LavoyaOnly) /* §lavoyaPage · owner 2026-12-25: no B2C changes chip on the Lavoya page */ && typeof bookingV2B2CHeadChip==='function')?bookingV2B2CHeadChip():'' /* §trNoB2C · owner 2026-12-09: no B2C changes chip on the Transfer / City Tour page */}
        <span class="bt-brand${(!_btSelFam&&(_bkV2CityTourOnly||(typeof _bkV2LavoyaOnly!=='undefined'&&_bkV2LavoyaOnly)))?' bt-brand-tr':''}">${_btSelFam?esc(_btSelFam.name):(_bkV2CityTourOnly?'<span class="bt-brand-main">LOVE ANDAMAN<span class="bt-brand-dot"> ·</span></span><span class="bt-brand-sub">TRANSFER</span>':((typeof _bkV2LavoyaOnly!=='undefined'&&_bkV2LavoyaOnly)?'<span class="bt-brand-sub bt-brand-lv" style="letter-spacing:0;line-height:0;display:inline-block;vertical-align:middle;margin-left:0"><svg class="lv-logo" xmlns="http://www.w3.org/2000/svg" viewBox="-5 -5 2074 138" height="17" role="img" aria-label="Lavoya Island" style="vertical-align:middle"><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(-0.6,0)" d="M3.0,126.0 C0.8,125.7 0.6,124.8 1.6,121.6 C2.2,119.7 2.5,118.3 3.0,115.5 C4.8,105.7 4.8,105.8 4.6,58.9 C4.6,36.2 4.5,16.5 4.5,15.1 C4.3,10.8 5.1,8.8 7.2,7.6 C8.5,6.9 10.0,6.8 15.9,7.5 C17.2,7.7 18.9,7.8 19.4,7.9 C20.2,8.0 20.6,8.2 20.8,8.6 C21.2,9.3 21.1,32.6 20.8,39.1 C20.1,50.6 20.0,56.5 20.1,75.1 C20.2,87.1 20.3,95.2 20.5,96.1 C20.6,97.0 20.8,99.1 21.0,101.0 C21.1,102.9 21.4,104.7 21.5,105.1 C21.6,105.5 21.8,106.8 22.0,108.0 C22.2,110.3 22.6,111.4 23.2,111.6 C23.8,111.9 38.7,111.0 42.5,110.5 C44.5,110.2 46.6,110.0 47.2,110.0 C47.9,110.0 49.2,109.8 50.1,109.6 C51.1,109.4 52.8,109.1 53.9,109.0 C55.0,108.8 56.5,108.6 57.2,108.4 C58.0,108.2 59.4,108.0 60.3,107.9 C61.2,107.8 62.5,107.6 63.2,107.4 C63.8,107.2 64.7,107.0 65.1,107.0 C65.5,107.0 66.7,106.8 67.7,106.5 C68.7,106.2 69.8,106.0 70.2,106.0 C70.6,106.0 71.7,105.8 72.7,105.5 C76.4,104.5 77.8,105.0 77.3,107.2 C76.0,112.7 75.7,114.0 75.4,115.1 C74.9,116.7 74.3,119.5 74.0,120.9 C73.6,122.9 72.9,124.5 72.4,124.7 C70.6,125.4 6.5,126.6 3.0,126.0 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(75.2,0)" d="M89.9,127.7 C89.8,127.6 89.2,127.5 88.7,127.5 C86.9,127.5 82.4,127.0 81.3,126.6 C80.0,126.1 80.0,125.9 80.3,123.7 C80.4,122.7 80.7,120.5 80.9,118.9 C81.3,115.5 81.8,111.8 82.5,106.6 C82.8,104.7 83.3,101.5 83.5,99.6 C83.8,97.7 84.1,95.5 84.3,94.8 C84.4,94.0 84.7,92.1 84.9,90.6 C85.1,89.1 85.4,87.6 85.5,87.2 C85.6,86.9 85.8,85.7 86.0,84.6 C86.1,83.5 86.4,82.0 86.6,81.1 C86.8,80.3 87.0,79.3 87.0,78.9 C87.0,78.5 87.1,77.7 87.3,77.2 C87.5,76.4 88.0,74.0 88.9,69.1 C89.3,66.7 90.1,63.3 91.4,58.1 C91.6,57.2 91.9,55.8 92.0,55.1 C92.2,54.4 92.4,53.5 92.6,53.0 C92.8,52.5 93.0,51.6 93.1,50.9 C93.2,50.2 93.4,49.4 93.5,49.2 C93.7,49.0 93.9,48.2 94.0,47.4 C94.1,46.7 94.4,45.5 94.6,44.8 C94.9,44.0 95.3,42.6 95.5,41.6 C95.8,40.7 96.3,39.2 96.5,38.4 C96.8,37.5 97.0,36.7 97.0,36.5 C97.0,36.3 97.2,35.7 97.5,35.1 C97.8,34.6 98.0,33.9 98.0,33.6 C98.0,33.4 98.2,32.6 98.5,32.0 C98.8,31.4 99.0,30.8 99.0,30.5 C99.0,30.3 99.2,29.8 99.4,29.4 C99.6,29.0 99.9,28.1 100.0,27.5 C100.2,26.8 100.4,26.1 100.6,26.0 C100.8,25.8 101.0,25.5 101.0,25.2 C101.0,24.9 101.2,24.3 101.5,23.8 C101.8,23.2 102.0,22.6 102.0,22.4 C102.0,22.3 102.2,21.6 102.5,21.0 C102.8,20.4 103.3,19.4 103.5,18.9 C104.6,16.3 105.4,14.8 106.2,13.6 C106.6,12.9 107.0,12.2 107.0,12.1 C107.0,11.8 108.6,10.3 108.9,10.2 C109.0,10.2 110.3,10.1 111.8,9.9 C117.8,9.0 119.4,8.9 131.5,8.9 C145.3,8.9 144.2,8.7 146.3,10.8 C147.1,11.6 150.0,17.0 150.0,17.7 C150.0,17.9 150.2,18.5 150.5,18.9 C150.8,19.4 151.0,20.0 151.0,20.2 C151.0,20.4 151.2,21.0 151.5,21.4 C151.8,21.8 152.0,22.4 152.0,22.6 C152.0,22.9 152.2,23.6 152.5,24.1 C152.8,24.7 153.0,25.4 153.0,25.6 C153.0,25.9 153.2,26.6 153.5,27.1 C153.8,27.7 154.0,28.3 154.0,28.6 C154.0,28.8 154.2,29.6 154.5,30.2 C154.7,30.8 155.2,32.3 155.5,33.4 C155.8,34.5 156.2,36.1 156.5,37.0 C157.1,39.0 157.9,41.8 158.2,43.1 C158.9,45.8 159.1,46.5 159.5,47.9 C159.8,48.7 160.0,49.7 160.0,50.0 C160.0,50.3 160.2,50.9 160.4,51.4 C160.6,52.0 160.9,52.9 161.0,53.5 C161.2,54.9 161.9,57.6 162.5,59.8 C162.8,60.7 163.0,61.7 163.0,62.1 C163.0,62.5 163.1,63.0 163.2,63.2 C163.4,63.4 163.6,64.4 163.8,65.4 C164.3,67.5 164.9,70.0 165.5,72.5 C166.0,74.5 166.3,76.0 166.9,79.1 C167.1,80.2 167.4,81.7 167.6,82.5 C167.8,83.3 168.1,84.6 168.2,85.5 C168.8,88.7 169.0,90.1 169.4,91.6 C169.6,92.5 169.9,93.8 170.0,94.5 C170.1,95.3 170.4,96.8 170.6,97.9 C171.0,100.2 171.4,102.3 171.8,105.0 C171.9,106.0 172.3,108.0 172.5,109.4 C172.8,110.8 173.0,112.3 173.0,112.8 C173.0,113.3 173.2,114.9 173.5,116.5 C175.1,125.4 174.1,126.9 166.6,126.8 C160.9,126.7 155.7,126.3 155.2,125.8 C154.9,125.5 154.8,123.7 154.7,113.7 C154.6,107.2 154.4,101.2 154.3,100.4 C154.2,99.5 154.0,98.2 154.0,97.4 C154.0,92.2 150.6,79.2 148.9,77.8 C148.7,77.6 146.8,77.6 142.9,77.8 C139.7,77.9 133.2,78.0 128.5,77.9 C113.7,77.6 106.4,77.9 105.4,78.8 C104.4,79.6 103.4,82.0 103.0,84.3 C102.9,85.2 102.6,86.2 102.5,86.6 C102.0,88.1 101.2,96.0 100.7,103.4 C100.2,113.0 100.0,116.5 100.0,120.4 C100.0,125.7 99.6,126.4 95.7,127.2 C94.9,127.4 94.2,127.6 94.1,127.8 C93.9,128.1 90.1,128.1 89.9,127.7 Z M138.2,64.7 C144.8,63.9 146.0,63.3 146.0,61.0 C146.0,59.6 145.8,58.6 144.6,53.5 C144.4,52.6 144.1,51.4 144.0,50.9 C143.7,49.5 143.1,47.0 142.5,45.1 C142.2,44.3 141.7,42.5 141.4,41.1 C141.0,39.8 140.6,38.5 140.5,38.4 C140.4,38.2 140.2,37.6 140.0,37.0 C139.7,35.6 139.1,33.8 138.5,32.3 C138.2,31.7 138.0,31.1 138.0,30.9 C138.0,30.5 135.1,24.8 134.7,24.3 C132.9,22.5 121.1,22.7 119.5,24.6 C119.0,25.2 116.0,31.3 116.0,31.7 C116.0,31.9 115.8,32.4 115.5,32.9 C115.2,33.4 115.0,34.0 115.0,34.2 C115.0,34.4 114.8,34.9 114.5,35.4 C114.2,35.9 114.0,36.5 114.0,36.7 C114.0,37.0 113.1,39.4 112.3,41.2 C112.2,41.6 112.0,42.2 112.0,42.4 C112.0,42.7 111.8,43.3 111.5,43.9 C111.2,44.4 111.0,45.0 111.0,45.2 C111.0,45.5 110.8,46.3 110.5,47.1 C110.3,48.0 109.8,49.5 109.5,50.5 C109.2,51.5 108.8,52.9 108.6,53.5 C108.4,54.2 108.1,55.6 107.9,56.8 C106.8,62.3 106.8,63.6 107.8,63.9 C111.5,64.7 133.7,65.3 138.2,64.7 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(119.4,0)" d="M246.2,125.0 C245.9,125.0 245.5,124.8 245.3,124.7 C244.8,124.3 242.0,119.4 242.0,118.9 C242.0,118.8 241.6,117.8 241.0,116.7 C240.4,115.6 240.0,114.5 240.0,114.3 C240.0,114.0 239.8,113.5 239.5,113.1 C239.2,112.6 239.0,112.1 239.0,111.9 C239.0,111.7 238.7,110.9 237.5,108.3 C237.2,107.8 237.0,107.2 237.0,107.0 C237.0,106.8 236.8,106.2 236.5,105.6 C236.2,105.1 236.0,104.5 236.0,104.3 C236.0,104.0 235.8,103.5 235.5,103.1 C235.2,102.7 235.0,102.2 235.0,101.9 C235.0,101.7 234.8,101.1 234.6,100.7 C234.4,100.2 234.0,99.1 233.6,98.1 C233.3,97.2 232.8,96.0 232.6,95.5 C232.4,95.0 232.1,94.3 232.0,93.9 C231.9,93.5 231.4,92.2 231.0,91.1 C230.6,90.0 230.1,88.6 229.9,88.0 C229.4,86.2 229.0,85.2 228.5,84.2 C228.2,83.7 228.0,83.0 228.0,82.7 C228.0,82.4 227.8,81.9 227.7,81.6 C227.5,81.3 227.2,80.6 227.0,79.9 C226.9,79.2 226.6,78.5 226.5,78.4 C226.4,78.2 226.2,77.7 226.0,77.1 C225.8,76.1 224.7,73.1 224.3,72.1 C224.0,71.4 223.2,69.3 223.0,68.3 C222.9,67.9 222.6,67.3 222.4,67.0 C222.2,66.7 222.0,66.1 222.0,65.8 C222.0,65.4 221.8,64.9 221.7,64.6 C221.5,64.3 221.2,63.7 221.1,63.2 C221.0,62.8 220.8,62.0 220.6,61.6 C220.3,60.8 219.6,58.9 219.1,57.2 C219.0,56.6 218.6,55.7 218.4,55.2 C218.0,54.4 217.5,52.9 216.9,50.8 C216.5,49.6 216.2,48.7 215.5,46.6 C214.6,44.2 214.2,42.9 214.0,41.9 C213.9,41.3 213.6,40.4 213.4,40.0 C213.2,39.5 212.8,38.2 212.5,37.0 C212.2,35.8 211.8,34.1 211.5,33.2 C211.2,32.3 211.0,31.3 211.0,31.0 C211.0,30.7 210.8,29.4 210.5,28.2 C209.9,25.4 209.5,21.5 209.2,15.2 C208.9,8.6 209.2,7.9 211.9,7.8 C212.9,7.8 214.6,7.6 215.9,7.5 C218.5,7.1 223.5,7.3 224.8,7.8 C226.5,8.4 226.8,9.2 227.0,12.7 C227.2,15.9 227.7,19.2 228.4,22.2 C228.6,23.1 228.9,24.6 229.0,25.4 C229.2,26.2 229.4,27.4 229.6,28.0 C229.8,28.6 230.0,29.4 230.0,29.8 C230.0,30.1 230.2,30.9 230.4,31.5 C230.6,32.1 230.9,33.2 231.0,33.9 C231.2,35.1 231.6,36.8 232.5,40.6 C233.3,43.7 234.0,46.3 234.5,48.6 C234.8,49.7 235.2,51.3 235.5,52.1 C235.8,53.0 236.0,53.8 236.0,54.1 C236.0,54.3 236.2,55.2 236.5,56.1 C236.7,56.9 237.2,58.5 237.5,59.5 C237.8,60.5 238.2,62.0 238.5,62.9 C238.7,63.7 239.2,65.2 239.5,66.2 C239.8,67.3 240.2,68.6 240.4,69.2 C240.6,69.9 240.9,70.8 241.0,71.2 C241.1,71.7 241.4,72.5 241.6,73.1 C241.8,73.6 242.0,74.2 242.0,74.5 C242.0,74.8 242.2,75.6 242.5,76.2 C242.7,76.8 243.3,78.4 243.7,79.8 C244.1,81.1 244.6,82.5 244.8,83.0 C245.3,84.5 245.9,86.3 246.3,87.6 C246.6,88.3 246.9,89.3 247.0,89.8 C247.2,90.3 247.4,91.0 247.5,91.2 C247.7,91.6 247.9,92.0 248.8,94.5 C248.9,95.0 249.3,95.8 249.5,96.3 C249.8,96.8 250.0,97.4 250.0,97.7 C250.0,97.9 250.7,99.4 251.5,100.9 C253.0,103.8 253.7,104.4 254.0,102.9 C254.1,102.5 254.4,101.8 254.6,101.4 C254.8,101.0 255.0,100.5 255.0,100.3 C255.0,100.2 255.2,99.5 255.5,98.9 C256.0,97.7 256.8,95.8 257.2,94.5 C258.1,92.0 258.3,91.6 258.6,90.9 C259.7,88.4 260.0,87.7 260.0,87.5 C260.0,87.3 260.2,86.7 260.5,86.2 C261.7,83.4 262.0,82.7 262.0,82.5 C262.0,82.3 262.2,81.7 262.5,81.2 C263.7,78.4 264.0,77.7 264.0,77.5 C264.0,77.3 264.2,76.7 264.5,76.2 C265.7,73.4 266.0,72.7 266.0,72.4 C266.0,72.3 266.2,71.7 266.5,71.1 C266.8,70.6 267.0,70.0 267.0,69.8 C267.0,69.6 267.2,69.1 267.5,68.6 C267.8,68.1 268.0,67.4 268.0,67.2 C268.0,66.9 268.2,66.3 268.5,65.8 C268.8,65.2 269.0,64.6 269.0,64.4 C269.0,64.3 269.2,63.7 269.5,63.1 C269.8,62.6 270.0,61.9 270.0,61.6 C270.0,61.3 270.2,60.7 270.5,60.2 C270.8,59.7 271.0,59.1 271.0,58.9 C271.0,58.7 271.2,58.1 271.5,57.6 C271.8,57.1 272.0,56.4 272.0,56.1 C272.0,55.9 272.2,55.2 272.5,54.6 C272.8,54.1 273.0,53.4 273.0,53.1 C273.0,52.9 273.2,52.3 273.4,51.9 C273.6,51.5 273.8,50.6 274.0,49.9 C274.1,49.2 274.4,48.3 274.6,47.9 C274.8,47.5 275.0,46.9 275.0,46.6 C275.0,46.4 275.2,45.4 275.5,44.6 C275.8,43.7 276.2,42.3 276.5,41.4 C276.8,40.6 277.0,39.7 277.0,39.4 C277.0,39.2 277.2,38.3 277.5,37.4 C278.4,34.4 279.3,30.6 280.0,26.4 C280.3,24.9 280.6,23.5 280.6,23.2 C280.8,22.7 281.7,12.0 281.8,10.5 C281.8,7.2 282.9,6.7 290.7,6.4 C298.1,6.1 301.3,7.0 301.8,9.6 C302.4,12.6 300.4,26.7 298.7,31.6 C298.6,32.0 298.3,32.9 298.1,33.5 C297.6,35.1 296.6,37.8 296.3,38.4 C296.1,38.7 296.0,39.2 296.0,39.4 C296.0,39.6 295.8,40.3 295.5,40.8 C294.3,43.5 294.1,44.2 293.9,44.9 C293.8,45.4 293.6,45.8 293.4,46.0 C293.2,46.2 293.0,46.5 293.0,46.7 C293.0,47.1 292.2,49.2 291.5,50.9 C291.2,51.5 291.0,52.1 291.0,52.2 C291.0,52.4 290.8,52.9 290.5,53.4 C290.2,53.9 290.0,54.5 290.0,54.7 C290.0,54.9 289.8,55.5 289.5,56.0 C289.2,56.5 289.0,57.2 289.0,57.4 C289.0,57.6 288.8,58.3 288.5,58.8 C287.3,61.6 287.0,62.3 287.0,62.5 C287.0,62.7 286.8,63.3 286.5,63.8 C286.3,64.4 285.8,65.5 285.5,66.4 C285.2,67.2 284.7,68.3 284.5,68.9 C284.2,69.5 284.0,70.1 284.0,70.2 C284.0,70.4 283.8,70.9 283.5,71.4 C283.2,71.9 283.0,72.5 283.0,72.7 C283.0,72.9 282.8,73.4 282.5,73.9 C282.2,74.4 282.0,75.0 282.0,75.2 C282.0,75.4 281.8,75.9 281.5,76.4 C281.2,76.9 281.0,77.5 281.0,77.7 C281.0,77.9 280.8,78.4 280.5,78.9 C280.2,79.4 280.0,80.0 280.0,80.2 C280.0,80.4 279.8,80.9 279.5,81.4 C279.2,81.9 279.0,82.5 279.0,82.7 C279.0,82.9 278.8,83.4 278.5,83.9 C278.2,84.4 278.0,85.0 278.0,85.2 C278.0,85.4 277.8,85.9 277.5,86.4 C277.2,86.9 277.0,87.5 277.0,87.7 C277.0,87.9 276.8,88.4 276.5,88.9 C276.2,89.4 276.0,90.0 276.0,90.2 C276.0,90.5 275.8,91.0 275.5,91.4 C275.2,91.8 275.0,92.4 275.0,92.6 C275.0,92.9 274.9,93.3 274.7,93.4 C274.5,93.6 273.9,95.0 273.1,97.4 C272.9,97.9 272.6,98.8 272.3,99.2 C272.1,99.7 271.7,100.6 271.5,101.1 C271.3,101.7 270.8,102.6 270.5,103.3 C270.2,103.9 270.0,104.6 270.0,104.7 C270.0,104.9 269.8,105.4 269.5,105.9 C269.2,106.4 269.0,107.0 269.0,107.3 C269.0,107.5 268.8,107.9 268.7,108.1 C268.5,108.4 268.2,108.9 268.1,109.2 C268.0,109.6 267.7,110.4 267.4,111.0 C267.2,111.6 266.7,112.6 266.4,113.2 C266.2,113.9 265.7,114.8 265.5,115.3 C265.2,115.8 265.0,116.4 265.0,116.5 C265.0,116.9 261.8,123.2 261.4,123.8 C261.2,124.0 261.0,124.3 260.9,124.6 C260.8,124.9 260.4,125.0 259.3,125.0 C256.7,125.1 246.9,125.1 246.2,125.0 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(192.4,0)" d="M359.1,124.5 C358.0,124.4 355.6,124.2 353.8,124.0 C346.6,123.5 342.9,122.6 338.1,120.5 C337.5,120.2 336.9,120.0 336.8,120.0 C336.6,120.0 335.9,119.5 335.0,119.0 C334.2,118.5 333.5,118.0 333.4,118.0 C333.2,118.0 330.2,115.8 330.0,115.5 C329.9,115.4 329.7,115.2 329.5,115.1 C329.2,115.0 328.0,114.0 326.8,113.0 C321.8,108.7 318.8,105.1 315.0,98.4 C314.3,97.1 313.5,96.0 313.4,95.8 C313.2,95.5 312.8,94.7 312.5,93.9 C312.2,93.0 311.7,91.9 311.5,91.3 C311.2,90.8 311.0,90.1 311.0,89.8 C311.0,89.6 310.8,88.9 310.5,88.3 C310.2,87.7 310.0,86.9 310.0,86.6 C310.0,86.3 309.8,85.4 309.5,84.7 C308.0,80.3 307.4,65.3 308.6,59.6 C309.4,55.6 310.0,52.8 310.5,51.1 C310.8,50.1 311.0,49.1 311.0,48.8 C311.0,48.2 312.0,45.1 312.5,43.8 C312.8,43.2 313.0,42.6 313.0,42.4 C313.0,42.0 315.2,37.8 316.3,36.0 C318.5,32.3 321.0,29.6 325.0,26.5 C326.7,25.1 328.5,23.7 328.9,23.4 C329.5,22.9 331.3,21.7 332.5,20.9 C332.8,20.7 333.4,20.3 334.0,19.9 C334.6,19.5 335.3,19.0 335.5,18.9 C338.8,16.9 338.6,17.1 341.5,10.8 C342.7,8.3 343.2,7.3 344.1,6.0 C344.6,5.2 345.0,4.4 345.0,4.3 C345.0,4.2 345.6,3.4 346.4,2.5 L347.9,1.0 L352.1,1.0 C357.7,1.0 362.8,1.6 366.4,2.6 C367.1,2.8 368.2,3.1 368.9,3.2 C374.8,4.6 378.4,5.7 379.8,6.5 C380.1,6.7 381.1,7.2 382.0,7.5 C382.9,7.8 383.9,8.3 384.3,8.6 C384.7,8.9 385.9,9.8 387.0,10.6 C389.5,12.5 392.1,14.8 392.9,16.0 C393.2,16.5 393.8,17.4 394.3,18.0 C395.0,19.0 397.6,24.0 398.6,26.4 C398.8,26.8 399.4,28.0 399.8,29.0 C400.3,30.0 400.9,31.5 401.1,32.2 C401.3,33.0 401.8,34.3 402.2,35.0 C403.9,38.4 403.1,41.2 400.2,42.1 C399.9,42.2 399.5,42.4 399.4,42.5 C397.6,43.9 392.6,44.3 390.3,43.3 C387.0,41.8 384.0,37.5 384.0,34.2 C384.0,32.9 381.8,29.3 379.9,27.4 C379.4,27.0 378.4,25.7 377.5,24.6 C375.3,21.9 375.2,21.8 374.0,21.9 C373.3,22.0 372.8,21.9 372.4,21.7 C371.6,21.1 368.8,20.5 367.2,20.5 C364.9,20.5 363.2,21.7 362.9,23.5 C362.8,24.0 362.5,24.6 362.3,24.9 C362.2,25.2 362.0,25.7 362.0,25.9 C362.0,26.5 360.5,28.7 359.9,29.0 C359.5,29.1 358.0,29.3 356.6,29.3 C353.4,29.3 347.6,30.0 346.5,30.6 C346.1,30.8 345.6,31.0 345.4,31.0 C344.6,31.0 339.8,33.7 338.7,34.8 C338.5,35.0 337.4,35.9 336.4,36.6 C334.5,38.0 331.4,41.4 331.0,42.4 C330.9,42.7 330.5,43.4 330.1,44.0 C329.2,45.2 327.0,49.8 327.0,50.2 C327.0,50.4 326.8,50.9 326.5,51.4 C326.2,51.9 326.0,52.6 326.0,52.9 C326.0,53.2 325.8,54.0 325.5,54.7 C325.3,55.3 325.0,56.6 324.9,57.5 C324.8,58.3 324.6,59.3 324.5,59.6 C323.6,61.9 323.7,73.4 324.6,77.2 C324.8,78.1 325.1,79.4 325.2,80.1 C325.7,82.5 327.4,86.3 329.2,89.1 C330.7,91.3 338.8,100.0 339.4,100.0 C339.6,100.0 339.8,100.2 339.9,100.3 C340.6,101.5 346.9,104.7 349.4,105.1 C349.9,105.2 350.5,105.4 350.8,105.5 C351.4,105.9 360.1,106.8 362.7,106.8 C365.5,106.8 370.3,106.0 371.5,105.4 C371.9,105.2 372.4,105.0 372.7,105.0 C372.9,105.0 373.5,104.8 373.9,104.5 C374.3,104.2 374.9,104.0 375.2,104.0 C375.6,104.0 376.2,103.8 376.5,103.5 C376.9,103.2 377.5,103.0 378.3,103.0 C379.4,103.0 379.5,102.9 381.2,101.2 L383.0,99.5 L383.0,96.1 C383.2,91.6 383.9,89.0 385.9,86.2 C387.0,84.8 389.1,83.0 389.8,83.0 C390.1,83.0 391.2,82.8 392.2,82.5 C394.0,81.9 394.0,81.9 395.7,82.5 C396.7,82.8 397.6,83.0 397.8,83.0 C398.1,83.0 398.6,83.2 399.1,83.5 C400.9,84.8 401.2,85.0 401.5,85.0 C401.6,85.0 401.8,85.2 401.9,85.3 C402.0,85.5 402.5,85.9 402.9,86.1 C404.6,87.0 405.6,91.6 404.5,93.9 C404.0,94.9 404.0,95.4 404.0,98.5 L404.1,101.9 L402.6,104.2 C401.8,105.4 400.8,106.9 400.5,107.5 C399.2,109.8 393.6,115.0 391.2,116.2 C390.9,116.4 390.5,116.6 390.2,116.7 C389.9,116.9 389.2,117.3 388.3,117.7 C387.6,118.1 383.4,120.0 382.6,120.4 C380.5,121.3 375.5,123.0 374.8,123.0 C374.6,123.0 373.8,123.2 373.3,123.4 C372.3,123.7 363.1,124.8 361.7,124.7 C361.4,124.7 360.2,124.6 359.1,124.5 Z M371.5,79.8 C371.1,79.5 369.9,78.9 368.7,78.5 C366.5,77.6 365.6,76.5 365.1,74.0 C364.9,72.9 364.7,72.8 362.7,72.8 C361.0,72.7 359.1,72.2 357.9,71.5 C357.6,71.2 356.9,70.8 356.5,70.5 C356.1,70.2 355.7,70.0 355.6,70.0 C355.1,70.0 351.2,65.7 350.7,64.8 C348.9,60.6 353.3,57.9 356.6,61.2 C357.2,61.8 357.8,62.6 357.9,62.8 C358.3,64.0 360.3,66.2 361.6,66.9 C362.4,67.3 363.1,67.7 363.2,67.8 C363.2,67.9 363.5,68.0 363.9,68.0 C364.2,68.0 365.1,68.2 365.8,68.5 C367.4,69.1 368.1,69.2 380.5,68.9 C385.3,68.8 389.7,68.7 390.3,68.5 C390.9,68.4 392.3,68.2 393.4,68.1 C394.5,68.0 395.9,67.7 396.6,67.5 C397.3,67.2 398.1,67.0 398.3,67.0 C398.6,67.0 399.1,66.8 399.5,66.6 C399.8,66.5 401.3,65.7 402.8,65.0 C405.3,63.8 405.8,63.5 405.3,63.2 C405.2,63.1 398.0,63.0 389.2,63.0 C373.4,62.9 373.4,62.9 372.3,63.5 C370.8,64.2 369.9,64.1 369.7,63.1 C369.1,60.1 367.4,59.3 365.1,60.9 C361.8,63.1 360.7,63.4 359.2,62.3 C356.7,60.6 357.8,56.6 360.9,56.1 C361.6,56.0 362.4,55.8 362.8,55.5 C363.1,55.3 363.6,55.0 363.9,54.9 C364.1,54.7 364.8,54.3 365.3,54.1 C366.4,53.4 366.8,53.2 368.4,52.5 C369.1,52.2 370.0,51.8 370.4,51.6 C372.7,50.5 373.5,50.4 383.1,50.3 C391.1,50.2 392.5,50.3 393.2,50.6 C393.6,50.8 394.5,51.1 395.2,51.2 C396.4,51.3 396.4,51.3 396.6,49.7 C396.9,46.4 397.5,45.6 400.4,44.9 C403.9,43.9 406.4,44.8 407.5,47.2 C408.1,48.4 408.1,49.1 407.6,50.1 C407.4,50.5 407.2,50.9 407.2,51.1 C407.2,51.2 406.9,52.0 406.5,52.8 C405.6,54.4 405.7,54.8 406.9,55.6 C408.2,56.5 414.7,56.2 416.3,55.2 C417.0,54.8 417.8,54.4 418.0,54.3 C419.3,53.6 421.2,53.3 424.4,53.4 C428.7,53.6 429.0,53.8 428.0,55.7 C426.3,58.8 425.5,60.1 424.9,61.1 C423.3,63.2 423.5,64.4 425.8,66.6 C428.9,69.7 429.4,71.1 427.8,72.2 C426.8,72.9 425.9,72.9 422.5,72.2 C420.9,71.8 420.3,71.6 418.2,70.6 C415.5,69.3 413.8,69.0 410.2,69.0 C405.6,69.2 405.8,68.9 406.0,73.7 C406.1,78.0 406.1,78.0 404.3,77.1 C402.4,76.1 401.2,75.0 400.4,73.4 C399.6,72.0 399.6,72.0 397.9,72.0 C395.9,72.0 392.7,72.5 392.2,73.0 C392.0,73.1 391.6,73.7 391.4,74.3 C391.2,74.9 390.7,75.8 390.5,76.3 C390.2,76.9 390.0,77.7 390.0,78.7 C390.0,79.9 389.9,80.2 389.6,80.2 C389.2,80.2 388.2,79.8 388.0,79.5 C387.9,79.4 387.5,79.1 387.1,78.9 C386.6,78.7 385.7,77.8 385.0,76.9 L383.6,75.2 L378.5,75.3 L373.4,75.4 L373.2,77.8 C373.1,80.4 372.8,80.8 371.5,79.8 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(255.4,0)" d="M465.0,125.6 C462.3,125.5 462.0,125.2 462.6,123.9 C462.8,123.4 463.0,122.9 463.0,122.7 C463.0,122.5 463.4,121.8 464.0,121.0 C464.6,120.2 465.0,119.5 465.0,119.4 C465.0,119.3 465.4,118.7 465.9,117.9 C467.9,115.1 473.0,107.4 473.7,106.3 C474.1,105.6 474.7,104.6 475.0,104.1 C475.4,103.6 476.0,102.4 476.5,101.6 C476.9,100.8 477.4,100.1 477.5,100.0 C478.1,99.6 481.0,93.0 481.4,91.0 C481.9,88.5 481.7,87.5 480.0,84.5 C479.6,83.7 478.9,82.4 478.5,81.5 C478.0,80.6 477.5,79.7 477.4,79.5 C477.2,79.3 476.7,78.5 476.4,77.8 C476.0,77.0 475.5,76.2 475.4,76.0 C475.2,75.8 474.7,74.9 474.2,74.1 C473.2,72.2 471.0,68.4 468.9,65.0 C468.0,63.6 466.7,61.4 466.0,60.2 C465.3,59.0 464.1,57.1 463.4,56.0 C462.6,54.8 462.0,53.8 462.0,53.6 C462.0,53.4 461.8,53.0 461.5,52.7 C461.3,52.4 460.7,51.5 460.3,50.8 C459.9,50.1 459.4,49.1 459.1,48.6 C458.8,48.0 458.3,47.3 458.1,46.9 C458.0,46.5 457.3,45.3 456.8,44.3 C455.2,41.6 452.0,35.2 452.0,34.8 C452.0,34.7 451.5,33.6 451.0,32.5 C450.4,31.3 449.8,30.0 449.6,29.6 C449.4,29.2 449.0,28.3 448.7,27.5 C448.0,25.9 447.7,25.2 446.8,22.1 C445.2,17.1 445.2,16.9 445.1,13.5 C444.9,8.5 444.4,8.8 453.9,8.8 C460.4,8.9 461.6,8.9 461.7,9.2 C461.8,9.5 462.2,10.1 462.5,10.7 C462.8,11.3 463.0,12.0 463.0,12.3 C463.0,12.6 463.2,13.7 463.5,14.7 C463.7,15.8 464.1,17.1 464.2,17.8 C464.6,19.3 465.4,21.9 465.9,23.4 C467.4,27.0 468.3,29.1 468.6,29.6 C468.8,29.9 469.0,30.3 469.0,30.6 C469.0,30.9 469.2,31.5 469.5,31.9 C469.7,32.3 470.0,32.9 470.1,33.3 C470.3,33.9 471.0,35.4 473.0,39.6 C474.3,42.4 478.2,50.3 479.0,51.7 C479.4,52.3 480.2,53.8 480.8,55.0 C481.3,56.1 482.1,57.4 482.4,57.9 C482.7,58.4 483.0,58.8 483.0,58.9 C483.0,59.0 483.4,59.7 483.9,60.5 C484.5,61.2 485.0,62.1 485.1,62.3 C486.4,64.3 489.3,68.0 489.7,68.0 C490.0,68.0 491.0,66.7 491.0,66.4 C491.0,66.3 491.7,64.8 492.5,63.1 C493.3,61.5 494.0,60.0 494.0,59.8 C494.0,59.6 494.2,59.1 494.5,58.6 C494.8,58.1 495.0,57.5 495.0,57.3 C495.0,57.1 495.2,56.5 495.5,56.0 C495.8,55.5 496.0,54.8 496.0,54.6 C496.0,54.4 496.2,53.8 496.4,53.4 C496.8,52.6 497.3,50.7 497.9,48.5 C498.0,47.7 498.4,46.6 498.6,45.9 C499.0,44.5 499.7,42.1 500.5,38.9 C500.8,37.8 501.2,36.2 501.5,35.4 C501.8,34.5 502.0,33.6 502.0,33.4 C502.0,33.1 502.2,32.3 502.5,31.6 C502.8,30.8 503.0,30.0 503.0,29.8 C503.0,29.5 503.2,28.7 503.4,28.1 C503.6,27.4 504.0,25.7 504.1,24.2 C504.3,22.8 504.6,20.6 504.8,19.2 C504.9,17.9 505.3,15.9 505.5,14.7 C505.8,13.5 506.0,12.3 506.0,11.9 C506.0,11.0 507.0,9.0 507.6,8.6 C508.7,7.9 517.8,7.9 520.4,8.5 C523.6,9.3 524.0,9.8 524.0,13.2 C524.0,14.9 523.8,16.6 523.5,18.0 C523.3,19.1 522.9,20.7 522.8,21.4 C522.3,23.8 522.1,24.4 520.5,30.1 C520.2,31.1 519.8,32.2 519.7,32.6 C519.6,33.0 519.3,34.0 519.1,34.8 C518.9,35.5 518.6,36.2 518.5,36.4 C518.4,36.5 518.2,37.2 518.0,37.9 C517.9,38.7 517.6,39.6 517.4,40.0 C517.2,40.4 517.0,41.0 517.0,41.3 C517.0,41.6 516.8,42.3 516.5,42.9 C516.2,43.4 516.0,44.1 516.0,44.4 C516.0,44.6 515.8,45.3 515.5,45.9 C515.2,46.4 515.0,47.1 515.0,47.4 C515.0,47.6 514.8,48.3 514.5,48.9 C514.2,49.4 514.0,50.1 514.0,50.4 C514.0,50.6 513.8,51.3 513.5,51.9 C513.2,52.4 513.0,53.1 513.0,53.3 C513.0,53.6 512.8,54.3 512.5,54.8 C512.3,55.4 511.9,56.3 511.8,56.8 C511.6,57.2 511.3,58.0 511.2,58.4 C511.0,58.8 510.7,59.7 510.5,60.4 C509.2,64.0 508.8,65.3 508.4,66.2 C508.2,66.6 508.0,67.1 508.0,67.2 C508.0,67.4 507.8,68.0 507.5,68.6 C507.3,69.1 506.9,70.0 506.8,70.5 C505.9,72.8 505.7,73.4 505.4,74.1 C505.2,74.5 504.8,75.5 504.5,76.4 C504.2,77.2 503.7,78.3 503.5,78.9 C503.2,79.5 503.0,80.1 503.0,80.2 C503.0,80.4 502.8,80.9 502.5,81.4 C502.2,81.9 502.0,82.5 502.0,82.7 C502.0,82.9 501.8,83.4 501.5,83.9 C501.2,84.4 501.0,85.0 501.0,85.2 C501.0,85.5 500.7,86.1 499.5,88.9 C499.2,89.5 499.0,90.1 499.0,90.2 C499.0,90.4 498.8,90.9 498.5,91.4 C498.2,91.9 498.0,92.5 498.0,92.7 C498.0,92.9 497.8,93.3 497.6,93.7 C497.1,94.7 496.0,97.3 496.0,97.5 C496.0,97.7 495.6,98.7 495.0,99.9 C494.4,101.1 494.0,102.2 494.0,102.3 C494.0,102.5 493.8,103.0 493.5,103.4 C493.2,103.8 493.0,104.3 493.0,104.5 C493.0,104.6 492.6,105.7 492.0,106.9 C491.4,108.1 491.0,109.1 491.0,109.2 C491.0,109.3 490.6,110.3 490.0,111.4 C489.5,112.5 489.0,113.5 489.0,113.6 C489.0,114.1 484.3,123.1 483.6,124.0 C482.8,124.8 482.7,124.9 480.6,125.2 C478.4,125.5 469.0,125.8 465.0,125.6 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(332.7,0)" d="M534.9,127.8 C534.7,127.7 532.9,127.4 530.8,127.3 C525.1,126.9 524.7,126.6 525.0,123.5 C525.4,120.0 527.6,103.6 528.4,98.8 C528.6,97.4 528.9,95.2 529.1,93.9 C529.3,92.5 529.5,91.2 529.6,91.1 C529.6,91.0 529.8,89.8 530.0,88.5 C530.1,87.2 530.4,85.5 530.6,84.8 C530.8,84.0 531.1,82.6 531.2,81.8 C531.4,80.9 531.6,79.5 531.8,78.6 C532.2,76.0 533.7,68.3 534.2,66.1 C534.4,65.4 534.7,64.1 534.9,63.2 C535.0,62.4 535.3,61.2 535.5,60.8 C535.6,60.3 535.9,59.0 536.1,58.0 C536.5,56.0 536.8,54.8 537.5,52.1 C537.8,51.2 538.1,49.9 538.2,49.2 C538.6,47.6 539.0,46.1 539.5,44.1 C539.8,43.2 540.3,41.6 540.5,40.6 C540.8,39.7 541.2,38.4 541.4,37.8 C541.6,37.1 541.9,36.2 542.0,35.6 C542.1,35.1 542.4,34.3 542.6,33.9 C542.8,33.5 543.0,32.9 543.0,32.6 C543.0,32.4 543.2,31.7 543.5,31.1 C543.8,30.6 544.0,29.9 544.0,29.6 C544.0,29.3 544.2,28.7 544.5,28.2 C544.8,27.7 545.0,27.1 545.0,26.9 C545.0,26.7 545.2,26.1 545.5,25.6 C545.8,25.1 546.0,24.5 546.0,24.3 C546.0,24.0 546.3,23.4 547.5,20.6 C547.8,20.0 548.0,19.5 548.0,19.3 C548.0,19.1 550.4,14.3 551.9,11.8 C552.4,10.9 554.0,10.0 555.2,10.0 C555.7,10.0 557.1,9.8 558.2,9.6 C562.2,8.8 585.3,8.4 588.3,9.0 C590.1,9.4 591.5,10.9 593.2,14.4 C594.5,17.0 594.8,17.7 596.0,20.9 C596.3,21.6 596.7,22.7 597.0,23.5 C597.3,24.3 597.7,25.3 597.8,25.9 C598.0,26.4 598.3,27.4 598.5,28.0 C599.1,29.5 599.9,32.2 600.5,34.5 C600.8,35.5 601.2,37.1 601.5,38.0 C602.2,40.2 602.8,42.7 603.8,46.3 C603.9,46.9 604.3,48.1 604.5,49.0 C604.9,50.5 605.1,51.3 605.8,54.1 C605.9,54.7 606.2,55.7 606.4,56.5 C606.7,57.3 606.9,58.4 607.0,59.0 C607.2,60.1 607.6,61.9 608.4,64.8 C608.6,65.5 608.9,66.9 609.1,67.9 C609.3,68.8 609.6,70.0 609.7,70.3 C609.9,70.7 610.0,71.3 610.0,71.7 C610.0,72.1 610.2,72.9 610.4,73.5 C610.6,74.1 610.9,75.4 611.0,76.2 C611.2,77.1 611.4,78.4 611.6,79.1 C612.0,80.6 612.4,82.3 612.9,85.4 C613.1,86.6 613.4,88.4 613.6,89.2 C614.2,91.8 614.8,94.8 615.0,96.2 C615.1,97.0 615.4,98.4 615.6,99.4 C615.9,101.0 616.1,102.1 616.8,106.6 C616.9,107.6 617.2,109.7 617.5,111.4 C617.8,113.0 618.2,115.8 618.4,117.5 C619.6,127.3 619.1,127.6 604.0,126.5 C600.2,126.2 600.2,126.2 599.9,125.4 C599.6,124.8 599.5,121.8 599.4,114.2 C599.2,99.9 598.8,94.8 597.6,89.8 C597.3,88.9 597.1,87.6 597.0,86.9 C596.6,84.2 594.8,79.2 593.8,78.1 C593.3,77.5 593.1,77.5 592.2,77.6 C591.6,77.7 582.2,77.8 571.4,77.9 C560.5,77.9 551.3,78.0 550.9,78.1 C549.9,78.4 548.0,81.5 548.0,83.0 C548.0,83.3 547.8,84.4 547.5,85.4 C546.8,88.4 546.3,92.2 546.0,96.5 C545.9,98.6 545.6,101.4 545.5,102.6 C545.4,103.9 545.1,109.2 545.0,114.5 C544.6,126.1 544.6,126.3 541.4,127.0 C540.7,127.1 539.9,127.4 539.5,127.6 C538.7,128.0 535.3,128.1 534.9,127.8 Z M586.2,64.3 C590.6,63.4 591.4,62.5 590.6,59.4 C590.4,58.6 590.1,57.3 590.0,56.6 C589.8,55.3 589.2,52.8 588.5,50.2 C588.2,49.3 588.0,48.4 588.0,48.1 C588.0,47.8 587.8,46.9 587.5,46.1 C587.3,45.3 586.8,43.7 586.5,42.5 C586.2,41.3 585.7,39.8 585.5,39.2 C585.2,38.6 585.0,37.8 585.0,37.5 C585.0,37.1 584.8,36.4 584.5,35.9 C584.2,35.3 584.0,34.6 584.0,34.4 C584.0,34.1 583.8,33.4 583.5,32.9 C583.2,32.3 583.0,31.7 583.0,31.5 C583.0,31.4 582.8,30.9 582.6,30.5 C582.5,30.2 581.8,28.9 581.3,27.7 C580.0,25.0 579.3,24.1 577.8,23.7 C576.1,23.1 570.6,22.9 568.0,23.2 C564.5,23.7 564.5,23.7 562.7,27.5 C560.7,31.6 560.0,33.2 560.0,33.5 C560.0,33.7 559.8,34.3 559.5,34.8 C559.1,35.8 558.7,36.7 557.5,40.1 C557.2,40.9 556.8,42.1 556.5,42.8 C556.2,43.5 556.0,44.3 556.0,44.5 C556.0,44.8 555.8,45.6 555.5,46.3 C555.1,47.6 554.5,49.4 553.5,53.0 C552.1,57.8 551.5,63.6 552.3,63.9 C552.5,63.9 555.0,64.2 557.9,64.4 C568.4,65.2 582.2,65.1 586.2,64.3 Z"/><circle cx="1084.3" cy="70" r="17" fill="#FBA100"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1215.0,3)" d="M1.3,121.6 C1.3,121.4 1.3,121.0 1.5,120.7 C1.6,120.4 1.8,119.8 1.9,119.3 C2.0,118.9 2.7,117.2 3.5,115.6 C4.3,114.0 5.0,112.5 5.0,112.2 C5.0,111.9 5.2,111.4 5.3,111.1 C5.5,110.7 5.8,110.0 5.9,109.5 C5.9,109.0 6.2,107.6 6.5,106.4 C8.7,95.8 9.5,78.3 8.5,57.5 C7.8,41.7 8.4,27.1 9.8,24.8 L10.3,23.9 L16.7,24.1 C23.1,24.2 23.8,24.3 24.2,25.2 C25.2,27.0 26.0,49.6 26.0,75.5 C26.0,95.2 25.5,104.8 24.4,110.8 C24.2,111.8 23.9,113.4 23.8,114.2 C23.4,116.6 22.5,119.7 21.8,121.2 C21.4,122.0 1.6,122.4 1.3,121.6 Z M11.4,19.5 C8.6,19.3 8.6,19.4 8.3,15.1 C7.7,9.0 7.9,2.3 8.6,1.6 C9.0,1.3 9.5,1.0 9.8,1.0 C10.0,1.0 10.5,0.9 10.8,0.7 C12.0,0.1 19.6,-0.2 20.2,0.3 C20.4,0.5 21.2,0.8 21.9,1.0 C24.9,1.7 25.9,3.8 25.9,10.1 C25.9,19.2 24.1,20.3 11.4,19.5 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1281.3,3)" d="M65.5,123.0 C63.6,122.9 61.9,122.7 61.6,122.6 C61.4,122.5 57.2,122.4 52.5,122.3 C44.0,122.0 43.9,122.0 42.4,121.4 C38.7,119.7 38.0,118.2 37.8,110.9 C37.7,104.5 37.7,104.4 39.0,103.7 C40.0,103.2 40.4,103.2 44.1,103.3 C49.2,103.5 56.8,104.2 59.2,104.6 C60.2,104.8 61.5,105.0 62.2,105.0 C62.8,105.0 64.5,105.2 65.9,105.4 C69.8,106.0 87.3,106.2 90.5,105.6 C91.8,105.4 93.4,105.1 94.0,105.0 C94.6,104.9 95.5,104.6 95.9,104.4 C96.3,104.2 96.9,104.0 97.2,104.0 C97.5,104.0 97.8,103.9 97.9,103.8 C97.9,103.7 98.5,103.3 99.1,103.1 C104.0,100.7 105.4,95.5 102.7,90.0 C101.1,86.8 101.0,86.7 99.9,85.4 C95.1,79.9 90.8,75.7 84.0,70.0 C83.2,69.2 82.2,68.5 81.9,68.2 C81.6,68.0 80.9,67.5 80.4,66.9 C79.8,66.4 79.3,66.0 79.2,66.0 C79.1,66.0 78.5,65.6 77.9,65.1 C77.3,64.5 76.5,63.9 76.1,63.6 C75.7,63.3 74.8,62.6 74.1,62.0 C73.4,61.5 72.7,61.0 72.6,61.0 C72.5,61.0 72.1,60.7 71.7,60.2 C71.3,59.8 70.5,59.2 70.0,58.9 C69.5,58.6 68.9,58.0 68.5,57.7 C68.2,57.3 67.8,57.0 67.6,57.0 C67.4,57.0 67.2,56.8 67.1,56.6 C67.0,56.5 65.6,55.3 64.0,54.0 C62.4,52.7 61.0,51.5 60.9,51.4 C60.7,51.2 60.0,50.6 59.2,50.0 C57.3,48.4 51.5,42.7 49.5,40.3 C48.5,39.2 47.4,37.9 47.0,37.5 C46.3,36.8 45.4,35.3 43.8,32.9 C43.6,32.6 43.4,32.1 43.2,31.8 C43.1,31.4 42.7,30.7 42.5,30.1 C41.4,27.6 41.1,24.6 41.7,20.4 C42.0,18.3 42.4,16.3 42.6,15.9 C42.8,15.5 43.0,15.0 43.0,14.8 C43.0,13.4 49.0,7.0 50.2,7.0 C50.3,7.0 50.6,6.8 50.8,6.6 C51.6,5.6 57.3,3.6 62.5,2.6 C69.4,1.3 94.0,1.7 101.6,3.3 C102.3,3.4 103.7,3.7 104.6,3.9 C107.7,4.4 110.7,5.5 110.9,6.2 C111.1,6.6 110.2,10.7 109.5,12.7 C108.4,15.7 107.9,16.9 107.5,17.9 C107.2,18.5 107.0,19.1 107.0,19.3 C107.0,20.6 106.7,20.6 98.0,18.6 C97.1,18.4 95.4,18.1 94.2,18.0 C92.9,17.9 91.4,17.6 90.8,17.5 C89.4,17.2 78.2,16.3 75.8,16.3 C74.7,16.3 72.9,16.4 71.6,16.6 C70.4,16.8 69.0,17.0 68.6,17.0 C68.1,17.0 66.8,17.3 65.7,17.8 C58.2,20.7 58.8,27.3 67.3,35.1 C68.7,36.3 69.9,37.4 70.0,37.5 C70.4,38.1 82.0,47.0 82.4,47.0 C82.5,47.0 82.8,47.2 83.1,47.5 C83.8,48.2 86.2,50.0 86.4,50.0 C86.5,50.0 86.8,50.2 87.0,50.4 C87.2,50.6 88.0,51.3 88.9,51.9 C89.7,52.5 90.6,53.2 90.9,53.4 C91.2,53.6 92.0,54.2 92.8,54.8 C94.5,56.1 95.1,56.5 96.8,57.9 C97.6,58.5 98.3,59.0 98.5,59.0 C98.6,59.0 98.8,59.2 98.9,59.4 C99.0,59.5 99.8,60.2 100.6,60.9 C107.4,66.3 115.8,75.1 118.8,79.9 C119.4,80.7 120.0,81.7 120.2,82.0 C120.6,82.6 121.0,83.3 122.5,86.5 C122.8,87.2 123.0,87.9 123.0,88.2 C123.0,88.4 123.2,89.2 123.5,90.0 C124.7,93.3 124.1,100.9 122.3,105.9 C121.3,108.7 117.8,113.1 114.9,115.0 C113.2,116.1 110.6,117.7 110.2,117.9 C110.0,118.0 109.4,118.3 108.8,118.5 C108.2,118.8 107.7,119.0 107.5,119.0 C107.4,119.0 106.8,119.2 106.3,119.5 C105.8,119.8 105.1,120.0 104.7,120.0 C104.4,120.0 103.9,120.2 103.6,120.4 C103.3,120.5 102.7,120.8 102.1,120.9 C101.6,121.0 100.2,121.2 99.1,121.5 C93.2,122.9 76.4,123.6 65.5,123.0 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1350.5,3)" d="M135.2,123.2 C134.3,122.9 134.1,122.7 133.9,122.0 C133.5,120.8 133.8,116.3 134.5,113.5 C135.4,110.0 136.0,107.5 136.5,105.7 C136.8,104.8 137.0,103.9 137.0,103.6 C137.0,103.3 137.2,102.3 137.5,101.4 C138.7,97.0 138.7,95.0 138.8,61.1 C138.8,27.0 139.0,15.0 139.7,9.3 C140.0,7.4 140.2,5.7 140.3,5.6 C140.4,5.6 143.1,5.4 146.5,5.4 C153.5,5.2 153.5,5.2 154.3,7.6 C154.7,8.8 154.7,11.7 154.8,57.4 C154.9,105.9 154.9,105.9 155.6,106.9 C156.2,107.9 156.5,108.0 158.2,108.4 C161.2,109.1 174.6,108.2 182.8,106.7 C183.5,106.6 184.9,106.4 185.9,106.2 C186.8,106.1 188.7,105.8 190.1,105.6 C192.9,105.1 198.9,104.8 203.6,104.8 C206.8,104.8 206.8,104.8 207.9,105.8 C209.2,107.1 209.2,107.3 208.7,111.8 C208.0,118.8 207.3,122.1 206.2,123.1 C205.6,123.6 137.3,123.7 135.2,123.2 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1465.0,3)" d="M248.8,123.8 C243.7,123.0 243.3,122.2 243.0,112.4 C242.5,93.3 240.4,80.9 237.1,77.6 C235.8,76.2 230.8,75.9 211.7,76.0 C196.8,76.1 196.8,76.1 195.7,76.9 C194.6,77.6 193.0,80.3 193.0,81.3 C193.0,81.6 192.8,82.7 192.5,83.7 C191.9,86.3 191.3,89.6 191.0,92.8 C190.5,97.8 189.8,101.8 189.3,102.4 C188.5,103.5 187.1,103.8 181.6,103.8 C176.0,103.9 175.0,103.7 173.7,102.2 C173.0,101.3 172.7,97.2 173.3,94.5 C173.4,93.9 173.6,92.5 173.8,91.5 C174.3,88.9 175.2,85.1 175.7,83.9 C175.8,83.4 176.0,82.8 176.0,82.5 C176.0,82.2 176.2,81.3 176.5,80.4 C176.7,79.6 177.2,78.0 177.5,77.0 C178.6,73.4 179.2,71.4 180.2,68.5 C180.4,68.0 180.7,67.1 180.9,66.5 C181.1,65.9 181.6,64.4 182.0,63.2 C182.4,62.1 182.9,60.8 183.0,60.4 C183.1,60.0 183.4,59.2 183.6,58.8 C184.0,57.6 184.7,55.6 185.0,54.5 C185.1,54.0 185.4,53.3 185.6,52.9 C185.8,52.5 186.0,51.9 186.0,51.7 C186.0,51.4 186.2,50.7 186.5,50.2 C186.7,49.6 187.0,48.8 187.2,48.4 C187.3,48.0 187.6,47.2 187.8,46.8 C187.9,46.3 188.3,45.3 188.6,44.5 C188.8,43.7 189.3,42.6 189.5,42.1 C189.8,41.5 190.0,40.8 190.0,40.6 C190.0,40.3 190.2,39.7 190.5,39.1 C190.8,38.6 191.0,38.0 191.0,37.8 C191.0,37.6 191.2,37.1 191.5,36.6 C191.8,36.1 192.0,35.4 192.0,35.2 C192.0,34.9 192.2,34.3 192.5,33.8 C192.8,33.2 193.0,32.6 193.0,32.4 C193.0,32.3 193.2,31.7 193.5,31.1 C193.8,30.6 194.0,30.0 194.0,29.8 C194.0,29.6 194.2,29.1 194.5,28.6 C194.8,28.1 195.0,27.5 195.0,27.3 C195.0,27.1 195.2,26.6 195.5,26.1 C195.8,25.6 196.0,25.0 196.0,24.8 C196.0,24.6 196.2,24.1 196.5,23.6 C196.8,23.1 197.0,22.5 197.0,22.3 C197.0,22.0 197.3,21.4 198.5,18.6 C198.8,18.0 199.0,17.4 199.0,17.2 C199.0,17.0 199.2,16.5 199.5,16.1 C199.8,15.7 200.0,15.2 200.0,15.1 C200.0,14.9 200.5,13.8 201.0,12.7 C201.6,11.5 202.0,10.4 202.0,10.2 C202.0,9.6 203.6,7.2 204.6,6.4 C205.8,5.4 208.0,5.3 221.5,5.3 C232.6,5.2 232.1,5.2 233.4,6.7 C234.4,7.9 237.3,14.2 238.1,17.0 C238.2,17.3 238.5,17.8 238.7,18.1 C238.8,18.4 239.0,18.8 239.0,19.1 C239.0,19.4 239.2,19.9 239.3,20.3 C239.5,20.6 239.8,21.4 240.0,22.1 C240.1,22.8 240.4,23.5 240.5,23.6 C240.6,23.8 240.8,24.3 240.9,24.8 C241.0,25.2 241.3,26.1 241.5,26.7 C241.8,27.3 242.0,27.9 242.0,28.1 C242.0,28.4 242.2,29.2 242.5,30.0 C243.0,31.7 244.0,34.8 245.5,40.2 C245.8,41.1 246.2,42.7 246.5,43.6 C246.7,44.6 247.2,46.3 247.5,47.5 C247.8,48.7 248.2,50.4 248.5,51.2 C249.5,54.7 250.0,56.8 250.0,57.2 C250.0,57.5 250.2,58.1 250.4,58.6 C250.6,59.2 250.9,60.1 251.0,60.7 C251.2,62.0 251.8,64.3 252.5,66.8 C252.8,67.7 253.0,68.6 253.0,68.9 C253.0,69.2 253.2,70.1 253.5,70.9 C253.8,71.7 254.0,72.7 254.0,73.1 C254.0,73.5 254.1,74.0 254.2,74.2 C254.4,74.5 254.7,75.8 255.0,77.1 C255.3,78.5 255.6,80.1 255.7,80.6 C255.9,81.2 256.2,82.8 256.5,84.1 C256.8,85.5 257.2,87.3 257.4,88.1 C257.6,89.0 257.9,90.2 258.0,90.9 C258.1,91.6 258.4,92.8 258.6,93.6 C258.8,94.4 259.0,95.4 259.0,95.8 C259.0,96.1 259.2,97.0 259.4,97.7 C259.6,98.4 259.9,99.6 260.0,100.4 C260.3,102.2 260.8,105.3 261.5,108.5 C261.8,109.8 262.0,111.3 262.0,111.9 C262.0,112.5 262.2,113.8 262.4,114.8 C263.5,119.9 262.9,122.4 260.4,123.3 C259.2,123.8 250.6,124.2 248.8,123.8 Z M227.7,62.5 C229.5,62.2 231.6,62.0 232.2,62.0 C232.9,62.0 233.5,61.9 233.7,61.8 C234.1,61.5 234.0,59.0 233.4,56.1 C232.8,53.0 232.0,49.5 231.6,48.2 C231.4,47.6 231.2,46.7 231.1,46.2 C230.9,44.9 230.0,41.6 229.5,39.9 C229.2,39.0 229.0,38.1 229.0,37.8 C229.0,37.5 228.8,36.6 228.5,35.8 C228.3,35.0 228.0,33.9 227.8,33.4 C227.7,32.8 227.4,32.0 227.3,31.6 C227.1,31.2 226.8,30.0 226.5,29.0 C226.2,28.0 225.7,26.7 225.5,26.1 C225.2,25.6 225.0,25.0 225.0,24.9 C225.0,24.0 222.6,20.1 221.7,19.6 C220.7,19.0 215.1,18.7 214.3,19.2 C214.0,19.4 211.0,25.1 211.0,25.5 C211.0,25.7 210.6,26.7 210.0,27.9 C209.4,29.1 209.0,30.1 209.0,30.3 C209.0,30.4 208.8,30.9 208.5,31.4 C208.2,31.9 208.0,32.5 208.0,32.7 C208.0,32.9 207.8,33.4 207.5,33.9 C207.2,34.4 207.0,35.0 207.0,35.2 C207.0,35.4 206.8,35.9 206.5,36.4 C206.2,36.9 206.0,37.5 206.0,37.7 C206.0,37.9 205.8,38.4 205.5,38.9 C205.2,39.4 205.0,40.0 205.0,40.2 C205.0,40.4 204.8,40.9 204.5,41.4 C204.2,41.9 204.0,42.6 204.0,42.8 C204.0,43.1 203.8,43.7 203.5,44.2 C203.2,44.8 203.0,45.4 203.0,45.6 C203.0,45.7 202.8,46.3 202.5,46.9 C202.2,47.4 202.0,48.1 202.0,48.4 C202.0,48.6 201.8,49.3 201.5,49.9 C201.2,50.4 201.0,51.0 201.0,51.2 C201.0,51.5 200.8,52.4 200.5,53.2 C199.3,56.7 199.2,57.3 199.1,58.7 C198.8,61.6 200.0,62.6 203.6,63.0 C207.1,63.4 224.1,63.0 227.7,62.5 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1536.3,3)" d="M271.1,122.6 C270.2,122.0 270.4,118.6 271.7,115.1 C271.9,114.4 272.3,113.3 272.5,112.6 C273.6,109.4 274.2,107.7 274.5,107.1 C274.9,106.2 275.8,103.7 276.0,102.6 C276.1,102.1 276.4,101.3 276.6,100.9 C276.8,100.5 277.0,99.8 277.0,99.5 C277.0,99.1 277.2,98.4 277.4,97.9 C278.3,95.8 278.7,90.3 278.8,79.2 C278.9,73.3 279.2,64.3 279.4,59.1 C279.7,51.4 279.8,48.9 279.5,45.8 C279.1,39.5 278.7,19.4 279.0,13.4 C279.3,6.0 280.1,3.1 281.6,3.7 C281.9,3.8 285.5,3.9 289.6,3.9 L297.0,3.9 L298.0,4.9 C299.1,5.9 303.4,11.3 305.1,13.6 C305.7,14.4 306.6,15.6 307.1,16.4 C307.7,17.1 308.6,18.4 309.1,19.1 C309.7,19.9 310.3,20.7 310.5,21.0 C310.7,21.2 311.3,22.0 311.8,22.8 C312.3,23.5 313.4,25.0 314.1,26.0 C314.9,27.0 315.7,28.2 315.9,28.5 C316.2,28.9 317.0,30.0 317.8,31.0 C320.3,34.3 322.0,36.5 326.2,42.2 C327.4,43.8 327.2,43.6 330.5,47.9 C334.7,53.2 337.6,56.5 338.4,56.5 C339.0,56.5 339.1,52.4 338.9,29.3 C338.7,4.6 338.7,4.9 339.9,4.1 C341.2,3.3 350.8,3.0 352.7,3.7 C355.4,4.7 355.5,6.4 355.1,35.9 C355.0,46.1 355.0,58.6 355.2,71.5 C356.0,122.6 356.1,120.1 353.9,121.3 C352.0,122.4 348.9,122.9 345.4,122.5 C343.7,122.4 341.9,122.2 341.4,122.2 C338.6,122.3 337.7,117.1 338.5,106.1 C339.5,94.5 338.8,90.4 335.1,84.6 C334.7,83.9 334.1,83.0 333.9,82.5 C333.7,82.0 333.1,81.0 332.5,80.1 C332.0,79.3 331.3,78.3 331.1,77.8 C330.8,77.4 330.3,76.6 329.9,76.0 C329.5,75.4 329.0,74.7 328.9,74.5 C328.7,74.3 328.3,73.6 327.9,73.0 C327.5,72.4 326.9,71.4 326.5,70.8 C325.8,69.7 325.4,69.0 323.6,66.5 C320.4,61.8 319.7,60.7 319.4,60.5 C319.2,60.3 319.0,60.1 319.0,60.0 C319.0,59.9 318.3,58.8 317.4,57.6 C316.5,56.4 315.3,54.8 314.8,54.1 C314.3,53.3 313.2,51.9 312.5,50.9 C311.7,49.9 311.0,48.9 310.9,48.7 C310.7,48.5 310.3,47.9 309.8,47.3 C308.7,46.0 304.4,40.5 304.1,40.0 C304.0,39.7 303.3,38.9 302.5,38.0 C296.7,31.4 296.4,31.1 296.1,32.9 C295.9,34.1 296.2,59.7 296.5,64.9 C297.2,76.6 296.5,103.9 295.4,110.5 C295.2,111.6 295.0,112.9 295.0,113.2 C295.0,114.2 293.9,118.4 293.3,119.8 C292.2,122.3 290.2,122.8 279.5,122.9 C272.5,123.0 271.6,123.0 271.1,122.6 Z"/><path fill="#C90900" stroke="#C90900" stroke-width="9" stroke-linejoin="round" fill-rule="evenodd" transform="translate(1604.2,3)" d="M371.1,123.0 C367.6,122.6 366.2,121.2 367.1,118.9 C368.0,116.2 368.3,115.6 368.6,114.9 C369.7,112.4 370.0,111.7 370.0,111.4 C370.0,111.3 370.2,110.7 370.5,110.1 C370.8,109.6 371.0,109.0 371.0,108.8 C371.0,108.6 371.2,107.7 371.5,106.9 C372.0,105.1 372.8,101.2 373.4,97.2 C373.8,94.6 373.9,90.5 373.9,50.3 L374.0,6.2 L375.3,5.6 C375.9,5.3 376.8,5.0 377.2,5.0 C377.6,5.0 378.8,4.8 379.9,4.6 C382.5,4.1 400.5,3.8 405.5,4.2 C411.2,4.7 416.6,5.2 417.6,5.5 C418.2,5.6 419.3,5.8 420.1,5.9 C423.2,6.2 429.8,8.1 432.9,9.5 C433.5,9.8 434.1,10.0 434.2,10.0 C434.5,10.0 438.2,11.9 438.8,12.4 C439.0,12.5 439.7,13.0 440.5,13.5 C444.6,15.9 449.4,20.7 451.8,24.8 C453.4,27.6 455.0,30.8 455.0,31.2 C455.0,31.4 455.2,32.1 455.5,32.6 C455.8,33.2 456.0,33.8 456.0,34.1 C456.0,34.4 456.2,35.3 456.5,36.2 C457.9,41.1 458.5,52.5 457.6,58.8 C457.4,60.5 457.1,62.5 457.0,63.2 C456.7,65.2 455.6,69.7 454.6,72.8 C454.4,73.4 454.1,74.2 454.0,74.6 C453.9,75.0 453.6,75.7 453.4,76.2 C453.2,76.6 453.0,77.2 453.0,77.4 C453.0,77.6 452.6,78.7 452.0,79.9 C451.4,81.1 451.0,82.1 451.0,82.2 C451.0,82.5 449.0,86.3 447.2,89.4 C445.3,92.7 442.8,96.4 441.4,98.0 C441.2,98.2 440.6,99.0 440.0,99.9 C436.3,105.0 427.8,112.0 421.7,115.0 C421.2,115.3 420.7,115.6 420.6,115.7 C420.5,115.9 420.3,116.0 420.0,116.0 C419.7,116.0 419.1,116.2 418.7,116.5 C418.2,116.8 417.7,117.0 417.5,117.0 C417.4,117.0 416.9,117.2 416.6,117.5 C416.2,117.8 415.7,118.0 415.4,118.0 C415.1,118.0 414.5,118.2 414.1,118.5 C413.7,118.8 413.2,119.0 412.9,119.0 C412.6,119.0 411.8,119.2 411.1,119.5 C409.5,120.1 408.2,120.4 405.2,121.0 C401.0,121.9 400.1,122.0 391.8,122.7 C388.3,123.1 373.2,123.2 371.1,123.0 Z M400.0,104.4 C400.9,104.2 402.0,104.0 402.5,104.0 C404.1,104.0 408.5,102.5 411.9,100.8 C415.0,99.3 415.6,98.9 416.8,97.9 C417.5,97.4 418.0,97.0 418.1,97.0 C418.2,97.0 419.4,96.1 420.7,94.9 C426.7,89.7 430.2,85.0 434.4,76.8 C435.3,75.1 436.0,73.5 436.0,73.3 C436.0,73.1 436.2,72.7 436.4,72.3 C436.8,71.5 437.7,68.9 438.0,67.6 C438.1,67.1 438.4,66.3 438.6,65.9 C438.8,65.5 439.0,64.8 439.0,64.5 C439.0,64.1 439.2,63.3 439.4,62.8 C439.6,62.2 439.9,60.7 440.1,59.4 C440.4,58.2 440.6,56.6 440.7,56.0 C441.3,53.0 441.6,45.9 441.3,42.8 C440.5,34.7 436.5,29.0 428.8,25.1 C427.6,24.5 426.5,24.0 426.3,24.0 C426.2,24.0 425.5,23.8 424.9,23.5 C421.5,21.9 416.6,21.1 406.6,20.2 C402.1,19.9 393.7,19.9 392.4,20.4 C391.2,20.8 391.1,20.9 390.7,23.2 C390.6,24.0 390.4,25.1 390.2,25.8 C389.5,29.3 389.0,83.0 389.6,93.9 C390.1,102.7 390.3,103.6 391.8,104.3 C392.9,104.9 397.6,104.9 400.0,104.4 Z"/></svg></span>':'LOVE ANDAMAN'))}</span>
      </div>
      <div class="bt-hgrid${_bkV2CityTourOnly?' bt-hgrid-noboat':''}">
        <div>${_btProg}</div>
        <div>${_btBoatCard}</div>
        <div class="bt-col3">
          <div class="bt-pair">${_sh?_sh.modes:_btModes}${_btSearch}</div>
          ${/* §btVanCard · โหมดจัดรถ · Seat Lock ไม่เกี่ยวกับการจัดรถเลย และบรรทัด
                "ยังไม่จัดรถ" ของ Notice การ์ด VANS ก็มีอยู่แล้ว · สลับที่กันไปเลย
                การ์ด VANS ต้องสร้างหลังวนทริปเสร็จ จึงเว้นที่ไว้แล้วค่อยแทนตอนท้าย */''}
          ${vanMode ? '<!--BTVANCARD-->' : `<div class="bt-pair2">${_sh?(_sh.lock+_sh.ag):(_btLock+_btNotice)   /* §salesBoats · Agent ของฉัน อยู่ช่อง Notice */}</div>`}
        </div>
      </div>
    </div>`;

  // Road journeys are another programme group in the same scroll/table workspace.
  // Keep them out of the marine summaries and use trip IDs for dispatch (same-day returns).
  const transferGroups = typeof bookingV2TransferGroups==='function'
    ? bookingV2TransferGroups(date,{pierF,famF,routeF,hit:_btHit,sales:_sv}) : {};
  const transferRouteIds = Object.keys(transferGroups);
  const emptyMain = (routeIds.length === 0 && transferRouteIds.length === 0);

  let _prevFam = null;
  const _btVanParts = [];   /* §btVanCard · ชิ้นส่วนแถบรถของแต่ละทริป · เอาไปประกอบเป็นการ์ดบนหัว */
  /* §btDeploy · ทริปที่ยังไม่มีใบจอง · ชื่อทริปเคยอยู่ในแถบแรกของตาราง (§btBand) ซึ่งไม่ถูกวาดเมื่อไม่มีแถว
     เหลือแค่ข้อความ "ยังไม่มี booking" ลอย ๆ ไม่รู้ว่าของทริปไหน · ทำเป็นแถบบรรทัดเดียว: ชื่อ · เวลา · ท่า · เรือที่วางไว้ */
  const _btEmptyTrip = rid => {
    const rt=(typeof ROUTES!=='undefined'?ROUTES:[]).find(x=>x.id===rid)||{};
    const col=(bookingV2RouteFamily(rid)||{}).color||'#8b909c';
    const pr=rt.pier==='tublamu'?'Tub Lamu':rt.pier==='panwa'?'Visit Panwa':rt.pier==='ranong'?'Ranong':rt.pier==='rawai'?'Rawai':(rt.pier||'');
    const bts=bookingV2Tab2Boats(rid, date, []).map(b=>{ const bo=(typeof BOATS!=='undefined'?BOATS:[]).find(x=>x.id===b.id)||{};
      const cap=(typeof boatCapFor==='function')?boatCapFor(b.id,date):(+bo.cap||0);
      return '<span class="t2-depb">'+esc(b.name)+(cap?' <b>0/'+cap+'</b>':'')+'</span>'; }).join('');
    return '<div class="t2-nobk t2-dep" data-dep="'+esc(rid)+'" style="--c:'+col+'">'
      +'<span class="t2-depnm">'+esc(rt.name||rid)+'</span>'
      +'<span class="t2-depmt">'+esc((rt.times&&rt.times[0])||'')+(pr?' · '+esc(pr):'')+'</span>'
      +bts+'<span class="t2-depno">'+(bts?'วางเรือไว้แล้ว · ':'')+(_dayLoading?'กำลังโหลด booking…':'ยังไม่มี booking')+'</span></div>';
  };
  const trips = routeIds.concat(transferRouteIds.filter(rid=>!routeIds.includes(rid))).map(rid=>{
    const transferBlock=transferGroups[rid]?bookingV2TransferTripGroup(date,rid,transferGroups[rid],{vanMode,rcMode,agencyTh,zoneTh,compare:_rowCmp}):'';
    if(transferBlock&&!routeIds.includes(rid))return transferBlock;
    const grp = groups[rid] || [];
    const _rwFlex = (typeof laRouteFlex==='function') ? laRouteFlex(rid) : {on:false, joinMin:0};   /* §rawaiPier */
    // Per-boat color map for this route · shared by the row Boat chip + the summary cards (distinguish boats)
    const _baBoatsRoute = (typeof baBoatsForRoute==='function') ? baBoatsForRoute(date, rid) : [];
    const PAL_BOAT=[['#E6F1FB','#185FA5'],['#E1F5EE','#0F6E56'],['#EEEDFE','#534AB7'],['#FAEEDA','#854F0B'],['#FAECE7','#993C1D'],['#FBEAF0','#993556'],['#EAF3DE','#3B6D11']];
    const boatColor={}; _baBoatsRoute.forEach((x,ix)=>{ let _p=null; if(typeof getBoatColor==='function'){ const _c=getBoatColor(x.boatId); if(_c&&_c.text&&_c.text!=='#666') _p=[_c.bg,_c.fill||_c.text]; }   /* §boatFill */ boatColor[x.boatId]=_p||PAL_BOAT[ix%PAL_BOAT.length]; });   // §prefer editable boat identity colour
    // Van color map · distinct color per vehicle used on this route
    const _vanIdsRoute=[...new Set([].concat.apply([],grp.map(r=>{ const o=r.bk&&r.bk.ops; if(!o) return []; if(Array.isArray(o.vanSplits)&&o.vanSplits.length) return o.vanSplits.map(s=>s.vanId).filter(Boolean); return o.vanId?[o.vanId]:[]; })))];
    const vanColor={}; _vanIdsRoute.forEach(vid=>{ vanColor[vid]=vehChipPair(vid); });   /* §สีประจำรถ · เดิมเป็น PAL_BOAT[ix%N] = สีตามลำดับ */
    const route = ROUTES.find(x=>x.id===rid);
    const fam = bookingV2RouteFamily(rid);
    // Program-family section header · shown once per family group · + closed (not-running) variants in faint red
    const _fid = fam?.id || 'zzz';
    let _famHead = '';
    if(_fid !== _prevFam){
      const _famAllIds = routeIds.filter(x => (bookingV2RouteFamily(x)?.id||'zzz')===_fid);
      // ทริปที่มีแถวอยู่แต่ปิดวันนั้น ต้องนับเป็น not running ไม่งั้นหัว family โกหก (เคยขึ้น "1 running" ทั้งที่
      // ตัวที่ running คือ Similan ที่ปิดยาวทั้งมรสุม และถูกดึงขึ้นมาด้วย booking ที่ยกเลิกไปแล้ว)
      const _famShut  = _famAllIds.filter(x => !bookingV2IsRouteOpenOn(x, date));
      const _runCount = _famAllIds.length - _famShut.length;
      const _famVariants = (typeof ROUTES!=='undefined'?ROUTES:[]).filter(rr => (bookingV2RouteFamily(rr.id)?.id||'zzz')===_fid);
      const _closedV = _famVariants.filter(rr => !routeIds.includes(rr.id) && !bookingV2IsRouteOpenOn(rr.id, date) && (pierF==='all' || rr.pier===pierF));
      const _closedChips = _closedV.map(rr => `<span class="t2-closedchip">${esc(rr.name)}</span>`).join('');
      // ── Family boat grid · collapsible · grouped by running variant (boat → pax/cap + guide + special meals) ──
      const _famRunIds = routeIds.filter(x => (bookingV2RouteFamily(x)?.id||'zzz')===_fid);
      const _FPAL=[['#E6F1FB','#185FA5'],['#E1F5EE','#0F6E56'],['#EEEDFE','#534AB7'],['#FAEEDA','#854F0B'],['#FAECE7','#993C1D'],['#FBEAF0','#993556'],['#EAF3DE','#3B6D11']];
      const _fIni=s=>String(s||'?').replace(/[^A-Za-z0-9 ]/g,'').trim().slice(0,2).toUpperCase()||'?';
      let _famPax=0,_famBoatN=0; const _famLang={}; let _fVeg=0,_fVegan=0,_fHalal=0,_fAllerg=0; let _fLtJoin=0,_fLtChtr=0,_fPt=0;
      const _famAddLang=(tgt,gd,t)=>{ if(gd.english)tgt['EN']=(tgt['EN']||0)+t; if(gd.russian)tgt['RU']=(tgt['RU']||0)+t; if(gd.chinese)tgt['CN']=(tgt['CN']||0)+t; const _ol=(gd.otherLang||'').trim(); if(_ol)tgt[_ol]=(tgt[_ol]||0)+t; };
      const _variantSections = _famRunIds.map((rid2,_vi)=>{
        const _vacc=_FPAL[_vi%_FPAL.length];   // per-variant accent (header strip + name)
        const route2=ROUTES.find(x=>x.id===rid2);
        const grp2=(groups[rid2]||[]).filter(r=>!r.cxl);
        const baB=(typeof baBoatsForRoute==='function')?baBoatsForRoute(date,rid2):[];
        const ag={}; const _bOrder=[];
        baB.forEach((x,ix)=>{ ag[x.boatId]={tot:0,lang:{},veg:0,vegan:0,halal:0,allerg:0,ltJoin:0,ltChtr:0,pt:0,col:_FPAL[ix%_FPAL.length],boat:x.boat,charter:false}; _bOrder.push(x.boatId); });
        // charter boats on this variant → each chartered boat is its OWN row (whole boat), like a seat boat
        grp2.forEach(r=>{ if(!r.charter) return; const _cbid=r.charterBoatId||bkOpsRead(r.bk,date).boatId; if(_cbid && !ag[_cbid]){ const _cbo=(BOATS||[]).find(b=>b.id===_cbid)||{}; ag[_cbid]={tot:0,lang:{},veg:0,vegan:0,halal:0,allerg:0,ltJoin:0,ltChtr:0,pt:0,col:['#EFEAFB','#5B289A'],boat:_cbo,charter:true}; _bOrder.push(_cbid); } });
        let vPax=0,uTot=0;
        grp2.forEach(r=>{ const bid=r.charter?(r.charterBoatId||bkOpsRead(r.bk,date).boatId):bkOpsRead(r.bk,date).boatId; const t=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'); vPax+=t;
          const gd=r.bk.guides||{}; const mm=r.bk.specialMeals||{};
          const _af=(typeof bkB2CAddonTo==='function' && bkB2CAddonTo(r.bk))?{}:bookingV2AddOnFlags(r.bk, rid2, date);   // independent trip services
          const o=(bid&&ag[bid])?ag[bid]:null;
          const _exJoin=bookingV2LongtailExtraPax(r.bk.id, date);   // day-of "+ extra" longtail join (qty = people)
          const _exChtr=bookingV2LongtailCharterExtraBoats(r.bk.id, date);   // day-of "+ extra" private/charter longtail (qty = boats)
          const _lt=(_srv&&typeof window.laOpsByTripRow==='function'&&window.laOpsByTripRow(_srv,rid2,r))||{j:(_af.charter?0:(_af.join?t:0))+_exJoin, c:(_af.charter?(_af.charterQty||1):0)+_exChtr, p:_af.transfer?t:0};   /* §w7b · server row (lt_join_pax, lt_charter_boats, transfer_pax) */
          if(o){ o.tot+=t; _famAddLang(o.lang,gd,t); o.veg+=mm.veg||0;o.vegan+=mm.vegan||0;o.halal+=mm.halal||0; o.allerg+=(typeof bookingV2AllergyCount==='function')?bookingV2AllergyCount(mm):((mm.allergies||'').trim()?1:0);
            o.ltJoin+=_lt.j; o.ltChtr+=_lt.c; o.pt+=_lt.p; }
          else if(!bid){ uTot+=t; }
          _famAddLang(_famLang,gd,t); _fVeg+=mm.veg||0;_fVegan+=mm.vegan||0;_fHalal+=mm.halal||0; _fAllerg+=(typeof bookingV2AllergyCount==='function')?bookingV2AllergyCount(mm):((mm.allergies||'').trim()?1:0);
          _fLtJoin+=_lt.j; _fLtChtr+=_lt.c; _fPt+=_lt.p;   /* §w7b */
        });
        _famPax+=vPax; _famBoatN+=_bOrder.length;
        const dep2=route2?.times?.[0]||'';
        const rows=_bOrder.map(bid=>{ const o=ag[bid]; const cap=laCapOn(o.boat,date); const over=(cap-o.tot)<0; const bnm=(o.boat&&o.boat.name)||bid;
          const langCh=Object.keys(o.lang).map(code=>{ const lc=bookingV2LangColors(code); return `<span class="t2-dchip" style="background:${lc[0]};color:${lc[1]}">${esc(code)} ${o.lang[code]}</span>`; });
          const foodCh=[]; if(o.veg)foodCh.push(`<span class="t2-dchip" style="background:#EAF3DE;color:#3B6D11">${o.veg} veg</span>`); if(o.vegan)foodCh.push(`<span class="t2-dchip" style="background:#EAF3DE;color:#3B6D11">${o.vegan} vegan</span>`);   /* §gdVegan */ if(o.halal)foodCh.push(`<span class="t2-dchip" style="background:#E1F5EE;color:#0F6E56">${o.halal} halal</span>`); if(o.allerg)foodCh.push(`<span class="t2-dchip" style="background:#FCEBEB;color:#A32D2D">&#9888; ${o.allerg}</span>`);
          const addCh=[]; if(o.ltJoin)addCh.push(`<span class="t2-dchip" style="background:#E6F1FB;color:#1565A8">Longtail Join ${o.ltJoin} คน</span>`); if(o.ltChtr)addCh.push(`<span class="t2-dchip" style="background:#EFEAFB;color:#5B289A">Longtail เหมา ${o.ltChtr} ลำ</span>`); if(o.pt)addCh.push(`<span class="t2-dchip" style="background:#E1F5EE;color:#0F6E56">Transfer ${o.pt} คน</span>`);
          const chtrTag=o.charter?[`<span class="t2-dchip" style="background:#E7DEF8;color:#5B289A;font-weight:800">&#128676; เหมาลำ</span>`]:[];
          const ch=[].concat(chtrTag,langCh,foodCh,addCh);
          return `<div class="t2-vbrow${over?' t2-vbrow-over':''}"><div class="t2-vbtop"><span class="t2-mav" style="background:${over?'#C0392B':o.col[1]};flex:none">${_fIni(bnm)}</span><span class="t2-vbnm">${esc(bnm)}</span><span class="t2-vbcap"${over?' style="color:#A32D2D"':''}>${o.tot}/${cap}</span></div>${ch.length?`<div class="t2-vbchips">${ch.join('')}</div>`:''}</div>`;
        }).join('');
        const unRow=uTot>0?`<div class="t2-vbrow" style="background:#FFF9F0"><div class="t2-vbtop"><span class="t2-mav" style="background:#9A5B00;flex:none">&#9888;</span><span class="t2-vbnm" style="color:#9A5B00">ยังไม่ assign</span><span class="t2-vbcap" style="color:#9A5B00">${uTot}</span></div></div>`:'';
        const _pierLbl=route2?.pier?(' · '+(route2.pier==='tublamu'?'Tub Lamu':route2.pier==='panwa'?'Visit Panwa':esc(LA_PIER_NAME[route2.pier]||route2.pier))):'';
        return `<div class="t2-vcard"><div class="t2-vcard-hd" style="border-top-color:${_vacc[1]};background:${_vacc[0]}"><div class="t2-vcard-nm" style="color:${_vacc[1]}">${esc(route2?.name||rid2)}</div><div class="t2-vcard-sub"><span>${esc(dep2)}${_pierLbl}</span>${bookingV2IsRouteOpenOn(rid2,date)?`<span class="t2-vcard-px" style="color:${_vacc[1]}">${vPax} · ${_bOrder.length} เรือ</span>`:`<span class="t2-vcard-px" style="color:#A32D2D">not running</span>`}</div></div><div class="t2-vcard-body">${rows}${unRow}</div></div>`;
      }).join('');
      const _famGuide=Object.keys(_famLang).map(code=>{ const lc=bookingV2LangColors(code); return `<span class="t2-dchip" style="background:${lc[0]};color:${lc[1]}">${esc(code)} ${_famLang[code]}</span>`; });
      const _famFood=[]; if(_fVeg||_fVegan)_famFood.push(`<span class="t2-dchip" style="background:#EAF3DE;color:#3B6D11">${_fVeg+_fVegan} veg</span>`); if(_fHalal)_famFood.push(`<span class="t2-dchip" style="background:#E1F5EE;color:#0F6E56">${_fHalal} halal</span>`); if(_fAllerg)_famFood.push(`<span class="t2-dchip" style="background:#FCEBEB;color:#A32D2D">&#9888; ${_fAllerg}</span>`);
      const _famAdd=[]; if(_fLtJoin)_famAdd.push(`<span class="t2-dchip" style="background:#E6F1FB;color:#1565A8">Longtail Join ${_fLtJoin} คน</span>`); if(_fLtChtr)_famAdd.push(`<span class="t2-dchip" style="background:#EFEAFB;color:#5B289A">Longtail เหมา ${_fLtChtr} ลำ</span>`); if(_fPt)_famAdd.push(`<span class="t2-dchip" style="background:#E1F5EE;color:#0F6E56">Transfer ${_fPt} คน</span>`);
      const _famSum=[].concat(_famGuide,_famFood,_famAdd);
      // closed/off-season variants → muted "not running" cards (fill the grid for balanced layout)
      const _closedCards = _closedV.map(rr=>{ const _cd=rr.times?.[0]||''; const _cp=rr.pier?(' · '+(rr.pier==='tublamu'?'Tub Lamu':rr.pier==='panwa'?'Visit Panwa':esc(LA_PIER_NAME[rr.pier]||rr.pier))):'';
        return `<div class="t2-vcard t2-vcard-closed"><div class="t2-vcard-hd" style="border-top-color:#D98C82;background:#FCEBEB"><div class="t2-vcard-nm" style="color:#A32D2D">${esc(rr.name)}</div><div class="t2-vcard-sub"><span>${esc(_cd)}${_cp}</span><span class="t2-vcard-px" style="color:#A32D2D">not running</span></div></div><div class="t2-vcard-body"><div class="t2-vclosed-note">ไม่ออกวันนี้</div></div></div>`; }).join('');
      _famHead = `<details class="t2-famcard" style="border-left-color:${fam?.color||'#8b909c'}">`
        + `<summary class="t2-famcard-hd"><span class="t2-famnm">${esc(fam?.name||route?.name||'ไม่ทราบโปรแกรม')}</span><span class="t2-fampill t2-fampill-run">${_runCount} running</span>${(_closedV.length+_famShut.length)?`<span class="t2-fampill t2-fampill-closed">${_closedV.length+_famShut.length} not running</span>`:''}<span class="t2-fam-tot">รวม <b>${_famPax}</b> pax · ${_famBoatN} เรือ</span><span class="t2-famcaret">&#9662;</span></summary>`
        + `<div class="t2-fambody"><div class="t2-famvgrid">${_variantSections}${_closedCards}</div>${_famSum.length?`<div class="t2-boatsum"><span class="t2-boatsum-lbl">รวมทั้ง family</span>${_famSum.join('')}</div>`:''}</div>`
        + `</details>`;
    }
    _prevFam = _fid;
    const famColor = fam?.color || '#8b909c';
    const dep = route?.times?.[0] || (grp.find(r=>r.pickupTime)?.pickupTime) || '';
    const boats = bookingV2Tab2Boats(rid, date, grp.filter(r=>r.charterBoatId).map(r=>r.charterBoatId));
    const wxClosed = (typeof bookingV2IsWeatherClosed==='function' && bookingV2IsWeatherClosed(rid, date));
    // §notRunning (2026-07-29) · route ที่ "ปิด" ตามตารางเปิด-ปิด แต่ยังมีแถวอยู่ในวันนี้
    //   เดิมการ์ดทริปขึ้นมาเหมือนทริปเปิดปกติทุกอย่าง (มีปุ่ม + Assign boat · นับเป็น running) เพราะ routeIds
    //   สร้างจาก Object.keys(groups) ตรงๆ ซึ่งรวม booking ที่ยกเลิกแล้วด้วย — ใบที่ยกเลิกใบเดียวก็ดึงทริป
    //   ที่ปิดทั้งฤดูกาลขึ้นมาได้ (Similan · 30 ก.ค. 2026) ที่นี่ไม่ได้ซ่อนทริป แต่ติดป้ายให้เห็นทันทีว่าไม่ออก
    const _dayS   = (typeof getDayStatus==='function' && route) ? getDayStatus(route, date) : null;
    const _notRun = !!(_dayS && _dayS.type !== 'open');
    const _notRunWhy = !_notRun ? '' :
      (_dayS.source === 'override'       ? 'ปิดเฉพาะวันนี้ (ตั้ง override ไว้)'
     : _dayS.source === 'outside-season' ? 'อยู่นอกทุกช่วง season ที่ตั้งไว้ — น่าจะยังไม่ได้ตั้ง season ของปีนี้'
     :                                     'ปิดตามฤดูกาล (season)');
    const _notRunLive = grp.filter(r=>!r.cxl).length;
    const COLN = (18 - (vanMode?4:0)) + (vanMode?1:0) + (rcMode?1:0) + (wxClosed?1:0);   // vanMode hides add-on/pay/total/voucher (−4) + adds van (+1)
    const _wxc = wxClosed && typeof bookingV2WeatherCountsFor==='function' ? bookingV2WeatherCountsFor(rid, date) : null;

    // pax + prep aggregates
    let ad=0,chd=0,inf=0,foc=0, veg=0,vegan=0,halal=0, lug=0, allerg=0;
    let ltJoinPax=0, ltCharterBoats=0, ptPax=0;   // add-on prep aggregates (longtail join heads · charter boats · transfer heads)
    const langCnt = {};   // guide language → pax count needing it
    grp.forEach(r=>{
      if(r.cxl) return;   // cancelled bookings don't count toward trip pax / prep
      ad+=P(r.pax,'ad'); chd+=P(r.pax,'chd'); inf+=P(r.pax,'inf'); foc+=P(r.pax,'foc');
      const sm=r.bk.specialMeals||{}; veg+=sm.veg||0; vegan+=sm.vegan||0; halal+=sm.halal||0;
      allerg+=(typeof bookingV2AllergyCount==='function')?bookingV2AllergyCount(sm):((sm.allergies||'').trim()?1:0);
      lug += r.bk.largeLuggage||0;
      const g=r.bk.guides||{};
      const _rp = P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
      if(g.english) langCnt['EN']=(langCnt['EN']||0)+_rp;
      if(g.russian) langCnt['RU']=(langCnt['RU']||0)+_rp;
      if(g.chinese) langCnt['CN']=(langCnt['CN']||0)+_rp;
      const _ol=(g.otherLang||'').trim(); if(_ol) langCnt[esc(_ol)]=(langCnt[esc(_ol)]||0)+_rp;
      // ── add-on prep counts (shared detection · see bookingV2AddOnFlags) ──
      const _af=(typeof bkB2CAddonTo==='function' && bkB2CAddonTo(r.bk))?{}:bookingV2AddOnFlags(r.bk, r.routeId, date);   /* §b2cAddon */
      const _sl=(_srv&&typeof window.laOpsByTripRow==='function')?window.laOpsByTripRow(_srv,r.routeId,r):null;   /* §w7b · server row: join heads, charter boats, transfer heads */
      if(_sl){ ltJoinPax+=_sl.j; ltCharterBoats+=_sl.c; ptPax+=_sl.p; } else {
      if(_af.charter) ltCharterBoats += (_af.charterQty||1);          // charter = whole boat · count boats (× qty)
      else if(_af.join) ltJoinPax+=_rp;          // join = per-head · count heads riding the longtail
      if(_af.transfer) ptPax+=_rp;
      ltJoinPax += bookingV2LongtailExtraPax(r.bk.id, date);   // + day-of longtail join sold via "+ extra"
      ltCharterBoats += bookingV2LongtailCharterExtraBoats(r.bk.id, date);   // + day-of private/charter longtail (boats)
      }
    });
    const recv = ad+chd+inf+foc;
    // Seat vs Charter split (per pax-type) + remaining sellable seats (for the trip-header summary)
    let _sAd=0,_sChd=0,_sInf=0,_sFoc=0, _cAd=0,_cChd=0,_cInf=0,_cFoc=0;
    grp.forEach(r=>{ if(r.cxl) return; const a=P(r.pax,'ad'),c=P(r.pax,'chd'),i=P(r.pax,'inf'),f=P(r.pax,'foc'); if(r.charter){_cAd+=a;_cChd+=c;_cInf+=i;_cFoc+=f;} else {_sAd+=a;_sChd+=c;_sInf+=i;_sFoc+=f;} });
    const _seatPax=_sAd+_sChd+_sInf+_sFoc, _chtrPax=_cAd+_cChd+_cInf+_cFoc;
    // Charter detail strip (trip header) — which boat is chartered, pax/cap, agency, lead
    // §boatSplit · ใบที่แยกลง N ลำ ต้องได้ N ชิป · ยอดเป็นของลำนั้น ไม่ใช่ยอดทั้งใบ
    const _chtrItems = [];
    grp.filter(r=>r.charter && !r.cxl).forEach(r=>{ const bk=r.bk;
      const ag=(bk.agentId?(((typeof SB_AGENTS!=='undefined'?SB_AGENTS:[]).find(a=>a.id===bk.agentId)||{}).name||''):'')||bk.agentName||bk.channel||'';
      const lead=bk.leadPax||''; const ltime=(r.t&&r.t.pickupTime)||bk.pickupTime||'';
      const push=(bid,px,nOf)=>{ const bo=bid?((BOATS||[]).find(b=>b.id===bid)||{}):{};
        _chtrItems.push({bn:bo.name||(bid||''), cap:laCapOn(bo,date), px:px, ag, lead, ltime, bid, nOf:nOf||''}); };
      const sp=(typeof bkBoatSplits==='function')?bkBoatSplits(bk,date):null;
      if(sp) sp.forEach((x,i)=>push(x.boatId||'', bkPaxSum(bkSplitPax(x)), (i+1)+'/'+sp.length));
      else push(r.charterBoatId||bkOpsRead(bk,date).boatId||'', (typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(r.pax||{}):0, '');
    });
    /* §btChBand · แถบเรือลอยเหนือตารางถูกยุบเข้าแถบ CHARTER ในตารางแล้ว · ดู _zband */
    const _al=(typeof getAllotment==='function')?getAllotment(rid,date):null;
    // Availability = seats on the OPEN boats that are NOT taken by a charter − SEAT bookings − locks.
    //   · charter pax are NOT counted (a chartered boat is removed whole from the pool, via the booking's charterBoatId — no need to wait for Boat-Op flagging)
    const _openBoats=(typeof baBoatsForRoute==='function')?baBoatsForRoute(date,rid):[];
    // §boatSplit · อ่านจาก bkBoatIdsOn — ครอบคลุมทั้งใบที่แยกลำ และใบที่ไม่ได้ระบุ charterBoatId ตอนจอง
    const _chtrBoatSet=new Set();
    grp.filter(r=>r.charter && !r.cxl).forEach(r=>{
      const ids=(typeof bkBoatIdsOn==='function')?bkBoatIdsOn(r.bk,date):[];
      (ids.length?ids:[r.charterBoatId]).forEach(id=>{ if(id) _chtrBoatSet.add(id); });
    });
    const _seatCap=_openBoats.filter(x=>!_chtrBoatSet.has(x.boatId)).reduce((s,x)=>s+((x.boat&&(laCapOn(x.boat,date)||x.boat.licensePax))||0),0);
    const _lockedSeats=(_al&&_al.lockedSeats)||0;
    const _seatLeft=_openBoats.length?Math.max(0, _seatCap - _seatPax - _lockedSeats):null;
    const _bdStr=(a,c,i,f)=>`(${a}+${c}+${i}+${f}FOC)`;
    const boatChip = boats.length
      ? boats.map(b=>`<span class="t2-boatchip"><span class="t2-bav" style="background:${famColor}">${esc(b.name).slice(0,2).toUpperCase()}</span>${esc(b.name)}</span>`).join('')
      : (_notRun ? `<span class="t2-assign-off" title="${esc(_notRunWhy)}">ไม่ออกวันนี้</span>`
                 : `<button class="t2-assign" onclick="event.stopPropagation();alert('Assign boat to this trip (open Boat Operation)')">+ Assign boat</button>`);
    // Prep grouped by category · Guide together · Food + allergy together · Bags separate
    const _guideChips = Object.keys(langCnt).map(code=>{ const lc=bookingV2LangColors(code); return `<span class="t2-prep" style="background:${lc[0]};color:${lc[1]}">${code} · ${langCnt[code]}</span>`; });
    const _foodChips = [];
    if(veg||vegan) _foodChips.push(`<span class="t2-prep" style="background:#EAF3DE;color:#3B6D11">${veg} veg${vegan?` · ${vegan} vegan`:''}</span>`);
    if(halal) _foodChips.push(`<span class="t2-prep" style="background:#E1F5EE;color:#0F6E56">${halal} halal</span>`);
    if(allerg) _foodChips.push(`<span class="t2-prep" style="background:#FCEBEB;color:#A32D2D">&#9888; ${allerg} allergy</span>`);
    const _bagChips = [];
    if(lug) _bagChips.push(`<span class="t2-prep" style="background:#FAEEDA;color:#854F0B">${lug} large bag</span>`);
    const _prepGroup = (label, chips) => chips.length ? `<span class="t2-prepgrp"><span class="t2-prepcat">${label}</span>${chips.join('')}</span>` : '';
    const prepGroups = [
      _prepGroup('Guide', _guideChips),
      _prepGroup('Food', _foodChips),
      _prepGroup('Bags', _bagChips),
    ].filter(Boolean);
    // Add-on prep summary chips (trip header) — how many longtails / transfers to arrange
    const _addonSum = [];
    if(ltJoinPax)      _addonSum.push(`<span class="t2-aochip t2-aochip-join">Longtail Join · <b>${ltJoinPax}</b> คน</span>`);
    if(ltCharterBoats) _addonSum.push(`<span class="t2-aochip t2-aochip-chtr">Longtail เหมา · <b>${ltCharterBoats}</b> ลำ</span>`);
    if(ptPax)          _addonSum.push(`<span class="t2-aochip t2-aochip-tr">Transfer · <b>${ptPax}</b> คน</span>`);
    const addonBar = _addonSum.length ? `<div class="t2-addonbar"><span class="t2-addonbar-lbl">Add-ons</span>${_addonSum.join('')}</div>` : '';
    // Return-trip alert — bookings that drop off at a DIFFERENT place than pickup but have no return van arranged yet
    const _retAlertN = grp.filter(r=>!r.cxl && (typeof bookingV2RetInfo==='function') && bookingV2RetInfo(r.bk,date).alert).length;
    const retAlertBar = _retAlertN ? `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 16px 8px 21px;background:#FCEDED;border-top:1px solid #F3C5C5"><span style="font-size:10px;font-weight:700;color:#C0392B;text-transform:uppercase;letter-spacing:.05em">&#9888; ส่งกลับคนละที่</span><span style="font-size:12px;background:#FBE3E1;color:#C0392B;font-weight:700;border-radius:8px;padding:3px 10px">${_retAlertN} booking ยังไม่จัดรถกลับ</span><span style="font-size:11px;color:#9A5B00">เลือกรถกลับในโหมด Van Assign (ช่อง ↩ รถกลับ)</span></div>` : '';

    // zone subgroups · CHARTER (เหมาลำ) bookings get their own pseudo-zone '__CHARTER__' rendered FIRST
    //   (full manifest table · boat-assign + all columns work the same · header restyled as a Charter card)
    const zg = {};
    // Charter (เหมาลำ) → own pseudo-zone card (all modes · shown at top). Van grouping for charter uses the
    // '__CHARTER__' namespace consistently (see _bkV2InZone / heal), so picking a van works here too.
    grp.forEach(r=>{
      // Display self-arrival separately from bookings waiting for pickup. The
      // server's priced trip zone can still be KL/PK after a pickup-only edit.
      // Keep deliberate return-only groups together; never rewrite the trip.
      const o=bkOpsRead(r.bk,date)||{};
      const hasGroup=+o.vanGroup>0 || (o.vanSplits||[]).some(s=>+s.vanGroup>0);
      const zk=(r.charter && !r.cxl)?'__CHARTER__':
        (r.bk.pickupSelf && !hasGroup ? 'NoTransfer' : r.zone);
      (zg[zk]=zg[zk]||[]).push(r);
    });
    const _zord=z=> z==='__CHARTER__'? -100 : z==='__NOZONE__' ? -50 : bookingV2ZoneOrder(z);   /* §noPickZone */
    const zones = Object.keys(zg).sort((a,b)=>_zord(a)-_zord(b));
    /* ══ §splitOwn (2026-10-13) · แถวแยกที่เดินทางมาเอง ย้ายไปอยู่โซน Own transportation ══
       ที่มา · owner: บุคกิ้งเดียวแยกรับ · กลุ่มขึ้นรถที่ Khao Lak อีกคน (ไกด์) มาเองที่ท่า
       "ตอนแสดงผล เดินทางเองควรอยู่ที่ Own Transportation และมีป้ายว่าเป็นบุคกิ้งเดียวกันไหม"
       ของเดิมโซนผูกกับบุคกิ้ง แถวแยกทุกแถวจึงอยู่โซนของบุคกิ้งแม่ ไปปนกับคนที่รอจัดรถ
       ตอนนี้แถวแยก (ไม่ใช่จุดหลัก) ที่จุดรับเป็นโซนมาเอง ไปขึ้นที่โซน Own transportation
       ทั้งสองฝั่งมีชิป 🔗 บอกว่าบุคกิ้งเดียวกัน กดแล้วเลื่อนไปแถวอีกฝั่ง
       แสดงผลอย่างเดียว · ไม่แก้ใบจอง ไม่แก้ vanSplits                                   */
    const _ownZ = zones.find(z=>z==='NoTransfer'||z==='NT') || 'NoTransfer';
    const _spSelf = bookingV2SplitIsSelf;
    const _ownMoved = [];
    if(!boatMode || vanMode) grp.forEach(r=>{
      if(r.cxl || r.charter || r.bk.pickupSelf || r.zone==='NoTransfer' || r.zone==='NT') return;
      const _o=bkOpsRead(r.bk,date);
      if(!vanMode && Array.isArray(_o.boatSplits) && _o.boatSplits.length>1) return;   // Boat rows stay together; Van mode follows pickup parts.
      const _sp=_o.vanSplits; if(!Array.isArray(_sp) || _sp.length<2) return;
      if(_sp.some(_spSelf)) _ownMoved.push(r); });
    if(_ownMoved.length && zones.indexOf(_ownZ)<0){ zones.push(_ownZ); zones.sort((a,b)=>_zord(a)-_zord(b)); }
    // When this trip is split across 2+ boats, color-code each row by its assigned boat (left accent + faint tint)
    const _routeBoatIds = [...new Set(grp.filter(r=>!r.cxl && bkOpsRead(r.bk,date).boatId).map(r=>bkOpsRead(r.bk,date).boatId))];   /* §per-trip ops · เดิมอ่านเรือของวันแรกเสมอ */
    const _multiBoat = _routeBoatIds.length >= 2;

    const zoneBlocks = zones.map(z=>{
      const list = (zg[z]||[]).filter(r=>!r.cxl);   // active only · cancelled go to their own block below
      const _inRows = (z===_ownZ) ? _ownMoved : [];   // §splitOwn · บุคกิ้งจากโซนอื่นที่มีแถวมาเอง
      if(!list.length && !_inRows.length) return '';
      /* §splitOwn · ยอดคนของโซน · ย้ายคนที่มาเองออกจากโซนแม่ แล้วนับเข้าโซน Own transportation */
      const _spOwnPax = r => { const _sp=bkOpsRead(r.bk,date).vanSplits||[]; return _sp.filter(_spSelf).reduce((t,s)=>t+bkPaxSum(bkSplitPax(s)),0); };
      const zpax = list.reduce((s,r)=> s + (P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc')) - (_ownMoved.indexOf(r)>=0?_spOwnPax(r):0), 0)
        + _inRows.reduce((s,r)=>s+_spOwnPax(r),0);
      const _zbkN = list.length + _inRows.length;
      // ── Van grouping: cluster rows by bk.ops.vanGroup · ungrouped last · color per group ──
      //    shown in Van-Assign mode (editable) AND in the normal manifest (read-only · soft pastel)
      const _rowTime=r=>((bkOpsRead(r.bk,date).pickupTimeFinal||r.pickupTime||r.bk.pickupTime||'').trim());
      /* §zoneRoad · no column sort picked → rows not in a van yet follow the road to the pier (area, hotel, time) */
      const _roadCmp=bookingV2AreaCmpFor(list.concat(_inRows),((typeof getRoute==='function'&&getRoute(rid))||{}).pier||'',_rowTime);
      list.sort(sortCol ? _rowCmp : _roadCmp);
      const _pHead=r=>(P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'));
      // Allocations · a split booking (bk.ops.vanSplits) becomes multiple alloc rows (van mode) · each can join a different group/van
      // Split a booking into one allocation row per van-split. Van Assign mode splits ALL splits; the
      // normal/read-only manifest also splits AUTO alt-pickup bookings (altSplitAuto) so รับหลายจุด shows
      // as a row per pickup point (same booking) — but NOT in Boat Assign mode (boat is per booking).
      /* §chOwn (2026-11-01) · "อันนี้เป็นเดินทางเอง ทำไมเตือนให้จัดรถ" · ใบเหมาลำทุกใบอยู่โซน CHARTER
         ไม่ว่าจะมีรถรับหรือไม่ · พอในโซนมีกรุ๊ปรถแล้ว ใบที่ตั้ง No Transfer ถูกนับเป็น "ยังไม่จัดรถ" ไปด้วย
         อ่านโซนจริงของทริป (bookingV2EffZone) · NoTransfer / NT = มาเองที่ท่า · ไม่ใช่งานรถ */
      /* §ovnBackBlk (2026-11-06) · owner: "พอ 7/11 บุคกิ้งควรไปอยู่ล่าง เป็นรับกลับจากเกาะ"
         ขากลับค้างคืน (trip.ovnLeg) ไม่มีรถไปรับ มีแต่รถไปส่ง · เดิมปนอยู่กับใบรับเช้าของโซนเดียวกัน (และลอยขึ้นบนในการ์ดแดง "ยังไม่จัดรถ")
         ตอนนี้ · ยังไม่จัดรถ → ไปอยู่ท้ายโซน ใต้หัวม่วง "รับกลับจากเกาะ (OVN)" · จัดรถแล้ว → อยู่กับคันนั้นตามปกติ · แสดงผลอย่างเดียว ไม่แก้ใบจอง */
      const _ovnBackRow=r=>{ try{ return !r.charter && !!(r.t && r.t.ovnLeg); }catch(_){ return false; } };
      const _bkOwnRow=r=>{ try{ if(r.bk.pickupSelf) return true; const z=r.charter ? ((typeof bookingV2EffZone==='function' && r.t) ? bookingV2EffZone(r.bk,r.t) : ((r.t&&r.t.zone)||r.bk.pickupZone||'')) : r.zone; return z==='NoTransfer'||z==='NT'; }catch(_){ return false; } };
      const _allocsOf=r=>{ const b=r.bk; const _o=bkOpsRead(b,date);
        /* §split rows · เดิมกางแถวเฉพาะโหมด Van หรือ split ที่มาจาก "รับหลายจุด" — split จาก "แยกคน"
           ถูกยุบเป็นแถวเดียวในหน้าปกติ คนอ่านเลยไม่เห็นว่าใครขึ้นคันไหน · ตอนนี้กางทุกแถว ยกเว้นโหมด Boat
           (เรือผูกกับบุ๊กกิ้งทั้งก้อน ไม่ได้ผูกกับ split → กางแล้วจะซ้ำเปล่าๆ) */
        /* Boat/normal views show one row per boat. Van mode must show the saved pickup parts instead:
           a boat split is not a van part, and its # key cannot select an @ pickup part for grouping.
           Voucher 76740: four saved pickup parts were hidden behind two boat rows after every split. */
        const _bsp = (Array.isArray(_o.boatSplits) && _o.boatSplits.length>1) ? _o.boatSplits : null;
        if(_bsp && !vanMode){ const _g0=+_o.vanGroup||0, _s0=+_o.vanSeq||0;
          return _bsp.map((sp,i)=>({r,idx:i,head:bkPaxSum(bkSplitPax(sp)),bd:bkSplitPax(sp),g:_g0,seq:_s0,vanId:_o.vanId||null,
            key:b.id+'#'+i,split:true,first:i===0,boatId:sp.boatId||null,bsplit:true,bsN:_bsp.length})); }
        /* §spOwnFlag (2026-12-17) · owner: "อันนี้เป็น เดินทางเอง ทำไมขึ้นให้จัดรถ" (BK-26100122-7VGF · FOC 2 คนมาเองที่ Tub Lamu)
           แถวแยกที่จุดรับเป็นโซนมาเอง (bookingV2SplitIsSelf) ย้ายไป Own transportation แล้ว แต่ไม่ได้ติดป้าย own
           → การ์ดแดง "ยังไม่จัดรถ" นับคนนั้น · ถ้าแถวนั้นเคยถูกจับเข้ากลุ่มรถ ก็ขึ้นกลุ่ม "ยังไม่เลือกรถ" ในโซนมาเอง
           ตอนนี้ · แถวแยกมาเอง = own (ไม่นับว่ายังไม่จัดรถ) · นอกโหมด Van ไม่แสดงกลุ่มรถของแถวนั้น · ในโหมด Van ยังเห็นกลุ่มเพื่อเอาออกได้
           ตรงกับ backend needsVan() ที่ไม่นับแถวแยกมาเองในยอดยังไม่จัดรถอยู่แล้ว · แสดงผลอย่างเดียว ไม่แก้ใบจอง */
        const _spSelfOk=s=>(typeof bookingV2SplitIsSelf==='function') && bookingV2SplitIsSelf(s);
        if((!boatMode || vanMode) && Array.isArray(_o.vanSplits) && _o.vanSplits.length){   /* §vanBoatBoth */ return _o.vanSplits.map((s,i)=>({r,idx:i,head:+s.pax||0,bd:bkSplitPax(s),g:((!vanMode && _spSelfOk(s))?0:(+s.vanGroup||0)),own:_spSelfOk(s),seq:+s.vanSeq||0,vanId:s.vanId||null,key:b.id+'@'+i,split:true,first:i===0,pick:{areaId:s.pickAreaId||'',hotel:s.pickHotel||'',zone:s.pickZone||'',who:s.altWho||'',main:!!s.main,dropHotel:s.dropHotel||'',dropAreaId:s.dropAreaId||'',dropZone:s.dropZone||''}}));   /* §sbOwnDrop · พกจุดส่งของแถวแยกมาด้วย (รอบแรกลืม → ช่อง Send back ยังขึ้นจุดส่งของทั้งใบ) */ } const _hasSp = Array.isArray(_o.vanSplits) && _o.vanSplits.length;
        const g  = _hasSp ? (+_o.vanSplits[0].vanGroup||0) : (+_o.vanGroup||0);
        const sq = _hasSp ? (+_o.vanSplits[0].vanSeq||0)   : (+_o.vanSeq||0);
        return [{r,idx:-1,head:_pHead(r),g,seq:sq,vanId:_o.vanId||null,key:b.id,split:false,first:true,own:(!_hasSp && _bkOwnRow(r)),ovnBack:_ovnBackRow(r),gone:(!g && !_hasSp && _btGone(b,_pHead(r)))}]; };   /* §nsGone */
      let alist=[]; list.forEach(r=>{ _allocsOf(r).forEach(a=>{
        if(r.bk.pickupSelf) a.own=true;
        alist.push(a);
      }); });
      /* §splitOwn · แถวมาเองออกจากโซนแม่ · โซน Own transportation รับแถวเหล่านั้นเข้ามา */
      const _spOf = a => (a.split && !a.bsplit && a.idx>=0) ? ((bkOpsRead(a.r.bk,date).vanSplits||[])[a.idx]||null) : null;
      const _spGoTo = (r, want) => { const _sp=bkOpsRead(r.bk,date).vanSplits||[]; const i=_sp.findIndex(s=>want?_spSelf(s):!_spSelf(s)); return i<0?'':(r.bk.id+'@'+i); };
      if(_ownMoved.length){
        alist=alist.filter(a=>!(_ownMoved.indexOf(a.r)>=0 && _spSelf(_spOf(a))));
        alist.forEach(a=>{ if(_ownMoved.indexOf(a.r)>=0 && a.first){ const _n=_spOwnPax(a.r);
          a.spOwn={ out:true, n:_n, go:_spGoTo(a.r,true), zl:bookingV2ZoneLabel(_ownZ) }; } });
        _inRows.forEach(r=>{ const _src=bookingV2ZoneLabel(r.zone);
          const _rest=(P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'))-_spOwnPax(r);
          _allocsOf(r).forEach(a=>{ if(_spSelf(_spOf(a))){ a.spOwn={ out:false, n:_rest, go:_spGoTo(r,false), zl:_src }; alist.push(a); } }); });
      }
      const _rowG=r=>{ const b=r.bk; const _o=bkOpsRead(b,date); if(Array.isArray(_o.vanSplits)&&_o.vanSplits.length) return +_o.vanSplits[0].vanGroup||0; return +_o.vanGroup||0; };
      const _anyGroup = alist.some(a=>a.g>0);
      const _grouped = vanMode || _anyGroup;
      const _hasGroups = alist.some(a=>a.g>0);   // at least one van group exists → frame + float un-assigned rows to top
      // ── Boat Assign mode: cluster rows by their assigned boat (like Van Assign clusters by group) ──
      //    so the same-boat rows stick together + un-assigned rows float to the TOP (= what's left to assign)
      const _boatCluster = boatMode && !vanMode;
      const _boatId=a=>(a.boatId||bkOpsRead(a.r.bk, date).boatId||'');   // per-day boat · §boatSplit อ่านจาก alloc ก่อน
      const _boatIdx=bid=>{ if(!bid) return -1; const arr=(typeof BOATS!=='undefined'&&BOATS)||[]; const i=arr.findIndex(x=>x.id===bid); return i<0?999:i; };
      /* ══ §grpDrag · อันดับกรุ๊ปตามที่คนลากไว้ ═══════════════════════════
         ลำดับที่บันทึกไว้มาก่อน · กรุ๊ปที่ไม่อยู่ในลำดับ (เพิ่งสร้าง หรือเพิ่งย้ายคนเข้ามา)
         ต่อท้ายตามเลขกรุ๊ป · ไม่ใช่แทรกมั่วหรือหล่นหาย                        */
      const _gOrd=(typeof bookingV2GrpOrderGet==='function')?bookingV2GrpOrderGet(date, rid, z):[];
      const _gKey=g=>{ if(!(g>0)) return -1;
        const i=_gOrd.indexOf(g); return i>=0 ? i : (1e6 + g); };
      if(_boatCluster){
        alist.sort((x,y)=>{ const bx=_boatId(x), by=_boatId(y); const ua=bx?0:-1, ub=by?0:-1; if(ua!==ub) return ua-ub; const ka=_boatIdx(bx), kb=_boatIdx(by); if(ka!==kb) return ka-kb; if(!bx && !sortCol) return _roadCmp(x.r,y.r); /* §zoneRoad */ const ta=_rowTime(x.r)||'~~', tb=_rowTime(y.r)||'~~'; return ta<tb?-1:ta>tb?1:0; });
      }
      // ungrouped (g=0) → sort key -1 so newly-added / not-yet-assigned bookings pop to the TOP (was: last)
      else if(_grouped){ alist.sort((x,y)=>{ const ka=(x.ovnBack&&!x.g)?5e6:((x.gone&&!x.g)?4e6:_gKey(x.g)), kb=(y.ovnBack&&!y.g)?5e6:((y.gone&&!y.g)?4e6:_gKey(y.g));   /* §nsGone · ใบที่ไม่มาครบ ลงท้ายโซน */ if(ka!==kb) return ka-kb;   /* §ovnBackBlk */
        // manual pickup-seq matters ONLY within a real group (g>0) · a stale vanSeq left on an ungrouped row must NOT freeze its order
        if(ka>0){ const sa=x.seq||0, sb=y.seq||0; if(sa||sb){ const da=sa||9999, db=sb||9999; if(da!==db) return da-db; } }
        // tiebreak: honor an active column Sort (Agency/Zone) if the user clicked one, else by pickup time
        if(sortCol){ const c=_rowCmp(x.r,y.r); if(c) return c; }
        else if(!(x.g>0)) return _roadCmp(x.r,y.r);   /* §zoneRoad */
        const ta=_rowTime(x.r)||'~~', tb=_rowTime(y.r)||'~~'; return ta<tb?-1:ta>tb?1:0; }); }
      if(!_boatCluster && !_grouped){ const _ob=alist.filter(a=>a.ovnBack); if(_ob.length && _ob.length<alist.length) alist=alist.filter(a=>!a.ovnBack).concat(_ob); }   /* §ovnBackBlk */
      /* §b2cAddon · แถวใบ B2C ที่เป็นบริการเสริมของใบเอเจนต์ ต่อท้ายแถวของใบนั้นทันที
         เฉพาะเมื่ออยู่ในโซนนี้และกลุ่มรถเดียวกัน · โหมดจัดเรือเรียงตามลำ ไม่ยุ่ง */
      if(!_boatCluster && typeof bkB2CAddonTo==='function'){
        const _tOf=a=>{ const L=bkB2CAddonTo(a.r.bk); return L ? L.bk.id : ''; };
        const _mv=alist.filter(a=>{ const t=_tOf(a); return t && alist.some(b=>b!==a && b.r.bk.id===t && b.g===a.g); });
        if(_mv.length){
          alist=alist.filter(a=>_mv.indexOf(a)<0);
          _mv.forEach(a=>{ const t=_tOf(a); let i=-1; alist.forEach((b,j)=>{ if(b.r.bk.id===t && b.g===a.g) i=j; });
            let k=i+1; while(k<alist.length && _tOf(alist[k])===t) k++;
            a._b2cSub=true; alist.splice(k,0,a); });
        }
      }
      const groupColor={};
      // §สีประจำรถ · 1 กลุ่ม = 1 คัน → ใช้สีของรถคันนั้น (เดิม PAL_BOAT[i%N] = สีตามลำดับกลุ่ม
      // ทำให้ Love3 เป็นสีนึงวันนี้ อีกสีพรุ่งนี้) · กลุ่มที่ยังไม่เลือกรถ ค่อยใช้สีกลางๆ
      if(_grouped){ const gids=[...new Set(alist.map(a=>a.g).filter(g=>g>0))];
        gids.forEach((g,i)=>{ const _gv=(alist.find(a=>a.g===g&&a.vanId)||{}).vanId;
          groupColor[g] = _gv ? vehChipPair(_gv) : PAL_BOAT[i%PAL_BOAT.length]; }); }
      // which groups still have NO van picked → red-frame them as a warning (until a van is chosen)
      const _grpVan={}; alist.forEach(a=>{ if(a.g>0 && a.vanId) _grpVan[a.g]=true; });
      const _novanLast={}; alist.forEach(a=>{ if(a.g>0 && !_grpVan[a.g]) _novanLast[a.g]=a.key; });   // last member of each no-van group (alist is in cluster order) → gets the box's bottom border
      const _grpHeaderRow=(g)=>{
        const mem=alist.filter(a=>a.g===g);
        const gpax=mem.reduce((s,a)=>s+a.head,0);
        const c=groupColor[g]||['#EEEDF0','#555'];
        const vid=(mem.find(a=>a.vanId)||{}).vanId||'';
        /* ══ §vsFind · ปุ่มเพิ่มจุดแวะต้องหาเจอ ═══════════════════════════════════
           ของเดิมขึ้นเฉพาะตอนอยู่ในโหมดจัดรถ "และ" กรุ๊ปมีรถแล้ว — สองด่านซ้อนกัน
           คนใช้จริงเปิดหน้ามาในโหมดปกติแล้วไม่เห็นอะไรเลย จึงหาไม่เจอ (ผู้ใช้แจ้ง 30 ก.ย.)
           ตอนนี้ขึ้นทั้งสองโหมด · และกรุ๊ปที่ยังไม่มีรถขึ้นปุ่มจาง ๆ บอกเหตุผลแทนที่จะหายไป
           ยังต้องมีรถก่อนถึงจะเพิ่มได้จริง เพราะจุดแวะผูกกับรถ ไม่ใช่กับกรุ๊ปลอย ๆ */
        const _vsSeat=(vid && typeof vsSeatsOfVan==='function')?vsSeatsOfVan(date,rid,vid,g):0;
        const _vsN=(vid && typeof vsFor==='function')?vsFor(date,rid).filter(x=>x.vanId===vid&&(+x.vanGroup||0)===+g).length:0;
        const gseat=gpax+_vsSeat;
        const _vsBtn = vid
          ? `<button onclick="event.stopPropagation();vsOpen('${date}','${rid}',{vanId:'${vid}',vanGroup:${g},zone:'${esc(z)}'})" title="${laT('เพิ่มจุดแวะที่ไม่ใช่ลูกค้า · ไกด์ติดรถ หรือแวะเอาของ')}" style="background:#fff;border:1px solid #B3DAE6;color:#0E7490;border-radius:7px;padding:3px 10px;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap">+ ${laT('จุดแวะ')}${_vsN?(' ('+_vsN+')'):''}</button>`
          : `<span title="${laT('จุดแวะผูกกับรถ · เลือกรถให้กรุ๊ปนี้ก่อน แล้วปุ่มนี้จะกดได้')}" style="background:#FAFAF8;border:1px dashed #D9D7D0;color:#A9A7A0;border-radius:7px;padding:3px 10px;font-size:10.5px;font-weight:600;cursor:not-allowed;white-space:nowrap">+ ${laT('จุดแวะ')} · ${laT('เลือกรถก่อน')}</span>`;
        /* ══ §grpDrag · ที่จับลาก ═══════════════════════════════════════════
           ทำ draggable เฉพาะที่จับ ไม่ใช่ทั้งแถว · หัวกรุ๊ปโหมดจัดรถมีช่องเลือกรถ
           กับช่องพิมพ์เวลาอยู่ในแถวเดียวกัน ถ้าทั้งแถวลากได้ การลากคลุมข้อความ
           ในช่องพวกนั้นจะกลายเป็นการลากกรุ๊ปทันที                              */
        const _gk=esc((typeof bookingV2GrpOrderKey==='function')?bookingV2GrpOrderKey(date, rid, z):(date+'::'+rid+'::'+z));
        const _gDrag=`ondragover="bookingV2GrpDragOver(event)" ondragleave="bookingV2GrpDragLeave(event)" ondrop="bookingV2GrpDrop(event)"`;
        const _gHandle=`<span class="grp-grab" draggable="true" ondragstart="bookingV2GrpDragStart(event)" ondragend="bookingV2GrpDragEnd()" onclick="event.stopPropagation()" title="${laT('ลากเพื่อสลับลำดับกรุ๊ป · ลำดับนี้ทั้งทีมเห็นเหมือนกันและอยู่ถาวร')}">&#8942;&#8942;</span>`;
        const _gVans=[...new Set(mem.map(a=>a.vanId).filter(Boolean))];   // distinct vans in this group
        const _gConf=_gVans.length>1;   // ⚠ รถปนกัน → booking จะขึ้นใบงานผิดคัน
        const _gConfChip=_gConf?`<span title="รถปนกันในกรุ๊ป: ${esc(_gVans.map(v=>((vehGet(v)||{}).name||v)).join(' / '))} — เลือกรถใหม่ให้ทั้งกรุ๊ปเป็นคันเดียว มิฉะนั้นใบงานจะส่งคนผิดคัน" style="display:inline-flex;align-items:center;gap:5px;background:#F3E0F7;color:#7A1FA2;border:1px solid #D9A8E8;border-radius:999px;padding:3px 11px;font-size:11px;font-weight:800;white-space:nowrap">&#9888; รถปนกัน: ${esc(_gVans.map(v=>((vehGet(v)||{}).name||v)).join(' / '))}</span>`:'';
        /* §splitPickTime · กรุ๊ปที่มีแต่แถวแยกรับ ต้องโชว์เวลาของแถวนั้น ไม่ใช่ของจุดหลัก */
        const _aTime=a=>{ const o=bkOpsRead(a.r.bk,date); return (a.split?bkSplitPickTime((o.vanSplits||[])[a.idx]):'')||o.pickupTimeFinal||''; };
        const _gtime=(function(){ const m=mem.find(a=>_aTime(a)); return m?_aTime(m):''; })();
        if(!vanMode){
          // read-only · Option 2 · solid van pill (group# + name) + ทะเบียน / คนขับ / เบอร์โทร
          const v=vid?vehGet(vid):null;
          const vn=v?(v.name||vid):(vid||'');   /* §roVanNames · มีรถแล้วแต่ยังไม่รู้ชื่อ → โชว์รหัสรถ ไม่ใช่ "ยังไม่เลือกรถ" */
          const pillBg=c[1]||'#3A6FF7';
          /* §novanRed (2026-12-23) · owner: "ขึ้นแดงให้ด้วย" · จับกลุ่มแล้วแต่ยังไม่เลือกรถ เดิมป้ายเทาจาง มองข้ามได้ง่าย
             ไม่แดงเมื่อทุกแถวในกลุ่มยกเลิกแล้วหรือมาเอง เพราะไม่มีใครต้องใช้รถ */
          const _needVan=!vn && mem.some(a=>!a.own && !a.r.cxl);
          const vanPill = _needVan
            ? `<span class="t2-nvpill"><span class="n">${g}</span>&#9888; ${laT('ยังไม่เลือกรถ')}</span>`
            : vn
            ? `<span style="display:inline-flex;align-items:center;gap:7px;background:${pillBg};color:#fff;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:700;white-space:nowrap"><span style="width:19px;height:19px;border-radius:50%;background:rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace">${g}</span>${esc(vn)}</span>`
            : `<span style="display:inline-flex;align-items:center;gap:7px;background:#fff;color:#9a8f88;border:1px dashed #cfc8c0;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:700;white-space:nowrap"><span style="width:19px;height:19px;border-radius:50%;background:#EEEDE8;color:#7a7870;display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace">${g}</span>ยังไม่เลือกรถ</span>`;
          // return van for this group (if different from the outbound van) → show "รับ X · กลับ Y"
          const _retVid=(mem.map(a=>{ const o=bkOpsRead(a.r.bk,date); if(a.split && Array.isArray(o.vanSplits) && o.vanSplits[a.idx]) return o.vanSplits[a.idx].vanReturnId; return o.vanReturnId; }).find(rv=>rv && rv!==vid))||'';
          const _retNm=_retVid?((vehGet(_retVid)||{}).name||_retVid):'';
          const _legTag=_retVid?`<span style="font-size:10px;font-weight:700;color:#0F6E56;letter-spacing:.02em">รับ</span>`:'';
          const _retChip=_retVid?`<span style="display:inline-flex;align-items:center;gap:6px;background:#FBF0E0;color:#9A5B00;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;white-space:nowrap">↩ กลับ ${esc(_retNm)}</span>`:'';
          const _rd = (vid && typeof vanJobsDriverInfo==='function')?vanJobsDriverInfo(vid,date):{driver:(v&&v.driver)||'',phone:(v&&v.driverPhone)||'',plate:(v&&v.plate)||'',override:false,plateOverride:false};
          const _pin = (ov)=>ov?'<span title="อัปเดตวันนี้" style="font-size:9px;margin-left:2px">&#128204;</span>':'';
          const _info=[];
          if(vid && _rd.plate) _info.push(`<span style="display:inline-flex;align-items:center;gap:4px"><span style="font-size:9px;color:#a3a39b;text-transform:uppercase;letter-spacing:.03em">ทะเบียน</span><b style="font-weight:700;color:#3a3a36;font-family:'DM Mono',monospace">${esc(_rd.plate)}</b>${_pin(_rd.plateOverride)}</span>`);
          if(vid && _rd.driver) _info.push(`<span style="display:inline-flex;align-items:center;gap:4px"><span style="font-size:9px;color:#a3a39b;text-transform:uppercase;letter-spacing:.03em">คนขับ</span><b style="font-weight:700;color:#3a3a36">${esc(_rd.driver)}</b>${_pin(_rd.override&&!_rd.plateOverride?true:false)}</span>`);
          if(vid && _rd.phone) _info.push(`<a href="tel:${esc(_rd.phone)}" onclick="event.stopPropagation()" style="display:inline-flex;align-items:center;gap:4px;text-decoration:none;color:#185FA5"><span style="font-size:11px">&#128222;</span><b style="font-weight:700;font-family:'DM Mono',monospace">${esc(_rd.phone)}</b></a>`);
          const infoHtml = _info.length?`<span style="display:inline-flex;align-items:center;gap:13px;flex-wrap:wrap">${_info.join('<span style="width:1px;height:12px;background:#dcdad3"></span>')}</span>`:'';
          /* §vanBoatSplit · รถคันนี้ส่งคนขึ้นเรือลำไหนบ้าง · ระบบผูกรถกับเรือคนละเส้น หน้านี้เลยไม่เคยบอก
             คันที่แยกลงหลายลำคือคันที่พลาดง่ายที่สุด ต้องเห็นตั้งแต่ตอนจัดรถ ไม่ใช่ไปเจอหน้าท่า */
          const _bsp=(vid && typeof pckVanBoatSplit==='function')?pckVanBoatSplit(vid,date):[];
          const _boatChips=_bsp.length?`<span style="display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap">`
            +(_bsp.length>1?`<span style="font-size:10px;font-weight:800;color:#A32D2D;white-space:nowrap">&#9888; แยกลง ${_bsp.length} ลำ</span>`:'')
            +_bsp.map(x=>{ const nm=x.bid?((typeof pckBoatName==='function')?pckBoatName(x.bid):x.bid):'ยังไม่จัดเรือ';
                const bc=x.bid?bookingV2BoatAvatarColor(x.bid):'#a5a49d';
                return `<span title="รถคันนี้ส่งขึ้นเรือ ${esc(nm)} ${x.pax} คน (${x.n} booking)" style="display:inline-flex;align-items:center;gap:4px;background:${_bkV2Soft(bc,0.9)};color:${bc};border:1px solid ${bc}55;border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:700;white-space:nowrap">&#128676; ${esc(nm)} ${x.pax}</span>`; }).join('')
            +`</span>`:'';
          /* §vgRound · โหมดอ่านอย่างเดียวก็ต้องเห็นว่าคันนี้วิ่งรอบที่เท่าไหร่
             คนที่เปิดดูเฉย ๆ คือคนที่ต้องรู้ว่าทำไมรถคันเดียวโผล่สองแถบ */
          const _rndR=vid?((typeof vjRoundOfC==='function')?vjRoundOfC(date,vid,rid,g):null):null;
          const _rndRC=_rndR?`<span title="รถคันนี้วิ่งโปรแกรมนี้ ${_rndR.tot} รอบวันนี้ · แถวนี้คือรอบที่ ${_rndR.no}${_rndR.tm?(' · ออก '+esc(_rndR.tm)):''}" style="display:inline-flex;align-items:center;gap:5px;background:#fff;color:${c[1]};border:1.5px solid ${c[1]};border-radius:999px;padding:2px 10px;font-size:10.5px;font-weight:800;white-space:nowrap">&#8635; รอบ ${_rndR.no} / ${_rndR.tot}</span>`:'';
          return `<tr data-grp="${g}" data-gk="${_gk}" ${_gDrag}><td colspan="${COLN}" style="background:${_bkV2Soft(c[0],(_rndR&&_rndR.no>1)?0.965:0.92)};padding:7px 12px${(_rndR&&_rndR.no>1)?(';border-top:1px dashed '+c[1]+'66'):''}">
            <div style="display:flex;align-items:center;gap:11px;flex-wrap:wrap">
              ${_gHandle}${_legTag}${vanPill}${_rndRC}${_gConfChip}${_retChip}${_boatChips}
              ${infoHtml}
              <span style="margin-left:auto;font-size:11px;color:#8a8a82;font-family:'DM Mono',monospace;white-space:nowrap">${bookingV2SelfHead(mem,gseat,date)}${_vsSeat?`<span style="color:#0E7490;font-weight:600"> (${laT('ลูกค้า')} ${gpax} + ${laT('ติดรถ')} ${_vsSeat})</span>`:''}${_gtime?(' · '+esc(_gtime)):''}</span>
              ${_vsBtn}
            </div></td></tr>`;
        }
        /* §vgRound · เดิม "· ใช้แล้ว" + disabled · ตอนนี้บอกตรง ๆ ว่าเลือกไปคือให้วิ่งรอบถัดไป
           และบอกด้วยว่ารอบที่มีอยู่แล้วออกกี่โมง คนจัดจะได้ตัดสินใจได้ทันทีว่าไล่ทันไหม
           รถที่ที่นั่งไม่พอยังปิดเหมือนเดิม · อันนั้นคือข้อจำกัดจริงของคัน ไม่ใช่กฎที่เราตั้งเอง */
        const _usedG={};
        alist.forEach(a=>{ if(a.g && a.g!==g && a.vanId && !_usedG[a.vanId]){
          const _uo=(typeof bkOpsRead==='function')?bkOpsRead(a.r.bk,date):null;
          _usedG[a.vanId]={g:a.g, tm:(_uo&&_uo.pickupTimeFinal)||''}; } });
        const pool=(typeof vanVehiclesForRoute==='function')?vanVehiclesForRoute(date,rid,z):[];
        let opts=pool.length?'<option value="">เลือกรถ</option>':'<option value="">ยังไม่มีรถจัดให้โปรแกรมนี้</option>';
        pool.forEach(v=>{ const _uu=(v.id!==vid)?_usedG[v.id]:null; const overCap=v.id!==vid&&(v.capacity||0)>0&&gpax>(v.capacity||0); opts+=`<option value="${v.id}" ${vid===v.id?'selected':''} ${overCap?'disabled':''}>${esc(v.name||v.id)}${v.capacity?(' · '+v.capacity+' ที่นั่ง'):''}${v.plate&&v.plate!=='-'?(' · '+esc(v.plate)):''}${_uu?(' · \u21bb รอบถัดไป (อยู่กรุ๊ป '+_uu.g+(_uu.tm?(' · '+_uu.tm):'')+')'):''}${overCap?' · ที่นั่งไม่พอ':''}</option>`; });
        if(vid && !pool.some(v=>v.id===vid)){ const vo=vehGet(vid); opts+=`<option value="${vid}" selected>${esc((vo&&vo.name)||vid)}</option>`; }
        const cap=vid?((vehGet(vid)||{}).capacity||0):0; const over=cap&&gseat>cap;
        /* §vgRound · กรุ๊ปนี้เป็นรอบที่เท่าไหร่ของรถคันนี้ · null = คันนี้วิ่งรอบเดียว → ไม่มีอะไรเปลี่ยน
           จำเป็นต้องมีป้าย เพราะสีหัวกรุ๊ปคือสีประจำรถ · รถคันเดียวสองกรุ๊ป = สองแถบสีเดียวกันเป๊ะ */
        const _rnd=vid?((typeof vjRoundOfC==='function')?vjRoundOfC(date,vid,rid,g):null):null;
        const _rndPrev=(_rnd&&_rnd.no>1)?(_rnd.tms[_rnd.no-2]||''):'';
        /* เตือนเฉพาะที่เป็นไปไม่ได้จริง ๆ · เวลาเท่ากัน หรือยังไม่ตั้งเวลาสักรอบ
           ไม่ไปเดาว่าต้องห่างกันกี่นาทีถึงจะพอ — คนจัดรถรู้ระยะทางดีกว่าระบบ */
        const _rndBad=!!(_rnd && _rnd.no>1 && (!_rnd.tm || !_rndPrev || _rnd.tm===_rndPrev));
        const _rndChip=_rnd?`<span title="รถคันนี้วิ่งโปรแกรมนี้ ${_rnd.tot} รอบวันนี้ · กรุ๊ปนี้คือรอบที่ ${_rnd.no}${_rnd.tm?(' · ออก '+esc(_rnd.tm)):''} — ใบงานรถแยกใบตามรอบ" style="display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:2px 10px;font-size:10.5px;font-weight:800;white-space:nowrap;${_rnd.no>1?('background:#fff;color:'+c[1]+';border:1.5px solid '+c[1]):('background:'+c[1]+';color:#fff')}">&#8635; รอบ ${_rnd.no} / ${_rnd.tot}</span>`:'';
        const _rndWarn=_rndBad?`<span title="รถคันเดียวอยู่สองที่พร้อมกันไม่ได้ — ตั้งเวลารับของแต่ละรอบให้ต่างกัน" style="display:inline-flex;align-items:center;gap:5px;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;border-radius:999px;padding:2px 10px;font-size:10.5px;font-weight:800;white-space:nowrap">&#9888; ${!_rnd.tm||!_rndPrev?'ยังไม่ตั้งเวลารอบ':'เวลาชนกับรอบก่อน'}</span>`:'';
        const _rndBg=(_rnd&&_rnd.no>1)?_bkV2Soft(c[1],0.955):null;
        /* §per-trip ops · หัวกรุ๊ปเคยอ่าน bk.ops ตรงๆ → เวลารับ/รถกลับของ OVN วันที่ 2 โชว์ค่าของวันที่ 1 */
        const _mOps=a=>(typeof bkOpsRead==='function')?bkOpsRead(a.r.bk,date):((a.r.bk.ops)||{});
        const ctime=(mem.map(_aTime).find(Boolean))||'';
        const rvid=((mem.filter(a=>a.vanId).map(_mOps).find(o=>o&&o.vanReturnId))||{}).vanReturnId||'';
        const _retPool=[...pool, ...vanReturnPool(date,rid,z).filter(v=>!pool.some(p=>p.id===v.id))];   /* §rnVan2 · §retOpenVans only vans opened that day */   // ขากลับ = รถ zone เดียวกันคันไหนก็ได้ในวันนั้น (กว้างกว่า ขาไป)
        let ropts='<option value="">'+laT('กลับคันเดิม')+'</option>';   /* §vgBar · มีไอคอนขากลับนำหน้าแล้ว */
        _retPool.forEach(v=>{ ropts+=`<option value="${v.id}" ${rvid===v.id?'selected':''}>กลับ: ${esc(v.name||v.id)}</option>`; });
        if(rvid && !_retPool.some(v=>v.id===rvid)){ const vo=vehGet(rvid); ropts+=`<option value="${rvid}" selected>กลับ: ${esc((vo&&vo.name)||rvid)}</option>`; }
        const _drvO=(typeof VANJOB_DRIVER!=='undefined'&&vid)?(VANJOB_DRIVER[date+'::'+vid]||{}):{}; const _drvV=vid?(vehGet(vid)||{}):{};   // per-date driver/phone (shared with the Van Job Order page)
        /* ══ §vgBar (2026-11-13) · แถบรถแบบใหม่ ═══════════════════════════════════
           เจ้าของ: "ปรับดีไซน์แถบรถใหม่ ให้ตรงกัน ให้ดูกระชับ" · เลือกแบบ A1
           ของเดิมแถบเดียวกันเรียงปุ่มไม่เหมือนกันระหว่าง Classic กับ Layer/Compact
           (ตัวจัดหน้า vanGroups ย้ายปุ่มด้วย order ทีหลัง) และกรุ๊ปที่ยังไม่มีรถก็เรียงอีกแบบ
           ตอนนี้ทุกมุมมองใช้ markup+CSS ชุดเดียว (tr.vgb) · ลำดับตายตัว · ช่องกว้างคงที่ ตรงกันทุกแถบ
             กรุ๊ป · คน/ที่นั่ง · รถ · เวลารับ · รถกลับ · คนขับ+เบอร์ · ป้าย · [+จุดแวะ][Upgrade|เรียง][✕][Save]
           ตัวกรอก/ปุ่มทุกตัวเรียกฟังก์ชันเดิม ไม่มีอะไรเปลี่ยนด้านข้อมูล
           พื้นหลังอยู่ที่ div ข้างใน · Layer บังคับสี td ของหัวกรุ๊ปเป็นเทา (tr.ly-in[data-grp]>td) สีรถ/สีแดงจะหายถ้าอยู่ที่ td */
        const _vcol=vid?c[1]:'#D9534A', _vbg=vid?(_rndBg||c[0]):'#FBE9E6';
        const _capPct=cap?Math.min(100,Math.round(gseat*100/cap)):0;
        const _noPool=!pool.length;
        const _vsBtnC = vid
          ? `<button type="button" class="vgb-b" onclick="event.stopPropagation();vsOpen('${date}','${rid}',{vanId:'${vid}',vanGroup:${g},zone:'${esc(z)}'})" title="${laT('เพิ่มจุดแวะที่ไม่ใช่ลูกค้า · ไกด์ติดรถ หรือแวะเอาของ')}">${_vgbI('plus')}${laT('จุดแวะ')}${_vsN?(' ('+_vsN+')'):''}</button>`
          : `<span class="vgb-b dis" title="${laT('จุดแวะผูกกับรถ · เลือกรถให้กรุ๊ปนี้ก่อน แล้วปุ่มนี้จะกดได้')}">${_vgbI('plus')}${laT('จุดแวะ')}</span>`;
        const _hasSeq=mem.some(a=>a.seq>0);
        return `<tr class="vgb ${vid?'on':'off'}" data-grp="${g}" data-gk="${_gk}" ${_gDrag} ${vid?`id="vg-${rid}-${vid}"`:''}><td colspan="${COLN}" style="padding:0;background:${_vbg};${(_rnd&&_rnd.no>1)?('border-top:1px dashed '+c[1]+'88;'):''}${vid?'':'border-top:2px solid #E05B5B;border-left:2px solid #E05B5B;border-right:2px solid #E05B5B'}">
          <div class="vgb-in" style="--vc:${_vcol};background:${_vbg}">
            ${_gHandle}<span class="vgb-g" title="${vid?'':laT('ยังไม่เลือกรถ')}">${laT('กรุ๊ป')} ${g}</span>
            <span class="vgb-n" title="${mem.length} booking · ${gseat}${cap?'/'+cap:''} pax${_vsSeat?(' · '+laT('ลูกค้า')+' '+gpax+' + '+laT('ติดรถ')+' '+_vsSeat):''}"><span class="vgb-cap${over?' over':''}"><b>${gseat}</b>${cap?`<i>/${cap}</i><em><s style="width:${_capPct}%"></s></em>`:'<i> pax</i>'}</span><span class="vgb-bk">${mem.length} booking${_vsSeat?` · <span style="color:#0E7490;font-weight:700">+${_vsSeat} ${laT('ติดรถ')}</span>`:''}</span></span>
            <span class="vgb-f v ${vid?'sel':'need'}" onclick="event.stopPropagation()" title="${vid?laT('รถของกรุ๊ปนี้'):(_noPool?laT('ยังไม่มีรถจัดให้โปรแกรมนี้ · จัดในตารางเดือน'):laT('ยังไม่เลือกรถ · เลือกทีหลังได้'))}">${_vgbI(vid?'van':'warn')}<select onchange="event.stopPropagation();bookingV2VanGroupSetVan('${date}','${rid}','${z}','${g}',this.value)" onclick="event.stopPropagation()">${opts}</select></span>
            <span class="vgb-f t" onclick="event.stopPropagation()" title="${laT('ตั้งเวลารับให้ทุกแถวในกรุ๊ป (ปรับรายโรงแรมได้ที่คอลัมน์เวลา)')}">${_vgbI('clock')}<input type="text" value="${esc(ctime)}" placeholder="${laT('เวลารับ')}" onclick="event.stopPropagation()" oninput="bookingV2VanGroupSetTime('${date}','${rid}','${z}','${g}',this.value)"></span>
            <span class="vgb-f r${rvid?' set':''}" onclick="event.stopPropagation()" title="${laT('รถขากลับ (ถ้าต่างจากขาไป)')}">${_vgbI('ret')}<select onchange="event.stopPropagation();bookingV2VanGroupSetReturn('${date}','${rid}','${z}','${g}',this.value)" onclick="event.stopPropagation()">${ropts}</select></span>
            ${vid?`<span class="vgb-f d" onclick="event.stopPropagation()" title="${laT('คนขับวันนี้ของรถคันนี้ — เชื่อมกับใบงานรถ (แก้ที่ไหนก็อัปเดตอีกที่)')}">${_vgbI('user')}<input class="dn" value="${esc(_drvO.driver||'')}" oninput="vanJobsSetDriver('${date}','${vid}','driver',this)" placeholder="${esc(_drvV.driver||laT('คนขับ'))}"><i class="sep"></i><input class="dp" value="${esc(_drvO.phone||'')}" oninput="vanJobsSetDriver('${date}','${vid}','phone',this)" placeholder="${esc(_drvV.driverPhone||laT('เบอร์'))}">${_drvV.ownership==='partner'?`<i class="sep"></i><input class="dl" value="${esc(_drvO.plate||'')}" oninput="vanJobsSetDriver('${date}','${vid}','plate',this)" placeholder="${esc((_drvV.plate&&_drvV.plate!=='-')?_drvV.plate:laT('ทะเบียน'))}" title="${laT('ทะเบียนรถวันนี้ (รถร่วม)')}">`:''}${(_drvO.driver||_drvO.phone||_drvO.plate)?`<span style="font-size:9px" title="${laT('อัปเดตแล้ว')}">&#128204;</span>`:''}</span>`
                 :`<span class="vgb-f d dis" title="${laT('คนขับผูกกับรถ · เลือกรถก่อน')}">${_vgbI('user')}<span>${laT('เลือกรถก่อน')}</span></span>`}
            ${_rndChip}${_rndWarn}${_gConfChip}
            <span class="vgb-act">${_vsBtnC}
            <span class="vgb-seg">${(typeof bkUpgVanBtn==='function')?bkUpgVanBtn(date,rid,z,g,true):''}${_hasSeq
              ?`<button type="button" onclick="event.stopPropagation();bookingV2VanGroupClearSeq('${date}','${rid}','${z}','${g}')" title="${laT('เรียงตามเวลา · ล้างลำดับที่ตั้งเอง')}">${_vgbI('sort')}</button>`
              :`<span class="dis" title="${laT('เรียงตามเวลาอยู่แล้ว')}">${_vgbI('sort')}</span>`}</span>
            <button type="button" class="vgb-x" onclick="event.stopPropagation();bookingV2VanGroupDisband('${date}','${rid}','${z}','${g}')" title="${laT('ยกเลิกกรุ๊ปนี้ (booking กลับไปยังไม่จัด)')}">${_vgbI('x')}</button>
            <button type="button" class="vgb-sv" onclick="event.stopPropagation();bookingV2VanGroupSave('${date}')" title="${laT('บันทึก · ถ้าติ๊กแถวไว้จะจัดลำดับตามที่ติ๊ก')}">${_vgbI('chk')}Save</button></span>
          </div></td></tr>`;
      };
      /* ══ §vanStop · แถวจุดแวะในกรุ๊ปรถ ═══════════════════════════════════════
         ไม่ใช่ booking · ช่อง AD/CHD/INF/FOC ขึ้นขีดทั้งแถวโดยตั้งใจ
         สี่ช่องนั้นคือ "ลูกค้า" ที่ผูกกับที่นั่งเรือและทะเบียนอุทยาน จุดแวะต้องไม่ไปปน
         จำนวนคนของจุดแวะอยู่ในป้ายของตัวเองข้างชื่อ อ่านแยกออกทันที             */
      const _vsGrpRows=(g)=>{
        if(typeof vsFor!=='function') return '';
        const mem=alist.filter(a=>a.g===g);
        const vid=(mem.find(a=>a.vanId)||{}).vanId||'';
        if(!vid) return '';
        const list=vsFor(date, rid).filter(s=>s.vanId===vid && (+s.vanGroup||0)===+g);
        if(!list.length) return '';
        const _d='<span class="t2-dim">&mdash;</span>';
        return list.map(s=>{
          const K=(typeof VS_KIND!=='undefined'&&VS_KIND[s.kind])||VS_KIND.staff;
          const seats=vsSeats(s);
          const _ar=(typeof vsAreaName==='function')?vsAreaName(s):(s.zone||'');
          const _lgk=(typeof vsLegOf==='function')?vsLegOf(s):'out';
          const _lg=(typeof VS_LEG!=='undefined'&&VS_LEG[_lgk])||{t:'',ic:'',c:'#0E7490',bg:'#E3F2F6'};
          return `<tr class="t2-row t2-vsrow" data-rid="${esc(rid)}" data-vs="${esc(s._k)}">`
            + `<td class="t2-vc"><span class="vstag">${K.ic} ${laT('จุดแวะ')}</span></td>`
            + `<td>${_d}</td>`
            + `<td class="t2-cu"><span class="vswho">${esc(s.label||'')}</span><span class="vskind">${esc(K.t)}</span>`
              + (seats?`<span class="vsseat" title="${laT('คนติดรถกินที่นั่งรถ แต่ไม่ลงเรือ')}">${laTp('{0} ที่นั่ง', seats)}</span>`:'')
              + (_lgk==='out'?'':`<span class="vsleg" style="background:${_lg.bg};color:${_lg.c}" title="${laT('ขาที่รถต้องแวะจุดนี้')}">${_lg.ic} ${esc(_lg.t)}</span>`)
              + `</td>`
            + `<td class="t2-c">${_d}</td><td class="t2-c">${_d}</td><td class="t2-c">${_d}</td><td class="t2-c">${_d}</td>`
            + `<td class="t2-mono">${esc(s.time||'')||_d}</td>`
            + (vanMode?`<td class="t2-c">${_d}</td>`:'')
            + `<td class="t2-pk"><span class="pnclip" title="${esc(s.place||'')}">${esc(s.place||'')}</span></td>`
            + `<td class="t2-c">${_d}</td>`
            + `<td>${_ar?`<span class="t2-zonetag" title="${esc(_ar)}">${esc(_ar)}</span>`:_d}</td>`   /* §btClip */
            + `<td>${_d}</td>`
            + (vanMode?'':`<td class="t2-req">${_d}</td>`)
            + `<td class="t2-req">${s.note?`<span class="vsnote">${esc(s.note)}</span>`:_d}</td>`
            + (vanMode?'':`<td>${_d}</td><td class="t2-r">${_d}</td>`
                        + `<td class="t2-c"><button class="vsbtn" onclick="event.stopPropagation();vsEditOpen('${esc(s._k)}')" title="${laT('แก้ไขจุดแวะ')}">${laT('แก้')}</button></td>`)
            + `<td class="t2-c">${vanMode?`<button class="vsbtn" onclick="event.stopPropagation();vsEditOpen('${esc(s._k)}')" title="${laT('แก้ไขจุดแวะ')}">${laT('แก้')}</button>`:_d}</td>`
            + (rcMode?`<td class="t2-c">${_d}</td>`:'')
            + (wxClosed?`<td class="t2-c">${_d}</td>`:'')
            + `</tr>`;
        }).join('');
      };
      const groupBar='';   // group controls now live in the sticky Van strip at the top (see vanStrip build)
      const _rowObjs = alist.map(a=>{
        const r=a.r;
        const bk=r.bk;
        /* §b2cAddon · owner: "ตัวที่ว่าเสริม เราอาจจะไม่ต้องทำให้มันใหญ่ มันต้องเล็กๆ"
           ใบ B2C ที่เป็นบริการเสริมของแถวข้างบน · ไม่มีคน ไม่มีรถ ไม่มีเรือ · แถวเต็มความสูงไม่มีอะไรให้อ่าน
           เหลือบรรทัดบาง ๆ บรรทัดเดียวใต้ใบเอเจนต์ · กดเลขใบเพื่อเปิดใบ B2C ได้เหมือนเดิม */
        if(a._b2cSub){
          const _L=bkB2CAddonTo(bk)||{};
          const _ad=(bk.addOns||[]).map(x=>{ const t=String(x.type||'')+' '+String(x.label||''); const q=(+x.qty||1)>1?(' ×'+(+x.qty)):'';
            return (/longtail|หางยาว/i.test(t) ? (/เหมา|charter|private|ไพรเวท|ส่วนตัว/i.test(t)?'เหมาหางยาว':'หางยาว join') : String(x.label||x.type||''))+q; }).filter(Boolean).join(', ');
          const _tot=Math.round(+((bk.priceBreakdown||{}).total)||+bk.total||0);
          const _pd=String(((bk.paymentSnapshot||{}).paidStatus)||'').toLowerCase()==='paid';
          return {g:a.g, boat:'', sub:true, bkid:bk.id, html:`
          <tr class="t2-b2csub" data-al="${esc(a.key)}"><td colspan="${COLN}" style="padding:2px 12px 5px 26px;background:#FAFBFC;border-top:1px dashed #DCE3EA;font-size:11px;line-height:1.4;color:#6B7785">
            &#8627; <a href="javascript:void 0" onclick="event.stopPropagation();(typeof bookingV2OpenDetail==='function'?bookingV2OpenDetail('${esc(bk.id)}'):(window.dashOpenBooking&&dashOpenBooking('${esc(bk.id)}')))" title="เปิดใบ B2C" style="font-family:'DM Mono',monospace;color:#185FA5;text-decoration:none">${esc(bk.voucherRef||bk.id)}</a>
            <span style="color:#8A94A1">B2C</span> &middot; <b style="color:#8A3E05;font-weight:700">${esc(_ad||'Add-on')}</b> ของใบ VC ${esc(_L.vc||'')}
            &middot; ไม่กินที่นั่ง${_tot?` &middot; &#3647;${_tot.toLocaleString()}${_pd?' จ่ายแล้ว':''}`:''}
          </td></tr>`};
        }
        const norm=bookingV2Norm(bk);
        /* §together · แถวแยก (ไม่ใช่จุดหลัก) ขึ้นชื่อคนที่เลือกไว้ตอนสร้างบุคกิ้ง (altPickups[].who) แทนชื่อ lead
           ไม่มีชื่อ (แยกคนแบบ manual) ก็ใช้ lead ตามเดิม · แถวนี้ไม่มีปุ่ม +N รายชื่อทั้งใบ (อยู่ที่แถวหลัก) */
        const _whoSplit = (a.split && !a.bsplit && a.pick && !a.pick.main) ? String(a.pick.who||'').trim() : '';
        const _tog = (a.split && !a.bsplit && a.idx>=0) ? bookingV2TogColor(bk.id, date) : '';
        const lead = _whoSplit || bk.leadPax || bk.customerName || '—';
        const others = _whoSplit ? [] : (Array.isArray(bk.passengers) ? bk.passengers : []);
        const rowId = `t2pax-${esc(bk.id)}-${esc(r.routeId)}`;
        const sm=bk.specialMeals||{}; const g=bk.guides||{};
        const reqBadges=[];
        // Add-on column (longtail / transfer / others) — booking add-ons + trip bundle/manual longtail
        const addonBadges=[];
        const _trip=(bk.trips||[]).find(t=>t.routeId===r.routeId && t.date===date)||{};
        let _ltLabel='', _ltNote='';
        (bk.addOns||[]).forEach(a=>{
          if(!bookingV2AddOnApplies(bk,a,r.routeId,date)) return;
          if(typeof bookingV2IsB2CFeeAddOn==='function' && bookingV2IsB2CFeeAddOn(a)) return;   // §b2cFee
          const ty=String(a.type||''); const lbl=String(a.label||a.type||'');
          if(/longtail|หางยาว/i.test(ty) || /longtail|หางยาว/i.test(lbl)){ _ltLabel = (lbl||'Longtail').replace(/\s*\(per boat[^)]*\)/i,''); if((a.note||'').trim()) _ltNote=(a.note||'').trim(); }
          else if(lbl) addonBadges.push(`<span class="t2-rb" title="${esc(lbl)}" style="background:#EDE7FB;color:#5B289A">${esc(lbl)}</span>`);   /* §btClip */
        });
        if(!_ltLabel && _trip.bundle && _trip.bundle.type==='longtail') _ltLabel = 'Longtail'+(_trip.bundle.mode==='free'?' (incl.)':'');
        if(!_ltLabel && _trip.longtailManual) _ltLabel = 'Longtail';
        // Fallback: forced Longtail bundle defined at the Rate Type level (rt.routeBundles[route].longtail) — not materialised on the trip
        if(!_ltLabel){
          const _rtId = bk.rateTypeRef || (bk.agentId && typeof sbGetAgent==='function' ? ((sbGetAgent(bk.agentId)||{}).rateTypeId) : null);
          const _rtB = (_rtId && typeof getRateType==='function') ? getRateType(_rtId) : null;
          const _lb = _rtB && _rtB.routeBundles && _rtB.routeBundles[r.routeId] && _rtB.routeBundles[r.routeId].longtail;
          if(_lb && _rtBundleAppliesTo(_lb, _trip.bookingMode==='charter')) _ltLabel = 'Longtail'+(_lb.mode==='free'?' (incl.)':' (bundle)');
        }
        if(_ltLabel && typeof bkB2CAddonTo==='function' && bkB2CAddonTo(bk)) _ltLabel='';   /* §b2cAddon · นับ/โชว์ที่แถวใบเอเจนต์ */
        if(_ltLabel) addonBadges.unshift(`<span class="t2-rb" style="background:#E6F1FB;color:#1683C7" title="${esc(_ltLabel)}${_ltNote?(' · หมายเหตุ: '+esc(_ltNote)):''}"   /* §btClip */>${esc(_ltLabel)}${_ltNote?` &#128221; ${esc(_ltNote)}`:''}</span>`);
        /* §b2cAddon · ใบเอเจนต์: บริการเสริมที่ซื้อผ่าน B2C · ใบ B2C: บอกว่าเป็นของใบไหน */
        const _b2cTo=(typeof bkB2CAddonTo==='function')?bkB2CAddonTo(bk):null;
        const _b2cOf=(typeof bkB2CAddonsOf==='function')?bkB2CAddonsOf(bk.id, date):[];
        /* ป้ายสั้น ตัดบรรทัดได้ · ช่อง Add-on แคบ ป้ายยาวบรรทัดเดียวโดนตัดเหลือ "Longtail ..." อ่านไม่ออกว่ามาจาก B2C */
        const _b2cShort=a=>{ const t=String(a.type||'')+' '+String(a.label||''); const q=(+a.qty||1)>1?(' ×'+(+a.qty)):'';
          if(/longtail|หางยาว/i.test(t)) return (/เหมา|charter|private|ไพรเวท|ส่วนตัว/i.test(t)?'เหมาหางยาว':'หางยาว join')+q;
          return String(a.label||a.type||'')+q; };
        const _b2cWrap='white-space:normal;line-height:1.25;text-overflow:clip;text-align:left';
        const b2cAddonChips=(_b2cTo
            ? `<span class="t2-rb b2c-addon-of" style="background:#EEF2F7;color:#3A4A5E;${_b2cWrap}" title="บริการเสริมของใบ VC ${esc(_b2cTo.vc)} · นับที่แถวของใบนั้น · ใบนี้ไม่กินที่นั่ง">${esc((bk.addOns||[]).map(_b2cShort).filter(Boolean).join(', '))}<br>&rarr; VC ${esc(_b2cTo.vc)}</span>`
            : '')
          + _b2cOf.map(l=>{ const _ls=(l.addOns||[]).map(a=>String(a.label||a.type||'')+((+a.qty||1)>1?(' ×'+(+a.qty)):'')).filter(Boolean).join(', ');
              return `<span class="t2-rb b2c-addon-in" style="background:#FCEBDD;color:#8A3E05;${_b2cWrap}" title="${esc(_ls)} · ซื้อผ่าน B2C ${esc(l.voucherRef||l.id)} · จ่ายที่ใบ B2C · ไม่บวกยอดใบนี้">${esc((l.addOns||[]).map(_b2cShort).filter(Boolean).join(', ')||'Add-on')}<br>B2C ${esc(l.voucherRef||l.id)}</span>`; }).join('');
        const _extras=(typeof bookingV2ExtrasFor==='function')?bookingV2ExtrasFor(bk.id):[];
        const extrasChips=_extras.map(e=>{ const _g=(typeof bkxExGot==='function')?bkxExGot(e):true;
          return `<span class="t2-rb" style="background:${_g?'#E1F5EE':'#FDF3E3'};color:${_g?'#0F6E56':'#8A5300'};cursor:pointer" title="${esc(e.service)}${e.qty>1?(' ×'+e.qty):''} +฿${(e.total||0).toLocaleString()} · กดเพื่อแก้ไข/ลบ · ${_g?('ขายหน้างาน '+bkxExPayLabel(e)):'ขายล่วงหน้า · เก็บเงินวันเดินทาง · ยังไม่ได้เก็บ'}" onclick="event.stopPropagation();bookingV2ExtraAdd('${esc(bk.id)}')"><span style="display:inline-block;max-width:50px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom">${esc(e.service)}</span>${e.qty>1?` ×${e.qty}`:''} +&#3647;${(e.total||0).toLocaleString()}${_g?'':' &#9203;'}</span>`; }).join('');
        const feeChips=(bk.feeItems||[]).map(f=>{ const amt=Math.round(+f.amount||0); if(!amt) return ''; return `<span class="t2-rb" style="background:#FAEEDA;color:#854F0B" title="${esc(f.label||(f.type==='reschedule'?'Reschedule fee':'Fee'))} · บน invoice">&#8635; +&#3647;${amt.toLocaleString()}</span>`; }).join('');
        // reschedule fee collected as CASH (separate · not on invoice) → surface as "collect cash" on the moved-to date
        // §rsCot · the server now puts that fee in Cash on tour and names the reschedule in its note: the COT chip says it, once
        const _rsch=bk.reschedule; const _rsDmy=d=>String(d||'').split('-').reverse().join('/');
        const _rsInCot=!!(_rsch && bk.cashOnTour && +bk.cashOnTour.amount>0 && String(bk.cashOnTour.note||'').includes('ค่าเลื่อนวัน '+_rsDmy(_rsch.fromDate)+' → '+_rsDmy(_rsch.toDate)));
        const _reschCash=(_rsch && !_rsInCot && _rsch.collect==='separate' && (+_rsch.chargeAmount>0))?Math.round(+_rsch.chargeAmount):0;
        const reschCashChip=_reschCash?`<span style="display:inline-block;font-size:10px;font-weight:700;color:#0F6E56;background:#E1F5EE;border:1px solid #BFE3CC;border-radius:7px;padding:2px 8px;white-space:nowrap" title="ค่าเลื่อนวัน ${esc(_rsch.fromDate||'')} → ${esc(_rsch.toDate||'')} · เก็บเงินสด ฿${_reschCash.toLocaleString()}${_rsch.reason?(' · '+esc(_rsch.reason)):''}">&#128181; เลื่อน · เก็บสด ฿${_reschCash.toLocaleString()}</span>`:'';
        const _upgrades=(typeof bookingV2UpgradesFor==='function')?bookingV2UpgradesFor(bk.id):[];
        const upgradeChips=_upgrades.map(u=>`<span class="t2-rb" style="background:#EEEDFE;color:#534AB7;cursor:pointer" title="อัพเกรด: ${esc(u.label)} · ขาย ฿${(+u.sellPrice||0).toLocaleString()} · บริษัท ฿${(+u.toCompany||0).toLocaleString()} · คอม ฿${(+u.commission||0).toLocaleString()}${u.collected?' · เก็บแล้ว':' · รอเก็บ'} · กดแก้ไข" onclick="event.stopPropagation();bookingV2UpgradeOpen('${esc(bk.id)}')">&#11014; <span style="display:inline-block;max-width:50px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom">${esc(u.label)}</span> ฿${(+u.sellPrice||0).toLocaleString()}${u.collected?'':' &#9888;'}</span>`).join('');
        // Review-level adjustments (extra/discount) are NOT shown in the manifest add-on cell — detail lives in the Voucher.
        // (They remain baked into the TOTAL via priceBreakdown.)
        if(sm.veg) reqBadges.push(`<span class="t2-rb" style="background:#EAF3DE;color:#3B6D11">${sm.veg} veg</span>`);
        if(sm.vegan) reqBadges.push(`<span class="t2-rb" style="background:#EAF3DE;color:#3B6D11">${sm.vegan} vegan</span>`);
        if(sm.halal) reqBadges.push(`<span class="t2-rb" style="background:#E1F5EE;color:#0F6E56">${sm.halal} halal</span>`);
        if(bk.largeLuggage) reqBadges.push(`<span class="t2-rb" style="background:#FAEEDA;color:#854F0B">${bk.largeLuggage} bag</span>`);
        const gl=[]; if(g.english)gl.push('EN'); if(g.russian)gl.push('RU'); if(g.chinese)gl.push('CN'); if((g.otherLang||'').trim())gl.push(esc(g.otherLang));
        gl.forEach(code=>{ const lc=bookingV2LangColors(code); reqBadges.push(`<span class="t2-rb" style="background:${lc[0]};color:${lc[1]}">${code}</span>`); });
        const noteTxt = (bk.notes||bk.note||'').trim();
        const _cot = (typeof bookingV2CotChip==='function') ? bookingV2CotChip(bk, noteTxt) : {chip:'', note:noteTxt};
        const _note = _cot.note;
        const allergTxt = (typeof bookingV2AllergyOnlyText==='function')?bookingV2AllergyOnlyText(sm):(sm.allergies||'').trim();   /* §mealNote */
        const mealNoteTxt = (typeof bookingV2MealNoteOnly==='function')?bookingV2MealNoteOnly(sm):'';
        const _ri = (typeof bookingV2RetInfo==='function')?bookingV2RetInfo(bk,date):{sep:false};
        const _ovTrip=(bk.trips||[]).find(x=>x.date===date&&x.routeId===r.routeId);
        let _ovSB='';
        if(_ovTrip){ if(_ovTrip.ovnLeg)_ovSB=`<span style="display:inline-block;font-size:10px;font-weight:700;color:#5B289A;background:#EDE7FB;border-radius:8px;padding:3px 10px;white-space:nowrap">&#127769; OVN ขากลับ</span>`; else if(_ovTrip.ovn==='self')_ovSB=`<span style="display:inline-block;font-size:10px;font-weight:700;color:#9A5B00;background:#FBEAD5;border-radius:8px;padding:3px 10px;white-space:nowrap">&#127769; OVN&middot;กลับเอง</span>`; else if(_ovTrip.ovn==='return')_ovSB=bkOvnBoatBack(_ovTrip)
          ? `<span style="display:inline-block;font-size:10px;font-weight:700;color:#0B5A43;background:#DDF1EA;border-radius:8px;padding:3px 10px;white-space:nowrap" title="ส่ง ${esc(_ovTrip.date||'')} · เรือกลับท่าวันเดียวกัน · ไปรับ ${esc(_ovTrip.ovnReturnDate||'')}">&#8644; ส่ง ${esc(String(_ovTrip.date||'').slice(8))}&middot;รับ ${esc(String(_ovTrip.ovnReturnDate||'').slice(5))}</span>`   /* §ovnBoatBack */
          : `<span style="display:inline-block;font-size:10px;font-weight:700;color:#5B289A;background:#EDE7FB;border-radius:8px;padding:3px 10px;white-space:nowrap" title="กลับวัน ${esc(_ovTrip.ovnReturnDate||'')}">&#127769; ค้างคืน&middot;กลับ ${esc(String(_ovTrip.ovnReturnDate||'').slice(5))}</span>`; }
        /* §sbOwnDrop (2026-11-27) · owner ทำใบ รับที่เดียวกัน 4 คน · ขากลับ 2 คนไป Seabed Grand อีก 2 คนไปสนามบิน: "ไม่มีอัพเดทในหน้านี้นะ"
           ข้อมูลบันทึกถูก (altPickups[i].dropPlace) แต่ช่อง Send back ของแถวแยกยังขึ้นจุดส่งของทั้งใบ · แถวแยกที่มีจุดส่งของตัวเอง → ขึ้นจุดส่งของแถวนั้น */
        const _ownD = (a.split && !a.bsplit && a.pick && !a.pick.main && typeof bkDropOf==='function') ? bkDropOf(bk, a.pick) : null;
        const _sbDrop = (_ownD && _ownD.own && _ownD.place) ? _ownD.place : _ri.drop;
        const _sbBase = (_ri.sep || (_ownD && _ownD.own)) ? (()=>{ const _dropClean=_ri.selfRet?String(_sbDrop||'').replace(/\s*\(self-?arrive\)/i,'').trim():_sbDrop; const loc=`<span class="t2-sb" title="${esc(_sbDrop||'')}">${esc(_dropClean||'—')}</span>`; /* §rtFt (2026-10-14) · owner: "รถที่จัดแล้วว่ากลับกับคันไหน ทำเป็น Popup ลอยอยู่ใต้ชื่อ รร" · สามสถานะที่ไม่ต้องทำอะไรต่อ
                 (จัดรถกลับแล้ว · กลับคันเดิม · ลูกค้ากลับเอง) ย้ายไปเป็นป้ายลอยใต้ชื่อโรงแรมในช่อง Pickup (_rtFt ด้านล่าง)
                 ช่องนี้เหลือแค่ชื่อจุดส่ง · ป้ายแดง "ยังไม่จัดรถกลับ" ที่ต้องลงมือ ยังอยู่ที่เดิม */
              /* §rtFt2 · owner: "มันต้องอยู่ที่ Dropoff ทำให้สวยเหมือนอันนี้ (ป้ายล็อก)" · ป้ายลอยใต้ชื่อจุดส่งในช่องนี้เอง
                 หน้าตาเป็นเม็ดทึบตัวขาวแบบป้าย 🔒 ล็อก ของ Compact */
              if(_ri.ovnOut) return loc;
              /* §retPart (2026-11-30) · owner: "ไม่สามารถจัดรถขากลับแยกได้" · KIM YEOGYEONG (BK-26114616-EL00) แยก 2 แถว ส่ง Seabed Grand กับสนามบิน
                 อยากให้แถวหนึ่งกลับกับรถอีกคัน อีกแถวกลับคันเดิม · แต่ "กลับคันเดิม" เป็นค่าของทั้งใบ (return_same_van) กดที่แถวไหน server ก็ล้างรถขากลับของทุกแถว
                 รถที่เพิ่งเลือกเลยหายทุกครั้ง · ใบที่แยกแถว: แต่ละแถวขึ้นสถานะของตัวเอง และ "กลับคันเดิม" ของแถว = ตั้งรถขากลับของแถวนั้นเป็นรถขาไปของมันเอง */
              const _rsp=(a.split && !a.bsplit && a.idx>=0 && !_ri.selfRet && !_ri.ovnLeg) ? (((typeof bkOpsRead==='function'?bkOpsRead(bk,date):bk.ops)||{}).vanSplits||[])[a.idx]||null : null;
              if(_rsp && !_ri.sameVan){
                const _own=_rsp.vanReturnId||null, _out=_rsp.vanId||null, _go=`if(!_bkV2.vanAssignMode){bookingV2ToggleVanMode();return;}`;
                if(_own && _own===_out) return loc+`<span class="t2-rtft" onclick="event.stopPropagation();${_go}bookingV2AssignVanReturnSplit('${bk.id}',${a.idx},'','${date}')" style="background:#2C5F94;cursor:pointer" title="${vanMode?'แถวนี้กลับกับรถขาไปของตัวเอง · คลิกเพื่อยกเลิก':'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'}">&#8617; กลับคันเดิม &#10003;</span>`;
                if(_own){ const vn=(vehGet(_own)||{}).name||_own; return loc+`<span class="t2-rtft" style="background:#0F6E56" title="รถกลับ: ${esc(vn)} · ส่งที่ ${esc(_sbDrop||'')}">&#8617; กลับ ${esc(vn)}</span>`; }
                const _same=_out ? `bookingV2AssignVanReturnSplit('${bk.id}',${a.idx},'${_out}','${date}')` : `bookingV2SetReturnSameVan('${bk.id}',true,'${date}')`;
                return loc+`<br><span class="t2-rb" style="background:#FBE3E1;color:#C0392B;font-weight:700;white-space:nowrap" title="ส่งกลับคนละที่กับตอนรับ · ยังไม่จัดรถกลับ">⚠ ยังไม่จัดรถกลับ</span> <span class="t2-rb" onclick="event.stopPropagation();${_go}${_same}" style="background:${vanMode?'#EAF1FA':'#EFE7D6'};color:${vanMode?'#2C5F94':'#8A6A1A'};white-space:nowrap;cursor:pointer;font-weight:700" title="${vanMode?'แถวนี้กลับกับรถขาไปของตัวเอง ไปส่งจุดใหม่':'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'}">↩ กลับคันเดิม${vanMode?'':' (เปิด Van)'}</span>`;
              }   /* §ovnOutNoRet · วันขาไปค้างคืน · ไม่มีรถกลับวันนี้ ป้าย OVN บอกวันกลับอยู่แล้ว */
              if(_ri.selfRet) return loc+`<span class="t2-rtft" style="background:#6B7280" title="จุดส่งกลับเป็นท่าเรือ self-arrive · ลูกค้าเดินทางกลับเอง ไม่ต้องจัดรถ">&#8617; ลูกค้ากลับเอง</span>`;
              if(_ri.arranged){ const vn=_ri.retId?((vehGet(_ri.retId)||{}).name||_ri.retId):''; return loc+`<span class="t2-rtft" style="background:#0F6E56" title="รถกลับ: ${esc(vn)} · ส่งที่ ${esc(_ri.drop||'')}">&#8617; กลับ ${esc(vn)}</span>`; }
              if(_ri.sameVan) return loc+`<span class="t2-rtft" onclick="event.stopPropagation();if(!_bkV2.vanAssignMode){bookingV2ToggleVanMode();return;}bookingV2SetReturnSameVan('${bk.id}',false,'${date}')" style="background:#2C5F94;cursor:pointer" title="${vanMode?'รถขาไปพากลับ · ส่งจุดใหม่ · คลิกเพื่อยกเลิก':'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'}">&#8617; กลับคันเดิม &#10003;</span>`; return loc+`<br><span class="t2-rb" style="background:#FBE3E1;color:#C0392B;font-weight:700;white-space:nowrap" title="ส่งกลับคนละที่กับตอนรับ · ยังไม่จัดรถกลับ">⚠ ยังไม่จัดรถกลับ</span> <span class="t2-rb" onclick="event.stopPropagation();if(!_bkV2.vanAssignMode){bookingV2ToggleVanMode();return;}bookingV2SetReturnSameVan('${bk.id}',true,'${date}')" style="background:${vanMode?'#EAF1FA':'#EFE7D6'};color:${vanMode?'#2C5F94':'#8A6A1A'};white-space:nowrap;cursor:pointer;font-weight:700" title="${vanMode?'รถขาไปพากลับเอง ไปส่งจุดใหม่ (ไม่ต้องจัดรถคันอื่น)':'เปิดโหมด Van ก่อนถึงจะจัดรถกลับได้ · คลิกเพื่อเข้าโหมด Van'}">↩ กลับคันเดิม${vanMode?'':' (เปิด Van)'}</span>`; })() : '';
        // §OVN return day — there is no pickup, so the hotel only appears if we print it HERE. Without this
        // the row showed the OVN chip and nothing else: the driver had a passenger and nowhere to take her.
        const _ovnDropTxt = (_ovTrip && _ovTrip.ovnLeg)
          ? `<div style="font-weight:700;color:#1B2A55">${esc(bk.dropoffHotelName || bk.hotelName || bk.pickup || '—')}</div><div style="font-size:10px;color:#8a5500">&#8617; ส่งกลับ · มาจากเกาะ</div>`
          : '';
        const sendBack = [_ovSB, _ovnDropTxt, _sbBase].filter(Boolean).join('') || '—';
        const _tmR=(typeof tmIsRanongRoute==='function') && tmIsRanongRoute(r.routeId) && !r.cxl && !_whoSplit;   /* §tmPax · เส้นทางท่าระนอง · แถวกางออกเป็นตารางกรอก ตม. */
        const _pxOpen = !!(window._tmPaxOpen && window._tmPaxOpen[rowId]);   /* §tmPax2 · กางค้างไว้ข้ามการวาดใหม่ */
        const _pxDisp = _pxOpen ? 'table-row' : 'none';
        const expandRow = (a.first && _tmR) ? `
          <tr id="${rowId}" class="t2-paxrow" style="display:${_pxDisp}"><td colspan="${COLN}">${tmGridHtml(bk)}</td></tr>`
        : (a.first && others.length) ? `
          <tr id="${rowId}" class="t2-paxrow" style="display:${_pxDisp}"><td colspan="${COLN}">
            <div class="t2-paxttl">Passengers · ${others.length+1}</div>
            <div class="t2-paxlist">
              <span><b>${esc(lead)}</b> <span class="t2-natl">lead</span></span>
              ${others.map(p=>`<span>${esc(p.name)}${p.nationality?` <span class="t2-natl">${esc(p.nationality)}</span>`:''}</span>`).join('')}
            </div>
          </td></tr>` : '';
        // Partial-cancel / no-show badge for THIS trip date (from bk.partialCancels)
        let pcBadge='';
        {
          const pcs=(bk.partialCancels||[]).filter(pc=>(pc.date||'')===date);
          if(pcs.length){
            let ns=0, other=0; const tips=[];
            pcs.forEach(pc=>{ const n=pc.count||Object.values(pc.paxRemoved||{}).reduce((s,v)=>s+(+v||0),0); if(pc.category==='no_show') ns+=n; else other+=n; const cc=pc.charged&&pc.charged.count; const money=(cc!=null)?('charge '+(cc||0)+' · waive '+((pc.waived&&pc.waived.count)||0)+(pc.refund>0?(' (refund ฿'+Math.round(pc.refund).toLocaleString()+')'):'')):(pc.refundMode==='refund'?(' · refund ฿'+Math.round(pc.refund||0).toLocaleString()):' · no refund'); tips.push((pc.categoryLabel||pc.category||'reduced')+' −'+n+' · '+money); });
            const tip=tips.join(' · ');
            if(ns>0)    pcBadge+=`<span class="t2-nsbadge" title="${esc(tip)}">No show ${ns}</span>`;
            if(other>0) pcBadge+=`<span class="t2-redbadge" title="${esc(tip)}">&minus;${other} pax</span>`;
          }
        }
        const _rg=a.g; const _rgc=_rg?groupColor[_rg]:null;
        const _selRow=vanMode&&window._bkV2VanSel&&window._bkV2VanSel[a.key];
        // Tint each row by its boat + left accent bar — in Boat Assign mode (any time · helps with 5+ boats while assigning),
        // in Van Assign mode (so the boat split is still visible while arranging vans · van-group color overrides once grouped),
        // and in the normal manifest only when 2+ boats split the trip. Lightest tint (fill barely visible · accent bar carries the cue).
        const _rowBid = a.boatId || (typeof bkOpsRead==='function' ? bkOpsRead(r.bk, date) : (r.bk.ops||{})).boatId;   // per-day boat · §boatSplit
        const _boatRowStyle = ((boatMode || _multiBoat || vanMode) && !_rgc && _rowBid) ? (function(){ const c=bookingV2BoatAvatarColor(_rowBid); return ` style="background:${_bkV2Soft(c,0.95)};box-shadow:inset 5px 0 0 ${c}"`; })() : '';
        const _bSelRow = boatMode && (window._bkV2BoatSel||{})[bk.id];   // ticked for bulk boat-assign
        /* §splitPickTime · แถวแยกรับที่มีโรงแรมของตัวเอง อ่าน/เขียนเวลาที่ vanSplits[i].pickTime ไม่ใช่ช่องของทั้งใบ */
        const _spObj = a.split ? ((bkOpsRead(bk,date).vanSplits||[])[a.idx]||null) : null;
        const _spOwn = bkSplitOwnPick(_spObj);
        const _bkFin = (typeof bkOpsRead==='function'?bkOpsRead(bk,date).pickupTimeFinal:(bk.ops&&bk.ops.pickupTimeFinal))||'';
        const _tmVal = _spOwn ? bkSplitPickTime(_spObj) : _bkFin;
        const _tmFallback = (_spOwn ? _bkFin : '') || r.pickupTime || bk.pickupTime || '';
        const _tmSet = _spOwn ? `bookingV2SetSplitPickTime('${esc(bk.id)}',${+a.idx},this.value,'${esc(date)}')` : `bookingV2SetPickupFinal('${esc(bk.id)}',this.value,'${esc(date)}')`;
        // Van indicator · shown in Boat Assign mode (under TIME) so you can see which van each booking is on while assigning boats · color per van
        /* §rawaiPier · โปรแกรมที่ออกตามเวลาลูกค้า · เวลาออกเรือของบุคกิ้งนี้ อยู่ใต้เวลารับ */
        const _depHtml = (_rwFlex.on && !r.cxl && !r.ovnHoldRow && (!a.split || !a.idx)) ? (function(){ const v=laBkDepartTime(bk,date);
          return `<div class="t2-dep${v?'':' need'}" onclick="event.stopPropagation()" title="เวลาออกเรือที่ลูกค้าเลือก · ขึ้นในใบงานรถและใบงานไกด์"><span>ออกเรือ</span><input type="time" value="${esc(v)}" onchange="bookingV2SetDepartTime('${esc(bk.id)}',this.value,'${esc(date)}')"></div>`; })() : '';
        let _vanChipHtml='';
        if(boatMode && !vanMode && bk.ops){   /* §vanBoatBoth · มีคอลัมน์ Van อยู่แล้ว */
          const _mkVanChip=(vid,grp,pax)=>{ const vn=vid?(((typeof vehGet==='function'?vehGet(vid):null)||{}).name||vid):(grp?('กรุ๊ป '+grp+' · ยังไม่เลือกรถ'):''); if(!vn) return ''; const c=(vid&&vanColor[vid])?vanColor[vid]:['#EFEDE6','#8a877e']; const lbl=vn+(pax!=null?(' ·'+pax):''); return `<span style="display:inline-flex;align-items:center;gap:3px;background:${c[0]};color:${c[1]};font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:5px;white-space:nowrap;${vid?'':'border:1px dashed #cfc8c0'}">&#128656; ${esc(lbl)}</span>`; };
          const _dayOps = (typeof bkOpsRead==='function') ? bkOpsRead(bk, date) : (bk.ops||{});   // per-day van
          let _vc=[];
          if(Array.isArray(_dayOps.vanSplits) && _dayOps.vanSplits.length){
            // แถวถูกกางเป็น 1 แถวต่อ 1 split แล้ว → โชว์เฉพาะรถของแถวนั้น (เดิมยกมาทั้ง 3 คันซ้ำทุกแถว)
            const _s = a.split ? _dayOps.vanSplits[a.idx] : null;
            _vc = (_s ? [_mkVanChip(_s.vanId, _s.vanGroup, _s.pax)]
                      : _dayOps.vanSplits.map(s=>_mkVanChip(s.vanId, s.vanGroup, s.pax))).filter(Boolean);
          }
          else if(_dayOps.vanId){ _vc=[_mkVanChip(_dayOps.vanId, _dayOps.vanGroup, null)]; }
          else if(_dayOps.vanGroup){ _vc=[_mkVanChip(null, _dayOps.vanGroup, null)]; }
          if(_vc.length) _vanChipHtml=`<div style="margin-top:4px;display:flex;flex-wrap:wrap;gap:3px">${_vc.join('')}</div>`;
        }
        // priority: van group color → van selection → boat-assign selection → boat tint (grouping/selecting always wins over the boat cue)
        const _splitAccent = a.split ? (function(){ const c=_tog||_bkV2SplitColor(bk.id); return ` style="background:${c}0D;box-shadow:inset 4px 0 0 ${c}"`; })() : '';   // §altPickups · same-booking highlight (per-booking color) on split rows
        const _rowStyle=_rgc?(vanMode?` style="background:${_rgc[0]};box-shadow:inset 4px 0 0 ${_rgc[1]}"`:` style="background:${_bkV2Soft(_rgc[0])}"`):(_selRow?' style="background:#EEF5FC"':(_bSelRow?' style="background:#E8F1FB;box-shadow:inset 5px 0 0 #185FA5"':(_boatRowStyle||_splitAccent)));
        const _ckLost=(!r.cxl && typeof ckLostByType==='function')?ckLostByType(bk,date):null;
        const _ckNsCls=(_ckLost && _ckLost.total>0)?' t2-cklost':'';   // §check-in · มีคนไม่ได้เดินทาง → ไฮไลต์แดง
        const _unassignedCls=(_hasGroups && !a.g && !r.cxl && !a.own && !a.gone && !_partnerPickup(r))?' t2-unassigned':'';
        const _novanCls=(vanMode && a.g>0 && !_grpVan[a.g] && !r.cxl)?(' t2-novan'+(_novanLast[a.g]===a.key?' t2-novan-last':'')):'';   // red frame · group has no van picked yet (bottom border only on the last member → one big box, no internal lines)
        const _tbBadge=(typeof tbOf==='function' && tbOf(bk,date))?('<div class="t2-movedin" style="background:#FFF1DE;color:#7A4300;border-color:#F0C37A;cursor:pointer" onclick="event.stopPropagation();tbOpen(\''+esc(bk.id)+'\',\''+date+'\')" title="'+esc('ออกเรือแล้วกลับเข้าท่า · '+(TB_REASON[tbOf(bk,date).reason]||'')+(tbOf(bk,date).note?(' · '+tbOf(bk,date).note):'')+' · เงิน: '+tbMoneyLbl(tbOf(bk,date)))+'">&#9973; กลับเข้าท่า · '+esc(tbMoneyLbl(tbOf(bk,date)))+'</div>'):'';   /* §turnBack */
        const _movedBadge=(bk.rebook && bk.rebook.to===date)?`<div class="t2-movedin" title="Rescheduled from ${esc(bk.rebook.from)}${bk.rebook.reason==='weather'?' due to weather':(bk.reschedule&&bk.reschedule.reason?(' · '+esc(bk.reschedule.reason)):'')}">&#8617; Moved from ${esc(String(bk.rebook.from).slice(5))}${bk.rebook.reason==='weather'?' · weather':''}</div>`:'';   // shown in the Special-request column (its own line)
        const _altPicks=(Array.isArray(bk.altPickups)?bk.altPickups.filter(a=>(a.who||'').trim()||(a.place||'').trim()||a.area||a.areaId):[]);   // §altPickups · รับหลายจุด
        const _altPickBadge=_altPicks.length?`<div class="t2-altpick" title="รับหลายจุด:${_altPicks.map(a=>' '+(Math.max(1,parseInt(a.qty)||1))+'คน '+((a.who||'').trim()||'')+(a.zone?(' ['+a.zone+']'):'')+' → '+((a.place||'').trim()||a.area||'?')).join(' ·')}">รับหลายจุด (${_altPicks.length})</div>`:'';
        // §split-pickup indicator → ย้ายมาโชว์ในคอลัมน์ Special request (เดิมอยู่ข้างชื่อ · รก) · ต่อ split allocation row
        const _splitBadge = (a.split && a.bsplit) ? `<div class="t2-altpick" title="กรุ๊ปใหญ่ · แยกลงเรือ ${a.bsN} ลำ · บุคกิ้งเดียวกัน ${esc(bk.voucherRef||bk.id)} — เงินและใบวางบิลยังเป็นใบเดียว">&#128676; แยกลงเรือ · ลำ ${a.idx+1}/${a.bsN}</div>`
          : (a.split && !_tog) ? `<div class="t2-altpick" title="แยกรับหลายจุด · บุคกิ้งเดียวกัน ${esc(bk.voucherRef||bk.id)}${a.pick&&!a.pick.main&&a.pick.who?(' · '+esc(a.pick.who)):''}">${a.pick&&a.pick.main?'จุดหลัก':'แยกรับ'} · เดียวกัน ${esc(bk.voucherRef||bk.id)}${a.pick&&!a.pick.main&&a.pick.who?(' · '+esc(a.pick.who)):''}</div>` : '';
        const _2nd = a.split && !a.first;   // a non-first split allocation row → hide booking-level cells (Pay/Total/Voucher/Add-on) to avoid duplicating them across the split rows
        const _oth=(typeof bookingV2OtherSales==='function')&&bookingV2OtherSales(bk);   /* §salesDim */
        return {g:a.g, boat:_rowBid||'', bkid:bk.id, ovnBack:!!(a.ovnBack&&!a.g), gone:!!(a.gone&&!a.g&&!a.ovnBack&&!a.own), head:a.head, html:`
          <tr class="t2-row${r.cxl?' t2-cxl':''}${_oth?' t2-othsales':''}${_tmR?' t2-full':''}${_ckNsCls}${_unassignedCls}${_novanCls}${_btLkCls(bk.id)}${(typeof bkUpgPromise==='function' && bkUpgPromise(bk,date))?' t2-upgpr':''}${(typeof bookingV2B2CRowFlag==='function')?bookingV2B2CRowFlag(bk):''}"${_rowStyle} data-al="${esc(a.key)}">
            <td>${(bk.voucherRef && bk.voucherRef.trim().toLowerCase()!==String(lead||'').trim().toLowerCase())?(a.split?`<span class="t2-mono t2-vch" title="${esc(bk.voucherRef)} · แยกรับหลายจุด (บุคกิ้งเดียวกัน)" style="color:${_tog||_bkV2SplitColor(bk.id)};font-weight:800;border:1px solid ${_tog||_bkV2SplitColor(bk.id)}55;background:${_tog||_bkV2SplitColor(bk.id)}12;border-radius:5px;padding:1px 5px">&#128279; ${esc(bk.id.startsWith('b2c_')?bookingV2DisplayCode(bk):bk.voucherRef)}</span>`:`<span class="t2-mono t2-vch${(_tmR && typeof tmQrStatus==='function')?({ok:' t2-vqr-ok',pt:' t2-vqr-pt'}[tmQrCls(tmQrStatus(bk))]||''):''}"${_tmR?(' data-tmqrv="'+esc(bk.id)+'"'):''} title="${esc(bk.voucherRef)}">${esc(bk.id.startsWith('b2c_')?bookingV2DisplayCode(bk):bk.voucherRef)}</span>`):'<span class="t2-dim">—</span>'}${bk.id.startsWith('b2c_')?/* §b2cSyncMark · the mark that says the booking was synced from the website · the logo only, so the column edge does not cut it */'<span class="t2-synced" title="'+laT('ซิงก์มาจากเว็บ Love Andaman')+'">'+bookingV2B2CMark(11)+'</span>':''}${(typeof bookingV2AgentMade==='function' && bookingV2AgentMade(bk))?`<div class="t2-made" title="${laT('Agent ลงใบนี้เองผ่านระบบออนไลน์')}"><svg viewBox="0 0 16 16" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="8" cy="8" r="6.4"/><path d="M1.6 8h12.8M8 1.6c4 4 4 8.8 0 12.8M8 1.6c-4 4-4 8.8 0 12.8"/></g></svg>Agent</div>`:''}${(_tmR && !r.cxl && typeof bkOtherTripsChip==='function')?(function(){ var x=bkOtherTripsChip(bk,date,rid,true); return x?('<div class="t2-vnx">'+x+'</div>'):''; })():''}</td>
            <td class="t2-ag" style="${bk.agentId?'padding:0':''}">${(bk.agentId && /^b2c_/.test(String(bk.id||'')))?`<div onclick="event.stopPropagation();bookingV2AgentColorEdit('${bk.agentId}',event)" title="Love Andaman &middot; ${laT('ขายเอง (B2C)')}${(function(){ if(typeof bookingV2B2CChannel!=='function') return ''; const _c=bookingV2B2CChannel(bk); return _c?(' &middot; '+laT('ลูกค้าทักมาทาง')+' '+_c.label):''; })()} &middot; ${laT('คลิกเปลี่ยนสีประจำเอเยนต์ (ใช้ที่หน้าอื่น)')}" style="${laAgencyTabStyle()}cursor:pointer" class="la-agtab">${laAgencyTabInner(22,{tile:40})}</div>`   /* §agTab */:(bk.agentId&&_oth&&!(typeof window.laSeeOtherAgents==='function'&&window.laSeeOtherAgents()))?`<div class="t2-agother" title="${laT('Agent ของเซลล์คนอื่น')}">${laT('Agent อื่น')}</div>`   /* §salesDim · ซ่อนแค่ชื่อ เหมือนหน้ามือถือ */:bk.agentId?(()=>{const _ac=bookingV2AgentColor(bk.agentId);return `<div onclick="event.stopPropagation();bookingV2AgentColorEdit('${bk.agentId}',event)" title="${esc(norm.agentName)}${(function(){ if(typeof bookingV2B2CChannel!=='function') return ''; const _c=bookingV2B2CChannel(bk); return _c?(' · '+laT('ลูกค้าทักมาทาง')+' '+_c.label):(/^b2c_/.test(String(bk.id||''))?' · '+laT('ขายเอง (B2C)'):''); })()} · ${laT('คลิกเปลี่ยนสี · Alt+คลิก = สีอัตโนมัติ')}" style="background:${_ac};color:${bookingV2ContrastInk(_ac)};margin:2px 3px;padding:11px 11px;border-radius:8px;font-weight:600;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px;box-shadow:0 1px 2px rgba(0,0,0,.10)">${esc(norm.agentName)}</div>`;})():`<span class="t2-agency">${esc(norm.agentName)}</span>`}</td>
            <td class="t2-cu${_tog?' t2-tgcell':''}">${_tog?`<span class="t2-tog fl" style="--tgc:${_tog}" data-tog="${esc(bk.id)}" data-al="${esc(a.key)}" data-d="${esc(date)}" onmouseenter="bookingV2TogShow(this)" onmouseleave="bookingV2TogHide()" onclick="event.stopPropagation();bookingV2TogShow(this,true)">&#128101; Together</span>`:''}
              ${(function(){ var _ut=bkUpgTripOn(bk, date, rid); if(!bkUpgActive(_ut)) return ''; var _u=_ut.upg;
                return `<span class="t2-upgfrom${_u.kind==='promise'?' pr':''}" data-upgfrom="${esc(_u.fromRouteId)}" title="${esc((_u.kind==='promise'?('★ Guaranteed boat '+bkUpgBoatNm(_u.boatId)+' · '):'')+'Upgrade · '+bkUpgRouteName(_u.fromRouteId)+' > '+bkUpgRouteName(_u.toRouteId)+' · '+(_u.reason||'')+(_u.charge>0?(' · +THB '+Number(_u.charge).toLocaleString()):' · no charge')+(_u.by?(' · '+_u.by):''))}">${_u.kind==='promise'?'<i class="st" aria-hidden="true">&#9733;</i>':''}&#10548; ${laT('จาก')} ${esc(bkUpgRouteName(_u.fromRouteId))}</span>`; })()}
              ${(function(){ var _rs=bk.ops&&bk.ops.reconfirm&&bk.ops.reconfirm.status; if(_rs){ var _c=(typeof rcStateColor==='function')?rcStateColor(_rs):'#F6E27A'; var _ik=(typeof bookingV2ContrastInk==='function')?bookingV2ContrastInk(_c):'#000'; var _sl=(typeof _rcStateOf==='function')?_rcStateOf(bk).l:''; return `<span class="t2-lead" style="background:${_c};color:${_ik};padding:1px 7px;border-radius:5px" title="${esc(lead)} · Re-confirm: ${esc(_sl)}">${esc(lead)}</span>`; } return `<span class="t2-lead" title="${esc(lead)}">${esc(lead)}</span>`;   /* §btClip */ })()}${pcBadge}${(function(){var _el=(typeof bookingV2EditLockActive==='function')&&bookingV2EditLockActive(bk);return _el?`<span title="${esc(_el.by)} กำลังแก้ไขอยู่ (~${_el.mins} นาที)" style="background:#E7F0FC;color:#185FA5;font-size:8px;font-weight:700;padding:1px 5px;border-radius:3px;letter-spacing:.04em;margin-left:4px">&#9999; ${esc(_el.by)} แก้อยู่</span>`:'';})()}${bk.status==='pending_approval'?`<span title="เกิน capacity · รอผจก.อนุมัติ" style="background:#FCEBEB;color:#A32D2D;font-size:8px;font-weight:700;padding:1px 5px;border-radius:3px;letter-spacing:.04em;margin-left:4px">รออนุมัติ</span>`:''}${(bk.pickupSelf && r.zone!=='NoTransfer' && r.zone!=='NT')?`<span title="${esc(bookingV2SelfLegTip(bk,date))}" style="background:#F3E8FF;color:#5B289A;font-size:8px;font-weight:700;padding:1px 5px;border-radius:3px;letter-spacing:.04em;margin-left:4px;cursor:help">🚶 ${bookingV2SelfLegLabel(bk,date)}</span>`:''}${(function(){ if(r.cxl||!bk.agentId||typeof docCheckStatus!=='function') return ''; var _st=docCheckStatus(bk); var _nf=(bk.attachments||[]).length; var _m={verified:['#E6F5EA','#1B7F4B','✅','เอกสารตรวจแล้ว'],issue:['#FCEBEB','#B5271F','⚠','เอกสารมีปัญหา'],pending:['#FFF6E0','#8A5B00','📎','รอตรวจเอกสาร ('+_nf+' ไฟล์)']}[_st]; if(!_m) return ''; return `<span onclick="event.stopPropagation();tsGoDoc('${esc(bk.id)}','${esc(date)}')" title="${esc(_m[3])} · คลิกไปตรวจเอกสาร" style="background:${_m[0]};color:${_m[1]};font-size:8px;font-weight:700;padding:1px 5px;border-radius:3px;letter-spacing:.04em;margin-left:4px;cursor:pointer">${_m[2]}${_st==='pending'?(' '+_nf):''}</span>`; })()}${(function(){ if(r.cxl||typeof bookingV2FindDuplicateBookings!=='function')return''; const _dd=bookingV2FindDuplicateBookings(bk,bk.id); if(!_dd.length)return''; const _vc=_dd.map(x=>x.bk.voucherRef||x.bk.code||x.bk.id).slice(0,3).join(', '); const _rs=[...new Set(_dd.reduce((a,x)=>a.concat(x.reasons),[]))].join(' · '); return `<span title="อาจเป็นการลงซ้ำกับ: ${esc(_vc)} (${esc(_rs)}) — ตรวจสอบ/ลบตัวซ้ำ" style="background:#FBE9D6;color:#9A5B00;font-size:8px;font-weight:700;padding:1px 5px;border-radius:3px;letter-spacing:.04em;margin-left:4px;cursor:help">&#9888; อาจซ้ำ</span>`; })()}${r.cxl?`<span class="t2-cxlbadge" title="${bk.cancellation?('Cancelled · '+(bk.cancellation.chargeType==='full'?'Full charge':bk.cancellation.chargeType==='partial'?'Partial charge':'No charge')+(bk.cancellation.reason?' · '+esc(bk.cancellation.reason):'')):'Cancelled'}">CXL</span>`:''}${(!r.cxl && typeof ckNoShowBadge==='function')?ckNoShowBadge(bk,date):''}${r.cxl?'':_btDrawTag(bk.id)}
              ${(function(){ const _lo=_tmR
                  /* §tmBtn (2026-11-06) · owner "ปรับตัวที่เป็น กด + จำนวนลูกค้าที่ต้องใส่รายชื่อ ของระนอง กับตัวเตือนเอกสาร ตม." · เดิม 3 ชิ้นเรียงกัน (+N · ตม. · ป้ายขาด) ซ้ำซ้อน
                     ตอนนี้ปุ่มเดียว: 🪪 ตม. ขาด 2/10 คน (เหลือง) / ✓ ครบ (เขียว) · กดกางตารางกรอก · จำนวนคนอยู่ในปุ่ม ไม่ต้องมี +N แยก */
                  ? (function(){ const _st=(typeof tmBkStatus==='function')?tmBkStatus(bk):{n:0,miss:0}; const _ok=!_st.miss; const _tms=(typeof tmBtnState==='function')?(tmBtnState(bk)||'zero'):(_ok?'ok':'miss');
                      return `<button class="t2-more t2-tmgo" data-tm="${_tms}" title="${_ok?'ข้อมูล ตม. ครบทุกคน · กดเพื่อดู/แก้':('ข้อมูล ตม. ยังไม่ครบ '+_st.miss+' คน · กดเพื่อกรอก')}" onclick="event.stopPropagation();bookingV2Tab2TogglePax('${rowId}')"><span id="${rowId}-ic" style="display:inline-block${_pxOpen?';transform:rotate(180deg)':''}">▾</span> <span data-tmchip="${esc(bk.id)}" data-tmbare="1">${tmChip(bk,true)||('ตม. · '+(others.length+1)+' คน')}</span></button>`; })()
                  : (others.length?`<button class="t2-more" onclick="event.stopPropagation();bookingV2Tab2TogglePax('${rowId}')"><span id="${rowId}-ic" style="display:inline-block${_pxOpen?';transform:rotate(180deg)':''}">▾</span> +${others.length}</button>`:'<span class="t2-dim t2-leadonly">lead only</span>');
                /* §tripNext · มีทริปอื่น → บรรทัดที่สองเป็นแถวเดียว [lead only / +N][→ วัน ทริป] ชื่อทริปยาวตัดด้วย … ไม่ดันแถวให้สูงขึ้น */
                const _nx=(!r.cxl && !_tmR && typeof bkOtherTripsChip==='function')?bkOtherTripsChip(bk,date,rid):'';   /* §btNxVc · แถวระนอง: ป้ายทริปต่อเนื่องย้ายไปใต้เลข VC */
                /* §together · ป้าย Together ลอยที่มุมบนของช่องลูกค้า (เหมือนป้าย ⚠ รถกลับ) · อยู่ต้น <td> ข้างบน · บรรทัดนี้ไม่มีแล้ว */
                const _spc='';
                const _lo2=_whoSplit?'':_lo;
                /* §tmBtnLine (2026-11-06) · owner "เอาไว้ใต้ชื่อ เผื่อกรณีลูกค้ามีเบอร์โทรจะเห็น" · ปุ่ม ตม. ของแถวระนองลงบรรทัดใหม่เสมอ ไม่เบียดชื่อ/เบอร์ */
                return (_nx||_spc||_tmR)?('<div class="t2-cul2'+(_tmR?' t2-tmline':'')+'">'+_lo2+_spc+((_tmR && typeof tmMissHtml==='function')?('<span class="t2-tmmiss" data-tmmiss="'+esc(bk.id)+'">'+tmMissHtml(bk)+'</span>'+((typeof tmQrHtml==='function')?tmQrHtml(bk):'')):'')+_nx+'</div>'):_lo2; })()}
            </td>
            ${a.split
              ? (function(){ const _b=a.bd||{ad:a.head,chd:0,inf:0,foc:0};   /* §pax breakdown · เดิมยัดทั้งก้อนลง AD แล้ว CHD/INF/FOC ฮาร์ดโค้ด 0 → เด็กกลายเป็นผู้ใหญ่ */
                  const _t="แยกรับ "+a.head+" คน · "+PAX_K.filter(k=>_b[k]).map(k=>_b[k]+" "+PAX_LBL[k]).join(" · ")+" (บุคกิ้งเดียวกัน)";
                  const _cell=(k,on)=>'<td class="t2-c t2-mono'+(_b[k]?'':' t2-dim')+'"'+((_b[k]&&on)?(' style="'+on+'"'):'')+' title="'+_t.replace(/"/g,'&quot;')+'">'+(_b[k]||0)+'</td>';
                  return _cell("ad","color:#5B289A;font-weight:700")+_cell("chd","color:#5B289A;font-weight:700")+_cell("inf","color:#5B289A;font-weight:700")+_cell("foc","color:#A32D2D;font-weight:700");
                })()
              : (function(){
                  /* §check-in · ช่อง pax โชว์ "เดินทางจริง" · ยอดจองเดิมอยู่ใต้แบบจางๆ (ยอดจอง/ราคาไม่ถูกแก้ · แค่แสดงผล) */
                  const _L=(typeof ckLostByType==='function')?ckLostByType(bk,date):null;
                  const _cell=(k)=>{ const bkd=P(r.pax,k);
                    if(!_L || _L.total<=0){ return `<td class="t2-c t2-mono">${bkd?(k==='foc'?`<span style="color:#A32D2D">${bkd}</span>`:bkd):'<span class="t2-dim">0</span>'}</td>`; }
                    const left=(typeof ckPaxLeft==='function')?ckPaxLeft(bk,date,k,bkd):bkd;
                    if(left===bkd){ return `<td class="t2-c t2-mono">${bkd?(k==='foc'?`<span style="color:#A32D2D">${bkd}</span>`:bkd):'<span class="t2-dim">0</span>'}</td>`; }
                    return `<td class="t2-c t2-mono" title="จองมา ${bkd} · เดินทางจริง ${left}"><span style="color:${left?'#A32D2D':'#c8c6be'};font-weight:700">${left}</span><div style="font-size:9px;color:#c2c0b7;line-height:1.1;margin-top:1px;text-decoration:line-through">${bkd}</div></td>`; };
                  return _cell('ad')+_cell('chd')+_cell('inf')+_cell('foc');
                })()}
            <td class="t2-mono t2-tm">${r.ovnHoldRow?`<span class="t2-ovnh">&#127765; \u0e04\u0e49\u0e32\u0e07\u0e40\u0e01\u0e32\u0e30 \u00b7 \u0e27\u0e31\u0e19\u0e17\u0e35\u0e48 ${r.ovnHoldRow.day}/${r.ovnHoldRow.days}</span><span class="t2-ovnh2">${r.ovnHoldRow.pax} \u0e04\u0e19\u0e2d\u0e22\u0e39\u0e48\u0e1a\u0e19\u0e40\u0e01\u0e32\u0e30</span>`:(_ovTrip&&_ovTrip.ovnLeg)?'<span style="color:#8a5500;font-weight:600">&#8617; ไม่มีขารับ</span>':bk.pickupSelf?'<span style="color:#5B289A;font-weight:700" title="ขาไปลูกค้ามาเองที่ท่าเรือ · ไม่มีรถไปรับ">&#128694; มาเอง</span>':vanMode?`<input type="text" value="${esc(_spOwn?_tmVal:(_tmVal||_tmFallback))}" placeholder="${esc(_tmFallback||'เวลา')}" onclick="event.stopPropagation()" oninput="${_tmSet}" title="${_spOwn?'เวลารับของจุดแยกรับนี้ · ไม่กระทบจุดหลัก':'เวลารับของโรงแรมนี้'}" style="border:1px solid var(--border);border-radius:6px;padding:2px 5px;font-size:10px;font-family:'DM Mono',monospace;width:98px;box-sizing:border-box">`:(function(){const orig=r.pickupTime||bk.pickupTime||''; const fin=_spOwn?(_tmVal||_bkFin):_bkFin; if(fin && fin!==orig){ /* §เวลารับที่แก้แล้ว · เดิมต่อท้ายบรรทัดเดียวกัน "06.30 (07:30-07:45)" อ่านแวบเดียวแยกไม่ออกว่าอันไหนคือเวลาจริง → เวลาใหม่บรรทัดบน เวลาเดิมบรรทัดล่าง ตัวเล็กจางๆ */
                 return `<div style="font-weight:700;color:#0F6E56;line-height:1.25">${esc(fin)}</div>${orig?`<div style="font-size:9px;color:#b0b0a8;line-height:1.25;text-decoration:line-through" title="เวลารับเดิมก่อนแก้">${esc(orig)}</div>`:''}`; } return esc(orig||'—'); })()}${_depHtml}${_vanChipHtml}</td>
            ${vanMode?`<td class="t2-c t2-gwrap" style="background:#F3FBF7">${(typeof bookingV2VanCellHTML==='function')?bookingV2VanCellHTML(bk, r.zone, date, groupColor, rid, a.key, a.g, a.split, a.first):''}</td>`:''}
            <td class="t2-pk">${(function(){ if(a.split && a.pick && !a.pick.main && (a.pick.hotel||a.pick.areaId)){ const _pa=a.pick.areaId&&typeof bookingV2GetArea==='function'?bookingV2GetArea(a.pick.areaId):null; const _pl=a.pick.hotel||(_pa?_pa.name:'')||'—'; return `<span class="t2-pickcell" title="แยกรับ${a.pick.who?(' · '+esc(a.pick.who)):''} @ ${esc(_pl)}" style="color:#5B289A;font-weight:600">${esc(_pl)}</span>`; } if(_ovTrip && _ovTrip.ovnLeg) return '<span class="t2-pickcell" title="ขากลับ OVN · ลูกค้ากลับจากเกาะโดยเรือ · ไม่มีรถไปรับ" style="color:#8a5500;font-weight:600">&#8617; ไม่มีขารับ · มาจากเกาะ</span>';
              const _rtFt='';   /* §rtFt2 · ป้ายย้ายไปช่อง Send back */
              return ((typeof bkB2cOvrChip==='function')?bkB2cOvrChip(bk):'')+(bk.pickupSelf?bookingV2SelfPkCell(bk,date):(bk.hotelName||bk.pickup)?`<span class="t2-pickcell" title="${esc(bk.hotelName||bk.pickup)}">${esc(bk.hotelName||bk.pickup)}</span>`:'<span class="t2-needpickup" title="'+laT('ยังไม่ได้ระบุจุดรับ · กดแก้ไขเพื่อเพิ่ม')+'">&#9888; no pickup</span>')+_rtFt+((_unassignedCls && !vanMode)?`<div class="t2-unvan"><span class="nv">&#128652; ${laT('ยังไม่มีรถ')}</span><button type="button" class="pk" onclick="event.stopPropagation();if(!_bkV2.vanAssignMode)bookingV2ToggleVanMode()">+ ${laT('เลือกรถ')}</button></div>`:''); })()}</td>
            <td class="t2-c">${esc(bk.roomNumber||'')?`<span class="t2-mono t2-room" title="ห้อง ${esc(bk.roomNumber)}">${esc(bk.roomNumber)}</span>`:'<span class="t2-dim">—</span>'}</td>
            <td>${(function(){
              /* ══ §splitZone · โซนของแถวที่แยกคนออกมา ════════════════════════
                 ผู้ใช้แจ้ง 30 ก.ย. "แยกคน แล้วไม่ขึ้น Zone เช่นที่ La Green Hotel"
                 ของเดิมแถวที่ไม่ใช่จุดหลักอ่านพื้นที่จาก split อย่างเดียว
                 การแยกคนส่วนใหญ่ไม่ได้เลือกพื้นที่ใหม่ (จุดรับเดิมนั่นแหละ แค่แยกคน)
                 พอไม่มีพื้นที่ของตัวเอง เลยได้ขีดเปล่า ทั้งที่บุคกิ้งแม่รู้อยู่แล้ว
                 ตอนนี้ยืมของแม่มาโชว์ · แต่ถ้าจุดแยกไปรับคนละที่ ติดป้ายจาง ๆ ไว้
                 ว่าเป็นของแม่ ไม่ใช่การยืนยันว่าจุดนั้นอยู่พื้นที่นี้จริง              */
              const _raw=laT('จาก B2C · ยังไม่ผูกกับ pickup area ในระบบ · แก้ไข booking เพื่อเลือก area');
              const _lend=laT('พื้นที่ของบุคกิ้งแม่ · จุดแยกนี้ยังไม่ได้เลือกพื้นที่รับของตัวเอง');
              const _zt=(t,o)=>{ o=o||{};
                const st=(o.raw?'background:#F4F3EF;color:#8A887F;font-style:italic':'')
                       + (o.lend?(o.raw?';opacity:.8':'opacity:.62;font-style:italic'):'');
                const ti=[o.raw?_raw:'', o.lend?_lend:''].filter(Boolean).join(' · ');
                /* §zoneSlim · "Tub Lamu Pier (self-arrive)" → "Tub Lamu Pier" บนจอ · ชื่อเต็มยังอยู่ใน title */
                const _tv=String(t||'').replace(/\s*\((?:self[- ]?arrive|มาเอง)[^)]*\)\s*$/i,'') || t;
                return `<span class="t2-zonetag"${o.lend?' data-lend="1"':''}${st?` style="${st}"`:''} title="${ti||esc(t)}">${esc(_tv)}</span>`; };   /* §btClip */
              const _dash='<span class="t2-dim">&mdash;</span>';
              if(a.split && a.pick && !a.pick.main){
                const _sa=(a.pick.areaId&&typeof bookingV2GetArea==='function')?bookingV2GetArea(a.pick.areaId):null;
                if(_sa&&_sa.name) return _zt(_sa.name);
                const _sz=String(a.pick.zone||'').trim();
                if(_sz) return _zt(_sz);
                const _r=(typeof bookingV2SplitArea==='function')?bookingV2SplitArea(bk, a.pick, null):{name:'',area:null,inherited:false};
                if(!_r.name) return _dash;
                return _zt(_r.name, { raw:!_r.area, lend:_r.inherited });
              }
              // §Zone cell · เดิมอ่าน bk.pickupArea อย่างเดียว → booking B2C ที่ชื่อ area ไม่ตรงกับ sb_pickup_areas
              // ขึ้น "—" ทั้งที่ลูกค้าเลือก area มาแล้ว. อ่าน pickupAreaId ก่อน (ops แก้เองได้ · sync ไม่ทับ)
              // แล้วค่อย fallback เป็นข้อความดิบจาก B2C (โชว์แบบจาง = ยังไม่ผูกกับ area ในระบบ)
              /* §zonePick · กดชื่อโซนเพื่อเปลี่ยนพื้นที่รับของใบนี้ (เฉพาะคนที่แก้ใบจองได้) */
              const _zp=h=>(typeof bookingV2ZonePickOpen==='function' && typeof acctCanEditBookings==='function' && acctCanEditBookings())
                ? `<span class="t2-zonepick" onclick="event.stopPropagation();bookingV2ZonePickOpen(this,'${esc(bk.id)}','${esc(date)}')" title="${laT('กดเพื่อเปลี่ยนโซนรับ')}">${h}</span>` : h;
              const _pa=(bk.pickupAreaId&&typeof bookingV2GetArea==='function')?bookingV2GetArea(bk.pickupAreaId):null;
              if(_pa&&_pa.name) return _zp(_zt(_pa.name));
              const _rw=(bk.pickupArea||'').trim();
              if(!_rw) return _zp(_dash);
              return _zp(_zt(_rw, { raw:true }));
            })()}</td>
            <td class="t2-sbk">${sendBack==='—'?'<span class="t2-dim">—</span>':sendBack}</td>
            ${vanMode?'':(_2nd?'<td class="t2-req"></td>':`<td class="t2-req"><div class="t2-addoncell"><div class="t2-addoncell-badges">${addonBadges.join('')}${extrasChips}${b2cAddonChips}${upgradeChips}${feeChips}</div><div class="t2-addoncell-acts"><button onclick="event.stopPropagation();bookingV2ExtraAdd('${esc(bk.id)}')" title="${laT('เพิ่ม extra วันเดินทาง (ขายหน้างาน)')}" class="t2-addbtn" style="color:var(--ink-soft);font-weight:700">+</button><button onclick="event.stopPropagation();bookingV2UpgradeOpen('${esc(bk.id)}')" title="${laT('อัพเกรด/ขายเพิ่มหน้างาน')}" class="t2-addbtn t2-addbtn-up">&#11014;</button></div></div></td>`)}
            <td class="t2-req">
              ${_movedBadge}${_tbBadge}
              ${_splitBadge}
              ${_altPickBadge}
              ${reqBadges.length?`<div class="t2-rbwrap">${reqBadges.join('')}</div>`:''}
              ${allergTxt?`<div class="t2-allerg" title="Allergy: ${esc(allergTxt)}">Allergy: ${esc(allergTxt)}</div>`:''}
              ${mealNoteTxt?`<div class="t2-note" title="โน้ตอาหาร: ${esc(mealNoteTxt)}">&#127860; ${esc(mealNoteTxt)}</div>`:''}
              ${''/* §upgPay · ย้ายไปช่อง Pay แล้ว (bkUpgPayChip) */}
              ${_note?`<div class="t2-note" title="${esc(_note)}">${esc(_note)}</div>`:''}
              ${(!reqBadges.length && !allergTxt && !mealNoteTxt && !_note && !_movedBadge && !_tbBadge && !_altPickBadge && !_splitBadge)?'<span class="t2-dim">—</span>':''}
            </td>
            ${vanMode?'':(_2nd?'<td></td>':`<td${bkUpgPayChip(bk, date)?' class="t2-pyc"':''}><div class="t2-paywrap">${bookingV2PayChip(bk)}${_cot.chip}${reschCashChip}</div>${bkUpgPayChip(bk, date, 'fl')}</td>`)}
            ${vanMode?'':(_2nd?'<td class="t2-r t2-mono t2-dim" title="รวมอยู่ในแถวจุดหลัก">&#8629;</td>':`<td class="t2-r t2-mono">&#3647;${bookingV2FmtTHB(r.subtotal)}${bookingV2PaidLine(bk)}</td>`)}
            ${vanMode?'':(_2nd?'<td class="t2-c"></td>':`<td class="t2-c"><button class="t2-vcbtn" onclick="event.stopPropagation();bookingV2OpenDetail('${esc(bk.id)}')" title="Voucher · ${laT('ดูรายละเอียด booking')}" aria-label="Voucher">VC</button></td>`)}
            <td class="t2-c${(boatMode&&!rcMode&&!wxClosed)?' t2-bst':''}"${boatMode?' style="background:#F4F9FE"':''}>${(boatMode && a.split && !a.bsplit && !a.first) ? '<span class="t2-dim" title="เรือเดียวกับแถวแรกของใบนี้">&#8629;</span>' : boatMode ? `<div class="t2-bcell" style="display:flex;align-items:center;gap:7px;justify-content:flex-start;min-width:0;padding:0"><input type="checkbox" ${(window._bkV2BoatSel||{})[bk.id]?'checked':''} onclick="event.stopPropagation();bookingV2BoatSelToggle('${esc(bk.id)}')" title="ติ๊กเพื่อเลือกหลายแถว แล้วจัดลงเรือทีเดียว" style="width:15px;height:15px;cursor:pointer;flex:none;accent-color:#185FA5">${(typeof baBoatCellHTML==='function')?baBoatCellHTML(bk, rid, date, a):''}</div>` : bookingV2BoatPickWrap(bk, rid, a, r, !!(_rowBid||r.charterBoatId), (_rowBid||r.charterBoatId)?(function(){const _bid=_rowBid||r.charterBoatId; const _bn=((typeof BOATS!=='undefined'?BOATS.find(b=>b.id===_bid):null)||{}).name||_bid; const _ac=bookingV2BoatAvatarColor(_bid); const _pl=(typeof bookingV2BoatPulled==='function')&&bookingV2BoatPulled(bk,date); return `<span style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap;max-width:100%" title="${esc(_bn)}${_pl?' · ถูกถอดจาก Boat Operation · จัดเรือใหม่':' · เรือที่ขึ้น'}"   /* §btClip */><span style="width:22px;height:22px;border-radius:50%;background:${_pl?'#C0392B':_ac};color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace;flex:none">${_pl?'&#9888;':esc(bookingV2BoatInitials(_bn))}</span><span style="font-size:12px;font-weight:600;color:${_pl?'#A32D2D':'var(--ink)'};min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(_bn)}${(bk.ops&&bk.ops.upgrade)?' ⤴':''}${_pl?' <span style="font-size:9px;font-weight:700;color:#A32D2D;background:#FCEBEB;border:0.5px solid #E89A92;border-radius:4px;padding:0 4px">ถอดแล้ว</span>':''}</span>${bkSwTag(bk,date)}</span>`;})():'<span class="t2-dim">—</span>')}</td>
            ${rcMode?`<td class="t2-c" style="background:#FDFAF1">${(function(){const rc=bk.ops&&bk.ops.reconfirm;if(rc&&rc.status==='done'){let tm='';try{tm=new Date(rc.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});}catch(e){}return `<span style="display:inline-flex;align-items:center;gap:4px"><span style="background:#E1F5EE;color:#0F6E56;font-size:10px;font-weight:700;padding:2px 7px;border-radius:6px" title="re-confirmed ${esc(rc.via||'')} ${esc(tm)}">&#10003; ${rc.via==='phone'?'โทร':'list'}</span><button onclick="event.stopPropagation();bookingV2ReconfirmClear('${esc(bk.id)}')" title="ยกเลิก" style="background:transparent;border:none;color:#A32D2D;font-size:11px;cursor:pointer">&times;</button></span>`;}return `<div style="display:flex;gap:3px;justify-content:center"><button onclick="event.stopPropagation();bookingV2Reconfirm('${esc(bk.id)}','list')" style="background:#fff;border:1px solid #EAD9B0;color:#7A4A00;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:700;cursor:pointer;font-family:inherit">List</button><button onclick="event.stopPropagation();bookingV2Reconfirm('${esc(bk.id)}','phone')" style="background:#fff;border:1px solid #EAD9B0;color:#7A4A00;border-radius:6px;padding:3px 8px;font-size:10px;font-weight:700;cursor:pointer;font-family:inherit">โทร</button></div>`;})()}</td>`:''}
            ${wxClosed?`<td class="t2-c" style="background:#FBE8E4">${bookingV2WeatherInlineCell(bk.id)}</td>`:''}
          </tr>${(a.first && typeof bookingV2B2CStripRow==='function')?bookingV2B2CStripRow(bk, COLN, date):''}${expandRow}`};   /* §b2cChg · บรรทัดสรุปใต้แถว · ใบที่แยกหลายแถวขึ้นครั้งเดียว */
      });
      let body='';
      /* §unBlock (2026-10-29) · owner "ปรับตัวที่ไม่ได้จัดรถให้เห็นชัดกว่านี้ ทั้ง Classic และ Compact · แถวแบบมุมโค้ง · เว้นช่องว่างบน-ล่าง · สีสดกว่านี้"
         หัว + แถวใบที่ยังไม่มีรถ = การ์ดเดียวกัน (มุมโค้ง 12px ขอบแดง ขีดซ้าย 6px) · spacer 16px ก่อนและหลัง · ปุ่มเข้าโหมดจัดรถ */
      const _unassignedHdr=()=>{
        const waiting=alist.filter(a=>!a.g&&!a.own&&!a.ovnBack&&!a.gone&&!_partnerPickup(a.r));
        const n=waiting.length, px=waiting.reduce((s,a)=>s+a.head,0);
   /* §ovnBackBlk · ขากลับค้างคืนมีหัวของตัวเอง */
        if(!n){ const on=alist.filter(a=>!a.g&&a.own), op=on.reduce((s,a)=>s+a.head,0); if(!on.length) return '';   /* §chOwn · เหลือแต่ใบมาเอง = หัวสีกลาง ไม่ใช่การ์ดแดง */
          return `<tr class="t2-ownhd"><td colspan="${COLN}" style="background:#F5F2FB;box-shadow:inset 4px 0 0 #5B289A;padding:6px 12px;font-size:12px;color:#5B289A"><b>&#128694; ${laT('เดินทางเองที่ท่า')}</b> <span style="font-size:11px;opacity:.85">${on.length} booking · ${op} pax · ${laT('ไม่ต้องจัดรถ')}</span></td></tr>`; }
        return `<tr class="t2-unsp"><td colspan="${COLN}"></td></tr><tr class="t2-unhd"><td colspan="${COLN}"><span class="t">&#9888; ${laT('ยังไม่จัดรถ')}</span><span class="n">${n} booking · ${px} pax</span><span class="m">${laT('ลูกค้าจะไม่มีรถไปรับ — จับเข้ากลุ่มหรือเลือกรถก่อนปิดวัน')}</span>${vanMode?`<span class="h">${laT('เลือกรถในช่องรถของแถวด้านล่าง')}</span>`:`<button type="button" class="b" onclick="event.stopPropagation();if(!_bkV2.vanAssignMode)bookingV2ToggleVanMode()">${laT('จัดรถให้ใบนี้')} &rarr;</button>`}</td></tr>`; };
      // Boat Assign · per-boat cluster header (mirrors the van group header · read-only · very light tint)
      const _boatHdrRow=(bid)=>{
        const mem=alist.filter(a=>_boatId(a)===(bid||''));
        const bpax=mem.reduce((s,a)=>s+a.head,0);
        if(!bid){ return `<tr class="t2-unbhd"><td colspan="${COLN}" style="background:#FFF7E6;box-shadow:inset 4px 0 0 #E6A23C;padding:6px 12px"><span style="font-weight:700;font-size:12px;color:#9A6B00">&#9888; ยังไม่จัดเรือ</span> <span style="font-size:11px;color:#9A6B00">${mem.length} ราย · ${bpax} pax — เลือกเรือในคอลัมน์ Boat</span></td></tr>`; }
        const c=bookingV2BoatAvatarColor(bid);
        const bo=(typeof BOATS!=='undefined'?BOATS.find(b=>b.id===bid):null)||{}; const bn=bo.name||bid; const cap=laCapOn(bo,date);
        // cap check uses the boat's TRUE day-total (across all pickup zones), not just this zone's rows
        const dayPax=(typeof baAssignedPax==='function')?baAssignedPax(date,bid):bpax;
        const over=cap&&dayPax>cap; const xZone=dayPax!==bpax;
        return `<tr><td colspan="${COLN}" style="background:${_bkV2Soft(c,0.9)};box-shadow:inset 4px 0 0 ${c};padding:6px 12px">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;font-size:12px;color:${c}"><span style="width:19px;height:19px;border-radius:50%;background:${c};color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace">${esc(bookingV2BoatInitials(bn))}</span>&#128676; ${esc(bn)}</span>
            <span style="font-size:11px;color:#6a6a64">${mem.length} booking${xZone?(' · '+bpax+' โซนนี้'):''} · <b style="color:${over?'#A32D2D':c}">${dayPax}${cap?('/'+cap):''} pax</b>${over?(' <span style="color:#A32D2D;font-weight:700">เกิน '+(dayPax-cap)+'</span>'):''}</span>
            ${mem.length?`<button type="button" class="t2-bclr" onclick="event.stopPropagation();bookingV2BoatClearTrip('${esc(bid)}','${esc(date)}','${esc(rid)}')" title="${esc(laT('ถอดเรือลำนี้ออกจากทุก booking ของรอบนี้ (ทุกโซน) · กลับไปเป็นยังไม่จัดเรือ'))}">&#10005; ${laT('ถอดทั้งลำ')}</button>`:''}
          </div></td></tr>`;
      };
      /* §chSplit · วงวาดแถวเดิม ยกเป็นฟังก์ชันของรายการแถว · เหมาลำหลายลำเรียกทีละลำ · โซนอื่นเรียกครั้งเดียวเหมือนเดิม */
      const _emitRows=(L)=>{ let body=''; let _pg=null, _pb=null, _inUn=false, _inOb=false, _inGo=false;
        const _unLast=(()=>{ let k=null; L.forEach(o=>{ if(!_boatCluster && _grouped && !o.g && !o.ovnBack && !o.gone) k=o; }); return k; })();
        /* §nsGone · หัวเทาก่อนแถวใบที่ No-show/CXL ครบ (ท้ายโซน ก่อน OVN) */
        const _goneHdr=()=>{ const G=L.filter(o=>o.gone), px=G.reduce((s,o)=>s+(+o.head||0),0);
          return `<tr class="t2-unsp"><td colspan="${COLN}"></td></tr><tr class="t2-ownhd t2-gonehd"><td colspan="${COLN}" style="background:#F3F2EE;box-shadow:inset 4px 0 0 #8B909C;padding:6px 12px;font-size:12px;color:#5F6470"><b>&#10005; ${laT('No-show / ยกเลิกครบทั้งใบ')}</b> <span style="font-size:11px;opacity:.85">${G.length} booking · ${px} pax · ${laT('ไม่ต้องจัดรถ')}</span></td></tr>`; };   /* §unBlock · แถวสุดท้ายของบล็อก → มุมโค้งล่าง */
        /* §ovnBackBlk · หัวม่วงก่อนแถวขากลับค้างคืนที่ยังไม่จัดรถ (อยู่ท้ายโซน) */
        const _ovnHdr=()=>{ const L=_rowObjs.filter(o=>o.ovnBack), px=alist.filter(a=>a.ovnBack&&!a.g).reduce((s,a)=>s+a.head,0);
          return `<tr class="t2-unsp"><td colspan="${COLN}"></td></tr><tr class="t2-ownhd"><td colspan="${COLN}" style="background:#F5F2FB;box-shadow:inset 4px 0 0 #5B289A;padding:6px 12px;font-size:12px;color:#5B289A"><b>&#8617; ${laT('รับกลับจากเกาะ (OVN)')}</b> <span style="font-size:11px;opacity:.85">${L.length} booking · ${px} pax · ${laT('ไม่มีรถไปรับ · ต้องจัดรถไปส่ง')}</span></td></tr>`; };
        L.forEach(o=>{ if(!_boatCluster && _grouped && o.gone){ if(!_inGo){ if(_inUn){ body+=`<tr class="t2-unsp"><td colspan="${COLN}"></td></tr>`; _inUn=false; } body+=_goneHdr(); _inGo=true; _pg=o.g; } body+=o.html.replace('t2-unassigned',''); return; }
          if(!_boatCluster && o.ovnBack && !_inOb){ if(_inUn){ body+=`<tr class="t2-unsp"><td colspan="${COLN}"></td></tr>`; _inUn=false; } body+=_ovnHdr(); _inOb=true; _pg=o.g; body+=o.html.replace('t2-unassigned',''); return; }
          if(_inOb && !_boatCluster){ body+=o.html.replace('t2-unassigned',''); return; }
          if(_boatCluster){ if((o.boat||'')!==_pb){ body+=_boatHdrRow(o.boat); _pb=o.boat||''; } } else if(_grouped && o.g!==_pg){ if(_inUn){ body+=`<tr class="t2-unsp"><td colspan="${COLN}"></td></tr>`; _inUn=false; } if(o.g>0) body+=_grpHeaderRow(o.g)+_vsGrpRows(o.g); else if(vanMode || _hasGroups){ body+=_unassignedHdr(); _inUn=true; } _pg=o.g; }
          body+=(o===_unLast && _inUn)?o.html.replace('t2-unassigned','t2-unassigned t2-un-last'):o.html; });
        if(_inUn) body+=`<tr class="t2-unsp"><td colspan="${COLN}"></td></tr>`; return body; };
      /* §chGap (2026-11-20) · owner: "หัว Charter แบบเดิม แล้วต่อด้วยบุคกิ้ง · ถ้าไม่ใช่บุคกิ้งเดียวกันให้มีระยะห่างเล็กน้อย
         แต่ถ้าเป็นกรุ๊ปเดียวกันก็ติดกัน" (แทน §chSplit รอบแรกที่ทำแถบหัวรายลำ · owner ดูแล้วเลือกแบบนี้)
         เหมาลำหลายใบในโปรแกรมเดียวเคยเรียงติดกันใต้แถบ CHARTER อ่านเป็นคณะเดียว
         แถวของใบจองเดียวกัน (แยกลำ / แยกรถ / แถวเสริม B2C ของใบนั้น) อยู่ติดกัน · คนละใบเว้นช่อง 12px
         โหมดจัดเรือ (_boatCluster) มีหัวเรือคั่นอยู่แล้ว ไม่แตะ · ใบเดียวก็ไม่แตะ */
      const _isChtrZ = z==='__CHARTER__';
      const _chGap = (z==='__CHARTER__' && !_boatCluster) ? (()=>{ const ord=[], by={}; let _lastK=null;
          _rowObjs.forEach(o=>{ const k=(o.sub && _lastK!=null) ? _lastK : (o.bkid||''); _lastK=k; if(!by[k]){ by[k]=[]; ord.push(k); } by[k].push(o); });
          return ord.length>1 ? {ord, by} : null; })() : null;
      /* §rawaiPier (2026-12-23) · owner: "ในตาราง แบ่ง Layer ของรอบเรือ · ชื่อโปรแกรม / เวลารอบที่เรือออก / ตาราง"
         โปรแกรมที่ออกตามเวลาลูกค้า · แถวเรียงตามเวลาออก แล้วคั่นด้วยแถบรอบเรือ (เวลา · เรือ · คน · คำเตือน)
         แถบโซนของโปรแกรมแบบนี้ถูกซ่อน (ชื่อโซนไปอยู่ท้ายแถบรอบ) · โหมดจัดรถ/จัดเรือ ใช้หน้าตาเดิม */
      const _rwLayer = _rwFlex.on && !vanMode && !_boatCluster;
      if(_rwLayer){
        const _bkOf={}; list.concat(_inRows).forEach(r=>{ _bkOf[r.bk.id]=r.bk; });
        const _slots=bookingV2DepartSlots(grp, date, _rwFlex), ord=[], by={}; let _lk='';
        _rowObjs.forEach(o=>{ const b=_bkOf[o.bkid]; const k=(o.sub||!b)?_lk:laBkDepartTime(b,date); _lk=k; if(!by[k]){ by[k]=[]; ord.push(k); } by[k].push(o); });
        ord.sort((a,b)=> a===''?1 : b===''?-1 : a.localeCompare(b));
        ord.forEach(k=>{ const sl=_slots.filter(x=>x.time===k)[0]||{pax:0,bookings:0,boats:[],warns:[]};
          const bn=sl.boats.map(id=>esc(((typeof getBoat==='function'&&getBoat(id))||{}).name||id)).join(', ');
          /* owner 2026-12-23 "ใช้สีแบบไล่ระดับ" แล้ว "เอาแค่สีรอบเรือนะ" · แถบรอบไล่เฉดตามลำดับเวลาของวัน (รอบแรกอ่อน รอบถัดไปเข้มขึ้น) · แถบโปรแกรมกับแถวคงเดิม */
          const _lv=k ? (_slots.filter(x=>x.time).map(x=>x.time).indexOf(k) % 5) : 0;
          body+=`<tr class="t2-rwband lv${_lv}${sl.warns.length?' warn':''}${k?'':' none'}"><td colspan="${COLN}"><div class="zw">`
            + `<span class="zkind">รอบเรือ</span><span class="rwt">${k?esc(k):'ยังไม่ระบุเวลาออก'}</span>`
            + `<span class="rwb">${bn?('&#9973; '+bn):'ยังไม่จัดเรือ'}</span>`
            + `<span class="zsub">${sl.bookings} booking &middot; ${sl.pax} pax${_isChtrZ?' &middot; เหมาลำ':''} &middot; ${bookingV2ZoneLabel(z==='__CHARTER__'?'':z)||''}</span>`
            + (sl.warns.length?`<span class="rww">${sl.warns.map(w=>'&#9888; '+esc(w)).join(' &nbsp; ')}</span>`:(k?`<span class="rwok">&#10003; พร้อมออก</span>`:''))
            + `</div></td></tr>` + _emitRows(by[k]); });
      } else if(_chGap){
        _chGap.ord.forEach((k,i)=>{
          if(i) body+=`<tr class="t2-chgap"><td colspan="${COLN}"></td></tr>`;
          body+=_emitRows(_chGap.by[k]);
        });
      } else body+=_emitRows(_rowObjs);
      /* ══ §btTable (2026-09-04) · ทุกโซนของทริปนี้อยู่ในตารางเดียว ═══════════
         ของเดิมแยกเป็นคนละ <table> ต่อโซน · ความกว้างคอลัมน์จึงคำนวณแยกกัน
         Voucher ของ Phuket กว้าง 118px แต่ของเขาหลัก 96px ตาไล่ลงมาแล้วสะดุด
         และหัวตารางซ้ำทุกโซน กินที่ฟรีโซนละ 29px
         ยุบเป็นตารางเดียว หัวโซนกลายเป็นแถบคาดเต็มความกว้างเหมือนแถบคันรถ
         แถวและปุ่มทุกตัวเป็นของเดิมไม่ถูกแตะ (o.html เดิมทั้งดุ้น)          */
      const _isChtr = z==='__CHARTER__';
      const _zband = _isChtr
        ? `<tr class="t2-zband t2-zband-ch"><td colspan="${COLN}"><div class="zw">`
          + `<span class="zkind">${laT('เหมาลำ')}</span><span class="znm">&#128676; CHARTER</span>`
          /* §pbPax2 · ยอดเหมาลำแยกประเภทอยู่ตรงนี้ · แถบโปรแกรมข้างบนไม่นับเหมาลำแล้ว */
          + `<span class="zsub">${list.length} booking &middot; ${zpax} pax`
            + ((_cAd||_cChd||_cInf||_cFoc)?` <span class="zpx">(${[['AD',_cAd],['CHD',_cChd],['INF',_cInf],['FOC',_cFoc]].filter(x=>x[1]).map(x=>x[0]+' '+x[1]).join(' &middot; ')})</span>`:'')
            + ` &middot; ${laT('ทั้งลำ')}</span>`
          /* §btChBand · ชื่อเรือเคยอยู่บนแถบลอยเหนือตาราง (chtrStrip) ซึ่งเป็นซากของ
             ดีไซน์การ์ดทริปเดิม · พอทริปยุบเป็นแถบในตารางแล้ว (§btBand) มันเหลือลอยอยู่
             คนเดียวและพูดซ้ำกับแถบนี้ · ยุบมารวมเป็นแถบเดียว */
          + (_chtrItems.length ? `<span class="zboats">${_chtrItems.map(it=>
              `<span class="zb"><b>&#128676; ${esc(it.bn||laT('ยังไม่ระบุเรือ'))}</b>`
              + (it.nOf?`<i>${laTp('ลำ {0}', it.nOf)}</i>`:'')
              + `<s>${it.cap?(it.px+'/'+it.cap):(it.px+' pax')}</s></span>`).join('')}</span>` : '')
          + `</div></td></tr>`
        : `<tr class="t2-zband"><td colspan="${COLN}" style="--zc:${bookingV2ZoneColor(z)}"><div class="zw">`
          + `<span class="zkind">${laT('โซน')}</span><span class="znm">${bookingV2ZoneLabel(z)}</span>`
          + `<span class="zsub">${_zbkN} booking &middot; ${zpax} pax</span>${z==='__NOZONE__'?`<span class="zsub" style="color:#B42318;font-weight:700">${laT('เลือก Pickup area ในใบจองก่อน แล้วค่อยจัดรถ')}</span>`:''}</div></td></tr>`;
      /* §btGap · เหมาลำกับลูกค้าจอยเป็นคนละเรื่องกัน · ติดกันแล้วอ่านเหมือนกลุ่มเดียว
         เว้นช่องว่างสองบรรทัดคั่นไว้ · ใส่เป็นแถวเปล่า เพราะทั้งหมดอยู่ในตารางเดียว
         margin บน <tr> ไม่มีผล */
      return ((_rwLayer && !_isChtr) ? '' : _zband) + body + (_isChtr ? `<tr class="t2-zgap"><td colspan="${COLN}"></td></tr>` : '');
    }).join('');
    /* ══ §btBand (2026-09-04) · ชื่อทริปกลายเป็นแถบคาดในตาราง ════════════════
       ของเดิมเป็นการ์ดใหญ่คร่อมตาราง: หัวตระกูลโปรแกรม + หัวทริป + แถบเรือ +
       บรรทัดรวมภาษา รวมสี่บล็อกก่อนจะเห็นแถวแรก · ทุกบล็อกพูดซ้ำกับหัวหน้าใหม่
       ตอนนี้เหลือแถวเดียวในตาราง ชั้นบนสุดของลำดับ โปรแกรม → โซน → คันรถ    */
    const _pbAl  = (typeof getAllotment==='function')?getAllotment(rid,date):null;
    const _pbBk  = _pbAl?(_pbAl.seatsConsumed||0):0;
    const _pbCap = _pbAl?(_pbAl.availableCapacity||0):0;
    const _pbAv  = _pbAl?(_pbAl.seatsAvailable||0):0;
    const _pbFr  = _pbCap>0?_pbAv/_pbCap:0;
    const _pbCls = _pbAv<=0?'full':(_pbFr<0.20?'low':'ok');
    const _pbCol = (bookingV2RouteFamily(rid)||{}).color || '#8b909c';
    const _pbPier= route?.pier ? (route.pier==='tublamu'?'Tub Lamu':route.pier==='panwa'?'Visit Panwa':route.pier==='ranong'?'Ranong':route.pier==='rawai'?'Rawai':route.pier) : '';
    const _pbNB  = ((typeof baBoatsForRoute==='function')?baBoatsForRoute(date,rid):[]).filter(x=>(btSwOp(date,x.boatId)||{}).type!=='rescue').length;   /* §btSwap · เรือกู้ไม่ใช่ลำที่ขายที่นั่ง */
    /* ══ §btLkBand (2026-09-25) · ที่นั่งที่ล็อกไว้ ลงมาอยู่ใน manifest ════════
       ของเดิมล็อกอยู่แต่ในการ์ด Seat Lock มุมขวาบน · manifest ของทริปที่ยังไม่มี
       booking จึงขึ้นแค่ "No bookings yet" ทั้งที่ที่นั่งถูกกันไว้ให้เอเยนต์อยู่จริง
       คนอ่านใบงานต้องเงยไปดูอีกที่ และพอปริ้นใบงานออกมาก็หายไปเลย
       ตอนนี้ล็อกเป็นแถบคาดในตาราง ชั้นเดียวกับแถบโซน · สีของแถบคือสีประจำเอเยนต์
       ตัวเดียวกับที่ใช้ทั้งระบบ (bookingV2LockHolderColor → bookingV2AgentColor) จะได้จำสีเดียว
       ตัวเลขทั้งหมดอ่านจากตัวเดิมของระบบ ไม่เขียนกติกาใหม่ซ้อน                    */
    const trLocks = (typeof bookingV2LocksFor==='function') ? bookingV2LocksFor(rid, date) : [];
    const trParents = trLocks.filter(l=>!l.parentId);   // parents/standalone only (children live inside)
    const trPendTotal = trParents.reduce((s,l)=> s + ((typeof bookingV2LockPendOn==='function')?bookingV2LockPendOn(l,date):0), 0);   /* §lkPend */
    const trLockedTotal = trParents.reduce((s,l)=> s + ((typeof bookingV2LockPoolHold==='function')?bookingV2LockPoolHold(l,date):bookingV2LockRemaining(l,date)), 0);
    /* §btLkGone · ล็อกที่ใช้หมดแล้วหายไปจากใบงาน · ไม่เหลือที่นั่งให้ใครแล้ว
       แถบที่บอกว่า "เหลือ 0" กินพื้นที่เต็มแถวเพื่อบอกว่าไม่มีอะไร · ร่องรอยว่า
       ที่นั่งมาจากโควตาใคร ยังตามได้จากป้าย "จากล็อก" บนใบจองที่ดึงไปแล้ว
       กรองด้วยที่นั่งคงเหลือ ไม่ใช่สถานะ · ล็อกแบบช่วงที่หมดเฉพาะรอบนี้
       สถานะยังเป็น active อยู่ แต่วันนี้ไม่เหลือที่ ก็ต้องหายเหมือนกัน            */
    const lkShow = ((_sv && typeof bookingV2SalesLockOk==='function') ? trParents.filter(bookingV2SalesLockOk) : trParents).filter(_btLkQ);   /* §salesHead3 · §btQOnly */
    /* §bkLock · ล็อกเรือทั้งลำของทริปนี้ · คนละหน่วยกับ trLockedTotal จึงไม่บวกเข้าไป
       ของมันไม่ได้กันที่นั่งจากพูล มันเอาเรือออกจากพูล · ถ้าเอาความจุไปบวกใน
       trLockedTotal ป้าย "ล็อกเกิน X ที่" (§btLkOne) จะเด้งทั้งที่ไม่มีอะไรเกิน */
    const trBoatLk = (typeof bookingV2BoatLocksOn==='function')
      ? bookingV2BoatLocksOn(date).filter(l=>l.routeId===rid) : [];
    const trBoatSeats = trBoatLk.reduce((s,l)=> s + ((typeof bookingV2BoatCapOn==='function')?bookingV2BoatCapOn(l.boatId,l.date):0), 0);
    const _pendRows = pendGroups[rid] || [];
    const _pendPax = _pendRows.reduce((s,r)=> s + P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'), 0);
    /* ══ §btPendRow (2026-09-25) · ใบรออนุมัติย้ายเข้ามาอยู่ในตาราง ═══════════
       ของเดิมเป็นกล่องครีมลอยอยู่ "เหนือ" ตาราง · ตั้งแต่ย้ายชื่อทริปเข้าไปเป็น
       แถบแรกในตาราง (§btBand) กล่องนี้ก็เลยไปอยู่เหนือชื่อทริปที่มันสังกัด
       บนจอจึงอ่านเหมือนเป็นของทริป "ก่อนหน้า" (วัดใน DOM · กล่องเป็นลูกตัวที่ 0
       ตารางที่มีชื่อทริปเป็นลูกตัวที่ 1) · ย้ายเข้ามาเป็นแถบ + แถวในตารางเดียวกัน
       อยู่ใต้ชื่อทริปของตัวเอง และช่องทุกช่องตรงคอลัมน์เหมือนแถวคนจริง          */
    const _pdash = '<span class="t2-dim">&mdash;</span>';
    /* §agOnlineBig (2026-12-13) · owner: "บุคกิ้งมาจาก Agent เอง แต่ระบบโชว์เล็กไป ต้องขึ้นป้ายใหญ่กว่านี้ · ขึ้นป้ายแยกแบบนี้เลย"
       (แบบเดียวกับการ์ดแดง "ยังไม่จัดรถ") · ใบที่ Agent จองเองทาง Agent Portal (approval.reason = agent_portal)
       แยกออกจากแถบ "รออนุมัติ" สีครีม ไปเป็นการ์ดฟ้าของตัวเอง หัวตัวใหญ่ + ป้ายจำนวน + ปุ่มเปิดดู · แถวในการ์ดสีฟ้าทั้งแถว
       class ใหม่ t2-onhd / t2-onrow (ไม่ใช้ t2-unhd เพราะ 08-app.js นับ t2-unhd เป็นยอด "ยังไม่จัดรถ") */
    const _isAgOnline = r => { const b=r.bk||{}, a=b.approval||{};
      return (a.reason||((typeof bookingV2PendReason==='function')?bookingV2PendReason(b):''))==='agent_portal'; };
    const _onRows = _pendRows.filter(_isAgOnline), _pnRows = _pendRows.filter(r=>!_isAgOnline(r));
    const _paxOfRows = L => L.reduce((s,r)=> s + P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'), 0);
    const _onPax = _paxOfRows(_onRows), _pnPax = _paxOfRows(_pnRows);
    const _onLast = _onRows[_onRows.length-1];
    /* §portalDup · ใบจาก Agent ที่ซ้ำกับใบที่ลงไว้แล้ว: ป้ายแดงบอกเลขใบที่ซ้ำ + ปุ่ม "ปิดใบซ้ำ" แทนปุ่มอนุมัติ */
    const _pdOf = new Map(); if(typeof bookingV2PortalDup==='function') _onRows.forEach(r=>{ const d=bookingV2PortalDup(r.bk); if(d.length) _pdOf.set(r.bk.id,d); });
    const _onBlock = _onRows.length ? (
      `<tr class="t2-unsp"><td colspan="${COLN}"></td></tr>`
      + `<tr class="t2-onhd"><td colspan="${COLN}"><span class="t">&#127760; ${laT('Agent จองเอง (Online)')}</span>`
      + `<span class="n">${_onRows.length} booking · ${_onPax} pax</span>`
      + (_pdOf.size?`<span class="pd">&#9888; ${laTp('ซ้ำกับใบที่ลงไว้แล้ว {0} ใบ', _pdOf.size)}</span>`:`<span class="m">${laT('ยังไม่มีพนักงานเช็ค — เช็คแล้วกดอนุมัติ')}</span>`)
      + (_onRows.length===1?`<button type="button" class="b" onclick="event.stopPropagation();bookingV2OpenDetail('${esc(_onRows[0].bk.id)}')">${laT('เปิดดูใบนี้')} &rarr;</button>`:'')
      + `</td></tr>`) : '';
    const _pendRowHtml = r=>{
          const bk=r.bk, norm=bookingV2Norm(bk), ap=bk.approval||{};
          const lead=bk.leadPax||bk.customerName||'—';
          const overCap=(Array.isArray(ap.over)&&ap.over.length>0)||(+ap.totOver>0);
          const why = overCap ? laTp('เกิน cap +{0} ที่', ap.totOver||0)
                    : (+ap.discount>0) ? (laT('ส่วนลด')+' &#3647;'+(+ap.discount).toLocaleString()+' · '+laT('รอเซลล์ยืนยัน'))
                    : ((typeof bookingV2PendLabel==='function' && (ap.reason||(typeof bookingV2PendReason==='function'?bookingV2PendReason(bk):'')))
                        ? bookingV2PendLabel(ap.reason||bookingV2PendReason(bk)) : laT('รอผู้จัดการอนุมัติ'));
          const held = (typeof bkPendHoldsSeat==='function') ? bkPendHoldsSeat(bk) : true;
          const _pk = bk.hotelName || bk.pickup || '';
          const _cell=k=>`<td class="t2-c t2-mono">${P(r.pax,k)||'<span class="t2-dim">0</span>'}</td>`;
          return `<tr class="t2-row t2-pnrow" data-rid="${esc(rid)}">`
            + `<td class="t2-vc"><span class="pnvc">${esc(bk.voucherRef||bk.code||bk.id)}</span></td>`
            + `<td><span class="pnag">${esc(norm.agentName)}</span></td>`
            + `<td class="t2-cu"><span class="pncu">${esc(lead)}</span>`
              + (_pdOf.has(bk.id) ? `<span class="pnpd" title="${esc(laTp('ซ้ำกับ {0}', _pdOf.get(bk.id)[0].code))}">&#9888; ${esc(laTp('ซ้ำกับ {0}', _pdOf.get(bk.id)[0].code))}</span>`
                 : _isAgOnline(r) ? `<span class="pnonl-tag">&#127760; AGENT ${laT('จองเอง')} · ONLINE</span>`
                 : `<span class="pnwhy" title="${esc(String(why).replace(/&#3647;/g,'฿'))}">${why}</span>`) + `</td>`
            + _cell('ad')+_cell('chd')+_cell('inf')+_cell('foc')
            + `<td class="t2-mono">${r.pickupTime?esc(r.pickupTime):_pdash}</td>`
            + (vanMode?`<td class="t2-c">${_pdash}</td>`:'')
            + `<td class="t2-pk">${_pk?`<span class="pnclip" title="${esc(_pk)}">${esc(_pk)}</span>`:_pdash}</td>`
            + `<td class="t2-c">${_pdash}</td>`
            + `<td>${r.zone?`<span class="t2-zonetag" title="${esc(bookingV2ZoneLabel(r.zone))}">${bookingV2ZoneLabel(r.zone)}</span>`:_pdash}</td>`   /* §btClip */
            + `<td>${_pdash}</td>`
            + (vanMode?'':`<td class="t2-req">${_pdash}</td>`)
            + `<td class="t2-req">${_pdash}</td>`
            /* ปุ่มอยู่ช่องเดียวกับปุ่ม VC ของแถวคนจริง (ช่องหัวว่าง = ช่องปุ่มประจำตาราง)
               โหมดจัดรถไม่มีช่องนั้น ปุ่มจึงไปอยู่ช่อง Boat แทน ซึ่งใบรออนุมัติยังไม่มีเรือ */
            + (vanMode?'':`<td><span class="pnhold${held?'':' no'}" title="${held?laT('ที่นั่งถูกกันไว้ระหว่างรออนุมัติ · นับอยู่ในที่นั่งที่ใช้ไปแล้วของทริป'):laT('ที่นั่งเกิน cap อยู่แล้ว จึงไม่ถูกกันไว้')}">${held?'&#128274; '+laT('กันที่นั่งไว้'):laT('ไม่กันที่นั่ง')}</span></td>`
                        + `<td class="t2-r t2-mono">&#3647;${bookingV2FmtTHB(r.subtotal)}</td>`
                        /* §pnActFit (2026-10-08) · "ช่องเมเนจของ B2C โดนตัด" · ปุ่ม View + อนุมัติ ถูกยัดในช่อง VC ซึ่งกว้าง 48px
                           (§btAlign ตรึงความกว้าง + td overflow:hidden) ปุ่มเลยล้นออกสองข้างและโดนตัด เห็นแค่ "✓ App"
                           แยกกัน · ช่อง VC ใช้ปุ่ม VC แบบเดียวกับแถวคนจริง · ปุ่มอนุมัติไปอยู่ช่อง Boat (96px) ซึ่งใบรออนุมัติยังไม่มีเรือ */
                        + `<td class="t2-c"><button class="t2-vcbtn" onclick="event.stopPropagation();bookingV2OpenDetail('${esc(bk.id)}')" title="Voucher · ${laT('ดูรายละเอียด')}" aria-label="Voucher">VC</button></td>`)
            + (_pdOf.has(bk.id) ? `<td class="t2-c"><div class="pnacts"><button class="pnbtn pd" onclick="event.stopPropagation();bookingV2PortalDupOpen('${esc(bk.id)}')" title="${laT('เทียบสองใบ แล้วปิดใบที่ซ้ำ')}">${laT('ปิดใบซ้ำ')}</button></div></td>` :
              `<td class="t2-c">${vanMode?`<div class="pnacts"><button class="pnbtn" onclick="event.stopPropagation();bookingV2OpenDetail('${esc(bk.id)}')" title="${laT('ดูรายละเอียด')}">View</button><button class="pnbtn ok" onclick="event.stopPropagation();bookingV2ApproveBooking('${esc(bk.id)}')" title="${laT('อนุมัติ')}">&#10003;</button></div>`
                : `<div class="pnacts"><button class="pnbtn ok pnapp" onclick="event.stopPropagation();bookingV2ApproveBooking('${esc(bk.id)}')" title="${laT('อนุมัติ · แถวจะย้ายลงไปอยู่ใน manifest')}">&#10003; ${laT('อนุมัติ')}</button></div>`}</td>`)
            + (rcMode?`<td class="t2-c">${_pdash}</td>`:'')
            + (wxClosed?`<td class="t2-c">${_pdash}</td>`:'')
            + `</tr>`;
        };
    const pendBlocks = (_onRows.length || _pnRows.length) ? (
      _onBlock + _onRows.map(r=>_pendRowHtml(r).replace('t2-row t2-pnrow','t2-row t2-pnrow t2-onrow'+(r===_onLast?' t2-on-last':''))).join('')
      + (_onRows.length?`<tr class="t2-unsp"><td colspan="${COLN}"></td></tr>`:'')
      + (_pnRows.length ? (
      `<tr class="t2-pnband"><td colspan="${COLN}"><div class="zw">`
      + `<span class="zkind">&#9203; ${laT('รออนุมัติ')}</span>`
      + `<span class="zsub"><b>${_pnRows.length}</b> booking &middot; <b>${_pnPax}</b> pax`
      + ` &middot; ${laT('ยังไม่นับในยอดของทริป')} &middot; ${laT('ยังไม่เข้าใบงานรถ/เรือ')}</span>`
      + `</div></td></tr>`
      + _pnRows.map(_pendRowHtml).join('')) : '')) : '';

    /* §btLkOne · ล็อกเกินความจุเรือ · เคสจริง 15 ต.ค. PG 08:00 เรือ 56 ที่ แต่ล็อก 58
       หน้าจอเดิมขึ้นแค่ "full" จึงมองไม่เห็นว่าเกิน · ป้ายอยู่บนแถบโปรแกรม
       เพราะเป็นเรื่องของทั้งทริป ไม่ใช่ของล็อกใบใดใบหนึ่ง (และล็อกยุบเหลือแถวเดียวแล้ว) */
    const _lkOver = (_pbCap>0) ? Math.max(0, (_pbBk + trLockedTotal) - _pbCap) : 0;
    /* ══ §pbPax (2026-10-02) · แถบโปรแกรมแยก AD · CHD · INF · FOC ลงใต้หัวคอลัมน์ ══════════
       ของเดิมบอกแค่ "8/65" ก้อนเดียว · จะรู้ว่าเป็นผู้ใหญ่กี่ เด็กกี่ ต้องไล่บวกทีละแถว
       ตอนนี้แถบเป็นช่องตามคอลัมน์จริงของตาราง · ตัวเลขสี่ประเภทอยู่ใต้หัว AD CHD INF FOC พอดี
       ผลรวมที่นั่ง/ความจุอยู่ต่อท้ายทันที แล้วจึงเป็นป้ายเรือ/ล็อก
       ตัวเลขมาจากแถวที่ยืนยันแล้วของทริปนี้ (ชุดเดียวกับที่นับ prep) · ใบรออนุมัติกับใบยกเลิกไม่นับ
       ช่องซ้าย (ชื่อโปรแกรม) เกาะซ้ายเหมือนสามคอลัมน์แรกของแถวปกติ */
    const _pbPx = (k,v,tt) => `<td class="pp${v?'':' z'}" data-px="${k}" title="${tt}">${v}</td>`;
    const _pbNm = esc(route?.name || rid);
    /* §pbOff (2026-10-03) · ทริปที่ไม่ออกต้องเห็นที่ "แถบของทริปนั้นเอง"
       ของเดิมมีแต่กล่องเตือนเหนือตาราง เขียนว่า "ทริปนี้ไม่ออกวันนี้" ไม่มีชื่อโปรแกรม
       ส่วนแถบโปรแกรมข้างล่างยังเป็นจุดเขียว ชื่อสีปกติ เหมือนทริปที่ออก · วันที่มีหลายโปรแกรมจึงดูไม่ออกว่าหมายถึงทริปไหน
       แถบของทริปที่ไม่ออก: พื้นแดงอ่อน ขอบแดง จุดเป็นเครื่องหมายห้าม ชื่อขีดฆ่า ป้ายทึบ "ไม่ออกวันนี้" นำหน้าตัวเลข
       และป้ายที่นั่งไม่เขียนว่า full (ไม่ได้เต็ม · ไม่ได้เปิดขาย) */
    const _pbOffChip = _notRun ? `<span class="poff" data-pboff="1" title="${esc(_notRunWhy)}">&#8856; ${laT('ไม่ออกวันนี้')}</span>` : '';
    /* ══ §pbUpgSplit (2026-12-17) · owner "ตรงนี้ขอเพิ่มต่อ ว่า ลค Catamaran จริงเท่าไหร่ Upgrade ย้ายไม่ได้เท่าไร ย้ายได้เท่าไหร่ ขอภาษาสวยๆ" ══
       แถบโปรแกรมบอกแค่ยอดรวม (71/117) · ไม่รู้ว่ากี่คนจองโปรแกรมนี้มาเอง กี่คนอัปเกรดมาจากโปรแกรมอื่น
       จริง = ลูกค้าจอย (ไม่รวมเหมาลำ) ที่ไม่มี Upgrade ที่ใช้อยู่วันนี้ · อัปเกรดมา = ทริปที่ bkUpgActive บนโปรแกรมนี้
       owner "บางคนอัพขึ้นแล้ว ย้ายกลับไม่ได้ กับ อัพแล้วย้ายได้" · เป็นเรื่องของใบ ไม่ใช่เรื่องที่ว่างของโปรแกรมเดิม
       ย้ายไม่ได้ = ★ สัญญาลูกค้าไว้ (kind promise) · เกณฑ์เดียวกับสีป้าย Upgrade บนแถว
       ย้ายได้ = เติมที่นั่ง · ใบที่มีค่า Upgrade และ โปรแกรมเดิมเหลือกี่ที่ / ไม่ออกวันนี้ บอกไว้ใน tooltip เท่านั้น ไม่เปลี่ยนตัวเลข
       ตัวเลขชุดเดียวกับสี่ช่อง AD CHD INF FOC (แถวไม่ยกเลิก ไม่ใช่เหมาลำ) จริง + Upgrade จึงเท่ากับยอดในช่องเสมอ */
    const _pbUpg = (()=>{
      if(typeof bkUpgActive!=='function') return null;
      const byBk = {};
      grp.forEach(r=>{ if(r.cxl || r.charter || !r.bk) return;
        const t=((r.bk.trips)||[]).find(x=>x && x.routeId===rid && (x.date||'')===date && bkUpgActive(x)); if(!t) return;
        const n=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
        const k=r.bk.id; if(!byBk[k]) byBk[k]={u:t.upg, pax:0}; byBk[k].pax+=n; });
      const L=Object.values(byBk).filter(x=>x.pax>0); if(!L.length) return null;
      const out={up:0, ok:0, prom:0, paid:0, from:{}, okFrom:{}};
      const roomTxt=fr=>{
        if(typeof bookingV2IsRouteOpenOn==='function' && !bookingV2IsRouteOpenOn(fr,date)) return laT('ไม่ออกวันนี้');
        const al=(typeof getAllotment==='function')?getAllotment(fr,date):null;
        return (al && al.hasAllotment)?laTp('เหลือ {0} ที่',Math.max(0,+al.seatsAvailable||0)):laT('ยังไม่จัดเรือ'); };
      L.forEach(x=>{ const u=x.u||{}; out.up+=x.pax;
        const fn=(typeof bkUpgRouteName==='function')?bkUpgRouteName(u.fromRouteId):(u.fromRouteId||''); out.from[fn]=(out.from[fn]||0)+x.pax;
        if(u.kind==='promise'){ out.prom+=x.pax; return; }
        if((+u.charge||0)>0) out.paid+=x.pax;
        out.ok+=x.pax; out.okFrom[fn]=roomTxt(u.fromRouteId); });
      out.no=out.prom; out.own=Math.max(0,_seatPax-out.up);
      return out; })();
    const _pbUpgHtml = _pbUpg ? (()=>{
      const U=_pbUpg, fromK=Object.keys(U.from), fromTxt=fromK.map(k=>k+' '+U.from[k]).join(' · ');
      const noWhy=U.prom?laTp('สัญญาลูกค้าไว้ {0}',U.prom):'';
      /* owner เลือกแบบ B (16:51 BKK) · ป้ายเดียว ไม่มีคำว่า "จริง" · สีตามป้าย Upgrade บนแถว: ม่วง = เติมที่นั่ง (ย้ายได้) · เขียวน้ำทะเล = ย้ายไม่ได้ */
      return `<span class="pupg" data-pbupg="1">`
        + `<span class="own" title="${esc(laT('ลูกค้าที่จองโปรแกรมนี้มาเอง ไม่นับที่อัปเกรดมา · ไม่รวมเหมาลำ'))}"><b>${U.own}</b></span><i>&middot;</i>`
        + `<span class="up" title="${esc(laT('อัปเกรดมาจาก')+' '+fromTxt)}">&#10548; <b>${U.up}</b></span><i>&middot;</i>`
        + `<span class="ok${U.ok?'':' z'}" title="${esc([laT('เติมที่นั่ง · ย้ายกลับได้')].concat(U.paid?[laTp('มีค่าอัปเกรด {0}',U.paid)]:[], Object.keys(U.okFrom).map(k=>k+' '+U.okFrom[k])).join(' · '))}">${laT('ย้ายได้')} <b>${U.ok}</b></span><i>/</i>`
        + `<span class="no${U.no?'':' z'}" title="${esc(noWhy||laT('ไม่มี'))}">${laT('ไม่ได้')} <b>${U.no}</b></span>`
        + `</span>`; })() : '';
    const _pband = `<tr class="t2-pband${_notRun?' off':''}" style="--pc:${_notRun?'#A32D2D':_pbCol}"><td colspan="3" class="pl"><div class="pw">`
      + `<span class="pd"></span><span class="pn" title="${_pbNm}${_notRun?(' · '+laT('ไม่ออกวันนี้')):''}">${_pbNm}</span>`
      + `<span class="pt">${esc(dep)}${_pbPier?(' &middot; '+esc(_pbPier)):''}</span>`
      + `</div></td>`
      /* §pbPax2 · ไม่รวมเหมาลำ · เหมาลำมียอดของตัวเองบนแถบ CHARTER ข้างล่าง
         รวมกันแล้วเลขบนแถบ (72+5+1+45) ดูเหมือนขายเกินเรือ ทั้งที่ที่นั่งขายจริงคือ 59 */
      + _pbPx('ad',_sAd,laT('ผู้ใหญ่ · ไม่รวมเหมาลำ')) + _pbPx('chd',_sChd,laT('เด็ก · ไม่รวมเหมาลำ'))
      + _pbPx('inf',_sInf,laT('ทารก · ไม่รวมเหมาลำ')) + _pbPx('foc',_sFoc,laT('FOC · ไม่รวมเหมาลำ'))
      + `<td colspan="${COLN-7}" class="pr"><div class="pw">`
      + _pbOffChip
      + `<span class="ps" title="${laT('ที่นั่งที่ใช้ไป / ความจุเรือที่เปิดขาย')}"><b>${_pbBk}</b>${trLockedTotal>0?`<span class="pslk" data-lk="${trLockedTotal}" title="${laT('ที่นั่งที่กันไว้ให้เอเยนต์ · ยังไม่ถูกนับเป็น booking')}"><i>+</i>&#128274;<u>${trLockedTotal}</u></span>`:''}/${_pbCap}<em class="${_notRun?'off':_pbCls}">${_notRun?'closed':(_pbAv<=0?'full':(_pbAv+' free'))}</em></span>`
      /* สี่ช่องบวกกันไม่เท่าที่นั่งที่ใช้ไป = ต้องบอกว่าทำไม · ไม่งั้นดูเหมือนเลขผิด
         ที่นั่ง (getSeatsConsumed) หัก No-show/CXL หน้าท่าออก และรวมใบรออนุมัติที่กันที่ไว้
         สี่ช่องคือยอดของแถวลูกค้าจอยที่ยืนยันแล้ว (ไม่รวมเหมาลำ ทั้งสองฝั่ง) */
      + (_seatPax!==_pbBk?`<span class="pb ptot" title="${laTp('ลูกค้าจอยที่ยืนยันแล้ว {0} คน', _seatPax)} · ${laT('ที่นั่งที่ใช้ไป: หัก No-show/CXL หน้าท่า · รวมใบรออนุมัติที่กันที่ไว้')}">${laT('รวม')} ${_seatPax} pax</span>`:'')
      + (_pbNB?`<span class="pb">${_pbNB} boat${_pbNB===1?'':'s'}</span>`:'')
      + _pbUpgHtml   /* §pbUpgSplit */
      + btSwChip(rid, date)
      /* §pbLock · ป้าย 🔒 ย้ายไปอยู่ติดยอดจองใน .ps แล้ว */
      + (trPendTotal>0?`<span class="plk ppd" title="${laT('ล็อกที่รอที่ว่าง · ยังไม่คอนเฟิร์ม ไม่กันที่นั่ง')}">&#9203; Pending ${trPendTotal}</span>`:'')
      /* §bkLock · เรือที่ถูกกันไว้ทั้งลำหายไปจากทั้งจำนวนลำและความจุข้างบน
         ถ้าไม่บอกตรงนี้ คนอ่านจะเห็นแค่ "วันนี้เรือน้อยลง" โดยไม่รู้ว่าหายไปไหน
         นับแยกจาก 🔒 ที่นั่ง เพราะคนละหน่วย · บวกรวมเมื่อไหร่คือหักซ้ำ */
      + (trBoatLk.length?`<span class="plk" style="background:#F3EBFA;color:#53207A;border-color:#DCC7EE" title="${laT('เรือที่กันไว้ทั้งลำให้เอเยนต์ · ไม่อยู่ในพูลขายที่นั่งแล้ว')}">&#9973; ${laTp('กันไว้ {0} ลำ', trBoatLk.length)} &middot; ${trBoatSeats} ${laT('ที่')}</span>`:'')
      + (_lkOver>0?`<span class="pover" title="${laT('ที่นั่งที่ขายแล้วบวกที่ล็อกไว้ เกินความจุเรือที่เปิดอยู่')}">&#9888; ${laTp('ล็อกเกิน {0} ที่', _lkOver)}</span>`:'')
      + `</div></td></tr>`;
    /* ══ §btLkOne (2026-09-25) · ล็อกหนึ่งใบ = หนึ่งบรรทัด ═══════════════════
       ของเดิมใบละสองแถว · แถบคาดบอกตัวเลข แล้วตามด้วยแถวที่นั่ง
       วันที่มีล็อกสามเจ้าก็กินไปหกบรรทัดก่อนจะเห็นชื่อคนแรก
       ยุบมาเป็นแถวเดียว · ทุกอย่างลงช่องของตัวเองในตาราง
       ที่เหลือกันไว้อยู่ใต้ AD · เรื่องเล่าของโควตาอยู่ช่อง Pickup ซึ่งกว้างที่สุด
       ปุ่มจัดการไปอยู่ช่องเดียวกับปุ่ม VC ของแถวคนจริง                          */
    const lockBlocks = lkShow.map(l=>{
      const _c   = (typeof bookingV2LockHolderColor==='function') ? bookingV2LockHolderColor(l) : '#9C9C95';
      const _ink = (typeof bookingV2ContrastInk==='function') ? bookingV2ContrastInk(_c) : '#fff';
      /* §inkOn · เลขที่นั่งเขียนบนพื้นขาว · สีดิบของเอเยนต์ที่เป็นสีอ่อนจะจมหาย
         หรี่ลงจนอ่านออกก่อน โดยคงเฉดเดิมไว้ · พื้นชิปข้าง ๆ ยังใช้สีจริง */
      const _ci  = (typeof laInk==='function') ? laInk(_c) : _c;
      const _nm  = (typeof bookingV2LockHolderName==='function') ? bookingV2LockHolderName(l) : String(l.holderId||'');
      const _qty = Number(l.qty)||0;
      const _used= (typeof bookingV2LockUsedTotal==='function') ? bookingV2LockUsedTotal(l, date) : (Number(l.used)||0);
      const _held= (typeof bookingV2LockHeldRemaining==='function') ? bookingV2LockHeldRemaining(l, date) : bookingV2LockRemaining(l, date);
      /* §lkPend · ส่วนที่รอที่ว่างของรอบนี้ · ใบที่รอทั้งใบก็ต้องขึ้นแถว ไม่งั้นคำขอหายจากใบงาน */
      const _pd  = (typeof bookingV2LockPendOn==='function') ? bookingV2LockPendOn(l, date) : 0;
      const _pdFree = _pd ? bookingV2LockFreeOn(rid, date, null) : 0;
      const _pdCan  = _pd ? ((_pdFree==null) ? _pd : Math.min(_pd, _pdFree)) : 0;
      const _kids= (typeof bookingV2LockChildren==='function') ? bookingV2LockChildren(l.id, date) : [];   /* §lkSubDay */
      const _cut = (typeof bookingV2LockCutoffLabel==='function') ? bookingV2LockCutoffLabel(l) : '';
      /* §lkNoAuto · เลยกำหนดปล่อยแล้วแต่ยังไม่มีใครกด · ที่นั่งยังกันอยู่
         ของเดิมล็อกแบบนี้หายจาก manifest ไปเลย คนอ่านใบงานไม่รู้ว่ามีที่นั่งค้าง
         ตอนนี้ยังอยู่ แต่ต้องเห็นชัดว่าเลยกำหนดแล้ว ไม่งั้นก็ค้างไปเรื่อย ๆ */
      const _od  = (typeof bookingV2LockOverdue==='function') && bookingV2LockOverdue(l, date);
      const _dash = '<span class="t2-dim">&mdash;</span>';
      const _code = 'LK-' + String(_nm||'').replace(/\s+/g,'').slice(0,12).toUpperCase();
      /* กรุ๊ปย่อยขึ้นเป็นตัวนับ · เจ้าเดียวมีได้หกกรุ๊ป กางหมดแล้วบรรทัดเดียวไม่พอ
         รายชื่อเต็มอยู่ใน title · กดปุ่มจัดการเพื่อดูและแก้ */
      const _kidTip = _kids.map(k=>{ const kp=bookingV2LockSubPend(k,date); return (k.subName||laT('ย่อย'))+' '+bookingV2LockRemaining(k,date)+(kp?(' (Pending '+kp+')'):''); }).join(' · ');
      const _kidPd = _kids.filter(k=>bookingV2LockSubPend(k,date)>0).length;
      const _story = laTp('{0} ที่ · ขายไปแล้ว {1}', _qty, _used)
        + (_pd ? ' · '+laTp('รอที่ว่าง {0}', _pd) : '')
        + (bookingV2LockSpansDays(l) ? ' · '+laT('ล็อกแบบช่วง') : '')
        + (l.reason ? (' · ' + l.reason) : '');
      /* §btLkGone · ใช้หมดแล้วไม่ต้องขึ้นแถว · ตัดสินที่ "ที่นั่งคงเหลือของวันนั้น"
         ที่เดียว ไม่ใช่สถานะ · ล็อกแบบช่วงที่หมดเฉพาะรอบนี้ สถานะยังเป็น active อยู่
         (bookingV2DrawLock ไม่ตีตรา depleted ให้ล็อกแบบช่วง เพราะรอบอื่นยังมีที่)
         ร่องรอยว่าที่นั่งมาจากโควตาใคร ยังอยู่ที่ป้าย "จากล็อก" บนใบจอง        */
      /* §lkSince (2026-12-25) · owner "ควรขึ้นให้หน่อย ว่าล็อคไว้ตั้งแต่วันที่เท่าไหร่ … ขอให้กระชับ"
         the day the lock was made takes the place of the words "Seat lock" (the row already shows 🔒 twice)
         then "ใส่เวลาด้วย ใส่สีให้เห็นชัดหน่อย" · day and time in a coloured tag · year and who in the title */
      const _since = bookingV2LockSince(l);
      const _sinceHtml = _since
        ? `<span class="lkwait" title="${esc(laTp('ล็อกไว้ตั้งแต่ {0}', _since.full) + (l.createdBy ? ' · ' + l.createdBy : ''))}"><b class="lksince">${laTp('ล็อก {0}', _since.day + (_since.time ? ' ' + _since.time : ''))}</b> ${laT('ยังไม่ส่งชื่อ')}</span>`
        : `<span class="lkwait">${laT('ล็อกที่นั่ง · ยังไม่ส่งชื่อ')}</span>`;
      const _row = (_held>0 || _pd>0) ? `<tr class="t2-row t2-lrow${_held>0?'':' t2-lpend'}" data-rid="${esc(rid)}" data-lk="${esc(l.id)}" style="--lc:${_c};--lci:${_ci}">`
        + `<td class="t2-vc"><span class="lkcode">&#128274; ${esc(_code)}</span></td>`
        + `<td><span class="lkwho" style="background:${_c};color:${_ink}">${esc(_nm)}</span></td>`
        + `<td class="t2-cu">${_held>0?_sinceHtml:`<span class="lkwait">${laT('รอที่ว่าง · ยังไม่คอนเฟิร์ม')}</span>`}`
          + (_pd?`<span class="lkpd" data-lkpd="${esc(l.id)}" title="${laTp('ขอไว้ {0} ที่ · ยังไม่ได้ที่ {1}', _qty, _pd)} · ${laT('ไม่กันที่นั่ง ดึงไปจองไม่ได้')}">&#9203; Pending ${_pd}</span>`:'')
          + (_kids.length?`<span class="lkkid${(_kidPd===_kids.length)?' pd':''}" title="${laT('กรุ๊ปย่อย')} · ${esc(_kidTip)}">&#8627; ${laTp('{0} กรุ๊ป', _kids.length)}${_kidPd?(' &middot; &#9203;'+_kidPd):''}</span>`:'')
          + `</td>`
        + `<td class="t2-c"><b class="lkq${_held>0?'':' z'}">${_held}</b></td>`
        + `<td class="t2-c">${_dash}</td><td class="t2-c">${_dash}</td><td class="t2-c">${_dash}</td>`
        + `<td>${_od?`<span class="lkrule lkover" title="${laT('เลยเวลาที่ตั้งไว้แล้ว แต่ที่นั่งยังถูกกันอยู่')} · ${esc(_cut)}">&#9888; ${laT('เลยกำหนด')}</span>`:(_cut?`<span class="lkrule">${esc(_cut)}</span>`:_dash)}</td>`
        + (vanMode?`<td class="t2-c">${_dash}</td>`:'')
        + `<td class="t2-pk"><span class="lkwait lkclip" title="${esc(_story)}">${esc(_story)}</span></td>`
        + `<td class="t2-c">${_dash}</td>`
        + `<td>${_dash}</td>`
        + `<td>${_dash}</td>`
        + (vanMode?'':`<td class="t2-req">${_dash}</td>`)
        + `<td class="t2-req"><span class="lkwait">${laT('รอ rooming list')}</span></td>`
        + (vanMode?'':`<td>${_held>0?`<span class="lkhold">&#128274; ${laT('กันไว้')}</span>`:`<span class="lkhold lkpdh">&#9203; ${laT('รอที่ว่าง')}</span>`}</td>`
                    + `<td class="t2-r">${_dash}</td>`
                    + `<td class="t2-c lkact">${_pdCan>0?`<button class="lkgo lkpdgo" data-lkpdgo="${esc(l.id)}" onclick="event.stopPropagation();bookingV2LockPendConfirmGo('${l.id}','${esc(date)}')" title="${laTp('มีที่ว่างแล้ว {0} ที่ · กดเพื่อดันเข้าเป็นล็อกจริง', _pdCan)}">${laT('ยืนยัน')} ${_pdCan}</button>`:''}${_od?`<button class="lkgo lkrel" onclick="event.stopPropagation();bookingV2LockReleaseRoundGo('${l.id}','${esc(date)}')" title="${laT('คืนที่นั่งของรอบนี้เข้า pool')}">${laT('ปล่อย')} ${_held}</button>`:''}<button class="lkgo" onclick="event.stopPropagation();bookingV2LockManageOpen('${l.id}')" title="${laT('จัดการล็อก · เพิ่มกรุ๊ปย่อย / ปล่อย')}${_kids.length?(' · '+laT('กรุ๊ปย่อย')+': '+esc(_kidTip)):''}">${laT('จัดการ')}</button></td>`)
        + `<td class="t2-c">${_dash}</td>`
        + (rcMode?`<td class="t2-c">${_dash}</td>`:'')
        + (wxClosed?`<td class="t2-c">${_dash}</td>`:'')
        + `</tr>` : '';
      return _row;
    }).join('');
    /* ══ §bkLockRow · ล็อกเรือทั้งลำในใบงานเดียวกัน ══════════════════════════
       ผู้ใช้ถามเองว่า "ถ้าเป็นเรือ Charter lock ต้องขึ้นด้วยไหม ให้เหมือนกัน" — ต้อง
       เพราะเรือหายไปจากทั้งจำนวนลำและความจุของวันนั้นแล้ว ถ้าใบงานไม่บอกว่าใครถืออยู่
       คนอ่านเห็นแค่ "วันนี้เรือน้อยลงหนึ่งลำ" แล้วไม่มีทางรู้ว่าไปตามกับใคร
       เหมือนกับแถวล็อกที่นั่งทุกอย่าง ยกเว้นช่อง AD ที่ปล่อยเป็นขีด
       ความจุของเรือไม่ใช่ที่นั่งที่กันจากพูล · ใส่ตัวเลขลงคอลัมน์นั้นเมื่อไหร่
       คนอ่านจะบวกมันเข้ากับยอดที่นั่งทันที ซึ่งคือการนับซ้ำ · ชื่อลำกับความจุ
       ไปอยู่ช่องที่กว้างที่สุดแทน พร้อมคำว่า "ทั้งลำ" กำกับ                      */
    const boatLockRows = trBoatLk.filter(_btLkQ).map(l=>{   /* §btQOnly */
      const _c   = (typeof bookingV2LockHolderColor==='function') ? bookingV2LockHolderColor(l) : '#9C9C95';
      const _ink = (typeof bookingV2ContrastInk==='function') ? bookingV2ContrastInk(_c) : '#fff';
      const _ci  = (typeof laInk==='function') ? laInk(_c) : _c;
      const _nm  = (typeof bookingV2LockHolderName==='function') ? bookingV2LockHolderName(l) : String(l.holderId||'');
      const _bn  = (typeof bookingV2BoatNameOf==='function') ? bookingV2BoatNameOf(l.boatId) : String(l.boatId||'');
      const _cap = (typeof bookingV2BoatCapOn==='function') ? bookingV2BoatCapOn(l.boatId, l.date) : 0;
      const _od  = (typeof bookingV2BoatLockOverdue==='function') && bookingV2BoatLockOverdue(l, date);
      const _fx  = (typeof bookingV2BoatLockFixed==='function') ? bookingV2BoatLockFixed(l) : true;
      const _min = (typeof bookingV2BoatLockMinCap==='function') ? bookingV2BoatLockMinCap(l) : 0;
      const _dash= '<span class="t2-dim">&mdash;</span>';
      const _code= 'BT-' + String(_nm||'').replace(/\s+/g,'').slice(0,12).toUpperCase();
      const _story = _bn + ' · ' + laTp('ทั้งลำ {0} ที่', _cap)
        + ' · ' + (_fx ? laT('สัญญาลำนี้เลย')
                           : laTp('ไม่น้อยกว่า {0} ที่', _min));
      /* §bkLockMf · หมายเหตุเคยต่อท้าย _story แล้วถูกตัดด้วยจุดไข่ปลา
         ช่องกว้าง 200px · ชื่อลำกับแบบการตกลงกินไปหมดแล้ว หมายเหตุจึงไม่เคยได้ขึ้นจริง
         แยกเป็นบรรทัดของตัวเอง ให้ตกบรรทัดได้ ไม่ตัด */
      const _noteHtml = l.reason
        ? `<span class="lknote" style="display:block;white-space:normal;overflow-wrap:anywhere;font-size:11px;line-height:1.45;color:#53207A;margin-top:2px">&#128221; ${esc(l.reason)}</span>` : '';
      const _bchip = `<span style="display:inline-block;background:#F3EBFA;color:#53207A;border:1px solid #DCC7EE;border-radius:5px;padding:1px 7px;font-size:10.5px;font-weight:700;margin-left:6px">&#9973; ${esc(_bn)} &middot; ${_cap}</span>`;
      return `<tr class="t2-row t2-lrow" data-rid="${esc(rid)}" data-bl="${esc(l.id)}" style="--lc:${_c};--lci:${_ci}">`
        + `<td class="t2-vc"><span class="lkcode" title="${esc(_code)}" style="display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">&#9973; ${esc(_code)}</span></td>`
        + `<td><span class="lkwho" style="background:${_c};color:${_ink}">${esc(_nm)}</span></td>`
        + `<td class="t2-cu"><span class="lkwait">${laT('ล็อกเรือทั้งลำ · ยังไม่ยืนยัน')}</span>${_bchip}</td>`
        + `<td class="t2-c">${_dash}</td>`
        + `<td class="t2-c">${_dash}</td><td class="t2-c">${_dash}</td><td class="t2-c">${_dash}</td>`
        + `<td>${_od?`<span class="lkrule lkover" title="${laT('เลยวันที่ตั้งไว้แล้ว แต่เรือยังถูกกันทั้งลำ')}">&#9888; ${laT('เลยกำหนด')}</span>`
                   :(l.expiry?`<span class="lkrule" title="${laT('หมดอายุ')} ${esc(bookingV2LockExpTxt(l))}" style="display:inline-block;max-width:100%;white-space:normal;line-height:1.35">${laT('หมดอายุ')} ${esc(bookingV2LockExpTxt(l))}</span>`:_dash)}</td>`
        + (vanMode?`<td class="t2-c">${_dash}</td>`:'')
        + `<td class="t2-pk"><span class="lkwait lkclip" title="${esc(_story)}">${esc(_story)}</span>${_noteHtml}</td>`
        + `<td class="t2-c">${_dash}</td>`
        + `<td>${_dash}</td>`
        + `<td>${_dash}</td>`
        + (vanMode?'':`<td class="t2-req">${_dash}</td>`)
        + `<td class="t2-req"><span class="lkwait">${laT('รอยืนยันจำนวนหัว')}</span></td>`
        + (vanMode?'':`<td><span class="lkhold" style="background:#F3EBFA;color:#53207A">&#9973; ${laT('กันทั้งลำ')}</span></td>`
                    + `<td class="t2-r">${_dash}</td>`
                    /* §bkLockMf · ช่องนี้กว้าง 48px · ของเดิมใส่สองปุ่ม (เหมาลำ + ปล่อยลำ) รวม 107px
                       ช่องตัดเนื้อหาไว้ในตัวเอง (§btAlign) ปุ่มปล่อยลำจึงหายไปทั้งปุ่ม กดไม่ได้
                       เหลือปุ่มเดียวเหมือนแถวล็อกที่นั่ง · เปิดฟอร์มแล้วเหมาลำ/ปล่อยลำจากในนั้น */
                    + `<td class="t2-c lkact"><button class="lkgo" onclick="event.stopPropagation();bookingV2BoatLockEditOpen('${l.id}')" title="${laT('จัดการล็อกเรือ · แก้ไข / เหมาลำ / ปล่อยลำ')}">${laT('จัดการ')}</button></td>`)
        + `<td class="t2-c">${_dash}</td>`
        + (rcMode?`<td class="t2-c">${_dash}</td>`:'')
        + (wxClosed?`<td class="t2-c">${_dash}</td>`:'')
        + `</tr>`;
    }).join('');
    /* §btAlign (2026-09-28) · ทุกโปรแกรมเป็นตารางของตัวเอง · คอลัมน์จึงไม่ตรงกัน
       ที่มา · ผู้ใช้เจอเอง · "แถวนี้มันควรจะตรงกันไหม และตัวเลขจะได้เห็น"
       table-layout เป็น auto · เบราว์เซอร์คิดความกว้างจากเนื้อหาของแต่ละตารางแยกกัน
       ชื่อลูกค้ายาวกว่าอีกตารางเดียว คอลัมน์ AD ก็เลื่อนไปทั้งตาราง
       วัดกับชุดข้อมูลทดสอบแล้ว · ตรงกันแค่ 3 จาก 18 คอลัมน์ เพี้ยนสูงสุด 43px
       ของจริงชื่อยาวกว่านี้มาก จึงเพี้ยนจนตัวเลขไปอยู่ใต้หัวคนละช่อง
       แก้ด้วย colgroup + table-layout:fixed · ความกว้างมาจากตัวเลขที่เขียนไว้ ไม่ใช่เนื้อหา
       ทุกตารางใช้ชุดเดียวกัน จึงตรงกันทุกคอลัมน์ · ตัวเลขพิมพ์ออกเหมือนเดิมทุกตัว ไม่ได้หายไปไหน */
    const _c = w => '<col style="width:' + w + 'px">';
    const colGroup = '<colgroup>'
      + _c(136) + _c(196) + _c(210)                          /* §b2cSyncMark 104 → 136 · Voucher · Agency · Customer · §agTab3 Agency 142 → 196 ให้ป้าย Love Andaman เหมือนแบบ */
      + _c(40) + _c(46) + _c(42) + _c(46)                    /* AD CHD INF FOC */
      + _c(104)                                              /* Time · ต้องพอกับ "07:45-08:00" เต็ม · ชุดข้อมูลทดสอบไม่มีเวลารับ รอบแรกจึงตั้งแคบไป */
      + (vanMode ? _c(150) : '')                             /* กลุ่ม */
      /* §sbkFit (2026-10-08) · "ช่อง Send back อันนี้ด้วย" · 90px ไม่พอให้ป้าย "⚠ ยังไม่จัดรถกลับ" กับ "↩ กลับคันเดิม (เปิด Van)"
         ป้ายโดนตัดครึ่ง · ยืมจาก Pickup (ข้อความยาวตัดบรรทัดได้อยู่แล้ว) กับ Room (เลขห้องสั้น) · ความกว้างรวมเท่าเดิม */
      /* §zoneSlim (2026-10-08) · "Zone บีบให้แคบลงได้อีก · Own transport โชว์ถึงคำว่า Pier ก็ได้ · เพื่อมีที่ให้ Send back"
         Zone 116 → 96 · ชื่อพื้นที่ยาวสุดที่ใช้จริงคือ "Tub Lamu Pier" (ตัด "(self-arrive)" ออกตอนโชว์) · Send back 128 → 148 */
      + _c(172) + _c(50) + _c(96) + _c(148)                  /* Pickup · Room · Zone · Send back */
      + (vanMode ? '' : _c(74))                              /* Add-on */
      + _c(128)                                              /* Special request */
      + (vanMode ? '' : _c(86) + _c(94) + _c(48))            /* Pay · Total · (VC) · Total เผื่อยอดหลักล้าน */
      /* §baCellFit (2026-10-03) · โหมดจัดเรือ ช่องนี้มี ช่องติ๊ก + ปุ่มเลือกเรือ + ⤴ + ⇆ รวมราว 146px
         แต่คอลัมน์ถูกตรึงไว้ 96px (ตั้งไว้สำหรับป้ายชื่อเรือของโหมดปกติ) · ของในช่องจัดกึ่งกลาง
         จึงล้นออกสองข้างเท่า ๆ กัน: ช่องติ๊กหลุดไปซ่อนใต้คอลัมน์ VC ปุ่ม ⇆ โดนตัดที่ขอบขวา
         แถวที่เห็นช่องติ๊กมีแต่ใบ 1 คน (ไม่มีปุ่ม ⇆) · ขยายคอลัมน์เฉพาะโหมดจัดเรือ โหมดปกติเท่าเดิม */
      + _c(boatMode ? 186 : 96)                              /* Boat · ชื่อเรือพร้อมตัวย่อสองตัว · §bacPill โหมดเรือ 138→186 ชื่อเรือ + ปุ่มเล็กบรรทัดเดียว */
      + (rcMode ? _c(106) : '')
      + (wxClosed ? _c(94) : '')
      + '</colgroup>';
    /* §pbGap (2026-10-02) · เว้นบรรทัดก่อนและหลังกลุ่ม Lock
       แถบยอดรวม · แถวล็อก · แถบ CHARTER ติดกันสามชั้น อ่านเหมือนก้อนเดียว
       ตัวเลขใต้ AD ของแถวล็อก (ที่ยังกันไว้) จึงดูเหมือนเป็นส่วนของยอดรวมข้างบน */
    const _lkGap = (boatLockRows || lockBlocks) ? `<tr class="t2-zgap t2-lkgap"><td colspan="${COLN}"></td></tr>` : '';
    const zoneTable = (zoneBlocks || lockBlocks || boatLockRows || pendBlocks) ? `
        <div class="t2-tblscroll">
          <table class="t2-mtbl t2-fixed${vanMode?' t2-van':''}">
            ${colGroup}
            <thead><tr>
              <th class="t2-vc">Voucher</th>${agencyTh}<th class="t2-cu">Customer (lead)</th>
              <th class="t2-c">AD</th><th class="t2-c">CHD</th><th class="t2-c">INF</th><th class="t2-c">FOC</th>
              <th>Time</th>${vanMode?`<th class="t2-c t2-gwrap" style="color:#0C6B47;background:#DCF0E7;white-space:nowrap" title="${laT('ติ๊กแถวที่จะไปด้วยกัน แล้วกดจับกลุ่ม')}">&#10003; ${laT('กลุ่ม')}</th>`:''}<th class="t2-pk">Pickup</th><th class="t2-c">Room</th>${zoneTh}<th>Send back</th>${vanMode?'':'<th>Add-on</th>'}<th>Special request</th>${vanMode?'':'<th>Pay</th><th class="t2-r">Total</th><th class="t2-c"></th>'}
              <th class="t2-c${(boatMode&&!rcMode&&!wxClosed)?' t2-bst':''}"${boatMode?' style="color:#12518F;background:#E2EEFA;white-space:nowrap"':''}>&#128676; Boat${boatMode?` <button onclick="baAutoAssign('${date}','${rid}')" style="background:#185FA5;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin-left:4px">auto</button>`:''}</th>
              ${rcMode?`<th class="t2-c" style="color:#7A4A00;background:#FAEBD2;white-space:nowrap">&#9989; Re-confirm <button onclick="bookingV2ReconfirmAll('${date}','${rid}','list')" title="ยืนยันทั้งหมด (list)" style="background:#7A4A00;color:#fff;border:none;border-radius:5px;padding:2px 7px;font-size:9px;font-weight:700;cursor:pointer;font-family:inherit;margin-left:4px">all</button></th>`:''}
              ${wxClosed?'<th class="t2-c" style="color:#A32D2D;background:#FBE8E4;white-space:nowrap">&#9928; Manage</th>':''}
            </tr></thead>
            <tbody>${_pband}${pendBlocks}${_lkGap}${boatLockRows}${lockBlocks}${zoneBlocks?_lkGap:''}${zoneBlocks}</tbody>
          </table>
        </div>` : '';

    // ── Seat locks held on this trip · อ่านไว้ข้างบนแล้ว (§btLkBand) ──
    const _subBtn='font-size:10px;font-weight:700;color:#534AB7;background:#EEEDFE;border:1px solid #CECBF6;border-radius:6px;padding:3px 8px;cursor:pointer;font-family:inherit';
    const _relBtn='font-size:10px;font-weight:700;color:#A32D2D;background:#FDECEA;border:1px solid #F5C9C4;border-radius:6px;padding:3px 8px;cursor:pointer;font-family:inherit';
    const lockChips = trParents.map(l=>{
      const kids=(typeof bookingV2LockChildren==='function')?bookingV2LockChildren(l.id, date):[];   /* §lkSubDay */
      const held=(typeof bookingV2LockHeldRemaining==='function')?bookingV2LockHeldRemaining(l,date):bookingV2LockRemaining(l,date);
      const unalloc=(typeof bookingV2LockUnalloc==='function')?bookingV2LockUnalloc(l, date):0;
      const subChips=kids.map(c=>`<span class="t2-lockchip" style="background:#F3F2FB;border-color:#DAD6F5;color:#4A3FA0">&#8627; ${esc(c.subName||'ย่อย')} &middot; ${bookingV2LockRemaining(c,date)}</span>`).join('');
      const _cut=(typeof bookingV2LockCutoffLabel==='function')?bookingV2LockCutoffLabel(l):'';
      const _od=(typeof bookingV2LockOverdue==='function') && bookingV2LockOverdue(l, date);   // §lkNoAuto
      // click the name → manage popup (add sub-group / release) instead of inline buttons
      return `<span class="t2-lockchip t2-lockchip-btn" onclick="bookingV2LockManageOpen('${l.id}')" style="cursor:pointer" title="คลิกเพื่อจัดการ · เพิ่มกรุ๊ปย่อย / ปล่อย">${esc(bookingV2LockHolderName(l))} &middot; ${held}${kids.length?` <span class="t2-lockm" style="background:#EEEDFE;color:#534AB7">${kids.length} ย่อย</span>`:''}${bookingV2LockSpansDays(l)?` <span class="t2-lockm">bulk</span>`:''}${_od?` <span class="t2-lockm" style="background:#FDECEA;color:#A32D2D">&#9888; เลยกำหนด</span>`:(_cut?` <span class="t2-lockm" style="background:#E1F5EE;color:#0F6E56">${esc(_cut)}</span>`:'')} <span style="opacity:.5;font-size:10px">&#9662;</span></span>${subChips}`;
    }).join('');
    const lockBar = `
      <div class="t2-lockbar">
        ${trLockedTotal>0?`<span class="t2-lockbadge">&#128274; ${trLockedTotal} locked</span>${lockChips}`:`<span style="font-size:10.5px;color:#9a3b21">ยังไม่ล็อคที่นั่งทริปนี้</span>`}
        <button class="t2-lockmanage" style="color:#0F6E56;border-color:#BFE3CC;margin-left:auto" onclick="bookingV2LockFromCalendar('${rid}','${date}')" title="ล็อคที่นั่งทริปนี้">&#128274; ล็อคที่นั่ง</button>
        <button class="t2-lockmanage" style="margin-left:0" onclick="bookingV2SwitchTab('locks')" title="Manage in Seat Locks">ทั้งหมด &rarr;</button>
      </div>`;

    // ── Rescheduled-away bookings · faint ghost rows kept on the original date (weather + manual reschedule) ──
    const _wxGhosts = wxClosed ? (SB_BOOKINGS||[]).filter(b=> b.weatherResolve && b.weatherResolve.event===(rid+'|'+date) && b.weatherResolve.outcome==='reschedule' && b.weatherResolve.newDate).map(b=>({bk:b, nd:b.weatherResolve.newDate, wx:true})) : [];
    const _mvGhosts = (SB_BOOKINGS||[]).filter(b=> !_wxGhosts.some(g=>g.bk===b) && b.reschedule && b.reschedule.fromDate===date && b.reschedule.toDate && (b.trips||[]).some(t=>t.routeId===rid)).map(b=>({bk:b, nd:b.reschedule.toDate, wx:false}));
    const _ghosts = _wxGhosts.concat(_mvGhosts).filter(g => !(_sv && typeof bookingV2SalesFilterOn==='function' && bookingV2SalesFilterOn()) || bookingV2SalesRowOk({bk:g.bk}));   /* §salesHead3 */
    const ghostBlock = _ghosts.length ? `
      <div class="t2-ghost-sec">
        <div class="t2-ghost-hd">&#10515; Rescheduled away · ${_ghosts.length} booking(s) <span style="font-weight:500;text-transform:none;color:#9a6">(original details kept for reference)</span></div>
        ${_ghosts.map(g=>{
          const bk=g.bk; const norm=bookingV2Norm(bk);
          const mt=(bk.trips||[]).find(t=>t.routeId===rid && t.date===g.nd) || (bk.trips||[]).find(t=>t.routeId===rid) || {};
          const gpax=(typeof bookingV2PaxAllTot==='function')?bookingV2PaxAllTot(mt.pax||{}):0;
          const lead=bk.leadPax||bk.customerName||'—';
          const nd=g.nd;
          const why=g.wx?(' · '+((TCX_R[tcxReason(rid,date)]||TCX_R.weather).en).toLowerCase()):(bk.reschedule&&bk.reschedule.reason?(' · '+bk.reschedule.reason):'');   /* §tcxBkWhy */
          let ndLbl=nd; try{ ndLbl=new Date(nd+'T00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}); }catch(e){}
          return `<div class="t2-ghost-row">
            <span class="t2-ghost-vc">${bk.voucherRef?esc(bk.voucherRef):esc(bk.code||bk.id)}</span>
            <span class="t2-ghost-ag">${esc(norm.agentName)}</span>
            <span class="t2-ghost-cu">${esc(lead)}</span>
            <span class="t2-ghost-px">${gpax} pax</span>
            ${bookingV2DoneAtHtml(bookingV2MovedAt(bk, date, nd))}
            <span class="t2-ghost-mv">&#9201; Moved &rarr; ${esc(ndLbl)}${esc(why)}</span>
            <button class="t2-ghost-go" onclick="event.stopPropagation();bookingV2GoBooking('${nd}','${esc(bk.id)}')" title="Go to new date">View new date &rarr;</button>
          </div>`;
        }).join('')}
      </div>` : '';

    // ── Cancelled bookings · kept as a record in their own block · not counted in totals ──
    // §pendSeat · กลุ่มรออนุมัติของทริปนี้ · แสดงเหนือ manifest ไม่ปนกับคนที่จะเดินทางจริง
    const _cxlRows = grp.filter(r=>r.cxl);
    /* §cxlFold (2026-10-13) · owner "รายการยกเลิกทำเป็นซ่อนได้ไหม และถ้าจะดูให้ User กด"
       เริ่มต้นพับไว้ เหลือแถบหัวบรรทัดเดียว · กดแถบแล้วกาง/พับ ที่หน้าจอทันที (ไม่วาดใหม่)
       จำไว้ในหน่วยความจำต่อ วัน+โปรแกรม · วาดใหม่ (มีคนเซฟ ฯลฯ) ยังกางค้างไว้ · โหลดหน้าใหม่กลับไปพับ */
    const _cxlKey = date+'|'+rid;
    const _cxlOpen = !!(window._bkV2CxlOpen && window._bkV2CxlOpen[_cxlKey]);
    const cxlBlock = _cxlRows.length ? `
      <div class="t2-cxl-sec${_cxlOpen?' open':''}">
        <div class="t2-cxl-hd" role="button" tabindex="0" onclick="bookingV2CxlToggle(this,'${esc(_cxlKey)}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();bookingV2CxlToggle(this,'${esc(_cxlKey)}')}" title="${laT('กดเพื่อดู / ซ่อนรายการที่ยกเลิก')}">&#10005; Cancelled &middot; ${_cxlRows.length} booking${_cxlRows.length>1?'s':''} <span style="font-weight:500;text-transform:none;color:#b08">(record kept &middot; not counted)</span><span class="t2-cxl-tg"><span class="sh">${laT('ดูรายการ')}</span><span class="hd">${laT('ซ่อน')}</span> <i>&#9662;</i></span></div>
        <div class="t2-cxl-list">
        ${_cxlRows.map(r=>{
          const bk=r.bk; const norm=bookingV2Norm(bk);
          const lead=bk.leadPax||bk.customerName||'—';
          const cpax=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
          const cc=bk.cancellation||null;
          const chLbl = cc ? (cc.chargeType==='full'?('Full charge ฿'+Math.round(cc.chargeAmount||0).toLocaleString()):cc.chargeType==='partial'?('Charge ฿'+Math.round(cc.chargeAmount||0).toLocaleString()):'No charge') : (bk.status==='cancelled_weather'?((TCX_R[tcxBkReason(bk)]||TCX_R.weather).en):'—');   /* §tcxBkWhy */
          return `<div class="t2-cxl-row">
            <span class="t2-cxl-vc">${bk.voucherRef?esc(bk.voucherRef):esc(bk.code||bk.id)}</span>
            <span class="t2-cxl-ag">${esc(norm.agentName)}</span>
            <span class="t2-cxl-cu">${esc(lead)}</span>
            <span class="t2-cxl-px">${cpax} pax</span>
            ${bookingV2DoneAtHtml(bookingV2CxlAt(bk)) || '<span class="t2-doneat none"></span>'}
            <span class="t2-cxl-ch">${chLbl}</span>
            <span class="t2-cxl-rs">${cc&&cc.reason?esc(cc.reason):''}</span>
            <button class="t2-ghost-go" onclick="event.stopPropagation();bookingV2OpenDetail('${esc(bk.id)}')" title="View booking">View</button>
            <button class="t2-ghost-go" style="color:#0F6E56;border-color:#9FE1CB" onclick="event.stopPropagation();bookingV2RestoreBooking('${esc(bk.id)}')" title="${laT('กู้คืน booking (ยกเลิกการยกเลิก)')}">&#8634; ${laT('กู้คืน')}</button>
          </div>`;
        }).join('')}
        </div>
      </div>` : '';

    // ── Per-boat load strip (under the trip header · ALWAYS shown when boats serve this trip) ──
    //    Shows which boat carries how many guests · richer (A/C/I/F + seats left) in Boat Assign mode.
    let boatStrip='';
    let _prepInStrip=false;   // true when Prep was folded into the compact boat strip (normal view) → skip standalone prepBar
    let _addonInStrip=false;  // true when Add-ons were folded into the "รวม" summary row → skip the standalone Add-ons bar
    let headBoats=boatChip;   // header right-side boat display (count chip in normal view · falls back to boatChip)
    {
      const baBoats = (typeof baBoatsForRoute==='function') ? baBoatsForRoute(date, rid) : [];
      if(baBoats.length || boatMode){
        const agg={}; baBoats.forEach(x=>agg[x.boatId]={ad:0,chd:0,inf:0,foc:0,tot:0,lang:{},veg:0,vegan:0,halal:0,allerg:0});
        let uAd=0,uChd=0,uInf=0,uFoc=0,uTot=0,uBk=0;
        grp.filter(r=>!r.cxl).forEach(r=>{ const bid=bkOpsRead(r.bk,date).boatId;   /* §per-trip ops */ const a=P(r.pax,'ad'),c=P(r.pax,'chd'),i=P(r.pax,'inf'),f=P(r.pax,'foc'),t=a+c+i+f;
          if(bid && agg[bid]){ const o=agg[bid]; o.ad+=a;o.chd+=c;o.inf+=i;o.foc+=f;o.tot+=t;
            const gd=r.bk.guides||{}; if(gd.english)o.lang['EN']=(o.lang['EN']||0)+t; if(gd.russian)o.lang['RU']=(o.lang['RU']||0)+t; if(gd.chinese)o.lang['CN']=(o.lang['CN']||0)+t; const _ol=(gd.otherLang||'').trim(); if(_ol)o.lang[_ol]=(o.lang[_ol]||0)+t;
            const mm=r.bk.specialMeals||{}; o.veg+=mm.veg||0; o.vegan+=mm.vegan||0; o.halal+=mm.halal||0; o.allerg+=(typeof bookingV2AllergyCount==='function')?bookingV2AllergyCount(mm):((mm.allergies||'').trim()?1:0);
          }
          else if(!bid){ uAd+=a;uChd+=c;uInf+=i;uFoc+=f;uTot+=t; uBk++; }
        });
        const initials=s=>String(s||'?').replace(/[^A-Za-z0-9 ]/g,'').trim().slice(0,2).toUpperCase()||'?';
        if(boatMode){
        // ── Boat Assign mode · rich per-boat KPI cards ──
        // KPI mini-cells (number above · label below · divider) like the trip header
        const kc=(v,l,red)=>`<div style="flex:1;text-align:center;border-left:1px solid #efeee8;padding:0 1px"><div style="font-family:'DM Mono',monospace;font-size:12px;font-weight:700;line-height:1;color:${red&&v?'#A32D2D':'#1B2A55'}">${v}</div><div style="font-size:7.5px;color:#a3a39b;font-weight:700;letter-spacing:.03em;margin-top:1px">${l}</div></div>`;
        const kpis=(o)=>`<div style="display:flex;border-top:1px solid #f0eee7;padding-top:4px">${kc(o.ad,'AD').replace('border-left:1px solid #efeee8','border-left:none')}${kc(o.chd,'CHD')}${kc(o.inf,'INF')}${kc(o.foc,'FOC',true)}</div>`;
        // Option B card · compact · fixed equal width · 2 rows (header + KPI row)
        const CARD='background:#fff;border:1px solid #e6e4dd;border-radius:9px;padding:7px 9px;display:flex;flex-direction:column;gap:5px;width:200px;box-sizing:border-box';
        const chips=baBoats.map((x,ix)=>{ const g=agg[x.boatId]; const cap=laCapOn(x.boat,date); const rem=cap-g.tot; const over=rem<0; const col=boatColor[x.boatId]||['#E6F1FB','#185FA5'];
          return `<div style="${CARD}${over?';border-color:#E6C9C3':''}">
            <div style="display:flex;align-items:center;gap:8px">
              <div style="width:26px;height:26px;border-radius:50%;background:${col[0]};color:${col[1]};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:10px;flex:none;font-family:'DM Mono',monospace">${initials(x.boat.name||x.boatId)}</div>
              <div style="flex:1;min-width:0">
                <div style="font-weight:700;font-size:12px;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.boat.name||x.boatId)}</div>
                <div style="font-size:9.5px;font-weight:700;color:${over?'#A32D2D':(rem===0?'#0F6E56':'#185FA5')}">${over?('เกิน '+Math.abs(rem)):(rem+' ที่ว่าง')}</div>
              </div>
              <div style="text-align:right;flex:none"><div style="font-size:15px;font-weight:700;line-height:1;font-family:'DM Mono',monospace;color:${over?'#A32D2D':'#1B2A55'}">${g.tot}<span style="font-size:10px;color:#b0b0a8">/${cap}</span></div></div>
            </div>
            ${kpis(g)}
          </div>`; }).join('');
        const unChip = uTot>0 ? `<div style="${CARD};border-color:#E6B97A;background:#FFF9F0">
            <div style="display:flex;align-items:center;gap:8px">
              <div style="width:26px;height:26px;border-radius:50%;background:#FAEEDA;color:#9A5B00;display:flex;align-items:center;justify-content:center;font-size:14px;flex:none">&#9888;</div>
              <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:12px;line-height:1.15;color:#9A5B00">ยังไม่ assign</div><div style="font-size:9.5px;font-weight:700;color:#9A5B00">${uBk} booking</div></div>
              <div style="text-align:right;flex:none"><div style="font-size:15px;font-weight:700;line-height:1;font-family:'DM Mono',monospace;color:#9A5B00">${uTot}</div></div>
            </div>
            ${kpis({ad:uAd,chd:uChd,inf:uInf,foc:uFoc})}
          </div>` : (baBoats.length?`<div style="align-self:center;font-size:11px;color:#0F6E56;font-weight:700;white-space:nowrap">&#10003; assigned ครบ</div>`:'');
        const inner = baBoats.length ? (chips+unChip) : '<span style="font-size:11px;color:#A32D2D;font-weight:600">⚠ ยังไม่ได้ assign เรือใน Boat Operation</span>';
        boatStrip = `<div class="t2-boatstrip"><span class="t2-boatstrip-lbl">&#128676; Boats</span><div class="t2-boats" style="flex-wrap:wrap;gap:9px">${inner}</div></div>`;
        } else {
        // ── Normal view · collapsible per-boat panel ──
        //   header  = avatar-stack + "N เรือ"  ·  always-visible mini chips = per-boat headcount/cap
        //   expand  = grid of per-boat guide + special-meal chips  ·  footer = trip-level prep summary
        const _stack = baBoats.slice(0,3).map((x,ix)=>{ const col=boatColor[x.boatId]||['#E6F1FB','#185FA5']; return `<span class="t2-bstk" style="background:${col[1]};${ix?'margin-left:-7px':''}">${initials(x.boat.name||x.boatId)}</span>`; }).join('');
        if(baBoats.length) headBoats = `<span class="t2-boatcount"><span style="display:inline-flex">${_stack}</span>${baBoats.length} เรือ</span>`;
        const _miniChips = baBoats.map(x=>{ const g=agg[x.boatId]; const cap=laCapOn(x.boat,date); const over=(cap-g.tot)<0; const col=boatColor[x.boatId]||['#E6F1FB','#185FA5'];
          return `<span class="t2-mchip${over?' t2-mchip-over':''}"><span class="t2-mav" style="background:${over?'#C0392B':col[1]}">${initials(x.boat.name||x.boatId)}</span>${esc(x.boat.name||x.boatId)} <b${over?' style="color:#A32D2D"':''}>${g.tot}/${cap}</b></span>`; }).join('');
        const _miniUn = uTot>0 ? `<span class="t2-mchip t2-mchip-un"><span class="t2-mav" style="background:#9A5B00">&#9888;</span>ยังไม่ assign <b>${uTot}</b></span>` : '';
        const _langOf=(o)=>Object.keys(o.lang||{}).map(code=>{ const lc=bookingV2LangColors(code); return `<span class="t2-dchip" style="background:${lc[0]};color:${lc[1]}">${esc(code)} ${o.lang[code]}</span>`; });
        const _foodOf=(o)=>{ const out=[]; if(o.veg) out.push(`<span class="t2-dchip" style="background:#EAF3DE;color:#3B6D11">${o.veg} veg</span>`); if(o.vegan) out.push(`<span class="t2-dchip" style="background:#EAF3DE;color:#3B6D11">${o.vegan} vegan</span>`);   /* §gdVegan */ if(o.halal) out.push(`<span class="t2-dchip" style="background:#E1F5EE;color:#0F6E56">${o.halal} halal</span>`); if(o.allerg) out.push(`<span class="t2-dchip" style="background:#FCEBEB;color:#A32D2D">&#9888; ${o.allerg}</span>`); return out; };
        const _gridCells = baBoats.map(x=>{ const g=agg[x.boatId]; const cap=(typeof boatCapFor==='function')?boatCapFor(x.boatId,date):(x.boat.cap||0); const over=(cap-g.tot)<0; const col=boatColor[x.boatId]||['#E6F1FB','#185FA5']; const ch=[].concat(_langOf(g),_foodOf(g));
          const _capB=(typeof boatCapBadge==='function')?boatCapBadge(x.boatId,date,'sm'):'';   // §cap override รายวัน · คลิกที่ตัวเลขเพื่อแก้
          return `<div class="t2-bcell${over?' t2-bcell-over':''}"><span class="t2-mav" style="background:${over?'#C0392B':col[1]};flex:none">${initials(x.boat.name||x.boatId)}</span><span class="t2-bcell-nm">${esc(x.boat.name||x.boatId)}</span><span class="t2-bcell-cap" onclick="event.stopPropagation();boatCapModalOpen('${x.boatId}','${date}',function(){ if(typeof bookingV2Render==='function') bookingV2Render(); })" title="คลิกเพื่อปรับที่นั่งของลำนี้ เฉพาะวันนี้"${over?' style="color:#A32D2D;cursor:pointer"':' style="cursor:pointer"'}>${g.tot}/${cap}${_capB}</span><span class="t2-bcell-chips">${ch.join('')||'<span style="color:#b0b0a8;font-size:10px">&mdash;</span>'}</span></div>`; }).join('');
        const _ovChips=[].concat(_guideChips,_foodChips,_bagChips);
        const _ovAll=_ovChips.concat(_addonSum);   // Add-ons folded into the "รวม" row (per user · saves a row)
        const ovSummary = _ovAll.length ? `<div class="t2-boatsum"><span class="t2-boatsum-lbl">รวม</span>${_ovAll.join('')}</div>` : '';
        if(_ovChips.length) _prepInStrip = true;
        if(_addonSum.length) _addonInStrip = true;
        boatStrip = `<details class="t2-boatbox"><summary class="t2-boatsummary"><span class="t2-boatstrip-lbl">&#128676; Boats</span><span class="t2-minichips">${_miniChips}${_miniUn}</span><span class="t2-boatexpand">ไกด์ · อาหารรายลำ <span class="t2-caret">&#9662;</span></span></summary><div class="t2-bgrid">${_gridCells}</div></details>${ovSummary}`;
        }
      }
    }
    // ── Boat Assign · bulk action bar (shows when rows are ticked) → pick a boat → assign all at once ──
    let boatSelStrip='';
    if(boatMode){
      const _bsel=window._bkV2BoatSel||{};
      const _selRows=grp.filter(r=>!r.cxl && _bsel[r.bk.id]);
      if(_selRows.length){
        const _selPax=_selRows.reduce((s,r)=>s+(P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc')),0);
        const _bboats=(typeof baBoatsForRoute==='function')?baBoatsForRoute(date,rid):[];
        let _bopts='<option value="">— เลือกเรือที่จะลง —</option>';
        _bboats.forEach(x=>{ const cap=laCapOn(x.boat,date); const load=(typeof baAssignedPax==='function')?baAssignedPax(date,x.boatId):0; const room=cap-load; _bopts+=`<option value="${x.boatId}">${(x.boat.name||x.boatId).replace(/</g,'')} · ${load}/${cap}${room>0?(' · ว่าง '+room):(room<0?(' · เกิน '+(-room)):' · เต็ม')}</option>`; });
        boatSelStrip=`<div class="bkv2-boatselbar" style="position:sticky;bottom:-12px;z-index:20;display:flex;align-items:center;gap:10px;padding:10px 14px 10px 21px;background:#EAF3FB;border-top:2px solid #185FA5;box-shadow:0 -6px 16px rgba(12,68,124,.16);border-radius:0 0 14px 14px;overflow-x:auto;flex-wrap:nowrap;justify-content:flex-end">
          <button onclick="event.stopPropagation();bookingV2BoatSelClear()" style="background:transparent;border:none;color:#888;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none">ล้างที่เลือก</button>
          <span style="display:inline-flex;align-items:baseline;gap:8px;flex:none"><span class="bkv2-selcount" style="background:#185FA5;color:#fff;font-family:'DM Mono',monospace;font-size:22px;font-weight:700;line-height:1;border-radius:10px;padding:6px 14px;box-shadow:0 2px 6px rgba(24,95,165,.3)">${_selPax}</span><span style="color:#0C447C;font-size:13px;font-weight:700">pax</span><span style="color:#5a7290;font-size:11px;font-family:'DM Mono',monospace">· ${_selRows.length} ราย</span></span>
          <span style="color:#0C447C;font-size:12px;font-weight:700;flex:none">&#128676; จัดลงเรือ:</span>
          <select onchange="if(this.value){bookingV2BoatAssignSelected('${date}','${rid}',this.value)}" style="border:1px solid #9FC5EC;border-radius:7px;padding:6px 9px;font-size:12px;font-family:inherit;background:#fff;font-weight:600;color:#0C447C;flex:none">${_bopts}</select>
          ${/* §upgMulti · ย้ายทุกแถวที่ติ๊กไปอีกโปรแกรมในครั้งเดียว */''}<button type="button" data-babtn="upsel" onclick="event.stopPropagation();bookingV2BoatUpgradeSelected('${date}','${rid}')" title="${laT('ย้ายทุกแถวที่ติ๊กไปอีกโปรแกรม')}" style="border:none;border-radius:7px;padding:7px 13px;font-size:12px;font-family:inherit;font-weight:700;background:#6B289A;color:#fff;cursor:pointer;white-space:nowrap;flex:none">&#10548; Upgrade ${_selRows.length} ${laT('ราย')}</button>
        </div>`;
      }
    }
    // ── Van summary strip + job-order buttons (Van Assign mode) ──
    let vanStrip='';
    if(vanMode){
      const vagg={}; let unTot=0, selfTot=0, partnerTot=0;
      grp.filter(r=>!r.cxl).forEach(r=>{ const b=r.bk; const z=r.zone; const full=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc');
        if(z==='NoTransfer'||z==='NT'){ selfTot+=full; return; }
        if(_partnerPickup(r)){ partnerTot+=full; return; }
        const _amn = b.pickupArea || ((b.pickupAreaId && typeof bookingV2GetArea==='function') ? ((bookingV2GetArea(b.pickupAreaId)||{}).name||'') : '');
        const _bo=(typeof bkOpsRead==='function')?bkOpsRead(b,date):(b.ops||{});   /* §per-trip ops · แถบสรุปรถต้องนับของวันนั้น */
        if(_bo&&Array.isArray(_bo.vanSplits)&&_bo.vanSplits.length){ _bo.vanSplits.forEach(s=>{ const hp=+s.pax||0; if(s.vanId){ (vagg[s.vanId]=vagg[s.vanId]||{pax:0,bk:0,grp:{},area:{},gpax:{}}); vagg[s.vanId].pax+=hp; vagg[s.vanId].bk++; const _gg=+s.vanGroup||0; if(_gg>0){ vagg[s.vanId].grp[_gg]=1; vagg[s.vanId].gpax[_gg]=(vagg[s.vanId].gpax[_gg]||0)+hp; } const _a=s.pickAreaId?(((typeof bookingV2GetArea==='function'?(bookingV2GetArea(s.pickAreaId)||{}).name:'')||s.pickZone||'')):_amn; if(_a) vagg[s.vanId].area[_a]=1; } else unTot+=hp; }); }
        else { const vid=_bo&&_bo.vanId; if(vid){ (vagg[vid]=vagg[vid]||{pax:0,bk:0,grp:{},area:{},gpax:{}}); vagg[vid].pax+=full; vagg[vid].bk++; const _gg=+(_bo&&_bo.vanGroup)||0; if(_gg>0){ vagg[vid].grp[_gg]=1; vagg[vid].gpax[_gg]=(vagg[vid].gpax[_gg]||0)+full; } if(_amn) vagg[vid].area[_amn]=1; } else if(!_btGone(b,full)) unTot+=full; }   /* §nsGone */
      });
      const vcards=Object.keys(vagg).map(vid=>{ const v=vehGet(vid)||{}; const g=vagg[vid]; const cap=v.capacity||0; const c=vanColor[vid]||['#E1F5EE','#0F6E56'];
        const _grps=Object.keys(g.grp||{}).map(Number).filter(x=>x>0).sort((a,b)=>a-b);
        /* ══ §vgRound2 · คันที่วิ่งโปรแกรมเดิมหลายรอบ ต้องนับที่นั่ง "รายรอบ" ══
           เดิมบวกรวมทุกกรุ๊ป · โกอู๊ด1 รับ 4 คนรอบเช้า แล้วอีก 9 คนรอบสาย
           ขึ้นเป็น 13/12 pax แดงเถือก เหมือนรถบรรทุกเกิน ทั้งที่แต่ละรอบไม่เกินสักรอบ
           คนดูแถบนี้จะรีบไปหารถเพิ่มโดยไม่จำเป็น */
        const _rMulti=_grps.length>=2;
        const _rPax=_rMulti?_grps.map(x=>+((g.gpax||{})[x]||0)):[];
        const _rMax=_rMulti?Math.max.apply(null,_rPax):g.pax;
        const over=cap>0 && _rMax>cap;
        const _paxTxt=_rMulti?_rPax.join('+'):String(g.pax);
        const _paxTip=_rMulti?('วิ่ง '+_grps.length+' รอบ · '+_grps.map((x,i)=>'รอบ '+(i+1)+' '+_rPax[i]+' คน').join(' · ')+(cap?(' · รถ '+cap+' ที่นั่ง'):'')):'';
        const _grpBadge=_grps.length?`<span title="${esc(_rMulti?_paxTip:('กรุ๊ป '+_grps.join(' · ')))}" style="background:${c[1]};color:#fff;font-size:8.5px;font-weight:700;border-radius:4px;padding:0 5px;margin-right:5px;white-space:nowrap;flex:none">${_rMulti?'&#8635; ':''}${_grps.join('+')}</span>`:'';
        const _areas=Object.keys(g.area||{}).filter(Boolean);
        const _areaLine=_areas.length?`<div style="font-size:8.5px;color:#B07A1F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px" title="รับที่: ${esc(_areas.join(' · '))}">&#128205; ${esc(_areas.join(' · '))}</div>`:'';
        /* §btTune · ชิปรถตู้เดิมกว้างขั้นต่ำ 220px · สามคันก็เต็มแถบ ต้องไถหาคันที่สี่
           ลดขนาดตัวหนังสือกับระยะขอบ แล้วปล่อยความกว้างให้พอดีเนื้อหา */
        return `<div onclick="event.stopPropagation();bookingV2ScrollToVan('${rid}','${vid}')" title="คลิกเพื่อเลื่อนไปที่แถวของ ${esc(v.name||vid)}" style="background:#fff;border:1px solid ${over?'#E6C9C3':'#e6e4dd'};border-radius:8px;padding:4px 8px;display:flex;align-items:center;gap:6px;min-width:0;box-sizing:border-box;cursor:pointer">
          <span style="width:8px;height:8px;border-radius:50%;background:${c[1]};flex:none"></span>
          <div style="flex:1;min-width:0"><div style="font-weight:700;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:flex;align-items:center">${_grpBadge}<span style="overflow:hidden;text-overflow:ellipsis">${esc(v.name||vid)}${v.plate&&v.plate!=='-'?` <span style="font-size:9px;color:#999;font-family:'DM Mono',monospace">${esc(v.plate)}</span>`:''}</span></div><div style="font-size:9px;color:#7a7a72"${_paxTip?` title="${esc(_paxTip)}"`:''}>${g.bk} booking · <span style="font-weight:700;color:${over?'#A32D2D':'#0F6E56'}">${_paxTxt}${cap?'/'+cap:''} pax</span></div>${_areaLine}</div>
        </div>`; }).join('');
      const extra=[]; if(unTot>0) extra.push(`<span style="font-size:11px;font-weight:700;color:#9A5B00;background:#FFF9F0;border:1px solid #E6B97A;border-radius:8px;padding:6px 10px">&#9888; ยังไม่จัดรถ ${unTot} pax</span>`);
      if(selfTot>0) extra.push(`<span style="font-size:11px;color:#5F5E5A;background:#F1EFE8;border-radius:8px;padding:6px 10px">self-arrive ${selfTot} pax</span>`);
      if(partnerTot>0) extra.push(`<span style="font-size:11px;color:#0F6E56;background:#E1F5EE;border-radius:8px;padding:6px 10px">Partner pickup ${partnerTot} pax</span>`);
      const vanBtns=Object.keys(vagg).length?`<button onclick="event.stopPropagation();bookingV2VanClearRoute('${date}','${rid}')" title="ล้างการจัดรถของโปรแกรมนี้" style="background:#fff;border:1px solid #E6C9C3;color:#A32D2D;border-radius:6px;padding:5px 9px;font-size:10.5px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none">ล้าง</button>`:'';
      // Two stacked rows — Van summary + Grouping bar — both shown from the start of Van Assign mode, pinned together as one sticky unit (total 96px)
      const _selKeys=Object.keys(window._bkV2VanSel||{}).filter(k=>window._bkV2VanSel[k]);
      const _selTrip=[]; _selKeys.forEach(k=>{ const p=String(k).split('@'); const r=grp.find(rr=>!rr.cxl&&rr.bk.id===p[0]); if(!r)return; const _ro=(typeof bkOpsRead==='function')?bkOpsRead(r.bk,date):(r.bk.ops||{}); let head; if(p.length>1 && _ro&&Array.isArray(_ro.vanSplits)&&_ro.vanSplits[+p[1]]) head=+_ro.vanSplits[+p[1]].pax||0; else head=P(r.pax,'ad')+P(r.pax,'chd')+P(r.pax,'inf')+P(r.pax,'foc'); _selTrip.push({zone:((r.charter&&!r.cxl)?'__CHARTER__':r.zone), head}); });   /* §charter · ต้องใช้ pseudo-zone เดียวกับที่ _bkV2InZone รู้จัก */
      const vanRow = `<div style="display:flex;align-items:center;gap:7px;height:44px;box-sizing:border-box;padding:0 16px 0 21px;background:#F3FBF7;overflow-x:auto;flex-wrap:nowrap"><span class="t2-boatstrip-lbl" style="color:#0F6E56;flex:none">&#128656; Vans</span>${vanBtns}<div class="t2-boats" style="flex-wrap:nowrap;gap:9px">${vcards||''}${extra.join('')||(!vcards?'<span style="font-size:11px;color:#8a8a82;white-space:nowrap">ยังไม่มีการจัดรถ</span>':'')}</div></div>`;
      let groupRow;
      if(_selTrip.length){
        const _sz=_selTrip[0].zone;
        const inZone=_selTrip.filter(a=>a.zone===_sz);
        const selPax=inZone.reduce((s,a)=>s+a.head,0);
        const existing=[...new Set([].concat.apply([],grp.filter(r=>((r.charter&&!r.cxl)?'__CHARTER__':r.zone)===_sz).map(r=>{ const _o=(typeof bkOpsRead==='function')?bkOpsRead(r.bk,date):(r.bk.ops||{}); if(_o&&Array.isArray(_o.vanSplits)) return _o.vanSplits.map(s=>+s.vanGroup||0); return [+(_o&&_o.vanGroup)||0]; })).filter(g=>g>0))].sort((a,b)=>a-b);   /* §vgrpWrap · เรียงเลขกรุ๊ป 1→N */
        groupRow=`<div style="display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 16px 0 21px;background:#EAF3FB;border-top:1px solid #CFE0F2;overflow-x:auto;flex-wrap:nowrap">
          <span style="display:inline-flex;align-items:baseline;gap:8px;flex:none"><span class="bkv2-selcount" style="background:#185FA5;color:#fff;font-family:'DM Mono',monospace;font-size:24px;font-weight:700;line-height:1;border-radius:10px;padding:7px 16px;box-shadow:0 2px 6px rgba(24,95,165,.3)">${selPax}</span><span style="color:#0C447C;font-size:13px;font-weight:700">pax</span><span style="color:#5a7290;font-size:11px;font-family:'DM Mono',monospace">· ${inZone.length} ราย</span></span>
          <button onclick="event.stopPropagation();bookingV2VanGroupSelected('${date}','${rid}','${_sz}','new')" style="background:#185FA5;color:#fff;border:none;border-radius:6px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none">&#128101; จับเป็นกรุ๊ปใหม่</button>
          ${existing.map(g=>`<button onclick="event.stopPropagation();bookingV2VanGroupSelected('${date}','${rid}','${_sz}','${g}')" style="background:#fff;border:1px solid #B5D4F4;color:#185FA5;border-radius:6px;padding:5px 9px;font-size:11px;font-weight:600;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none">+ กรุ๊ป ${g}</button>`).join('')}
          <button onclick="event.stopPropagation();bookingV2VanSelClear()" style="background:transparent;border:none;color:#888;font-size:11px;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none">ล้าง</button>
        </div>`;
      } else {
        groupRow=`<div style="display:flex;align-items:center;gap:8px;height:44px;box-sizing:border-box;padding:0 16px 0 21px;background:#F7FAFE;border-top:1px solid #E6EEF7;color:#8a8a82;font-size:12px"><span style="color:#185FA5;font-weight:700;flex:none">&#9745; Grouping</span> ติ๊กแถวที่จะไปด้วยกัน แล้วกดจับกลุ่ม${/* §vanAutoGroup · ข้อเสนอจาก server · เปิด Popup ให้ยืนยันก่อน ไม่บันทึกเอง */(window.laOps&&typeof window.laOps.enabled==='function'&&window.laOps.enabled()&&typeof window.bookingV2VanAutoGroup==='function')?`<button onclick="event.stopPropagation();bookingV2VanAutoGroup('${date}','${rid}')" title="ให้ระบบเสนอการจัดกรุ๊ปของ booking ที่ยังไม่จัด · ดูและแก้ได้ก่อนยืนยัน" style="margin-left:auto;background:#000F4C;color:#fff;border:none;border-radius:6px;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap;flex:none">&#10024; Auto จัดกรุ๊ป</button>`:''}</div>`;
      }
      /* §btVanCard · ไม่วางแถบเหนือตารางแล้ว · ส่งชิ้นส่วนขึ้นไปประกอบเป็นการ์ดบนหัว
         คืนพื้นที่ให้ตาราง 88px และไม่ต้องมองสองที่ */
      void vanRow;
      _btVanParts.push({ rid,
        nm: esc((route&&route.name)||rid),
        dep: esc(dep||''),
        col: (bookingV2RouteFamily(rid)||{}).color || '#8b909c',
        n: Object.keys(vagg).length,
        cards: vcards, extra: extra.join(''), btns: vanBtns,
        grpRow: groupRow, sel: _selTrip.length>0 });
      vanStrip = '';
    }
    // ── Re-confirm roll-up strip ──
    let rcStrip='';
    if(rcMode){
      const act=grp.filter(r=>!r.cxl); const done=act.filter(r=>r.bk.ops&&r.bk.ops.reconfirm&&r.bk.ops.reconfirm.status==='done').length; const tot=act.length; const allDone=tot>0&&done===tot;
      rcStrip=`<div class="t2-boatstrip" style="background:#FDFAF1"><span class="t2-boatstrip-lbl" style="color:#7A4A00">&#9989; Re-confirm</span>
        <span style="font-size:13px;font-weight:700;color:${allDone?'#0F6E56':'#7A4A00'}">${done}/${tot}</span>
        <span style="font-size:11px;color:#8a8a82">ยืนยันแล้ว${allDone?' · ครบ &#10003;':(tot-done>0?' · ค้าง '+(tot-done):'')}</span>
        ${tot-done>0?`<button onclick="bookingV2ReconfirmAll('${date}','${rid}','list')" style="margin-left:auto;background:#7A4A00;color:#fff;border:none;border-radius:7px;padding:5px 12px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit">ยืนยันทั้งหมด (list)</button>`:''}
      </div>`;
    }
    /* §btBand · หัวการ์ดตระกูลโปรแกรมถูกยกไปเป็นการ์ด "โปรแกรมวันนี้" บนหัวหน้าแล้ว
       ตารางเรือรายลำที่อยู่ข้างในก็ซ้ำกับตัวกาง "ไกด์ · อาหารรายลำ" ของแต่ละทริป */
    void _famHead;
    return `
      <div class="t2-trip t2-trip-variant${(typeof bookingV2IsWeatherClosed==='function'&&bookingV2IsWeatherClosed(rid,date))?' t2-trip-wx':''}${_notRun?' t2-trip-closed':''}" style="--fam:${famColor}">
        ${_notRun?`<div class="t2-notrun"><span class="t2-notrun-ic">&#9888;</span><div style="flex:1;min-width:0"><div class="t2-notrun-t"><span class="t2-notrun-nm" data-notrun-nm="1">${esc(route?.name||rid)}</span><span class="t2-notrun-tag">${laT('ไม่ออกวันนี้')}</span><span class="t2-notrun-why">${esc(_notRunWhy)}</span></div><div class="t2-notrun-s">${_notRunLive>0?`ยังมี <b>${_notRunLive}</b> booking ค้างอยู่บนวันนี้ — ต้องเลื่อนวันหรือยกเลิกให้เรียบร้อย`:'เหลือแต่รายการที่ยกเลิกแล้ว (เก็บไว้เป็นประวัติ)'}</div></div></div>`:''}
        ${(typeof bookingV2IsWeatherClosed==='function'&&bookingV2IsWeatherClosed(rid,date))?tcxByTripBanner(rid,date):''}
        <div class="t2-tripcard">
        ${/* §btBand · ชื่อทริปย้ายลงไปเป็นแถบแรกของตารางแล้ว */''}
        <div class="t2-triphead" hidden>
          <div class="t2-tt">
            <div class="t2-tnm">${esc(route?.name || rid)}</div>
            <div class="t2-tmeta">${esc(dep)} departure${route?.pier?` · ${route.pier==='tublamu'?'Tub Lamu':route.pier==='panwa'?'Visit Panwa':esc(LA_PIER_NAME[route.pier]||route.pier)}`:''}</div>
          </div>
          <div class="t2-sum">
            ${wxClosed && _wxc ? `
            <div class="t2-kpi"><div class="v">${_wxc.total}</div><div class="l">original</div></div>
            <div class="t2-kpi"><div class="v" style="color:#185FA5">${_wxc.rescheduled}</div><div class="l">rescheduled</div></div>
            <div class="t2-kpi"><div class="v" style="color:#A32D2D">${_wxc.cancelled}</div><div class="l">cancelled</div></div>
            ${_wxc.pending>0?`<div class="t2-kpi"><div class="v" style="color:#7A4A00">${_wxc.pending}</div><div class="l">pending</div></div>`:''}
            ` : `
            <div class="t2-availline">
              ${_seatLeft!=null?`<span class="t2-asg" title="ที่นั่งคงเหลือที่ยังรับได้ = ความจุเรือที่เปิดทั้งหมด − booking ที่นั่งที่จองแล้ว (ไม่นับเหมาลำ · ไม่ต้องรอจัดเรือ)"><span class="t2-asg-l">Availability</span><b class="t2-asg-v" style="color:${_seatLeft>0?'#0F6E56':'#A32D2D'}">${_seatLeft}</b></span><span class="t2-asg-div"></span>`:''}
              <span class="t2-asg"><span class="t2-asg-l">Total</span><b class="t2-asg-v" style="color:var(--coral)">${recv}</b><span class="t2-asg-bd">${_bdStr(ad,chd,inf,foc)}</span></span>
              ${_chtrPax>0?`<span class="t2-asg-div"></span><span class="t2-asg"><span class="t2-asg-l">${laTp('Charter · {0} ลำ', _chtrBoatSet.size)}</span><b class="t2-asg-v" style="color:#5B289A">${_chtrPax}</b><span class="t2-asg-bd">${_bdStr(_cAd,_cChd,_cInf,_cFoc)}</span></span><span class="t2-asg-div"></span><span class="t2-asg"><span class="t2-asg-l">Seat</span><b class="t2-asg-v" style="color:#0F6E56">${_seatPax}</b><span class="t2-asg-bd">${_bdStr(_sAd,_sChd,_sInf,_sFoc)}</span></span>`:''}
              ${trLockedTotal>0?`<span class="t2-asg-div"></span><span class="t2-asg"><span class="t2-asg-l">&#128274; Lock</span><b class="t2-asg-v" style="color:#C0392B">${trLockedTotal}</b></span>`:''}
            </div>
            `}
            <div class="t2-boats">${headBoats}</div>
          </div>
        </div>
          ${/* §btFix · แถบ Add-ons กับ Prep ย้ายไปอยู่ตัวกาง "ไกด์ · อาหารรายลำ"
                ท้ายตารางแล้ว (ตัวเดียวกัน แยกรายลำด้วย) · ไม่ต้องมีสองที่ */''}
          ${retAlertBar}
          ${/* §btBand · ตัวกางไกด์/อาหารรายลำ ย้ายไปท้ายตาราง (ดูตอนต้องใช้ ไม่ใช่ทุกครั้ง) */''}
          ${''}
        </div>
        <div class="t2-listcard">
        ${/* §btFix · โหมดจัดเรือ · เรือทุกลำกับความจุอยู่ในกรอบแดง "เรือที่วิ่ง" บนหัวแล้ว
              ตัวที่ใช้ทำงานจริงคือคอลัมน์ BOAT รายแถว + ปุ่ม auto บนหัวคอลัมน์ */''}
        ${vanStrip}
        ${rcStrip}
        ${/* §btSlim · แถบล็อคที่นั่งรายทริปถูกยกไปอยู่การ์ด Seat Lock บนหัวหน้าแล้ว
              (ยุบตามเอเยนต์ + ปุ่มล็อคที่นั่ง + ทั้งหมด ครบเหมือนเดิม) */''}
        ${(grp.length===0 && !pendBlocks && !lockBlocks && !boatLockRows) ? _btEmptyTrip(rid) : zoneTable}
        ${/* §baSelBar (2026-12-11) · owner: "ติ๊กแล้ว เลือกเรือยังไง" · แถบจัดลงเรือของแถวที่ติ๊กถูกปิดไว้ตอน §btFix
              ติ๊กแล้วไม่มีอะไรเกิดขึ้น · เปิดกลับมา ไว้ท้ายตาราง แล้วตรึงขอบล่างจอ (sticky) ตอนเลื่อนอยู่กลางตาราง
              ของในแถบชิดขวา ใต้คอลัมน์ Boat ที่ติ๊กอยู่ (owner: "เอาไปอยู่มุมนี้ได้ไหม") */boatSelStrip}
        ${ghostBlock}
        ${cxlBlock}
        ${/* §btTune · แถบ "BOATS · ไกด์ · อาหารรายลำ" ท้ายตารางถูกตัดออก
              แถว PREP ในการ์ด Boats running บนหัวหน้าบอกยอดรวมของทริปครบแล้ว
              (ภาษาไกด์ / มื้ออาหาร / แพ้อาหาร / เรือหางยาว)
              รายละเอียดแยกรายลำดูได้ที่ Boat Operation และใบงานไกด์ */''}
        </div>
      </div>` + transferBlock;
  }).join('');

  /* ══ §btVanCard · ประกอบการ์ด VANS ════════════════════════════════════════
     เลือกโปรแกรมแล้ว = ทริปเดียว ชิปเรียงเป็นตาราง 3 คอลัมน์
     ยังไม่เลือก = ไล่ทีละทริป มีหัวเล็ก ๆ คั่น (ข้อมูลจริง: รถต่อวันมัธยฐาน 8 มากสุด 17)
     กรอบทั้งใบเป็นสีเข้ม · ตอนมีแถวถูกเลือกเปลี่ยนเป็นน้ำเงินทั้งใบ
     แก้เรื่องปุ่มจับกลุ่มอยู่ไกลจากแถวที่เพิ่งติ๊ก ตาจะได้เด้งไปเจอเอง            */
  let _btVanCard = '';
  if(vanMode){
    const _one = _btVanParts.length===1;
    const _anySel = _btVanParts.some(p=>p.sel);
    const _nVan = _btVanParts.reduce((n,p)=>n+p.n,0);
    const _body = _btVanParts.length
      ? _btVanParts.map(p=>(_one?'':`<span class="bt-vtrip"><i style="background:${p.col}"></i><b style="color:${p.col}">${p.nm}</b><span>${p.dep}${p.n?(' &middot; '+p.n+' van'+(p.n===1?'':'s')):''}</span></span>`)+p.cards+p.extra).join('')
      : '<span class="bt-none2">No van assigned yet</span>';
    const _grpSrc = _btVanParts.filter(p=>p.sel);
    const _grpUse = _grpSrc.length ? _grpSrc : _btVanParts.slice(0,1);
    const _grpMulti = _grpUse.length>1;
    const _grp = _btVanParts.length ? _grpUse.map(p=>(_grpMulti
      ? `<span class="bt-vgrpt"><i style="background:${p.col}"></i><b style="color:${p.col}">${p.nm}</b><em>${p.dep}</em></span>`
      : '')+p.grpRow).join('') : '';
    _btVanCard = `<div class="bt-c bt-vans${_anySel?' act':''}">
      <div class="bt-ct">VANS<span class="bt-cnt">${_nVan} van${_nVan===1?'':'s'}${_one?'':' &middot; '+_btVanParts.length+' trips'}</span>
        ${_btVanParts.length===1&&_btVanParts[0].btns?_btVanParts[0].btns:''}<span class="sp"></span></div>
      <div class="bt-vgrid">${_body}</div>
      <div class="bt-vgrp">${_grp}</div></div>`;
  }

  const style = bookingV2Tab2Style();   /* §pkFl · ย้ายไปฟังก์ชันของตัวเอง ให้หน้าอื่นยืมแถว By trip ได้ */

  /* §btOther · คำนวณก่อน mainBody · ข้อความ "ไม่มีทริป" ต้องรู้ว่าข้างล่างมีใบหรือไม่ */
  const _btOther = _btOtherSection(date, rowsF, _otherRids, _srv);
  /* §trNoBoatMsg (2026-12-18) · owner: "อยากให้หน้า Transfer & City Tour ไม่ขึ้นข้อความนี้"
     หน้านี้ไม่มีเรืออยู่แล้ว · "No boat trips" ทำให้งง · มีใบข้างล่างเมื่อไหร่ ให้แถบนั้นขึ้นมาแทนเลย
     ไม่มีใบเลยยังขึ้น "No trips" เหมือนเดิม */
  const _trHideEmpty = emptyMain && !!_btOther && (typeof _bkV2CityTourOnly!=='undefined' && _bkV2CityTourOnly);
  const mainBody = _trHideEmpty ? ''
    : emptyMain
    ? `<div class="bkv2-empty"><div class="ttl">${(_btOther?'No boat trips':'No trips')}${(pierF!=='all'||routeF)?' match this filter':` on ${bookingV2FmtDate(date)}`}</div><div class="sub">${(pierF!=='all'||routeF)?'Clear the filter or':'Pick another day in the calendar or use the arrows'}${(pierF!=='all'||routeF)?' pick another day':''}</div></div>`
    /* §btOther · อยู่ ข้างใน .t2-wrap ไม่ใช่ต่อท้าย · §btScroll ทำให้กล่องนี้เป็นตัวเลื่อนเดียวของหน้า
       แล้วดึงส่วนที่เกินจอกลับด้วย margin-bottom ติดลบเท่ากับส่วนที่เกิน
       ต่อท้ายกล่อง = เพิ่มความสูงหน้า → margin ติดลบโตขึ้นตาม → ดึงตัวเองขึ้นไปทับตาราง
       (กรณีไม่มีทริปเลย ไม่มี .t2-wrap · โค้ด §btScroll ข้ามไป ต่อท้ายจึงปลอดภัย) */
    : `<div class="t2-wrap">${trips}${_btOther}</div>`;
  void sidebar;
  /* §btHead · ตัวกรองท่า/โปรแกรมย้ายไปอยู่ในการ์ด "โปรแกรมวันนี้" แล้ว · แถบเดิมจึงไม่ถูกใช้ */
  void filterBar;
  /* §btGap · สีของหัวต้องคุมทั้งหน้า ไม่ใช่แค่แถบหัว · ตั้งตัวแปรที่กรอบนอกสุด
     แล้วทั้งหัวและพื้นหลังใต้ตารางใช้ค่าเดียวกัน เปลี่ยนโปรแกรมก็เปลี่ยนพร้อมกันทั้งหน้า */
  const _hdr = vanMode ? header.replace('<!--BTVANCARD-->', _btVanCard) : header;
  const transferState=typeof bookingV2TransferDay==='function'?bookingV2TransferDay.cache?.[date]:null;
  const transferNotice=transferState?.error?`<div role="alert" id="transfer-day-status">${esc(transferState.error)} <button class="bkv2-nb-btn" onclick="bookingV2TransferRetry()">Retry transfers</button></div>`:
    transferState?.busy&&!transferState.data?'<div id="transfer-day-status" class="meta">Loading transfers…</div>':'';
  return style + `<div class="t2-shell${_btCol?'':' bt-snow'}${_btLvBand?' bt-lvband':''}" style="--btband:${_btBand};--btbandb:${_btBandB}"><div class="t2-main">${_hdr}${transferNotice}${mainBody}${(emptyMain?_btOther:'')}</div></div>`;
}

/* §salesDim (2026-11-28) · owner: "ให้เห็นเป็น ซีดเลยดีกว่าไหม เซลล์จะได้โฟกัสของตัวเอง"
   A sales login (laSalesScoped: has a salesId, not admin) that cannot edit operations sees every booking on the desktop
   By trip table, as on the phone view (§bkMroSales), but another salesperson's bookings are faded and their agent shows
   as "Agent อื่น". Same rule as the phone: mine = the agent's sales is this login's salesId. Display only, not a permission. */
function bookingV2OtherSales(bk){
  try{
    if(!bk || !bk.agentId) return false;
    if(typeof laSalesScoped!=='function' || !laSalesScoped()) return false;
    if(typeof window.laCanEditArea==='function' && window.laCanEditArea('operations')) return false;
    const ag=(typeof sbGetAgent==='function')?sbGetAgent(bk.agentId):null;
    const my=(typeof laMySalesId==='function')?laMySalesId():null;
    return !(ag && my && ag.sales===my);
  }catch(_){ return false; }
}

/* §pkFl (2026-12-02) · CSS ของตาราง By trip date · หน้าตั๋วอุทยาน (pkFlOpen) ยืมไปวาดรายการ booking หน้าตาเดียวกัน */
function bookingV2Tab2Style(){
  return `<style id="bkv2-t2-style">
    .t2-shell{display:flex;align-items:flex-start}
    .t2-side{width:226px;flex:none;background:var(--white);border-right:1px solid var(--border);padding:16px 14px;position:sticky;top:0;align-self:stretch;min-height:100%}
    .t2-main{flex:1;min-width:0;background:var(--btband,#EDE3E3)}
    .t2-shell{background:var(--btband,#EDE3E3)}
    /* ══ §btTop · ไล่ที่ว่างด้านบนออก ═══════════════════════════════════════
       วัดจริง: ขอบบนของแถบเมนูซ้ายอยู่ที่ 6px แต่เนื้อหาเริ่มที่ 22px
       (main มี padding-top:22) · เยื้องกัน 16px เห็นชัดเวลาวางเทียบกัน
       ดันแถบแท็บขึ้น 16 ให้ขอบบนตรงกัน แล้วบีบระยะที่เหลืออีกสองจุด
       สไตล์ก้อนนี้อยู่ในผลลัพธ์ของหน้า By-trip เท่านั้น หน้าอื่นไม่โดน

       §btTop2 · -16 ยังไม่พอ · ที่ตรงกันคือ "กล่อง" ไม่ใช่สิ่งที่ตาเห็น
         กล่องนี้พื้นโปร่ง (02-skins.css:46 บังคับ transparent) ของที่มองเห็นจริง
         คือแถบแท็บข้างใน ซึ่งถูกดันลงอีก 6px ด้วย padding-top ของกล่องเอง
         วัดจริงที่ 1512x950: sidebar 6 · กล่อง 6 · แถบแท็บ 12 → ยังเยื้อง 6
         -22 ทำให้แถบแท็บลงที่ 6 พอดี และไม่กระโดดตอนเลื่อน
         (เดิมกล่องเริ่มที่ 6 แต่ sticky top:0 พอเลื่อนแถบแท็บจึงขยับจาก 12 → 6)
       ⚠ padding-top ต้องตั้งที่นี่ด้วย ไม่ใช่ปล่อยให้กฎตอนตรึงตั้งให้ฝ่ายเดียว
         จอที่ไม่เข้าเกณฑ์ตรึง (1024x768) จะไม่มี padding นั้น แถบแท็บเลยไปอยู่ที่ 0
         = ล้ำขึ้นไปเหนือ sidebar 6px · วัดเจอตอนไล่ทุกขนาดจอหลังแก้         */
    .bkv2-topcard{margin-top:-22px !important;margin-bottom:4px !important;padding-top:6px !important}
    #view-booking .bkv2-bodycard{overflow:visible}
    .t2-hd{padding:9px 14px;background:var(--white);border-bottom:1px solid var(--border);box-shadow:0 2px 6px -3px rgba(15,23,42,.18);position:relative;z-index:45}
    .t2-hd-top{display:flex;align-items:flex-start;gap:14px;flex-wrap:wrap}
    .t2-hd-nav{display:flex;gap:5px;padding-top:4px}
    .t2-hd-dwrap{flex:none;min-width:0}
    .t2-hd-date{font-family:'DM Sans',sans-serif;font-size:24px;font-weight:800;color:var(--ink);letter-spacing:-.4px;line-height:1}
    .t2-hd-meta{font-family:'DM Mono',monospace;font-size:11px;color:var(--ink-soft);margin-top:5px}
    .t2-hd-total{text-align:right}
    .t2-hd-tlab{font-size:9px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.5px;font-weight:700}
    .t2-hd-tnum{font-size:32px;font-weight:800;color:var(--ink);line-height:1;font-variant-numeric:tabular-nums}
    .t2-hd-tbrk{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace;margin-top:2px}
    .t2-hd-lockbar{display:flex;align-items:center;gap:9px;margin-top:13px;padding:7px 12px;background:#FBEAE6;border:1px solid #EAC6BF;border-radius:9px}
    .t2-hd-lockbadge{font-size:11px;font-weight:700;color:#fff;background:#C0392B;border-radius:6px;padding:3px 9px;white-space:nowrap}
    .t2-hd-locktxt{font-size:11px;color:#9a3b21}
    .t2-hd-warn{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:8px;padding:4px 10px;background:#FCEBEB;border:1px solid #E6A9A2;border-radius:8px}
    .t2-hd-warnico{font-size:13px;color:#C0392B;line-height:1}
    .t2-hd-warntxt{font-size:11px;font-weight:700;color:#A32D2D}
    .t2-hd-warnchip{font-size:10.5px;font-weight:600;color:#fff;background:#C0392B;border:none;border-radius:6px;padding:3px 9px;cursor:pointer;font-family:inherit;transition:filter .12s}
    .t2-hd-warnchip:hover{filter:brightness(1.08)}
    .t2-hd-warnchip b{font-family:'DM Mono',monospace;font-size:11px}
    .t2-hd-progs{display:flex;gap:7px;flex:1;min-width:0;overflow-x:auto;align-items:center;padding:2px 2px}
    .t2-pc{background:var(--white);border:1px solid var(--border);border-left:3px solid var(--c);border-radius:8px;padding:5px 10px;min-width:104px;cursor:pointer;transition:box-shadow .12s,border-color .12s}
    .t2-pc:hover{box-shadow:0 1px 5px rgba(0,0,0,.07)}
    .t2-pc.on{box-shadow:0 0 0 2px var(--c) inset}
    .t2-pcn{font-size:10px;font-weight:600;color:var(--ink-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-pcv{font-size:16px;font-weight:800;color:var(--ink);line-height:1;margin-top:2px;font-variant-numeric:tabular-nums}
    .t2-pcf{font-size:9px;color:var(--ink-faint);font-family:'DM Mono',monospace;margin-top:3px;display:flex;align-items:center;gap:5px}
    .t2-pclk{font-size:8px;font-weight:700;color:#C0392B;background:#FBEAE6;border-radius:4px;padding:1px 5px}
    .t2-filterbar{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:6px 14px;background:var(--white);border-bottom:1px solid var(--border)}
    .t2-seg{display:inline-flex;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:2px;gap:2px}
    .t2-seg button{border:none;background:transparent;font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;color:var(--ink-soft);padding:3px 10px;border-radius:6px;cursor:pointer}
    .t2-seg button.on{background:var(--coral);color:#fff}
    .t2-routesel{font-family:'DM Sans',sans-serif;font-size:11px;font-weight:600;color:var(--ink);border:1px solid var(--border);border-radius:7px;padding:4px 8px;background:var(--white);cursor:pointer;max-width:240px}
    .t2-clearf{font-family:'DM Sans',sans-serif;font-size:10.5px;color:var(--ink-soft);border:1px solid var(--border);background:var(--white);border-radius:7px;padding:3px 9px;cursor:pointer}
    .t2-clearf:hover{border-color:var(--coral);color:var(--coral)}
    .t2-calhead{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
    .t2-calmonth{font-size:13px;font-weight:700}
    .t2-calnav{display:flex;gap:4px}
    .t2-calgrid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px}
    .t2-dow{font-size:9px;color:var(--ink-faint);font-weight:700;text-align:center;padding:3px 0;text-transform:uppercase}
    .t2-day{aspect-ratio:1;display:flex;align-items:center;justify-content:center;position:relative;font-size:11px;font-family:'DM Mono',monospace;border-radius:8px;cursor:pointer;border:1px solid transparent}
    .t2-day.t2-mute{cursor:default}
    .t2-day:not(.t2-mute):hover{background:var(--bg)}
    .t2-day.today{border-color:var(--coral);color:var(--coral);font-weight:700}
    .t2-day.sel{background:var(--coral);color:#fff;font-weight:700}
    .t2-tdot{width:4px;height:4px;border-radius:50%;background:var(--coral);position:absolute;bottom:3px}
    .t2-day.sel .t2-tdot{background:#fff}
    .t2-pulbl{font-size:10px;color:var(--ink-soft);font-weight:700;letter-spacing:.08em;text-transform:uppercase;margin:18px 0 8px}
    .t2-puitem{display:flex;align-items:center;gap:9px;padding:7px 2px;border-bottom:1px solid var(--border-2);cursor:pointer}
    .t2-puitem:hover{background:var(--bg);border-radius:8px}
    .t2-pubar{width:3px;height:28px;border-radius:3px;flex:none}
    .t2-pubody{min-width:0;flex:1}
    .t2-punm{font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-pumeta{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace;margin-top:1px}
    .t2-puempty{font-size:11px;color:var(--ink-faint);font-style:italic;padding:4px 2px}
    /* §btGap · เดิมเว้นบน 16 + ตัวแถบหัวเว้นล่าง 10 + การ์ดทริปเว้นล่าง 8 = ห่างกันเกินไป
       ตอนนี้หัวกับตารางเป็นพื้นสีเดียวกันแล้ว ระยะห่างที่ต้องมีคือขอบการ์ดอย่างเดียว */
    /* §btScroll · padding-top ต้องเป็น 0 · เนื้อที่ไถผ่านยังถูกวาดในเขต padding
       เศษแถวจะโผล่เหนือหัวตารางที่ตรึงไว้ */
    /* §btUnclamp · เดิมจำกัดความสูงไว้พอดีจอ (max-height:var(--bt-wraph)) เพราะหัวข้างบนตรึงอยู่
       ตอนนี้หัวไม่ตรึงแล้ว (§btHead) จำกัดความสูงไว้ต่อจะกลายเป็นกล่องเลื่อนซ้อนอยู่กลางหน้าเปล่า ๆ
       ปล่อยให้สูงเท่าที่ตารางต้องการจริง ทั้งหน้าเลื่อนเป็นชิ้นเดียว · เหลือแค่ overflow-x ไว้ปัดตารางกว้าง */
    /* §btWheel · overscroll-behavior:contain เป็นของตกค้างจากตอนที่กล่องนี้ยังเป็นตัวเลื่อนเอง
       (ก่อน §btUnclamp) · ตอนนี้กล่องไม่ได้เลื่อนแล้ว แต่ยังกินล้อเมาส์อยู่
       ⚠ กับดัก: เขียน overflow-y:visible ไว้ก็จริง แต่สเปก CSS บอกว่าถ้าแกนหนึ่งไม่ใช่ visible
         อีกแกนที่เป็น visible จะถูกคิดเป็น auto ให้อัตโนมัติ · overflow-x:auto ตรงนี้
         จึงทำให้ overflow-y กลายเป็น auto เงียบ ๆ กล่องนี้เลยเป็นตัวเลื่อนแนวตั้งที่เลื่อนไม่ได้
         (scrollHeight เท่ากับ clientHeight) พอ contain ห้ามส่งต่อ ล้อเมาส์จึงตายคาที่
         วัดจริง: กล่องสูง 1,749px คลุมเกือบทั้งหน้า หมุนล้อตรงไหนก็ไม่ลง
       แยกเป็นรายแกน · แนวนอนยัง contain ไว้ (กันปัดซ้าย-ขวาแล้วเบราว์เซอร์ถอยหลัง)
       ส่วนแนวตั้งปล่อยให้ส่งต่อให้หน้าเลื่อนตามปกติ */
    .t2-wrap{box-sizing:border-box;padding:0 8px 40px;overflow-x:auto;overflow-y:visible;
      overscroll-behavior-x:contain;overscroll-behavior-y:auto}
    .t2-trip{background:transparent;border:none;border-radius:0;margin-bottom:12px;overflow:visible}
    .t2-tripcard{background:var(--white);border:1px solid var(--border);border-left:5px solid var(--fam);border-radius:14px;overflow:hidden;margin-bottom:0}
    /* การ์ดหัวทริปว่างแล้ว (ชื่อทริปย้ายลงตาราง) · ไม่ต้องกินที่เป็นกล่องเปล่า */
    .t2-tripcard:empty,.t2-tripcard{border:none;background:transparent}
    .t2-listcard{background:var(--white);border:1px solid var(--border);border-radius:14px;overflow:visible}
    /* ══ §btSlim · หัวการ์ดทริปเหลือเป็นแถบบาง ๆ ═══════════════════════════
       ชื่อทริป เวลาออก ท่า ที่นั่งว่าง ขายแล้ว ความจุ และเรือทุกลำ ตอนนี้อยู่ใน
       กรอบแดง "เรือที่วิ่ง" บนหัวหน้าแล้ว · หัวการ์ดเดิมจึงพูดซ้ำทั้งบล็อก
       เหลือไว้เป็นแถบคาดบาง ๆ ที่ทำหน้าที่บอกว่า "ตารางข้างล่างนี้คือทริปไหน"
       ยกเว้นวันที่ทริปถูกยกเลิกเพราะอากาศ · ตัวเลข original/rescheduled/cancelled
       ไม่มีที่อื่นบอก ต้องคงไว้                                                 */
    /* §btBand · attribute hidden แพ้กฎ display:flex ข้างล่าง ต้องปิดให้ชัด */
    .t2-triphead[hidden]{display:none !important}
    .t2-triphead{display:flex;align-items:center;gap:10px;padding:7px 14px;
      background:#FBFAF8;box-shadow:inset 5px 0 0 var(--fam,#8b909c);border-bottom:1px solid var(--border-2)}
    .t2-tt{min-width:0;flex:1;display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
    .t2-tnm{font-size:13px;font-weight:800;line-height:1.15;color:var(--fam,#22262e)}
    .t2-tmeta{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace;margin-top:0}
    .t2-tripcard .t2-sum{display:none}
    /* §btSlim · ชิปเรือในแถบนี้ซ้ำกับกรอบแดง "เรือที่วิ่ง" บนหัวหน้าทุกตัวเลข
       ซ่อนเฉพาะชิป · ตัวกาง "ไกด์ · อาหารรายลำ" กับบรรทัดรวมภาษา/มื้ออาหาร
       ไม่มีที่อื่นบอก ต้องคงไว้ */
    .t2-boatbox .t2-minichips{display:none}
    .t2-boatsummary{padding:4px 14px 4px 18px}
    .t2-trip-wx .t2-sum{display:flex}
    .t2-sum{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
    .t2-kpi{text-align:center;padding:0 8px;border-left:1px solid var(--border-2)}
    .t2-kpi:first-child{border-left:none}
    .t2-kpi .v{font-family:'DM Mono',monospace;font-size:15px;font-weight:500;line-height:1}
    .t2-kpi .l{font-size:8.5px;color:var(--ink-soft);text-transform:uppercase;letter-spacing:.05em;margin-top:2px}
    /* trip-header summary line · Availability | Total | Charter | Seat (one row) */
    .t2-availline{display:flex;align-items:center;gap:11px;flex-wrap:wrap}
    .t2-asg{display:inline-flex;align-items:baseline;gap:6px;white-space:nowrap}
    .t2-asg-l{font-size:9px;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-faint);font-weight:700}
    .t2-asg-v{font-size:17px;font-family:'DM Mono',monospace;line-height:1;font-weight:700}
    .t2-asg-bd{font-size:10px;color:var(--ink-soft);font-family:'DM Mono',monospace}
    .t2-asg-div{width:1px;height:18px;background:var(--border-2);flex:none}
    .t2-boats{display:flex;gap:5px;flex-wrap:wrap;margin-left:6px}
    .t2-boatchip{display:flex;align-items:center;gap:6px;background:var(--bg);border:1px solid var(--border);border-radius:9px;padding:4px 9px;font-size:12px;font-weight:600}
    .t2-bav{width:22px;height:22px;border-radius:6px;color:#fff;font-size:9px;font-weight:700;font-family:'DM Mono',monospace;display:flex;align-items:center;justify-content:center}
    .t2-assign{font-size:11px;color:var(--ink-soft);border:1px dashed var(--ink-faint);background:transparent;border-radius:9px;padding:5px 10px;cursor:pointer;font-family:inherit}
    .t2-assign-off{font-size:11px;font-weight:700;color:#A32D2D;background:#FCEBEB;border:1px solid #E6C9C3;border-radius:9px;padding:5px 10px;white-space:nowrap}
    /* §pbOff · กล่องเตือนบอกชื่อโปรแกรม + ป้ายทึบ · สีแดงชุดเดียวกับแถบโปรแกรมที่ไม่ออกข้างล่าง */
    .t2-notrun{background:#FCEBEB;border:1.5px solid #E89A92;border-left:6px solid #A32D2D;border-radius:9px;padding:11px 14px;margin-bottom:10px;display:flex;align-items:center;gap:12px}
    .t2-notrun-ic{font-size:19px;color:#A32D2D;flex:none}
    .t2-notrun-t{font-size:13px;font-weight:700;color:#7A1F1F;display:flex;align-items:center;gap:9px;flex-wrap:wrap}
    .t2-notrun-nm{font-size:15px;font-weight:800;color:#7A1F1F}
    .t2-notrun-tag{background:#A32D2D;color:#fff;font-size:11.5px;font-weight:800;border-radius:6px;padding:2px 9px;white-space:nowrap}
    .t2-notrun-why{font-size:12px;font-weight:600;color:#8a3a30}
    .t2-notrun-s{font-size:11px;color:#8a3a30;margin-top:2px}
    .t2-trip-closed .t2-tripcard,.t2-trip-closed .t2-listcard{background:#FDFAF3;border-color:#E89A92}
    .t2-mtbl tr.t2-pband.off>td{background:#FCEBEB;border-bottom:1px solid #E89A92}
    .t2-pband.off .pd{width:16px;height:16px;background:none;border-radius:0;position:relative}
    .t2-pband.off .pd::before{content:'⊘';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:17px;line-height:1;color:#A32D2D;font-weight:800}
    .t2-pband.off .pn{color:#A32D2D;text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:rgba(163,45,45,.55)}
    .t2-pband .poff{background:#A32D2D;color:#fff;font-size:12px;font-weight:800;border-radius:6px;padding:3px 10px;white-space:nowrap;letter-spacing:.01em}
    .t2-pband .ps em.off{background:#fff;color:#A32D2D;border:1px solid #E89A92}
    .t2-mtbl tr.t2-pband.off>td.pp{color:#B98A86}
    .t2-trip-closed .t2-tnm{color:#8A5B00}
    .t2-assign:hover{border-color:var(--coral);color:var(--coral);border-style:solid}
    .t2-boatstrip{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:6px 14px 6px 18px;background:#F7FAFE;border-top:1px solid var(--border-2)}
    .t2-boatpin{position:sticky;top:var(--t2-vangroup-top,52px);z-index:46;box-shadow:0 4px 10px rgba(0,0,0,.10);border-radius:14px 14px 0 0;overflow:hidden}
    .t2-boatpin .t2-boatstrip{border-top:none}
    .t2-boatstrip-lbl{font-size:10px;font-weight:700;color:#185FA5;text-transform:uppercase;letter-spacing:.05em;flex:none}
    .t2-bclr{margin-left:auto;font-family:inherit;font-size:10.5px;font-weight:700;color:#A32D2D;background:#fff;border:1px solid #F0C9C3;border-radius:6px;padding:2px 9px;cursor:pointer;line-height:1.5}.t2-bclr:hover{background:#FDEEEC;border-color:#E89A92}   /* §btBoatClear */
    .t2-addonbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 14px 5px 18px;background:#FBFAFF;border-top:1px solid var(--border-2)}
    .t2-addonbar-lbl{font-size:10px;font-weight:700;color:#7A5AB0;text-transform:uppercase;letter-spacing:.05em;flex:none}
    .t2-aochip{font-size:11px;font-weight:600;border-radius:7px;padding:3px 9px;white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
    .t2-aochip b{font-weight:800;font-variant-numeric:tabular-nums}
    .t2-aochip-join{background:#E6F1FB;color:#1565A8}
    .t2-aochip-chtr{background:#EFEAFB;color:#5B289A}
    .t2-aochip-tr{background:#E1F5EE;color:#0F6E56}
    .t2-boatstrip-compact{background:transparent}
    @keyframes bkv2-selpop{0%{transform:scale(1.45);background:#0F6E56;box-shadow:0 0 0 6px rgba(15,110,86,.25)}60%{transform:scale(1.12);background:#1573D4}100%{transform:scale(1);box-shadow:0 0 0 0 rgba(15,110,86,0)}}
    .bkv2-selcount{display:inline-block;animation:bkv2-selpop .35s ease-out}
    @keyframes bkv2-selpaxflash{0%{color:#0F6E56;transform:scale(1.3)}100%{color:inherit;transform:scale(1)}}
    .bkv2-selpax{display:inline-block;animation:bkv2-selpaxflash .35s ease-out}
    .t2-boatcount{display:inline-flex;align-items:center;gap:6px;background:var(--bg);border:1px solid var(--border);border-radius:999px;padding:3px 11px 3px 4px;font-size:12px;font-weight:700}
    .t2-bstk{width:20px;height:20px;border-radius:50%;color:#fff;font-size:8px;font-family:'DM Mono',monospace;display:flex;align-items:center;justify-content:center;border:1.5px solid #fff}
    .t2-boatbox{border-top:1px solid var(--border-2)}
    .t2-boatsummary{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:6px 14px 6px 18px;cursor:pointer;list-style:none}
    .t2-boatsummary::-webkit-details-marker{display:none}
    .t2-boatsummary:hover{background:#FBFAF7}
    .t2-minichips{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:1;min-width:0}
    .t2-mchip{display:inline-flex;align-items:center;gap:5px;background:#F4F2EC;border:1px solid #ECEAE3;border-radius:8px;padding:3px 9px 3px 4px;font-size:11px;font-weight:600;white-space:nowrap}
    .t2-mchip b{font-weight:700;font-family:'DM Mono',monospace}
    .t2-mchip-over{background:#FCEBEB;border-color:#E6C9C3}
    .t2-mchip-un{background:#FFF4E2;border-color:#EAD2A8;color:#9A5B00}
    .t2-mav{width:17px;height:17px;border-radius:50%;color:#fff;font-size:7.5px;font-family:'DM Mono',monospace;display:flex;align-items:center;justify-content:center;flex:none}
    .t2-boatexpand{font-size:10.5px;color:#185FA5;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:4px}
    .t2-caret{display:inline-block;transition:transform .15s}
    .t2-boatbox[open] .t2-caret{transform:rotate(180deg)}
    .t2-bgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(258px,1fr));border-top:1px solid var(--border-2)}
    .t2-bcell{display:flex;align-items:center;gap:8px;padding:7px 14px;border-bottom:0.5px solid #F0EEE8;border-right:0.5px solid #F0EEE8}
    .t2-bcell-over{background:#FDF4F3}
    .t2-bcell-nm{font-weight:700;font-size:12px;flex:none;min-width:60px;max-width:96px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-bcell-cap{font-family:'DM Mono',monospace;font-size:11px;color:var(--ink-soft);font-weight:700;flex:none}
    .t2-bcell-chips{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end}
    .t2-dchip{font-size:10px;font-weight:600;border-radius:5px;padding:1px 6px;white-space:nowrap}
    .t2-boatsum{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 14px 5px 18px;background:#FBFAF7;border-top:1px solid var(--border-2)}
    .t2-boatsum-lbl{font-size:10px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.05em;font-weight:700}
    .t2-capchip{display:inline-flex;align-items:center;gap:6px;background:#F4F2EC;border:1px solid #ECEAE3;border-radius:9px;padding:4px 10px;font-size:12px;font-weight:600;white-space:nowrap}
    .t2-capchip-over{background:#FCEBEB;border-color:#E6C9C3}
    .t2-capnm{font-weight:700}
    .t2-capn{font-family:'DM Mono',monospace;color:#8a8a82;font-weight:700}
    .t2-capfree{font-size:10.5px;font-weight:700}
    .t2-prepwrap{margin-left:auto;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .t2-prepbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:5px 14px 5px 18px;background:#fcfcfd;border-top:1px solid var(--border-2)}
    .t2-lockbar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 16px 8px 21px;background:#FBEAE6;border-top:1px solid #EAC6BF}
    .t2-lockbadge{font-size:11px;font-weight:700;color:#fff;background:#C0392B;border-radius:6px;padding:3px 9px}
    .t2-lockchip{font-size:11px;font-weight:600;color:#9a3b21;background:#fff;border:1px solid #EAC6BF;border-radius:6px;padding:3px 9px}
    .t2-lockm{font-size:8px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;background:#EAC6BF;color:#7a2d1a;border-radius:3px;padding:1px 4px;margin-left:3px}
    .t2-lockmanage{margin-left:auto;font-size:10px;font-weight:700;color:#C0392B;background:#fff;border:1px solid #EAC6BF;border-radius:6px;padding:4px 9px;cursor:pointer;font-family:inherit}
    .t2-lockchip-btn{transition:border-color .12s,background .12s}.t2-lockchip-btn:hover{border-color:#C0392B;background:#fff}
    .t2-nobk{padding:11px 16px;font-size:11px;color:var(--ink-soft);font-style:italic;border-top:1px solid var(--border-2)}
    .t2-vcbtn{display:inline-flex;align-items:center;justify-content:center;width:27px;height:27px;border-radius:50%;font-size:11px;font-weight:600;letter-spacing:.02em;color:#5F5E5A;background:transparent;border:1px solid #B4B2A9;cursor:pointer;font-family:inherit;line-height:1}
    .t2-vcbtn:hover{border-color:#5F5E5A;background:#F1EFE8;color:#2C2C2A}
    /* §btSlim · การ์ดตระกูลโปรแกรม · หัวหน้ามีการ์ด "โปรแกรมวันนี้" อยู่แล้ว
       อันนี้เหลือหน้าที่เป็นตัวคั่น + ปุ่มกางดูเรือรายลำ จึงลดน้ำหนักลง */
    .t2-famcard{background:var(--white);border:1px solid var(--border);border-left:3px solid #8b909c;border-radius:12px;margin:10px 0 7px;overflow:hidden}
    .t2-famcard-hd{padding:5px 12px !important}
    .t2-famnm{font-size:12.5px !important}
    .t2-famcaret{width:20px !important;height:20px !important}
    .t2-famcard:first-child{margin-top:2px}
    .t2-famcard-hd{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:7px 14px;cursor:pointer;list-style:none}
    .t2-famcard-hd::-webkit-details-marker{display:none}
    .t2-famcard-hd:hover{background:#FBFAF7}
    .t2-famcaret{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:50%;background:var(--bg);color:var(--ink-soft);font-size:11px;transition:transform .15s;flex:none}
    .t2-famcard[open] .t2-famcaret{transform:rotate(180deg);background:#E6F1FB;color:#185FA5}
    .t2-fambody{padding:12px 14px;background:var(--bg);border-top:1px solid var(--border-2)}
    .t2-famvgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(208px,280px));gap:10px;align-items:start;justify-content:start}
    .t2-vcard{background:var(--white);border:1px solid var(--border);border-radius:10px;overflow:hidden}
    .t2-vcard-closed{opacity:.92}
    .t2-vclosed-note{padding:11px;font-size:11px;color:#b06a60;font-style:italic;text-align:center}
    .t2-vcard-hd{padding:8px 11px;border-top:3px solid #185FA5}
    .t2-vcard-nm{font-size:12.5px;font-weight:700;line-height:1.2}
    .t2-vcard-sub{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:2px}
    .t2-vcard-sub span:first-child{font-size:10.5px;color:var(--ink-soft)}
    .t2-vcard-px{font-size:10.5px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
    .t2-vcard-body{padding:3px 0}
    .t2-vbrow{padding:7px 11px;border-top:0.5px solid #F2F0EA}
    .t2-vcard-body .t2-vbrow:first-child{border-top:none}
    .t2-vbrow-over{background:#FDF4F3}
    .t2-vbtop{display:flex;align-items:center;gap:7px}
    .t2-vbnm{font-weight:700;font-size:12px;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-vbcap{font-family:'DM Mono',monospace;font-size:11px;font-weight:700;color:var(--ink-soft);flex:none}
    .t2-vbchips{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px;margin-left:28px}
    .t2-vbchips .t2-dchip{border-radius:999px;padding:1px 8px}
    .t2-famnm{font-size:15px;font-weight:800;color:var(--ink);letter-spacing:.01em}
    .t2-fampill{font-size:11px;font-weight:700;border-radius:999px;padding:2px 10px;white-space:nowrap}
    .t2-fampill-run{color:#0F6E56;background:#E1F5EE}
    .t2-fampill-closed{color:#A32D2D;background:#FCEBEB}
    .t2-famclosed-wrap{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .t2-famclosed-lbl{font-size:11px;color:#A32D2D;font-weight:600}
    .t2-closedchip{font-size:11px;background:#F0EEE8;color:#7a7870;border-radius:5px;padding:2px 8px;white-space:nowrap}
    .t2-fam-tot{margin-left:auto;font-size:11px;color:var(--ink-soft);font-variant-numeric:tabular-nums;white-space:nowrap}
    .t2-fam-tot b{font-weight:700;font-size:15px;color:#3A6FF7}
    .t2-fv-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:7px 16px;background:#F2F6FF;border-top:0.5px solid #E3E9F5}
    .t2-fv-dot{width:7px;height:7px;border-radius:50%;flex:none}
    .t2-fv-nm{font-size:12px;font-weight:700;color:#0C2E7A}
    .t2-fv-meta{font-size:11px;color:var(--ink-soft)}
    .t2-fv-px{margin-left:auto;font-size:11px;color:var(--ink-soft);font-variant-numeric:tabular-nums;white-space:nowrap}
    .t2-trip-variant{margin-left:0}
    .t2-trip-wx .t2-tripcard,.t2-trip-wx .t2-listcard{background:#FDEEEC;border-color:#E89A92}
    .t2-ghost-sec{margin-top:10px;border:1px dashed #E89A92;border-radius:9px;background:#FCF6F4;padding:9px 13px}
    .t2-ghost-hd{font-size:10px;font-weight:700;color:#A32D2D;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    .t2-ghost-row{display:flex;align-items:center;gap:13px;padding:6px 0;border-top:0.5px solid #F0D9D4;font-size:11.5px;color:#8d726d}
    .t2-ghost-row:first-of-type{border-top:none}
    .t2-ghost-vc{font-family:'DM Mono',monospace;font-size:10.5px;min-width:74px;text-decoration:line-through;opacity:.75}
    .t2-ghost-ag{font-weight:600;min-width:96px;color:#7a5f5a}
    .t2-ghost-cu{flex:1;min-width:0;text-decoration:line-through;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-ghost-px{font-family:'DM Mono',monospace;font-size:10.5px;white-space:nowrap}
    .t2-ghost-mv{font-weight:700;color:#185FA5;white-space:nowrap}
    .t2-doneat{flex:none;font-size:10.5px;font-weight:700;color:#7F1D1D;background:#FFE3D6;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-cxl-row .t2-doneat{min-width:140px;box-sizing:border-box;text-align:center}
    .t2-doneat.none{background:none}
    .t2-ghost-go{font-size:9.5px;color:#185FA5;background:#fff;border:1px solid #C5D8EA;border-radius:5px;padding:3px 9px;cursor:pointer;white-space:nowrap;font-family:inherit}
    .t2-ghost-go:hover{background:#EAF3FB}
    .t2-movedin{display:inline-block;margin-top:3px;font-size:9.5px;font-weight:700;color:#185FA5;background:#EAF3FB;border:1px solid #C5D8EA;border-radius:5px;padding:1px 7px;white-space:nowrap}
    .t2-altpick{display:inline-block;margin-top:3px;font-size:9.5px;font-weight:700;color:#5B289A;background:#EDE7FB;border:1px solid #C7B8E8;border-radius:5px;padding:1px 7px;white-space:nowrap;cursor:help}
    .t2-paywrap{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0;max-width:100%}
    /* §btClip · ลูกของช่องเงินล้นแล้วถูกตัดเงียบ · ให้มีจุดไข่ปลาแทน */
    .t2-paywrap>*{max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .t2-cot{display:inline-block;background:#E0F7FA;color:#00838F;border:1px solid #9FE3EC;font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:6px;white-space:nowrap}
    .t2-needpickup{display:inline-block;background:#FCEFDD;color:#9A5B00;border:1px solid #EAD2A8;font-size:9.5px;font-weight:700;padding:1px 7px;border-radius:6px;white-space:nowrap}
    .t2-row.t2-cxl td{opacity:.5;background:#FBF7F6}
    .t2-row.t2-cxl .t2-lead{text-decoration:line-through}
    .t2-cxlbadge{display:inline-block;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;font-size:9px;font-weight:800;letter-spacing:.04em;padding:1px 6px;border-radius:5px;margin-left:6px;opacity:1}
    /* §Check-in overlay · ผลจากหน้าเช็คอินรถ/หน้าท่า · ครอบ booking เฉยๆ ไม่ย้ายแถว ไม่แก้ยอด/ราคา (สรุปที่ Travel Summary) */
    .t2-ckns{display:inline-block;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;font-size:9px;font-weight:800;letter-spacing:.03em;padding:1px 6px;border-radius:5px;margin-left:6px;cursor:help;white-space:nowrap}
    .t2-ckns-full{background:#C0392B;color:#fff;border-color:#C0392B}
    .t2-ckok{display:inline-block;background:#E6F5EA;color:#1B7F4B;font-size:9px;font-weight:700;padding:1px 6px;border-radius:5px;margin-left:6px;white-space:nowrap}
    .t2-row.t2-cklost>td{background:#F6CFCB !important;border-bottom-color:#E9B4AF}
    .t2-row.t2-cklost>td:first-child{box-shadow:inset 5px 0 0 #C0392B}
    .t2-row.t2-cklost:hover>td{background:#F2C2BD !important}
    .t2-nsbadge{display:inline-block;background:#FBE3D0;color:#9A4A12;border:1px solid #EFC6A3;font-size:9px;font-weight:800;letter-spacing:.03em;padding:1px 6px;border-radius:5px;margin-left:6px;white-space:nowrap}
    .t2-redbadge{display:inline-block;background:#FCEBEB;color:#A32D2D;border:1px solid #E6C9C3;font-size:9px;font-weight:700;padding:1px 6px;border-radius:5px;margin-left:6px;white-space:nowrap}
    /* §pendSeat · กลุ่มรออนุมัติ · โทนอำพัน แยกจากกลุ่มยกเลิก (แดง) ให้ชัด */
    .t2-pend-sec{margin-bottom:10px;border:1px solid #EAD9B0;border-radius:9px;background:#FDF8EE;padding:9px 13px}
    .t2-pend-hd{font-size:10px;font-weight:700;color:#8A5B00;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    .t2-pend-row{display:flex;align-items:center;gap:13px;padding:6px 0;border-top:0.5px solid #EFE0C2;font-size:11.5px;color:#7a6338}
    .t2-pend-why{flex:1;min-width:0;font-weight:700;color:#8A5B00;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .t2-pend-hold{font-size:10px;font-weight:700;color:#5F6B7A;background:#EEF1F5;border-radius:6px;padding:1px 7px;white-space:nowrap}
    /* ใช้คลาสช่องเดียวกับกลุ่มยกเลิกเพื่อให้คอลัมน์ตรงกัน · แต่ต้องล้างเส้นขีดฆ่าออก
       รออนุมัติยังไม่ถูกยกเลิก · ขีดฆ่าจะอ่านเป็น "ใบนี้ตายแล้ว" ซึ่งผิด */
    .t2-pend-row .t2-cxl-vc,.t2-pend-row .t2-cxl-cu{text-decoration:none;opacity:1}
    .t2-pend-row .t2-cxl-vc{color:#7a6338}
    .t2-pend-row .t2-cxl-cu{font-weight:600;color:#5a4a2a}
    .t2-pend-row .t2-cxl-ag{color:#8a7350}
    .t2-cxl-sec{margin-top:10px;border:1px solid #E6C9C3;border-radius:9px;background:#FCF6F5;padding:9px 13px}
    .t2-cxl-hd{font-size:10px;font-weight:700;color:#A32D2D;text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    /* §cxlFold · แถบหัวกดได้ · พับอยู่ = เห็นแค่แถบนี้ */
    .t2-cxl-sec .t2-cxl-hd{display:flex;align-items:center;gap:6px;cursor:pointer;user-select:none}
    .t2-cxl-sec:not(.open) .t2-cxl-hd{margin-bottom:0}
    .t2-cxl-sec:not(.open) .t2-cxl-list{display:none}
    .t2-cxl-tg{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;text-transform:none;letter-spacing:0;color:#A32D2D;background:#fff;border:1px solid #F0CFCB;border-radius:999px;padding:2px 10px}
    .t2-cxl-tg i{font-style:normal;font-size:9px;transition:transform .15s}
    .t2-cxl-sec.open .t2-cxl-tg i{transform:rotate(180deg)}
    .t2-cxl-sec .t2-cxl-tg .hd,.t2-cxl-sec.open .t2-cxl-tg .sh{display:none}
    .t2-cxl-sec.open .t2-cxl-tg .hd{display:inline}
    .t2-cxl-hd:hover .t2-cxl-tg{background:#FDECEA}
    .t2-cxl-hd:focus:not(:focus-visible){outline:none}
    .t2-cxl-hd:focus-visible{outline:2px solid #E8A39C;outline-offset:2px;border-radius:6px}
    .t2-cxl-row{display:flex;align-items:center;gap:13px;padding:6px 0;border-top:0.5px solid #F0DBD6;font-size:11.5px;color:#8d726d}
    .t2-cxl-row:first-of-type{border-top:none}
    .t2-cxl-vc{font-family:'DM Mono',monospace;font-size:10.5px;min-width:90px;text-decoration:line-through;opacity:.75}
    .t2-cxl-ag{font-weight:600;min-width:96px;color:#7a5f5a}
    .t2-cxl-cu{min-width:120px;text-decoration:line-through;opacity:.8}
    .t2-cxl-px{font-family:'DM Mono',monospace;font-size:10.5px;white-space:nowrap}
    .t2-cxl-ch{font-weight:700;color:#A32D2D;white-space:nowrap}
    .t2-cxl-rs{flex:1;min-width:0;font-style:italic;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;opacity:.85}
    .t2-trip-wx .t2-zhead{background:#FAE3E0;border-color:#EEC9C3}
    .t2-trip-wx table.t2-mtbl tr.t2-row:hover td{background:#F8DED9}
    .t2-closedline{display:flex;align-items:center;gap:8px;padding:7px 11px;background:#FCEBEB;border-radius:8px}
    .t2-cdot{width:6px;height:6px;border-radius:50%;background:#E24B4A;flex:none}
    .t2-closednm{font-size:12px;font-weight:600;color:#791F1F;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .t2-closedtag{flex:none;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:#A32D2D}
    .t2-preplbl{font-size:10px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.05em}
    .t2-prepgrp{display:inline-flex;align-items:center;gap:5px}
    .t2-prepcat{font-size:9px;font-weight:700;letter-spacing:.05em;color:var(--ink-soft);text-transform:uppercase}
    .t2-prepdiv{display:inline-block;width:1px;height:15px;background:var(--border);margin:0 3px;vertical-align:middle}
    .t2-prep{font-size:10px;border-radius:5px;padding:2px 7px;font-weight:600}
    .t2-zhead{display:flex;align-items:center;gap:8px;padding:8px 16px;background:#f6f7f9;border-top:1px solid var(--border-2);border-bottom:1px solid var(--border-2)}
    /* §btBand · แถบโปรแกรม · ชั้นบนสุดของตาราง เข้มกว่าแถบโซนอีกระดับ */
    .t2-mtbl tr.t2-pband>td{background:#F7F4F1;border-top:3px solid var(--pc);
      border-bottom:1px solid #E2DBD4;padding:8px 14px}
    .t2-pband .pw{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .t2-pband .pd{width:11px;height:11px;border-radius:50%;background:var(--pc);flex:none}
    .t2-pband .pn{font-size:14px;font-weight:800;color:var(--pc);letter-spacing:.01em}
    .t2-pband .pt{font-size:11px;color:#7a746d;font-weight:600;font-family:'DM Mono',monospace}
    .t2-pband .pb{font-size:10px;font-weight:800;color:#5b5b55;background:#fff;
      border:1px solid #E2DBD4;border-radius:6px;padding:2px 8px}
    /* §pbUpgSplit · 53 · ⤴18 · ย้ายได้ 2 / ไม่ได้ 16 · ป้ายเดียว สีตามป้าย Upgrade บนแถว */
    .t2-pband .pupg{display:inline-flex;align-items:center;gap:4px;font-size:10.5px;font-weight:700;color:#1F3A5F;background:#fff;
      border:1px solid #E2DBD4;border-radius:6px;padding:3px 8px;white-space:nowrap;line-height:1.2}
    .t2-pband .pupg b{font-family:'DM Mono',monospace;font-size:12px;font-weight:800}
    .t2-pband .pupg>i{font-style:normal;color:#B5AEA6}
    .t2-pband .pupg .up{color:#5b5b55}
    .t2-pband .pupg .ok{color:#6B289A;background:#F4E8FB;border-radius:4px;padding:1px 5px}
    .t2-pband .pupg .no{color:#115E59;background:#CCFBF1;border-radius:4px;padding:1px 5px}
    .t2-pband .pupg .z{color:#A9A39C;background:#F3F1EE}
    .t2-pband .ps{margin-left:auto;font-family:'DM Mono',monospace;font-size:12px;font-weight:700;
      color:#5b5b55;white-space:nowrap}
    .t2-pband .ps em{font-style:normal;font-family:inherit;border-radius:6px;padding:2px 8px;
      margin-left:7px;font-weight:800;font-size:11px}
    .t2-pband .ps em.ok{background:#DCF4E8;color:#0C6B47}
    .t2-pband .ps em.low{background:#FAEEDA;color:#854F0B}
    .t2-pband .ps em.full{background:#FCEBEB;color:#A32D2D}
    /* §pbLock · "6 + 🔒31 /38" · ป้าย ว่าง/เต็ม ใหญ่ */
    .t2-pband .ps .pslk{color:#8E2B18;font-weight:800;margin:0 7px 0 0}
    .t2-pband .ps .pslk i{font-style:normal;color:#9A948C;font-weight:600;margin:0 9px}
    .t2-pband .ps .pslk u{text-decoration:none;margin-left:5px}
    .t2-pband td.pr .ps .pslk{font-size:16px}   /* §pbLock2 · เท่ายอดจอง */
    .t2-pband td.pr .ps em{font-size:14px;padding:4px 13px;border-radius:9px;margin-left:10px;letter-spacing:.01em}
    .t2-pband td.pr .ps em.full{background:#B42318;color:#fff}
    .t2-pband td.pr .ps em.low{background:#FDE7B0;color:#7A4A00}
    /* §pbPax · แถบเป็นช่องตามคอลัมน์ · ตัวเลขใหญ่กว่าแถวข้างล่าง (12.5px) ให้เห็นว่าเป็นยอดรวม */
    .t2-mtbl tr.t2-pband>td.pl{position:sticky;left:0;z-index:12;border-right:2px solid #C3CCD8;
      box-shadow:3px 0 6px -3px rgba(15,23,42,.18)}
    .t2-pband td.pl .pw{flex-wrap:nowrap;max-width:100%;width:auto}
    .t2-pband td.pl .pn{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
    .t2-pband td.pl .pt{flex:none}
    .t2-mtbl tr.t2-pband>td.pp{padding:8px 0;text-align:center;font-family:'DM Mono',ui-monospace,monospace;
      font-size:16px;font-weight:800;color:#2B2622}
    .t2-mtbl tr.t2-pband>td.pp.z{color:#C9C2BA;font-weight:600}
    .t2-mtbl tr.t2-pband>td.pr>div{position:static}
    .t2-pband td.pr .ps{margin-left:0;font-size:13px}
    .t2-pband td.pr .ps b{font-size:16px;font-weight:800;color:#2B2622}
    /* §btBand · ตัวกางไกด์/อาหาร ย้ายมาท้ายตาราง · ทำให้เบาลงให้รู้ว่าเป็นของเสริม */
    .t2-listcard > .t2-boatbox{border-top:1px solid var(--border-2);background:#FCFBF9}
    /* §btTable · หัวโซนในตาราง · แถบเข้มกว่าแถบคันรถหนึ่งระดับ ให้ลำดับชั้นอ่านออก */
    .t2-mtbl tr.t2-zband>td{background:#EEF2F7;border-top:2px solid #C9D4E2;border-bottom:1px solid #D9E1EA;
      padding:7px 14px;box-shadow:inset 5px 0 0 var(--zc,#8b909c)}
    .t2-mtbl tr.t2-zband-ch>td{background:#F2EEFC;border-top-color:#D6CCF2;border-bottom-color:#DDD4F2;
      box-shadow:inset 5px 0 0 #5B289A}
    .t2-zband .zw{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
    .t2-zband .zkind{font-size:9px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;color:#8a93a1}
    .t2-zband .znm{font-size:13px;font-weight:800;color:#28344A;letter-spacing:.01em}
    .t2-zband-ch .znm{color:#5B289A}
    .t2-zband .zsub{font-size:11px;color:#6a7180;font-weight:600}
    .t2-zband-ch .zsub{color:#7A6FA8}
    /* ══ §btPendRow · แถบ + แถวใบรออนุมัติ · อยู่ในตาราง ใต้ชื่อทริปของตัวเอง ══
       โทนครีม-ทองเหมือนกล่องเดิมที่ถูกยุบ · แถวเป็น t2-row จะได้แช่แข็งคอลัมน์ซ้าย
       เหมือนแถวอื่นตอนเลื่อนแนวนอน · เส้นประบอกว่ายังไม่ใช่แถวที่ยืนยันแล้ว */
    .t2-mtbl tr.t2-pnband>td{background:#FDF6E8;border-top:2px solid #EAD9B0;
      border-bottom:1px solid #F0E3C5;padding:7px 14px;box-shadow:inset 5px 0 0 #C9922A}
    .t2-pnband .zw{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
    .t2-pnband .zkind{font-size:10px;font-weight:800;letter-spacing:.06em;color:#8A5B00}
    .t2-pnband .zsub{font-size:11px;color:#8a7350;font-weight:600}
    .t2-pnband .zsub b{font-family:'DM Mono',monospace;font-weight:800;color:#7A4A00}
    .t2-mtbl tr.t2-pnrow.t2-row{background:#FFFCF4}
    .t2-mtbl tr.t2-pnrow.t2-row>td{border-bottom:1px dashed #EAD9B0}
    .t2-mtbl tr.t2-pnrow.t2-row>td:first-child{box-shadow:inset 4px 0 0 #C9922A}
    table.t2-mtbl tr.t2-pnrow.t2-row:hover td{background:#FFF9EA}
    .t2-pnrow .pnvc{font-family:'DM Mono',monospace;font-size:11.5px;color:#7a6338}
    .t2-pnrow .pnag{font-size:11px;font-weight:600;color:#8a7350}
    .t2-pnrow .pncu{font-weight:600;color:#5a4a2a}
    .t2-pnrow .pnwhy{display:inline-block;font-size:9px;font-weight:700;background:#FBEEd2;
      color:#8A5B00;border:1px solid #EAD9B0;border-radius:5px;padding:1px 6px;margin-left:6px;
      max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}
    .t2-pnrow .pnclip{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .t2-pnrow .pnhold{display:inline-block;font-size:10px;font-weight:700;color:#7A4A00;background:#fff;
      border:1px solid #EAD9B0;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-pnrow .pnhold.no{color:#A32D2D;border-color:#F0C9C9;background:#FDF2F2}
    .t2-pnrow .pnacts{display:flex;gap:4px;justify-content:center;flex-wrap:nowrap}
    .t2-pnrow .pnbtn{font-size:10px;font-weight:700;color:#7A4A00;background:#fff;
      border:1px solid #EAD9B0;border-radius:6px;padding:3px 8px;cursor:pointer;
      font-family:inherit;white-space:nowrap}
    .t2-pnrow .pnbtn.ok{color:#0F6E56;border-color:#9FE1CB}
    .t2-pnrow .pnbtn.pd{color:#fff;background:#B42318;border-color:#B42318;white-space:nowrap}.t2-pnrow .pnbtn.pd:hover{background:#8F1B12;border-color:#8F1B12}
    .t2-pnrow .pnpd{display:block;margin-top:1px;font-size:11px;font-weight:800;color:#B42318;white-space:nowrap}
    .t2-mtbl tr.t2-onhd .pd{font-size:12.5px;font-weight:800;color:#B42318;margin-left:4px}
    .t2-pnrow .pnbtn:hover{background:#FFFDF6;border-color:#D8BE7E}
    /* ══ §btLkOne · ป้ายบนแถบโปรแกรม · ที่นั่งที่ล็อกไว้รวม + เตือนล็อกเกินความจุ
       ย้ายมาจากแถบล็อกเดิมที่ถูกยุบทิ้ง · เป็นเรื่องของทั้งทริป ไม่ใช่ของล็อกใบเดียว */
    .t2-pband .plk{font-size:10.5px;font-weight:800;color:#8E2B18;background:#FBEAE6;
      border:1px solid #EAC6BF;border-radius:6px;padding:2px 8px;font-family:'DM Mono',monospace}
    .t2-pband .pover{font-size:10px;font-weight:800;background:#8E1B10;color:#fff;
      border-radius:6px;padding:2px 8px}
    /* ══ §vanStop · แถวจุดแวะ · ไม่ใช่ลูกค้า ไม่ใช่ล็อกที่นั่ง ══════════════════
       สีฟ้าอมเขียวเพราะสามสีข้างเคียงถูกจองไปแล้ว — ขาว=ลูกค้า ม่วง=เหมาลำ แดง=ล็อกที่นั่ง
       เส้นประเหมือนแถวล็อก เพื่อบอกด้วยรูปแบบเดียวกันว่า "ไม่ใช่แถวของคนจริง" */
    .t2-mtbl tr.t2-vsrow.t2-row{background:#F4FBFD}
    /* §b2cChg · แถวที่ B2C แก้มา + บรรทัดสรุปใต้แถว */
    .t2-mtbl tr.t2-row.t2-b2cflag{background:#FFF7ED}
    .t2-mtbl tr.t2-row.t2-b2cflag>td:first-child{box-shadow:inset 4px 0 0 #F97316}
    .t2-mtbl tr.t2-b2cchg>td{overflow:visible !important;white-space:normal;background:#FFF7ED;padding:0 10px 8px 10px;border-bottom:1px solid #FED7AA;box-shadow:inset 4px 0 0 #F97316}
    .t2-mtbl tr.t2-b2cchg.k-r>td{background:#FEF2F2;border-bottom-color:#FECACA;box-shadow:inset 4px 0 0 #DC2626}
    .t2-mtbl tr.t2-b2cchg.k-n>td{background:#EFF6FF;border-bottom-color:#BFDBFE;box-shadow:inset 4px 0 0 #2563EB}
    .t2-mtbl tr.t2-b2cchg .b2cl{position:sticky;left:10px;display:inline-flex;max-width:calc(100vw - 120px)}
    .t2-mtbl tr.t2-b2cchg.b2c-flash>td{animation:b2cFlash 1.6s ease}
    @keyframes b2cFlash{0%,40%{background:#FDBA74}100%{}}
    .t2-b2cchg .b2cl{display:flex;align-items:center;gap:7px;flex-wrap:wrap;background:#fff;border:1px solid #FED7AA;border-radius:8px;padding:5px 6px 5px 10px;font-size:11.5px;white-space:normal;line-height:1.5}
    .t2-b2cchg.k-r .b2cl{border-color:#FECACA}.t2-b2cchg.k-n .b2cl{border-color:#BFDBFE}
    .t2-b2cchg .b2cl .b2cwho{font-weight:800;color:#C2410C;white-space:nowrap}
    .t2-b2cchg.k-r .b2cl .b2cwho{color:#B91C1C}.t2-b2cchg.k-n .b2cl .b2cwho{color:#1D4ED8}
    .t2-b2cchg .b2cl .b2cf{white-space:nowrap;color:#1F2430}
    .t2-b2cchg .b2cl .b2cf s{color:#9CA3AF}.b2cl .b2cf b{font-weight:800}
    .t2-b2cchg .b2cl .b2cf .k{font-size:9.5px;text-transform:uppercase;letter-spacing:.04em;color:#6B7390;font-weight:700;margin-right:4px}
    .t2-b2cchg .b2cl .b2csep{color:#D1D5DB}
    .t2-b2cchg .b2cl .b2cw{color:#92400E;background:#FEF3C7;border-radius:6px;padding:1px 7px;font-weight:700;white-space:nowrap}
    .t2-b2cchg .b2cl .b2cok{margin-left:auto;background:#0F6E56;color:#fff;border:0;border-radius:7px;padding:4px 11px;font-size:11px;font-weight:700;cursor:pointer;font-family:inherit;white-space:nowrap}
    .t2-b2cchg .b2cl .b2cok:hover{background:#0B5A46}
    .bt-b2cbtn{margin-left:auto;display:inline-flex;align-items:center;gap:6px;background:#F97316;color:#fff;border:0;border-radius:999px;padding:5px 12px;font-size:11.5px;font-weight:800;cursor:pointer;font-family:inherit;box-shadow:0 0 0 3px rgba(249,115,22,.28);white-space:nowrap}
    .bt-b2cbtn i{font-style:normal;background:#fff;color:#C2410C;border-radius:999px;padding:0 7px}
    /* §b2cChipFit (2026-10-13) · owner ส่งภาพปุ่ม "B2C changes" ทับ LOVE ANDAMAN กลางแถววันที่ · "ตรวจหน่อย"
       ปุ่มนี้กับปุ่ม Classic/Compact (.btc-tg) ต่างมี margin-left:auto · ที่ว่างถูกแบ่งครึ่ง ปุ่มนี้เลยลอยมากลางแถว
       ให้ปุ่มสลับมุมมองเกาะติดขวาของปุ่มนี้แทน · ทั้งคู่ไปอยู่ชิดขวาด้วยกัน
       ชื่อกลางแถวยังทับได้ตอนจอแคบ (เจอที่ 1280 ทับปุ่ม › ของวันที่อยู่แล้วตั้งแต่ก่อน) · btBrandFit ซ่อนเมื่อชนกัน */
    .bt-hdtop .bt-b2cbtn ~ .btc-tg{margin-left:10px}
    .bt-brand.bt-brand-off{visibility:hidden}
    /* §btSnow (2026-12-04) · พื้นหัวตอน LOVE ANDAMAN = ขาวหิมะ #F6F8FB (สีพื้นมาจาก _btTint)
       การ์ดในหัวเป็นสีขาวเหมือนกัน → เส้นขอบบาง + เงาจาง ให้แยกจากพื้นได้
       ชื่อ/เลขวันที่/ปุ่ม TODAY เป็นกรมท่า CI · เส้นฟ้าใต้ LOVE ANDAMAN
       เลือกโปรแกรมแล้วไม่มี .bt-snow → หัวเป็นสีของโปรแกรมเหมือนเดิม · revert = ลบบล็อกนี้ + คืนสีใน _btTint */
    .t2-shell.bt-snow .bt-brand{color:#000F4C}
    /* §trBrand · owner 2026-12-09: the Transfer / City Tour page is headed LOVE ANDAMAN · TRANSFER (smaller orange word, so it still fits the centre slot) */
    .bt-brand .bt-brand-sub{margin-left:.46em;color:#E8622A}
    /* §trTitle · owner 2026-12-09: same size, weight and letter spacing as the Booking page title (no override here).
       Where the whole title would touch the date arrows, btBrandFit (08-app.js) shows only TRANSFER (.bt-brand-short) before hiding it */
    .bt-brand.bt-brand-tr{max-width:none}
    .bt-brand.bt-brand-short .bt-brand-main{display:none}
    .bt-brand.bt-brand-short .bt-brand-sub{margin-left:0}
    .t2-shell.bt-snow .bt-brand::after{content:"";display:block;height:2px;width:46%;margin:5px auto 0;background:#00BCDF;border-radius:2px}
    .t2-shell.bt-snow .bt-dnum{color:#000F4C}
    .t2-shell.bt-snow .bt-today:not(.gh){background:#000F4C}
    .t2-shell.bt-snow .bt-hgrid > *{box-shadow:0 0 0 1px #E6EAF0,0 6px 18px -8px rgba(0,15,76,.18)}
    /* §lavoyaCI · Lavoya page band in CI yellow: black wordmark with a red dot, no cyan underline, dark brown small text */
    .t2-shell.bt-lvband .lv-logo path{fill:#111;stroke:#111}
    .t2-shell.bt-lvband .lv-logo circle{fill:#C90900}
    .t2-shell.bt-lvband .bt-brand::after{display:none}
    .t2-shell.bt-lvband .bt-dnum,.t2-shell.bt-lvband .bt-dwk{color:#2F1409}
    .t2-shell.bt-lvband .bt-dmo,.t2-shell.bt-lvband .btc-tg{color:#6B3A12}
    .t2-shell.bt-lvband .bt-hgrid > *{box-shadow:0 0 0 1px #E08F00,0 6px 18px -8px rgba(47,20,9,.3)}
    .t2-mtbl tr.t2-vsrow.t2-row>td{border-bottom:1px dashed #B3DAE6}
    .t2-mtbl tr.t2-vsrow.t2-row>td:first-child{box-shadow:inset 4px 0 0 #0E7490}
    table.t2-mtbl tr.t2-vsrow.t2-row:hover td{background:#EDF8FB;cursor:default}
    .t2-vsrow .vstag{display:inline-block;font-size:9.5px;font-weight:800;letter-spacing:.04em;
      background:#0E7490;color:#fff;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-vsrow .vswho{font-weight:700;color:#0A5468}
    .t2-vsrow .vskind{display:inline-block;font-size:10px;font-weight:700;background:#fff;
      border:1px solid #B3DAE6;color:#0A5468;border-radius:5px;padding:1px 7px;margin-left:6px;
      vertical-align:middle;white-space:nowrap}
    .t2-vsrow .vsseat{display:inline-block;font-size:10px;font-weight:800;background:#FFF3DC;
      border:1px solid #EBD3A3;color:#8A5A12;border-radius:5px;padding:1px 7px;margin-left:5px;
      vertical-align:middle;white-space:nowrap}
    /* §grpDrag · ที่จับลากหัวกรุ๊ป · จาง ๆ จนกว่าจะเอาเมาส์เข้าไป จะได้ไม่แย่งสายตา */
    tr[data-grp] .grp-grab{display:inline-block;cursor:grab;user-select:none;letter-spacing:-2px;
      font-size:13px;line-height:1;color:#B6B3AA;padding:2px 3px;border-radius:4px;flex:none}
    tr[data-grp]:hover .grp-grab{color:#6A6A64;background:rgba(0,0,0,.05)}
    tr[data-grp] .grp-grab:active{cursor:grabbing}
    tr.grp-dragging>td{opacity:.45}
    tr.grp-dropinto>td{box-shadow:inset 0 3px 0 #0F6E56 !important}
    /* §vgBar · แถบรถ (โหมดจัดรถ) · ชุดเดียวทุกมุมมอง */
    tr.vgb>td{padding:0 !important}
    tr.vgb .vgb-in{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;min-height:40px;padding:6px 12px 6px 10px;box-sizing:border-box;
      box-shadow:inset 4px 0 0 var(--vc);font-size:12px;line-height:1.2;white-space:nowrap;color:#1B2A55}
    tr.vgb .vgb-ic{flex:none;display:block}
    tr.vgb .vgb-g{flex:none;min-width:70px;height:24px;padding:0 10px;border-radius:8px;background:var(--vc);color:#fff;font-weight:800;font-size:12px;
      display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box}
    tr.vgb .vgb-n{flex:none;width:136px;display:inline-flex;align-items:center;gap:8px;overflow:hidden}
    tr.vgb .vgb-cap{position:relative;display:inline-flex;align-items:baseline;gap:1px;font-family:'DM Mono',monospace;padding-bottom:5px;top:2px;color:var(--vc)}
    tr.vgb .vgb-cap b{font-size:14px;font-weight:500}
    tr.vgb .vgb-cap i{font-style:normal;font-size:11px;color:#8d8b83}
    tr.vgb .vgb-cap em{position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:2px;background:rgba(27,42,85,.13);overflow:hidden}
    tr.vgb .vgb-cap s{display:block;height:100%;background:var(--vc);border-radius:2px}
    tr.vgb .vgb-cap.over{color:#A32D2D} tr.vgb .vgb-cap.over s{background:#A32D2D}
    tr.vgb.off .vgb-cap{color:#B4392B}
    tr.vgb .vgb-bk{font-size:11px;color:#7d7b74;overflow:hidden;text-overflow:ellipsis}
    tr.vgb .vgb-f{flex:none;height:28px;box-sizing:border-box;border-radius:8px;background:#fff;box-shadow:0 0 0 1px rgba(27,42,85,.12);
      display:inline-flex;align-items:center;gap:6px;padding:0 8px;color:#1B2A55;overflow:hidden}
    tr.vgb .vgb-f>.vgb-ic{opacity:.55}
    tr.vgb .vgb-f select,tr.vgb .vgb-f input{border:0 !important;outline:0;background-color:transparent !important;box-shadow:none !important;
      font-family:inherit;font-size:12px !important;color:inherit;height:26px !important;padding:0 !important;margin:0;min-width:0;border-radius:0 !important}
    tr.vgb .vgb-f select{-webkit-appearance:none;appearance:none;cursor:pointer;flex:1 1 auto;width:100%;text-overflow:ellipsis;padding-right:15px !important;
      background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='%238a8f9c' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E") no-repeat right 1px center !important}
    tr.vgb .vgb-f input::placeholder{color:#a5a39b}
    tr.vgb .vgb-f.v{width:236px}
    tr.vgb .vgb-f.v.sel{box-shadow:0 0 0 1.5px var(--vc)} tr.vgb .vgb-f.v.sel select{font-weight:700}
    tr.vgb .vgb-f.v.need{box-shadow:0 0 0 1.5px #D9534A;color:#B4392B} tr.vgb .vgb-f.v.need>.vgb-ic{opacity:1}
    tr.vgb .vgb-f.v.need select{font-weight:700} tr.vgb .vgb-f.v.need option{color:#1B2A55;font-weight:400}
    tr.vgb .vgb-f.t{width:114px} tr.vgb .vgb-f.t input{width:100%;font-family:'DM Mono',monospace}
    tr.vgb .vgb-f.r{width:150px} tr.vgb .vgb-f.r select{color:#8d8b83}
    tr.vgb .vgb-f.r.set{box-shadow:0 0 0 1.5px #C7B8E8} tr.vgb .vgb-f.r.set select{color:#534AB7;font-weight:700}
    tr.vgb .vgb-f.d input.dn{width:72px} tr.vgb .vgb-f.d input.dp{width:98px;font-family:'DM Mono',monospace}
    tr.vgb .vgb-f.d input.dl{width:78px;font-family:'DM Mono',monospace;color:#8a5500}
    tr.vgb .vgb-f.d .sep{flex:none;width:1px;height:13px;background:#d5dbe0}
    tr.vgb .vgb-f.d.dis{min-width:213px;background:transparent;box-shadow:none;border:1px dashed rgba(27,42,85,.2);color:#a9a7a0;font-size:11.5px}
    tr.vgb .vgb-act{flex:none;margin-left:auto;display:inline-flex;align-items:center;gap:6px}
    tr.vgb .vgb-b,tr.vgb .vgb-x,tr.vgb .vgb-seg{flex:none;height:28px;box-sizing:border-box;border:0;border-radius:8px;background:rgba(255,255,255,.85);
      box-shadow:0 0 0 1px rgba(27,42,85,.12)}
    tr.vgb .vgb-b{padding:0 10px;display:inline-flex;align-items:center;gap:5px;font-family:inherit;font-size:11.5px;font-weight:700;color:#3d5a66;cursor:pointer}
    tr.vgb .vgb-b.dis{opacity:.4;cursor:not-allowed}
    tr.vgb .vgb-seg{display:inline-flex;overflow:hidden}
    tr.vgb .vgb-seg>*{border:0;background:transparent;min-width:30px;height:28px;box-sizing:border-box;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;
      gap:4px;cursor:pointer;color:#55636b;font-family:inherit;font-size:11px;font-weight:700;border-radius:0}
    tr.vgb .vgb-seg>*+*{border-left:1px solid rgba(27,42,85,.12)}
    tr.vgb .vgb-seg>.up{color:#534AB7} tr.vgb .vgb-seg>.dis{opacity:.35;cursor:default}
    tr.vgb .vgb-x{width:28px;padding:0;margin:0 4px 0 2px;display:inline-flex;align-items:center;justify-content:center;color:#B4392B;cursor:pointer}
    tr.vgb .vgb-sv{flex:none;height:28px;border:0;border-radius:8px;padding:0 14px;background:#0F6E56;color:#fff;font-family:inherit;font-weight:700;font-size:12px;
      cursor:pointer;display:inline-flex;align-items:center;gap:5px}
    tr.vgb .vgb-b:not(.dis):hover,tr.vgb .vgb-x:hover,tr.vgb .vgb-seg>button:hover{background:#fff;filter:brightness(.97)}
    tr.vgb .vgb-sv:hover{filter:brightness(1.08)}
    tr.vgb .vgb-f:focus-within{box-shadow:0 0 0 2px var(--vc)}
    .t2-vsrow .vsleg{display:inline-block;font-size:10px;font-weight:800;border-radius:5px;
      padding:1px 7px;margin-left:6px;white-space:nowrap;vertical-align:middle}
    .t2-vsrow .vsnote{font-size:11.5px;font-style:italic;color:#57807F;display:block;
      max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .t2-vsrow .vsbtn{font-size:10px;font-weight:700;color:#0A5468;background:#fff;
      border:1px solid #B3DAE6;border-radius:6px;padding:3px 9px;cursor:pointer;
      font-family:inherit;white-space:nowrap}
    .t2-vsrow .vsbtn:hover{border-color:#0E7490;background:#F4FBFD}
    /* ══ §btLkCell · แถวที่นั่งที่ยังกันไว้ · เรียงตรงคอลัมน์จริง ══════════════
       เป็นแถวปกติ (t2-row) จะได้คอลัมน์ซ้ายแช่แข็งเหมือนแถวอื่นตอนเลื่อนแนวนอน
       เส้นประบอกว่ายังไม่ใช่แถวของคนจริง · ขีดสีเอเยนต์วาดเฉพาะช่องแรก */
    /* §lkTone (2026-10-02) · Lock ต้องเด่นกว่า Pending
       ของเดิมกลับกัน · ล็อกจริงเป็นครีมจาง ๆ ตัวเอียงสีเทา ส่วน Pending เป็นเหลืองอำพันเด่นกว่า
       ตอนนี้ล็อกจริง = พื้นอุ่นเข้มขึ้น ป้าย "กันไว้" ทึบสีแดงน้ำตาล (สีเดียวกับ 🔒 บนแถบโปรแกรม)
       Pending = เทาเส้นประทั้งชุด · ยังไม่ใช่ของจริงจึงไม่ควรแย่งสายตา */
    .t2-mtbl tr.t2-lrow.t2-row{background:#FFF4EE}
    .t2-mtbl tr.t2-lrow.t2-row>td{border-bottom:1px dashed #E7D8C6}
    .t2-mtbl tr.t2-lrow.t2-row>td:first-child{box-shadow:inset 4px 0 0 var(--lc,#9C9C95)}
    table.t2-mtbl tr.t2-lrow.t2-row:hover td{background:#FFEDE4;cursor:default}
    .t2-lrow .lkcode{font-family:'DM Mono',monospace;font-size:11px;font-weight:600;color:#A98F72}
    .t2-lrow .lkq{font-family:'DM Mono',monospace;font-size:15px;font-weight:800;color:var(--lci,var(--lc,#9C9C95))}
    .t2-lrow .lkhold{display:inline-block;font-size:10px;font-weight:700;color:#7A5A34;background:#fff;
      border:1px solid #E7D8C6;border-radius:5px;padding:2px 7px;white-space:nowrap}
    .t2-lrow .lkwho{display:inline-block;font-size:10.5px;font-weight:700;border-radius:5px;
      padding:3px 8px;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;
      vertical-align:middle}
    .t2-lrow .lkwait{font-size:11.5px;font-style:italic;color:#9a8b78}
    .t2-mtbl .t2-lrow .lkwait .lksince{display:inline-block;margin-right:2px;padding:2px 6px;border-radius:5px;background:#FFD5C2;
      color:#7F1D1D;font-size:11px;font-weight:700;font-style:normal;line-height:1.35;white-space:nowrap;font-variant-numeric:tabular-nums}
    /* เหตุผลของล็อกยาวได้ไม่จำกัด · ช่อง Special request กว้าง 118px ตัดท้ายด้วยจุดสามจุด
       ไม่งั้นข้อความถูกตัดกลางคำเฉย ๆ อ่านไม่รู้ว่ามีต่อ (ตัวเต็มอยู่ใน title) */
    /* ข้อความยาวได้ไม่จำกัด · ตัดท้ายตามความกว้างของช่องที่มันอยู่
       (Pickup กว้าง · Special request แคบ 118px) ไม่ใช่ตัวเลขตายตัวตัวเดียว
       ตัดท้ายด้วยจุดสามจุด ไม่งั้นถูกตัดกลางคำเฉย ๆ อ่านไม่รู้ว่ามีต่อ */
    .t2-lrow .lkclip{display:block;max-width:100%;overflow:hidden;
      text-overflow:ellipsis;white-space:nowrap}
    .t2-lrow .lkrule{font-size:10px;font-weight:700;background:#fff;border:1px solid #E7D8C6;
      color:#7A5A34;border-radius:5px;padding:2px 7px;white-space:nowrap}
    /* กรุ๊ปย่อยขึ้นเป็นตัวนับ · เจ้าเดียวมีได้หลายกรุ๊ป กางหมดแล้วบรรทัดเดียวไม่พอ */
    .t2-lrow .lkkid{display:inline-block;font-size:9.5px;font-weight:700;color:#4A3FA0;
      background:#F3F2FB;border:1px solid #DAD6F5;border-radius:5px;padding:1px 6px;
      margin-left:5px;cursor:help;vertical-align:middle;white-space:nowrap}
    /* ปุ่มจัดการอยู่ช่องเดียวกับปุ่ม VC ของแถวคนจริง · ขนาดเท่ากันตาจะได้ไม่สะดุด */
    .t2-lrow .lkgo{font-size:10px;font-weight:700;color:#7A5A34;background:#fff;
      border:1px solid #E7D8C6;border-radius:6px;padding:3px 8px;cursor:pointer;
      font-family:inherit;white-space:nowrap}
    .t2-lrow .lkgo:hover{border-color:#B7946A;background:#FFFDFA}
    /* §lkNoAuto · เลยกำหนดปล่อยแต่ที่นั่งยังกันอยู่ · ต้องสะดุดตากว่ากติกาปกติ */
    .t2-lrow .lkrule.lkover{background:#FDECEA;border-color:#F5C9C4;color:#A32D2D}
    .t2-lrow .lkgo.lkrel{color:#A32D2D;background:#FDECEA;border-color:#F5C9C4;margin-right:4px}
    .t2-lrow .lkgo.lkrel:hover{border-color:#D98A82;background:#FFF5F4}
    /* §bkLockMf · ช่องปุ่มกว้าง 48px แต่ padding ของช่องกินไปข้างละ 9px เหลือ 30px
       ปุ่ม "จัดการ" กว้าง 47px จึงถูกตัดขอบขวามาตลอด ทั้งแถวล็อกที่นั่งและแถวเรือ
       ถอด padding ของช่องนี้ออก และถ้ามีสองปุ่มให้ซ้อนกันลงมา ไม่ใช่ล้นออกข้าง */
    .t2-mtbl .t2-lrow td.lkact{padding:3px 0}
    /* §lkPend · ล็อกที่รอที่ว่าง · เส้นประ สีเหลืองอำพัน = ยังไม่ใช่ของจริง */
    .t2-lrow .lkhold{color:#fff;background:#8E2B18;border-color:#8E2B18}
    .t2-lrow .lkcode{color:#8E2B18;font-weight:700}
    .t2-lrow .lkpd{display:inline-block;margin-left:6px;font-size:10px;font-weight:700;color:#64748B;background:#F4F5F7;
      border:1px dashed #C3CAD5;border-radius:6px;padding:1px 6px;white-space:nowrap}
    .t2-lrow .lkq.z{color:#C3CAD5}
    .t2-lrow .lkhold.lkpdh{color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5}
    .t2-lrow .lkgo.lkpdgo{background:#0F6E56;border-color:#0F6E56;color:#fff}
    .t2-lrow .lkkid.pd{color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5}
    .t2-mtbl tr.t2-lpend.t2-row{background:#FAFAFB}
    .t2-mtbl tr.t2-lpend.t2-row>td{border-bottom:1px dashed #D5DAE2}
    .t2-mtbl tr.t2-lpend.t2-row>td:first-child{box-shadow:inset 4px 0 0 #C3CAD5}
    table.t2-mtbl tr.t2-lpend.t2-row:hover td{background:#F4F5F7}
    .t2-lpend .lkcode{color:#94A3B8;font-weight:600}
    .t2-lpend .lkwho{opacity:.6}
    .t2-pband .plk{color:#fff;background:#8E2B18;border-color:#8E2B18}
    .t2-pband .plk.ppd{color:#64748B;background:#F4F5F7;border:1px dashed #C3CAD5}
    .t2-lrow td.lkact .lkgo{display:block;margin:2px auto;padding:3px 5px}
    /* ป้ายบนใบที่ดึงที่นั่งมาจากล็อก · สีของเจ้าของล็อก ตามรอยกลับได้ว่ามาจากโควตาใคร */
    .t2-drawn{display:inline-block;font-size:9px;font-weight:800;border-radius:5px;
      padding:1px 6px;margin-left:6px;vertical-align:middle;white-space:nowrap}
    .t2-zdot{width:8px;height:8px;border-radius:50%}
    .t2-zn{font-size:12px;font-weight:700}
    .t2-zc{font-size:11px;color:var(--ink-soft);font-family:'DM Mono',monospace}
    /* ══ §btScroll · ตัวเลื่อนเดียวสำหรับทั้งวัน ═════════════════════════════
       ก่อนหน้านี้ให้ตารางของ "แต่ละทริป" มีกล่องเลื่อนของตัวเอง · วันที่มีหลายทริป
       เลยมีตัวเลื่อนหลายตัวซ้อนกับตัวเลื่อนของหน้า · พอไถหน้าลงมา กล่องของทริปที่ 2
       เลื่อนตามหน้าไปทั้งกล่อง หัวตารางที่ตรึงกับกล่องจึงหลุดออกนอกจอ
       เห็นตารางที่ไม่มีหัวคอลัมน์ · แถมพอไถในกล่องจนสุดแล้วหน้าไม่ไถต่อ (รู้สึกค้าง)

       ของใหม่: ทั้งวันอยู่ในกล่องเดียว (.t2-wrap) · หน้าไม่เลื่อน กล่องเลื่อนแทน
       หัวตารางของทุกทริปตรึงกับกล่องนี้ ไถผ่านทริปไหนหัวของทริปนั้นขึ้นมาแทนเอง
       คอลัมน์ซ้ายที่แช่แข็งไว้ก็เกาะกล่องนี้ ทุกทริปเลื่อนแนวนอนพร้อมกัน           */
    .t2-tblscroll{overflow:visible;position:relative;z-index:0}
    /* §btScroll · border-collapse:collapse ทำให้ position:sticky บน th ไม่ทำงาน
       (หัวตารางไถหายไปทั้งที่ตั้ง sticky ไว้) · ต้องเป็น separate + border-spacing:0
       เหมือนที่ตารางเช็คอินรถ/หน้าท่าใช้อยู่ · เส้นขอบวาดที่ td/th อยู่แล้วจึงไม่ซ้อน */
    table.t2-mtbl{border-collapse:separate;border-spacing:0;width:100%;min-width:1180px;font-size:12px}
    /* §btAlign · เฉพาะตารางที่มี colgroup · ตารางอื่นที่ใช้ .t2-mtbl ร่วมกันไม่กระทบ */
    table.t2-mtbl.t2-fixed{table-layout:fixed}
    /* §baCellFit · โหมดจัดเรือ คอลัมน์ Boat เกาะขอบขวาของตาราง · ตารางกว้างกว่าจอเป็นปกติ
       คอลัมน์ที่กำลังทำงานอยู่จึงต้องเห็นเสมอ ไม่ต้องปัดไปขวาสุดก่อนทุกครั้ง (เหมือนสามคอลัมน์แรกที่เกาะซ้าย) */
    table.t2-mtbl td.t2-bst{position:sticky;right:0;z-index:6;box-shadow:-2px 0 0 #B9CDE3,-10px 0 12px -10px rgba(20,40,70,.28)}
    table.t2-mtbl th.t2-bst{right:0;z-index:37;box-shadow:inset 0 -2px 0 #C4B2B2,-2px 0 0 #B9CDE3}
    /* §btAlign · กันเนื้อหาล้นข้ามไปทับช่องข้าง · fixed ไม่ขยายช่องตามเนื้อหาอีกแล้ว
       ถ้าตั้งแคบไป ตัวหนังสือจะทะลุออกไปบนช่องถัดไป อ่านปนกันสองคอลัมน์
       ตัดให้อยู่ในช่องตัวเอง เสียหายที่เดียวดีกว่าเสียสองที่ · เทสข้อ 5 จับช่องที่แคบไปให้เอง */
    table.t2-mtbl.t2-fixed td,table.t2-mtbl.t2-fixed th{overflow:hidden}
    /* §t2Hdr · หัวตารางเดิมเป็นเทาอ่อน 9px บนพื้นขาว · จางกว่าเนื้อตารางที่มันกำกับอยู่
       ตารางนี้กว้างกว่าจอต้องเลื่อนแนวนอน คนเลื่อนไปกลางตารางแล้วไม่รู้ว่าคอลัมน์ไหนคืออะไร
       ทำเป็นพื้นทึบ · sticky อยู่แล้ว พอเลื่อนลงหัวยังติดอยู่และอ่านออก
       §btHdr (2026-09-04) · เดิมเป็นน้ำเงินกรมท่า ซึ่งเป็นสีเดียวในหน้าที่ไม่เข้าชุด
       หลังทำหัวหน้าใหม่เป็นโทนอุ่น (ทราย/ชมพูตามสีโปรแกรม) · เปลี่ยนเป็นทรายเข้ม
       ยังทึบและอ่านออกเหมือนเดิม แต่ไม่ตัดกับหน้าเป็นแถบดำกลางจอ */
    table.t2-mtbl th{text-align:left;font-size:9.5px;font-weight:800;color:#4A3C3C;text-transform:uppercase;letter-spacing:.05em;padding:8px 10px;white-space:nowrap;position:sticky;top:var(--t2-head-top,0px);z-index:35;background:#EDE6E6;box-shadow:inset 0 -2px 0 #C4B2B2}
    /* §btHdr · เส้นแบ่งคอลัมน์ · ตารางกว้างมาก ไม่มีเส้นตั้งแล้วตาไล่ข้ามคอลัมน์หลุด */
    /* §btCell · ของเดิมเว้นบน-ล่างช่องละ 13px · พอป้ายในช่องลูกค้าตกเป็นสองบรรทัด
       แถวสูงเกือบ 60px เห็นได้ 8 แถวต่อจอ · ลดเหลือ 6px ตามที่วางไว้ใน mockup
       ตัวหนังสือขยับขึ้นเป็น 12.5px ชดเชยความแน่น ไม่ให้อ่านยากลง */
    table.t2-mtbl td{padding:6px 9px;border-bottom:1px solid #DCE1E8;border-right:1px solid #E8EBEF;vertical-align:middle;white-space:nowrap;font-size:12.5px}
    table.t2-mtbl td:last-child{border-right:0}
    /* ══ §btFreeze (2026-09-04) · แช่แข็งสามคอลัมน์ซ้าย ═══════════════════════
       ตารางกว้าง 1,585-1,850px แต่จอให้พื้นที่จริง ~1,438px จึงต้องเลื่อนไปขวา
       เพื่อดู Pay / Total / Boat · พอเลื่อนแล้วไม่รู้ว่ากำลังดูแถวของใครอยู่
       ตรึง Voucher · Agency · ลูกค้า ไว้กับที่ (วิธีเดียวกับเช็คอินรถ/หน้าท่าใช้อยู่)

       ช่องที่ตรึงต้องมีพื้นทึบ ไม่งั้นแถวข้างหลังทะลุขึ้นมาตอนเลื่อน
       แต่แถวมีสีของตัวเองอยู่แล้ว (เรือ / กรุ๊ป / ยกเลิก / No-show / ที่เลือกไว้)
       จะทาขาวทับไม่ได้ · ให้ tr มีพื้นขาวเป็นค่าตั้งต้น แล้ว td รับสีของแถวมาแทน
       ความจำเพาะต่ำกว่ากฎ hover เดิม (0,2,2 < 0,3,3) hover จึงยังทับได้เหมือนเดิม */
    .t2-mtbl tr.t2-row{background:#fff}
    .t2-mtbl tr.t2-row>td{background:inherit;background-clip:padding-box}
    .t2-mtbl tr.t2-row>td:nth-child(-n+3),
    .t2-mtbl thead th:nth-child(-n+3){position:sticky;z-index:12}
    .t2-mtbl thead th:nth-child(-n+3){z-index:36}
    .t2-mtbl tr.t2-row>td:nth-child(1),.t2-mtbl thead th:nth-child(1){left:0}
    .t2-mtbl tr.t2-row>td:nth-child(2),.t2-mtbl thead th:nth-child(2){left:var(--t2-fz1,112px)}
    .t2-mtbl tr.t2-row>td:nth-child(3),.t2-mtbl thead th:nth-child(3){left:var(--t2-fz2,254px)}
    /* เส้นหนาบอกขอบของส่วนที่ตรึง · ไม่งั้นตาแยกไม่ออกว่าตรงไหนหยุดเลื่อน */
    .t2-mtbl tr.t2-row>td:nth-child(3),.t2-mtbl thead th:nth-child(3){
      border-right:2px solid #C3CCD8;box-shadow:3px 0 6px -3px rgba(15,23,42,.18)}
    /* เนื้อในแถบคาด (โซน / คันรถ / กรุ๊ป / เรือ) เกาะซ้ายไว้ด้วย
       เลื่อนไปขวาสุดก็ยังอ่านออกว่าแถวพวกนี้อยู่ใต้โซนไหน คันไหน */
    .t2-mtbl tr>td[colspan]>div{position:sticky;left:0;
      width:-moz-max-content;width:max-content;max-width:100%}
    table.t2-mtbl tr.t2-row:hover td{background:#fcfcfd;cursor:pointer}
    .t2-mtbl .t2-c,.t2-mtbl th.t2-c{text-align:center}
    /* §btCell · AD/CHD/INF/FOC เป็นฟอนต์ความกว้างเท่ากัน หลักจะได้ตรงกันทั้งคอลัมน์ */
    .t2-mtbl td.t2-c{font-family:'DM Mono',ui-monospace,monospace}
    .t2-mtbl .t2-r,.t2-mtbl th.t2-r{text-align:right}
    .t2-mono{font-family:'DM Mono',monospace}
    /* §btTimeWrap (2026-09-28) · ช่องเวลามีสองแบบ · ช่วงเวลา "07:45-08:00"
       กับข้อความของท่า "Before 08:30 at pier" (โซน No Transfer · ลูกค้ามาเอง)
       ทุกช่องในตารางนี้เป็น nowrap หมด ข้อความยาวจึงถูกตัดเหลือ "Before 08:30 at p"
       ตัดทิ้งคือเสียใจความ· "at pier" คือส่วนที่บอกว่าไม่มีรถไปรับ
       ให้ตกบรรทัดแทน · ไม่ต้องขยายคอลัมน์ และไม่มีข้อความไหนหาย */
    .t2-mtbl td.t2-tm{white-space:normal;line-height:1.25}
    .t2-dim{color:var(--ink-faint)}
    .t2-agency{font-weight:600;color:#0f7a5a;white-space:nowrap;display:inline-block;max-width:130px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
    /* overflow-wrap:anywhere ทำให้ min-content ของช่องนี้เหลือ 1 ตัวอักษร → พอตารางถูกบีบ ชื่อโรงแรมถูกหั่นกลางคำ
       ("Novot / el Kamal / a Beach") · break-word ตัดที่ช่องว่างก่อน จะหั่นกลางคำเฉพาะคำที่ยาวเกินช่องจริงๆ */
    /* §t2Hdr · สามช่องนี้คือของที่คนจัดรถต้องอ่านทุกแถว (ไปรับที่ไหน ห้องอะไร โซนไหน)
       เดิมเป็นตัวปกติสีเดียวกับทุกคอลัมน์ เลยกลืนไปกับ voucher/agency ที่อ่านนาน ๆ ครั้ง */
    /* §pickW · 230px รับได้ ~32 ตัวอักษรต่อบรรทัด · วัดจากชื่อจริง 2,711 ใบ (791 ชื่อไม่ซ้ำ)
       มี 446 ใบ (16%) ที่ยาวเกินจนตกบรรทัด · ยาวเฉลี่ย 25 ตัว p90 34 ตัว ยาวสุด 68 ตัว
       ขยับเป็น 320px (~45 ตัว) เหลือตกบรรทัดแค่ 2% · ที่ได้มาจากการบีบ Special request ข้างล่าง */
    /* §pickW · max-width บน span อย่างเดียวไม่พอ · ตารางเป็น auto layout
       ความกว้างคอลัมน์คิดจาก min-content ของเนื้อใน ซึ่งของ span ที่ตัดคำได้ = min-width (96px)
       คอลัมน์เลยยุบเหลือ 96px แล้วชื่อตกบรรทัดทั้งที่ max-width ตั้งไว้ 320
       ต้องบังคับที่ th/td ของคอลัมน์นั้นตรง ๆ
       ลองวัด 3 วันจริง: 240px เหลือตกบรรทัด 7/31 · 270px เหลือ 2/31 · 300px เหลือ 1/31
       เลือก 270 เพราะจาก 270→300 ได้เพิ่มแค่แถวเดียว แต่จ่ายความกว้างอีก 30px
       วันที่มี 31 แถว: สูง 3,100 → 2,624px (-15%) · กว้าง 1,585 → 1,743px */
    /* §btCols · จุดรับตัดเป็น 2 บรรทัดได้อยู่แล้ว · 270 → 196 คืนที่ให้ตาราง 74px */
    .t2-mtbl th.t2-pk,.t2-mtbl td.t2-pk{min-width:196px;max-width:196px}
    /* §rtFt · ป้ายรถกลับลอยใต้ชื่อโรงแรม · ไม่ดันแถว · ยาวเกินตัด … ชี้กางเต็ม */
    /* §rtFt2/§rtFt3 · เม็ดป้ายรถกลับ (z 20: อยู่เหนือแถบกรุ๊ปถัดไป · ใต้หัวตารางที่ตรึง) ลอยใต้ชื่อจุดส่งในช่อง Send back · ทึบ ตัวขาว เงาเบา เหมือนป้ายล็อก */
    .t2-mtbl td.t2-sbk{position:relative;overflow:visible}
    .t2-mtbl td.t2-sbk .t2-rtft{position:absolute;left:9px;top:calc(100% - 10px);z-index:5;display:inline-flex;align-items:center;gap:4px;font-size:9.5px;line-height:15px;font-weight:700;color:#fff;border-radius:8px;padding:0 7px;white-space:nowrap;max-width:calc(100% - 18px);overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 5px rgba(15,27,61,.22)}
    .t2-mtbl td.t2-sbk .t2-rtft:hover{max-width:none;z-index:5;box-shadow:0 4px 14px rgba(2,10,30,.25)}
    /* §rtFtClassic (2026-11-10) · owner "ดู" (Classic · ป้าย กลับคันเดิม ✓ / กลับ ลมใต้2 โดนตัดครึ่งที่ขอบล่างของแถว)
       มุมมอง Classic แถวสูง ~80px และช่องถูกตัด overflow · ป้ายที่ห้อยขอบล่างเลยเหลือครึ่งบน
       Classic มีที่พอ วางป้ายต่อใต้ชื่อจุดส่งในช่องเลย แบบเดียวกับป้าย ⚠ ยังไม่จัดรถกลับ · Layer/Compact (body.btc) ยังลอยเหมือนเดิม */
    body:not(.btc) .t2-mtbl td.t2-sbk .t2-rtft{position:static;display:flex;width:fit-content;margin-top:4px;box-shadow:none}
    /* §btGap · จุดรับ / โซน / ห้อง ไม่ต้องมีพื้นชิป · มีเส้นแบ่งคอลัมน์แล้ว
       ตาแยกค่าออกจากช่องข้าง ๆ ได้อยู่ · ชิปซ้อนอีกชั้นทำให้ตารางลาย */
    .t2-pickcell{display:inline-block;max-width:190px;min-width:80px;white-space:normal;overflow-wrap:break-word;line-height:1.3;vertical-align:middle;font-weight:700;font-size:12.5px;color:#26303F}
    /* ══ §btCols · บีบคอลัมน์ให้ตารางแคบลง ═══════════════════════════════════
       ตารางกว้าง 2,228px แต่จอ 1800px ให้พื้นที่จริงแค่ 1,438px จึงต้องเลื่อนซ้ายขวา
       ตลอด และกล่องเลื่อนนั้นกลืน position:sticky (แกนหนึ่งไม่ใช่ visible อีกแกน
       กลายเป็น auto ตาม) หัวตารางจึงตรึงกับหน้าไม่ได้
       ตัวที่กินเกินจำเป็น: ช่องชื่อลูกค้า 377px (ป้ายทั้งหมดอยู่บรรทัดเดียวกับชื่อ)
       จุดรับ 270px · โซน 212px · Agency 172px — บีบลงโดยให้ป้ายตกบรรทัดแทน  */
    .t2-mtbl td.t2-cu,.t2-mtbl th.t2-cu{max-width:210px;width:210px}
    .t2-mtbl td.t2-cu{white-space:normal;line-height:1.5}
    .t2-mtbl td.t2-ag,.t2-mtbl th.t2-ag{max-width:196px;width:196px;overflow:hidden}   /* §agTab3 · เดิม 142 · ป้าย Love Andaman แบบหัวอีเมลต้องการที่ */
    /* §agTab4 · owner "ปรับให้มันเข้ากับ Compact ได้ไหม ตัวโลโก้" · Compact เอเยนต์อื่นเป็นแถบสี + ชื่อ ไม่มีกรอบ
       ป้าย B2C จึงถอดกรอบ/เงา · แผ่นกรมท่าเล็กลงเป็นไอคอน 20px แทนแถบสี · ชื่อใช้ฟอนต์/สีเดียวกับชื่อเอเยนต์อื่น · ไม่มีคำขวัญ */
    body.btc #view-booking td.t2-ag .la-agtab{border:0!important;box-shadow:none!important;border-radius:0!important;margin:0!important;padding:5px 8px 5px 1px!important;gap:7px!important;max-width:none!important}
    body.btc #view-booking td.t2-ag .la-agtab>span:first-child{width:20px!important;height:20px!important;border-radius:4px;background-size:cover!important}
    /* §btcJump · owner ปรับช่อง Agency ของ Compact กลับเป็น 150px (e51bc9a) · 12.5px ยาว 119px แต่มีที่ 113px ตัว N ท้ายโดนตัด
       ลดเป็น 11.5px ระยะตัวอักษร .03em (~108px) · เผื่อฟอนต์เครื่องอื่นกว้างกว่า ใส่ … ไว้แทนการตัดกลางตัว */
    body.btc #view-booking td.t2-ag .la-agtab b{font-family:inherit!important;font-weight:800!important;font-size:11.5px!important;line-height:1.2!important;letter-spacing:.03em!important;color:#0F1B3D!important;overflow:hidden;text-overflow:ellipsis}
    body.btc #view-booking td.t2-ag .la-agtab i{display:none!important}
    .t2-mtbl td.t2-zn,.t2-mtbl th.t2-zn{max-width:116px;width:116px}
    .t2-mtbl th.t2-vc{width:136px}
    .t2-upgfrom{display:block;width:max-content;max-width:100%;box-sizing:border-box;font-size:10px;font-weight:800;color:#4A1D6E;background:#F4E8FB;border:1px solid #D9CFFA;border-radius:6px;padding:1px 7px;margin:0 0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    /* §upgPromise · สัญญาลูกค้า = เขียวน้ำทะเล + ดาวเหลืองลอยมุมซ้ายบน · แถวพื้นเขียวจาง (ไม่ทับแถวที่มีสีอื่นอยู่แล้ว) */
    .t2-upgfrom.pr{position:relative;overflow:visible;color:#115E59;background:#CCFBF1;border-color:#5EC9BB;padding-left:12px;margin-left:9px;margin-top:9px}
    .t2-upgfrom.pr .st{position:absolute;left:-8px;top:-9px;font-style:normal;font-size:15px;line-height:1;color:#FACC15;text-shadow:0 1px 0 #B45309,0 2px 4px rgba(180,83,9,.45);transform:rotate(-12deg)}
    .t2-row.t2-upgpr:not([style]) > td{background:#F0FDFA}
    .t2-note.t2-upgnote{color:#4A1D6E;font-weight:700}
    /* §upgPayFt · เม็ด Free Upgrade ลอยขอบล่างช่อง Pay (แบบ §rtFt) */
    .t2-mtbl tr.t2-row>td.t2-pyc,body.btc #view-booking tr.t2-row>td.t2-pyc{position:relative;overflow:visible!important}
    /* §upgMulti · 5 = ต่ำกว่าช่อง Boat ที่ตรึงขวา (t2-bst 6) · เดิม 20 ป้ายจึงลอยทะลุไปโผล่ใต้ช่อง Boat ตอนช่อง Pay ถูกเลื่อนไปอยู่ข้างหลัง */
    .t2-upgpay.fl{position:absolute;left:8px;top:calc(100% - 10px);z-index:5;display:inline-flex;align-items:center;gap:3px;font-size:9.5px;line-height:15px;font-weight:700;color:#fff;border-radius:8px;padding:0 7px;white-space:nowrap;box-shadow:0 2px 5px rgba(15,27,61,.22);cursor:help}
    /* แถวสุดท้ายของกลุ่ม · ไม่มีช่อง Boat ของแถวถัดไปมาบัง ป้ายจึงต้องอยู่ในช่องตัวเอง */
    .t2-mtbl:has(td.t2-bst) tr.t2-row:not(:has(+ tr.t2-row)) .t2-upgpay.fl{top:auto;bottom:1px;box-shadow:none}
    .t2-upgpay.fl:hover{z-index:5;box-shadow:0 4px 14px rgba(2,10,30,.25)}
    .t2-lead{font-weight:700;white-space:nowrap;display:inline-block;max-width:190px;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}
    /* §agentMade · owner 2026-12-23: under the voucher number, a small globe and the word "Agent" in blue, no background · Compact/Layer (body.btc) keep the
       voucher cell on one line and clip it, so there the mark takes its own line and the row grows a little */
    .t2-made{margin-top:2px;font:700 11px/1.2 Inter,'Noto Sans Thai',sans-serif;color:#0098BA}
    .t2-made svg{width:11px;height:11px;vertical-align:-1.5px;margin-right:3px}
    body.btc #view-booking tr.t2-row>td:first-child>.t2-made{display:block;margin:1px 0 0;line-height:12px}
    body.btc #view-booking tr.t2-row>td:first-child:has(>.t2-made)>.t2-vch{line-height:15px}
    body.btc #view-booking tr.t2-row>td:first-child{text-overflow:clip}
    /* §b2cSyncMark · owner 2026-12-24: this logo tells staff the booking came in by sync, so it stays and must be whole */
    .t2-synced{display:inline-block;margin-left:3px;line-height:1;vertical-align:middle}
    .t2-synced img{margin-right:0!important;vertical-align:middle!important}
    #view-booking tr.t2-row>td:first-child:has(>.t2-synced){white-space:nowrap}
    #view-booking tr.t2-row>td:first-child:has(>.t2-synced)>.t2-vch{max-width:calc(100% - 16px);margin-right:0;letter-spacing:-.045em}
    body.btc #view-booking tr.t2-row>td:first-child>.t2-synced{margin-right:0}
    .t2-vch{display:inline-block;max-width:min(96px,100%);overflow:hidden;text-overflow:ellipsis;vertical-align:middle}   /* §btClip */
    /* ══ §btClip (2026-10-01) · กติกาการตัดข้อความในตารางนี้ ═════════════
       ผู้ใช้ส่งภาพมา · "ดูเรื่องการตัดคำให้หน่อยนะ"
       ข้อความหลายช่องถูกตัดกลางคันโดยไม่มีอะไรบอกว่าถูกตัด
       (nowrap + overflow:hidden แต่ไม่มี text-overflow) และไม่มีทางเห็นของเต็ม

       สองข้อที่ใช้กับทุกช่องในตารางนี้
         1. ตัดได้ แต่ต้องมีจุดไข่ปลา + title เสมอ · คนอ่านต้องรู้ว่ายังมีต่อ และตามต่อได้
         2. ตัวเลขเงินห้ามตัดเด็ดขาด · "ค้าง ฿3,200" ที่เหลือ "ค้าง ฿3" คือเลขคนละตัว
            ให้ตกบรรทัดแทน และมัดคำกับตัวเลขไว้ด้วยกันแยกบรรทัด                        */
    .t2-zonetag{max-width:100%;overflow:hidden;text-overflow:ellipsis;display:inline-block;vertical-align:middle}
    .t2-agf,.t2-mtbl td.t2-ag .agf{max-width:192px}
    .t2-leadonly{font-size:10px;margin-left:4px}
    .t2-nxt{display:inline-flex;align-items:center;gap:3px;max-width:150px;font-size:10px;font-weight:700;line-height:1.5;color:#185FA5;background:#EEF4FB;border:1px solid #D3E2F3;border-radius:5px;padding:0 5px;margin-left:5px;white-space:nowrap;cursor:pointer;vertical-align:1px}
    .t2-nxt i{font-style:normal}
    .t2-nxt span{overflow:hidden;text-overflow:ellipsis;min-width:0}
    .t2-cu .t2-leadonly{white-space:nowrap}
    .t2-cul2{display:flex;align-items:center;flex-wrap:nowrap;min-width:0;margin-top:2px}
    .t2-cul2>:first-child{margin-left:0}
    .t2-cul2 .t2-nxt{flex:0 1 auto;min-width:0;max-width:none}
    .t2-cul2 .t2-more,.t2-cul2 .t2-leadonly{flex:none}
    .t2-nxt:hover{background:#DFEBF8}
    /* §btBoatPick · ช่อง Boat เป็นปุ่มเลือกเรือ (นอกโหมดเรือ) · ดูเหมือนเดิม มีกรอบตอนชี้ */
    /* ไม่มีลูกศร · กรอบติดลบเท่า padding ชื่อเรือจึงได้ความกว้างเท่าเดิม ไม่ถูกตัดเพิ่ม · ชี้แล้วขึ้นกรอบฟ้าบอกว่ากดได้ */
    .t2-bpk{display:inline-flex;align-items:center;max-width:calc(100% + 7px);min-width:0;background:transparent;border:1px solid transparent;border-radius:8px;padding:2px 3px 2px 2px;margin:-3px -4px -3px -3px;font:inherit;color:inherit;cursor:pointer;text-align:left}
    .t2-bpk>span{min-width:0}
    .t2-bpk:hover{border-color:#9DBCE3;background:#F1F6FD}
    .t2-bpk.add{width:24px;height:22px;margin:0;padding:0;justify-content:center;border:1px dashed #9DBCE3;color:#185FA5;font-size:15px;font-weight:700;line-height:1;white-space:nowrap}
    .t2-bpk.add:hover{border-style:solid;background:#EAF2FC}
    /* §boatNow · เรือที่เพิ่งกด ยังรอ server ตอบ */
    .t2-bpk.bsv,.bac-pk.bsv{opacity:.55;transition:opacity .15s}
    /* §bacPill · ช่องเรือในโหมด Boat */
    .bac{display:flex;align-items:center;gap:4px;min-width:0;flex:1 1 auto}
    .bac.wrap{flex-wrap:wrap}
    .bac-pk{display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;height:28px;padding:0 9px 0 3px;border:1px solid #D6E2F0;background:#fff;border-radius:999px;font:inherit;cursor:pointer;color:var(--ink,#1B2A55);overflow:hidden}
    .bac-pk:hover{border-color:#9DBCE3;background:#F1F6FD}
    .bac-pk .av{width:22px;height:22px;border-radius:50%;color:#fff;font-size:9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;font-family:'DM Mono',monospace;flex:none}
    .bac-pk .nm{font-size:12px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bac-pk.add{padding:0 10px;border:1px dashed #9DBCE3;color:#185FA5;background:#F7FAFE}
    .bac-pk.add .nm{font-size:11.5px;font-weight:700}
    .bac-pk.add:hover{border-style:solid;background:#EAF2FC}
    .bac-pk.pl{border-color:#E89A92;background:#FCEBEB;color:#A32D2D}
    .bac-pk.ch,.bac-pk.ch:hover{cursor:default;border-color:#D9CFF2;background:#F8F5FE}
    .bac-ic{flex:none;width:22px;height:22px;border-radius:50%;border:1px solid var(--border,#E4E1D9);background:#fff;color:#8a8a85;font-size:11px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;padding:0;font-family:inherit}
    .bac-ic:hover{border-color:#9DBCE3;color:#185FA5;background:#F1F6FD}
    .bac-ic.on{border-color:#C7B8E8;background:#F6F2FE;color:#5B289A}
    /* §together · ป้าย Together + popup ลอย · สีต่อบุคกิ้ง (--tgc) */
    .t2-tog{display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:800;line-height:1.5;color:#fff;background:var(--tgc,#7C3AED);border-radius:5px;padding:0 6px;margin-left:5px;white-space:nowrap;cursor:pointer;vertical-align:1px;flex:none;letter-spacing:.02em;box-shadow:0 1px 2px rgba(15,27,61,.18)}
    .t2-cul2>.t2-tog:first-child{margin-left:0}
    /* §togFloat · owner "Popup ลอยเหมือน รถกลับ" · ป้ายลอยคร่อมเส้นบนของช่องลูกค้า มุมซ้าย (มุมขวาเป็นที่ของป้าย 🔒 ล็อก)
       ช่องลูกค้าเป็น sticky อยู่แล้ว จึงเป็นกรอบอ้างอิงให้ position:absolute ได้ ไม่ต้องตั้ง relative (ตั้งแล้วการตรึงคอลัมน์จะหลุด) */
    .t2-mtbl tr.t2-row>td.t2-tgcell{overflow:visible!important}
    .t2-tog.fl{position:absolute;top:-8px;left:6px;z-index:7;margin:0;font-size:9.5px;line-height:15px;padding:0 7px;border-radius:8px;box-shadow:0 2px 5px rgba(15,27,61,.2)}
    .t2-tog.fl:hover{font-size:10.5px;line-height:18px;top:-10px;padding:0 9px;border-radius:9px;z-index:8;filter:none}
    .t2-tog:hover{filter:brightness(1.08)}
    #t2-tog-pop{position:fixed;z-index:9000;display:none;width:280px;max-width:calc(100vw - 16px);background:#fff;border-radius:10px;box-shadow:0 8px 24px rgba(15,27,61,.2),0 0 0 1px rgba(15,27,61,.08);border-top:3px solid var(--tgc,#7C3AED);font-size:11.5px;color:#0F1B3D;overflow:hidden}
    #t2-tog-pop .tg-h{display:flex;align-items:center;gap:7px;padding:6px 10px;background:color-mix(in srgb,var(--tgc) 7%,#fff)}
    #t2-tog-pop .tg-chip{flex:none;font-size:9.5px;font-weight:800;color:#fff;background:var(--tgc);border-radius:5px;padding:0 6px;line-height:16px}
    #t2-tog-pop .tg-hd{display:flex;align-items:baseline;gap:6px;min-width:0}
    #t2-tog-pop .tg-hd b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #t2-tog-pop .tg-hd i{flex:none;font-style:normal;font-size:11px;color:#5B6478}
    #t2-tog-pop .tg-li{display:grid;grid-template-columns:16px 22px minmax(0,1fr) auto 32px;align-items:center;gap:5px;height:28px;padding:0 6px 0 10px;border-top:1px solid #EEF0F3}
    #t2-tog-pop .tg-li.here{background:color-mix(in srgb,var(--tgc) 6%,#fff);box-shadow:inset 3px 0 0 var(--tgc)}
    #t2-tog-pop .tg-ic{font-size:13px;line-height:1}
    #t2-tog-pop .tg-n{font-weight:800;text-align:right}
    #t2-tog-pop .tg-nm{font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    #t2-tog-pop .tg-m{font-size:10.5px;color:#5B6478;white-space:nowrap;max-width:110px;overflow:hidden;text-overflow:ellipsis}
    #t2-tog-pop .tg-here{font-size:9.5px;font-weight:800;color:var(--tgc);text-align:center}
    #t2-tog-pop .tg-go{width:22px;height:20px;border:1px solid color-mix(in srgb,var(--tgc) 40%,#fff);background:#fff;color:var(--tgc);font:inherit;font-size:14px;font-weight:800;line-height:1;border-radius:6px;padding:0;cursor:pointer}
    #t2-tog-pop .tg-go:hover{background:color-mix(in srgb,var(--tgc) 12%,#fff)}
    #view-booking tr.t2-splfl>td{animation:t2SplFl 1.6s ease-out}
    @keyframes t2SplFl{0%,35%{background:#FFF1B8}100%{background:transparent}}
    .t2-dep{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;font-style:normal !important;border-left:4px solid var(--c);padding-left:12px !important}
    .t2-depnm{font-weight:800;font-size:13px;color:#1A2A33}
    .t2-depmt{font-size:11.5px;color:#6B7785;font-family:'DM Mono',monospace}
    .t2-depb{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;color:#1A2A33;background:#F1F4F7;border:1px solid #E1E6EC;border-radius:999px;padding:1px 9px}
    .t2-depb b{font:600 10.5px 'DM Mono',monospace;color:#6B7785}
    .t2-depno{font-size:11.5px;color:#8A8A82;font-style:italic}
    .t2-nxt b{font-weight:800;color:#5B7FA6}
    .t2-more{font-size:10px;border:1px solid var(--border);background:var(--bg);color:var(--ink-soft);border-radius:6px;padding:1px 7px;cursor:pointer;margin-left:5px;font-family:inherit}
    /* §tmBtn2 · ปุ่ม ตม. "ลอยมีเงา" ขนาดเล็ก · owner เลือกแบบ 1 แล้วขอเล็กลง */
    .t2-cul2 .t2-more.t2-tmgo{margin-left:0}
    .t2-more.t2-tmgo{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 7px 0 3px;border:0;border-radius:999px;background:#fff;font-size:10px;font-weight:800;white-space:nowrap;line-height:1;
      box-shadow:0 1px 2px rgba(20,35,63,.12),0 2px 6px rgba(20,35,63,.10);transition:box-shadow .15s,transform .15s}
    .t2-more.t2-tmgo:hover{box-shadow:0 2px 3px rgba(20,35,63,.14),0 6px 14px rgba(20,35,63,.16);transform:translateY(-1px)}
    .t2-more.t2-tmgo>span:first-child{font-size:8px;opacity:.55;margin-right:-1px}
    .t2-more.t2-tmgo .tmi{width:14px;height:14px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:8.5px;color:#fff;font-style:normal}
    .t2-more.t2-tmgo .tmc{font-family:'DM Mono',monospace;font-weight:500;font-size:10px;background:rgba(0,0,0,.06);border-radius:999px;padding:1px 6px;margin-left:1px}
    .t2-more.t2-tmgo[data-tm=zero]{color:#9B2C2C}.t2-more.t2-tmgo[data-tm=zero] .tmi{background:#C2410C}
    .t2-more.t2-tmgo[data-tm=miss]{color:#7A4A00}.t2-more.t2-tmgo[data-tm=miss] .tmi{background:#D97706}
    .t2-more.t2-tmgo[data-tm=ok]{color:#0F6E56}.t2-more.t2-tmgo[data-tm=ok] .tmi{background:#0F9B6E}
    /* §btFull2 (2026-11-26) · owner ดูผลรอบแรกแล้ว: "ต้องปรับดีไซน์ใหม่" (ป้ายยาวถูกตัด · ป้ายทริปต่อเนื่องกลายเป็นกล่องสูง · voucher ขึ้นสองบรรทัด)
       แถวเส้นทางระนอง (tr.t2-full) · ช่องลูกค้าเรียงเป็นชั้นคงที่: ชื่อเต็ม → [ปุ่ม ตม. x/y] [→ ทริปต่อเนื่อง บรรทัดเดียว] → แถบสถานะ 3 ช่อง ชื่อ EN · เลขบัตร · วันเกิด
       แถบสถานะ: เขียว ✓ = ครบทุกคน · แดง ✗N = ยังขาด N คน · ครบทั้งใบแล้วแถบนี้หายไป (ปุ่มขึ้น ✓ ครบ) · voucher บรรทัดเดียวไม่ตัด */
    .t2-row.t2-full .t2-vch{max-width:none;overflow:visible;text-overflow:clip;white-space:nowrap;font-size:.88em;letter-spacing:-.02em}   /* ย่อเล็กน้อยให้เลขเต็ม (เช่น LOV-0473026-1) อยู่ในช่องบรรทัดเดียว */
    .t2-row.t2-full .t2-lead{white-space:normal;max-width:none;overflow:visible;text-overflow:clip;display:inline;line-height:1.35}
    /* §btFull3 · บรรทัดสองของช่องลูกค้าอยู่แถวเดียว: [ปุ่ม ตม.] [เครื่องหมาย 6 ช่อง] [→ วัน] · ไม่ขึ้นบรรทัดใหม่ */
    .t2-row.t2-full .t2-cul2{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 7px;margin:4px 0 1px!important;max-width:none!important;overflow:visible!important}   /* wrap, not clip: the QR tag drops to its own line when the customer column is too narrow (new frontend 2026-11-28) */
    body.btc #view-booking tr.t2-row.t2-full>td.t2-cu .t2-cul2{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 7px;margin:4px 0 1px!important;max-width:none;overflow:visible}   /* มุมมอง Compact · ชนะกฎ inline-flex เดิม */
    .t2-row.t2-full .t2-nxt{max-width:none;margin-left:0;flex:none;overflow:visible}
    body.btc #view-booking tr.t2-row.t2-full>td.t2-cu .t2-cul2 .t2-nxt{flex:none;max-width:none;overflow:visible}
    .t2-tmmiss{display:inline-flex;align-items:center;gap:3px;flex:none}
    .t2-tmmiss:empty{display:none}
    .t2-tmmiss i{width:11px;height:11px;border-radius:3px;display:inline-block;box-sizing:border-box;cursor:help}
    .t2-tmmiss i:nth-child(3){margin-right:3px}
    .t2-tmmiss i.ok{background:#17A673}
    .t2-tmmiss i.no{background:#D8473C}
    .t2-tmmiss i.pt{background:linear-gradient(90deg,#E8A317 50%,transparent 50%);box-shadow:inset 0 0 0 1.5px #E8A317}
    .t2-tmmiss i.op{box-shadow:inset 0 0 0 1.5px #C3C9D4}
    /* §btNxVc (2026-11-26) · owner: ป้ายทริปต่อเนื่องโดนขอบช่องลูกค้าตัด (บรรทัดนั้นมี ตม. + 6 ช่อง + QR แล้ว) → "ไปตรง VC" · อยู่ใต้เลข VC ชี้/กดแล้วกล่องลอยเหมือนเดิม */
    .t2-vnx{margin-top:3px;line-height:1}
    .t2-vnx .t2-nxt{margin-left:0;max-width:none;overflow:visible;vertical-align:0}
    /* §tmQr · ป้าย QR (แถว + แถบโซน) · เลข VC ไฮไลต์ · ปุ่มในตารางกรอก */
    .t2-qr{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 5px;border-radius:5px;font:500 10px 'DM Mono',monospace;box-sizing:border-box;border:1px solid transparent;flex:none;white-space:nowrap;cursor:default}
    .t2-qr.ok{background:#E6F5EE;color:#0F6E56}
    .t2-qr.pt{background:#FDF3DC;color:#8A5A00}
    .t2-qr.no{border:1px dashed #B5BCC9;color:#5E6577}
    .t2-qrsum{margin-left:8px}
    .t2-row.t2-full .t2-vch.t2-vqr-ok{background:#E6F5EE;color:#0F6E56;font-weight:600;border-radius:5px;padding:2px 5px;margin-left:-5px}
    .t2-row.t2-full .t2-vch.t2-vqr-pt{background:#FDF3DC;color:#8A5A00;font-weight:600;border-radius:5px;padding:2px 5px;margin-left:-5px}
    .tm-qrb{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:26px;width:100%;min-width:0;box-sizing:border-box;border-radius:6px;font-size:11px;font-weight:700;font-family:inherit;cursor:pointer;border:1px dashed #B5BCC9;background:#fff;color:#5E6577;padding:0 4px;white-space:nowrap}
    .tm-qrb.on{border:1px solid #17A673;background:#E6F5EE;color:#0F6E56}
    .tm-qrb:disabled{cursor:default;opacity:.7}
    #bk-nxpop{display:none;position:fixed;z-index:9990;width:290px;max-width:calc(100vw - 16px);background:#fff;border:1px solid #E6E9EF;border-radius:12px;box-shadow:0 12px 34px rgba(20,35,63,.22);padding:10px 12px;font-size:12px;color:#14233F}
    #bk-nxpop h4{margin:0 0 6px;font-size:11px;letter-spacing:.04em;color:#5E6577;font-weight:700}
    #bk-nxpop .r{display:flex;align-items:center;gap:8px;padding:7px 0;border-top:1px solid #E6E9EF}
    #bk-nxpop .r b{font:500 11.5px 'DM Mono',monospace;min-width:44px}
    #bk-nxpop .r .t{flex:1;min-width:0;line-height:1.35}
    #bk-nxpop .r .t small{display:block;color:#5E6577;font:400 10.5px 'DM Mono',monospace}
    #bk-nxpop .go{font-size:10.5px;font-weight:700;color:#185FA5;white-space:nowrap;cursor:pointer}
    #bk-nxpop .go:hover{text-decoration:underline}
    #bk-nxpop .now{font-size:10px;font-weight:700;color:#5E6577;background:#F1F3F7;border-radius:4px;padding:1px 6px}
    .t2-more:hover{border-color:var(--coral);color:var(--coral)}
    .t2-zonetag{font-size:11px;font-weight:700;background:transparent;color:#2F4E77;border-radius:0;padding:0;white-space:nowrap}
    /* §zoneSlim · คอลัมน์ Zone แคบลงเหลือ 96 · ชื่อท่ายาว ("Grand Andaman Pier", "Visit Panwa Pier") ขึ้นสองบรรทัดแทนการตัด … */
    .t2-mtbl td .t2-zonetag{white-space:normal;line-height:1.25}
    .t2-zonepick{cursor:pointer;display:inline-block;max-width:100%;border-bottom:1px dashed transparent}
    .t2-zonepick:hover{border-bottom-color:#2F4E77}
    /* §t2Hdr · เลขห้องเป็นชิป · ตาจับได้ว่าเป็นค่าที่มีจริง ไม่ใช่ตัวเลขลอย ๆ ปนกับเวลา */
    .t2-room{font-weight:700;color:#1B2A55;background:transparent;border-radius:0;padding:0;display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:middle}   /* §btClip */
    .t2-sb{color:var(--ink-soft);display:inline-block;max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle}
    /* §sbkFit · ป้ายในช่อง Send back ตัดบรรทัดได้ แทนที่จะล้นแล้วโดนตัด · ชื่อโรงแรมยังตัดด้วย … (มี title) */
    .t2-mtbl td.t2-sbk{white-space:normal}
    .t2-mtbl td.t2-sbk .t2-sb{max-width:100%}
    .t2-mtbl td.t2-sbk .t2-rb{white-space:normal !important;display:inline-block;max-width:100%;box-sizing:border-box;line-height:1.3;margin-top:2px}
    /* §pickW · Special request มีข้อความจริงแค่ 131 ใบจาก 3,205 (4%) แต่กินที่ 196px ทุกตาราง
       บีบเหลือ 150px แล้วยกที่ให้ชื่อจุดรับที่ต้องอ่านทุกแถว
       ชดเชยด้วยการเพิ่มจาก 2 เป็น 3 บรรทัด — แคบลงแต่ยังเห็นข้อความเท่าเดิม
       แถวที่มีโน้ตจะสูงขึ้นบ้าง แต่มีแค่ 4% ของแถวทั้งหมด */
    .t2-req{max-width:118px;overflow:hidden;min-width:0}
    .t2-rbwrap{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px;max-width:112px}
    .t2-rb{font-size:10px;border-radius:5px;padding:2px 7px;font-weight:600;white-space:nowrap}
    /* Add-on cell: badges on top, action buttons (+ / upgrade) stacked below · smaller */
    .t2-addoncell{display:flex;flex-direction:column;gap:4px;max-width:118px;min-width:0;flex-wrap:wrap}
    .t2-addoncell-badges{display:flex;gap:3px;flex-wrap:wrap;min-width:0;max-width:100%}
    .t2-addoncell-badges:empty{display:none}
    /* §btClip · ชิปยาวกว่าคอลัมน์ (118px) ถูกตัดหายเงียบ · ต้องมีจุดไข่ปลา
       บอกว่ายังมีต่อ และมี title ให้เอาเมาส์ชี้ดูข้อความเต็มได้ */
    .t2-addoncell-badges .t2-rb{font-size:9px;padding:1px 6px;max-width:100%;overflow:hidden;text-overflow:ellipsis}
    .t2-addoncell-acts{display:flex;gap:4px}
    .t2-addbtn{font-size:10px;line-height:1;background:#fff;border:1px dashed var(--border);border-radius:5px;padding:2px 6px;cursor:pointer}
    .t2-addbtn-up{color:#534AB7;border-color:#B8B2E8}
    /* Not-yet-assigned booking (after van grouping started) — amber frame, floats to top */
    /* unassigned cue · amber FRAME (กรอบคลุม) · NO fill override → the row shows its boat tint (inline _boatRowStyle) instead */
    /* §unBlock · การ์ดแดงมุมโค้ง · ใช้ทั้ง Classic และ Compact (body.btc) */
    .t2-mtbl tr.t2-unsp td{padding:0!important;height:16px;border:0!important;background:#fff!important;box-shadow:none!important}
    .t2-mtbl tr.t2-unhd td{background:#FFE1DA!important;box-shadow:inset 6px 0 0 #D92D20!important;border:1.5px solid #F08A7E!important;border-bottom:1px solid #F3C9C2!important;border-radius:12px 12px 0 0;padding:8px 14px 8px 16px!important;white-space:nowrap}
    .t2-mtbl tr.t2-unhd .t{font-weight:800;font-size:13px;color:#9A1B12;margin-right:8px}
    .t2-mtbl tr.t2-unhd .n{display:inline-block;background:#fff;color:#9A1B12;border:1.5px solid #F08A7E;border-radius:999px;padding:1px 9px;font-family:'DM Mono',monospace;font-size:11.5px;font-weight:700;margin-right:8px}
    .t2-mtbl tr.t2-unhd .m{font-size:12px;font-weight:600;color:#9A1B12}
    .t2-mtbl tr.t2-unhd .h{font-size:11.5px;font-weight:700;color:#9A1B12;margin-left:10px}
    .t2-mtbl tr.t2-unhd .b{margin-left:10px;background:#D92D20;color:#fff;border:0;border-radius:999px;padding:4px 12px;font:800 11.5px inherit;font-family:inherit;cursor:pointer;box-shadow:0 2px 6px rgba(217,45,32,.35)}
    /* §agOnlineBig · การ์ดฟ้า "Agent จองเอง (Online)" · หน้าตาเดียวกับการ์ดแดง ยังไม่จัดรถ */
    .t2-mtbl tr.t2-onhd td{background:#D6F3FA!important;box-shadow:inset 6px 0 0 #0098BA!important;border:1.5px solid #6CCDE3!important;border-bottom:1px solid #A9E2EF!important;border-radius:12px 12px 0 0;padding:8px 14px 8px 16px!important;white-space:nowrap}
    .t2-mtbl tr.t2-onhd .t{font-weight:800;font-size:13px;color:#005E75;margin-right:8px}
    .t2-mtbl tr.t2-onhd .n{display:inline-block;background:#fff;color:#005E75;border:1.5px solid #6CCDE3;border-radius:999px;padding:1px 9px;font-family:'DM Mono',monospace;font-size:11.5px;font-weight:700;margin-right:8px}
    .t2-mtbl tr.t2-onhd .m{font-size:12px;font-weight:600;color:#005E75}
    .t2-mtbl tr.t2-onhd .b{margin-left:10px;background:#0098BA;color:#fff;border:0;border-radius:999px;padding:4px 12px;font-weight:800;font-size:11.5px;font-family:inherit;cursor:pointer;box-shadow:0 2px 6px rgba(0,152,186,.35)}
    .t2-mtbl tr.t2-onrow.t2-row>td{background:#EDFAFD!important;border-top:1px dashed #6CCDE3;border-bottom:1px dashed #6CCDE3}
    .t2-mtbl tr.t2-onrow.t2-row>td:first-child{border-left:1.5px solid #6CCDE3;box-shadow:inset 6px 0 0 #0098BA}
    .t2-mtbl tr.t2-onrow.t2-row>td:last-child{border-right:1.5px solid #6CCDE3}
    .t2-mtbl tr.t2-onrow.t2-on-last>td{border-bottom:1.5px solid #6CCDE3}
    .t2-mtbl tr.t2-onrow.t2-on-last>td:first-child{border-bottom-left-radius:12px}
    .t2-mtbl tr.t2-onrow.t2-on-last>td:last-child{border-bottom-right-radius:12px}
    .t2-pnrow .pnonl-tag{display:inline-block;margin-left:6px;background:#0098BA;color:#fff;font-size:10.5px;font-weight:800;border-radius:5px;padding:1px 7px;white-space:nowrap;vertical-align:middle}
    body.btc .t2-mtbl tr.t2-onhd td{padding:6px 12px 6px 14px!important}
    body.btc .t2-mtbl tr.t2-onhd .t{font-size:12px} body.btc .t2-mtbl tr.t2-onhd .m{display:none}
    .t2-mtbl tr.t2-unassigned td{background:#FFF1EC!important;border-top:1px dashed #F08A7E;border-bottom:1px dashed #F08A7E}
    .t2-mtbl tr.t2-unassigned td:first-child{border-left:1.5px solid #F08A7E;box-shadow:inset 6px 0 0 #D92D20}
    .t2-mtbl tr.t2-unassigned td:last-child{border-right:1.5px solid #F08A7E}
    .t2-mtbl tr.t2-unassigned.t2-un-last td{border-bottom:1.5px solid #F08A7E}
    .t2-mtbl tr.t2-unassigned.t2-un-last td:first-child{border-bottom-left-radius:12px}
    .t2-mtbl tr.t2-unassigned.t2-un-last td:last-child{border-bottom-right-radius:12px}
    .t2-unvan{display:flex;align-items:center;gap:5px;margin-top:4px}
    .t2-unvan .nv{display:inline-flex;align-items:center;background:#FFD6CF;color:#9A1B12;border:1.5px dashed #F08A7E;border-radius:8px;padding:2px 8px;font-size:11px;font-weight:800;white-space:nowrap}
    .t2-unvan .pk{background:#D92D20;color:#fff;border:0;border-radius:6px;padding:3px 8px;font:800 10.5px inherit;font-family:inherit;cursor:pointer;box-shadow:0 2px 6px rgba(217,45,32,.35);white-space:nowrap}
    body.btc .t2-mtbl tr.t2-unhd td{padding:6px 12px 6px 14px!important}
    body.btc .t2-mtbl tr.t2-unhd .t{font-size:12px} body.btc .t2-mtbl tr.t2-unhd .m{display:none}
    body.btc .t2-mtbl tr.t2-unsp td{height:14px}
    /* group with no van picked yet · ONE big red box around the whole group (header top + sides on every row + bottom on the last row only · no internal lines) */
    .t2-mtbl tr.t2-novan td:first-child{border-left:2px solid #E05B5B}
    .t2-mtbl tr.t2-novan td:last-child{border-right:2px solid #E05B5B}
    .t2-mtbl tr.t2-novan-last td{border-bottom:2px solid #E05B5B}
    /* §novanRed · outside Van mode only the pill is red (owner: "เอาขึ้นแค่ตรงนี้ดีกว่า") · no frame, no tinted row */
    .t2-nvpill{display:inline-flex;align-items:center;gap:7px;background:#D92D20;color:#fff;border-radius:999px;padding:4px 13px 4px 5px;font-size:12px;font-weight:800;white-space:nowrap}
    .t2-nvpill .n{width:19px;height:19px;border-radius:50%;background:rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;font-size:10px;font-family:'DM Mono',monospace}
    /* ══ §btVCell2 · บีบช่องจัดการกลุ่มรถให้แคบที่สุดเท่าที่ยังกดได้ ═══════════
       และในโหมดจัดรถไม่ต้องกางดูชื่อผู้โดยสารคนอื่น · คนจัดรถดูชื่อหัวใบกับ
       จำนวนคนพอ · ตัดปุ่มกางออก ช่องชื่อเหลือบรรทัดเดียว แถวเตี้ยลงอีก        */
    .t2-mtbl th.t2-gwrap,.t2-mtbl td.t2-gwrap{width:184px;max-width:184px}
    .t2-mtbl.t2-van .t2-more,.t2-mtbl.t2-van .t2-leadonly{display:none}
    .t2-mtbl.t2-van td.t2-cu{max-width:186px;width:186px}
    /* §btLkHit · แถวที่ดึงที่นั่งจากล็อคที่กำลังเลือก · ใช้ภาษาเดียวกับแถวที่ถูกติดธงอยู่แล้ว
       (กรอบรอบแถว ไม่ทาสีทับ) เพื่อไม่กลบสีเรือ/กรุ๊ปที่แถวมีอยู่ */
    .t2-mtbl tr.t2-lkhit>td{border-top:2px solid #C0392B;border-bottom:2px solid #C0392B}
    .t2-mtbl tr.t2-lkhit>td:first-child{border-left:2px solid #C0392B}
    .t2-mtbl tr.t2-lkhit>td:last-child{border-right:2px solid #C0392B}
    /* §SPECIAL REQUEST · เดิม nowrap + max-width 230px → โน้ตยาวๆ ("Extra Person NT1300 Paid 13.07.26")
       ดันคอลัมน์นี้กว้างจนคอลัมน์อื่นถูกบีบ · ตอนนี้ตัดเป็น 2 บรรทัดแล้วใส่ … (ตัวเต็มอยู่ใน tooltip) */
    .t2-allerg,.t2-note{font-size:11px;line-height:1.35;max-width:112px;white-space:normal;overflow-wrap:break-word;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}   /* §pickW */
    .t2-allerg{color:#A32D2D}
    .t2-note{color:var(--ink-soft);margin-top:2px}
    .t2-pay{font-size:10px;background:#e7f0fb;color:#1d5fa5;border-radius:6px;padding:2px 8px;white-space:nowrap}
    .t2-paxrow td{background:#f6f7f9;padding:9px 10px 9px 40px}
    .t2-paxttl{font-size:10px;color:var(--ink-faint);text-transform:uppercase;letter-spacing:.04em;margin-bottom:5px}
    .t2-paxlist{display:flex;gap:16px;flex-wrap:wrap;font-size:12px}
    .t2-natl{font-size:10px;background:#E6F1FB;color:#185FA5;border-radius:5px;padding:1px 6px}

    /* ══ §btHead · หัวหน้า By-trip ══════════════════════════════════════════
       เดิมตรึงทั้งก้อนเหมือนหน้าท่า (position:sticky) · ทั้งมือถือและเดสก์ท็อปเปลี่ยนใจ
       ไม่เอาแบบตรึงแล้ว (เดิมกินพื้นที่ตลอด ดันตารางให้เหลือที่น้อย) ให้หัวเลื่อนหายไปพร้อมหน้า
       เหมือนเนื้อหาปกติทั้งสองขนาดจอ */
    /* §btPin (2026-09-15) · §btHead เปลี่ยนเป็น static ทั้งสองขนาดจอ
       เอาการตรึงกลับมาเฉพาะจอกว้าง ตามที่เจ้าของงานสั่ง "ตรึงอันนี้ไว้ไม่ต้องขยับ"
       ค่าตั้งต้นยังเป็น static เพื่อให้มือถือไม่โดน */
    .bt-pkh{position:static;background:var(--btband,#E9E7E3);
      padding:6px 6px 4px;margin-bottom:0}
    /* ══ §btPin · ตรึงแถบแท็บกับก้อนหัวไว้ ไม่ให้เลื่อนหาย ════════════════
       ซ้อนสองชั้น · แถบแท็บติดขอบบนสุด · ก้อนหัวติดใต้แถบแท็บพอดี
       ความสูงแถบแท็บอ่านจาก --t2-pkh-top ที่วัดตอนวาดทุกครั้ง
       ⚠ จอกว้างเท่านั้น · ก้อนหัวสูง ~483px ถ้าตรึงบนมือถือจะบังจนไม่เหลือที่อ่าน
         (บทเรียนเดียวกับ §mobUnstick · t_mobile จะฟ้องทันทีถ้าเผลอเอาไปใช้จอแคบ)
       ⚠ สองชั้นนี้ต้องพื้นทึบ ไม่งั้นเนื้อหาที่เลื่อนอยู่ข้างหลังทะลุขึ้นมา
         แถบแท็บใช้สีพื้นของ .view · ก้อนหัวมีสีของตัวเองอยู่แล้ว
       ⚠ ไม่แตะ .t2-wrap · การเลื่อนหน้าที่แก้ไว้ใน §btWheel ยังทำงานเหมือนเดิม */
    @media (min-width:821px){
      /* ตรึงที่ .bkv2-topcard ไม่ใช่ .bkv2-topbar2 · sticky เดินทางได้แค่ในกรอบของพ่อ
         และพ่อของ topbar2 สูง 45px เท่ากับตัวมันเองพอดี จึงไม่มีที่ให้ติดเลย
         ตัว topcard มีพ่อสูง 2,284px ติดได้จริง */
      /* ⚠ พื้นต้องใส่ !important · 02-skins.css:46 เขียน
         "#view-booking .bkv2-topcard{...background:transparent!important...}"
         !important ชนะทุก specificity ถ้าอีกฝั่งไม่ใส่บ้าง
         อาการเวลาลืม: position กับ z-index ติด (ไม่มี !important) แต่พื้นโปร่ง
         แถวตารางที่เลื่อนอยู่ข้างหลังจึงทะลุขึ้นมาบนแถบแท็บ — ดูเหมือนตรึงไม่ติด
         ทั้งที่ตรึงแล้ว · พอใส่ !important ทั้งคู่ ตัวที่ specificity สูงกว่าชนะ
         (#view-booking.bt-pinok .bkv2-topcard สูงกว่า #view-booking .bkv2-topcard) */
      #view-booking.bt-pinok .bkv2-topcard{position:sticky;top:0;z-index:70;
        background:#F6F7F9 !important;padding-top:6px;padding-bottom:6px}
      #view-booking.bt-pinok .bt-pkh{position:sticky;top:var(--t2-pkh-top,46px);z-index:60}
      /* ══ §btColHd · หัวคอลัมน์ตาราง (VOUCHER/AGENCY/AD/CHD…) ตรึงด้วย ════════
         กฎ th{position:sticky;top:0} มีอยู่ในโค้ดแล้วและไม่มีใครลบ
         แต่ไม่เคยทำงาน เพราะ sticky เกาะกับ "ตัวเลื่อนที่ใกล้ที่สุด" ซึ่งคือ .t2-wrap
         และ .t2-wrap ไม่เคยเลื่อนแนวตั้ง (สูงเท่าเนื้อหา) sticky จึงไม่เคยถูกกระตุ้น
         วัดจริงที่ 1440x900 เลื่อนลง 900: ของที่ตรึงจบที่ y=529 แต่ thead อยู่ที่ y=-249
         คือหลุดพ้นจอไปแล้ว · ผู้ใช้เห็นเป็น "หัวบีบกันแล้วหายไป"
         → ให้กล่องตารางสูงเท่าที่เหลือจากของที่ตรึง แล้วเลื่อนในตัวเอง
           หัวคอลัมน์จึงตรึงอยู่ที่ขอบบนของกล่องได้จริง
         ผลพลอยได้: เหลือตัวเลื่อนชั้นเดียว (ของเดิมหน้าเลื่อน + หัวตรึง = สองความรู้สึก)
         ⚠ เฉพาะตอน bt-pinok · จอที่ไม่ตรึงยังเลื่อนทั้งหน้าเป็นชิ้นเดียวเหมือนเดิม
         ⚠ หัวคอลัมน์ต้องพื้นทึบ · ของเดิมเป็น #EDF0F5 อยู่แล้ว ไม่ต้องแตะ */
      #view-booking.bt-pinok .t2-wrap{max-height:var(--t2-wrap-max,60vh);overflow:auto}
      #view-booking.bt-pinok .t2-wrap table thead th{position:sticky;top:0;z-index:40}
      /* ══ §btFill · ที่ว่างใต้ตารางที่ไม่มีใครใช้ ═══════════════════════════
         วัดจริงที่ 1512x950 ก่อนแก้: ขอบล่างตารางอยู่ที่ 863 จอสูง 950
         = เหลือช่องว่าง 87px ใต้ตารางทั้งที่ยังมีแถวให้แสดงอีก
         ที่มา · .view{padding-bottom:64px} (01-base.css) + ระยะเผื่อ 14 ใน ctBtPinFit
         64px นั้นมีไว้กันหน้าจบชิดขอบตอนเลื่อนทั้งหน้า
         แต่ตอนตรึง กล่องตารางเลื่อนในตัวเองอยู่แล้ว หน้าไม่เลื่อน จึงไม่ต้องเผื่อ
         ซ้ำร้าย ctBtPinFit หัก scrollHeight ที่เกินออกจากกล่องอีกต่อ
         = 64px นั้นถูกหักจากความสูงตารางตรง ๆ กลายเป็นช่องว่างเปล่า
         ⚠ อยู่ในกรอบ min-width:821px เท่านั้น · จอแคบไม่ตรึงและยังต้องการที่หายใจ

         .t2-wrap เดิมมี padding-bottom:40 อยู่ข้างในกล่องเลื่อน
         ไม่กินความสูงกล่อง แต่เป็นช่องว่างค้างท้ายลิสต์ตอนเลื่อนสุด · เหลือ 12 พอ */
      #view-booking.bt-pinok{padding-bottom:0}
      #view-booking.bt-pinok .t2-wrap{padding-bottom:12px}
      /* ตัวสุดท้ายที่ยังกินอยู่คือ .main{padding-bottom:22px} ซึ่งอยู่นอก #view-booking
         ctBtPinFit หัก scrollHeight ที่เกินออกเหมือนกัน 22px นั้นจึงกลายเป็นช่องว่างอีก
         เหลือ 10 = เท่ากับระยะที่ sidebar เว้นจากขอบล่าง (bottom:10px)
         ขอบล่างของตารางจึงไปจบที่เดียวกับขอบล่างของ sidebar พอดี
         :has() ใช้อยู่แล้วในไฟล์นี้ (.main:has(#view-trippl.active)) ไม่ใช่ของใหม่ */
      .main:has(#view-booking.bt-pinok){padding-bottom:10px}
    }
    .bt-hdtop{position:relative;display:flex;align-items:center;gap:13px;padding:0 8px 7px}
    .bt-arw{width:27px;height:27px;flex:none;border:1px solid rgba(0,0,0,.13);background:#fff;border-radius:9px;
      display:flex;align-items:center;justify-content:center;color:#7d7a74;font-size:14px;cursor:pointer;font-family:inherit;line-height:1}
    /* §btNav · แถวหัวเป็น flex · ทุกชิ้นที่กว้างไม่คงที่ ดันปุ่ม › ให้ขยับตาม
       วัดแล้วปุ่ม › แกว่งได้ถึง 33px ระหว่างวัน · กดเลื่อนวันรัว ๆ แล้วปุ่มหนีมือ
       ต้นเหตุมีสามชิ้น ตรึงความกว้างทั้งสาม:
         เลขวัน   1 หลัก 21px / 2 หลัก 43px
         ชื่อวัน+เดือน  Wednesday/SEPTEMBER 2026 ยาวกว่า Thursday/DECEMBER 2026 อยู่ 6px
         ปุ่ม today  TODAY 67px / Go to today 100px */
    .bt-dnum{font-size:32px;font-weight:800;letter-spacing:-1px;line-height:1;font-family:'DM Mono',monospace;
      display:inline-block;min-width:43px;text-align:center;flex:none}
    .bt-dgrp{display:inline-block;min-width:118px;flex:none}
    .bt-dwk{display:block;font-size:15px;font-weight:800;line-height:1.05}
    .bt-dmo{position:relative;display:block;font-size:9px;font-weight:800;letter-spacing:.13em;
      color:#8d8880;text-transform:uppercase;cursor:pointer}
    .bt-dmo input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
    .bt-today{background:#15201a;color:#fff;border:none;border-radius:999px;padding:5px 13px;
      font-size:11px;font-weight:700;font-family:inherit;flex:none;
      min-width:100px;text-align:center;box-sizing:border-box}
    .bt-today.gh{background:#fff;color:#5b5b55;border:1px solid rgba(0,0,0,.13);cursor:pointer}
    /* กลางจริง · margin:auto จะกลางแค่ "ที่ว่างที่เหลือ" ฝั่งซ้ายยาวกว่าเลยเบี้ยวไปขวา ~110px */
    .bt-brand{position:absolute;left:50%;transform:translateX(-50%);font-size:20px;font-weight:800;
      letter-spacing:.46em;padding-left:.46em;color:#1F2124;white-space:nowrap;pointer-events:none;
      max-width:44%;overflow:hidden;text-overflow:ellipsis}
    /* §mobBrandDup · จอแคบ .bt-hdtop ไม่มีที่พอให้ตัวหนังสือนี้ (กว้าง 44% ของแถวที่ล้นอยู่แล้ว)
       ตัวอักษรเลยไปทับ/แทรกกับ "Monday" ข้าง ๆ อ่านไม่ออก · มือถือมีแถบแบรนด์ลอยบนจอแยกอยู่แล้ว
       (body::before ใน la-mobile skin) → ซ่อนอันนี้ทิ้งไปเลยบนจอแคบ กันซ้ำ/กันทับ */
    @media (max-width:820px){ .bt-brand{display:none} }
    .bt-hgrid{display:grid;grid-template-columns:minmax(0,1.28fr) minmax(0,0.92fr) minmax(0,1.9fr);
      gap:9px;padding:0 8px;align-items:stretch}
    /* §cityTourView · Transfer/City Tour never has a boat to assign · drop the middle column
       instead of leaving an empty "no trip running" box */
    .bt-hgrid.bt-hgrid-noboat{grid-template-columns:minmax(0,1.28fr) minmax(0,1.9fr)}
    .bt-hgrid.bt-hgrid-noboat>div:nth-child(2){display:none}
    .bt-hgrid>div{display:flex;flex-direction:column;gap:9px;min-width:0}
    .bt-hgrid>div>.bt-c{flex:1 1 auto;display:flex;flex-direction:column}
    .bt-hgrid>div>.bt-c>.bt-pgbody,.bt-hgrid>div>.bt-c>.bt-blist,.bt-hgrid>div>.bt-c>.bt-tgl{flex:1 1 auto}
    /* §btEven (2026-11-10) · ขอบล่างของการ์ดหัว By trip เท่ากันทุกวัน */
    .bt-hgrid>div>.bt-c>.bt-pgbody{flex:1 1 214px;height:214px;max-height:none}
    @media (min-width:1741px){
      .bt-hgrid>.bt-col3 .bt-lockc>.bt-lkl,.bt-hgrid>.bt-col3 .bt-notice>.bt-ncb,
      .bt-hgrid>div>.bt-c.bt-boat>.bt-blist,.bt-hgrid>div>.bt-c.bt-boat>.bt-tgl{flex:1 1 0;height:0;min-height:0;max-height:none;overflow:auto}
    }
    /* จอแคบ · 3 กรอบเรียงกันแล้วการ์ดโหมดถูกบีบจนชื่อขาด · ยกกรอบขวาลงมาเต็มแถวแทน
       ความสูงหัวที่เปลี่ยนไปไม่เป็นไร เพราะชั้นที่ตรึงวัดจากของจริงหลัง render */
    @media (max-width:1740px){
      .bt-hgrid{grid-template-columns:minmax(0,1.18fr) minmax(0,1fr)}
      .bt-hgrid>div:nth-child(3){grid-column:1 / -1}
      .bt-col3{flex-direction:row;align-items:stretch}
      .bt-col3>.bt-pair{flex:1 1 46%}
      .bt-col3>.bt-pair2{flex:1 1 54%}
    }
    @media (max-width:1150px){
      .bt-hgrid{grid-template-columns:minmax(0,1fr)}
      .bt-hgrid>div:nth-child(3){grid-column:auto}
      .bt-col3{flex-direction:column}
      .bt-pair,.bt-pair2{grid-template-columns:minmax(0,1fr)}
    }
    .bt-c{background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:12px;overflow:hidden}
    /* §btTune · หัวการ์ดเคยดำเหมือนกันหมดสี่ใบ ตาต้องอ่านคำถึงจะรู้ว่ากรอบไหนเรื่องอะไร
       ให้สีประจำเรื่องไปเลย · ฟ้า=โปรแกรม แดง=เรือ ส้มแดง=ล็อคที่นั่ง ม่วง=Notice */
    .bt-ct{font-size:10px;font-weight:800;letter-spacing:.07em;color:#1F2124;text-transform:uppercase;
      padding:7px 11px 5px;display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .bt-prog>.bt-ct,.bt-prog>.bt-ct .big{color:#12518F}
    .bt-boat>.bt-ct{color:#A32D2D}
    .bt-lockc>.bt-ct{color:#9A3B21}
    .bt-notice>.bt-ct{color:#5B289A}
    .bt-ct .big{font-size:13.5px;font-weight:800;letter-spacing:0;text-transform:none}
    .bt-ct .sp{margin-left:auto}
    .bt-cnt{background:#EFEBE7;color:#403833;border-radius:999px;padding:2px 9px;font-size:10.5px;font-weight:800;letter-spacing:0}
    .bt-cnt.over{background:#FBEAE7;color:#A32D2D}
    /* §btBoatGo · ปุ่มลัดไป Boat Operation / Boat Status */
    .bt-bgo{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 9px;border-radius:11px;border:1px solid #CFD6E2;background:#fff;color:#000F4C;
      font-size:10.5px;font-weight:700;font-family:inherit;letter-spacing:0;text-transform:none;white-space:nowrap;cursor:pointer;transition:background .12s,color .12s,border-color .12s}
    .bt-bgo:hover{background:#00BCDF;border-color:#00BCDF;color:#fff}
    /* การ์ดแคบและมีปุ่ม รอบ | เรือ อยู่ด้วย · เหลือแต่ไอคอน จะได้อยู่บรรทัดเดียว */
    .bt-boat>.bt-ct{container-type:inline-size}
    @container (max-width:440px){ .bt-ct:has(>.btbv-tg)>.bt-bgo{width:24px;padding:0;justify-content:center} .bt-ct:has(>.btbv-tg)>.bt-bgo>span,.bt-ct:has(>.btbv-tg) .bt-cntt{display:none} }
    @container (max-width:370px){ .bt-boat>.bt-ct:not(:has(>.btbv-tg))>.bt-bgo{padding:0 7px} .bt-boat>.bt-ct:not(:has(>.btbv-tg))>.bt-bgo>svg{display:none}
      .bt-boat>.bt-ct>.bt-bgo+.bt-bgo{margin-left:-2px} .bt-boat>.bt-ct>.btbv-tg{margin-left:0} .bt-boat>.bt-ct>.btbv-tg button{padding:2px 7px} .bt-boat>.bt-ct>.bt-cnt{padding:2px 6px} }
    /* §btTune · พอชิปท่ามาอยู่แถวเดียวกัน ยอดรวมวันตกบรรทัด · .sp เดิมกินที่ว่าง
       ไปแล้วบรรทัดล่างจึงชิดซ้าย · ให้ยอดรวมดันตัวเองไปขวาไม่ว่าจะอยู่บรรทัดไหน */
    .bt-daytot{margin-left:auto;font-size:10.5px;color:#6b6660;font-weight:600;letter-spacing:0;text-transform:none;text-align:right;line-height:1.25}
    .bt-daytot b{font-family:'DM Mono',monospace;font-size:12.5px;font-weight:800;color:#3a3a36}
    .bt-daytot i{display:block;font-style:normal;font-family:'DM Mono',monospace;font-size:9.5px;color:#a3a099;font-weight:600}
    /* โปรแกรมวันนี้ */
    .bt-seg{display:inline-flex;border:1px solid #E0DBD5;border-radius:999px;overflow:hidden;background:#fff}
    .bt-seg-b{font-size:10px;font-weight:700;padding:3px 8px;color:#5b6472;background:transparent;border:none;cursor:pointer;font-family:inherit;letter-spacing:0;text-transform:none}
    .bt-seg-b.on{background:#22262e;color:#fff}
    /* §btClrSlot · Clear on top of the routes pill · the pill keeps its width so nothing moves */
    .bt-cntw{position:relative;display:inline-flex}
    .bt-cntw>.bt-clear{position:absolute;inset:0;width:100%;padding:0;text-align:center}
    .bt-cntw:has(>.bt-clear)>.bt-cnt{visibility:hidden}
    .bt-clear{font-size:9.5px;font-weight:700;color:#A32D2D;background:#fff;letter-spacing:0;text-transform:none;
      border:1px solid #E6C9C3;border-radius:6px;padding:3px 7px;cursor:pointer;font-family:inherit}
    /* §btFix · ต่อไปทริปจะเยอะขึ้น · ถ้าปล่อยให้การ์ดยืดตามจำนวนทริป หัวจะสูงขึ้น
       เรื่อย ๆ แล้วกินพื้นที่ตารางไปหมด (แถมชั้นที่ตรึงต้องคำนวณใหม่ทุกครั้ง)
       ล็อกความสูงไว้ที่ราว 6 บรรทัด เกินนั้นไถในการ์ดเอง */
    /* §btTune · เว้นก้นกล่อง · ของเดิมแถวสุดท้ายชนขอบล่างพอดี ดูเหมือนโดนตัด */
    .bt-pgbody{padding-bottom:10px;overflow:auto;min-height:0;max-height:214px;scroll-padding-bottom:12px}
    .bt-tgl{max-height:196px}
    .bt-blist{max-height:196px;overflow:auto}
    .bt-pgf{display:flex;align-items:center;gap:8px;padding:5px 10px;border-radius:8px;margin:0 8px 3px;
      box-shadow:inset 4px 0 0 var(--e);cursor:pointer}
    .bt-pgf.on{box-shadow:inset 4px 0 0 var(--e),0 0 0 1.5px var(--e)}
    .bt-pgf .ar{color:#a6a29b;font-size:10px}
    .bt-pgf .dot{width:9px;height:9px;border-radius:50%;background:var(--e);flex:none}
    .bt-pgf .nm{min-width:0;font-size:12.5px;font-weight:800;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-pgf .n{font-family:'DM Mono',monospace;font-size:12.5px;font-weight:700;color:#4a4a45}
    /* §btLost3 · ป้าย −n ที่หัวโปรแกรม/ยอดวันเอาออกแล้ว (owner: เบียดชื่อ) · ดูที่แถว variant แทน */
    .bt-pgf .sp{margin-left:auto;display:flex;gap:6px}
    /* §famSum · ผลรวมของทุก variant บนแถวหัวโปรแกรม */
    .bt-pgf .bt-fsum{margin-left:auto;display:inline-flex;align-items:center;gap:7px;font-size:11.5px;color:#5B6275;white-space:nowrap}
    .bt-pgf .bt-fsum+.sp{margin-left:10px}
    .bt-pgf .bt-fsum .lk{font-weight:700;color:#6D28D9}
    .bt-pgf .bt-fsum .tt b{font-family:'DM Mono',monospace;font-weight:800;color:#0F1B3D}
    .bt-pgf .bt-fsum .tt{font-family:'DM Mono',monospace}
    .bt-tag{border-radius:6px;padding:1px 7px;font-size:9.5px;font-weight:700;white-space:nowrap}
    .bt-tag.run{background:#E6F5EC;color:#0F6E56}
    .bt-tag.no{background:#FBEDEA;color:#A32D2D}
    .bt-pgv{display:flex;align-items:center;gap:7px;padding:3px 10px 3px 24px;font-size:11px;color:#5b6472;
      margin:0 8px;white-space:nowrap;cursor:pointer;border-radius:7px}
    .bt-pgv:hover{background:#FAF8F5}
    .bt-pgv.on{background:#EFEAFB;box-shadow:inset 3px 0 0 #5B289A}
    .bt-pgv.off{opacity:.6;cursor:default}
    .bt-pgv .vn{flex:none;font-weight:700;color:#3a3a36}
    .bt-pgv .sp{margin-left:auto;display:flex;align-items:center;gap:6px;flex:none}
    .bt-seat{font-family:'DM Mono',monospace;font-size:11px;color:#8a8a82}
    .bt-seat b{color:#3a3a36;font-weight:800}
    .bt-lk{font-size:10px;font-weight:700;color:#8A5B00;background:#FBF0DA;border-radius:6px;padding:1px 6px}
    .bt-free{font-size:10px;font-weight:800;border-radius:6px;padding:1px 7px;white-space:nowrap}
    .bt-free.ok{background:#DCF4E8;color:#0C6B47}
    .bt-free.low{background:#FAEEDA;color:#854F0B}
    .bt-free.full{background:#FCEBEB;color:#A32D2D}
    .bt-free.none{background:#F1EFE8;color:#a3a099}
    .bt-cxl{font-size:10px;font-weight:800;border-radius:6px;padding:1px 7px;white-space:nowrap;background:#A32D2D;color:#fff;font-family:'DM Mono',monospace;margin-right:4px;cursor:help}   /* §btLost3 */
    .bt-none{padding:22px 14px;text-align:center;font-size:12px;color:#a8a49c}
    .bt-none2{display:block;padding:14px;text-align:center;font-size:11.5px;color:#a8a49c}
    /* เรือ */
    .bt-boat{border-left:4px solid var(--c)}
    .bt-boat .bt-ct{padding-bottom:2px}
    .bt-bnm{font-size:12.5px;font-weight:800;padding:2px 12px 6px;line-height:1.3}
    .bt-bnm span{display:block;font-size:10.5px;font-weight:600;color:#9b9088}
    .bt-avrow{display:flex;align-items:stretch;gap:0;padding:2px 8px 9px}
    .bt-av{flex:1;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0}
    .bt-av .k{font-size:9.5px;color:#9b9088;font-weight:600;white-space:nowrap}
    .bt-av .v{font-family:'DM Mono',monospace;font-size:20px;font-weight:800;line-height:1.05;color:#3a3a36}
    .bt-av .v.dim{color:#b6b1a8}
    .bt-av .v.low{color:#854F0B}
    .bt-av .v.full{color:#A32D2D}
    .bt-av .v.lk{color:#A32D2D}
    .bt-avs{width:1px;background:#EFEBE5;margin:2px 0}
    .bt-blist{display:flex;flex-direction:column;gap:5px;padding:0 10px 10px}
    .bt-brow{display:flex;align-items:center;gap:8px;border:1.5px solid #E4E1DA;border-radius:10px;padding:5px 9px;background:#fff}
    .bt-brow.over{border-color:#F0BDB4;background:#FDF4F2}
    .bt-brow .d{width:10px;height:10px;border-radius:50%;flex:none}
    .bt-brow .nm{font-size:12.5px;font-weight:800;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    /* §btBd · แยก AD/CHD/INF/FOC · เล็ก จาง ไม่แสดงตัวที่เป็น 0 */
    .bt-bd{display:inline-flex;align-items:baseline;gap:7px;flex:none;white-space:nowrap;font-family:'DM Mono',monospace;font-size:10.5px;font-weight:500;color:#A2A8B4;line-height:1}
    .bt-bd b{font-weight:700;color:#4A5263;margin-right:1px}
    .bt-bd .foc b{color:#A32D2D}
    .bt-bd.f{margin-left:4px}
    .bt-av .bt-bd.s{display:flex;justify-content:center;gap:6px;margin-top:3px;font-size:10px}
    .bt-brow .ld{font-family:'DM Mono',monospace;font-size:11.5px;font-weight:700;background:#F3EFEB;
      border-radius:7px;padding:2px 8px;color:#3a3a36;white-space:nowrap}
    .bt-brow.over .ld{background:#F7DCD7;color:#A32D2D}
    /* เรือ · ตอนยังไม่เลือกทริป */
    .bt-tgl{display:flex;flex-direction:column;padding:2px 10px 8px;overflow:auto;min-height:0}
    .bt-tgp{padding:7px 0 8px;border-bottom:1px dashed #EAE5DE;cursor:pointer}
    .bt-tgp:last-child{border-bottom:0}
    .bt-tgh{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
    .bt-tgh i{width:9px;height:9px;border-radius:50%;background:var(--tc);flex:none}
    .bt-tgh .nm{font-size:12.5px;font-weight:800;color:var(--tc);line-height:1.2}
    .bt-tgh .tm{font-size:10px;color:#948f88;font-weight:600}
    .bt-tgh .sm{margin-left:auto;font-family:'DM Mono',monospace;font-size:11px;font-weight:700;color:#5b5b55;white-space:nowrap}
    .bt-tgh .sm em{font-style:normal;border-radius:5px;padding:1px 6px;margin-left:5px;font-weight:800}
    .bt-tgh .sm em.ok{background:#DCF4E8;color:#0C6B47}
    .bt-tgh .sm em.low{background:#FAEEDA;color:#854F0B}
    .bt-tgh .sm em.full{background:#FCEBEB;color:#A32D2D}
    /* §btGhost · ไม่มีที่นั่งเลย ไม่ใช่ "เต็ม" · สีเทา ไม่ใช่สีแดง จะได้ไม่ปนกับทริปที่ขายหมดจริง */
    .bt-tgh .sm em.idle{background:#F1EFEA;color:#7A756C}
    .bt-av .v.idle{color:#a8a49c}
    .bt-ghost{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:5px 10px 8px}
    .bt-ghost span{font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px;
      background:#F1EFEA;color:#6F6A62;border:1px solid #E3DFD7;line-height:1.5}
    .bt-ghost span.glock{background:#EFEAFB;color:#5B289A;border-color:#DCCFF4;cursor:pointer}
    .bt-ghost span.gpend{background:#FBEAE7;color:#A32D2D;border-color:#F2D4CE;cursor:pointer}
    .bt-ghost span.gresch{background:#FAEEDA;color:#854F0B;border-color:#EFDDBC}
    .bt-tgb{display:flex;flex-wrap:wrap;gap:5px;margin-top:5px;padding-left:16px}
    .bt-tbc{display:inline-flex;align-items:center;gap:6px;border:1px solid #E6E2DB;border-radius:8px;
      padding:2px 8px;background:#fff;font-size:11px;font-weight:700;color:#3a3a36}
    .bt-tbc.over{border-color:#EFC5BD;background:#FDF4F2;color:#A32D2D}
    .bt-tbc.none{color:#a8a49c;font-weight:600;border-style:dashed}
    .bt-tbc i{width:7px;height:7px;border-radius:50%;flex:none}
    .bt-tbc s{text-decoration:none;font-family:'DM Mono',monospace;font-size:10.5px;font-weight:700;color:#8a857e}
    .bt-tbc.over s{color:#A32D2D}
    /* §ovnSpan · ลำที่ติดใบเหมาค้างเกาะ · ม่วง เหมือนสถานะในใบงานเรือ */
    .bt-brow .ld.ovn,.bt-tbc s.ovn{background:#F2EBFA;color:#5B3B96;font-weight:700;
      border-radius:6px;padding:1px 7px;font-family:inherit;letter-spacing:0}
    /* §ovnRow · แถวใบเหมาที่คาอยู่ระหว่างทาง · ไม่มีใครขึ้นเรือวันนี้ */
    .t2-ovnh{display:inline-block;background:#F2EBFA;color:#5B3B96;font-weight:800;font-size:11px;
      border-radius:7px;padding:2px 8px;font-family:inherit;white-space:nowrap}
    .t2-ovnh2{display:block;margin-top:3px;font-size:10px;color:#8b86a8;font-family:inherit;
      font-weight:600;white-space:nowrap}
    /* §btGap · ช่องว่างคั่นกลุ่มเหมาลำออกจากกลุ่มลูกค้าจอย */
    .t2-zgap td{height:26px;padding:0;border:0;background:transparent}
    /* §btChBand · ชิปเรือบนแถบเหมาลำ */
    .t2-zband-ch .zboats{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;margin-left:10px}
    .t2-zband-ch .zb{display:inline-flex;align-items:center;gap:7px;background:#F4EFFC;
      border:1px solid #DDD0F2;border-radius:9px;padding:3px 10px;font-size:11.5px;white-space:nowrap}
    .t2-zband-ch .zb b{color:#5B289A;font-weight:800}
    .t2-zband-ch .zb i{font-style:normal;background:#EBE2FA;color:#5B289A;border-radius:4px;
      padding:0 5px;font-size:9px;font-weight:800}
    .t2-zband-ch .zb s{text-decoration:none;color:#7A6FA8;font-family:'DM Mono',monospace}
    /* §chGap · ช่องว่างระหว่างใบจองเหมาลำคนละใบ */
    .t2-mtbl tr.t2-chgap>td{height:12px;padding:0;background:#F3F5F9;border-top:1px solid #E6E9F0;border-bottom:1px solid #E6E9F0}
    body.btl #view-booking .t2-mtbl tr.t2-chgap>td{height:12px!important;padding:0!important;background:var(--lybg,#F3F5F9)!important}
    .bt-tgfoot{padding:6px 12px 8px;border-top:1px solid #F2EEE9;font-size:10px;color:#948f88;text-align:center}
    /* §btTune · ไกด์ / อาหาร / เรือหางยาว · ของที่ต้องสั่งล่วงหน้า ควรเห็นตั้งแต่เปิดหน้า */
    /* §prepSlim (2026-12-10) · owner "ปรับอันนี้ให้เล็กลงอีก เพราะทำให้บังเรือด้านหลัง"
       แถบ PREP ติดก้นการ์ด Boats running ที่สูงคงที่ ยิ่งสูงยิ่งเบียดรายการเรือ · บรรทัดเดียว ชิปเล็ก
       ล้นแนวนอนเลื่อนได้ (ไม่ตัดชิปทิ้ง ภาษา/แพ้อาหารต้องเห็นครบ) */
    .bt-prep{display:flex;flex-wrap:nowrap;gap:3px;align-items:center;padding:3px 8px 4px;min-width:0;
      border-top:1px dashed #EAE5DE;margin-top:auto;flex:none;overflow-x:auto;scrollbar-width:none}
    .bt-prep::-webkit-scrollbar{display:none}
    .bt-prep .l{font-size:7.5px;font-weight:800;letter-spacing:.06em;color:#a09a92;text-transform:uppercase;flex:none;margin-right:1px}
    .bt-pc{font-size:8.5px;font-weight:700;border-radius:4px;padding:0 4px;line-height:13px;white-space:nowrap;flex:none}
    /* โหมด + ค้นหา */
    .bt-col3{display:flex;flex-direction:column;gap:9px}
    .bt-pair{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:9px;align-items:stretch;flex:none}
    .bt-pair>.bt-c{display:flex;flex-direction:column}
    .bt-pair>.bt-c>.bt-mrow,.bt-pair>.bt-c>.bt-srow{flex:1 1 auto;align-items:stretch}
    .bt-pair2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.08fr);gap:9px;align-items:stretch;flex:1 1 auto}
    .bt-pair2>.bt-c{display:flex;flex-direction:column}
    .bt-pair2>.bt-c>.bt-lkl,.bt-pair2>.bt-c>.bt-ncb{flex:1 1 auto}
    .bt-mrow{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr);gap:6px;padding:9px 10px 10px}
    .bt-mrow:has(.bt-trchip){grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.25fr) minmax(0,1.25fr)}   /* §trOffByTrip */
    /* §lvChip · Lavoya card beside Transfer: CI red when a booking has no boat, light green with a red edge when all set */
    .bt-mrow:has(.bt-lvchip){grid-template-columns:minmax(0,.8fr) minmax(0,.8fr) minmax(0,1.1fr) minmax(0,1.5fr)}
    .bt-mrow:has(.bt-trchip):has(.bt-lvchip){grid-template-columns:minmax(0,.9fr) minmax(0,.9fr) minmax(0,1.1fr) minmax(0,1.15fr) minmax(0,1.15fr)}
    .bt-mc.bt-lvchip.warn{background:#C90900 !important;border-color:#6F0000 !important}
    .bt-mc.bt-lvchip.warn::before{display:none}
    .bt-mc.bt-lvchip.warn .t,.bt-mc.bt-lvchip.warn .s,.bt-mc.bt-lvchip.warn .n{color:#fff !important}
    .bt-mc.bt-lvchip.warn .n{background:rgba(255,255,255,.22) !important}
    .bt-mc.bt-lvchip.ok{background:#E9F7EF !important;border-color:#BFE3CD !important}
    .bt-mc.bt-lvchip.ok::before{display:block !important;background:#C90900 !important;width:4px}
    .bt-mc.bt-lvchip.ok .t,.bt-mc.bt-lvchip.ok .n{color:#0F7B4F !important}
    .bt-mc.bt-lvchip.ok .s{color:#4E7A63 !important}
    .bt-mc.bt-lvchip:hover{filter:brightness(1.05)}
    /* §trChipSunday · owner 2026-12-09: Transfer card in the Andaman Sunday logo gradient, same as the Transfer only form (§trSunday) */
    /* §trChipState · owner 2026-12-09: logo gradient only while some journey has no vehicle; once all are assigned the card turns calm green (like Van all assigned) with an orange edge */
    .bt-mc.bt-trchip.warn{background:linear-gradient(110deg,#F16E30 0%,#F4923A 35%,#F6B53C 70%,#F8DA3F 100%) !important;border-color:#F16E30 !important}
    .bt-mc.bt-trchip.warn::before{display:none}
    .bt-mc.bt-trchip.warn .t,.bt-mc.bt-trchip.warn .s,.bt-mc.bt-trchip.warn .n{color:#fff !important;text-shadow:0 1px 2px rgba(120,50,0,.4)}
    .bt-mc.bt-trchip.warn .n{background:rgba(255,255,255,.22) !important}
    .bt-mc.bt-trchip.ok{background:#E9F7EF !important;border-color:#BFE3CD !important}
    .bt-mc.bt-trchip.ok::before{display:block !important;background:#F16E30 !important;width:4px}
    .bt-mc.bt-trchip.ok .t,.bt-mc.bt-trchip.ok .n{color:#0F7B4F !important}
    .bt-mc.bt-trchip.ok .s{color:#4E7A63 !important}
    .bt-mc.bt-trchip:hover{filter:brightness(1.05)}
    /* §trFit · Transfer only table on the Transfer / City Tour page: nothing cut off */
    .t2-transfer-group tr.vgb>td,.t2-transfer-group tr.t2-unhd>td{padding:8px 12px !important}
    .t2-transfer-group td.t2-vc{padding-left:5px !important;padding-right:5px !important}
    .t2-transfer-group td.t2-vc .bkv2-nb-btn{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;padding-left:6px !important;padding-right:6px !important}
    .t2-transfer-group td.t2-req{white-space:normal !important;overflow:visible !important;text-overflow:clip !important;line-height:1.35;word-break:break-word}
    .t2-transfer-group td.t2-req>span{display:-webkit-box !important;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;white-space:normal !important}
    .t2-transfer-group th{white-space:nowrap}
    .bt-mc{position:relative;border:1.5px solid #E4DEDA;border-radius:11px;padding:8px 9px 8px 12px;
      display:flex;align-items:center;gap:6px;background:#fff;overflow:hidden;--mc:#8a8078;
      cursor:pointer;font-family:inherit;text-align:left}
    .bt-mc::before{content:'';position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--mc)}
    .bt-mc .tx{display:flex;flex-direction:column;min-width:0}
    .bt-mc .t{font-size:12.5px;font-weight:800;line-height:1.2;color:#1F2124;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-mc .s{overflow:hidden;text-overflow:ellipsis}
    .bt-mc .s{font-size:9.5px;color:#8a7f78;white-space:nowrap;margin-top:1px}
    .bt-mc .n{margin-left:auto;flex:none;font-family:'DM Mono',monospace;font-size:14px;font-weight:800;
      line-height:1;border-radius:8px;padding:5px 7px;background:#F3EFEB;color:#5a504a}
    .bt-mc.warn .n{background:#FBEFD8;color:#8A5B00}
    .bt-mc.ok .n{background:#E4F3EA;color:#0F6E56;font-size:13px}
    .bt-mc.on{background:var(--mc);border-color:var(--mc);box-shadow:0 2px 7px rgba(0,0,0,.16)}
    .bt-mc.on::before{background:rgba(255,255,255,.55)}
    .bt-mc.on .t{color:#fff}
    .bt-mc.on .s{color:rgba(255,255,255,.86)}
    .bt-mc.on .n{background:rgba(255,255,255,.2);color:#fff}
    .bt-mc.dis{opacity:.45;cursor:not-allowed}
    .bt-mc .x{margin-left:5px;flex:none;width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.22);
      color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;font-weight:800}
    /* §btTune · การ์ดที่เปิดอยู่มีปุ่มกากบาทเพิ่มมา ชื่อโหมดเลยถูกบีบจนขาด ("V…")
       สีทึบกับกากบาทบอกอยู่แล้วว่ากำลังใช้โหมดนี้ · ซ่อนคำบรรยายใต้ชื่อตอนเปิด */
    .bt-mc.on .s{display:none}
    .bt-mc.on .t{font-size:13px}
    .bt-srow{display:flex;gap:7px;padding:9px 10px 10px;align-items:stretch}
    .bt-sbox{flex:1;display:flex;align-items:center;gap:7px;border:1px solid #E4DCD5;border-radius:10px;
      padding:4px 10px;background:#fff;min-width:0}
    .bt-sbox .ic{font-size:12px;color:#a49c94;flex:none}
    .bt-sbox input{flex:1;min-width:0;border:none;outline:none;background:transparent;font-family:inherit;
      font-size:12.5px;color:#22262e;padding:4px 0}
    .bt-sbox .clr{border:none;background:transparent;color:#a49c94;font-size:15px;cursor:pointer;line-height:1;padding:0 2px;font-family:inherit}
    .bt-shit{flex:none;align-self:center;font-size:10.5px;font-weight:800;color:#0C447C;background:#E7EEFA;border-radius:7px;padding:4px 9px;white-space:nowrap}
    /* Seat Lock */
    .bt-lkbadge{font-size:10.5px;font-weight:800;color:#fff;background:#C0392B;border-radius:7px;padding:2px 9px;letter-spacing:0}
    .bt-lkbtn{font-size:10.5px;font-weight:700;border-radius:7px;padding:3px 10px;border:1px solid #BFE3CC;
      background:#fff;color:#0F6E56;cursor:pointer;font-family:inherit;letter-spacing:0}
    .bt-lkbtn.gh{border-color:#E2D9D2;color:#5b6472}
    .bt-lkl{display:flex;flex-direction:column;padding:0 8px 8px;gap:2px;overflow:auto;min-height:0;max-height:101px}
    .bt-lkr{display:flex;align-items:center;gap:8px;padding:4px 8px;border-radius:8px;background:#fff;
      border:1px solid #EFE6E1;cursor:pointer}
    .bt-lkr:nth-child(even){background:#FDFBF9}
    .bt-lkr.done{border-color:#E8E4DD;background:#FAF9F6}
    .bt-lkr.gone{border-color:#EEEBE5;background:#FAF9F6;opacity:.72}
    .bt-lkr>i{width:8px;height:8px;border-radius:50%;flex:none;background:#C0392B}
    .bt-lkr.done>i{background:#C9C6BE}
    .bt-lkr.gone>i{background:#DAD6CE}
    .bt-lkr .nm{font-size:11.5px;font-weight:700;color:#3a3a36;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .bt-lkr.done .nm,.bt-lkr.gone .nm{color:#8f8a82;font-weight:600}
    .bt-lkr .q{flex:none;display:flex;align-items:baseline;gap:4px;font-family:'DM Mono',monospace}
    .bt-lkr .q b{font-size:15px;font-weight:800;color:#A32D2D;line-height:1}
    .bt-lkr.done .q b{color:#9b9088}
    .bt-lkr .q s{text-decoration:none;font-size:10px;color:#9b9088;font-weight:600}
    .bt-lkr .sub{flex:none;font-size:9.5px;font-weight:800;border-radius:5px;padding:1px 6px;background:#EEEDFE;color:#534AB7}
    .bt-lkr .mg{flex:none;border:none;background:transparent;color:#a89a9a;font-size:12px;line-height:1;
      padding:2px 3px;cursor:pointer;font-family:inherit;border-radius:5px}
    .bt-lkr .mg:hover{background:#F2ECE8;color:#5b5b55}
    .bt-lkr.on{border-color:#C0392B;background:#FDF1EF;box-shadow:0 0 0 1.5px #C0392B33}
    .bt-lkhi{font-size:10px;font-weight:800;color:#fff;background:#C0392B;border-radius:6px;padding:2px 8px;letter-spacing:0}
    .bt-lkfoot{padding:5px 12px 8px;font-size:10px;color:#8a8078;border-top:1px solid #F2ECE8;
      display:flex;align-items:center;gap:6px;flex-wrap:wrap}
    .bt-lkfoot b{color:#3a3a36;font-family:'DM Mono',monospace}
    .bt-lkfoot .scr{font-size:9.5px;font-weight:800;color:#7A2B18;background:#FBEFEC;border-radius:5px;padding:1px 7px}
    .bt-lkfoot .hint{margin-left:auto;font-size:9.5px;color:#a89a9a;white-space:nowrap}
    /* Notice */
    .bt-notice{border-left:4px solid #6D28D9}
    /* ══ §btVanCard · การ์ดรถในโหมดจัดรถ ═══════════════════════════════════
       กรอบทั้งใบเป็นสีเข้ม ไม่ใช่ขีดข้างเดียว · ตอนติ๊กแถวเปลี่ยนทั้งใบเป็นน้ำเงิน */
    .bt-vans{flex:1 1 auto;display:flex;flex-direction:column;border:2px solid #0F6E56;
      max-height:268px;min-height:0;overflow:hidden;
      box-shadow:0 0 0 2px rgba(15,110,86,.14);transition:border-color .15s,box-shadow .15s}
    .bt-vans>.bt-ct,.bt-vans>.bt-vgrp{flex:none}
    .bt-vans>.bt-ct{color:#0C6B47;background:#F1FBF6;border-bottom:1px solid #DFF0E8}
    .bt-vans.act{border-color:#185FA5;box-shadow:0 0 0 3px rgba(24,95,165,.28)}
    .bt-vans.act>.bt-ct{color:#12518F;background:#EEF5FC;border-bottom-color:#D8E6F5}
    /* §btVanFit · ชิปรถกว้างพอดีเนื้อหา ไม่ใช่ยืดเต็มช่อง
       ของเดิมบังคับตาราง 3 คอลัมน์ ชิปจึงถูกยืดเป็น 1/3 ของการ์ดทุกใบ
       ทั้งที่เนื้อหากว้างราว 130px แต่ช่องกว้าง 443px = เหลือที่ว่างใบละ ~310px
       และพอรถไม่พอดี 3 ช่อง ก็ต้องขึ้นแถวใหม่ทั้งที่ยังมีที่เหลือเต็มไปหมด
       เปลี่ยนเป็นเรียงต่อกันแล้วตกบรรทัดเอง · คันที่รับหลายโซนกว้างขึ้นได้ตามจริง
       วัดวันที่ 21 ก.ค. (16 คัน 3 ทริป) แถวชิป 7 แถว -> 3 แถว */
    .bt-vgrid{display:flex;flex-wrap:wrap;gap:5px;
      padding:7px 9px 8px;overflow-y:auto;overflow-x:hidden;min-height:56px;max-height:196px;
      flex:1 1 auto;align-content:flex-start;overscroll-behavior:contain}
    .bt-vgrid::-webkit-scrollbar{width:8px}
    .bt-vgrid::-webkit-scrollbar-thumb{background:#CFE3D8;border-radius:4px}
    .bt-vgrid>*{min-width:0;max-width:100%}
    .bt-vtrip{flex:1 0 100%;display:flex;align-items:center;gap:7px;padding:3px 2px 1px}
    .bt-vtrip i{width:8px;height:8px;border-radius:50%;flex:none}
    .bt-vtrip b{font-size:10.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-vtrip span{font-size:9px;color:#948f88;font-weight:600;white-space:nowrap}
    .bt-vgrp{border-top:1px solid #E4EFE9}
    /* แถบ Grouping เดิมสูง 44px ตายตัว · ในการ์ดให้ยืดตามเนื้อหาและตัดขอบซ้ายทิ้ง */
    /* §vgrpWrap (2026-11-18) · owner: "มันล้นจอไป อันที่ล้นไปก็ไม่เห็น"
       เดิมเรียงแถวเดียวแล้วเลื่อนข้าง · 13 กรุ๊ป (Phi Phi SB 19 พ.ย.) ปุ่มท้าย ๆ หลุดขอบขวา ไม่มีแถบเลื่อนให้เห็น
       ตอนนี้ตกบรรทัดเอง · เกิน 3 แถวค่อยเลื่อนลง */
    .bt-vgrp>div{height:auto !important;min-height:46px;padding:6px 10px !important;
      border-top:0 !important;flex-wrap:wrap !important;row-gap:6px;overflow-x:hidden !important;
      overflow-y:auto !important;max-height:132px;overscroll-behavior:contain}
    .bt-vgrp>div+div{border-top:1px dashed #E4EFE9 !important}
    /* ป้ายชื่อทริปเหนือแถบจับกลุ่ม · โผล่เฉพาะตอนติ๊กข้ามทริปจนมีหลายแถบ */
    .bt-vgrpt{display:flex;align-items:center;gap:6px;padding:6px 11px 0;font-size:10px}
    .bt-vgrpt i{width:7px;height:7px;border-radius:50%;flex:none}
    .bt-vgrpt b{font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .bt-vgrpt em{font-style:normal;font-size:9px;color:#8d97a4;font-weight:600;flex:none}
    .bt-vgrp>div+.bt-vgrpt{border-top:1px dashed #D8E6F5;margin-top:3px}
    /* §btTune · Notice เล็กลงทั้งบล็อก · เป็นของที่อ่านผ่าน ๆ ไม่ใช่ตัวเลขที่ต้องเพ่ง */
    .bt-ncb{display:flex;flex-direction:column;gap:4px;padding:2px 9px 8px;overflow:auto;min-height:0}
    .bt-nc{display:flex;gap:7px;border-radius:8px;padding:5px 8px;font-size:10.5px;line-height:1.4}
    .bt-nc .i{flex:none;font-weight:800}
    .bt-nc i{display:block;font-style:normal;font-size:9.5px;color:#7a8087;font-weight:400;margin-top:1px}
    .bt-nc.warn{background:#FDF6E9;color:#7A4A00}
    .bt-nc.ok{background:#F0F9F4;color:#0F6E56}
    /* แถบเตือนเดิมสองตัวถูกยกมาไว้ในการ์ด Notice · บีบให้พอดีกล่อง */
    /* §btUnit · แถบเตือนเดิมเป็นชมพูแดง · ในการ์ด Notice มันเป็นบล็อกสีเดียวที่หลุด
       จากโทนของการ์ด (เหลือง=ต้องทำ / เขียว=ทำแล้ว) · ปรับให้เข้าชุดกัน
       สีแดงสงวนไว้ให้เรื่องที่แก้ไม่ได้แล้ว เช่น เรือเกินความจุ */
    .bt-ncb .t2-hd-warn{margin:0;padding:5px 8px;border-radius:8px;flex-wrap:wrap;gap:5px;
      background:#FDF6E9;border-color:#EBD9B4}
    .bt-ncb .t2-hd-warntxt{font-size:10px}
    .bt-ncb .t2-hd-warnchip{font-size:9.5px;padding:2px 7px}
    .bt-ncb .t2-hd-warnchip b{font-size:10px}
    .bt-ncb > div[style*="F1F8F5"]{padding:4px 8px !important;gap:5px !important}
    .bt-ncb > div[style*="F1F8F5"] span{font-size:10px !important}
    .bt-ncb > div[style*="F1F8F5"] button{font-size:9.5px !important;padding:2px 7px !important}
    .bt-ncb .t2-hd-warnico{color:#B4560A}
    .bt-ncb .t2-hd-warntxt{color:#7A4A00}
    .bt-ncb > div[style*="F1F8F5"]{margin-top:0 !important}
    /* §mobTblSheet · เคยลองบีบตาราง t2-mtbl ให้แคบลงบนมือถือ (§mobTblFit) แล้วเอาออก
       ผู้ใช้อยากได้แบบ "ชีตเดิม" มากกว่า · คงขนาด/ฟอนต์/ความกว้างคอลัมน์เท่าเดสก์ท็อปทุกจอ
       ให้ .t2-wrap (overflow-x:auto) + pinch-zoom ของเบราว์เซอร์ (ปลดบล็อกแล้วใน §pinchZoom)
       เป็นตัวเลื่อน/ซูมดูเอง แทนการยุบคอลัมน์ให้อ่านลำบากลง */
  </style>`
}

/* §rawaiPier (2026-12-23) · รอบออกเรือของโปรแกรมที่ออกตามเวลาลูกค้า (Lavoya Island · ท่า Rawai)
   จัดบุคกิ้งของวันนั้นตามเวลาออก · 1 เวลา = เรือหางยาว 1 ลำ · เตือนเมื่อ
     - Join ยังไม่ถึงขั้นต่ำของโปรแกรม (ตั้งในฟอร์มโปรแกรม)
     - คนเกินความจุเรือ 1 ลำ (ความจุของเรือที่จัดไว้ · ยังไม่จัด = 6)
     - เหมาลำกับใบอื่นอยู่เวลาเดียวกัน
     - ยังไม่ระบุเวลาออก / ยังไม่จัดเรือ
   owner 2026-12-23 "รอบเรือออกก็อยู่ใน Boat running แล้วนะ" · ไม่มีแถบแยก · เวลาออกกับคำเตือน
   ขึ้นต่อท้ายเรือแต่ละลำในการ์ด Boats running · แก้เวลาที่ช่อง "ออกเรือ" ในแถวบุคกิ้ง */
/* แยกออกมาให้ทดสอบได้ · grp = แถวของโปรแกรมในวันนั้น ({bk, pax, cxl, charter}) */
function bookingV2DepartSlots(grp, date, flex){
  const tot = (typeof bookingV2PaxTot==='function') ? bookingV2PaxTot : ((p,k)=>Number((p||{})[k])||0);
  const by = {}, seen = {};
  (grp||[]).forEach(r=>{
    if(!r || r.cxl || !r.bk || r.ovnHoldRow) return;
    const o = (typeof bkOpsRead==='function') ? (bkOpsRead(r.bk, date)||{}) : (r.bk.ops||{});
    const tm = String(o.departTime||'').trim();
    const sl = by[tm] || (by[tm] = { time:tm, pax:0, join:0, bookings:0, charter:0, boats:[], warns:[] });
    const n = tot(r.pax,'ad')+tot(r.pax,'chd')+tot(r.pax,'inf')+tot(r.pax,'foc');
    sl.pax += n; if(!r.charter) sl.join += n;
    if(!seen[r.bk.id]){ seen[r.bk.id]=1; sl.bookings++; if(r.charter) sl.charter++; }
    const bid = r.charterBoatId || o.boatId; if(bid && sl.boats.indexOf(bid)<0) sl.boats.push(bid);
  });
  const out = Object.keys(by).sort((a,b)=> a===''?1 : b===''?-1 : a.localeCompare(b)).map(k=>by[k]);
  out.forEach(sl=>{
    if(!sl.time){ sl.warns.push('ยังไม่ระบุเวลาออก ' + sl.bookings + ' booking'); return; }
    const cap = sl.boats.reduce((t,id)=>{ const b=(typeof getBoat==='function')?getBoat(id):null; return t + (Number(b&&b.cap)||6); }, 0) || 6;
    if(sl.charter && (sl.join>0 || sl.charter>1)) sl.warns.push('เหมาลำอยู่เวลาเดียวกับใบอื่น · ต้องแยกลำ');
    if(sl.join>0 && flex && flex.joinMin>0 && sl.join<flex.joinMin) sl.warns.push('Join ' + sl.join + '/' + flex.joinMin + ' คน · ยังไม่ถึงขั้นต่ำ');
    if(sl.pax>cap) sl.warns.push(sl.pax + ' คน เกินความจุ ' + cap + ' · ต้องเพิ่มเรือหรือแยกเวลา');
    if(!sl.boats.length) sl.warns.push('ยังไม่จัดเรือ');
  });
  return out;
}
if(typeof window!=='undefined'){ window.bookingV2DepartSlots=bookingV2DepartSlots; }

/* §lkSince · the day a seat lock was made, Thai time whatever the desk's clock zone · null when the lock carries no date
   a bare yyyy-mm-dd (old rows) has no time to show */
/* §doneAt (2026-12-26) · owner "ขอระบุวันเวลาที่ทำรายการด้วย" · when a booking was moved off / cancelled on this trip, and by whom ({at, by} · null = not known) */
function bookingV2MovedAt(bk, from, to){
  const L = (bk.reschedules && bk.reschedules.length) ? bk.reschedules : (bk.reschedule ? [bk.reschedule] : []);
  const m = L.filter(x => x && x.fromDate === from && x.toDate === to).pop();
  if(m && m.at) return { at: m.at, by: m.by || '' };
  const w = bk.weatherResolve;
  return (w && w.outcome === 'reschedule' && w.newDate === to && w.resolvedAt) ? { at: w.resolvedAt, by: w.by || '' } : null;
}
function bookingV2CxlAt(bk){
  const c = bk.cancellation || {}, w = bk.weatherResolve;
  if(c.at || bk.cancelledAt) return { at: c.at || bk.cancelledAt, by: c.by || '' };
  if(bk.status === 'cancelled_weather') return (w && w.resolvedAt) ? { at: w.resolvedAt, by: w.by || '' } : null;
  /* a B2C cancellation carries no record of its own: the server's "cancelled without a reason" list has the time */
  const r = (typeof cxwList === 'function' ? cxwList() : []).find(x => x && (x.id === bk.id || (x.opsId && x.opsId === bk.opsId)));
  const at = (r && r.cancelledAt) || (typeof cxwWhen === 'function' ? cxwWhen(bk) : '');
  return at ? { at, by: (r && r.cxwB2C) || /^b2c_/.test(String(bk.id || '')) ? 'B2C' : '' } : null;
}
function bookingV2DoneAtHtml(x){
  const w = x && bookingV2LockSince({ createdAt: x.at }); if(!w) return '';
  const e = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  return `<span class="t2-doneat" title="${e(laTp('ทำรายการเมื่อ {0}', w.full) + (x.by ? ' · ' + x.by : ''))}">${e(laTp('ทำรายการ {0}', w.day + (w.time ? ' ' + w.time : '')))}</span>`;
}
function bookingV2LockSince(l){
  const raw = String((l && l.createdAt) || ''), t = Date.parse(raw);
  if(!raw || isNaN(t)) return null;
  const d = new Date(t + 7*3600*1000), day = d.getUTCDate() + ' ' + laMonAbbr()[d.getUTCMonth()];
  const time = raw.length > 10 ? d.toISOString().slice(11,16) : '';
  return { day, time, full: day + ' ' + d.getUTCFullYear() + (time ? ' ' + time : '') };
}
