// ── Pending-approval queue · §paSnow (2026-12-12) · Daily Report deck look (owner: "เอาดีไซน์แบบ Daily Report ไปปรับใช้") ──
//   centre title, left list of approval types, white number strip with coloured figures, one table row per booking · English labels like the deck
//   owner: "ออกแบบหน้าต่างนี้ใหม่ · ต้องเห็นรายละเอียดให้ชัดเจน และแยกประเภทการอนุมัติด้วย"
//   - one card per booking with the facts an approver needs (BK code, customer, agent, programme/date, pax, pickup, money, who asked, how long ago)
//   - split by what it waits for: agent's own online booking · over capacity · discount · FOC · other (legacy B2C hold / closed day)
//   - FOC (status pending_foc) was loaded by ensurePending but never listed here; it is now
//   The server decides who may approve (users.ts assertMayDecide); bookingV2ApprMay mirrors it only to grey the buttons out.
function bookingV2ApprType(b){
  if(!b) return 'cap';
  if(b.status==='pending_foc') return 'foc';
  var ap=b.approval||{}, r=String(ap.reason||'');
  if((ap.over&&ap.over.length)||ap.totOver>0||/over_cap/.test(r)) return 'cap';
  if((ap.discount||0)>0||/discount/.test(r)) return 'disc';
  if(r==='agent_portal') return 'portal';
  if(!r && typeof bookingV2PendReason==='function') r=bookingV2PendReason(b);
  return (r==='closed_day'||r==='b2c_hold') ? 'other' : 'cap';
}
function bookingV2ApprMay(type){
  /* §apprSplit (2026-12-12) · one right per type; the old act-approve means all four. Discount: the agent's own salesperson may too, so that button is never greyed here. */
  var KEY={portal:'act-approve-portal', cap:'act-approve-cap', other:'act-approve-cap', foc:'act-approve-foc', disc:'act-approve-disc'}[type]||'act-approve-cap';
  if(typeof laCanAct!=='function') return true;
  if(laCanAct(KEY) || laCanAct('act-approve')) return true;
  return type==='disc';
}
function bookingV2ApprSet(k,v){ _bkV2[k]=v; bookingV2Render(); }
function bookingV2RenderApprovals(){
  // This is intentionally the only entry point for the all-date approval
  // queue; loading it at login can page thousands of unrelated bookings.
  const _approvalLoad=(window.laOps&&window.laOps.bookings&&window.laOps.bookings.ensurePending)?window.laOps.bookings.ensurePending():null;
  if(_approvalLoad) _approvalLoad.then(function(){
    if(_bkV2.tab==='approvals' && !_bkV2.newBooking) bookingV2Render();
  }).catch(function(e){ if(window.laOps&&window.laOps.fail) window.laOps.fail('Pending approvals did not load',e); });
  const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  // §cityTourView · a booking that mixes trip types is shown on BOTH pages (marine page: any trip is marine · land page: any trip is land) — intentional simplification, not a bug. No trips at all → treated as marine (matches this booking's behavior before this filter existed).
  const _ctLandBk=b=>(typeof laIsLandRoute!=='function') ? true : ((b.trips&&b.trips.length) ? b.trips.some(t=>laIsLandRoute(t&&t.routeId)===_bkV2CityTourOnly) : !_bkV2CityTourOnly);
  const _pOk=b=>(typeof laBkOk!=='function')||laBkOk(b);   /* §pierScope */
  const today=(function(){ const d=new Date(); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); })();
  const firstDate=b=>((b.trips||[]).map(t=>t&&t.date).filter(Boolean).sort()[0])||'';
  const lastDate=b=>((b.trips||[]).map(t=>t&&t.date).filter(Boolean).sort().pop())||'';
  const pendAll=(SB_BOOKINGS||[]).filter(b=>b&&(b.status==='pending_approval'||b.status==='pending_foc')).filter(_ctLandBk).filter(_pOk)
    .sort((a,b)=>String(firstDate(a)).localeCompare(String(firstDate(b))));
  const recent=(SB_BOOKINGS||[]).filter(b=>b.approval && b.approval.status && b.approval.status!=='pending').filter(_ctLandBk).filter(_pOk).sort((a,b)=>String(b.approval.approvedAt||'').localeCompare(String(a.approval.approvedAt||''))).slice(0,15);

  const TYPES=[
    {k:'portal', t:'Agent online',  c:'#00A9CC', who:'Booked by the agent online · Reservation checks it'},
    {k:'cap',    t:'Over capacity', c:'#C7401F', who:'Over the company quota · manager / approver'},
    {k:'disc',   t:'Discount',      c:'#B7791F', who:"Agent's salesperson or an approver"},
    {k:'foc',    t:'FOC',           c:'#4B3FB0', who:'Free passengers · manager / approver'},
    {k:'other',  t:'Other',         c:'#5B6478', who:'Held by the system'}
  ];
  const typeOf={}; pendAll.forEach(b=>{ typeOf[b.id]=bookingV2ApprType(b); });
  const cnt={all:pendAll.length}; TYPES.forEach(T=>{ cnt[T.k]=pendAll.filter(b=>typeOf[b.id]===T.k).length; });
  let sel=_bkV2.apType||'all'; if(sel!=='all' && sel!=='hist' && !cnt[sel]) sel='all';

  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dShort=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return '—'; const d=new Date(+m[1],+m[2]-1,+m[3]); return DOW[d.getDay()]+' '+(+m[3])+' '+MON[+m[2]-1]+' '+m[1]; };
  const dayDiff=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/), n=today.match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return null; return Math.round((new Date(+m[1],+m[2]-1,+m[3])-new Date(+n[1],+n[2]-1,+n[3]))/86400000); };
  /* owner 2026-12-12: "ของเดิมมีเตือนว่าอีกกี่วันจะใกล้ถึง ให้เห็นถึงความด่วน" · urgency ladder by days to travel:
     today / tomorrow = solid red · within 3 days = red "urgent" · within 7 = amber · later = grey · already travelled = amber outline */
  const urg=iso=>{ const n=dayDiff(iso); return n==null?'':n<0?'past':n<=1?'now':n<=3?'hot':n<=7?'near':''; };
  const whenTag=iso=>{ const n=dayDiff(iso); if(n==null) return '';
    if(n<0) return `<span class="kpill a">Travelled ${-n} day${n===-1?'':'s'} ago</span>`;
    if(n===0) return `<span class="kpill r kbig">&#9888; TRAVELS TODAY</span>`;
    if(n===1) return `<span class="kpill r kbig">&#9888; TOMORROW</span>`;
    if(n<=3) return `<span class="kpill r kbig">&#9888; ${n} days left</span>`;
    if(n<=7) return `<span class="kpill a kbig">${n} days left</span>`;
    return `<span class="kpill">${n} days left</span>`; };
  /* owner 2026-12-12: programme and travel date are the emphasis of a row: big day like the Daily Report date bar, programme name beside it */
  const dateBlk=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return '<div class="kdt"><b>—</b></div>'; const d=new Date(+m[1],+m[2]-1,+m[3]); return `<div class="kdt ${urg(iso)}"><b>${+m[3]}</b><span>${DOW[d.getDay()].toUpperCase()}</span><em>${MON[+m[2]-1].toUpperCase()} ${m[1]}</em></div>`; };
  const waitMin=iso=>{ const t=Date.parse(iso||''); return t?Math.max(0,Math.round((Date.now()-t)/60000)):null; };
  const ago=iso=>{ const m=waitMin(iso); if(m==null) return ''; return m<60?(m+' min'):m<1440?(Math.round(m/60)+' h'):(Math.round(m/1440)+' days'); };
  const stamp=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return ''; const t=new Date(iso); const hm=isNaN(t)?'':(' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')); return (+m[3])+' '+MON[+m[2]-1]+hm; };
  const codeOf=b=>(/^booking_/.test(String(b.id||'')) && b.opsCode) ? b.opsCode : ((typeof bookingV2DisplayCode==='function' && bookingV2DisplayCode(b)) || b.id);
  const routeOf=id=>(typeof getRoute==='function')?getRoute(id):null;
  const routeNm=id=>{ const r=routeOf(id); return (r&&r.name)||id||'—'; };
  const paxOf=b=>{ const s={ad:0,chd:0,inf:0,foc:0}; const t0=(b.trips||[])[0]||{}; Object.keys(t0.pax||{}).forEach(k=>{ const n=+t0.pax[k]||0; const g=/^foc/.test(k)?'foc':/^(chd|ch)/.test(k)?'chd':/^inf/.test(k)?'inf':'ad'; s[g]+=n; });
    const parts=[]; if(s.ad) parts.push(s.ad+' Ad'); if(s.chd) parts.push(s.chd+' Ch'); if(s.inf) parts.push(s.inf+' Inf'); if(s.foc) parts.push(s.foc+' FOC');
    return { total:s.ad+s.chd+s.inf+s.foc, text:parts.join(' · ')||'—' }; };
  const money=n=>'<small>&#3647;</small>'+Math.round(+n||0).toLocaleString('en-US');
  const payPill=b=>{ const p=b.paymentState||'none'; return p==='paid'?'<span class="kpill sg">Paid</span>':(p==='partial'||p==='deposit')?'<span class="kpill a">Part paid</span>':'<span class="kpill">Unpaid</span>'; };
  const tOf=k=>TYPES.find(T=>T.k===k)||TYPES[1];
  /* owner 2026-12-12: the agent is a full block in the agent's own colour (as on Van / Pier Check-in: bookingV2AgentColor + bookingV2ContrastInk) */
  const agentCell=b=>{ const a=sbGetAgentFor(b); const c=(b.agentId&&typeof bookingV2AgentColor==='function')?bookingV2AgentColor(b.agentId):((a&&a.color)||'#64748B'); const ink=(typeof bookingV2ContrastInk==='function')?bookingV2ContrastInk(c):'#fff';
    return `<div class="kagb" title="${esc(a?a.name:'')}" style="background:${esc(c)};color:${ink}">${esc(a?a.name:'—')}</div>${b.voucherRef?`<small>${esc(b.voucherRef)}</small>`:''}`; };

  const why=(b,k)=>{
    const ap=b.approval||{}, fa=b.focApproval||{};
    if(k==='cap'){
      const rows=(ap.over||[]).map(o=>`<small>${esc(o.name)} ${esc(o.date)} · asks ${o.need} · real seats left <b style="color:#0C8A5B">${o.licFree}</b></small>`).join('');
      return `<b style="color:#C7401F">+${ap.totOver||0} over quota</b>${(ap.discount||0)>0?` · <b style="color:#B7791F">discount ${money(ap.discount)}</b>`:''}${rows}`;
    }
    if(k==='disc'){ const tot=+b.total||0, d=+ap.discount||0, pct=(tot+d)>0?Math.round(d*100/(tot+d)):0;
      return `<b style="color:#B7791F">Discount ${money(d)}${pct?` · ${pct}%`:''}</b><small>${money(tot+d)} &rarr; ${money(tot)}${ap.saleName?` · sales ${esc(ap.saleName)}`:''}</small>`; }
    if(k==='foc'){ const w=(fa.reason||b.focReason||'').trim();
      /* §apprReason (2026-12-13) · owner on the FOC rows: "เน้น เหตุผล" · the reason is the big line, the FOC count the small one under it */
      return `<b class="kwhyR" style="color:${w?'#4B3FB0':'#C7401F'}">${w?esc(w):'No reason entered'}</b><small class="kwhyS"><b style="color:#4B3FB0">FOC ${fa.count||paxOf(b).total||''} pax</b>${(!w&&fa.type)?` · ${esc(fa.type)}`:''}</small>`; }
    if(k==='portal'){
      const _pd=(typeof bookingV2PortalDup==='function')?bookingV2PortalDup(b):[];   /* §portalDup */
      if(_pd.length) return `<b style="color:#B42318">&#9888; Duplicate of ${esc(_pd[0].code)}</b><small>Already in the system · compare, then close this copy</small>`;
      let free=null; try{ const t0=(b.trips||[])[0]; const al=(t0&&typeof getAllotment==='function')?getAllotment(t0.routeId,t0.date,b.id):null; if(al&&al.hasAllotment) free=al.seatsAvailable; }catch(_){}
      const need=paxOf(b).total;
      return `<b style="color:#0E7C9A">Booked online by the agent</b><small>Not checked by staff yet${free!=null?` · seats free <b style="color:${free>=need?'#0C8A5B':'#C7401F'}">${free}</b>`:''}</small>`; }
    const w=ap.reason||((typeof bookingV2PendReason==='function')?bookingV2PendReason(b):'');
    return `<b>${w==='closed_day'?'Route closed that day':'Held at B2C sync'}</b>`;
  };
  const row=(b)=>{
    const k=typeOf[b.id], ap=(k==='foc'?b.focApproval:b.approval)||{};
    const px=paxOf(b), may=bookingV2ApprMay(k), id=esc(b.id), online=(k==='portal'||/^b2c_/.test(String(b.id||'')));
    const trips=(b.trips||[]).filter(t=>t&&t.date), t0=trips[0]||{}, r0=routeOf(t0.routeId);
    const lock=may?'':' disabled title="You may not approve this type"';
    const _dup=k==='portal'&&typeof bookingV2PortalDup==='function'&&bookingV2PortalDup(b).length>0;   /* §portalDup */
    return `<tr class="ku-${urg(t0.date)}">
      <td title="${esc(codeOf(b))}"><b class="kcus kcus1">${esc(b.leadPax||'—')}</b><small>${esc(b.leadPhone||'')}</small><small>${online?'<span class="ksrc on">Online</span>':'<span class="ksrc">Staff keyed</span>'}</small></td>
      <td><div class="kpr" style="border-left-color:${esc((r0&&r0.color)||'#C9D2DF')}">${dateBlk(t0.date)}<div class="kprn"><b>${esc(routeNm(t0.routeId))}</b><small>${whenTag(t0.date)}${trips.length>1?` +${trips.length-1} more`:''}</small></div></div></td>
      <td>${agentCell(b)}</td>
      <td><b>${px.total}</b> <span class="kmut">pax</span><small>${esc(px.text)}</small><small>${esc(b.hotelName||b.pickupArea||'')}</small></td>
      <td class="r"><b class="kamt">${money(b.total)}</b><small>${payPill(b)}</small></td>
      <td class="kwhy">${why(b,k)}</td>
      <td title="${esc(ap.requestedBy||'')}"><span class="kell kaskby">${esc(ap.requestedBy||'—')}</span><small>${ap.requestedAt?(stamp(ap.requestedAt)+' · <span class="kwait">'+ago(ap.requestedAt)+'</span>'):''}</small></td>
      <td class="kact"><button class="kb${_dup?'':' ok'}"${lock} onclick="bookingV2ApprAsk('${id}','approve')">${_dup?'Compare':'&#10003; Approve'}</button><span><button class="kb" onclick="bookingV2ApprView('${id}')">View</button><button class="kb no"${lock} onclick="bookingV2ApprAsk('${id}','reject')">Reject</button></span>${may?'':'<small>&#128274; view only</small>'}</td>
    </tr>`;
  };
  const COLS=`<colgroup><col style="width:12.5%"><col style="width:24%"><col style="width:10.5%"><col style="width:9%"><col style="width:8.5%"><col style="width:14.5%"><col style="width:9%"><col style="width:12%"></colgroup>`;
  /* §apprGap (2026-12-13) · owner: "ให้มีบรรทัดช่องว่างระหว่าง หัวข้อหน่อย" · an empty row before every group band but the first */
  const band=(T,n,extra)=>`<tr class="kgap" aria-hidden="true"><td colspan="8"></td></tr><tr class="kband"><td colspan="8" style="border-left-color:${T.c}"><b style="color:${T.c}">${esc(T.t)}</b> <span class="kbn">${n}</span> <span class="kbw">${esc(T.who)}</span>${extra||''}</td></tr>`;
  const section=(T)=>{
    const list=pendAll.filter(b=>typeOf[b.id]===T.k); if(!list.length) return '';
    const live=list.filter(b=>{ const d=lastDate(b); return !d || d>=today; }), past=list.filter(b=>{ const d=lastDate(b); return d && d<today; });
    const open=!!(_bkV2.apPast&&_bkV2.apPast[T.k]);
    return band(T,list.length)+live.map(row).join('')
      +(past.length?`<tr class="kpast"><td colspan="8"><button onclick="_bkV2.apPast=_bkV2.apPast||{};_bkV2.apPast['${T.k}']=${open?'false':'true'};bookingV2Render()">${open?'&#9662;':'&#9656;'} Already travelled, never approved · <b>${past.length}</b></button></td></tr>${open?past.map(row).join(''):''}`:'');
  };
  const histRow=(b)=>{ const ap=b.approval||{}; const ok=ap.status==='approved'; const r=String(ap.reason||''); const k=/over_cap/.test(r)||ap.totOver>0?'cap':/discount/.test(r)||(ap.discount||0)>0?'disc':r==='agent_portal'?'portal':'other'; const T=tOf(k); const t0=(b.trips||[])[0]||{}; const r0=routeOf(t0.routeId);
    return `<tr class="khr" onclick="bookingV2OpenDetail('${esc(b.id)}')"><td><b class="kcode">${esc(codeOf(b))}</b></td><td><b>${esc(b.leadPax||'—')}</b></td><td>${agentCell(b)}</td><td><span class="kpd" style="background:${esc((r0&&r0.color)||'#C9D2DF')}"></span><b>${esc(routeNm(t0.routeId))}</b><small><b>${t0.date?dShort(t0.date):''}</b></small></td><td>${k==='other'?'<span class="kmut">—</span>':`<b style="color:${T.c}">${esc(T.t)}</b>`}</td><td>${ok?'<span class="kpill g">&#10003; Approved</span>':'<span class="kpill rr">&#10007; Rejected</span>'}</td><td><b>${esc(ap.approvedBy||'—')}</b><small>${stamp(ap.approvedAt)}</small></td></tr>`; };

  // figures for the strip and the header chip
  const soon=pendAll.filter(b=>{ const n=dayDiff(firstDate(b)); return n!=null && n>=0 && n<=3; }).length;
  const week=pendAll.filter(b=>{ const n=dayDiff(firstDate(b)); return n!=null && n>3 && n<=7; }).length;
  const gone=pendAll.filter(b=>{ const d=lastDate(b); return d && d<today; }).length;
  const waits=pendAll.map(b=>waitMin(((typeOf[b.id]==='foc'?b.focApproval:b.approval)||{}).requestedAt)).filter(v=>v!=null);
  const oldest=waits.length?Math.max.apply(null,waits):null;
  const oldTxt=oldest==null?'—':oldest<60?(oldest+'<small>min</small>'):oldest<1440?(Math.round(oldest/60)+'<small>h</small>'):(Math.round(oldest/1440)+'<small>d</small>');
  const li=(k,name,sub,c,n,badge)=>`<button class="kli${sel===k?' on':''}" onclick="bookingV2ApprSet('apType','${k}')"><u style="background:${c}"></u><div><b>${name}</b><small>${sub}</small></div><em class="${badge||''}">${n}</em></button>`;
  const side=`<div class="klist">
      <div class="klih"><span>PENDING APPROVAL</span><b>${pendAll.length}</b></div>
      <div class="klib">QUEUE</div>
      ${li('all','All waiting','Every type, by travel date','#000F4C',pendAll.length,pendAll.length?'a':'')}
      <div class="klib b">BY TYPE</div>
      ${TYPES.filter(T=>T.k!=='other'||cnt.other).map(T=>li(T.k,esc(T.t),esc(T.who),T.c,cnt[T.k]||0,cnt[T.k]?(T.k==='cap'?'r':'a'):'')).join('')}
      <div class="klib">RECORDS</div>
      ${li('hist','Recent decisions','Last 15 approved / rejected','#8A91A3',recent.length,'')}
    </div>`;
  const nm=(v,l,cls)=>`<div class="knm ${cls||''}"><b>${v}</b><span>${l}</span></div>`;
  const strip=`<div class="kcard"><div class="khd">
      ${nm(pendAll.length,'WAITING','hero')}
      ${TYPES.filter(T=>T.k!=='other'||cnt.other).map(T=>`<div class="knm"><b style="color:${cnt[T.k]?T.c:'#C9D2DF'}">${cnt[T.k]||0}</b><span>${esc(T.t).toUpperCase()}</span></div>`).join('')}
      <div class="knm"><b style="color:${soon?'#C7401F':'#C9D2DF'}">${soon}</b><span>URGENT &middot; 3 DAYS</span></div>
      <div class="knm"><b style="color:${week?'#B7791F':'#C9D2DF'}">${week}</b><span>WITHIN 7 DAYS</span></div>
      <div class="knm"><b style="color:${gone?'#B7791F':'#C9D2DF'}">${gone}</b><span>ALREADY TRAVELLED</span></div>
      <div class="knm"><b>${oldTxt}</b><span>LONGEST WAIT</span></div>
      <div class="kpg"><span>A booking is not confirmed until it is approved.</span><span class="kmut">Over capacity holds no seats while it waits.</span></div>
    </div></div>`;
  const TH=`<thead><tr><th>Customer</th><th>Programme · travel date</th><th>Agent</th><th>Pax</th><th class="r">Amount</th><th>Waiting for</th><th>Asked by</th><th></th></tr></thead>`;
  const shown=TYPES.filter(T=>sel==='all'||sel===T.k).map(section).join('');
  const main=sel==='hist'
    ? `<div class="kcard"><div class="kct">Recent decisions<span>click a row to open the booking</span></div>${recent.length?`<table class="kt"><thead><tr><th>Booking</th><th>Customer</th><th>Agent</th><th>Programme</th><th>Type</th><th>Decision</th><th>By</th></tr></thead><tbody>${recent.map(histRow).join('')}</tbody></table>`:'<div class="kempty">No decisions yet</div>'}</div>`
    : `${strip}<div class="kcard">${shown?`<table class="kt kfix">${COLS}${TH}<tbody>${shown}</tbody></table>`:'<div class="kempty">&#10003; Nothing is waiting for approval</div>'}</div>`;
  const css=`<style>
    .pak{font-family:Inter,system-ui,sans-serif;color:#1F2A44;font-size:13px;background:#F6F8FB;padding:14px 16px 24px;border-radius:14px}.pak *{box-sizing:border-box}.pak b{font-weight:800}.pak button{font-family:inherit;cursor:pointer}
    .pak .ktop{display:flex;align-items:center;gap:9px;margin-bottom:14px}.pak .kdbar{flex:1 1 0;display:flex;align-items:center;gap:10px;min-width:0}
    .pak .kdnum{font-size:32px;font-weight:800;letter-spacing:-1px;color:#000F4C;line-height:1}.pak .kdwk{display:block;font-size:15px;font-weight:800;line-height:1.05;color:#000F4C}.pak .kdmo{display:block;font-size:9px;font-weight:800;letter-spacing:.13em;color:#8d8880}
    .pak .kmid{flex:none;text-align:center}.pak .kmid span{display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#8d8880}.pak .kmid b{display:block;font-size:20px;letter-spacing:.46em;padding-left:.46em;color:#000F4C}.pak .kmid b:after{content:"";display:block;height:2px;width:46%;margin:5px auto 0;background:#00BCDF;border-radius:2px}
    .pak .kchips{flex:1 1 0;display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;min-width:0}.pak .kchip{height:26px;padding:0 12px;border-radius:13px;display:inline-flex;align-items:center;gap:6px;font-size:11.5px;background:#fff;color:#3C3B37;border:1px solid #DFE3E9;white-space:nowrap}.pak .kchip.r{background:#FBE0DD;color:#A8362B;border-color:transparent}.pak .kchip.g{background:#D8F4E8;color:#0C6B47;border-color:transparent}
    .pak .ktwo{display:flex;gap:16px;align-items:flex-start}.pak .kdet{flex:1;min-width:0}
    .pak .klist{flex:none;width:284px;background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -8px rgba(0,15,76,.18);padding:8px;position:sticky;top:8px}
    .pak .klih{display:flex;justify-content:space-between;padding:2px 4px 8px;font-size:10px;font-weight:800;letter-spacing:.1em;color:#8d8880}.pak .klih b{color:#000F4C;font-size:12px;letter-spacing:0}
    .pak .klib{background:#000F4C;color:#fff;border-radius:8px;padding:6px 11px;margin:10px 0 6px;font-size:12px;font-weight:800;letter-spacing:.12em}.pak .klib.b{background:#00BCDF;color:#000F4C}.pak .klih+.klib{margin-top:0}
    .pak .kli{display:flex;align-items:stretch;width:100%;text-align:left;padding:0;border:1px solid #E3E8EF;background:#fff;border-radius:10px;margin-bottom:5px;overflow:hidden;transition:transform .12s}.pak .kli:hover{transform:translateX(2px);border-color:#C9D2DF}
    .pak .kli.on{border-color:#000F4C;box-shadow:0 0 0 1px #000F4C,0 6px 16px -8px rgba(0,15,76,.45);background:#F3F6FB}.pak .kli u{width:5px;flex:none}.pak .kli div{flex:1;padding:8px 10px;min-width:0}.pak .kli b{display:block;font-size:13px;color:#000F4C}
    .pak .kli small{display:block;font-size:11px;color:#8A91A3;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pak .kli em{font-style:normal;align-self:center;margin-right:9px;font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 9px;background:#EEF1F6;color:#8A91A3;white-space:nowrap}.pak .kli em.r{background:#FBE0DD;color:#A8362B}.pak .kli em.a{background:#FDEBD3;color:#9A5B00}
    .pak .kcard{background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2);overflow:hidden;margin-bottom:14px}
    .pak .khd{display:flex;align-items:stretch;flex-wrap:wrap}.pak .knm{padding:11px 16px;border-right:1px solid #EEF1F6;text-align:center;display:flex;flex-direction:column;justify-content:center;min-width:86px}
    .pak .knm b{font-size:26px;color:#000F4C;line-height:1.1;font-variant-numeric:tabular-nums}.pak .knm b small{font-size:14px;font-weight:700;color:#8A91A3;margin-left:2px}.pak .knm span{font-size:9.5px;font-weight:800;letter-spacing:.12em;color:#8A91A3;margin-top:3px;white-space:nowrap}
    .pak .knm.hero{min-width:130px;padding:11px 24px}.pak .knm.hero b{color:#00A9CC;font-size:38px}.pak .knm.hero span{color:#000F4C}
    .pak .kpg{flex:1 1 220px;min-width:220px;padding:11px 20px;display:flex;flex-direction:column;justify-content:center;gap:3px;font-size:12px;color:#5B6478}.pak .kmut{color:#8A91A3;font-weight:500}
    .pak .kct{padding:13px 16px;font-size:14px;font-weight:800;color:#000F4C;border-bottom:1px solid #E3E8EF;display:flex;justify-content:space-between;align-items:center}.pak .kct span{font-size:11.5px;font-weight:600;color:#8A91A3}
    .pak .kt{width:100%;border-collapse:collapse;margin:0}.pak .kt.kfix{table-layout:fixed}.pak .kt th{font-size:10px;font-weight:800;letter-spacing:.1em;color:#6B7285;text-transform:uppercase;text-align:left;padding:10px 12px;background:#F3F5F9;border-bottom:2px solid #000F4C;white-space:nowrap}
    .pak .kt td{padding:9px 12px;border-bottom:1px solid #EEF1F6;vertical-align:top;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;line-height:1.3}.pak .kt tr:last-child td{border-bottom:none}
    .pak .kt td b{color:#000F4C}.pak .kt td small{display:block;font-size:11px;color:#8A91A3;margin-top:2px;font-weight:500}.pak .kt .r{text-align:right}
    .pak tr.kgap td{height:22px;padding:0;border:0;background:#F6F8FB}.pak tbody tr.kgap:first-child{display:none}
    .pak .kband td{background:#E3F1F6;font-size:12px;padding:8px 12px;border-left:4px solid #0E7C9A;color:#5B6478}.pak .kband td b{font-size:13.5px;letter-spacing:.02em}.pak .kbn{display:inline-block;background:#fff;border-radius:999px;padding:0 8px;font-weight:800;color:#000F4C;font-size:11px;margin:0 6px}.pak .kbw{font-size:11.5px}
    /* §apprNoCode (2026-12-13) · owner on BK-26123450-AVV5: "ตัวเลขอันนี้ เอาออกได้" · the BK code is off the waiting rows (hover the cell, the sheet and View still show it) */
    .pak .kcus.kcus1{margin-top:0;font-size:13.5px}
    .pak .kt td.kwhy{overflow:visible}.pak .kt td.kwhy .kwhyR{display:block;font-size:14.5px;line-height:1.25;font-weight:800;overflow-wrap:anywhere}.pak .kt td.kwhy .kwhyS{font-size:11.5px;margin-top:4px}
    /* §apprView (2026-12-13) · owner: "Ask by user ไม่ต้องตัวใหญ่ · กด View เป็น Popup เด้ง VC มาให้ดูก็พอ" */
    .pak .kaskby{font-size:11.5px;font-weight:500;color:#8A91A3}
    .pak .kcode{font-family:'DM Mono',ui-monospace,monospace;font-size:12px;letter-spacing:-.2px;white-space:nowrap}.pak .ksrc{display:inline-block;padding:1px 8px;border-radius:999px;font-size:10px;font-weight:800;background:#EEF1F6;color:#5B6478}.pak .ksrc.on{background:#D9F4FA;color:#0E7C9A}
    .pak .kpr{display:flex;align-items:center;gap:9px;border-left:5px solid #C9D2DF;border-radius:3px;padding-left:10px;min-width:0}.pak .kdt{flex:none;text-align:center;min-width:52px}.pak .kt td .kdt b{display:block;font-size:27px;line-height:1;letter-spacing:-1px;color:#000F4C}.pak .kdt span{display:block;font-size:11px;font-weight:800;color:#000F4C;margin-top:2px}.pak .kdt em{display:block;font-style:normal;font-size:8.5px;font-weight:800;letter-spacing:.1em;color:#8d8880;white-space:nowrap}.pak .kprn{min-width:0}.pak .kt td .kprn b{display:block;font-size:14px;line-height:1.25}.pak .kt td .kprn small{margin-top:4px}.pak .kt td .kdt.now b,.pak .kt td .kdt.hot b,.pak .kdt.now span,.pak .kdt.hot span{color:#C7401F}.pak .kt td .kdt.near b,.pak .kdt.near span{color:#B7791F}.pak .kpill.kbig{font-size:11.5px;font-weight:800;padding:2px 10px}.pak .kt tr.ku-now td,.pak .kt tr.ku-hot td{background:#FFF5F3}.pak .kt tr.ku-now td:first-child,.pak .kt tr.ku-hot td:first-child{box-shadow:inset 4px 0 0 #C7401F}.pak .kt tr.ku-near td:first-child{box-shadow:inset 4px 0 0 #E0A63A}.pak .kagb{display:block;padding:5px 9px;border-radius:7px;font-weight:700;font-size:12px;line-height:1.25;overflow:hidden;overflow-wrap:anywhere}.pak .kag{display:flex;align-items:flex-start;gap:9px;min-width:0}.pak .kag i{display:block;width:5px;height:30px;border-radius:3px;flex:none;box-shadow:inset 0 0 0 1px rgba(0,15,76,.12)}.pak .kag span{min-width:0}.pak .kag b{display:block;overflow:hidden;text-overflow:ellipsis}
    .pak .kpd{display:inline-block;width:5px;height:14px;border-radius:3px;margin-right:7px;vertical-align:-2px;box-shadow:inset 0 0 0 1px rgba(0,15,76,.12)}
    .pak .kpill{display:inline-block;padding:1px 9px;border-radius:999px;font-size:10.5px;font-weight:700;background:#EEF1F6;color:#5B6478;white-space:nowrap}.pak .kpill.g{background:#0F6E56;color:#fff}.pak .kpill.rr{background:#C7401F;color:#fff}.pak .kpill.r{background:#C7401F;color:#fff}.pak .kpill.a{background:#FDEBD3;color:#9A5B00}.pak .kpill.sr{background:#FBE0DD;color:#A8362B}.pak .kpill.sg{background:#D8F4E8;color:#0C6B47}
    .pak .kt td.r{overflow:visible;padding-left:4px}.pak .kamt{font-size:clamp(12px,.96vw,14.5px);white-space:nowrap;color:#0C8A5B!important}.pak .kt td .kamt small{display:inline;font-size:11px;color:#0C8A5B;margin:0 1px 0 0}.pak .kt td.kwhy b small,.pak .kt td.kwhy small small{display:inline;font-size:.85em;color:inherit;margin:0}.pak .kt td.kact{padding-left:6px;padding-right:10px;overflow:visible}.pak .kt td.kact small{text-align:right}.pak .kt td:first-child{padding-right:4px}.pak .kwhy small small,.pak .kwhy b small{display:inline;font-size:.85em;color:inherit;margin:0}.pak .kwait{color:#9A5B00;font-weight:700}
    .pak .kact{text-align:right}.pak .kact span{display:flex;gap:5px;margin-top:5px}.pak .kact span .kb{flex:1}.pak .kact .kb.ok{width:100%;padding:7px 6px;white-space:nowrap}.pak .kb{background:#fff;border:1px solid #CBD5E1;border-radius:8px;padding:5px 4px;font-size:11px;font-weight:700;color:#000F4C;white-space:nowrap}.pak .kcus{display:block;margin-top:4px}.pak .kell{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pak .kb.no{color:#A8362B;border-color:#F0C9C3}.pak .kb.ok{background:#0F6E56;border-color:#0F6E56;color:#fff}.pak .kb[disabled]{opacity:.35;cursor:not-allowed}
    .pak .kpast td{padding:0;background:#FFFBF3}.pak .kpast button{width:100%;text-align:left;background:none;border:none;padding:9px 14px;font-size:12px;font-weight:700;color:#9A5B00}
    .pak .khr{cursor:pointer}.pak .khr:hover td{background:#F8FAFC}.pak .khr td{vertical-align:middle}.pak .kempty{padding:38px 16px;text-align:center;color:#8A91A3;font-size:13px}
    @media (max-width:1480px){.pak .ktwo{display:block}.pak .klist{position:static;width:auto;margin-bottom:12px}.pak .kcard{overflow-x:auto}.pak .kt.kfix{min-width:1000px}.pak .ktop{flex-wrap:wrap}}
  </style>`;
  const chipR=(sel!=='hist' && soon)?`<span class="kchip r">&#9888; Urgent &middot; travel within 3 days<b>${soon}</b></span>`:'';
  const mine=TYPES.filter(T=>T.k!=='other'&&(typeof laCanAct!=='function'||laCanAct('act-approve')||laCanAct({portal:'act-approve-portal',cap:'act-approve-cap',disc:'act-approve-disc',foc:'act-approve-foc'}[T.k]))).length, chipM=`<span class="kchip${mine?' g':''}">${mine>=4?'You may approve every type':mine?('You may approve '+mine+' of 4 types'):'View only'}</span>`;
  return `${css}<div class="pak">
    <div class="ktop">
      <div class="kdbar"><span class="kdnum">${pendAll.length}</span><span><span class="kdwk">waiting</span><span class="kdmo">${cnt.foc||0} FOC · ${(pendAll.length-(cnt.foc||0))} BOOKING</span></span></div>
      <div class="kmid"><span>LOVE ANDAMAN</span><b>PENDING APPROVAL</b></div>
      <div class="kchips">${chipR}${chipM}</div>
    </div>
    <div class="ktwo">${side}<div class="kdet">${main}</div></div>
  </div>`;
}
