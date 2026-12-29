// Only market symbols are sent to the same-origin read-only chart.
const symbols=['BTC','ETH','SOL','XRP','AVAX','ADA','DOGE','USDT'];
const base=raw=>String(raw||'').toUpperCase().replace(/[\s/:_-]/g,'').replace(/(USDT|USDC|USD)(PERP)?$/,'')||String(raw||'').toUpperCase();
const journal=document.getElementById('setupPair');
const style=document.createElement('style');
style.textContent='.af-lens{width:min(1130px,96vw);max-width:100vw;max-height:100dvh;height:min(910px,96dvh);margin:auto;padding:0;background:#161424;border:1px solid #393347;border-radius:20px;color:white;box-shadow:0 22px 100px #0009;overflow:hidden}.af-lens[open]{display:flex;flex-direction:column}.af-lens::backdrop{background:#060815c7;backdrop-filter:blur(8px)}.af-lens .af-head{display:flex;align-items:center;justify-content:space-between;padding:8px 16px;gap:10px;font:500 13px/1.45 "Folio Sans",Arial,sans-serif;color:#d9d2ed;border-bottom:1px solid #393347}.af-lens .af-head button{margin:0;background:#302a40;color:white;font:22px Arial;padding:4px;border-radius:100%;border:0;width:35px;height:35px;flex-shrink:0;cursor:pointer}.af-lens iframe{min-height:0;flex:1;border:0;width:100%;background:#12121c}html:has(.af-lens[open]){overflow:hidden}#setupForm .af-snapshot{width:100%;margin:9px 0 4px;padding:10px 12px;border:1px solid #a5c8f5;font:650 13px "Folio Sans",sans-serif;color:#163b86;background:#e6f1ff;cursor:pointer;border-radius:10px}#setupForm .af-snapshot:hover{color:#0c2552;background:#c8ddff}@media(max-width:680px){dialog.af-lens{width:100vw;height:100dvh;border:0;border-radius:0}}';
document.head.append(style);
if(journal)for(const target of ['before','after']){
 const b=document.createElement('button');b.type='button';b.dataset.chart='BTC';b.dataset.dest=target;
 b.className='af-snapshot';b.textContent='Open spot chart · Fib ↗';
 document.getElementById(target+'File')?.after(b)
}
let active;
function openChart({chart,dest}){
 if(active)return;
 const hint=base(journal?.value||chart),symbol=symbols.includes(hint)?hint:'BTC';
 const d=document.createElement('dialog'),label='USD spot · Coinbase';
 d.className='af-lens';d.setAttribute('aria-label','Spot chart');
 d.innerHTML='<div class="af-head"><span></span><button type="button" aria-label="Close chart">×</button></div><iframe title="Interactive USD price chart" allow="fullscreen"></iframe>';
 const frame=d.querySelector('iframe'),url=new URL('../web3-wallet/chart.html',import.meta.url);
 url.searchParams.set('asset',symbol);
 if(dest)url.searchParams.set('attach',dest);
 d.querySelector('span').textContent=label+(dest?' · '+dest.toUpperCase()+' reference only. Futures prices may differ.':'')+(symbol!==hint?' Pair unavailable. Showing BTC.':'');
 document.body.append(d);active={d,frame,dest};
 d.querySelector('button').onclick=()=>d.close();
 d.onclose=()=>{active=null;d.remove()};frame.src=url;d.showModal()
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-chart]');if(b)openChart(b.dataset)});
window.addEventListener('message',e=>{
 if(!active||e.origin!==location.origin||e.source!==active.frame.contentWindow)return;
 const {d,dest}=active;
 if(e.data?.type==='af:close')return d.close();
 if(!journal||!['before','after'].includes(dest)||e.data?.type!=='af:chart')return;
 const {blob,pair}=e.data;
 if(!(blob instanceof Blob)||blob.type!=='image/png'||blob.size>12000000||!symbols.some(s=>s+'-USD'===pair))return;
 if(journal.value&&base(journal.value)!==pair.split('-')[0]&&!confirm('The selected spot market differs from your trade. Attach '+pair+' anyway?'))return;
 if(!document.getElementById(dest+'Preview').hidden&&!confirm('Replace the current '+dest+' image?'))return;
 const file=document.getElementById(dest+'File'),data=new DataTransfer();
 data.items.add(new File([blob],pair+'-'+dest+'.png',{type:'image/png'}));
 file.files=data.files;file.dispatchEvent(new Event('change',{bubbles:true}));d.close()
});
