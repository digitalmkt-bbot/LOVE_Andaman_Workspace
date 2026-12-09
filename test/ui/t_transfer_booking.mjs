// End-to-end transfer workflow against the real local operation-backend, never production.
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
import { serve } from './_harness.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const backend=spawn(process.execPath,['--import','tsx',path.join(here,'../helpers/ops-backend-local.mjs')],{
  cwd:process.env.OPS_BACKEND_DIR||'D:/projects/operation-backend',stdio:['ignore','pipe','pipe'],
  env:{...process.env,LOG_LEVEL:'silent',ERROR_LANG:'en',WEATHER_SCHEDULER:'off'},
});
let log='',browser,srv,page,errors=[],closing=false;
try{
  const port=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Backend startup failed: '+log)),30000);
    backend.on('error',reject);backend.on('exit',code=>{if(code)reject(new Error(log));});
    backend.stdout.on('data',b=>{log+=b;const m=/OPS_LISTENING (\d+)/.exec(log);if(m){clearTimeout(timer);resolve(+m[1]);}});
    backend.stderr.on('data',b=>{log+=b;});
  });
  const base=`http://127.0.0.1:${port}`;
  const login=await fetch(base+'/v1/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username:'tester',password:'pw'})});
  const token=(await login.json()).access_token;
  const api=async(method,url,payload)=>{
    const r=await fetch(base+url,{method,headers:{authorization:'Bearer '+token,'content-type':'application/json'},...(payload?{body:JSON.stringify(payload)}:{})});
    const j=await r.json();assert.ok(r.ok,JSON.stringify(j));return j;
  };
  const route=(await api('POST','/v1/routes',{name:'Airport Transfer UI · International arrivals, Phuket Airport → Hotels across Phuket and Khao Lak',kind:'land',family_id:'transfer'})).route;
  const airportRoute=(await api('POST','/v1/routes',{name:'Phuket airport fixed-endpoint test',kind:'land',family_id:'transfer',ext_id:'TR-001:fixed-endpoint-ui'})).route;
  const dt=new Date();dt.setDate(dt.getDate()+1);
  const day=[dt.getFullYear(),String(dt.getMonth()+1).padStart(2,'0'),String(dt.getDate()).padStart(2,'0')].join('-');
  const van=await api('POST','/operations/vans',{name:'Transfer UI Van',capacity:10});
  await api('PUT',`/operations/van-days/${day}/${van.id}`,{route_ids:[route.id],driver:'Transfer driver'});
  const frontend=await serve();srv=frontend.srv;
  browser=await chromium.launch({channel:'chrome'});
  const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
  await ctx.addInitScript(t=>sessionStorage.setItem('la_ops_token',t),token);
  await ctx.route(/https:\/\/operationbackend-production\.up\.railway\.app/,async route=>{
    try{
    const req=route.request(),u=new URL(req.url()),headers=req.headers();
    if(u.pathname.endsWith('/changes/stream'))return route.fulfill({status:200,headers:{'content-type':'text/event-stream'},body:''});
    const r=await fetch(base+u.pathname+u.search,{method:req.method(),headers:{
      ...(headers.authorization?{authorization:headers.authorization}:{}),
      ...(headers['content-type']?{'content-type':headers['content-type']}:{}),
      ...(headers['if-match']?{'if-match':headers['if-match']}:{}),
    },...(!['GET','HEAD'].includes(req.method())?{body:req.postData()||undefined}:{})});
    await route.fulfill({status:r.status,headers:{'content-type':r.headers.get('content-type')||'application/json'},body:r.status===204?'':Buffer.from(await r.arrayBuffer())});
    }catch(error){if(!closing)throw error;}
  });
  page=await ctx.newPage();
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>d.accept());
  await page.goto(`http://127.0.0.1:${frontend.port}/allotment_v2.html#/booking`);
  await page.waitForFunction(()=>window.laOps?.state.loaded,null,{timeout:45000});
  await page.waitForTimeout(1200); // the shared boot hands navigation over after its catalogue loads
  await page.getByRole('button',{name:/New booking/}).click();
  await page.getByRole('button',{name:'Transfer only',exact:true}).click();
  await page.waitForFunction(()=>Array.isArray(bookingV2TransferLoadProgrammes.data));
  await page.getByLabel('Transfer programme *',{exact:true}).selectOption(airportRoute.id);
  const pickup=page.getByLabel('Pickup location / address *',{exact:true});
  const dropoff=page.getByLabel('Drop-off location / address *',{exact:true});
  assert.equal(await pickup.inputValue(),'Airport (HKT)');
  assert.equal(await pickup.getAttribute('readonly'),'');
  assert.equal(await dropoff.getAttribute('readonly'),null);
  await dropoff.fill('Hotel direction test');
  await page.getByLabel('Direction',{exact:true}).selectOption('to_airport');
  assert.equal(await pickup.inputValue(),'Hotel direction test');
  assert.equal(await dropoff.inputValue(),'Airport (HKT)');
  assert.equal(await dropoff.getAttribute('readonly'),'');
  assert.equal(await pickup.getAttribute('readonly'),null);
  await page.getByLabel('Direction',{exact:true}).selectOption('from_airport');
  assert.equal(await pickup.inputValue(),'Airport (HKT)');
  assert.equal(await dropoff.inputValue(),'Hotel direction test');
  await page.getByLabel('Agent *',{exact:true}).fill(await page.evaluate(()=>bookingV2TransferAgentLabel(SB_AGENTS.find(a=>a.id==='a01'))));
  await page.getByLabel('Agent *',{exact:true}).press('Tab');
  await page.getByLabel('Lead guest *',{exact:true}).fill('Transfer UI Guest');
  await page.getByLabel('Nationality',{exact:true}).fill('GB');
  await page.getByLabel('Phone / WhatsApp *',{exact:true}).fill('+4412345');
  await page.getByLabel('Transfer programme *',{exact:true}).selectOption(route.id);
  assert.equal(await pickup.getAttribute('readonly'),null,'free-route pickup is editable');
  assert.equal(await dropoff.getAttribute('readonly'),null,'free-route destination is editable');
  await page.getByLabel('Date *',{exact:true}).fill(day);
  await page.getByLabel('Pickup time *',{exact:true}).fill('10:30');
  await page.getByLabel('Pickup location / address *',{exact:true}).fill('Airport UI');
  await page.getByLabel('Drop-off location / address *',{exact:true}).fill('Hotel UI');
  await page.getByLabel('Adults',{exact:true}).fill('2');
  await page.getByLabel('Agreed total · THB',{exact:true}).fill('1800');
  // Regression: labels must not wrap controls, and long options/native date inputs must fit every grid track.
  for(const width of [1502,1024,768,390,320]){
    await page.setViewportSize({width,height:1000});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    const layout=await page.evaluate(()=>{
      const form=document.querySelector('.bkv2-transfer-form'),bounds=form.getBoundingClientRect();
      const problems=[];
      for(const control of form.querySelectorAll('.bkv2-nb-field > input,.bkv2-nb-field > select')){
        const label=control.labels?.[0],field=control.parentElement,card=control.closest('.bkv2-nb-sec');
        const c=control.getBoundingClientRect(),f=field.getBoundingClientRect(),s=card.getBoundingClientRect(),l=label?.getBoundingClientRect();
        if(!label||label.contains(control)||l.bottom>c.top+1)problems.push(control.id+': label is not above the control');
        if(c.left<f.left-1||c.right>f.right+1||c.right>s.right+1||c.left<s.left-1)problems.push(control.id+': control overflows its field/card');
        if(c.right>bounds.right+1||c.left<bounds.left-1)problems.push(control.id+': control overflows the form');
      }
      const title=form.querySelector('.bkv2-transfer-title');
      return {problems,color:getComputedStyle(title).color};
    });
    assert.deepEqual(layout.problems,[],`transfer layout at ${width}px`);
    assert.equal(layout.color,'rgb(255, 255, 255)',`white transfer header at ${width}px`);
  }
  await page.setViewportSize({width:1440,height:1000});
  // Switching preserves both drafts and shared guest identity.
  await page.getByRole('button',{name:'Normal booking',exact:true}).click();
  await page.getByRole('button',{name:'Transfer only',exact:true}).click();
  assert.equal(await page.getByLabel('Pickup location / address *',{exact:true}).inputValue(),'Airport UI');
  assert.equal(await page.getByLabel('Lead guest *',{exact:true}).inputValue(),'Transfer UI Guest');
  await page.getByRole('button',{name:/Return \/ another journey/}).click();
  await page.getByLabel('Pickup time *',{exact:true}).nth(1).fill('17:30');
  await page.getByRole('button',{name:'Confirm booking',exact:true}).click();
  await page.waitForFunction(()=>!_bkV2.newBooking&&!!_bkV2.detailId,null,{timeout:30000});
  const bk=await page.evaluate(()=>JSON.parse(JSON.stringify(bookingV2GetDetailBooking())));
  assert.equal(bk.bookingType,'transfer_only');assert.equal(bk.trips.length,2);assert.equal(bk.total,1800);
  await page.locator('.bkvc2-doc').waitFor();
  assert.match(await page.locator('.bkvc2-doc').innerText(),/Airport UI/);
  assert.match(await page.locator('.bkvc2-doc').innerText(),/Hotel UI/);
  // The ordinary detail keeps attachments/history/cancel and the normal agent/guest export controls.
  await page.getByRole('button',{name:'Guest copy',exact:false}).click();
  assert.doesNotMatch(await page.locator('.bkvc2-doc').innerText(),/Billing total/);
  await page.getByRole('button',{name:'Edit',exact:true}).click();
  await page.getByLabel('Driver instructions',{exact:true}).nth(1).fill('Return flight changed');
  await page.getByRole('button',{name:'Update / confirm booking',exact:true}).click();
  await page.waitForFunction(()=>!_bkV2.newBooking,null,{timeout:30000});
  const edited=await api('GET','/v1/bookings/'+bk.opsId);
  assert.equal(edited.trips[1].transfer.notes,'Return flight changed');
  assert.equal(edited.trips[1].id,bk.trips[1].opsTripId);
  // §trOffByTrip · the marine Booking page shows no Transfer table, only a chip that opens Booking – Transfer / City Tour
  await page.evaluate(day=>{
    _bkV2.detailId=null;_bkV2.tab='bytrip';_bkV2.filterDate=day;_bkV2CityTourOnly=false;
    _bkV2.vanAssignMode=false;_bkV2.boatAssignMode=false;bookingV2Render();
  },day);
  await page.locator('.bt-trchip').waitFor({timeout:30000});
  assert.equal(await page.locator('.t2-transfer-group').count(),0,'marine By trip has no Transfer table');
  assert.match(await page.locator('.bt-trchip').innerText(),/Transfer 1 ใบ/);
  await page.locator('.bt-trchip').click();
  assert.equal(await page.evaluate(()=>_bkV2CityTourOnly),true,'chip opens the Transfer / City Tour page');
  await page.evaluate(day=>{
    _bkV2.detailId=null;_bkV2.tab='bytrip';_bkV2.filterDate=day;_bkV2CityTourOnly=true;
    _bkV2.vanAssignMode=true;_bkV2.boatAssignMode=false;bookingV2Render();
  },day);
  const assignments=page.getByLabel('Assign vehicle to journey',{exact:true});
  await assignments.first().waitFor({timeout:30000});
  assert.equal(await assignments.count(),2);
  const transferGroup=page.locator('.t2-wrap > .t2-transfer-group');
  assert.equal(await transferGroup.count(),1,'transfer programme belongs inside the existing By-trip workspace');
  assert.equal(await transferGroup.locator('.t2-pband').count(),1);
  assert.equal(await transferGroup.locator('.t2-zband').count(),1);
  assert.equal(await transferGroup.locator('.t2-transfer-row').count(),2,'same-day journeys keep distinct rows');
  assert.equal(await page.locator('#transfer-day-body').count(),0,'no separate transfer table beneath the workspace');
  const checkColumns=async()=>{
    assert.deepEqual(await transferGroup.locator('table').evaluate(table=>{
      const n=table.querySelectorAll('thead th').length;
      return Array.from(table.querySelectorAll('tbody tr')).map(tr=>Array.from(tr.cells).reduce((s,td)=>s+td.colSpan,0)).filter(count=>count!==n);
    }),[],'transfer bands and rows align with the existing columns');
  };
  await checkColumns();
  await page.evaluate(()=>{_bkV2.vanAssignMode=false;bookingV2Render();});
  await checkColumns();
  await page.evaluate(()=>{_bkV2T2Q='not-a-matching-transfer';bookingV2Render();});
  assert.equal(await page.locator('.t2-transfer-group').count(),0,'shared search filters the transfer group');
  await page.evaluate(()=>{_bkV2T2Q='';_bkV2T2Family='similan';bookingV2Render();});
  assert.equal(await page.locator('.t2-transfer-group').count(),0,'unrelated programme family hides transfers');
  await page.evaluate(()=>{_bkV2T2Family='transfer';bookingV2Render();});
  assert.equal(await transferGroup.count(),1,'transfer family uses the same programme filter');
  await page.evaluate(()=>{_bkV2T2Family='';_bkV2.vanAssignMode=true;bookingV2Render();});
  await assignments.first().selectOption(van.id);
  await page.waitForFunction(()=>Object.values(bookingV2TransferDay.cache||{}).some(e=>e.data?.bookings?.some(b=>b.trips.some(t=>t.operations?.van_parts?.[0]?.group?.van_id))),null,{timeout:20000});
  const server=await api('GET','/v1/bookings/'+bk.opsId);
  assert.equal(server.trips[0].operations.van_parts[0].group.van_id,van.id);
  assert.equal(server.trips[1].operations.van_parts[0].group,null);
  await transferGroup.locator('.vgb.on').waitFor({timeout:20000});
  assert.equal(await transferGroup.locator('.t2-unhd').count(),1,'return journey remains in its own unassigned group');
  const group=server.trips[0].operations.van_parts[0].group.id;
  const sheet=await api('GET',`/operations/van-jobs/${day}/${group}`);
  const sheetHtml=await page.evaluate(({day,sheet})=>laOps.vanJobs.sheet.html(day,sheet,null),{day,sheet});
  assert.match(sheetHtml,/TRANSFER ONLY/);
  assert.match(sheetHtml,/Destination \/ จุดส่ง/);
  assert.match(sheetHtml,/Hotel UI/);
  assert.doesNotMatch(sheetHtml,/รับจากโรงแรม → ส่งท่าเรือ/);
  await page.evaluate(()=>{_bkV2.boatAssignMode=true;bookingV2Render();});
  assert.equal(await page.locator('.t2-transfer-group').count(),0,'transfer rows are excluded from Boat Assign');
  await page.evaluate(day=>{_bkV2.boatAssignMode=false;_bkV2.tab='all';_bkV2.month=day.slice(0,7);bookingV2Render();},day);
  await page.getByText('Transfer only · 2 journey(s)',{exact:true}).waitFor({timeout:20000});
  assert.deepEqual(errors.filter(e=>!/laVue|Failed to fetch/i.test(e)),[]);
  console.log('PASS: switch, separate drafts, create, voucher, edit, same-day return, By trip date and independent vehicle dispatch');
}catch(error){
  if(page){
    console.error('Page errors:',errors);
    console.error((await page.locator('body').innerText()).slice(-7000));
    await page.screenshot({path:path.join(process.env.TEMP||here,'transfer-booking-failure.png'),fullPage:true});
  }
  throw error;
}finally{
  closing=true;
  if(browser)await browser.close();
  if(srv)srv.close();
  backend.kill();
}
