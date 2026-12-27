export const storageKey='af-wealth-register-2',legacyKey='alberth-asset-ledger-v1';
export const tokens=['BTC','ETH','SOL','USDT','ADA','XRP','AVAX','DOGE','USDC','BNB'];
export const groups={bank:'Bank account',cash:'Cash & e-wallet',deposit:'Term deposit',stock:'Stocks & ETFs',bond:'Bond / mutual fund',crypto:'Crypto',property:'Property',business:'Private business',gold:'Gold & collectibles',vehicle:'Vehicle',receivable:'Money owed to me',other:'Other asset',debt:'Loan or liability'};
export const currencies=['IDR','USD','SGD','EUR','GBP','JPY','AUD','CNY','MYR','HKD'];
export const day=()=>new Date(Date.now()+25200000).toISOString().slice(0,10);
export function migrate(old={}){
 const rows=[],rate=Number(old.rate)>0?Number(old.rate):16000;
 const add=(kind,name,qty,unit,currency,symbol='')=>{if(Number(qty)>0)rows.push({id:'legacy-'+(symbol||currency),kind,name,qty:kind==='crypto'?Number(qty):1,price:kind==='crypto'?(Number(unit)||0):Number(qty),currency,symbol,place:'Imported holdings',fx:currency==='USD'?rate:1,notes:'Carried over from Wealth v1',asof:'',auto:kind==='crypto'})};
 add('bank','Dollar reserve',old.cash,1,'USD');add('cash','Rupiah reserve',old.idr,1,'IDR');
 for(let t of tokens)add('crypto',t,old[t],old[t+'price'],'USD',t);
 return {version:2,rate,cc:'IDR',capital:Number(old.capital||0),rows,prices:{},history:[],legacy:!!rows.length}
}
export function validate(b){
 if(!b||b.version!==2||!Number.isFinite(b.rate)||b.rate<1||b.rate>1e7||!['IDR','USD'].includes(b.cc)||!Array.isArray(b.rows)||b.rows.length>5000||!Array.isArray(b.history)||!b.prices||typeof b.prices!=='object'||!Number.isFinite(b.capital)||b.capital<0)throw Error('Select a valid Wealth backup.');
 const ids=new Set();
 for(let x of b.rows){
 if(!Object.hasOwn(groups,x.kind)||typeof x.id!=='string'||!/^[a-zA-Z0-9_-]{1,70}$/.test(x.id)||ids.has(x.id)||!currencies.includes(x.currency)||!x.name||typeof x.name!=='string'||typeof x.place!=='string'||!Number.isFinite(x.qty)||!(x.qty>0)||!Number.isFinite(x.price)||x.price<0||(x.auto&&(!tokens.includes(x.symbol)||x.kind!=='crypto'||x.currency!=='USD'))||!Number.isFinite(x.fx)||x.fx<=0||x.qty*x.price*(x.currency==='IDR'?1:x.currency==='USD'?b.rate:x.fx)>Number.MAX_SAFE_INTEGER)throw Error('Check the asset name, amount, price and currency.');ids.add(x.id);
 for(let f of ['asof','due'])if(x[f]&&!/^\d{4}-\d{2}-\d{2}$/.test(x[f]))throw Error('Use valid dates.');
 }
 for(let [s,p] of Object.entries(b.prices))if(!tokens.includes(s)||!Number.isFinite(p.usd)||p.usd<=0||!Number.isFinite(p.at))throw Error('Invalid price data.');
 if(!b.history.every(h=>/^\d{4}-\d{2}-\d{2}$/.test(h.date)&&Number.isFinite(h.net)&&Number.isFinite(h.debt)&&Number.isFinite(h.assets)))throw Error('Invalid history.');return b
}
export function loadBook(){let old=localStorage.getItem(storageKey);return old?validate(JSON.parse(old)):migrate(JSON.parse(localStorage.getItem(legacyKey)||'{}'))}
export function snapshot(b=loadBook()){
 const rows=b.rows.map(x=>{
 const quote=x.auto&&b.prices[x.symbol],px=quote?.usd||x.price,fx=x.currency==='IDR'?1:x.currency==='USD'?b.rate:x.fx;
 return {...x,px,fx,value:Math.round(x.qty*px*fx),unpriced:!px,quoted:quote?.at||0}
 });
 let assets=0,debt=0,cash=0;for(let row of rows){if(row.kind==='debt')debt+=row.value;else assets+=row.value;if(['bank','cash'].includes(row.kind))cash+=row.value}
 if(!Number.isSafeInteger(assets)||!Number.isSafeInteger(debt))throw Error('Total above the supported range.');
 return {assets,debt,cash,net:assets-debt,rows,missing:rows.filter(r=>r.unpriced)}
}
