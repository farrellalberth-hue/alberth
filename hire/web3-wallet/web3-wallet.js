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
 $('chart').setAttribute('aria-label',pair+' candles. Green indicates a rise, pink a fall. Use arrow keys for open, high, low and close.');
 const start=bars[0][3],p=spot||bars.at(-1)[4];$('price').textContent=money(p);
 $('change').dataset.trend=p>=start?'up':'down';$('change').textContent=(p>=start?'+':'')+((p/start-1)*100).toFixed(2)+'% · '+(bars.length<span()?'available data':'period')
}
function plot(){if(!raf)raf=requestAnimationFrame(draw)}
function inspect(e){if(!bars.length)return;hover=Math.max(0,Math.min(bars.length-1,Math.floor((e.clientX-chart.getBoundingClientRect().left)/(chart.clientWidth-80)*bars.length)));plot()}
chart.onpointermove=chart.onpointerdown=inspect;chart.onpointerleave=()=>{hover=-1;plot()};chart.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();hover=Math.max(0,Math.min(bars.length-1,(hover<0?bars.length-1:hover)+(e.key==='ArrowLeft'?-1:1)));plot()}};new ResizeObserver(plot).observe(chart);
function status(){let age=Date.now()-last;
 $('status').textContent=last?(age>35000?'Stale quote':via)+' · '+stamp(last)+' local'+(bars.length<=1?' · History unavailable':''):pending?'Connecting to Coinbase…':bars.length?'Last historical close · Live feed unavailable':'Market unavailable · Check your connection or retry'
}
function trade(price,t,source){
 if(!Number.isFinite(price)||price<=0||!Number.isFinite(t)||t<last||t>Date.now()+90000)return;
 last=t;spot=price;window.dispatchEvent(new CustomEvent('tradePrice',{detail:{pair,price,t}}));via=source;const bucket=Math.floor(t/1000/sec)*sec,b=bars.at(-1);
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
 delete $('change').dataset.trend;const v=++version;clearInterval(poll);clearTimeout(again);socket?.close();pair=$('pair').value;$('coin').src='../scene/tokens/'+pair.split('-')[0].toLowerCase()+'.svg';bars=[];last=0;spot=0;hover=-1;pending=true;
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
const initialMarket=new URLSearchParams(location.search).get('asset');if([...$('pair').options].some(o=>o.value===initialMarket+'-USD'))$('pair').value=initialMarket+'-USD';
$('period').onclick=e=>{if(!e.target.dataset.seconds)return;sec=+e.target.dataset.seconds;for(const b of $('period').children)b.setAttribute('aria-pressed',+b.dataset.seconds===sec);start()};
$('pair').onchange=$('retry').onclick=start;setInterval(status,3000);start();
})();