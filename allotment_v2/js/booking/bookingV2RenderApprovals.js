// ── Pending-approval queue · §paSnow (2026-12-12) ──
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
  var canAct=(typeof laCanAct==='function') ? laCanAct('act-approve') : true;
  if(type==='cap'||type==='foc'||type==='other') return canAct;
  return true;   // discount: the agent's salesperson too · agent_portal: anyone who may edit bookings (the server checks)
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
    {k:'portal', t:laT('Agent จองเอง (Online)'), c:'#0B7C99', bg:'#E3F7FB', who:laT('Agent กดจองเข้ามาเองจากหน้าจองออนไลน์ · Reservation ตรวจแล้วยืนยันรับจอง')},
    {k:'cap',    t:laT('เกิน Capacity'),          c:'#A32D2D', bg:'#FCEBEB', who:laT('เกินโควต้าบริษัท (ไม่เกินทะเบียนเรือ) · ผจก. / ผู้มีสิทธิ์อนุมัติ')},
    {k:'disc',   t:laT('ส่วนลด'),                 c:'#8A5A00', bg:'#FBF0DD', who:laT('มีส่วนลด · เซลล์ที่ดูแล Agent หรือผู้มีสิทธิ์อนุมัติ')},
    {k:'foc',    t:'FOC',                          c:'#5B3FA8', bg:'#EEE9FB', who:laT('ผู้โดยสารฟรี · ผจก. / ผู้มีสิทธิ์อนุมัติ')},
    {k:'other',  t:laT('อื่นๆ'),                   c:'#5A6478', bg:'#EEF1F6', who:laT('ระบบพักไว้ (B2C เดิม / ทริปไม่ออกวันนั้น)')}
  ];
  const typeOf={}; pendAll.forEach(b=>{ typeOf[b.id]=bookingV2ApprType(b); });
  const cnt={all:pendAll.length}; TYPES.forEach(T=>{ cnt[T.k]=pendAll.filter(b=>typeOf[b.id]===T.k).length; });
  let sel=_bkV2.apType||'all'; if(sel!=='all' && !cnt[sel]) sel='all';

  const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const dShort=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return '—'; const d=new Date(+m[1],+m[2]-1,+m[3]); return DOW[d.getDay()]+' '+(+m[3])+' '+MON[+m[2]-1]+' '+m[1]; };
  const dayDiff=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/), n=today.match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return null; return Math.round((new Date(+m[1],+m[2]-1,+m[3])-new Date(+n[1],+n[2]-1,+n[3]))/86400000); };
  const whenTag=iso=>{ const n=dayDiff(iso); if(n==null) return '';
    if(n<0) return `<span class="pa-when past">${laTp('เดินทางไปแล้ว {0} วัน', -n)}</span>`;
    if(n===0) return `<span class="pa-when hot">${laT('เดินทางวันนี้')}</span>`;
    if(n===1) return `<span class="pa-when hot">${laT('เดินทางพรุ่งนี้')}</span>`;
    return `<span class="pa-when${n<=3?' hot':''}">${laTp('อีก {0} วัน', n)}</span>`; };
  const ago=iso=>{ const t=Date.parse(iso||''); if(!t) return ''; const m=Math.max(0,Math.round((Date.now()-t)/60000));
    if(m<60) return laTp('รอมา {0} นาที', m); if(m<1440) return laTp('รอมา {0} ชม.', Math.round(m/60)); return laTp('รอมา {0} วัน', Math.round(m/1440)); };
  const stamp=iso=>{ const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return ''; const t=new Date(iso); const hm=isNaN(t)?'':(' '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')); return (+m[3])+' '+MON[+m[2]-1]+hm; };
  const codeOf=b=>(/^booking_/.test(String(b.id||'')) && b.opsCode) ? b.opsCode : ((typeof bookingV2DisplayCode==='function' && bookingV2DisplayCode(b)) || b.id);
  const routeNm=id=>{ const r=(typeof getRoute==='function')?getRoute(id):null; return (r&&r.name)||id||'—'; };
  const paxTxt=b=>{ const s={ad:0,chd:0,inf:0,foc:0}; const t0=(b.trips||[])[0]||{}; Object.keys(t0.pax||{}).forEach(k=>{ const n=+t0.pax[k]||0; const g=/^foc/.test(k)?'foc':/^(chd|ch)/.test(k)?'chd':/^inf/.test(k)?'inf':'ad'; s[g]+=n; });
    const parts=[]; if(s.ad) parts.push(s.ad+' Ad'); if(s.chd) parts.push(s.chd+' Ch'); if(s.inf) parts.push(s.inf+' Inf'); if(s.foc) parts.push(s.foc+' FOC');
    return { total:s.ad+s.chd+s.inf+s.foc, text:parts.join(' · ')||'—' }; };
  const money=n=>'&#3647;'+Math.round(+n||0).toLocaleString('en-US');
  const payTxt=b=>{ const p=b.paymentState||'none'; return p==='paid'?[laT('จ่ายแล้ว'),'ok']:p==='partial'||p==='deposit'?[laT('จ่ายบางส่วน'),'mid']:[laT('ยังไม่จ่าย'),'no']; };
  const tOf=k=>TYPES.find(T=>T.k===k)||TYPES[1];
  const chip=(k,txt)=>{ const T=tOf(k); return `<span class="pa-chip" style="color:${T.c};background:${T.bg}">${txt||esc(T.t)}</span>`; };
  const srcChip=(b,k)=>{ const ap=(k==='foc'?b.focApproval:b.approval)||{};
    if(k==='portal') return `<span class="pa-src on">&#127760; ${laT('Agent จองผ่านระบบ')}</span>`;
    if(/^b2c_/.test(String(b.id||''))) return `<span class="pa-src on">&#127760; B2C</span>`;
    return `<span class="pa-src">&#9000; ${laT('พนักงานคีย์')}</span>`; };

  const detail=(b,k)=>{
    const ap=b.approval||{}, fa=b.focApproval||{};
    if(k==='cap'){
      const rows=(ap.over||[]).map(o=>`<tr><td>${esc(o.name)}</td><td class="m">${esc(o.date)}</td><td class="m c">${o.need}</td><td class="m c" style="color:#A32D2D;font-weight:700">+${o.overBy}</td><td class="m c" style="color:#0F6E56">${o.licFree}</td></tr>`).join('');
      const disc=(ap.discount||0)>0?`<div class="pa-why" style="margin-top:6px"><b>${laT('ส่วนลด')} ${money(ap.discount)}</b> · ${laT('รอเซลล์ยืนยัน')}</div>`:'';
      return (rows?`<table class="pa-tb"><thead><tr><th>${laT('โปรแกรม')}</th><th>${laT('วันที่')}</th><th class="c">${laT('ขอ')}</th><th class="c">${laT('เกินโควต้า')}</th><th class="c">${laT('ที่นั่งจริงเหลือ')}</th></tr></thead><tbody>${rows}</tbody></table>`
        :`<div class="pa-why"><b>${laTp('เกิน cap +{0} ที่นั่ง', ap.totOver||0)}</b></div>`)+disc;
    }
    if(k==='disc'){
      const tot=+b.total||0, d=+ap.discount||0, pct=(tot+d)>0?Math.round(d*100/(tot+d)):0;
      return `<div class="pa-why"><b>${laT('ส่วนลด')} ${money(d)}</b>${pct?` (${pct}%)`:''} · ${laT('ราคาก่อนลด')} ${money(tot+d)} &rarr; ${laT('หลังลด')} <b>${money(tot)}</b>${ap.saleName?` · ${laT('เซลล์')} ${esc(ap.saleName)}`:''}</div>`;
    }
    if(k==='foc'){
      const why=(fa.reason||b.focReason||'').trim();
      return `<div class="pa-why"><b>FOC ${fa.count||paxTxt(b).total||''} pax</b>${fa.type?` · ${esc(fa.type)}`:''} · ${laT('เหตุผล')}: ${why?esc(why):`<span style="color:#A32D2D">${laT('ยังไม่ได้ใส่เหตุผล')}</span>`}</div>`;
    }
    if(k==='portal'){
      let free=null; try{ const t0=(b.trips||[])[0]; const al=(t0&&typeof getAllotment==='function')?getAllotment(t0.routeId,t0.date,b.id):null; if(al&&al.hasAllotment) free=al.seatsAvailable; }catch(_){}
      const need=paxTxt(b).total;
      return `<div class="pa-why">${laT('Agent กดจองเข้ามาเอง ยังไม่มีพนักงานตรวจ')}${free!=null?` · ${laT('ที่นั่งว่างวันนั้น')} <b style="color:${free>=need?'#0F6E56':'#A32D2D'}">${free}</b> (${laTp('ขอ {0}', need)})`:''}</div>`;
    }
    const w=ap.reason||((typeof bookingV2PendReason==='function')?bookingV2PendReason(b):'');
    return `<div class="pa-why"><b>${esc(bookingV2PendLabel(w))}</b> · ${w==='closed_day'?laT('ขายเข้ามาบนวันที่เส้นทางไม่ออก'):laT('ระบบพักไว้อัตโนมัติตอน B2C sync')}</div>`;
  };
  const card=(b)=>{
    const k=typeOf[b.id], T=tOf(k), a=sbGetAgentFor(b), ap=(k==='foc'?b.focApproval:b.approval)||{};
    const px=paxTxt(b), pay=payTxt(b), may=bookingV2ApprMay(k), id=esc(b.id);
    const trips=(b.trips||[]).filter(t=>t&&t.date);
    const tripHtml=trips.length?trips.slice(0,3).map(t=>`<div class="pa-v">${esc(routeNm(t.routeId))}</div><div class="pa-s">${dShort(t.date)} ${whenTag(t.date)}</div>`).join('')+(trips.length>3?`<div class="pa-s">+${trips.length-3} ${laT('ทริป')}</div>`:''):'<div class="pa-v">—</div>';
    const okFn=k==='foc'?'bookingV2FocApprove':'bookingV2ApproveBooking', noFn=k==='foc'?'bookingV2FocReject':'bookingV2RejectBooking';
    const extra=(k==='cap'&&(ap.discount||0)>0)?chip('disc'):'';
    const lock=may?'':` disabled title="${laT('ต้องมีสิทธิ์อนุมัติประเภทนี้')}"`;
    return `<div class="pa-card" style="border-left-color:${T.c}">
      <div class="pa-top">
        <span class="pa-code">${esc(codeOf(b))}</span>${chip(k)}${extra}${srcChip(b,k)}
        <span class="pa-req">${laT('ขอโดย')} <b>${esc(ap.requestedBy||'-')}</b>${ap.requestedAt?` · ${stamp(ap.requestedAt)} · <span class="pa-ago">${ago(ap.requestedAt)}</span>`:''}</span>
      </div>
      <div class="pa-grid">
        <div><div class="pa-l">${laT('ลูกค้า')}</div><div class="pa-v">${esc(b.leadPax||'—')}</div><div class="pa-s">${esc(b.leadPhone||'')}</div></div>
        <div><div class="pa-l">Agent</div><div class="pa-v">${esc(a?a.name:'—')}</div><div class="pa-s">${b.voucherRef?('Voucher '+esc(b.voucherRef)):''}</div></div>
        <div><div class="pa-l">${laT('โปรแกรม · วันเดินทาง')}</div>${tripHtml}</div>
        <div><div class="pa-l">${laT('ผู้โดยสาร · จุดรับ')}</div><div class="pa-v">${px.total} pax <span class="pa-s" style="display:inline">${esc(px.text)}</span></div><div class="pa-s">${esc(b.hotelName||b.pickupArea||'—')}</div></div>
        <div class="r"><div class="pa-l">${laT('ยอดเงิน')}</div><div class="pa-v pa-amt">${money(b.total)}</div><div class="pa-s"><span class="pa-pay ${pay[1]}">${pay[0]}</span></div></div>
      </div>
      <div class="pa-bot">
        <div class="pa-det">${detail(b,k)}</div>
        <div class="pa-act">
          <button class="pa-b" onclick="bookingV2OpenDetail('${id}')">${laT('ดูรายละเอียด')}</button>
          <button class="pa-b no"${lock} onclick="${noFn}('${id}')">${laT('ไม่อนุมัติ')}</button>
          <button class="pa-b ok"${lock} onclick="${okFn}('${id}')">&#10003; ${laT('อนุมัติ')}</button>
        </div>
      </div>
      ${may?'':`<div class="pa-lock">&#128274; ${laT('คุณไม่มีสิทธิ์อนุมัติประเภทนี้ · ดูรายละเอียดได้อย่างเดียว')}</div>`}
    </div>`;
  };
  const section=(T)=>{
    const list=pendAll.filter(b=>typeOf[b.id]===T.k); if(!list.length) return '';
    const live=list.filter(b=>{ const d=lastDate(b); return !d || d>=today; }), past=list.filter(b=>{ const d=lastDate(b); return d && d<today; });
    const open=!!(_bkV2.apPast&&_bkV2.apPast[T.k]);
    return `<div class="pa-sec">
      <div class="pa-sh"><span class="pa-dot" style="background:${T.c}"></span><span class="pa-st" style="color:${T.c}">${esc(T.t)}</span><span class="pa-sn">${list.length}</span><span class="pa-sw">${esc(T.who)}</span></div>
      ${live.map(card).join('')}
      ${past.length?`<button class="pa-past" onclick="_bkV2.apPast=_bkV2.apPast||{};_bkV2.apPast['${T.k}']=${open?'false':'true'};bookingV2Render()">${open?'&#9662;':'&#9656;'} ${laTp('เดินทางไปแล้วแต่ยังไม่ได้อนุมัติ · {0} รายการ', past.length)}</button>${open?past.map(card).join(''):''}`:''}
    </div>`;
  };
  const histRow=(b)=>{ const ap=b.approval||{}; const ok=ap.status==='approved'; const r=String(ap.reason||''); const k=/over_cap/.test(r)||ap.totOver>0?'cap':/discount/.test(r)||(ap.discount||0)>0?'disc':r==='agent_portal'?'portal':'other'; const a=sbGetAgentFor(b); const t0=(b.trips||[])[0]||{};
    return `<div class="pa-hr" onclick="bookingV2OpenDetail('${esc(b.id)}')"><span class="pa-code sm">${esc(codeOf(b))}</span><span class="pa-hn">${esc(b.leadPax||'—')}</span><span class="pa-ha">${esc(a?a.name:'')}</span><span class="pa-ha">${esc(routeNm(t0.routeId))}${t0.date?(' · '+esc(t0.date)):''}</span>${k==='other'?'':chip(k)}<span class="pa-hres" style="color:${ok?'#0F6E56':'#A32D2D'}">${ok?('&#10003; '+laT('อนุมัติ')):('&#10007; '+laT('ไม่อนุมัติ'))}</span><span class="pa-hby">${esc(ap.approvedBy||'')} · ${esc((ap.approvedAt||'').slice(0,10))}</span></div>`; };
  const tab=(k,label,c)=>`<button class="pa-tab${sel===k?' on':''}" onclick="bookingV2ApprSet('apType','${k}')">${c?`<span class="pa-dot" style="background:${c}"></span>`:''}${label}<b>${cnt[k]||0}</b></button>`;
  const css=`<style>
    .pa{padding:18px 20px;background:#F6F8FB;font-family:Inter,'DM Sans',sans-serif;color:#000F4C;border-radius:14px}
    .pa-hd{display:flex;align-items:baseline;gap:10px;margin-bottom:12px}.pa-hd b{font-size:18px;font-weight:800;letter-spacing:.02em}.pa-hd span{font-size:12px;color:#6B7691}
    .pa-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px}
    .pa-tab{display:inline-flex;align-items:center;gap:7px;background:#fff;border:1px solid #DDE3EE;border-radius:999px;padding:7px 14px;font:600 12px Inter,'DM Sans',sans-serif;color:#44506B;cursor:pointer}
    .pa-tab b{font-size:12px;background:#EEF1F6;border-radius:999px;padding:1px 8px;color:#000F4C}.pa-tab.on{background:#000F4C;border-color:#000F4C;color:#fff}.pa-tab.on b{background:#00BCDF;color:#000F4C}
    .pa-dot{width:8px;height:8px;border-radius:50%;display:inline-block}
    .pa-sec{margin-bottom:18px}.pa-sh{display:flex;align-items:center;gap:8px;margin:0 2px 8px}.pa-st{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase}
    .pa-sn{font-size:11px;font-weight:700;background:#fff;border:1px solid #DDE3EE;border-radius:999px;padding:0 8px}.pa-sw{font-size:11px;color:#6B7691}
    .pa-card{background:#fff;border:1px solid #E3E8F1;border-left:4px solid #000F4C;border-radius:12px;padding:12px 16px;margin-bottom:10px;box-shadow:0 1px 2px rgba(0,15,76,.04)}
    .pa-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-bottom:9px;border-bottom:1px solid #EEF1F6}
    .pa-code{font-family:'DM Mono',monospace;font-weight:700;font-size:14px;color:#000F4C}.pa-code.sm{font-size:11px;min-width:128px}
    .pa-chip{font-size:11px;font-weight:700;border-radius:6px;padding:2px 9px;white-space:nowrap}
    .pa-src{font-size:11px;font-weight:600;color:#44506B;background:#F1F4F9;border-radius:6px;padding:2px 8px}.pa-src.on{color:#0B7C99;background:#fff;border:1px solid #9FE3F2}
    .pa-req{margin-left:auto;font-size:11px;color:#6B7691}.pa-req b{color:#000F4C}.pa-ago{color:#A05A1A;font-weight:600}
    .pa-grid{display:grid;grid-template-columns:1.1fr 1.1fr 1.5fr 1.3fr .7fr;gap:16px;padding:10px 0}
    .pa-grid .r{text-align:right}.pa-l{font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A94AB;margin-bottom:3px}
    .pa-v{font-size:13px;font-weight:700;color:#000F4C;line-height:1.3}.pa-s{font-size:11px;color:#6B7691;line-height:1.4;font-weight:500}.pa-amt{font-size:16px;font-family:'DM Mono',monospace}
    .pa-when{font-size:10px;font-weight:700;color:#44506B;background:#EEF1F6;border-radius:5px;padding:1px 6px;margin-left:4px}.pa-when.hot{color:#A32D2D;background:#FCEBEB}.pa-when.past{color:#7A4A00;background:#FBF0DD}
    .pa-pay{font-size:10px;font-weight:700;border-radius:5px;padding:1px 7px}.pa-pay.ok{color:#0F6E56;background:#E1F5EE}.pa-pay.mid{color:#8A5A00;background:#FBF0DD}.pa-pay.no{color:#6B7691;background:#EEF1F6}
    .pa-bot{display:flex;align-items:flex-end;gap:14px;border-top:1px solid #EEF1F6;padding-top:9px}.pa-det{flex:1;min-width:0}
    .pa-why{font-size:12px;color:#44506B;background:#F6F8FB;border-radius:8px;padding:7px 10px}.pa-why b{color:#000F4C}
    .pa-tb{border-collapse:collapse;font-size:11px;background:#F6F8FB;border-radius:8px}.pa-tb th{padding:5px 12px 2px;font-size:9px;text-transform:uppercase;letter-spacing:.06em;color:#8A94AB;text-align:left}.pa-tb td{padding:3px 12px 6px}.pa-tb .c{text-align:center}.pa-tb .m{font-family:'DM Mono',monospace}
    .pa-act{display:flex;gap:8px;flex-shrink:0}
    .pa-b{background:#fff;border:1px solid #D5DCE8;border-radius:8px;padding:7px 14px;font:600 12px Inter,'DM Sans',sans-serif;color:#000F4C;cursor:pointer}
    .pa-b.no{border-color:#E6C9C3;color:#A32D2D}.pa-b.ok{background:#0F6E56;border-color:#0F6E56;color:#fff;font-weight:700;padding:7px 20px}.pa-b[disabled]{opacity:.4;cursor:not-allowed}
    .pa-lock{font-size:11px;color:#7A4A00;margin-top:7px}
    .pa-past{background:none;border:1px dashed #C9D1E0;border-radius:10px;width:100%;text-align:left;padding:9px 14px;font:600 12px Inter,'DM Sans',sans-serif;color:#7A4A00;cursor:pointer;margin-bottom:10px}
    .pa-empty{text-align:center;color:#8A94AB;font-size:13px;padding:34px;background:#fff;border:1px dashed #DDE3EE;border-radius:12px}
    .pa-hist{background:#fff;border:1px solid #E3E8F1;border-radius:12px;overflow:hidden}.pa-ht{font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6B7691;margin:20px 2px 8px}
    .pa-hr{display:flex;align-items:center;gap:12px;padding:7px 14px;border-top:1px solid #EEF1F6;font-size:11px;cursor:pointer}.pa-hr:first-child{border-top:none}.pa-hr:hover{background:#F6F8FB}
    .pa-hn{font-weight:600;min-width:170px;color:#000F4C}.pa-ha{color:#6B7691;min-width:150px}.pa-hres{margin-left:auto;font-weight:700}.pa-hby{color:#8A94AB;min-width:150px;text-align:right}
    @media(max-width:900px){.pa-grid{grid-template-columns:1fr 1fr}.pa-grid .r{text-align:left}.pa-bot{flex-direction:column;align-items:stretch}.pa-act{justify-content:flex-end}.pa-req{margin-left:0;width:100%}.pa-ha,.pa-hby{display:none}}
  </style>`;
  const shown=TYPES.filter(T=>sel==='all'||sel===T.k).map(section).join('');
  return `${css}<div class="pa">
    <div class="pa-hd"><b>${laT('รออนุมัติ')}</b><span>${laTp('{0} รายการ · ต้องอนุมัติก่อนบุคกิ้งจะ confirm', pendAll.length)}</span></div>
    <div class="pa-tabs">${tab('all',laT('ทั้งหมด'),'')}${TYPES.filter(T=>T.k!=='other'||cnt.other).map(T=>tab(T.k,esc(T.t),T.c)).join('')}</div>
    ${shown||`<div class="pa-empty">${laT('ไม่มีรายการรออนุมัติ')}</div>`}
    ${recent.length?`<div class="pa-ht">${laT('ประวัติล่าสุด')}</div><div class="pa-hist">${recent.map(histRow).join('')}</div>`:''}
  </div>`;
}
