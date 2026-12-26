const $=id=>document.getElementById(id),key='alberth-asset-ledger-v1',tokens=['BTC','ETH','SOL','USDT','ADA','XRP','AVAX','DOGE'],colors=['#eda447','#999aeb','#6fd5aa','#46a0a0','#7ca4cc','#fb9898','#bf7c88','#d9cc92','#e8d8bb'];
let rates={},cc='USD',state=Object.assign({cash:0,idr:0,capital:0,rate:16000},JSON.parse(localStorage.getItem(key)||'{}')),busy=false;
const icon=s=>'<span class="slug"><img src="https://alberth-web3-wallet.vercel.app/assets/'+s.toLowerCase()+'.png" alt="" width="30" height="30"><b>'+s+'</b></span>',money=n=>new Intl.NumberFormat(cc==='USD'?'en-US':'id-ID',{style:'currency',currency:cc,maximumFractionDigits:cc==='IDR'?0:Math.abs(n)<1?6:2}).format(n*(cc==='USD'?1:state.rate));
const value=s=>Number(state[s]||0),quote=s=>rates[s]&&Date.now()-rates[s].at<180000?rates[s].price:0,price=s=>quote(s)||value(s+'price'),amount=s=>value(s)*price(s),cash=()=>state.cash+state.idr/state.rate;
function view(v){
 if(!['overview','market','holdings','scenario'].includes(v))v='overview';
 for(const el of document.querySelectorAll('.view'))el.hidden=el.id!==v;
 for(const b of document.querySelectorAll('[data-view]')){b.removeAttribute('aria-current');if(v===b.dataset.view){b.setAttribute('aria-current','page');$('crumb').textContent=b.textContent}}
 if(v==='holdings')for(let el of $('edit').elements)if(el.name)el.value=state[el.name]??'';
 window.scrollTo({top:0,behavior:'instant'})
}
for(let b of document.querySelectorAll('[data-view],[data-go]'))b.onclick=()=>{location.hash=b.dataset.view||b.dataset.go};
$('to-journal').onclick=()=>location.href='../trade-atelier/';window.onhashchange=()=>view(location.hash.slice(1));
$('editor').innerHTML=tokens.map(s=>'<div class="editrow">'+icon(s)+'<label>Quantity<input type="number" min="0" max="1000000000000" step="any" name="'+s+'"></label><label>Manual USD<input type="number" min="0" max="1000000000000" step="any" name="'+s+'price"></label></div>').join('');
$('sliders').innerHTML=tokens.map(s=>'<label>'+s+' · <span id="pct'+s+'">0%</span><input id="move'+s+'" type="range" min="-100" max="200" value="0" step="1"></label>').join('');
$('edit').onsubmit=e=>{e.preventDefault();try{const next=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,Number(v)]));if(Object.values(next).some(x=>!Number.isFinite(x)||x>1e18))throw Error('Check the amounts.');localStorage.setItem(key,JSON.stringify(next));state=next;render();location.hash='overview'}catch(err){$('warning').textContent=err.message}};
function render(){
 const held=tokens.filter(s=>value(s)>0),total=held.reduce((a,s)=>a+amount(s),cash()),missing=held.filter(s=>!price(s)),available=!missing.length,stamp=new Date().toLocaleTimeString();
 $('total').textContent=available?money(total):'Incomplete';
 $('capital').textContent=money(state.capital);$('reserves').textContent=money(cash());
 $('profit').textContent=!available?'Missing price · '+missing.join(', '):!state.capital?'Add net contributions for return':(100*(total/state.capital-1)).toFixed(2)+'% since funding';
 $('rows').innerHTML=held.map(s=>'<div class="holding"><div>'+icon(s)+'</div><div>'+value(s)+'<small>'+(quote(s)?'Market quote':price(s)?'Manual price':'Unpriced')+'</small></div><div>'+(available&&total?(amount(s)/total*100).toFixed(2)+'%':'—')+'</div><div>'+(price(s)?money(amount(s)):'—')+'</div></div>').join('')+(cash()?'<div class="holding"><strong>Cash · USD + IDR</strong><b>'+money(cash())+'</b></div>':'')||'<p>No balances yet. Open Holdings to add your first position.</p>';
 $('ribbon').innerHTML=available&&total?tokens.concat('cash').map((s,i)=>'<i style="background:'+colors[i]+';width:'+100*(s==='cash'?cash():amount(s))/total+'%"></i>').join(''):'';
 const row=s=>'<a class="coinrow" href="../web3-wallet/?asset='+s+'">'+icon(s)+'<b>'+(quote(s)?money(quote(s)):'—')+'</b><small>'+(quote(s)?new Date(rates[s].at).toLocaleTimeString():'No fresh quote')+' ↗</small></a>';
 $('quotes').innerHTML=tokens.slice(0,3).map(row).join('');$('liveList').innerHTML=tokens.map(row).join('');
 $('timestamp').textContent='USD / IDR '+state.rate.toLocaleString('en-US')+' · editable rate. '+tokens.filter(quote).length+' of '+tokens.length+' fresh prices · Coinbase Exchange. '+(missing.length?'Set manual prices in Holdings.':'');
 let after=total;for(let s of tokens){let change=+$('move'+s).value;$('pct'+s).textContent=change+'%';after+=amount(s)*change/100}
 $('projection').textContent=available?money(after):'Incomplete';$('difference').textContent=available&&total?money(after-total)+' · '+((after/total-1)*100).toFixed(2)+'%':'Add holdings and prices first.'
}
$('zero').onclick=()=>{tokens.forEach(s=>$('move'+s).value='0');render()};$('sliders').oninput=render;
$('currency').onclick=()=>{cc=cc==='USD'?'IDR':'USD';$('currency').textContent=cc+' ⇄';render()};
$('export').onclick=()=>{const a=document.createElement('a');a.download='holdings.csv';a.href=URL.createObjectURL(new Blob([['Asset,Quantity,USD price,Market or manual,USD value',...tokens.map(s=>[s,value(s),price(s)||'',quote(s)?'Market':price(s)?'Manual':'Missing',price(s)?amount(s):''].join(',')),'USD,'+state.cash+',1,Cash,'+state.cash,'IDR,'+state.idr+','+1/state.rate+',Cash,'+state.idr/state.rate,'Net capital USD,'+state.capital].join('\n')],{type:'text/csv'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
async function sync(){if(busy||document.hidden)return;busy=true;$('reload').disabled=true;
 for(let i=0;i<tokens.length;i+=3)await Promise.all(tokens.slice(i,i+3).map(async s=>{
 for(let u of ['https://api.exchange.coinbase.com/products/'+s+'-USD/ticker','https://alberth-web3-wallet.vercel.app/api/market?q='+s+'-USD%2Fticker'])try{const r=await fetch(u,{signal:AbortSignal.timeout(5500),cache:'no-store'});if(!r.ok)continue;const v=await r.json(),at=Date.parse(v.time);if(v.price>0&&Number.isFinite(+v.price)&&at&&at<Date.now()+90000){rates[s]={at,price:+v.price};render();return}}catch{}
 }));busy=false;$('reload').disabled=false;render()}
$('reload').onclick=sync;view(location.hash.slice(1));render();sync();setInterval(sync,60000);document.addEventListener('visibilitychange',()=>{render();sync()})
