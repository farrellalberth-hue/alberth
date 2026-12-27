const assert=require('node:assert/strict'),router=require('../api/viel.js');
const request=async(method,params={},origin)=>{const headers={'content-type':'application/json',host:'test',origin};const res={setHeader(){},status(n){this.n=n;return this},end(){return this.n},json(v){return v}};return router({method:'POST',url:'/api/viel?action=mcp',headers,body:{id:1,jsonrpc:'2.0',method,params}},res)};
(async()=>{
const engine=await import('../hire/viel/engine.mjs');const a=engine.ledger(engine.samples,50000,250000);assert.deepEqual([a.count,a.ok,a.closing,a.gap,a.issues.length],[4,2,340000,-90000,2]);assert.equal(engine.route("analisis btc dan eth"),"market");assert.equal(engine.route("berita makro"),"macro");assert.equal(engine.route("tinjau kekayaan saya"),"portfolio");let s=engine.stats({arr:Array.from({length:35},(_,i)=>[i*864e5,i===5?2:1])});assert.equal(s.draw,-.5);assert.equal(s.change,0);
assert.equal((await request('initialize')).result.serverInfo.name,'viel-public-research');
assert.equal((await request('tools/list')).result.tools.length,2);
assert.equal((await request('tools/call',{name:'market_daily',arguments:{symbol:'AAA'}})).error.code,-32602);
assert.equal((await request('tools/list',{},'https://unknown.invalid')),403);
console.log('PASS local audit, markets, route decisions and MCP protocol');
})()
;(async()=>{
 const {migrate,validate,snapshot}=await import('../hire/wealth-lab/ledger.mjs')
 const b=migrate({cash:15,idr:200000,ETH:2,ETHprice:100,rate:16000,capital:10});
 const row={id:'one',kind:'debt',name:'Test',place:'Test',qty:1,currency:'IDR',fx:1,price:50000};
 b.rows.push(row,{...row,id:'two',kind:'gold',currency:'SGD',fx:12000,price:15,qty:2});
 const a=snapshot(validate(b));
 assert.deepEqual([a.net,a.assets,a.debt,a.cash],[3950000,4000000,50000,440000]);
 b.prices.ETH={at:Date.now(),usd:130};assert.equal(snapshot(validate(b)).net,4910000)
 assert.throws(()=>validate({...b,rows:[row,row]}));assert.throws(()=>validate({...b,rows:[{...row,price:-2}]}))
 assert.throws(()=>validate({...b,rate:0}));assert.throws(()=>validate({...b,prices:{ETH:{at:0,usd:-1}}}))
 assert.equal(snapshot(migrate({BTC:4})).missing.length,1);
 console.log('PASS Wealth legacy migration, FX, valuation, debt, quotes, duplicate and invalid data checks')
})()
;(async()=>{
 const {briefing,tasks}=await import('../hire/viel/briefing.mjs');
 const {route}=await import('../hire/viel/engine.mjs');
 const {migrate}=await import('../hire/wealth-lab/ledger.mjs');
 const b=migrate({cash:250,idr:4200,rate:16000});assert.equal(b.rows[0].qty,1);assert.equal(b.rows[0].price,250);
 assert.equal(route('siapkan laporan pagi'),'brief');assert.equal(route('owner briefing'),'brief');
 const notes=[{text:'- TODO ACME\n- [x] done\n- [ ] Contract'}];
 assert.equal(tasks(notes).length,2);
 let reads=[],steps=[];
 const data={day:'2026-12-27',health:[{name:'Feed',ok:true}],news:[{date:'2026-12-23',title:'Release',url:'https://www.ecb.europa.eu/',source:'ECB'}]};
 const fixture={cfg:{watch:['BTC','ETH'],todos:true,wealth:true},notes,add:(who)=>steps.push(who),proposal:{name:'FORGE',title:'Review'},daily:async()=>data,api:async(...args)=>{
 reads.push(args);if(args[2].includes('ETH'))throw Error('missing');
 return {provider:'Test',pair:'BTCUSDT',url:'https://www.example.org',arr:Array.from({length:35},(_,i)=>[i*864e5,100+i])}
 },book:()=>({rows:[{kind:'debt',due:'2025-01-01',value:300}],missing:[],net:900,cash:1200,debt:300})};
 let r=await briefing(fixture);assert.match(r.answer,/900/);assert.match(r.answer,/ACME/);assert.match(r.answer,/due by today · 1/);assert.match(r.warning,/ETH/);assert.equal(r.sources.length,2);assert(!JSON.stringify(reads).includes('ACME'));assert(steps.length>=7);
 r=await briefing({...fixture,cfg:{watch:[]},book:()=>{throw Error('private read')}});assert(!r.warning&&!r.answer.includes('ACME'));
 console.log('PASS multi-step briefing, private opt-in, partial feeds, no private API payloads')
})()
