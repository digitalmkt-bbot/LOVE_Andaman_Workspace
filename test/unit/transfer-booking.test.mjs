import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source=fs.readFileSync('allotment_v2/js/booking/bookingV2Transfer.js','utf8');
const plain=x=>JSON.parse(JSON.stringify(x));
function load(){
  const ctx={console,JSON,Number,String,Object,Array,Math,encodeURIComponent,decodeURIComponent,
    _bkV2:{editingId:null,newBooking:{bookingType:'normal',leadPax:'Guest',agentId:'a1',
      trips:[{routeId:'tour',pax:{ad_fr:2},date:'2026-12-12'}],priceMode:'rate',addOns:[{type:'tour-addon'}],adjustments:[]}},
    bookingV2Render(){},bookingV2RenderKeep(){},confirm:()=>true,
    bookingV2NewTrip:()=>({routeId:'',date:'2026-12-12',pax:{ad_fr:0},zone:'PK'}),
    bookingV2PaxAllTot:p=>Object.values(p||{}).reduce((s,n)=>s+(+n||0),0),
    document:{getElementById:()=>null,activeElement:null},
  };
  ctx.window=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);return ctx;
}
test('By-trip transfer groups share filters and retain each stable journey identity',()=>{
  const c=load(),bk={id:'b1',opsId:'s1',bookingType:'transfer_only'};
  const trips=[{id:'out',route_id:'transfer',service_date:'2026-12-12'},{id:'back',route_id:'transfer',service_date:'2026-12-12'}];
  c.SB_BOOKINGS=[bk];c.ROUTES=[{id:'transfer',pier:'panwa'}];c._bkV2.boatAssignMode=false;
  c.bookingV2TransferDay=()=>({data:{bookings:[{id:'s1',trips}]}});
  c.bookingV2RouteFamily=()=>({id:'transfer'});
  c.laRouteIdOk=()=>true;c.bookingV2SalesRowOk=()=>true;
  const filters={pierF:'all',famF:'',routeF:'',hit:()=>true,sales:false};
  assert.deepEqual(plain(c.bookingV2TransferGroups('2026-12-12',filters).transfer.map(r=>r.t.id)),['out','back']);
  for(const override of [{pierF:'tublamu'},{famF:'similan'},{routeF:'tour'},{hit:()=>false}]){
    assert.deepEqual(plain(c.bookingV2TransferGroups('2026-12-12',{...filters,...override})),{});
  }
  c.bookingV2SalesRowOk=()=>false;
  assert.deepEqual(plain(c.bookingV2TransferGroups('2026-12-12',{...filters,sales:true})),{});
  assert.deepEqual(plain(c.bookingV2TransferGroups('2026-12-13',filters)),{});
  c._bkV2.boatAssignMode=true;
  assert.deepEqual(plain(c.bookingV2TransferGroups('2026-12-12',filters)),{});
  c._bkV2.boatAssignMode=false;c.laRouteIdOk=()=>false;
  assert.deepEqual(plain(c.bookingV2TransferGroups('2026-12-12',filters)),{});
});
test('airport presets lock only the known endpoint and direction changes preserve the hotel',()=>{
  const c=load();
  c.bookingV2SetBookingType('transfer_only');
  c.bookingV2TransferLoadProgrammes.data=[{route_id:'airport',preset:{airport:'Airport (HKT)'}}];
  const t=c._bkV2.newBooking.trips[0];t.transfer.dropoff='';
  c.bookingV2TransferTripSet(0,'routeId','airport');
  assert.equal(t.transfer.pickup,'Airport (HKT)');
  assert.equal(c.bookingV2TransferDirection(t),'from_airport');
  c.bookingV2TransferTripSet(0,'transfer.pickup','Wrong airport');
  assert.equal(t.transfer.pickup,'Airport (HKT)');
  c.bookingV2TransferTripSet(0,'transfer.dropoff','My hotel');
  c.bookingV2TransferTripSet(0,'transferDirection','to_airport');
  assert.equal(t.transfer.pickup,'My hotel');
  assert.equal(t.transfer.dropoff,'Airport (HKT)');
  c.bookingV2TransferTripSet(0,'transfer.dropoff','Wrong airport');
  assert.equal(t.transfer.dropoff,'Airport (HKT)');
  c.bookingV2TransferAddReturn();
  const ret=c._bkV2.newBooking.trips[1];
  assert.equal(c.bookingV2TransferDirection(ret),'from_airport');
  assert.equal(ret.transfer.dropoff,'My hotel');
  c.bookingV2TransferTripSet(0,'routeId','free-route');
  c.bookingV2TransferTripSet(0,'transfer.dropoff','Different destination');
  assert.equal(t.transfer.dropoff,'Different destination','unknown programmes never lock an endpoint');
});
test('booking type switch retains both service drafts and the shared customer',()=>{
  const c=load();
  c.bookingV2SetBookingType('transfer_only');
  assert.equal(c._bkV2.newBooking.bookingType,'transfer_only');
  assert.equal(c._bkV2.newBooking.leadPax,'Guest');
  assert.equal(c._bkV2.newBooking.priceMode,'manual');
  assert.equal(c._bkV2.newBooking.trips[0].pax.ad_fr,2);
  c.bookingV2TransferTripSet(0,'transfer.pickup','Airport');
  c.bookingV2SetBookingType('normal');
  assert.equal(c._bkV2.newBooking.trips[0].routeId,'tour');
  assert.equal(c._bkV2.newBooking.addOns[0].type,'tour-addon');
  c.bookingV2SetBookingType('transfer_only');
  assert.equal(c._bkV2.newBooking.trips[0].transfer.pickup,'Airport');
  c._bkV2.editingId='saved';
  c.bookingV2SetBookingType('normal');
  assert.equal(c._bkV2.newBooking.bookingType,'transfer_only');
});
test('return journey reverses endpoints but never reuses trip identity or operations',()=>{
  const c=load();c.bookingV2SetBookingType('transfer_only');
  Object.assign(c._bkV2.newBooking.trips[0],{opsTripId:'trip-1',ops:{vanId:'v1'},pickupTime:'10:30'});
  Object.assign(c._bkV2.newBooking.trips[0].transfer,{pickup:'Airport',dropoff:'Hotel'});
  c.bookingV2TransferAddReturn();
  const t=c._bkV2.newBooking.trips[1];
  assert.equal(t.transfer.pickup,'Hotel');assert.equal(t.transfer.dropoff,'Airport');
  assert.equal(t.opsTripId,undefined);assert.equal(t.ops,undefined);assert.equal(t.pickupTime,'');
});
test('a refused save keeps the draft and never inserts a local booking',async()=>{
  const c=load();c.bookingV2SetBookingType('transfer_only');
  c.SB_BOOKINGS=[];c._bkV2.newBooking.code='new-code';
  c.laOps={enabled:()=>true,fail(){},bookings:{save:async()=>{throw new Error('Server refused');},upsert(){assert.fail('must not insert on refusal');}}};
  await c.bookingV2TransferSave(true);
  assert.equal(c._bkV2.newBooking._savingTransfer,false);
  assert.equal(c._bkV2.newBooking._transferError,'Server refused');
  assert.deepEqual(c.SB_BOOKINGS,[]);
});
test('journey passenger changes replace the total, not add a hidden Thai or untiered count',()=>{
  const c=load();c.bookingV2SetBookingType('transfer_only');
  c._bkV2.newBooking.trips[0].pax={ad:1,ad_fr:2,ad_th:3};
  c.bookingV2TransferTripSet(0,'pax.ad_fr','4');
  assert.deepEqual(plain(c._bkV2.newBooking.trips[0].pax),{ad_fr:4});
});
test('voucher escapes guest facts and hides the agreed price from the guest copy',()=>{
  const c=load(),b={id:'B1',leadPax:'<script>bad()</script>',total:1800,trips:[]};
  assert.doesNotMatch(c.bookingV2TransferVoucher(b,'guest'),/<script>|Billing total|1800/);
  assert.match(c.bookingV2TransferVoucher(b,'agent'),/Billing total[\s\S]*1,800/);
});
