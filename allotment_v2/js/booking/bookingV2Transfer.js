// Transfer journeys share normal booking identity, money and van jobs. No local-only persistence.
function bookingV2TransferEsc(value){
  return String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function bookingV2TransferArg(value){
  return encodeURIComponent(String(value)).replace(/'/g,'%27');
}
function bookingV2BookingTypeSwitch(d){
  /* §bkTypeTop · the Normal / Transfer switch sits in the navy top bar (right of the title), not in its own white strip */
  const transfer=d.bookingType==='transfer_only', locked=!!_bkV2.editingId||!!d._savingTransfer;
  return `<div class="bk-type-sw" role="group" aria-label="Booking type" ${locked?'title="Booking type is fixed after creation."':''}>
    <span class="bk-type-lb">Booking type</span>
    <button type="button" class="bk-type-b ${!transfer?'on':''}" aria-pressed="${!transfer}" ${locked?'disabled':''} onclick="bookingV2SetBookingType('normal')">Normal booking</button>
    <button type="button" class="bk-type-b ${transfer?'on':''}" aria-pressed="${transfer}" ${locked?'disabled':''} onclick="bookingV2SetBookingType('transfer_only')">Transfer only</button>
  </div>`;
}
function bookingV2SetBookingType(type){
  if(_bkV2.editingId || !['normal','transfer_only'].includes(type)) return;
  const d=_bkV2.newBooking; if(!d || (d.bookingType||'normal')===type) return;
  const fields=['trips','priceMode','manualTotal','addOns','adjustments','pickupAreaId','hotelName','dropoffSame','dropoffHotelName','guides','specialMeals','altPickups','cashOnTour','_driverCollect'];
  const current=d.bookingType==='transfer_only'?'transfer':'normal';
  d._typeDrafts=d._typeDrafts||{};
  const snapshot={}; fields.forEach(k=>{if(d[k]!==undefined)snapshot[k]=JSON.parse(JSON.stringify(d[k]));});
  d._typeDrafts[current]=snapshot;
  const saved=d._typeDrafts[type==='transfer_only'?'transfer':'normal'];
  if(saved) Object.assign(d,JSON.parse(JSON.stringify(saved)));
  else if(type==='transfer_only'){
    const first=bookingV2TransferNewTrip();if(d.trips?.[0]?.pax)first.pax=JSON.parse(JSON.stringify(d.trips[0].pax));
    Object.assign(d,{trips:[first],priceMode:'manual',manualTotal:0,addOns:[],adjustments:[],
      pickupAreaId:null,hotelName:'',dropoffSame:false,dropoffHotelName:'',guides:{},specialMeals:{},altPickups:[],cashOnTour:null});
  }
  d.bookingType=type;
  bookingV2Render();
}
function bookingV2TransferNewTrip(){
  const t=bookingV2NewTrip();
  t.transfer={service:'private',pickup:'',dropoff:'',meeting_point:'',flight_number:'',vehicle_request:'',luggage:0,child_seats:0,notes:''};
  return t;
}
function bookingV2TransferSet(key,value){
  const d=_bkV2.newBooking; if(!d || d._savingTransfer) return;
  d[key]=['manualTotal','_driverCollect'].includes(key)?Number(value):value;
  if(key==='agentId')bookingV2Render();
  else bookingV2TransferRefreshSide();
}
/* §trAgentType · owner 2026-12-09 "เอเจ้น ให้พิมได้ด้วย": the agent is typed and picked from a searchable list, not a plain dropdown. */
function bookingV2TransferAgentLabel(a){ return a ? ((a.code?a.code+' · ':'')+(a.name||a.id)) : ''; }
function bookingV2TransferAgentField(d){
  const esc=bookingV2TransferEsc;
  const list=(SB_AGENTS||[]).filter(a=>a.active!==false||a.id===d.agentId);
  const cur=list.find(a=>a.id===d.agentId);
  const typed=d._agentTyped!=null?d._agentTyped:bookingV2TransferAgentLabel(cur);
  const miss=!d.agentId&&String(typed||'').trim();
  /* §trAgentDD · the same white agent picker as Normal booking (recent, top, all agents · arrows + Enter), not the browser's own list */
  return `<div class="bkv2-nb-field"><label class="bkv2-nb-label" for="bkv2-agent-input">Agent *</label>`
    +`<div class="bkv2-nb-ddwrap"><input id="bkv2-agent-input" class="bkv2-nb-input" type="text" autocomplete="off" placeholder="Type code, name or market…" value="${esc(typed)}"`
    +` oninput="bookingV2AgentDDFilter(this.value)" onfocus="bookingV2AgentDDShow()" onkeydown="bookingV2AgentDDKey(event)" onchange="bookingV2TransferAgentPick(this.value)"${cur?` style="${bookingV2AgentColBarPad(d.agentId)}"`:''}>${cur?bookingV2AgentColBar(d.agentId):''}`
    +`<div class="bkv2-nb-dd bktr-agent-dd" id="bkv2-agent-dd"></div></div>`
    +(miss?'<span class="meta" style="color:#B42318">No agent matches. Pick one from the list.</span>':'')+`</div>`;
}
function bookingV2TransferAgentPick(value){
  /* re-render removes the focused input, its blur fires onchange again: ignore that nested call */
  if(bookingV2TransferAgentPick._busy) return;
  const d=_bkV2.newBooking; if(!d || d._savingTransfer) return;
  const v=String(value||'').trim(), low=v.toLowerCase();
  const list=(SB_AGENTS||[]).filter(a=>a.active!==false||a.id===d.agentId);
  const mk=a=>(typeof SB_MARKETS!=='undefined'&&SB_MARKETS.find(m=>m.id===a.market)?.name)||a.market||'';
  const nz=x=>String(x||'').replace(/\s+/g,' ').trim().toLowerCase();
  let hit=list.find(a=>nz(bookingV2TransferAgentLabel(a))===nz(v)||nz(`[${mk(a)}] ${a.code} · ${a.name}`)===nz(v)||nz(a.code)===nz(v)||nz(a.name)===nz(v));
  if(!hit&&low){ const m=list.filter(a=>(bookingV2TransferAgentLabel(a)+' '+(a.market||'')).toLowerCase().includes(low)); if(m.length===1) hit=m[0]; }
  if(typeof bookingV2AgentDDHide==='function') bookingV2AgentDDHide();
  d.agentId=hit?hit.id:''; d._agentTyped=hit?null:v;
  bookingV2TransferAgentPick._busy=true;
  try{ const f=document.activeElement; if(f&&f.id==='bkv2-agent-input') f.blur(); bookingV2Render(); }
  finally{ bookingV2TransferAgentPick._busy=false; }
}
function bookingV2TransferPreset(t){
  return bookingV2TransferLoadProgrammes.data?.find(r=>r.route_id===t.routeId)?.preset||null;
}
function bookingV2TransferDirection(t){
  const airport=bookingV2TransferPreset(t)?.airport;
  if(!airport)return '';
  if(t.transfer.pickup===airport)return 'from_airport';
  if(t.transfer.dropoff===airport)return 'to_airport';
  return '';
}
function bookingV2TransferApplyDirection(t,direction){
  const airport=bookingV2TransferPreset(t)?.airport;
  if(!airport||!['from_airport','to_airport'].includes(direction))return;
  const previous=bookingV2TransferDirection(t);
  const hotel=previous==='from_airport'?t.transfer.dropoff:previous==='to_airport'?t.transfer.pickup:
    (direction==='from_airport'?t.transfer.dropoff:t.transfer.pickup);
  t.transfer.pickup=direction==='from_airport'?airport:hotel;
  t.transfer.dropoff=direction==='to_airport'?airport:hotel;
}
function bookingV2TransferLoadProgrammes(retry){
  const load=bookingV2TransferLoadProgrammes,O=window.laOps;
  if(retry){delete load.data;load.error='';}
  if(load.data||load.busy||load.error||!O?.enabled())return;
  load.busy=true;
  O.get('/operations/transfer-programmes').then(j=>{
    load.data=j.programmes||[];load.busy=false;
    const d=_bkV2.newBooking;
    if(d?.bookingType==='transfer_only'&&!d._savingTransfer){
      d.trips.forEach(t=>{
        if(!t.transfer.pickup&&!t.transfer.dropoff)bookingV2TransferApplyDirection(t,'from_airport');
      });
      bookingV2RenderKeep();
    }
  },err=>{
    load.busy=false;load.error=err.message||'Programme presets could not be loaded.';
    if(_bkV2.newBooking?.bookingType==='transfer_only')bookingV2RenderKeep();
  });
}
function bookingV2TransferTripSet(index,key,value){
  const d=_bkV2.newBooking; if(!d || d._savingTransfer) return;
  const t=d.trips[index]; if(!t)return;
  const direction=bookingV2TransferDirection(t);
  if((key==='transfer.pickup'&&direction==='from_airport')||(key==='transfer.dropoff'&&direction==='to_airport'))return;
  if(key==='transferDirection'){
    bookingV2TransferApplyDirection(t,value);bookingV2Render();return;
  }
  if(key.startsWith('pax.')){
    const category=key.slice(4).replace(/_fr$/,'');
    delete t.pax[category];delete t.pax[category+'_th'];
    t.pax[category+'_fr']=Math.max(0,Math.floor(Number(value)||0));
  }
  else if(key.startsWith('transfer.')){
    const k=key.slice(9);t.transfer[k]=['luggage','child_seats'].includes(k)?Math.max(0,Math.floor(Number(value)||0)):value;
   } else t[key]=value;
  if(key==='routeId'){
    if(!t.transfer.pickup&&!t.transfer.dropoff)bookingV2TransferApplyDirection(t,'from_airport');
    bookingV2Render();
  }
  else bookingV2TransferRefreshSide();
}
function bookingV2TransferAddReturn(){
  const d=_bkV2.newBooking;if(!d || d._savingTransfer)return;
  const t=JSON.parse(JSON.stringify(d.trips[d.trips.length-1]||bookingV2TransferNewTrip()));
  delete t.opsTripId;delete t.ops;delete t.aboard;
  [t.transfer.pickup,t.transfer.dropoff]=[t.transfer.dropoff,t.transfer.pickup];
  t.transfer.flight_number='';t.transfer.meeting_point='';t.pickupTime='';
  d.trips.push(t);bookingV2Render();
}
function bookingV2TransferRemove(index){
  const d=_bkV2.newBooking;if(d._savingTransfer||d.trips.length<=1)return;
  if(!confirm('Remove this journey?'))return;
  d.trips.splice(index,1);bookingV2Render();
}
/* §trLikeNormal · owner 2026-12-10 "ให้มันชิน เหมือนกับที่ User จองผ่าน Normal booking": the Transfer form follows the Normal form.
   Same section order (Agent & Voucher, journeys, Guests), same lead row with the nationality picker, − / + pax counters,
   and a Booking Review panel on the right (summary, Before you confirm, Confirm / Save Draft / Cancel) that stays beside the form. */
function bookingV2TransferStepField(i,label,key,value){
  const id='bktr-'+i+'-'+key.replace(/\./g,'-'),v=Number(value)||0,esc=bookingV2TransferEsc;
  return `<div class="bkv2-nb-field bktr-stepf"><label class="bkv2-nb-label" for="${id}">${esc(label)}</label>`
    +`<div class="bktr-step"><button type="button" tabindex="-1" aria-label="${esc(label)} −1" onclick="bookingV2TransferStep(${i},'${key}',-1)">&minus;</button>`
    +`<input id="${id}" type="number" min="0" step="1" inputmode="numeric" class="${v>0?'':'z'}" value="${v}" onfocus="this.select()" oninput="bookingV2TransferTripSet(${i},'${key}',this.value);this.classList.toggle('z',!(Number(this.value)>0))">`
    +`<button type="button" tabindex="-1" aria-label="${esc(label)} +1" onclick="bookingV2TransferStep(${i},'${key}',1)">+</button></div></div>`;
}
function bookingV2TransferStep(i,key,delta){
  const d=_bkV2.newBooking;if(!d||d._savingTransfer)return;
  const t=d.trips[i];if(!t)return;
  const current=key.startsWith('pax.')?bookingV2PaxTot(t.pax,key.slice(4).replace(/_fr$/,'')):Number(t.transfer[key.slice(9)])||0;
  const next=Math.max(0,current+delta);
  bookingV2TransferTripSet(i,key,next);
  const input=document.getElementById('bktr-'+i+'-'+key.replace(/\./g,'-'));
  if(input){input.value=next;input.classList.toggle('z',!next);}
}
/* §trArea · owner 2026-12-10 "location ต้องมี Pickup area ... ต้องการให้โชว์ในโซน": each journey carries a pickup area picked from the
   same list as Normal booking (hotel side of the journey). Picking it sets the Dispatch zone; the Transfer table shows it in the Zone column.
   Stored on the journey as transfer.area_id + transfer.area (operation-backend accepts both since the same date). */
function bookingV2TransferAreaField(i,t){
  const esc=bookingV2TransferEsc,kind='tr'+i;
  return `<div class="bkv2-nb-field"><label class="bkv2-nb-label" for="bkv2-area-input-${kind}">Pickup area <em class="bktr-hint">· sets zone</em></label>`
    +`<div class="bkv2-nb-ddwrap"><input id="bkv2-area-input-${kind}" class="bkv2-nb-input" type="text" autocomplete="off" placeholder="Type or pick an area…" value="${esc(t.transfer.area||'')}"`
    +` oninput="bookingV2AreaDDFilter('${kind}',this.value)" onfocus="bookingV2AreaDDShow('${kind}')" onkeydown="bookingV2AreaDDKey(event,'${kind}')" onblur="bookingV2TransferAreaBlur(${i})">`
    +`<div id="bkv2-area-dd-${kind}" class="bkv2-nb-dd"></div></div></div>`;
}
function bookingV2TransferAreaPick(i,label){
  const d=_bkV2.newBooking;if(!d||d._savingTransfer)return;
  const t=d.trips[i];if(!t)return;
  const areas=typeof SB_PICKUP_AREAS!=='undefined'?SB_PICKUP_AREAS:[],nz=x=>String(x||'').replace(/\s+/g,' ').trim().toLowerCase();
  const option=(typeof bookingV2AreaDDOpts==='function'?bookingV2AreaDDOpts('tr'+i):[]).find(o=>nz(o.label)===nz(label)||nz(o.name)===nz(label));
  const area=option?areas.find(a=>a.id===option.id):null;
  const input=document.getElementById('bkv2-area-input-tr'+i);
  if(!area){
    if(!nz(label)){delete t.transfer.area_id;delete t.transfer.area;}
    if(input)input.value=t.transfer.area||'';
  }else{
    t.transfer.area_id=area.id;t.transfer.area=area.name;
    if(input)input.value=area.name;
    if(area.zone&&area.zone!=='NoTransfer'&&area.zone!=='NT'&&LA_PICKUP_ZONES.includes(area.zone)){
      t.zone=area.zone;
      const zone=document.getElementById('bktr-'+i+'-zone');if(zone)zone.value=area.zone;
    }
  }
  bookingV2TransferRefreshSide();
}
function bookingV2TransferAreaBlur(i){
  /* deferred so a click on a list row (mousedown) wins */
  setTimeout(()=>{
    const input=document.getElementById('bkv2-area-input-tr'+i),t=_bkV2.newBooking?.trips?.[i];
    if(!input||!t||document.activeElement===input)return;
    if(String(input.value||'').trim()!==String(t.transfer.area||''))bookingV2TransferAreaPick(i,input.value);
  },180);
}
function bookingV2TransferChecks(d){
  const s=v=>String(v==null?'':v).trim(),list=[];
  list.push({ok:!!d.agentId,block:true,t:'Choose an agent'});
  (d.trips||[]).forEach((t,i)=>{
    const j=d.trips.length>1?'Journey '+(i+1)+' · ':'',tr=t.transfer||{};
    list.push({ok:!!t.routeId,block:true,t:j+'Choose a transfer programme'});
    list.push({ok:!!t.date&&!!s(t.pickupTime),block:true,t:j+'Set the date and pickup time'});
    list.push({ok:!!s(tr.pickup)&&!!s(tr.dropoff),block:true,t:j+'Enter pickup and drop-off'});
    list.push({ok:bookingV2PaxAllTot(t.pax)>0,block:true,t:j+'Add at least 1 passenger'});
  });
  list.push({ok:!!s(d.leadPax),block:true,t:'Enter the lead guest name'});
  list.push({ok:!!s(d.leadPhone),block:true,t:'Enter the lead guest phone'});
  return list;
}
function bookingV2TransferReviewHtml(d){
  const esc=bookingV2TransferEsc,s=v=>String(v==null?'':v).trim();
  const agent=d.agentId&&typeof sbGetAgent==='function'?sbGetAgent(d.agentId):null;
  const day=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?`${m[3]}/${m[2]}/${m[1]}`:'';};
  const summary=!agent
    ?`<div class="bktr-rv-empty">Pick an agent to see live booking review</div>`
    :`<div class="bktr-rv">
        <div class="bktr-rv-a"><b>${esc(agent.code||'')}</b>${esc(agent.name||'')}</div>
        <div class="bktr-rv-l">${s(d.leadPax)?esc(d.leadPax):'<i>Lead guest not entered</i>'}${s(d.leadPhone)?' · '+esc(d.leadPhone):''}</div>
        ${(d.trips||[]).map((t,i)=>{
          const route=(typeof ROUTES!=='undefined'?ROUTES:[]).find(r=>r.id===t.routeId),tr=t.transfer||{};
          const ad=bookingV2PaxTot(t.pax,'ad'),chd=bookingV2PaxTot(t.pax,'chd'),inf=bookingV2PaxTot(t.pax,'inf');
          const pax=[ad?ad+' AD':'',chd?chd+' CHD':'',inf?inf+' INF':''].filter(Boolean).join(' · ');
          return `<div class="bktr-rv-j"><div class="bktr-rv-jh"><span>Journey ${i+1}</span><em>${esc(day(t.date))}${s(t.pickupTime)?' · '+esc(t.pickupTime):''}</em></div>
            <div class="bktr-rv-p">${route?esc(route.name):'<i>No programme yet</i>'}</div>
            ${s(tr.area)?`<div class="bktr-rv-z">${esc(laZoneLabel(t.zone||'PK'))} · ${esc(tr.area)}</div>`:''}
            <div class="bktr-rv-w">${s(tr.pickup)?esc(tr.pickup):'<i>pickup</i>'} &rarr; ${s(tr.dropoff)?esc(tr.dropoff):'<i>drop-off</i>'}</div>
            <div class="bktr-rv-x">${pax||'<i>0 passengers</i>'}${Number(tr.luggage)?' · '+esc(tr.luggage)+' bags':''}${Number(tr.child_seats)?' · '+esc(tr.child_seats)+' child seats':''}</div></div>`;
        }).join('')}
      </div>`;
  const list=bookingV2TransferChecks(d),left=list.filter(c=>c.block&&!c.ok).length,okN=list.filter(c=>c.ok).length;
  const rows=list.filter(c=>!c.ok).sort((a,b)=>(b.block?1:0)-(a.block?1:0)).map(c=>
    `<div class="nbf-ck"><span style="background:${c.block?'#D9952B':'#C9CCD6'}">${c.block?'!':'&middot;'}</span><i style="color:${c.block?'#7A4300;font-weight:600':'#5B6170'}">${esc(c.t)}${c.block?'':' <em>reminder</em>'}</i></div>`).join('')
    +`<div class="nbf-ck"><span style="background:#2E9C78">&#10003;</span><i style="color:#3E4658">${okN} of ${list.length} checks passed</i></div>`;
  return summary+`<div class="nbf-cks" style="margin-top:12px"><div class="nbf-cks-h"><span>Before you confirm</span><b style="color:${left?'#7A4300':'#0B5A43'}">${left?left+' to fix':'ready'}</b></div>${rows}</div>`;
}
function bookingV2TransferConfirmHtml(d){
  const left=bookingV2TransferChecks(d).filter(c=>c.block&&!c.ok).length,off=!!left||!!d._transferStale;
  return `<button type="button" class="bkv2-nb-btn pri bktr-confirm" ${off?'disabled title="Finish the items under Before you confirm first"':''} onclick="bookingV2TransferSave(true)">${d._savingTransfer?'Saving…':_bkV2.editingId?'Update / confirm booking':'Confirm Booking &#10003;'}</button>`;
}
function bookingV2TransferRefreshSide(){
  if(bookingV2TransferRefreshSide._raf)return;
  const go=()=>{
    bookingV2TransferRefreshSide._raf=0;
    const d=_bkV2.newBooking;if(!d||d.bookingType!=='transfer_only')return;
    const review=document.getElementById('bktr-review-slot');if(review)review.innerHTML=bookingV2TransferReviewHtml(d);
    const confirm=document.getElementById('bktr-confirm-slot');if(confirm)confirm.innerHTML=bookingV2TransferConfirmHtml(d);
  };
  try{bookingV2TransferRefreshSide._raf=requestAnimationFrame(go);}catch(_){go();}
}
function bookingV2TransferForm(d){
  if(typeof bkNbfCSS==='function')bkNbfCSS();
  if(typeof bkNbfCSS2==='function')bkNbfCSS2();
  bookingV2TransferLoadProgrammes();
  const esc=bookingV2TransferEsc;
  const routes=(typeof ROUTES!=='undefined'?ROUTES:[]).filter(r=>r.active!==false && laIsLandRoute(r) && (r.familyId||r.family_id||r.family)==='transfer');
  const hint=text=>text?` <em class="bktr-hint">· ${esc(text)}</em>`:'';
  const field=(label,key,value,type='text',note='',placeholder='')=>{
    const id='bktr-'+key;
    return `<div class="bkv2-nb-field"><label class="bkv2-nb-label" for="${id}">${esc(label)}${hint(note)}</label><input id="${id}" class="bkv2-nb-input" type="${type}" ${type==='number'?'min="0" step="0.01"':''} ${placeholder?`placeholder="${esc(placeholder)}"`:''} value="${esc(value)}" oninput="bookingV2TransferSet('${key}',this.value)"></div>`;
  };
  const tripField=(i,label,key,value,type='text')=>{
    const id='bktr-'+i+'-'+key.replace(/\./g,'-');
    const direction=bookingV2TransferDirection(d.trips[i]);
    const locked=(key==='transfer.pickup'&&direction==='from_airport')||(key==='transfer.dropoff'&&direction==='to_airport');
    /* §trChipColor · the fixed airport box takes the colour of its Direction (blue arrival, violet departure) */
    const tone=direction==='from_airport'?'bktr-c-arr':'bktr-c-dep';
    return `<div class="bkv2-nb-field"><label class="bkv2-nb-label" for="${id}">${esc(label)}</label><input id="${id}" class="bkv2-nb-input${locked?' bktr-fixed '+tone:''}" type="${type}" ${type==='number'?'min="0" step="1"':''} ${locked?'readonly aria-readonly="true" title="Fixed by the selected programme and direction"':''} value="${esc(value)}" oninput="bookingV2TransferTripSet(${i},'${key}',this.value)">${locked?`<span class="meta bktr-fixed-note ${tone}">&#9992; Fixed airport · change Direction to reverse the journey.</span>`:''}</div>`;
  };
  /* §trChipColor · owner 2026-12-15 "ปรับสีให้เห็นความต่างของชิป": each choice box is tinted by what is picked, empty ones are dashed */
  const selectField=(label,id,options,change,tone='')=>`<div class="bkv2-nb-field"><label class="bkv2-nb-label" for="${id}">${esc(label)}</label><select id="${id}" class="bkv2-nb-input bktr-chip ${tone||'bktr-c-none'}" onchange="${change}">${options}</select></div>`;
  const dirTone=t=>({from_airport:'bktr-c-arr',to_airport:'bktr-c-dep'})[bookingV2TransferDirection(t)]||'';
  const tf=(i,t)=>({
    programme:selectField('Transfer programme *','bktr-'+i+'-programme','<option value="">Select programme</option>'+
      routes.map(r=>`<option value="${esc(r.id)}" ${t.routeId===r.id?'selected':''}>${esc(r.name)}</option>`).join(''),`bookingV2TransferTripSet(${i},'routeId',this.value)`,t.routeId?'bktr-c-prog':''),
    direction:bookingV2TransferPreset(t)?selectField('Direction','bktr-'+i+'-direction',
      (bookingV2TransferDirection(t)?'':'<option value="">Choose direction to use the fixed airport</option>')+
      [['from_airport','Airport → Hotel / address'],['to_airport','Hotel / address → Airport']].map(([value,label])=>`<option value="${value}" ${bookingV2TransferDirection(t)===value?'selected':''}>${label}</option>`).join(''),
      `bookingV2TransferTripSet(${i},'transferDirection',this.value)`,dirTone(t)):'',
    service:selectField('Service','bktr-'+i+'-service',
      ['private','shared'].map(s=>`<option ${s===t.transfer.service?'selected':''} value="${s}">${s==='private'?'Private vehicle':'Shared seats'}</option>`).join(''),`bookingV2TransferTripSet(${i},'transfer.service',this.value)`,t.transfer.service==='shared'?'bktr-c-shared':'bktr-c-private'),
    zone:selectField('Dispatch zone','bktr-'+i+'-zone',
      LA_PICKUP_ZONES.filter(z=>z!=='NoTransfer'&&z!=='NT').map(z=>`<option value="${esc(z)}" ${z===t.zone?'selected':''}>${esc(laZoneLabel(z))}</option>`).join(''),`bookingV2TransferTripSet(${i},'zone',this.value)`,'bktr-c-zone'),
  });
  const sub=(label,html,cls='')=>`<div class="bktr-grp"><div class="bktr-grp-h">${esc(label)}</div><div class="bkv2-nb-row bkv2-transfer-grid ${cls}">${html}</div></div>`;
  const code=_bkV2.editingId?(d.id||_bkV2.editingId):(d.code||'');
  const natLabel=d.leadNationality?((typeof bookingV2NatDDLabel==='function'&&bookingV2NatDDLabel(d.leadNationality))||d.leadNationality):'';
  return `<div class="bkv2-nb bkv2-nbf bkv2-transfer-form">
    <div class="bkv2-nb-topbar">
      <div class="nbf-l">
        <button class="bkv2-nb-back" ${d._savingTransfer?'disabled':''} onclick="bookingV2CloseNewBooking()">&larr; ${_bkV2.editingId?((typeof docCheckEditFrom==='function'&&docCheckEditFrom(_bkV2.editingId))?'กลับไปตรวจเอกสาร':'Back to detail'):'Back to list'}</button>
        ${code?`<div style="font-family:'DM Mono',monospace;font-size:11px">${esc(code)}</div>`:''}
        <div class="bkv2-nb-draft" style="${_bkV2.editingId?'background:#dbeafe;color:#1e40af':''}"><span class="dot" style="${_bkV2.editingId?'background:#1e40af':''}"></span>${_bkV2.editingId?'Editing':'Draft'}</div>
      </div>
      <h2 class="bkv2-nb-h1 bkv2-transfer-title"><i>LOVE ANDAMAN</i>${_bkV2.editingId?'Edit':'New'} Booking</h2>
      ${bookingV2BookingTypeSwitch(d)}
    </div>
    <fieldset style="border:0;padding:0;min-width:0" ${d._savingTransfer?'disabled':''}>
    <div class="bktr-cols">
     <div class="nbf-main">
    <div class="bkv2-nb-sec"><div class="bkv2-nb-sec-h">Agent &amp; Voucher</div>
      <div class="bkv2-nb-row bkv2-transfer-grid bktr-av">
        ${bookingV2TransferAgentField(d)}
        ${field('Voucher ref','voucherRef',d.voucherRef,'text','from agent','e.g. AT-VC-25060042')}
      </div>
      <div class="bkv2-nb-row bkv2-transfer-grid bktr-three" style="margin-top:12px">
        ${field('Booking date','bookingDate',d.bookingDate,'date','default today')}
        ${field('Submitted by','createdBy',d.createdBy||'','text','','name / initials')}
        ${field('Confirmed by','confirmedBy',d.confirmedBy||'','text','auto = ผู้ล็อกอิน','auto = ผู้ล็อกอิน')}
        ${d.agentId==='a_company'?selectField('Company purpose *','bktr-company-purpose','<option value="">Select purpose</option>'+
          ['company_guest','pr_foc','company_special'].map(p=>`<option value="${p}" ${d.companyPurpose===p?'selected':''}>${esc(p.replace(/_/g,' '))}</option>`).join(''),"bookingV2TransferSet('companyPurpose',this.value)") : ''}
        ${d.agentId==='a_staff'?field('Staff ID *','staffId',d.staffId)+selectField('Staff purpose','bktr-staff-purpose',
          ['welfare','inspection'].map(p=>`<option value="${p}" ${d.staffPurpose===p?'selected':''}>${p}</option>`).join(''),"bookingV2TransferSet('staffPurpose',this.value)") : ''}
      </div>
    </div>
    ${d.trips.map((t,i)=>{const f=tf(i,t);return `<div class="bkv2-nb-sec">
      <div class="bkv2-nb-sec-h">Journey ${i+1}${i>0?' · return / extra':''} ${d.trips.length>1?`<button type="button" class="bkv2-nb-btn bktr-rm" onclick="bookingV2TransferRemove(${i})">Remove</button>`:''}</div>
      ${i===0&&!routes.length?'<div class="bktr-warn" role="alert">No active Transfer programmes are available. Set up a land programme in the Transfer family before confirming.</div>':''}
      ${i===0&&bookingV2TransferLoadProgrammes.error?`<div class="bktr-warn" role="alert">${esc(bookingV2TransferLoadProgrammes.error)} Fields remain editable without programme presets. <button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferLoadProgrammes(true)">Retry presets</button></div>`:''}
      ${sub('Programme',f.programme+f.direction+f.service+f.zone)}
      ${sub('When',`
        ${tripField(i,'Date *','date',t.date,'date')}
        ${tripField(i,'Pickup time *','pickupTime',t.pickupTime,'time')}
        ${tripField(i,'Flight number (airport transfers)','transfer.flight_number',t.transfer.flight_number)}
        ${tripField(i,'Requested vehicle type','transfer.vehicle_request',t.transfer.vehicle_request)}`)}
      ${sub('Pax and luggage',`
        ${bookingV2TransferStepField(i,'Adults','pax.ad_fr',bookingV2PaxTot(t.pax,'ad'))}
        ${bookingV2TransferStepField(i,'Children','pax.chd_fr',bookingV2PaxTot(t.pax,'chd'))}
        ${bookingV2TransferStepField(i,'Infants','pax.inf_fr',bookingV2PaxTot(t.pax,'inf'))}
        ${bookingV2TransferStepField(i,'Bags','transfer.luggage',t.transfer.luggage)}
        ${bookingV2TransferStepField(i,'Child seats','transfer.child_seats',t.transfer.child_seats)}`,'bktr-five')}
      ${sub('Pickup and drop-off',`
        ${bookingV2TransferAreaField(i,t)}
        ${tripField(i,'Pickup location / address *','transfer.pickup',t.transfer.pickup)}
        ${tripField(i,'Drop-off location / address *','transfer.dropoff',t.transfer.dropoff)}
        ${tripField(i,'Meeting point / map link','transfer.meeting_point',t.transfer.meeting_point)}`,'bktr-where')}
      ${sub('For the driver',tripField(i,'Driver instructions','transfer.notes',t.transfer.notes),'bktr-one')}
      <div class="bktr-foot"><span class="meta">Vehicle and driver are assigned by dispatch after saving.</span>
        ${i===d.trips.length-1?'<button type="button" class="bkv2-nb-btn bktr-add" onclick="bookingV2TransferAddReturn()">+ Return / another journey (reverse locations)</button>':''}</div>
      ${i===d.trips.length-1&&(d.passengers||[]).length?`<p class="meta">Named passengers retained: ${d.passengers.map(p=>esc(p.name)).filter(Boolean).join(', ')}. Each journey's counts must cover this list.</p>`:''}
    </div>`;}).join('')}
    <div class="bkv2-nb-sec"><div class="bkv2-nb-sec-h">Guests <em class="bktr-hint" style="text-transform:none;letter-spacing:0">· lead guest</em></div>
      <div class="bktr-lead">
        <div class="bktr-lead-n"><span>1</span><b>LEAD</b></div>
        <div class="bkv2-nb-row bkv2-transfer-grid">
          ${field('Lead guest *','leadPax',d.leadPax,'text','','Lead pax name')}
          <div class="bkv2-nb-field"><label class="bkv2-nb-label" for="bkv2-nat-input-lead">Nationality</label>
            <div class="bkv2-nb-ddwrap"><input id="bkv2-nat-input-lead" class="bkv2-nb-input" type="text" placeholder="Type or pick…" autocomplete="off" value="${esc(natLabel)}" oninput="bookingV2NatDDFilter('lead', this.value)" onfocus="bookingV2NatDDShow('lead')" onkeydown="bookingV2NatDDKey(event,'lead')" onblur="bookingV2NatDDBlur('lead')">
            <div id="bkv2-nat-dd-lead" class="bkv2-nb-dd"></div></div></div>
          ${field('Phone / WhatsApp *','leadPhone',d.leadPhone,'text','','+66 ...')}
          ${field('Email','leadEmail',d.leadEmail,'email','','lead@example.com')}
        </div>
      </div>
      <div class="bktr-lead-note">Only the lead needs a phone and email.</div>
    </div>
     </div>
     <div class="bktr-side">
    <div class="bkv2-nb-sec bktr-price"><div class="bkv2-nb-sec-h">Booking Review</div>
      <div id="bktr-review-slot">${bookingV2TransferReviewHtml(d)}</div>
      <div class="bktr-money">
        ${field('Agreed total · THB','manualTotal',d.manualTotal||0,'number')}
        ${field('Driver to collect · THB (optional)','_driverCollect',d._driverCollect??d.cashOnTour?.amount??0,'number')}
      </div>
      ${field('Internal notes','notes',d.notes)}
      <div role="alert" id="transfer-save-error">${esc(d._transferError||'')}</div>
      ${d._transferStale?'<button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferReload()">Reload latest booking (discard this draft)</button>':''}
      <div id="bktr-confirm-slot" style="display:contents">${bookingV2TransferConfirmHtml(d)}</div>
      <button type="button" class="bkv2-nb-btn bktr-draft" ${!d.agentId?'disabled':''} onclick="bookingV2TransferSave(false)">Save Draft</button>
      <button type="button" class="bkv2-nb-btn ghost bktr-cancel" onclick="bookingV2CloseNewBooking()">Cancel</button>
    </div>
     </div>
    </div>
    </fieldset>
  </div>`;
}
async function bookingV2TransferSave(confirmBooking){
  const d=_bkV2.newBooking,O=window.laOps;
  if(!d||d._savingTransfer||d._transferStale)return;
  if(!O||!O.enabled()||!O.bookings){d._transferError='Operation-backend is required to save a transfer booking.';bookingV2Render();return;}
  if(typeof laGuardEdit==='function'&&!laGuardEdit('operations'))return;
  d._savingTransfer=true;d._transferError='';bookingV2Render();
  const bk=JSON.parse(JSON.stringify(d));
  bk.id=bk.id||bk.code;bk.schemaVer=2;bk.status=confirmBooking?'confirmed':'quote';bk.bookingType='transfer_only';
  bk.priceMode='manual';bk.addOns=[];bk.adjustments=[];bk.pickupSelf=false;
  if(d._driverCollect!==undefined)bk.cashOnTour=d._driverCollect!==0?{amount:d._driverCollect,currency:'THB',handling:'deduct',note:''}:null;
  // These are only compatibility labels; dispatch and vouchers use each trip's own endpoints.
  bk.hotelName=bk.trips[0]?.transfer?.pickup||'';bk.dropoffSame=false;bk.dropoffHotelName=bk.trips[0]?.transfer?.dropoff||'';
  bk.trips.forEach(t=>{t.bookingMode='seat';t.lockDraws=[];t.lockDrawSel={};t.lockUse=0;t.charterBoatId=null;t.ovn=null;t.ovnLeg=false;});
  delete bk._typeDrafts;delete bk._savingTransfer;delete bk._transferError;delete bk._driverCollect;delete bk._transferStale;
  try{
    const answer=await O.bookings.save(bk);
    O.bookings.upsert(answer);
    _bkV2.newBooking=null;_bkV2.editingId=null;_bkV2.detailId=bk.id;
    if(typeof bookingV2ClearEditLock==='function')bookingV2ClearEditLock(bk.id);
    bookingV2Render();
    if(typeof docCheckBackFromEdit==='function')docCheckBackFromEdit(bk.id);   /* §dcEditBack */
  }catch(e){
    d._savingTransfer=false;d._transferError=e.message||'Booking not saved';
    if(e.code==='stale_version')d._transferStale=true;
    else if(bk.opsId){d.opsId=bk.opsId;d.opsVersion=bk.opsVersion;}
    O.fail('Transfer booking not saved',e);bookingV2Render();
  }
}
async function bookingV2TransferReload(){
  const d=_bkV2.newBooking;if(!d||!confirm('Discard this draft and reload the latest booking?'))return;
  try{
    await window.laOps.bookings.reload(d.id);
    _bkV2.newBooking=null;bookingV2EditBooking(d.id);
  }catch(e){window.laOps.fail('Booking could not be reloaded',e);}
}
/* §trVcDoc (2026-12-15) · owner: the Transfer voucher uses the same layout as the boat booking voucher (bkVcDoc)
   - only the header is Transfer orange; everything else keeps the booking voucher's standard colours (owner 2026-12-15).
   Inline styles only: the sheet is cloned off-screen at 900px for Copy / Save. */
function bookingV2TransferVoucher(bk,mode){
  const esc=bookingV2TransferEsc,s=v=>String(v==null?'':v).trim();
  const guest=mode==='guest';
  const NAVY='#0B1E5B',OR='#EA580C',ORD='#D66034',CY='#00B4E0',BOX='#EEF2F8',MUT='#6B7693',SUB='#3E4A6B',LINE='#DCE3EC',YEL='#FFE45C';
  const MONO="font-family:'DM Mono',monospace;";
  const LAB='font-size:10.5px;font-weight:700;letter-spacing:.09em;color:'+MUT+';text-transform:uppercase;';
  const money=n=>'฿'+Math.round(+n||0).toLocaleString('en-US');
  const PT=(px,k)=>typeof bookingV2PaxTot==='function'?(bookingV2PaxTot(px||{},k)||0)
    :Object.keys(px||{}).filter(x=>x===k||x.indexOf(k+'_')===0).reduce((a,x)=>a+(+px[x]||0),0);
  const fmtDate=d=>typeof bkVcDate==='function'?bkVcDate(d):s(d);
  const fmtTime=d=>typeof bkVcTime==='function'?bkVcTime(d):'';
  const trips=bk.trips||[];
  const code=typeof bookingV2DisplayCode==='function'?bookingV2DisplayCode(bk):bk.id;
  const vref=s(bk.voucherRef);
  const st=s(bk.status),stLbl=typeof bookingV2StatusLabel==='function'?bookingV2StatusLabel(st):st;
  const stBad=/cancel|reject/.test(st),stWait=/pending|quote/.test(st);
  const agent=typeof sbGetAgentFor==='function'?sbGetAgentFor(bk):null;
  const isB2C=bk.agentId==='a_b2c'||bk.channelType==='b2c';
  const agName=(agent&&agent.name)||(isB2C?'Direct booking':'Walk-in / Direct');
  let by=s(bk.confirmedBy||bk.createdBy);if(by==='b2c_sync')by='';
  const when=bk.confirmedAt||bk.bookingDate||bk.createdAt||'',whenT=fmtTime(when);
  let paxAll=0;trips.forEach(t=>{const n=PT(t.pax,'ad')+PT(t.pax,'chd')+PT(t.pax,'inf')+PT(t.pax,'foc');if(n>paxAll)paxAll=n;});
  const leadBits=[bk.leadPhone,bk.leadEmail,bk.leadNationality,paxAll?(paxAll+' guest'+(paxAll===1?'':'s')):''].filter(x=>s(x));
  /* direction + service tags keep their own colours, same tones as the form chips (§trChipColor) · owner 2026-12-15 */
  const DIR={from_airport:{t:'\u2708 Arrival \u00b7 Airport \u2192 Hotel',bg:'#E0F2FE',fg:'#075985'},to_airport:{t:'Departure \u00b7 Hotel \u2192 Airport \u2708',bg:'#EDE9FE',fg:'#5B21B6'}};
  const dirOf=t=>{let d='';try{d=bookingV2TransferDirection(t);}catch(_){}
    if(d)return d;const tr=t.transfer||{},ap=/airport|\bHKT\b/i;
    if(ap.test(s(tr.pickup))&&!ap.test(s(tr.dropoff)))return 'from_airport';
    if(ap.test(s(tr.dropoff))&&!ap.test(s(tr.pickup)))return 'to_airport';return '';};
  const tag=(txt,bg,fg)=>'<span style="padding:3px 10px;border-radius:6px;background:'+bg+';font-size:12.5px;font-weight:600;color:'+fg+'">'+esc(txt)+'</span>';

  const tripRows=trips.map((t,i)=>{
    const tr=t.transfer||{},r=typeof ROUTES!=='undefined'?ROUTES.find(x=>x.id===t.routeId):null;
    const dir=DIR[dirOf(t)],svc=s(tr.service),rc=(r&&r.color)||CY;
    const ad=PT(t.pax,'ad'),ch=PT(t.pax,'chd'),inf=PT(t.pax,'inf'),foc=PT(t.pax,'foc');
    let dow='';try{const _d=new Date(t.date+'T12:00:00');if(!isNaN(_d.getTime()))dow=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][_d.getDay()];}catch(_){}
    const tm=s(t.pickupTime);
    const cell=(l,n)=>'<span style="flex:1;text-align:center"><span style="display:block;font-size:10px;font-weight:700;letter-spacing:.06em;color:'+MUT+'">'+l+'</span>'
      +'<span style="display:block;'+MONO+'font-size:15px;font-weight:500;color:'+(n?NAVY:'#B4BDCF')+'">'+(n||'·')+'</span></span>';
    const paxBox='<div style="display:flex;align-items:center;border-radius:8px;background:'+BOX+';padding:5px 4px">'+cell('ADULT',ad)+cell('CHILD',ch)+cell('INFANT',inf)+cell('FOC',foc)+cell('TOTAL',ad+ch+inf+foc)+'</div>';
    const place=(lab,v,col)=>'<div style="flex:1;min-width:0"><div style="'+LAB+(col?'color:'+col+';':'')+'">'+lab+'</div>'
      +'<div style="margin-top:1px;font-size:18px;font-weight:700;line-height:1.25">'+(esc(v)||'<span style="color:#B4BDCF">not set</span>')+'</div></div>';
    const extra=[s(tr.flight_number)?'Flight '+s(tr.flight_number):'',s(tr.meeting_point)?'Meet: '+s(tr.meeting_point):'',
      s(tr.vehicle_request)?'Vehicle: '+s(tr.vehicle_request):'',(+tr.luggage>0)?(+tr.luggage+' bag'+(+tr.luggage===1?'':'s')):'',
      (+tr.child_seats>0)?(+tr.child_seats+' child seat'+(+tr.child_seats===1?'':'s')):''].filter(Boolean);
    const zone=s(tr.area);
    const route='<div style="margin-top:10px;padding:10px 14px;border-radius:8px;background:#F4F6FA;display:flex;gap:14px;align-items:center">'
      +place('Pickup',tr.pickup)
      +'<div style="flex:none;font-size:20px;font-weight:700;color:'+CY+'">&rarr;</div>'
      +place('Drop-off',tr.dropoff)
      +'<div style="flex:none;text-align:center;white-space:nowrap;padding:6px 14px;border-radius:8px;background:'+YEL+'"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#5E4300">PICKUP TIME</div>'
        +'<div style="'+MONO+'font-size:18px;font-weight:500;color:'+NAVY+'">'+(esc(tm)||'to be confirmed')+'</div></div>'
      +'</div>';
    const info=(extra.length||zone)?('<div style="margin-top:7px;font-size:13px;color:'+SUB+'">'+[zone?'Zone · '+zone:'',...extra].filter(Boolean).map(esc).join(' · ')+'</div>'):'';
    const note=s(tr.notes)?('<div style="margin-top:7px;padding:7px 12px;border-radius:8px;background:#FFF8E0;color:#5E4300;font-size:13px;white-space:pre-wrap">'+esc(tr.notes)+'</div>'):'';
    return '<div style="display:grid;grid-template-columns:5px minmax(0,1fr);gap:14px;padding:14px 0;border-bottom:1px solid '+LINE+'">'
      +'<div style="border-radius:3px;background:'+rc+'"></div><div>'
      /* programme name is the headline of the journey: big and on its own line (owner 2026-12-15) */
      +'<div style="font-size:11.5px;font-weight:800;letter-spacing:.1em;color:'+MUT+'">JOURNEY '+(i+1)+'</div>'
      +'<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:2px">'
        +'<span style="font-size:23px;font-weight:800;line-height:1.2;letter-spacing:-.01em">'+esc((r&&r.name)||t.routeId||'Transfer')+'</span>'
        +(dir?tag(dir.t,dir.bg,dir.fg):'')
        +(svc?tag(svc.charAt(0).toUpperCase()+svc.slice(1),svc==='shared'?'#CCFBF1':'#E0E7FF',svc==='shared'?'#134E4A':'#1E1B4B'):'')+'</div>'
      +'<div style="display:grid;grid-template-columns:1fr 1.6fr;gap:12px;margin-top:10px;align-items:start">'
        +'<div><div style="'+LAB+'">Transfer date</div><div style="display:inline-block;margin-top:2px;padding:2px 9px;border-radius:6px;background:'+YEL+';'+MONO+'font-size:17px;font-weight:500;color:'+NAVY+'">'+esc(fmtDate(t.date)||'—')+'</div>'
          +(dow?('<div style="font-size:12px;color:'+MUT+'">'+dow+'</div>'):'')+'</div>'
        +paxBox
      +'</div>'+route+info+note+'</div></div>';
  }).join('')||('<div style="padding:18px;text-align:center;color:'+MUT+'">No journey on this booking</div>');

  const cot=(bk.cashOnTour&&+bk.cashOnTour.amount>0)?+bk.cashOnTour.amount:0;
  const cotCur=(bk.cashOnTour&&bk.cashOnTour.currency&&bk.cashOnTour.currency!=='THB')?(bk.cashOnTour.currency+' '):'฿';
  const cotTxt=cot?(cotCur+Math.round(cot).toLocaleString('en-US')):'';
  const cotHtml=cot?('<div style="margin-top:12px;padding:9px 14px;border:1.5px dashed #C4611A;border-radius:8px;background:#FFF8EC;color:#7A4300;font-size:13.5px"><b>Driver to collect · '+esc(cotTxt)+'</b> — the guest pays the driver on the day.</div>'):'';

  const TY={AD:'Adult',CHD:'Child',INF:'Infant',FOC:'FOC'};
  const gl=[];if(s(bk.leadPax))gl.push({name:bk.leadPax,tag:'(lead)',type:'',nat:bk.leadNationality||''});
  (bk.passengers||[]).forEach(p=>{if(p&&s(p.name))gl.push({name:p.name,tag:'',type:TY[String(p.type||'').toUpperCase()]||p.type||'',nat:p.nationality||''});});
  const GMAX=10,gAll=typeof bkVcAllNames==='function'&&bkVcAllNames(bk),gMore=(!gAll&&gl.length>GMAX)?(gl.length-GMAX):0;
  const guestsHtml='<div style="'+LAB+'">Guests'+(gl.length>GMAX?(' · '+gl.length):'')+'</div>'+(gl.length?(gMore?gl.slice(0,GMAX):gl).map((g,i)=>
      '<div style="display:flex;gap:12px;padding:7px 0;border-bottom:1px dashed '+LINE+';font-size:14px"><span style="width:18px;color:'+MUT+'">'+(i+1)+'.</span>'
      +'<span style="flex:1;font-weight:600">'+esc(g.name)+(g.tag?(' <span style="font-weight:400;color:'+MUT+'">'+g.tag+'</span>'):'')+'</span>'
      +'<span style="width:60px;color:'+SUB+'">'+esc(g.type)+'</span><span style="width:90px;text-align:right;color:'+SUB+'">'+esc(g.nat)+'</span></div>').join('')
      +(gMore?('<div style="padding:8px 0;font-size:13.5px;font-weight:600;color:'+SUB+'">+ '+gMore+' more guest'+(gMore===1?'':'s')+'</div>'):'')
    :('<div style="padding:7px 0;font-size:13px;color:'+MUT+'">No guest names on this booking</div>'));
  const reqHtml=s(bk.notes)?('<div style="margin-top:14px;'+LAB+'">Requests</div><div style="margin-top:5px;padding:9px 14px;border-radius:8px;background:#FFF8E0;color:#5E4300;font-size:13.5px;line-height:1.6;white-space:pre-wrap">'+esc(s(bk.notes))+'</div>'):'';

  let side='';
  if(!guest){
    const total=typeof acctBookingTotal==='function'?acctBookingTotal(bk):(+bk.total||0);
    const ps=bk.paymentSnapshot||{};
    const pill=(String(ps.method||bk.payment||'').toUpperCase()+((+ps.netDays)?(' · NET '+(+ps.netDays)):'')).trim();
    side='<div style="padding:14px 16px 16px;border-radius:12px;background:'+BOX+'">'
      +'<div style="display:flex;align-items:center;gap:8px"><span style="font-size:13px;font-weight:800;letter-spacing:.1em">BILLING</span>'
        +(pill?('<span style="margin-left:auto;padding:2px 9px;border-radius:10px;background:'+NAVY+';color:#fff;'+MONO+'font-size:10.5px;letter-spacing:.06em">'+esc(pill)+'</span>'):'')+'</div>'
      +'<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;padding:10px 0 6px;border-top:2px solid '+CY+';font-size:16px;font-weight:800"><span>Billing total</span><span style="'+MONO+'font-weight:500">'+money(total)+'</span></div>'
      +(isB2C?'':('<div style="font-size:12px;color:'+SUB+';line-height:1.5">Billed to '+esc(agName)+'.</div>'))
      +(cot?('<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed #C9D2E0;font-size:13px;color:#7A4300;font-weight:600"><span>Driver to collect</span><span style="'+MONO+'">'+esc(cotTxt)+'</span></div>'):'')
      +'</div>';
  }else if(cot){
    side='<div style="padding:14px 16px 16px;border-radius:12px;background:'+BOX+'"><div style="font-size:13px;font-weight:800;letter-spacing:.1em">ON THE DAY</div>'
      +'<div style="display:flex;justify-content:space-between;margin-top:8px;padding:8px 0;border-top:2px solid '+CY+';font-size:14px;font-weight:700;color:#7A4300"><span>Pay the driver</span><span style="'+MONO+'font-weight:500">'+esc(cotTxt)+'</span></div>'
      +'<div style="font-size:12.5px;color:'+SUB+';line-height:1.5">Cash to the driver. Everything else is arranged through '+esc(agName)+'.</div></div>';
  }

  return '<div class="bkvc2-doc" style="width:900px;box-sizing:border-box;background:#fff;color:'+NAVY+';font-family:\'DM Sans\',\'IBM Plex Sans Thai\',sans-serif;border-radius:14px;overflow:hidden;text-align:left;line-height:1.35">'
    +'<div style="display:flex;align-items:center;gap:14px;padding:16px 28px;background:'+ORD+';color:'+NAVY+';border-bottom:5px solid '+YEL+'">'
      +'<div><div style="font-size:21px;font-weight:800;letter-spacing:.1em;line-height:1.1">LOVE ANDAMAN</div><div style="font-size:12px;font-style:italic;font-weight:600;color:'+NAVY+'">Your experience, Our Passion</div></div>'
      +'<div style="margin-left:auto;text-align:right"><div style="font-size:13px;font-weight:700;letter-spacing:.14em">TRANSFER CONFIRMATION</div>'
        +'<div style="margin-top:3px;display:inline-block;padding:2px 10px;border-radius:10px;background:'+YEL+';color:'+NAVY+';font-size:11px;font-weight:800;letter-spacing:.1em">'+(guest?'GUEST COPY':'AGENT COPY')+'</div></div></div>'
    +'<div style="display:grid;grid-template-columns:'+(vref?'1.25fr 1fr 1fr':'1.25fr 1fr')+';border-bottom:1px solid '+LINE+'">'
      +'<div style="padding:14px 28px;min-width:0"><div style="'+LAB+'">'+(vref?'Agent voucher no.':'Love Andaman booking no.')+'</div><div style="margin-top:2px;'+MONO+'font-size:25px;font-weight:500;color:#C8102E;overflow-wrap:anywhere;line-height:1.15">'+esc(vref||code||'—')+'</div></div>'
      +(!vref?'':('<div style="padding:14px 18px;border-left:1px solid '+LINE+';min-width:0"><div style="'+LAB+'">Love Andaman booking no.</div><div style="margin-top:5px;'+MONO+'font-size:18px;font-weight:500;overflow-wrap:anywhere">'+esc(code||'—')+'</div></div>'))
      +'<div style="padding:14px 18px;border-left:1px solid '+LINE+';min-width:0"><div style="'+LAB+'color:'+(stBad?'#C8102E':(stWait?'#9A5B00':MUT))+'">'+esc(stLbl||'—')+'</div>'
        +'<div style="margin-top:5px;font-size:14px;font-weight:600">'+esc(fmtDate(when)||'—')+(whenT?(' · '+whenT):'')+'</div>'+(by?('<div style="font-size:12px;color:'+MUT+'">by '+esc(by)+'</div>'):'')+'</div></div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;border-bottom:2px dashed '+LINE+'">'
      +'<div style="padding:14px 28px 16px;min-width:0"><div style="'+LAB+'">Booked by'+(isB2C?'':' (agent)')+'</div><div style="margin-top:3px;font-size:18px;font-weight:700">'+esc(agName)+'</div></div>'
      +'<div style="padding:14px 18px 16px;border-left:1px solid '+LINE+';min-width:0"><div style="'+LAB+'">Lead guest</div><div style="margin-top:3px;font-size:18px;font-weight:700">'+(esc(bk.leadPax)||'—')+'</div>'
        +(leadBits.length?('<div style="margin-top:4px;font-size:13px;color:'+SUB+';overflow-wrap:anywhere">'+leadBits.map(esc).join(' · ')+'</div>'):'')+'</div></div>'
    +'<div style="padding:16px 28px 4px">'
      +'<div style="display:flex;align-items:center;gap:10px;height:36px;padding:0 16px;border-radius:8px;background:#E3F6FB"><span style="width:7px;height:7px;border-radius:4px;background:'+CY+'"></span><span style="font-size:13px;font-weight:800;letter-spacing:.1em">JOURNEYS</span>'
        +'<span style="margin-left:auto;font-size:12.5px;color:'+SUB+'">'+trips.length+' journey'+(trips.length===1?'':'s')+(paxAll?(' · '+paxAll+' guest'+(paxAll===1?'':'s')):'')+'</span></div>'
      +tripRows+cotHtml+'</div>'
    +'<div style="display:grid;grid-template-columns:'+(side?'minmax(0,1fr) 290px':'minmax(0,1fr)')+';gap:20px;padding:16px 28px 20px;align-items:start"><div>'+guestsHtml+reqHtml+'</div>'+side+'</div>'
    +'<div style="padding:10px 28px 12px;background:#F4F6FA;border-top:1px solid '+LINE+';font-size:11.5px;color:'+SUB+';display:flex;gap:16px"><span>LOVE ISLAND CO.,LTD. · T.TALAD NUEA, A.MUENG, PHUKET 83000 · MOBILE +66 (0)887654678</span>'
      +'<span style="margin-left:auto;white-space:nowrap">'+(vref?'Please quote the voucher no. on the day of travel':'')+'</span></div>'
  +'</div>';
}
function bookingV2TransferDay(retry){
  const O=window.laOps;if(!O||!O.enabled())return '';
  const date=bookingV2Tab2ActiveDate(),cache=bookingV2TransferDay.cache||(bookingV2TransferDay.cache={});
  if(!bookingV2TransferDay.listening){
    bookingV2TransferDay.listening=true;
    O.onWrite(()=>{Object.values(cache).forEach(e=>{e.stale=true;});});
  }
  if(retry)delete cache[date];
  let e=cache[date];
  if(!e || e.stale&&!e.busy&&!e.error){
    e=cache[date]=Object.assign(e||{},{busy:true,stale:false});
    O.get('/operations/transfer-bookings',{date}).then(j=>{
      e.data=j;e.busy=false;e.error='';
      (j.bookings||[]).forEach(b=>O.bookings.upsert(b));
      if(_bkV2.tab==='bytrip'&&!_bkV2.newBooking&&!_bkV2.detailId&&bookingV2Tab2ActiveDate()===date){
        const redraw=()=>bookingV2RenderKeep();
        if(typeof bookingV2RedrawAfterLoad==='function')bookingV2RedrawAfterLoad(()=>bookingV2Tab2ActiveDate()===date);
        else redraw();
      }
    },err=>{
      e.busy=false;e.error=err.message||'Transfers could not be loaded';
       if(_bkV2.tab==='bytrip'&&!_bkV2.newBooking&&!_bkV2.detailId&&bookingV2Tab2ActiveDate()===date){
         if(typeof bookingV2RedrawAfterLoad==='function')bookingV2RedrawAfterLoad(()=>bookingV2Tab2ActiveDate()===date);
         else bookingV2RenderKeep();
       }
    });
  }
   return e;
}
function bookingV2TransferGroups(date,filters){
  const e=bookingV2TransferDay(),groups={};
  /* §trOffByTrip (2026-12-09) · owner: Transfer only bookings live on "Booking – Transfer / City Tour" only.
     The marine Booking page keeps no Transfer table (pax never mix with boat trips); it shows a chip instead (bookingV2TransferDayCount). */
  if(typeof _bkV2CityTourOnly!=='undefined'&&!_bkV2CityTourOnly)return groups;
  if(_bkV2.boatAssignMode||!e?.data)return groups;
  (e.data.bookings||[]).forEach(b=>{
    const bk=SB_BOOKINGS.find(x=>x.opsId===b.id);
    if(!bk)return;
    (b.trips||[]).filter(t=>t.service_date===date).forEach(t=>{
      const route=ROUTES.find(r=>r.id===t.route_id);
      if(typeof laRouteIdOk==='function'&&!laRouteIdOk(t.route_id))return;
      if(filters.pierF!=='all'&&route?.pier!==filters.pierF)return;
      if(filters.famF&&bookingV2RouteFamily(t.route_id)?.id!==filters.famF)return;
      if(filters.routeF&&t.route_id!==filters.routeF)return;
      if(filters.sales&&typeof bookingV2SalesRowOk==='function'&&!bookingV2SalesRowOk({bk}))return;
      if(!filters.hit({bk}))return;
      (groups[t.route_id]||(groups[t.route_id]=[])).push({b,bk,t});
    });
  });
  return groups;
}
/* §trOffByTrip · what the marine By trip chip says: bookings with a journey on this day, and live journeys without a vehicle */
function bookingV2TransferDayCount(date,pierF){
  const e=bookingV2TransferDay(),out={n:0,un:0,ready:!!e?.data};
  if(!e?.data)return out;
  const dead=['cancelled','rejected','cancelled_weather'];
  (e.data.bookings||[]).forEach(b=>{
    const ts=(b.trips||[]).filter(t=>t.service_date===date&&(typeof laRouteIdOk!=='function'||laRouteIdOk(t.route_id))
      &&(!pierF||pierF==='all'||ROUTES.find(r=>r.id===t.route_id)?.pier===pierF));
    if(!ts.length||dead.includes(b.status))return;
    out.n++;
    if(['quote','draft','completed'].includes(b.status))return;
    ts.forEach(t=>{if(!t.operations?.van_parts?.[0]?.group?.van_id)out.un++;});
  });
  return out;
}
/* §trProg (2026-12-09) · owner: the Programmes card on Booking – Transfer / City Tour lists the day's Transfer only journeys
   (it said "No programme on this day" next to "1 booking · 1 pax"). One row per transfer route, from the same server answer as the table. */
