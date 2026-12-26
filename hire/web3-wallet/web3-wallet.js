(()=>{const $=id=>document.getElementById(id),clean=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');let timer;
function notify(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',5200)}
function display(el,html){el.innerHTML=html;if(matchMedia('(prefers-reduced-motion:no-preference)').matches)el.animate([{opacity:.58,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:325,easing:'ease-out'})}
function download(text,name,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1800)}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('Copied')}catch{notify('Clipboard unavailable. Select the text to copy it.')}}

const chart=$('chart'),ctx=chart.getContext('2d'),money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:v<5?6:2});
let pair='',sec=60,bars=[],spot=0,last=0,socket,version=0,poll,again,hover=-1,raf=0,pending=false,via='';
const counts={60:60,900:96,3600:168,21600:120},span=()=>counts[sec],stamp=t=>new Date(t).toLocaleTimeString('en-GB',{hour12:false});
function draw(){
 raf=0;const w=chart.clientWidth,h=chart.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!w||!h)return;
 chart.width=Math.round(r*w);chart.height=Math.round(r*h);ctx.scale(r,r);ctx.font='12px Geist, system-ui';ctx.fillStyle='#bfb5da';
 if(!bars.length){ctx.fillText(pending?'Requesting candles…':'Waiting for market data',14,h/2);return}
 const low=Math.min(...bars.map(a=>a[1])),hi=Math.max(...bars.map(a=>a[2])),pad=(hi-low)*.085||hi*.0005,range=hi-low+2*pad,area=w-80,dx=area/bars.length,y=v=>12+(hi+pad-v)/range*(h-42);
 for(let i=0;i<=4;i++){const v=hi+pad-range*i/4;ctx.strokeStyle='#ffffff17';ctx.beginPath();ctx.moveTo(0,y(v));ctx.lineTo(area,y(v));ctx.stroke();ctx.fillStyle='#bfb5da';ctx.fillText(v.toFixed(hi<3?5:2),area+6,y(v)+4)}
 bars.forEach(([t,l,high,o,c],i)=>{let x=(i+.5)*dx,bw=Math.max(1,Math.min(dx*.66,13));ctx.fillStyle=ctx.strokeStyle=c>=o?'#67e4c1':'#ff879f';ctx.beginPath();ctx.moveTo(x,y(l));ctx.lineTo(x,y(high));ctx.stroke();ctx.fillRect(x-bw/2,Math.min(y(c),y(o)),bw,Math.max(1.4,Math.abs(y(c)-y(o))))});
 const label=t=>sec<3600?stamp(t*1000).slice(0,5):new Date(t*1000).toLocaleDateString('en-GB',{month:'short',day:'numeric'});
 ctx.fillStyle='#bfb5da';for(let i=0;i<3;i++){let ix=Math.floor((bars.length-1)*i/2);ctx.fillText(label(bars[ix][0]),Math.max(0,ix*dx-i*20),h-5)}
 if(hover>=0){const x=(hover+.5)*dx;ctx.strokeStyle='#e9e2fdaf';ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(x,4);ctx.lineTo(x,h-24);ctx.stroke()}
 let [t,l,high,o,c]=bars[Math.min(hover<0?bars.length-1:hover,bars.length-1)];
 $('readout').textContent=new Date(t*1000).toLocaleString()+'  ·  Open '+money(o)+'  ·  High '+money(high)+'  ·  Low '+money(l)+'  ·  Close '+money(c);
 const start=bars[0][3],p=spot||bars.at(-1)[4];$('price').textContent=money(p);
 $('change').textContent=(p>=start?'+':'')+((p/start-1)*100).toFixed(2)+'% · '+(bars.length<span()?'available data':'period')
}
function plot(){if(!raf)raf=requestAnimationFrame(draw)}
function inspect(e){if(!bars.length)return;hover=Math.max(0,Math.min(bars.length-1,Math.floor((e.clientX-chart.getBoundingClientRect().left)/(chart.clientWidth-80)*bars.length)));plot()}
chart.onpointermove=chart.onpointerdown=inspect;chart.onpointerleave=()=>{hover=-1;plot()};chart.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();hover=Math.max(0,Math.min(bars.length-1,(hover<0?bars.length-1:hover)+(e.key==='ArrowLeft'?-1:1)));plot()}};new ResizeObserver(plot).observe(chart);
function status(){let age=Date.now()-last;
 $('status').textContent=last?(age>35000?'Stale quote':via)+' · '+stamp(last)+' local'+(bars.length<=1?' · History unavailable':''):pending?'Connecting to Coinbase…':bars.length?'Last historical close · Live feed unavailable':'Market unavailable · Check your connection or retry'
}
function trade(price,t,source){
 if(!Number.isFinite(price)||price<=0||!Number.isFinite(t)||t<last||t>Date.now()+90000)return;
 last=t;spot=price;via=source;const bucket=Math.floor(t/1000/sec)*sec,b=bars.at(-1);
 if(!b||bucket>b[0])bars.push([bucket,price,price,price,price]);else if(b[0]===bucket){b[1]=Math.min(price,b[1]);b[2]=Math.max(price,b[2]);b[4]=price}
 bars=bars.slice(-span());status();plot()
}
async function get(path){
 const urls=['https://api.exchange.coinbase.com/products/'+path,'https://alberth-web3-wallet.vercel.app/api/market?q='+encodeURIComponent(path)];
 for(const url of urls)try{const r=await fetch(url,{signal:AbortSignal.timeout(6500),cache:'no-store'});if(r.ok)return await r.json()}catch{}
 throw Error('Feed unavailable')
}
function stream(v){
 if(v!==version)return;
 try{
 const ws=socket=new WebSocket('wss://ws-feed.exchange.coinbase.com');
 ws.onopen=()=>{if(v===version)ws.send(JSON.stringify({type:'subscribe',product_ids:[pair],channels:['ticker']}))};
 ws.onmessage=e=>{if(v!==version)return;try{const d=JSON.parse(e.data);if(d.type==='ticker'&&d.product_id===pair)trade(+d.price,Date.parse(d.time),'Live trades')}catch{}};
 ws.onclose=()=>{if(v===version)again=setTimeout(()=>stream(v),9000)}
 }catch{}
}
async function start(){
 const v=++version;clearInterval(poll);clearTimeout(again);socket?.close();pair=$('pair').value;bars=[];last=0;spot=0;hover=-1;pending=true;
 $('price').textContent='—';$('change').textContent='USD';$('source').href='https://exchange.coinbase.com/trade/'+pair;$('readout').textContent='Candles · '+(sec<3600?sec/60+' minute':sec/3600+' hour')+' intervals';status();plot();
 stream(v);
 const tick=async()=>{if(v!==version||document.hidden||Date.now()-last<12000)return;try{const r=await get(pair+'/ticker');if(v===version)trade(+r.price,Date.parse(r.time),'Latest trade')}catch{}};
 poll=setInterval(tick,15000);tick();
 try{
 const list=await get(pair+'/candles?granularity='+sec);if(v!==version)return;
 const map=new Map();for(const arr of list){if(Array.isArray(arr)&&arr.length>=5&&arr.slice(0,5).every(x=>Number.isFinite(x)&&x>0))map.set(arr[0],arr.slice(0,5))}
 for(const b of bars){let a=map.get(b[0]);if(!a)map.set(b[0],b);else{a[1]=Math.min(a[1],b[1]);a[2]=Math.max(a[2],b[2]);a[4]=b[4]}}
 bars=[...map.values()].sort((a,b)=>a[0]-b[0]).slice(-span())
 }catch{}finally{if(v===version){pending=false;plot();status()}}
}
$('period').onclick=e=>{if(!e.target.dataset.seconds)return;sec=+e.target.dataset.seconds;for(const b of $('period').children)b.setAttribute('aria-pressed',+b.dataset.seconds===sec);start()};
$('pair').onchange=$('retry').onclick=start;setInterval(status,3000);start();
const address=s=>/^0x[a-f\d]{40}$/i.test(s)&&!/^0x0{40}$/i.test(s),sepolia='0xaa36a7';
const eth=n=>{let s=n.toString().padStart(19,'0');return (s.slice(0,-18)+'.'+s.slice(-18)).replace(/\.?0+$/,'')||'0'};
function units(s){if(!/^(?:0|[1-9]\d{0,10})(?:\.\d{1,18})?$/.test(s))throw Error('Use a positive amount with up to 18 decimals.');let [a,b='']=s.split('.');return BigInt(a+b.padEnd(18,'0'))}
let wallet,acct='',chain='',available=0n,draft=null,session=0;
function resetReview(){draft=null;$('reviewBox').hidden=true;$('confirm').disabled=false}
function clear(){
 session++;acct='';chain='';available=0n;resetReview();$('account').textContent='Connect a browser wallet to view your balance.';$('network').textContent='Disconnected';$('balance').textContent='';$('connect').textContent='Connect wallet';$('send').hidden=$('refresh').hidden=$('receive').hidden=true;$('send').reset();$('receipt').textContent='';
 wallet?.removeListener?.('chainChanged',changed);wallet?.removeListener?.('accountsChanged',changed);wallet?.removeListener?.('disconnect',clear);wallet=null
}
const changed=()=>{clear();notify('Network or account changed. Reconnect to continue.')};
async function connect(explicit){
 const w=window.ethereum;if(!w?.request)return notify('Open this page in a wallet browser or install an Ethereum browser wallet.');
 const n=++session;$('connect').disabled=true;resetReview();
 try{
 const [account]=await w.request({method:explicit?'eth_requestAccounts':'eth_accounts'});
 if(!address(account))throw Error();const network=await w.request({method:'eth_chainId'});const bal=BigInt(await w.request({method:'eth_getBalance',params:[account,'latest']}));
 if(n!==session)return;
 if(!wallet){wallet=w;w.on?.('accountsChanged',changed);w.on?.('chainChanged',changed);w.on?.('disconnect',clear)}
 acct=account;available=bal;chain=network;$('network').textContent=network===sepolia?'Sepolia':network==='0x1'?'Ethereum':'Chain '+BigInt(network);
 $('account').textContent=account;$('balance').textContent=eth(bal)+(network===sepolia?' test ETH':network==='0x1'?' ETH':' native units · 18 decimals');
 $('send').hidden=network!==sepolia;$('refresh').hidden=$('receive').hidden=false;$('connect').textContent='Disconnect'
 }catch(e){if(n===session){clear();notify(e.code===4001?'Connection cancelled.':'Unable to read the selected account.')}}finally{$('connect').disabled=false}
}
$('connect').onclick=()=>acct?clear():connect(true);$('refresh').onclick=()=>connect(false);$('receive').onclick=()=>copy(acct);
$('send').oninput=resetReview;$('cancel').onclick=resetReview;
$('send').onsubmit=e=>{e.preventDefault();resetReview();if(!acct||chain!==sepolia)return;try{
 const to=$('to').value.trim(),v=units($('amount').value.trim());
 if(!address(to)||to.toLowerCase()===acct.toLowerCase())throw Error('Enter another valid Sepolia address.');
 if(v<=0n||v>=available)throw Error('Check amount and leave room for the network fee.');
 draft={to,from:acct,value:'0x'+v.toString(16),chainId:sepolia};
 $('review').textContent='From '+acct+'\nTo '+to+'\nAmount '+eth(v)+' Sepolia ETH\nReview the fee in your wallet.';$('reviewBox').hidden=false
 }catch(err){notify(err.message)}};
$('confirm').onclick=async()=>{
 const d=draft,w=wallet;if(!d||!w)return;$('confirm').disabled=true;
 try{
 const [net,[a]]=await Promise.all([w.request({method:'eth_chainId'}),w.request({method:'eth_accounts'})]);
 if(net!==sepolia||d!==draft||w!==wallet||a!==d.from)throw Error();
 const hash=await w.request({method:'eth_sendTransaction',params:[d]});if(w!==wallet)return;
 if(!/^0x[a-f0-9]{64}$/i.test(hash))throw Error();
 const link=document.createElement('a');link.textContent='Submitted · Check confirmation on Sepolia Etherscan';link.href='https://sepolia.etherscan.io/tx/'+hash;link.target='_blank';link.rel='noopener';$('receipt').replaceChildren(link);$('send').reset()
 }catch(e){notify(e.code===4001?'Request declined.':'Transfer not confirmed. Check your wallet history before retrying.')}finally{resetReview()}
};
})();