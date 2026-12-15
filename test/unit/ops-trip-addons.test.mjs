import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { runtime, plain } from './fe-harness.mjs';

const root='allotment_v2/js/';
const trips=[{routeId:'r12',date:'2026-12-14',zone:'NoTransfer',pax:{foc_th:7}},
  {routeId:'r4',date:'2026-12-16',zone:'NoTransfer',pax:{foc_th:7}},
  {routeId:'r6',date:'2026-12-17',zone:'NoTransfer',pax:{foc_th:7}}];
const scoped=(i,qty=2)=>({type:'longtail-charter',qty,tripRouteId:trips[i].routeId,tripDate:trips[i].date});
function setup(addOns=[]){
  const alerts=[],listeners=[];
  const ctx={console,JSON,Array,String,Object,Number,Math,
    document:{activeElement:null,getElementById:()=>null},alert:m=>alerts.push(m),
    _bkV2:{newBooking:{trips:structuredClone(trips),addOns:structuredClone(addOns)}},ROUTES:[],
    laOps:{enabled:()=>true},bookingV2Render:()=>{},bookingV2RenderAddOnsSection:()=>'',bookingV2HasAvailableAddOns:()=>false,
    bookingV2AddOnInfo:()=>({total:9999}),bookingV2PruneLtAddOns:()=>999,bookingV2CommitBooking:()=> 'saved',
    bookingV2LtAddOnKind:t=>t==='longtail-charter'?'charter':t==='longtail-join'?'join':'',
  };
  let q={key:'k',quote:{trip_add_on_offers:trips.map(t=>({trip_route_id:t.routeId,trip_date:t.date,max_adults:7,max_children:0,
    offers:[{type:'longtail-charter',label:'Longtail Charter',kind:'charter',amount:0,locked:false},
      {type:'longtail-join',label:'Longtail Join',kind:'join',amount:0,locked:false}]})),add_ons:[]}};
  ctx.laOpsQuote={answered:()=>q,onAnswer:fn=>listeners.push(fn)};
  ctx.window=ctx;
  vm.createContext(ctx);
  for(const f of ['booking/bookingV2AddOnFlags.js','ops/99-ops-trip-addons.js']) vm.runInContext(fs.readFileSync(root+f,'utf8'),ctx);
  return {ctx,alerts,setQuote:next=>{q=next;}};
}
test('old booking-wide service keeps its original counts and saves without mandatory reassignment',()=>{
  const {ctx,alerts}=setup([{type:'longtail-charter',label:'Longtail Charter × 2',qty:2}]);
  const before=JSON.stringify(ctx._bkV2.newBooking);
  assert.match(ctx.bookingV2RenderAddOnsSection(),/Existing booking-wide service/);
  assert.doesNotMatch(ctx.bookingV2RenderAddOnsSection(),/Choose trip/);
  trips.forEach(t=>assert.equal(ctx.bookingV2AddOnFlags(ctx._bkV2.newBooking,t.routeId,t.date).charterQty,2));
  assert.equal(ctx.bookingV2PruneLtAddOns(),0);
  assert.equal(JSON.stringify(ctx._bkV2.newBooking),before);
  assert.equal(ctx.bookingV2CommitBooking(),'saved');
  assert.equal(alerts.length,0);
  ctx.laTripAddOnToggle(2,0);
  assert.equal(JSON.stringify(ctx._bkV2.newBooking),before,'a per-trip toggle cannot silently replace an old booking-wide service');
  ctx.laTripAddOnRemove(0);
  ctx.laTripAddOnToggle(2,0);
  assert.equal(ctx._bkV2.newBooking.addOns[0].tripRouteId,'r6');
  assert.equal(ctx.bookingV2CommitBooking(),'saved');
});
test('a stale explicit scope still requires a valid trip, rather than becoming booking-wide',()=>{
  const {ctx,alerts}=setup([{...scoped(0),tripDate:'2026-12-31'}]);
  assert.equal(ctx.bookingV2CommitBooking(),undefined);
  assert.match(alerts[0],/Choose a trip/);
  trips.forEach(t=>assert.equal(ctx.bookingV2AddOnFlags(ctx._bkV2.newBooking,t.routeId,t.date).charter,false));
});
test('select the same service on different trips with separate quantities, notes and removals',()=>{
  const {ctx}=setup();
  ctx.laTripAddOnToggle(0,0); ctx.laTripAddOnToggle(2,0);
  ctx.laTripAddOnSet(0,'qty',2); ctx.laTripAddOnSet(1,'qty',1);
  ctx.laTripAddOnSet(0,'note','Early boat'); ctx.laTripAddOnSet(1,'note','Late boat');
  assert.deepEqual(plain(ctx._bkV2.newBooking.addOns),[{...scoped(0,2),note:'Early boat'},{...scoped(2,1),note:'Late boat'}]);
  assert.deepEqual(trips.map(t=>ctx.bookingV2AddOnFlags(ctx._bkV2.newBooking,t.routeId,t.date).charterQty),[2,0,1]);
  ctx.laTripAddOnToggle(0,0);
  assert.deepEqual(plain(ctx._bkV2.newBooking.addOns),[{...scoped(2,1),note:'Late boat'}]);
});
test('same route on two dates stays separate; single-trip legacy compatibility remains',()=>{
  const {ctx}=setup([scoped(0)]);
  const d=ctx._bkV2.newBooking;
  d.trips.push({...d.trips[0],date:'2026-12-20'});
  assert.equal(ctx.bookingV2AddOnFlags(d,'r12','2026-12-14').charterQty,2);
  assert.equal(ctx.bookingV2AddOnFlags(d,'r12','2026-12-20').charterQty,0);
  d.trips=[d.trips[0]]; d.addOns=[{type:'longtail-charter',qty:2}];
  assert.equal(ctx.bookingV2AddOnFlags(d,'r12','2026-12-14').charterQty,2);
});
test('price-line lookup uses the selected entry rather than the first matching type',()=>{
  const {ctx,setQuote}=setup([scoped(0,2),scoped(2,1)]);
  setQuote({quote:{add_ons:[{amount:3000},{amount:1700}]}});
  const [a,b]=ctx._bkV2.newBooking.addOns;
  assert.equal(ctx.bookingV2AddOnInfo(a.type,a).total,1500);
  assert.equal(ctx.bookingV2AddOnInfo(b.type,b).total,1700);
});
test('saved scopes round-trip through the real read/write adapter and quote request',()=>{
  const r=runtime({pre:'function setInterval(){}; var SB_BOOKINGS=[]; var TRIPS={}; var SB_SEAT_LOCKS=[]; function bookingV2CalcQuote(){return {};}',files:['40-ops-bookings.js','51-ops-quote.js']});
  const raw={id:'booking_scope',status:'confirmed',trips:trips.map((t,i)=>({id:'t'+i,route_id:t.routeId,service_date:t.date,pax:t.pax})),
    add_ons:[{type:'longtail-charter',qty:2,trip_route_id:'r12',trip_date:'2026-12-14',note:'early'}]};
  const mapped=r.ctx.laOpsFromServer(raw);
  assert.equal(mapped.addOns[0].tripRouteId,'r12');
  assert.equal(mapped.addOns[0].tripDate,'2026-12-14');
  const sent=r.ctx.laOpsToServer(mapped);
  assert.deepEqual([sent.addOns[0].tripRouteId,sent.addOns[0].tripDate],['r12','2026-12-14']);
  const req=r.ctx.laOpsQuote.buildRequest({...mapped,trips:structuredClone(trips)},{});
  assert.deepEqual([req.body.addOns[0].tripRouteId,req.body.addOns[0].tripDate],['r12','2026-12-14']);
});
