import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || undefined});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  await page.setContent('<main></main>');
  for (const name of ['Modal','Confirm','ToggleAmt']) {
    await page.addScriptTag({ path:`allotment_v2/js/booking/bookingV2Reschedule${name}.js` });
  }
  await page.evaluate(() => {
    window.SB_BOOKINGS=[{id:'bk', opsId:'server', trips:[
      {date:'2026-12-20',pax:{ad:1}},
      {date:'2026-12-22',opsTripId:'source',pax:{ad_fr:4,chd_th:1},aboard:{lost:{ns:2,ad:1,chd:1}}}
    ]}];
    window.acctModal=html=>document.querySelector('main').innerHTML=html;
    window.acctModalClose=()=>acctModal('');
    window.laOps={enabled:()=>true};
    window.calls=[];
    window.laOpsBookingAction=async (id,kind,body,apply,title,full)=>{
      calls.push({kind,body,full});
      return calls.length===1 ? null : {id};
    };
    bookingV2RescheduleModal('bk',{date:'2026-12-22',note:'agent'});
  });
  assert.equal(await page.inputValue('#bkr-scope'),'some');
  assert.equal(await page.isDisabled('#bkr-scope option[value=all]'),true);
  assert.match(await page.textContent('#bkr-preview'),/3 คน .* 2 คน/);
  await page.fill('#bkr-newdate','2026-12-25');
  await page.fill('#bkr-reason','no-show');
  const confirm=page.getByText('Confirm reschedule');
  await confirm.click();
  assert.ok(await confirm.isVisible(), 'a refusal keeps the form open');
  await confirm.click();
  const [write]=await page.evaluate(()=>calls);
  assert.equal(write.kind,'reschedule-noshow');
  assert.equal(write.full,true);
  assert.equal(write.body.from_date,'2026-12-22');
  assert.equal(write.body.trip_id,'source');
  assert.deepEqual(write.body.move_pax,{ad_fr:1,chd_th:1});
  assert.equal(await confirm.count(),0);
} finally {
  await browser.close();
}
