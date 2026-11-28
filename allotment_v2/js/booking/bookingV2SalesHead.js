/* §salesHead (2026-11-28) · owner: "ต้องออกแบบ อันนี้ใหม่ ในฐานะ sale ต้องโชว์ว่า เซลล์นั้นๆต้องเห็นอะไร" → mockup approved
   The desktop By trip header for a sales login that is view-only on operations (same rule as §salesDim / bookingV2OtherSales).
   Admin and every other login keep the operations header untouched.
     Programmes      unchanged + a blue "ฉัน N" chip = my pax in that programme (seats left is what a salesperson sells from)
     Boats running → Agent ของฉัน · วันนี้: my agents · booking · pax · status (รออนุมัติ / ค้างจ่าย / จ่ายครบ) · grey "Agent อื่น" total row
     Van/Boat/RC   → tiles ลูกค้าของฉัน · ค้างจ่าย · รออนุมัติ (tap = filter the table)
     Seat Lock     → only my agents' locks, no lock / manage buttons · other locks counted, never named
     Notice        → my pending approvals + unpaid bookings (no amounts)
   "Mine" = the agent's sales is this login's salesId (laMySalesId). Display only, not a permission. */
function bookingV2SalesView(){
  try{
    if(typeof laSalesScoped!=='function' || !laSalesScoped()) return false;
    if(typeof window.laCanEditArea==='function' && window.laCanEditArea('operations')) return false;
    return true;
  }catch(_){ return false; }
}
function bookingV2SalesMine(bk){
  try{
    if(!bk || !bk.agentId) return false;
    const ag=(typeof sbGetAgent==='function')?sbGetAgent(bk.agentId):null;
    const my=(typeof laMySalesId==='function')?laMySalesId():null;
    return !!(ag && my && ag.sales===my);
  }catch(_){ return false; }
}
function bookingV2SalesDue(bk){
  try{ return (typeof bookingV2PayOf==='function') && bookingV2PayOf(bk).bal>0; }catch(_){ return false; }
}
/* table filter · '' = all · '__mine' · '__due' · '__pend' · or an agent id (always one of mine) */
/* §salesHead2 · owner "หาปุ่มกรองไม่เจอ" → a plain ทั้งหมด / เฉพาะของฉัน switch on the date row · the choice is kept in this browser */
var _bkV2SalesF = (function(){ try{ return localStorage.getItem('la_sales_f')==='__mine' ? '__mine' : ''; }catch(_){ return ''; } })();
function bookingV2SalesSetF(v, force){
  v=String(v||''); _bkV2SalesF = (force || _bkV2SalesF!==v) ? v : '';
  try{ if(_bkV2SalesF==='__mine') localStorage.setItem('la_sales_f','__mine'); else if(!_bkV2SalesF) localStorage.removeItem('la_sales_f'); }catch(_){}
  if(typeof bookingV2RenderKeep==='function') bookingV2RenderKeep(); else bookingV2Render();
}
function bookingV2SalesRowOk(r){
  const f=_bkV2SalesF; if(!f) return true;
  const bk=r && r.bk; if(!bk || !bookingV2SalesMine(bk)) return false;
  if(f==='__mine') return true;
  if(f==='__due') return bookingV2SalesDue(bk);
  if(f==='__pend') return bk.status==='pending_approval';
  return bk.agentId===f;
}
/* c = {date, rows, routeIds, esc, P, skip(r)} · rows = the day's rows before the sales filter (pier filter applied) */
function bookingV2SalesHead(c){
  const esc=c.esc, date=c.date, F=_bkV2SalesF;
  const pax=r=>c.P(r.pax,'ad')+c.P(r.pax,'chd')+c.P(r.pax,'inf')+c.P(r.pax,'foc');
  const live=c.rows.filter(r=>r && r.bk && !r.ovnHoldRow && !r.charter && !c.skip(r));
  const mine=[], oth=[];
  live.forEach(r=>{ const x={r, bk:r.bk, rid:r.routeId, pax:pax(r), pend:r.bk.status==='pending_approval'};
    x.due=!x.pend && bookingV2SalesDue(r.bk);
    (bookingV2SalesMine(r.bk)?mine:oth).push(x); });
  const sum=a=>a.reduce((s,x)=>s+x.pax,0);
  const nBk=a=>new Set(a.map(x=>x.bk.id)).size;
  const rnm=rid=>(((typeof getRoute==='function'&&getRoute(rid))||{}).name)||rid;
  const famOf=rid=>(typeof bookingV2RouteFamily==='function'&&bookingV2RouteFamily(rid))||{};

  /* Programmes · "ฉัน N" */
  const famChip=fid=>{ const n=sum(mine.filter(x=>!x.pend && famOf(x.rid).id===fid));
    return `<span class="bt-smine${n?'':' z'}" title="${esc(laT('ลูกค้าของฉันในโปรแกรมนี้'))}">${laT('ฉัน')} ${n}</span>`; };

  /* Agent ของฉัน · วันนี้ */
  const byAg={};
  mine.forEach(x=>{ const a=byAg[x.bk.agentId]=byAg[x.bk.agentId]||{id:x.bk.agentId, nm:((sbGetAgent(x.bk.agentId)||{}).name)||x.bk.agentId, xs:[]}; a.xs.push(x); });
  const agl=Object.values(byAg).sort((a,b)=>(sum(b.xs)-sum(a.xs))||String(a.nm).localeCompare(String(b.nm)));
  const em=(k,t)=>`<em class="${k}">${t}</em>`;
  const agRows=agl.map(a=>{
    const col=(typeof bookingV2AgentColor==='function')?bookingV2AgentColor(a.id):'#94A3B8';
    const np=nBk(a.xs.filter(x=>x.pend)), nd=nBk(a.xs.filter(x=>x.due));
    const fams=[...new Set(a.xs.map(x=>famOf(x.rid).color||'#8b909c'))];
    const tip=[...new Set(a.xs.map(x=>rnm(x.rid)))].join(' · ');
    return `<div class="t${F===a.id?' on':''}" data-sag="${esc(a.id)}" onclick="bookingV2SalesSetF('${esc(a.id)}')" title="${esc(tip)} · ${esc(laT('แตะ = ดูเฉพาะ Agent นี้'))}">`
      +`<span class="nm"><i style="background:${esc(col)}"></i><b>${esc(a.nm)}</b><span class="fd">${fams.map(fc=>`<u style="background:${esc(fc)}"></u>`).join('')}</span></span>`
      +`<span class="n">${nBk(a.xs)}</span><span class="n"><b>${sum(a.xs)}</b></span>`
      +`<span class="st">${np?em('low',laT('รออนุมัติ')+' '+np):''}${nd?em('full',laT('ค้างจ่าย')+' '+nd):''}${(!np&&!nd)?em('ok',laT('จ่ายครบ')):''}</span></div>`;
  }).join('');
  const othRow=oth.length?`<div class="t oth" title="${esc(laT('Agent ของเซลล์ท่านอื่น · ไม่แสดงชื่อ'))}"><span class="nm"><i></i><b>${laT('Agent อื่น')}</b></span><span class="n">${nBk(oth)}</span><span class="n">${sum(oth)}</span><span class="st"></span></div>`:'';
  const ag=`<div class="bt-c bt-boat bt-sag" style="--c:#B9B3AA"><div class="bt-ct">${laT('Agent ของฉัน · วันนี้')}<span class="sp"></span><span class="bt-cnt">${agl.length} agent &middot; ${nBk(mine)} booking &middot; ${sum(mine)} pax</span></div>
    <div class="bt-sagl"><div class="h"><span>Agent</span><span>booking</span><span>pax</span><span>${laT('สถานะ')}</span></div>
      ${agRows||`<div class="bt-none">${laT('วันนี้ยังไม่มีลูกค้าของ Agent ฉัน')}</div>`}${othRow}</div>
    <div class="bt-tgfoot">${F&&byAg[F]?`<a onclick="bookingV2SalesSetF('')">${laT('ดูทุกใบ')} &times;</a>`:laT('แตะ Agent เพื่อดูเฉพาะลูกค้าของ Agent นั้นในตาราง')}</div></div>`;

  /* tiles */
  const nDue=nBk(mine.filter(x=>x.due)), nPend=nBk(mine.filter(x=>x.pend));
  const tile=(f,t,s,n,k)=>`<button class="bt-mc ${k}${F===f?' on':''}" data-stile="${f}" style="--mc:${k==='warn'?'#B45309':(k==='ok'?'#0F6E56':'#1683C7')}" onclick="bookingV2SalesSetF('${f}')" title="${esc(t)}">
       <span class="tx"><span class="t">${t}</span><span class="s">${s}</span></span><span class="n">${n}</span>${F===f?'<span class="x">&times;</span>':''}</button>`;
  const modes=`<div class="bt-c"><div class="bt-mrow">
      ${tile('__mine',laT('ลูกค้าของฉัน'),'pax',sum(mine.filter(x=>!x.pend)),'me')}
      ${tile('__due',laT('ค้างจ่าย'),nDue?'booking':laT('ไม่มี'),nDue||'&#10003;',nDue?'warn':'ok')}
      ${tile('__pend',laT('รออนุมัติ'),nPend?'booking':laT('ไม่มี'),nPend||'&#10003;',nPend?'warn':'ok')}
    </div></div>`;

  /* Seat Lock · Agent ของฉัน */
  const my=(typeof laMySalesId==='function')?laMySalesId():null;
  const lks=[]; let othLk=0;
  (c.routeIds||[]).forEach(rid=>{ ((typeof bookingV2LocksFor==='function')?bookingV2LocksFor(rid,date):[]).forEach(l=>{
    if(l.parentId) return;
    const a=(l.holderType==='agent' && typeof sbGetAgent==='function')?sbGetAgent(l.holderId):null;
    if(!(a && my && a.sales===my)){ othLk++; return; }
    const left=(typeof bookingV2LockHeldRemaining==='function')?bookingV2LockHeldRemaining(l,date):((typeof bookingV2LockRemaining==='function')?bookingV2LockRemaining(l,date):0);
    lks.push({nm:a.name||l.holderId, rid, qty:+l.qty||0, left});
  }); });
  const lkLeft=lks.reduce((s,x)=>s+x.left,0);
  const lock=`<div class="bt-c bt-lockc bt-slock"><div class="bt-ct">${laT('Seat Lock · Agent ของฉัน')}<span class="sp"></span>${lkLeft>0?`<span class="bt-lkbadge">${lkLeft} left</span>`:`<span class="bt-cnt">${lks.length?'none left':laT('ไม่มี')}</span>`}</div>
    <div class="bt-lkl">${lks.map(x=>`<span class="bt-lkr ${x.qty<=0?'gone':(x.left<=0?'done':'')}"><i></i><span class="nm">${esc(x.nm)} <s>&middot; ${esc(rnm(x.rid))}</s></span><span class="q"><b>${x.left}</b><s>/ ${x.qty}</s></span></span>`).join('')||`<span class="bt-none2">${laT('ไม่มีล็อกของ Agent ฉันวันนี้')}</span>`}</div>
    ${othLk?`<div class="bt-lkfoot">${laTp('ล็อกของเซลล์ท่านอื่น / Office {0} ล็อก · ไม่แสดงชื่อ', othLk)}</div>`:''}</div>`;

  /* Notice · ของฉัน */
  const seen={}, it=[];
  mine.filter(x=>x.pend).forEach(x=>{ if(seen['p'+x.bk.id]) return; seen['p'+x.bk.id]=1;
    it.push(`<div class="bt-nc warn"><span class="i">&#9873;</span><span><b>${laT('รออนุมัติ')}</b> &middot; ${esc(x.bk.voucherRef||x.bk.id)} &middot; ${esc((sbGetAgent(x.bk.agentId)||{}).name||'')}<i>${esc(rnm(x.rid))} &middot; ${x.pax} pax &middot; ${laT('ยังไม่นับในยอดทริป')}</i></span></div>`); });
  mine.filter(x=>x.due).forEach(x=>{ if(seen['d'+x.bk.id]) return; seen['d'+x.bk.id]=1;
    it.push(`<div class="bt-nc warn"><span class="i">&#9888;</span><span><b>${laT('ค้างจ่าย')}</b> &middot; ${esc(x.bk.voucherRef||x.bk.id)} &middot; ${esc((sbGetAgent(x.bk.agentId)||{}).name||'')}<i>${esc(rnm(x.rid))} &middot; ${x.pax} pax</i></span></div>`); });
  if(!it.length) it.push(`<div class="bt-nc ok"><span class="i">&#10003;</span><span><b>${laT('ไม่มีอะไรค้าง')}</b><i>${laT('ลูกค้าของฉันวันนี้จ่ายครบ ไม่มีใบรออนุมัติ')}</i></span></div>`);
  const notice=`<div class="bt-c bt-notice bt-snotice"><div class="bt-ct">${laT('Notice · ของฉัน')}<span class="sp"></span><span class="bt-cnt">today</span></div><div class="bt-ncb">${it.join('')}</div></div>`;

  /* ทั้งหมด / เฉพาะของฉัน + what is filtering now */
  const fLbl = F==='__due'?laT('ค้างจ่ายของฉัน'):F==='__pend'?laT('รออนุมัติของฉัน'):(byAg[F]?byAg[F].nm:'');
  const seg=`<span class="bt-sseg" data-sseg="1"><span class="l">${laT('ตาราง')}</span>`
    +`<button class="${!F?'on':''}" onclick="bookingV2SalesSetF('',true)">${laT('ทั้งหมด')}</button>`
    +`<button class="${F&&F!==''?'on':''}" onclick="bookingV2SalesSetF('__mine',true)">${laT('เฉพาะของฉัน')}</button></span>`
    +(fLbl?`<span class="bt-sfchip" title="${esc(laT('แตะเพื่อดูทั้งหมด'))}" onclick="bookingV2SalesSetF('',true)">${laT('กรอง')}: <b>${esc(fLbl)}</b> &times;</span>`:'');
  return {famChip, ag, modes, lock, notice, seg, style:bookingV2SalesHeadCss()};
}
function bookingV2SalesHeadCss(){
  const V='#view-booking ';
  return '<style id="bt-sales-css">'
    +V+'.bt-smine{font-size:10.5px;font-weight:800;color:#1683C7;background:#E6F1FB;border-radius:9px;padding:1px 7px;margin-left:4px;white-space:nowrap;flex:none}'
    +V+'.bt-smine.z{color:#9AA0AC;background:#F1F2F5}'
    +V+'.bt-sag{display:flex;flex-direction:column}'
    +V+'.bt-sagl{flex:1 1 auto;min-height:0;overflow:auto;padding:0 10px;font-size:12px}'
    +V+'.bt-sagl .h,'+V+'.bt-sagl .t{display:grid;grid-template-columns:minmax(0,1fr) 50px 36px 96px;gap:6px;align-items:center}'
    +V+'.bt-sagl .h{height:22px;font-size:9.5px;font-weight:700;letter-spacing:.06em;color:#8A8F9C;border-bottom:1px solid #E3E6EC;text-transform:uppercase}'
    +V+'.bt-sagl .h span:not(:first-child){text-align:right}'
    +V+'.bt-sagl .t{min-height:30px;padding:3px 4px;border-bottom:1px solid #EEF0F3;cursor:pointer;border-radius:6px}'
    +V+'.bt-sagl .t:hover{background:#F2F6FF}'
    +V+'.bt-sagl .t.on{background:#E6F1FB;box-shadow:inset 3px 0 0 #1683C7}'
    +V+'.bt-sagl .nm{display:flex;align-items:center;gap:6px;min-width:0}'
    +V+'.bt-sagl .nm i{width:8px;height:8px;border-radius:50%;flex:none}'
    +V+'.bt-sagl .nm b{color:#0F1B3D;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    +V+'.bt-sagl .nm s{text-decoration:none;color:#8A8F9C;font-weight:500;font-size:11px;white-space:nowrap}'
    +V+'.bt-sagl .fd{display:inline-flex;gap:3px;flex:none}'
    +V+'.bt-sagl .fd u{width:8px;height:4px;border-radius:2px;display:inline-block}'
    +V+'.bt-sagl .n{text-align:right;font-family:"DM Mono",monospace;white-space:nowrap;color:#4A5263}'
    +V+'.bt-sagl .n b{color:#0F1B3D}'
    +V+'.bt-sagl .st{display:flex;gap:4px;justify-content:flex-end;flex-wrap:wrap}'
    +V+'.bt-sagl .st em{font-style:normal;font-size:10.5px;font-weight:800;border-radius:10px;padding:1px 7px;white-space:nowrap}'
    +V+'.bt-sagl .st em.ok{background:#DCF4E8;color:#0C6B47}'
    +V+'.bt-sagl .st em.low{background:#FEF3C7;color:#B45309}'
    +V+'.bt-sagl .st em.full{background:#FEE4E2;color:#B42318}'
    +V+'.bt-sagl .t.oth{cursor:default;background:#F6F7F9}'
    +V+'.bt-sagl .t.oth i{background:#C9CDD6}'
    +V+'.bt-sagl .t.oth b{color:#8A8F9C}'
    +V+'.bt-sag .bt-tgfoot a{color:#1683C7;font-weight:700;cursor:pointer}'
    +V+'.bt-slock .bt-lkr{cursor:default}'
    +V+'.bt-slock .bt-lkr .nm s{text-decoration:none;color:#8A8F9C;font-weight:500}'
    +V+'.bt-sseg{display:inline-flex;align-items:center;gap:2px;margin-left:14px;background:#fff;border:1px solid #D5DCE8;border-radius:999px;padding:3px}'
    +V+'.bt-sseg .l{font-size:11px;font-weight:700;color:#8A8F9C;padding:0 6px 0 8px}'
    +V+'.bt-sseg button{font:inherit;font-size:12.5px;font-weight:700;color:#4A5263;background:transparent;border:0;border-radius:999px;padding:5px 14px;cursor:pointer}'
    +V+'.bt-sseg button.on{background:#1683C7;color:#fff}'
    +V+'.bt-sfchip{margin-left:8px;font-size:12px;color:#1683C7;background:#E6F1FB;border-radius:999px;padding:5px 12px;cursor:pointer;white-space:nowrap}'
    +V+'.bt-sfchip b{font-weight:800}'
    +'</style>';
}

/* §salesRO (2026-11-28) · owner (sales login, screenshot of "Extra วันเดินทาง"): "เซลล์ยังกดได้"
   A view-only sales login could still open edit dialogs from By trip rows (add-on / extra, pay, van, boat, re-confirm, stops ...):
   only some of those handlers check laGuardEdit, and with different areas. On this page, for bookingV2SalesView(), every click
   inside the By trip body is allowed only when its onclick calls a function on the read list below; anything else is stopped
   with the usual view-only toast. Inputs in the table cannot take focus, and rows cannot be dragged.
   Screen-side only: the server still decides what a login may write. */
var BT_SALES_READ = {bookingV2OpenDetail:1, bookingV2SalesSetF:1, bookingV2Tab2SetQ:1, bookingV2Tab2SetSort:1, bookingV2Tab2SetRoute:1,
  bookingV2Tab2SetPier:1, bookingV2Tab2SetFamily:1, bookingV2Tab2ClearFilters:1, bookingV2Tab2PickDay:1, bookingV2Tab2DateShift:1,
  bookingV2Tab2MonthShift:1, bookingV2Tab2Today:1, bookingV2Tab2TogglePax:1, bookingV2CxlToggle:1, bookingV2TogShow:1,
  bookingV2ScrollToVan:1, bookingV2SwitchTab:1, bookingV2OtherToggleAll:1, nav:1, btcSet:1};
function bookingV2SalesFnOf(code){
  code=String(code||'').replace(/event\.stopPropagation\(\);?/g,'').replace(/^\s*(?:if\s*\([^)]*\)\s*)?/,'').replace(/^\s*(?:try\s*\{\s*)?/,'');
  const m=code.match(/^(?:window\.)?([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/); return m?m[1]:'';
}
/* the booking page a sales login opens from By trip: reading, voucher copy / print stay · edit, reschedule, partial cancel, cancel do not */
var BT_SALES_DETAIL_EDIT = /^bookingV2(EditBooking|DetailReschedule|DetailPartial|DetailCancel|ApproveBooking|RejectBooking|RestoreBooking|ExtraAdd|UpgradeOpen|RowPayAction)$/;
function bookingV2SalesBlockDetail(e){
  if(e.type!=='click' && e.type!=='dblclick') return;
  const t=e.target; if(!t || !t.closest || !t.closest('#view-booking')) return;
  if(document.body && document.body.classList.contains('bk-mro')) return;
  if(!bookingV2SalesView()) return;
  const el=t.closest('[onclick]'); if(!el) return;
  if(!BT_SALES_DETAIL_EDIT.test(bookingV2SalesFnOf(el.getAttribute('onclick')))) return;
  e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation();
  if(e.type==='click' && typeof window.laGuardEdit==='function') window.laGuardEdit('operations');
}
function bookingV2SalesBlock(e){
  try{
    if(typeof _bkV2==='undefined') return;
    if(_bkV2.detailId){ bookingV2SalesBlockDetail(e); return; }
    if(_bkV2.tab!=='bytrip') return;
    if(document.body && document.body.classList.contains('bk-mro')) return;   /* phone skin (§bkMroSales) is read-only by design and has its own sheet */
    const t=e.target; if(!t || !t.closest) return;
    const main=t.closest('#view-booking .t2-main'); if(!main) return;
    if(!bookingV2SalesView()) return;
    if(e.type==='dragstart'){ e.preventDefault(); return; }
    if(e.type==='focusin'){
      if(t.id==='bt-q' || t.closest('.bt-pkh')) return;
      if(/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.isContentEditable){ t.blur(); }
      return;
    }
    if(t.closest('.bt-pkh') && (t.id==='bt-q' || t.closest('.bt-sbox') || t.closest('.bt-dmo'))) return;   /* search box · date picker */
    let el=t, fn=null;
    while(el && el!==main.parentNode){
      if(el.getAttribute && (el.hasAttribute('onclick') || el.hasAttribute('onchange') || el.hasAttribute('ondblclick'))){
        fn=bookingV2SalesFnOf(el.getAttribute('on'+(e.type==='dblclick'?'dblclick':'click')) || el.getAttribute('onchange'));
        if(BT_SALES_READ[fn]) return;
        break;
      }
      if(/^(A|BUTTON|INPUT|SELECT|TEXTAREA|LABEL)$/.test(el.tagName||'')) break;
      el=el.parentNode;
    }
    if(!el || el===main.parentNode) return;   /* plain text / empty cell */
    e.preventDefault(); e.stopPropagation(); if(e.stopImmediatePropagation) e.stopImmediatePropagation();
    if(e.type==='click' && typeof window.laGuardEdit==='function') window.laGuardEdit('operations');
  }catch(_){}
}
(function(){ try{ ['click','dblclick','change','dragstart','focusin','mousedown'].forEach(function(ev){
  document.addEventListener(ev, function(e){ if(ev==='mousedown'){ const t=e.target; if(!(t&&t.closest&&t.closest('#view-booking .t2-wrap [draggable="true"]'))) return; if(!document.body.classList.contains('bk-mro')&&typeof bookingV2SalesView==='function'&&bookingV2SalesView()&&typeof _bkV2!=='undefined'&&_bkV2.tab==='bytrip'){ e.preventDefault(); } return; } bookingV2SalesBlock(e); }, true); }); }catch(_){} })();
