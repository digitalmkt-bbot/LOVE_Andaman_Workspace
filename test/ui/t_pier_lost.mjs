import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const src = readFileSync(new URL('../../allotment_v2/js/08-app.js', import.meta.url), 'utf8');
const functions = ['poBoatKindSum','poBoatTable','poCloseOpen','poCloseReview','poCloseCalc','poMissSum','poNum','poV','poIn','poBtn'];
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addScriptTag({ content: [
    src.match(/var PO_MISS=\[[\s\S]*?\];/)[0],
    ...functions.map(name => src.match(new RegExp(`^function ${name}\\((?:.*\\}$|[\\s\\S]*?^\\})`, 'm'))[0]),
  ].join('\n') });
  await page.evaluate(() => {
    Object.assign(window, {
      _poDate:'2027-01-01', _poPier:'panwa', PO_KORDER:['tube'], PO_KIND:{tube:{t:'ท่อดำน้ำ',u:'ชิ้น'}},
      PIER_MOVES:[], poItemsAll:()=>[{id:'a',kind:'tube'}], poItem:()=>({kind:'tube',label:'ท่อ ผู้ใหญ่'}),
      poBoatCarry:()=>({}),poBoats:()=>[],poDayMoves:()=>[{itemId:'a',type:'lost',fine:400}],
      poModal:(title,body,foot)=>{document.body.innerHTML=title+body+foot;},
      poDuty:()=>[], poE:String, poSheetPending:()=>null,
      draw:(lost,ro=false)=>{
        window.poBoatStage=()=>({k:lost?'closed':'open'});
        window.poBoatSum=()=>({a:{iss:1,ret:0,lost,rep:0,wo:0,ob:0}});
        document.body.innerHTML=poBoatTable([{bid:'b',boat:{name:'Hermetis'}}],[],ro);
      },
    });
    draw(1);
  });
  assert.match(await page.innerText('body'), /ขาด 1/);
  const close = page.getByRole('button',{name:'ปิดยอด',exact:true});
  await close.click({timeout:2000});
  assert.match(await page.innerText('body'), /ลูกค้าไม่คืน 1 · ค่าปรับ 400 บาท/);
  assert.equal(await page.locator('input,[onclick*="poCloseSave"]').count(),0);
  await page.evaluate(()=>draw(0,true));
  assert.ok(await close.isDisabled());
  await page.evaluate(()=>draw(0));
  assert.ok(await close.isEnabled());
  for (const qty of [1,3]) {
    await page.evaluate(n=>{
      document.body.innerHTML=`<input id="poret_a" value="${n}" oninput="poCloseCalc('a',${n})"><div id="pomiss_a"></div>`;
      poCloseCalc('a',n);
    },qty);
    assert.equal(await page.locator('#pom_lost_a').count(),0);
    await page.fill('#poret_a',String(qty-1));
    await page.fill('#pom_lost_a','1');
    await page.fill('#pofine_a','400');
    assert.equal(await page.innerText('#pomsum_a'),'ระบุครบแล้ว 1/1');
  }
} finally {
  await browser.close();
}
