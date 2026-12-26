import {reconcile} from '../hire/demo/reconcile.mjs';
import assert from 'node:assert/strict';
const run=(inv,pay)=>reconcile('Invoice,Total IDR\n'+inv,'Invoice,Payment ID,Amount IDR\n'+pay);
const s=run('0001,142000\n2,50000\n3,10000\n4,100','0001,L1,90000\n0001,L2,52000\n2,L3,30000\n3,L4,12000\n3,L5,-1000\n5,L6,120000');
assert.deepEqual(s.map(x=>x.diff),[0n,20000n,-1000n,100n,null]);
assert.deepEqual(s.map(x=>x.status),['Matched','Short','Overpaid','No payment','No invoice']);
assert.throws(()=>run('1,20\n1,25','1,y,5'),/repeats/);
assert.throws(()=>run('1,20','1,y,5\n2,y,8'),/repeats/);
assert.throws(()=>run('x,50.05','x,c,50'),/whole/);
assert.throws(()=>run('x,10','x,c,5,500'),/matching columns/);
assert.equal(run('"Y,Z",50','"Y,Z",X3,50')[0].status,'Matched');
assert.equal(run('1,9007199254740993','1,Y,9007199254740992')[0].diff,1n);
assert.equal(reconcile('Invoice;Total\nA;7','Invoice\tPayment ID\tAmount\nA\t12\t7')[0].diff,0n);
const n=10000;const bulk=run(Array.from({length:n},(_,i)=>i+',45').join('\n'),Array.from({length:n},(_,i)=>i+',P'+i+',45').join('\n'));assert.equal(bulk.filter(r=>r.diff===0n).length,n);
console.log('PASS exact IDR, partial payments, refunds, invalid data, duplicates, unmatched references and 10,000 matches');

// Load the browser rules without running UI or persistent storage code.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const code=path=>readFileSync(new URL('../hire/'+path,import.meta.url),'utf8');
const career=code('career/workspace.js');
const score=runInNewContext(career.slice(career.indexOf('let rules='),career.indexOf('function render()'))+'; assess',{settingsKey:'test',localStorage:{getItem:()=>null}});
const applicants=Array.from({length:1000},(_,i)=>({text:i%5?'React developer':'React and JavaScript developer'}));
assert.equal(applicants.filter(cv=>score(cv).group==='priority').length,200);
assert.equal(score({text:'React and TypeScript'}).pts,70);
assert.equal(score({text:'React and TypeScript'}, {cutoff:80,items:[['React',20],['TypeScript',50],['Python',30]]}).group,'below');
assert.equal(score({text:'I have no experience with React. Never used JavaScript.'}).pts,0);
assert.equal(score({text:'Reactivity and Java'}).pts,0);
assert.equal(score({text:'React and TypeScript',issue:'Partial text'}).group,'check');

const sales=code('sales/workspace.js');
const intent=runInNewContext(sales.slice(sales.indexOf('const last='),sales.indexOf('async function ingest'))+'; signals');
const log=(...inputs)=>intent({log:inputs.map(text=>({text}))});
assert.equal(log('Kak, saya mau beli hari ini.').hot,true);
assert.equal(log('Kak, saya mau beli.','Batal beli.').hot,false);
assert.equal(log('How much is it?','Stop messaging me').stop,true);
assert.match(log('Berapa harga barang ini kak?').style,/Indonesian/);

const wallet=code('web3-wallet/workspace.js');
const amounts=runInNewContext(wallet.slice(wallet.indexOf('const main='),wallet.indexOf('let provider,'))+';({units,format})');
assert.equal(amounts.units('0.5','ETH'),500000000000000000n);
assert.equal(amounts.units('7.000009','USDT'),7000009n);
assert.throws(()=>amounts.units('0.0000009','USDT'));
for(const value of ['0','1e1','-1','0x03'])assert.throws(()=>amounts.units(value,'ETH'));
assert.equal(amounts.format(1000000000n,'USDT'),'1000');
console.log('PASS weighted CV triage, manual review, CRM signals, opt-outs and token units');