function bookingV2TransferProgSummary(date,pierF){
  const e=bookingV2TransferDay(),by={};
  if(!e?.data)return [];
  const dead=['cancelled','rejected','cancelled_weather'];
  (e.data.bookings||[]).forEach(b=>{
    if(dead.includes(b.status))return;
    (b.trips||[]).filter(t=>t.service_date===date&&(typeof laRouteIdOk!=='function'||laRouteIdOk(t.route_id))
      &&(!pierF||pierF==='all'||ROUTES.find(r=>r.id===t.route_id)?.pier===pierF)).forEach(t=>{
      const o=by[t.route_id]||(by[t.route_id]={rid:t.route_id,name:ROUTES.find(r=>r.id===t.route_id)?.name||t.route_id,bk:new Set(),journeys:0,pax:0,un:0,first:''});
      o.bk.add(b.id);o.journeys++;o.pax+=(t.pax_total||0);
      if(!['quote','draft','completed'].includes(b.status)&&!t.operations?.van_parts?.[0]?.group?.van_id)o.un++;
      const tm=String(t.pickup_time||'').slice(0,5);
      if(tm&&(!o.first||tm<o.first))o.first=tm;
    });
  });
  return Object.values(by).map(o=>Object.assign(o,{bookings:o.bk.size})).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
}
function bookingV2TransferOpenPage(date){
  if(typeof laOpenBooking==='function')laOpenBooking({citytour:true,tab:'bytrip',date,route:null});
}
// Use the existing By-trip bands, columns and scroll container, not a second day table.
// Dispatch always addresses a stable trip ID, never booking+date.
function bookingV2TransferTripGroup(date,rid,rows,{vanMode,rcMode,agencyTh,zoneTh,compare}){
  const esc=bookingV2TransferEsc,e=bookingV2TransferDay.cache[date],data=e.data;
  const route=ROUTES.find(r=>r.id===rid),color=bookingV2RouteFamily(rid)?.color||'#1683C7';
  const cols=18-(vanMode?3:0)+(rcMode?1:0),dash='<span class="t2-dim">—</span>';
  const live=r=>!['cancelled','rejected','cancelled_weather'].includes(r.b.status);
  const px=(r,k)=>bookingV2PaxTot(r.t.pax||{},k);
  const total=(list,k)=>list.filter(live).reduce((s,r)=>s+px(r,k),0);
  const pax=list=>list.filter(live).reduce((s,r)=>s+(r.t.pax_total||0),0);
  const vehicle=(r)=>{
    const {b,t}=r,group=t.operations?.van_parts?.[0]?.group;
    const van=(data.vans||[]).find(v=>v.id===group?.van_id);
    if(!vanMode||!live(r)||['quote','draft','completed'].includes(b.status))return esc(van?.name||'Unassigned');
    /* §trVanPick (2026-12-18) · owner: "ปรับสีการเลือกให้โดดเด่นขึ้น" · ช่องเลือกรถเป็นปุ่มสี: มีรถ = สีของรถ ตัวหนา
       ยังไม่มีรถ = กรอบแดง ⚠ "เลือกรถ" (เหมือนช่องรถของกรุ๊ปบนหน้า Booking เรือ · vgb-f v need) */
    const vc=van?.color||'#1E6B3A';
    return `<span class="bktr-vpick ${van?'sel':'need'}" style="--vc:${esc(vc)}">${van?'<i class="d"></i>':'<b class="w">&#9888;</b>'}<select aria-label="Assign vehicle to journey" onchange="bookingV2TransferAssign('${esc(date)}',decodeURIComponent('${bookingV2TransferArg(t.id)}'),this.value)">
      <option value="">${van?esc(van.name)+' · เปลี่ยนรถ':'ยังไม่จัดรถ · เลือกรถ'}</option>
      ${group?.van_id?'<option value="__clear__">Clear vehicle assignment</option>':''}
      ${(data.vans||[]).filter(v=>(data.vehicle_pool||[]).some(p=>p.van_id===v.id&&p.usable&&p.route_ids.includes(rid))).map(v=>`<option value="${esc(v.id)}">${esc(v.name)} · ${v.capacity} seats</option>`).join('')}
      ${t.transfer?.service==='shared'?(data.groups||[]).filter(g=>g.route_id===rid&&g.zone===t.zone&&g.id!==group?.id).map(g=>`<option value="group:${esc(g.id)}">Join shared run ${g.number}</option>`).join(''):''}</select></span>`;
  };
  let body=`<tr class="t2-pband" style="--pc:${esc(color)}"><td colspan="3" class="pl"><div class="pw"><span class="pd"></span><span class="pn">LOVE Andaman · Transfer</span><span class="pt">${esc(route?.name||rid)}</span></div></td>
    ${['ad','chd','inf','foc'].map(k=>`<td class="pp">${total(rows,k)}</td>`).join('')}<td colspan="${cols-7}" class="pr"><div class="pw">${pax(rows)} pax · ${rows.length} journeys</div></td></tr>`;
  const zones=[...new Set(rows.map(r=>r.t.zone||'PK'))];
  zones.forEach(zone=>{
    const list=rows.filter(r=>(r.t.zone||'PK')===zone);
    body+=`<tr class="t2-zband"><td colspan="${cols}" style="--zc:${bookingV2ZoneColor(zone)}"><div class="zw"><span class="zkind">Zone</span><span class="znm">${esc(laZoneLabel(zone))}</span><span class="zsub">${list.length} journeys · ${pax(list)} pax</span></div></td></tr>`;
    const runs=new Map();
    list.sort((a,b)=>(compare?compare(a,b):0)||String(a.t.pickup_time||'').localeCompare(String(b.t.pickup_time||''))).forEach(r=>{
      const key=r.t.operations?.van_parts?.[0]?.group?.id||'';
      if(!runs.has(key))runs.set(key,[]);
      runs.get(key).push(r);
    });
    runs.forEach((members,key)=>{
      const group=members[0].t.operations?.van_parts?.[0]?.group;
      const van=(data.vans||[]).find(v=>v.id===group?.van_id);
      const vd=(data.van_days||[]).find(v=>v.van_id===van?.id);
      /* §trUnBlock (2026-12-18) · owner: "ควรทำให้เห็นว่าอันไหนยังไม่จัดรถ ให้เหมือนกับของบุคกิ้งเรือ"
         ใช้การ์ดแดงชุดเดียวกับหน้า Booking เรือ (§unBlock: t2-unsp / t2-unhd / t2-unassigned / t2-un-last)
         นับเฉพาะใบที่ต้องจัดจริง (ไม่นับใบยกเลิก / quote / draft / completed) · กรุ๊ปที่ยังไม่มีรถก็นับว่ายังไม่จัด */
      const need=r=>live(r)&&!['quote','draft','completed'].includes(r.b.status);
      const noVan=!van, waiting=noVan?members.filter(need):[];
      if(noVan&&waiting.length){
        body+=`<tr class="t2-unsp"><td colspan="${cols}"></td></tr><tr class="t2-unhd"><td colspan="${cols}"><span class="t">&#9888; ${group?'Group '+esc(group.number)+' · ยังไม่มีรถ':'ยังไม่จัดรถ'}</span><span class="n">${waiting.length} journeys · ${pax(waiting)} pax</span><span class="m">ลูกค้าจะไม่มีรถไปรับ — เลือกรถก่อนปิดวัน</span>${vanMode?'<span class="h">เลือกรถในช่อง Group / vehicle ของแถวด้านล่าง</span>':'<button type="button" class="b" onclick="event.stopPropagation();if(!_bkV2.vanAssignMode)bookingV2ToggleVanMode()">จัดรถ</button>'}</td></tr>`;
      } else {
        body+=`<tr class="${key?'vgb '+(van?'on':'off'):'t2-unhd'}"><td colspan="${cols}"><b>${group?'Group '+esc(group.number)+' · '+esc(van?.name||'Unassigned vehicle'):'Unassigned'}</b> · ${members.length} journeys · ${pax(members)} pax ${van?' · '+esc(vd?.driver||van.driver||'')+' '+esc(vd?.driver_phone||van.driver_phone||''):''}</td></tr>`;
      }
      const lastWait=waiting[waiting.length-1];
      members.forEach(r=>{
        const {b,bk,t}=r,id=b.external_id||b.id,open=`bookingV2OpenDetail(decodeURIComponent('${bookingV2TransferArg(id)}'))`;
        const agent=SB_AGENTS.find(a=>a.id===bk.agentId);
        const td=(value,cls='')=>`<td class="${cls}">${value||dash}</td>`;
        const unCls=waiting.includes(r)?(' t2-unassigned'+(r===lastWait?' t2-un-last':'')):'';
        body+=`<tr class="t2-row t2-transfer-row${unCls}" data-trip-id="${esc(t.id)}" data-rid="${esc(rid)}"${live(r)?'':' style="opacity:.5;text-decoration:line-through"'}>
          ${td(`<button class="bkv2-nb-btn" title="${esc(b.voucher_ref||b.code||id)}" onclick="${open}">${esc(b.voucher_ref||b.code||id)}</button>`,'t2-vc')}
          ${td(esc(agent?.name||bk.agentName),'t2-ag')}${td(`<span class="t2-lead">${esc(b.lead_pax)}</span><div class="meta">${esc(t.transfer?.service)} · ${esc(b.status)}</div>`,'t2-cu')}
          ${['ad','chd','inf','foc'].map(k=>td(String(px(r,k)),'t2-c t2-mono')).join('')}
          ${td(esc(t.pickup_text||t.pickup_time))}${vanMode?td(vehicle(r),'t2-c'):''}
          ${td(esc(t.transfer?.pickup),'t2-pk')}${td(esc(bk.roomNumber),'t2-c')}${td(esc(t.transfer?.area||laZoneLabel(zone)))}
          ${td(esc(t.transfer?.dropoff))}${vanMode?'':td('')}
          ${td(`<span title="${esc([t.transfer?.flight_number,t.transfer?.notes].filter(Boolean).join(' · '))}">${esc([t.transfer?.flight_number,t.transfer?.notes].filter(Boolean).join(' · '))}</span>`,'t2-req')}
          ${vanMode?'':td(esc(bk.paymentStatus))+td(esc(t.subtotal?.toLocaleString?.()??''),'t2-r')+td(`<button class="bkv2-nb-btn" onclick="${open}">VC</button>`,'t2-c')}
          ${td(vanMode?dash:vehicle(r))}${rcMode?td('','t2-c'):''}</tr>`;
      });
      if(waiting.length)body+=`<tr class="t2-unsp"><td colspan="${cols}"></td></tr>`;
    });
  });
  const widths=[146,170,174,38,40,38,40,70,...(vanMode?[196]:[]),170,44,80,130,...(vanMode?[]:[60]),164,...(vanMode?[]:[70,70,48]),100,...(rcMode?[106]:[])];   // §trFit · voucher, special request, VC and vehicle were cut
  return `<div class="t2-trip t2-trip-variant t2-transfer-group" style="--fam:${esc(color)}"><div class="t2-listcard"><div class="t2-tblscroll"><table class="t2-mtbl t2-fixed btc-cw t2-trtbl${vanMode?' t2-van':''}">
    <colgroup>${widths.map(w=>`<col style="width:${w}px">`).join('')}</colgroup>
    <thead><tr><th>Voucher</th>${agencyTh}<th>Customer (lead)</th><th>AD</th><th>CHD</th><th>INF</th><th>FOC</th><th>Time</th>${vanMode?'<th>Group / vehicle</th>':''}<th>Pickup</th><th>Room</th>${zoneTh}<th>Send back</th>${vanMode?'':'<th>Add-on</th>'}<th>Special request</th>${vanMode?'':'<th>Pay</th><th>Total</th><th></th>'}<th>${vanMode?'':'Vehicle'}</th>${rcMode?'<th>Re-confirm</th>':''}</tr></thead><tbody>${body}</tbody></table></div></div></div>`;
}
function bookingV2TransferRetry(){
  const cache=bookingV2TransferDay.cache||{};delete cache[bookingV2Tab2ActiveDate()];bookingV2RenderKeep();
}
async function bookingV2TransferAssign(date,tripId,vanId){
  if(!vanId)return;
    const O=window.laOps,e=bookingV2TransferDay.cache?.[date];
  const b=e?.data?.bookings.find(b=>b.trips.some(t=>t.id===tripId)),t=b?.trips.find(t=>t.id===tripId);
  if(!t)return;
  if(typeof laGuardEdit==='function'&&!laGuardEdit('operations')){bookingV2RenderKeep();return;}
  try{
    const group=t.operations?.van_parts?.[0]?.group;
    if(group&&t.transfer?.service==='shared'&&!vanId.startsWith('group:')&&!confirm('Change the vehicle for this shared run? This affects every journey in the run.')){bookingV2RenderKeep();return;}
    const j=await O.queue(()=>vanId.startsWith('group:')
      ?O.post('/operations/van-groups/'+encodeURIComponent(vanId.slice(6))+'/members',{members:[{trip_id:tripId,idx:0}]})
      :group
      ?O.patch('/operations/van-groups/'+encodeURIComponent(group.id),{van_id:vanId==='__clear__'?null:vanId})
      :O.post('/operations/van-groups',{service_date:date,route_id:t.route_id,zone:t.zone||'PK',van_id:vanId,members:[{trip_id:tripId,idx:0}]}));
    if(j.warnings?.length)O.toast({kind:'pending',title:'Vehicle assignment warning',sub:j.warnings.map(w=>w.message).join(' · ')});
    O.wrote('van-group');e.stale=true;e.error='';bookingV2RenderKeep();
  }catch(err){O.fail('Vehicle not assigned',err);bookingV2RenderKeep();}
}
