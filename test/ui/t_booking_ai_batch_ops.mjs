// Real API contract test for the batch editor's payloads. In-memory local backend only;
// no production database, provider key or AI request.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import vm from 'node:vm';

const root = process.cwd();
const backend = spawn(process.execPath, ['--import', 'tsx', path.join(root,'test/helpers/ops-backend-local.mjs')], {
  cwd: process.env.OPS_BACKEND_DIR || 'D:/projects/operation-backend',
  env: { ...process.env, ERROR_LANG: 'en', WEATHER_SCHEDULER: 'off' }, stdio: ['ignore','pipe','pipe'],
});
let logs = '';
try {
  const port = await new Promise((resolve,reject) => {
    const timeout = setTimeout(() => reject(new Error('Local API did not start: '+logs)),30000);
    backend.on('error',(e) => { clearTimeout(timeout); reject(e); });
    backend.on('exit',(code) => { if(code){ clearTimeout(timeout); reject(new Error('Local API exited: '+logs)); } });
    backend.stdout.on('data',(b) => {
      logs += b;
      const match = /OPS_LISTENING (\d+)/.exec(logs);
      if(match){ clearTimeout(timeout); resolve(Number(match[1])); }
    });
    backend.stderr.on('data',(b) => { logs += b; });
  });
  const base = `http://127.0.0.1:${port}`;
  const login = await fetch(base+'/v1/login',{ method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ username:'tester',password:'pw' }) });
  const token = (await login.json()).access_token;
  assert.ok(token,'local login');
  const api = async (method,url,body) => {
    const response = await fetch(base+url,{method,headers:{authorization:'Bearer '+token,'Content-Type':'application/json'},...(body ? {body:JSON.stringify(body)} : {})});
    return { status:response.status, body:response.status === 204 ? null : await response.json() };
  };
  const date = new Date(); date.setDate(date.getDate()+1);
  const day = date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  const deployment = await api('POST','/operations/deployments',{ boat_id:'b6',route_id:'r5',service_date:day,capacity:40,license_pax:47 });
  assert.equal(deployment.status,201,JSON.stringify(deployment.body));
  const context = vm.createContext({ window:{},crypto:{randomUUID} });
  vm.runInContext(await readFile('allotment_v2/js/ops/42-ops-booking-import-batch.js','utf8'),context);
  const B = context.window.laBookingImportBatch;
  const extracted = (ref,name) => ({
    voucher_ref:ref,lead_name:name,phone:'+6600123456',email:null,hotel:'Hotel',room:'004',notes:'',warnings:[],
    passengers:[{name,nationality:'RU',type:'AD'}],
    trips:[{route_id:'r5',date:day,booking_mode:'seat',pax:{ad_fr:1}}],
  });
  const rows = B.createRows([extracted('BATCH-1','First'),extracted('BATCH-2','Missing nationality'),extracted('BATCH-3','Third')],'a01');
  rows.forEach((r) => { r.facts.guide_english = true; r.facts.trips[0].zone = 'NoTransfer'; });
  Object.assign(rows[0].facts, {cash_on_tour_amount:200,cash_on_tour_currency:'THB',
    cash_on_tour_handling:'separate',cash_on_tour_note:'Luggage',cash_on_tour_confirmed:true,
    large_luggage:1,small_luggage:1,backpacks:2,boat_restriction:'CAT 1 LOVE'});
  // NoTransfer intentionally clears pickup on the server; this row has a normal transfer zone.
  Object.assign(rows[0].facts.trips[0], {zone:'PK',pickup_time:'07:00',pickup_time_end:'07:10'});
  rows[1].facts.lead_nationality = '';
  const results = [];
  for (const row of rows) {
    const body = B.payload(row);
    const checked = await api('POST','/v1/bookings/check',body);
    results.push(checked.status < 300 ? await api('POST','/v1/bookings',body) : checked);
  }
  assert.deepEqual(results.map((r) => r.status),[201,400,201]);
  assert.equal(results[1].body.code,'booking_incomplete');
  assert.equal(results[0].body.price_mode,'rate');
  assert.ok(results[0].body.total > 0,'server calculated the price');
  assert.equal(results[0].body.room_number,'004');
  assert.equal(results[0].body.external_id,rows[0].key);
  const found = await api('GET','/v1/bookings/'+encodeURIComponent(rows[0].key));
  assert.equal(found.status,200);
  assert.equal(found.body.id,results[0].body.id,'external ID can reconcile a lost create response');
  assert.equal(found.body.cash_on_tour_amount,200);
  assert.equal(found.body.cash_on_tour_currency,'THB');
  assert.equal(found.body.cash_on_tour_handling,'separate');
  assert.equal(found.body.large_luggage,1);
  assert.equal(found.body.trips[0].pickup_time,'07:00',JSON.stringify(found.body.trips[0]));
  assert.equal(found.body.trips[0].pickup_time_end,'07:10');
  assert.match(found.body.notes,/small: 1, backpacks: 2/);
  assert.match(found.body.notes,/CAT 1 LOVE/);
  assert.equal(found.body.payment_state,'none','COT proposal never records a collected payment');
  const repeated = await api('POST','/v1/bookings',B.payload(rows[0]));
  assert.equal(repeated.status,409);
  assert.equal(repeated.body.code,'duplicate_external_id','same submission cannot create twice');
  rows[1].facts.lead_nationality = 'RU';
  const fixed = await api('POST','/v1/bookings',B.payload(rows[1]));
  assert.equal(fixed.status,201,JSON.stringify(fixed.body));
  assert.equal((await api('GET','/v1/bookings')).body.bookings.length,3);
  console.log('PASS: real API accepts batch-editor payloads, prices normally, refuses incomplete rows independently, accepts corrected retry, and durably prevents duplicate external IDs.');
} finally {
  backend.kill();
}
