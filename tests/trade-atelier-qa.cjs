const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const {createHmac}=require('node:crypto');
const fs=require('node:fs');
const {check}=require('../api/trade-atelier-bybit');
const key='alberth-trade-atelier-setups-v1',sheetKey='alberth-trade-atelier-strategy-v1';
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEUlEQVR4nGP4z8DA8B+MgBgAHfAD/dPQfSYAAAAASUVORK5CYII=','base64');
const base=process.env.QA_URL||'http://127.0.0.1:8765/hire/wealth/';
const prod='https://alberth-portfolio-one.vercel.app/hire/wealth/';
const old={id:'legacy-1',pair:'ETHUSDT',direction:'Long',reason:'deviation',sheet:'Deviation',date:'2025-01-01',learning:'legacy note',outcome:'win',customField:'keep this',before:null,after:null};
async function apiTests(){
 const data={key:'dummy_key_123',network:'testnet',timestamp:String(Date.now()),verifySignature:'a'.repeat(64),walletSignature:'b'.repeat(64)};
 let calls=[];
 const request=(readOnly)=>async(url,options)=>{calls.push(url);assert.equal(options.method,'GET');assert.equal(options.redirect,'error');return {ok:true,json:async()=>url.includes('query-api')?{retCode:0,result:{readOnly}}:{retCode:0,result:{list:[{accountType:'UNIFIED',totalEquity:'123.45'}]}}}};
 assert.equal((await check(data,request(0))).status,403);assert.equal(calls.length,1);
 calls=[];const success=await check(data,request(1));assert.equal(success.status,200);assert.equal(success.equity,'123.45');assert.equal(calls.length,2);assert(calls.every(u=>u.startsWith('https://api-testnet.bybit.com/v5/')));
 assert.equal((await check({...data,network:'https://evil.invalid'},request(1))).status,400);
 assert.equal((await check({...data,timestamp:'1000000000000'},request(1))).status,400);
 assert.equal((await check(data,async()=>{throw Error('test')})).status,502);
 console.log('PASS API: rejects write keys, fixed GET endpoints, valid read-only snapshot, expired signatures, invalid network, upstream failure');
}
(async()=>{await apiTests();const browser=await chromium.launch({headless:true});fs.mkdirSync('qa-artifacts',{recursive:true});
try{
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]){
 const live=await browser.newPage({viewport:{width,height},isMobile:name==='mobile',hasTouch:name==='mobile'});
 try{const response=await live.goto(prod,{waitUntil:'domcontentloaded',timeout:30000});assert.equal(response.status(),200);await live.locator('[data-view="journal"]').click();await live.screenshot({path:'qa-artifacts/production-before-'+name+'.png',fullPage:true});console.log('LIVE production '+name+' HTTP 200, journal visible; width '+await live.evaluate(()=>document.documentElement.scrollWidth)+' / '+width)}finally{await live.close()}
 const page=await browser.newPage({viewport:{width,height},isMobile:name==='mobile',hasTouch:name==='mobile'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({key,sheetKey,old})=>{
   if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify([old]));localStorage.setItem(sheetKey,JSON.stringify([{id:'old-manual',name:'Legacy custom'}]));}
   window.SpeechRecognition=class {start(){this.onstart?.();this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:'pair BTCUSDT, short, reason fibonacci + resistance + vwap'}],{isFinal:true})]});this.onend?.()}abort(){}stop(){this.onend?.()}};
 },{key,sheetKey,old});
 await page.goto(base);await page.locator('[data-view="journal"]').click();
 const tab=name=>page.getByRole('tab',{name,exact:true});
 const count=()=>page.locator('#setupCount').innerText();
 const assertWidth=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'horizontal document overflow '+name);
 await assertWidth();assert.equal(await count(),'1 SETUPS');assert(await tab('Legacy custom').isVisible());assert(await tab('Breakout').isVisible());
 await page.locator('#setupVoiceBtn').click();assert.equal(await page.locator('#setupPair').inputValue(),'BTCUSDT');assert.equal(await page.locator('#setupDirection').inputValue(),'Short');assert.match(await page.locator('#setupReason').inputValue(),/fibonacci/);
 await page.locator('#setupReason').fill('fibo + devation + resistance + vwap + custom alpha');
 await page.locator('#beforeEvaluation').fill('expected confirmation');
 await page.locator('#afterEvaluation').fill('new learning after');
 await page.locator('#setupLearning').fill('overall lesson');
 await page.locator('#beforeFile').setInputFiles({name:'chart.png',mimeType:'image/png',buffer:png});await page.locator('#beforePreview').waitFor({state:'visible'});
 await page.locator('#afterZone').focus();await page.evaluate(bytes=>{const data=new DataTransfer();data.items.add(new File([new Uint8Array(bytes)],'pasted.png',{type:'image/png'}));document.querySelector('#afterZone').dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));},Array.from(png));await page.locator('#afterPreview').waitFor({state:'visible'});
 await page.locator('#setupOutcome').selectOption('win');
 await page.locator('#setupSubmit').click();
 await page.locator('.setup-card').filter({hasText:'BTCUSDT'}).waitFor();
 assert.equal(await count(),'2 SETUPS');
 for(const n of ['Fibonacci','Resistance','Vwap','Custom alpha','Breakout','Legacy custom'])assert(await tab(n).isVisible(),n);
 await tab('Fibonacci').click();assert.equal(await count(),'1 SETUPS');
 await tab('Breakout').click();assert.equal(await count(),'0 SETUPS');
 await tab('Fibonacci').click();assert.equal(await count(),'1 SETUPS');
 const card=page.locator('.setup-card').filter({hasText:'BTCUSDT'});assert.match(await card.innerText(),/expected confirmation/);assert.match(await card.innerText(),/new learning after/);assert.match(await card.innerText(),/overall lesson/);assert.equal(await card.locator('img').count(),2);
 await page.screenshot({path:'qa-artifacts/candidate-journal-'+name+'.png',fullPage:true});await assertWidth();
 await page.locator('[data-view="analytics"]').click();const rows=page.locator('#strategyWinRates tr');
 const rate=async(strategy,number)=>{const row=rows.filter({has:page.getByRole('cell',{name:strategy,exact:true})});assert.equal(await row.count(),1,'row '+strategy);assert.match(await row.innerText(),new RegExp(number.replace('.','\\.')+'%'))};
 await rate('resistance','100.0');await rate('deviation','100.0');await rate('deviation (only)','100.0');
 await page.locator('[data-view="journal"]').click();await card.locator('[data-edit-setup]').click();assert.equal(await page.locator('#beforeEvaluation').inputValue(),'expected confirmation');assert.equal(await page.locator('#afterEvaluation').inputValue(),'new learning after');assert.equal(await page.locator('#setupLearning').inputValue(),'overall lesson');
 await page.locator('#afterEvaluation').fill('updated lesson');await page.locator('#setupOutcome').selectOption('loss');await page.locator('#setupSubmit').click();
 await page.locator('[data-view="analytics"]').click();await rate('fibonacci','0.0');await rate('resistance','0.0');await rate('deviation','50.0');await rate('deviation (only)','100.0');await rate('custom alpha + deviation + fibonacci + resistance + vwap','0.0');await assertWidth();
 assert(await page.locator('#strategyWinRates').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'strategy table must fit mobile viewport');await page.screenshot({path:'qa-artifacts/candidate-analytics-'+name+'.png',fullPage:true});
 await page.reload();await page.locator('[data-view="analytics"]').click();await rate('deviation','50.0');await rate('fibonacci','0.0');
 const saved=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);assert.deepEqual(saved.find(x=>x.id===old.id),old);const newer=saved.find(x=>x.pair==='BTCUSDT');assert.equal(newer.afterEvaluation,'updated lesson');assert(newer.before.startsWith('data:image/jpeg'));assert(newer.after.startsWith('data:image/jpeg'));
 await page.locator('[data-view="journal"]').click();await tab('Fibonacci').click();assert.equal(await count(),'1 SETUPS');await card.locator('[data-edit-setup]').click();await page.locator('#setupOutcome').selectOption('breakeven');await page.locator('#setupSubmit').click();await page.locator('[data-view="analytics"]').click();await rate('deviation','100.0');assert.equal(await rows.filter({has:page.getByRole('cell',{name:'fibonacci',exact:true})}).count(),0);
 let called=0;await page.route('**/api/trade-atelier-bybit',async route=>{called++;const body=route.request().postDataJSON();assert(!('secret' in body));assert.equal(body.verifySignature,createHmac('sha256','dummy-secret').update(body.timestamp+body.key+'5000').digest('hex'));assert.equal(body.walletSignature,createHmac('sha256','dummy-secret').update(body.timestamp+body.key+'5000accountType=UNIFIED').digest('hex'));await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({verified:true,network:'testnet',equity:'123.45',message:'Mock verified'})})});
 await page.locator('[data-view="settings"]').click();await page.locator('#bybitNetwork').selectOption('testnet');await page.locator('#bybitKey').fill('dummy_key_123');await page.locator('#bybitSecret').fill('dummy-secret');await page.locator('#bybitConnectBtn').click();await page.getByText('Verified · testnet').waitFor();assert.equal(called,1);assert.equal(await page.locator('#bybitKey').inputValue(),'');assert.equal(await page.locator('#bybitSecret').inputValue(),'');assert(!(await page.evaluate(()=>JSON.stringify(localStorage))).includes('dummy-secret'));await assertWidth();
 await page.screenshot({path:'qa-artifacts/candidate-bybit-'+name+'.png',fullPage:true});assert.deepEqual(errors,[]);
 console.log('PASS '+name+': legacy data intact, voice command mock, screenshots, evaluation, edit, tabs, exact and individual analytics, TP/SL/BE, refresh, Bybit signed request, no overflow, no JS errors');await page.close();
 }
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
