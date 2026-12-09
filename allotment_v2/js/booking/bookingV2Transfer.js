// Transfer journeys share normal booking identity, money and van jobs. No local-only persistence.
function bookingV2TransferEsc(value){
  return String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function bookingV2TransferArg(value){
  return encodeURIComponent(String(value)).replace(/'/g,'%27');
}
function bookingV2BookingTypeSwitch(d){
  const transfer=d.bookingType==='transfer_only', locked=!!_bkV2.editingId||!!d._savingTransfer;
  return `<div class="bkv2-nb-sec" role="group" aria-label="Booking type">
    <span class="bkv2-nb-label">Booking type</span>
    <button type="button" class="bkv2-nb-btn ${!transfer?'pri':''}" aria-pressed="${!transfer}" ${locked?'disabled':''} onclick="bookingV2SetBookingType('normal')">Normal booking</button>
    <button type="button" class="bkv2-nb-btn ${transfer?'pri':''}" aria-pressed="${transfer}" ${locked?'disabled':''} onclick="bookingV2SetBookingType('transfer_only')">Transfer only</button>
    ${locked?'<span class="meta">Booking type is fixed after creation.</span>':''}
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
}
function bookingV2TransferTripSet(index,key,value){
  const d=_bkV2.newBooking; if(!d || d._savingTransfer) return;
  const t=d.trips[index]; if(!t)return;
  if(key.startsWith('pax.')){
    const category=key.slice(4).replace(/_fr$/,'');
    delete t.pax[category];delete t.pax[category+'_th'];
    t.pax[category+'_fr']=Math.max(0,Math.floor(Number(value)||0));
  }
  else if(key.startsWith('transfer.')){
    const k=key.slice(9);t.transfer[k]=['luggage','child_seats'].includes(k)?Math.max(0,Math.floor(Number(value)||0)):value;
  } else t[key]=value;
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
function bookingV2TransferForm(d){
  const esc=bookingV2TransferEsc;
  const routes=(typeof ROUTES!=='undefined'?ROUTES:[]).filter(r=>r.active!==false && laIsLandRoute(r) && (r.familyId||r.family_id||r.family)==='transfer');
  const field=(label,key,value,type='text')=>`<div class="bkv2-nb-field"><label class="bkv2-nb-label">${label}<input class="bkv2-nb-input" type="${type}" ${type==='number'?'min="0" step="0.01"':''} value="${esc(value)}" oninput="bookingV2TransferSet('${key}',this.value)"></label></div>`;
  const tripField=(i,label,key,value,type='text')=>`<div class="bkv2-nb-field"><label class="bkv2-nb-label">${label}<input class="bkv2-nb-input" type="${type}" ${type==='number'?'min="0" step="1"':''} value="${esc(value)}" oninput="bookingV2TransferTripSet(${i},'${key}',this.value)"></label></div>`;
  return `<div class="bkv2-nb bkv2-nbf">
    <div class="bkv2-nb-topbar"><button class="bkv2-nb-back" ${d._savingTransfer?'disabled':''} onclick="bookingV2CloseNewBooking()">← Back</button>
      <h2>${_bkV2.editingId?'Edit':'New'} Booking · Transfer only</h2></div>
    ${bookingV2BookingTypeSwitch(d)}
    <fieldset style="border:0;padding:0;min-width:0" ${d._savingTransfer?'disabled':''}>
    <div class="bkv2-nb-sec"><div class="bkv2-nb-sec-h">Agent &amp; guest</div>
      <div class="bkv2-nb-row" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">
        <div class="bkv2-nb-field"><label class="bkv2-nb-label">Agent *
          <select class="bkv2-nb-input" aria-label="Agent *" onchange="bookingV2TransferSet('agentId',this.value)"><option value="">Select agent</option>
          ${(SB_AGENTS||[]).filter(a=>a.active!==false||a.id===d.agentId).map(a=>`<option value="${esc(a.id)}" ${a.id===d.agentId?'selected':''}>${esc((a.code||'')+' · '+a.name)}</option>`).join('')}</select></label></div>
        ${field('Voucher reference','voucherRef',d.voucherRef)}
        ${field('Booking date','bookingDate',d.bookingDate,'date')}
        ${field('Lead guest *','leadPax',d.leadPax)}
        ${field('Nationality *','leadNationality',d.leadNationality)}
        ${field('Phone / WhatsApp *','leadPhone',d.leadPhone)}
        ${field('Email','leadEmail',d.leadEmail,'email')}
        ${d.agentId==='a_company'?`<div class="bkv2-nb-field"><label class="bkv2-nb-label">Company purpose *
          <select class="bkv2-nb-input" onchange="bookingV2TransferSet('companyPurpose',this.value)"><option value="">Select purpose</option>
          ${['company_guest','pr_foc','company_special'].map(p=>`<option value="${p}" ${d.companyPurpose===p?'selected':''}>${esc(p.replace(/_/g,' '))}</option>`).join('')}</select></label></div>`:''}
        ${d.agentId==='a_staff'?`${field('Staff ID *','staffId',d.staffId)}<div class="bkv2-nb-field"><label class="bkv2-nb-label">Staff purpose
          <select class="bkv2-nb-input" onchange="bookingV2TransferSet('staffPurpose',this.value)">${['welfare','inspection'].map(p=>`<option value="${p}" ${d.staffPurpose===p?'selected':''}>${p}</option>`).join('')}</select></label></div>`:''}
      </div>
    </div>
    ${!routes.length?'<div class="bkv2-nb-sec" role="alert">No active Transfer programmes are available. Set up a land programme in the Transfer family before confirming.</div>':''}
    ${d.trips.map((t,i)=>`<div class="bkv2-nb-sec">
      <div class="bkv2-nb-sec-h">Journey ${i+1} ${d.trips.length>1?`<button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferRemove(${i})">Remove</button>`:''}</div>
      <div class="bkv2-nb-row" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">
        <div class="bkv2-nb-field"><label class="bkv2-nb-label">Transfer programme *
          <select class="bkv2-nb-input" aria-label="Transfer programme *" onchange="bookingV2TransferTripSet(${i},'routeId',this.value)"><option value="">Select programme</option>
          ${routes.map(r=>`<option value="${esc(r.id)}" ${t.routeId===r.id?'selected':''}>${esc(r.name)}</option>`).join('')}</select></label></div>
        ${tripField(i,'Date *','date',t.date,'date')}
        ${tripField(i,'Pickup time *','pickupTime',t.pickupTime,'time')}
        <div class="bkv2-nb-field"><label class="bkv2-nb-label">Service
          <select class="bkv2-nb-input" onchange="bookingV2TransferTripSet(${i},'transfer.service',this.value)">${['private','shared'].map(s=>`<option ${s===t.transfer.service?'selected':''} value="${s}">${s==='private'?'Private vehicle':'Shared seats'}</option>`).join('')}</select></label></div>
        <div class="bkv2-nb-field"><label class="bkv2-nb-label">Dispatch zone
          <select class="bkv2-nb-input" onchange="bookingV2TransferTripSet(${i},'zone',this.value)">${LA_PICKUP_ZONES.filter(z=>z!=='NoTransfer'&&z!=='NT').map(z=>`<option value="${esc(z)}" ${z===t.zone?'selected':''}>${esc(laZoneLabel(z))}</option>`).join('')}</select></label></div>
        ${tripField(i,'Pickup location / address *','transfer.pickup',t.transfer.pickup)}
        ${tripField(i,'Drop-off location / address *','transfer.dropoff',t.transfer.dropoff)}
        ${tripField(i,'Meeting point / map link','transfer.meeting_point',t.transfer.meeting_point)}
        ${tripField(i,'Flight number (airport transfers)','transfer.flight_number',t.transfer.flight_number)}
        ${tripField(i,'Requested vehicle type','transfer.vehicle_request',t.transfer.vehicle_request)}
        ${tripField(i,'Adults','pax.ad_fr',bookingV2PaxTot(t.pax,'ad'),'number')}
        ${tripField(i,'Children','pax.chd_fr',bookingV2PaxTot(t.pax,'chd'),'number')}
        ${tripField(i,'Infants','pax.inf_fr',bookingV2PaxTot(t.pax,'inf'),'number')}
        ${tripField(i,'Bags','transfer.luggage',t.transfer.luggage,'number')}
        ${tripField(i,'Child seats','transfer.child_seats',t.transfer.child_seats,'number')}
        ${tripField(i,'Driver instructions','transfer.notes',t.transfer.notes)}
      </div>
      <div class="meta">Vehicle and driver are assigned by dispatch after saving.</div>
    </div>`).join('')}
    <div class="bkv2-nb-sec"><button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferAddReturn()">+ Return / another journey (reverse locations)</button>
      ${(d.passengers||[]).length?`<p class="meta">Named passengers retained: ${d.passengers.map(p=>esc(p.name)).filter(Boolean).join(', ')}. Each journey's counts must cover this list.</p>`:''}
    </div>
    <div class="bkv2-nb-sec"><div class="bkv2-nb-sec-h">Price &amp; notes</div>
      <div class="meta">Agreed total for all journeys in THB. The server validates and records the price; normal invoices and payments apply.</div>
      ${field('Agreed total · THB','manualTotal',d.manualTotal||0,'number')}
      ${field('Driver to collect · THB (optional)','_driverCollect',d._driverCollect??d.cashOnTour?.amount??0,'number')}
      ${field('Internal notes','notes',d.notes)}
      <div role="alert" id="transfer-save-error">${esc(d._transferError||'')}</div>
      ${d._transferStale?'<button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferReload()">Reload latest booking (discard this draft)</button>':''}
      <button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferSave(false)">Save draft</button>
      <button type="button" class="bkv2-nb-btn pri" onclick="bookingV2TransferSave(true)">${d._savingTransfer?'Saving…':_bkV2.editingId?'Update / confirm booking':'Confirm booking'}</button>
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
function bookingV2TransferVoucher(bk,mode){
  const esc=bookingV2TransferEsc;
  const name=typeof bookingV2DisplayCode==='function'?bookingV2DisplayCode(bk):bk.id;
  const agent=typeof sbGetAgentFor==='function'?sbGetAgentFor(bk):null;
  return `<article class="bkvc2-doc" style="width:900px;box-sizing:border-box;padding:32px;background:#fff;color:#0B1E5B;font-family:'DM Sans',sans-serif">
    <header style="border-bottom:3px solid #1683C7;padding-bottom:16px"><h1>LOVE ANDAMAN</h1><h2>Transfer voucher · ${esc(name)}</h2>
      <p>${esc(bk.status)} · ${esc(agent?.name||'')} · Agent reference: ${esc(bk.voucherRef)}</p></header>
    <h2>${esc(bk.leadPax)}</h2><p>${esc(bk.leadPhone)}</p>
    ${(bk.trips||[]).map((t,i)=>`<section style="padding:16px 0;border-bottom:1px solid #DCE3EC">
      <h3>Journey ${i+1} · ${esc(t.date)} · ${esc(t.pickupTime)}</h3><p><strong>${esc(t.transfer?.pickup)} → ${esc(t.transfer?.dropoff)}</strong></p>
      <p>${bookingV2PaxAllTot(t.pax)} passengers · ${esc(t.transfer?.service)} · ${esc(t.transfer?.luggage)} bags · ${esc(t.transfer?.child_seats)} child seats</p>
      <p>${esc(t.transfer?.meeting_point)} ${esc(t.transfer?.flight_number)} ${esc(t.transfer?.vehicle_request)}</p>
      <p>${esc(t.transfer?.notes)}</p></section>`).join('')}
    ${mode!=='guest'?`<h3>Billing total · ฿${esc(bk.total)}</h3>`:''}
    ${bk.cashOnTour?`<p>Driver to collect: ${esc(bk.cashOnTour.currency||'THB')} ${esc(bk.cashOnTour.amount)}</p>`:''}
  </article>`;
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
      const host=document.getElementById('transfer-day-body');
      if(host&&bookingV2Tab2ActiveDate()===date)host.innerHTML=`<p role="alert">${bookingV2TransferEsc(e.error)}</p><button type="button" class="bkv2-nb-btn" onclick="bookingV2TransferRetry()">Retry transfers</button>`;
    });
  }
  if(!_bkV2CityTourOnly&&_bkV2.boatAssignMode)return '';
  const esc=bookingV2TransferEsc;
  const heading='<h3>Transfer only · road journeys (not included in boat totals)</h3>';
  if(!e.data)return `<section class="bkv2-nb-sec">${heading}<div id="transfer-day-body">${e.error?`<p role="alert">${esc(e.error)}</p><button class="bkv2-nb-btn" onclick="bookingV2TransferRetry()">Retry transfers</button>`:'Loading transfers…'}</div></section>`;
  const query=String(_bkV2.search||'').toLowerCase(),route=_bkV2.filterRoute;
  const rows=(e.data.bookings||[]).flatMap(b=>b.trips.filter(t=>t.service_date===date).map(t=>({b,t})))
    .filter(({b,t})=>(typeof laRouteIdOk!=='function'||laRouteIdOk(t.route_id))&&(!route||t.route_id===route))
    .filter(({b,t})=>!query||[b.code,b.voucher_ref,b.lead_pax,t.transfer?.pickup,t.transfer?.dropoff].join(' ').toLowerCase().includes(query))
    .sort((a,b)=>String(a.t.pickup_time||'').localeCompare(String(b.t.pickup_time||'')));
  return `<section class="bkv2-nb-sec">${heading}<div id="transfer-day-body">
    ${e.error?`<p role="alert">${esc(e.error)} · Showing the last loaded data.</p><button class="bkv2-nb-btn" onclick="bookingV2TransferRetry()">Retry transfers</button>`:''}
    <p class="meta">${e.busy?'Refreshing… ':''}${e.data.journeys} confirmed/completed journeys · ${e.data.pax} passenger journeys</p>
    <div style="overflow:auto"><table class="bkv2-table" style="width:100%;text-align:left">
    <thead><tr><th>Time</th><th>Booking / guest</th><th>Pickup → drop-off</th><th>Pax</th><th>Status</th><th>Vehicle / dispatch</th></tr></thead>
    <tbody>${rows.map(({b,t})=>{
      const id=b.external_id||b.id,part=t.operations?.van_parts?.[0],group=part?.group;
      const van=(e.data.vans||[]).find(v=>v.id===group?.van_id),vd=(e.data.van_days||[]).find(v=>v.van_id===van?.id);
      const dispatch=_bkV2.vanAssignMode&&!['cancelled','rejected','quote','draft','completed'].includes(b.status);
      return `<tr style="${['cancelled','rejected'].includes(b.status)?'opacity:.5;text-decoration:line-through':''}">
        <td>${esc(t.pickup_text||t.pickup_time||'—')}</td>
        <td><button type="button" class="bkv2-nb-btn" onclick="bookingV2OpenDetail(decodeURIComponent('${bookingV2TransferArg(id)}'))">${esc(b.code||id)}</button><br>${esc(b.lead_pax)}</td>
        <td>${esc(t.transfer?.pickup)} → ${esc(t.transfer?.dropoff)}<br><span class="meta">${esc(t.transfer?.service)} · ${esc(t.transfer?.flight_number)}</span></td>
        <td>${t.pax_total}</td><td>${esc(b.status)}</td>
        <td>${dispatch?`<select class="bkv2-nb-input" aria-label="Assign vehicle to journey" onchange="bookingV2TransferAssign('${esc(date)}',decodeURIComponent('${bookingV2TransferArg(t.id)}'),this.value)">
          <option value="">${van?esc(van.name)+' · change vehicle':'Unassigned · choose vehicle'}</option>
          ${group?.van_id?'<option value="__clear__">Clear vehicle assignment</option>':''}
          ${(e.data.vans||[]).filter(v=>(e.data.vehicle_pool||[]).some(p=>p.van_id===v.id&&p.usable&&p.route_ids.includes(t.route_id))).map(v=>`<option value="${esc(v.id)}">${esc(v.name)} · ${v.capacity} seats</option>`).join('')}
          ${t.transfer?.service==='shared'?(e.data.groups||[]).filter(g=>g.route_id===t.route_id&&g.zone===t.zone&&g.id!==group?.id).map(g=>`<option value="group:${esc(g.id)}">Join shared run ${g.number}</option>`).join(''):''}</select>`:esc(van?.name||'Unassigned')}
          ${van?`<div class="meta">${esc(vd?.driver||van.driver||'')} ${esc(vd?.driver_phone||van.driver_phone||'')}</div>`:''}
          ${dispatch&&!(e.data.vehicle_pool||[]).some(p=>p.usable&&p.route_ids.includes(t.route_id))?'<div class="meta">No vehicles scheduled for this programme/date. Set them in Transfer Fleet.</div>':''}
          ${group?'<span class="meta">Driver job order available in Van Jobs.</span>':''}</td></tr>`;
    }).join('')||'<tr><td colspan="6">No transfer-only journeys match this date/filter.</td></tr>'}</tbody></table></div></div></section>`;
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
