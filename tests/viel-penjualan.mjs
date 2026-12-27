import assert from 'node:assert/strict';
import {checkSales,isSales,salesExample} from '../hire/viel/penjualan.mjs';
import {route} from '../hire/viel/engine.mjs';
import server from '../api/viel.js';
const header=salesExample.split('\n')[0];
const run=text=>checkSales(text,'2026-12-27');
const simple=run(salesExample);
assert.deepEqual([simple.paid,simple.open,simple.late,simple.excluded,simple.held],[450000,150000,150000,2,2]);
assert.equal(isSales(salesExample),true);
assert(!JSON.stringify(simple).match(/Toko|Contoh|INV-0/));
const rows=[header,
'P,"Test, ""name""\nPlace",2026-01-01,,100000,Lunas,0,Transfer,2026-01-12',
'A,,2026-01-01,2026-12-27,2000,Terkirim,5,,',
'B,,2026-01-01,2026-12-20,4800,Terkirim,0,,',
'C,,2026-01-01,2026-12-19,5300,Jatuh Tempo,0,,',
'D,,2026-01-01,2026-11-26,6500,Terkirim,0,,',
'E,,2026-01-01,,1800,Terkirim,0,,',
'F,,2026-01-01,2026-02-30,5000,Jatuh Tempo,0,,',
'G,,2026-01-01,,5000,Wrong,0,,',
'H,,2026-01-01,,1000,Draft,0,,',
'I,,2026-01-01,2026-12-01,5000,Terkirim,0,,2026-01-01',
'J,,2026-01-01,2026-12-01,=777,Lunas,0,,',
'X,,2026-01-01,2026-12-01,75,Lunas,0,,',
'x,,2026-01-01,2026-12-01,75,Lunas,0,,'];
const out=run('\uFEFF'+rows.join('\r\n'));
assert.deepEqual([out.paid,out.open,out.late,out.excluded,out.held],[100000,20400,16600,1,6]);
assert.deepEqual(out.bands,[4800,5300,6500]);
assert.match(out.warning,/1 open without/);
assert.doesNotMatch(JSON.stringify(out),/Place|Test|=777/);
assert.throws(()=>run('reference,amount\n1,250'));
assert.throws(()=>run(header+'\n"truncated'));
assert.throws(()=>run(header));
assert.equal(route('Audit piutang ERP'),'audit');
assert.equal(route('Write an email for invoice B-22'),'mail');
let status;
const res={setHeader(){},status(){return this},json(data){status=data}};
const original=process.env.VIEL_HOSTED;
try{
 process.env.VIEL_HOSTED='off';
 await server({method:'GET',headers:{'x-vercel-oidc-token':'test'},url:'/?action=status'},res);
 assert.equal(status.hosted,false);assert.equal(status.free,false);assert.equal(status.model,null);
}finally{if(original==null)delete process.env.VIEL_HOSTED;else process.env.VIEL_HOSTED=original}
console.log('PASS Penjualan quotes, aging cutoffs, payment statuses, duplicate exclusions, privacy and AI availability');
