(()=>{
const $=id=>document.getElementById(id),btn=id=>$('c-'+id);
const chart=$('chart'),ctx=chart.getContext('2d'),money=v=>v.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:v<5?6:2});
let pair='',sec=3600,bars=[],spot=0,last=0,socket,version=0,poll,again,hover=null,raf=0,pending=false,via='';
// Chart annotations are saved in time and USD coordinates.
let count,offset=0,view=null,tool='pan',anchor,lines=[],undo=[],ma=false,drag,syncTimer,writable=true;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),stamp=t=>new Date(t).toLocaleTimeString('en-GB',{hour12:false}),fmt=v=>v.toFixed(v<5?6:v<30?4:2),
date=(t,short)=>new Date(t*1000).toLocaleString('en-GB',{...(sec>=3600||!short?{day:'numeric',month:'short'}:{}),...(sec<86400?{hour:'2-digit',minute:'2-digit'}:{year:'2-digit'})}),
unit=()=>document.querySelector('#period [aria-pressed=true]').textContent,
cache=()=>'af.chart.v1.'+pair+'.'+sec,fib=()=>lines.filter(l=>l.kind==='fib').at(-1);
function loadLines(){
 lines=[];undo=[];
 try{lines=JSON.parse(localStorage.getItem(cache())||'[]').filter(l=>l&&['fib','trend'].includes(l.kind)&&[l.a,l.b].every(p=>p&&Number.isFinite(p.t)&&Number.isFinite(p.p)&&p.p>0)).slice(-24)}catch{writable=false}
}
function save(){try{localStorage.setItem(cache(),JSON.stringify(lines));writable=true}catch{writable=false}controls();plot()}
function remember(){undo.push(JSON.stringify(lines));if(undo.length>40)undo.shift()}
function controls(){
 const none=bars.length<2,l=fib();
 for(const id of ['fib','trend','auto','out','in','shot'])btn(id).disabled=none;
 btn('flip').disabled=!l;btn('undo').disabled=!anchor&&!lines.length&&!undo.length;btn('wipe').disabled=!lines.length;
 $('useShot').disabled=none;chart.classList.toggle('drawing',tool!=='pan');
 for(const id of ['pan','trend','fib'])btn(id).setAttribute('aria-pressed',tool===id);
 btn('mean').setAttribute('aria-pressed',ma);
 $('howto').textContent=none?'Waiting for candle history.':tool!=='pan'?(tool==='fib'?'Fibonacci':'Trend line')+(anchor?' · Pick the end point. Esc cancels.':' · Pick two points on the chart.'):(l?'Fib 61.8%  '+money(l.b.p+(l.a.p-l.b.p)*.618)+' · Drag an endpoint to edit.':'Drag to pan. Zoom with + / − or Ctrl + scroll. Select Fib to draw.')+(!writable?' Drawings are temporary.':'')
}
function select(id){tool=id;anchor=null;hover=null;drag=null;controls();plot()}
function fit(){count=chart.clientWidth<520?42:92;offset=0;select('pan')}
function add(a,b,kind){remember();lines.push({a,b,kind});lines=lines.slice(-24);select('pan');save()}
function zoom(f,s=.5){
 if(!bars.length)return;
 const old=Math.min(bars.length,count);count=clamp(Math.round(old*f),Math.min(12,bars.length),bars.length);
 offset=clamp(Math.round(offset+(old-count)*(1-s)),0,bars.length-count);hover=null;plot()
}
for(const id of ['pan','trend','fib'])btn(id).onclick=()=>select(tool===id?'pan':id);
btn('auto').onclick=()=>{
 if(!view)return;
 const low=view.rows.reduce((a,b)=>a[1]<b[1]?a:b),high=view.rows.reduce((a,b)=>a[2]>b[2]?a:b);
 const l={t:low[0],p:low[1]},h={t:high[0],p:high[2]},up=l.t<h.t||(l.t===h.t&&low[4]>=low[3]);
 if(h.p!==l.p)add(up?l:h,up?h:l,'fib');else $('howto').textContent='The visible candles have no price range.'
};
btn('flip').onclick=()=>{const l=fib();if(l){remember();[l.a,l.b]=[l.b,l.a];save()}};
btn('mean').onclick=()=>{ma=!ma;controls();plot()};
btn('undo').onclick=()=>{if(anchor)return select('pan');if(undo.length)lines=JSON.parse(undo.pop());else lines.pop();select('pan');save()};
btn('wipe').onclick=()=>{remember();lines=[];select('pan');save()};
btn('out').onclick=()=>zoom(1.36);btn('in').onclick=()=>zoom(.72);btn('fit').onclick=fit;
const quote=$('quote');
btn('wide').onclick=()=>{const yes=quote.classList.toggle('full'),label=yes?'Exit expanded chart':'Expand chart';btn('wide').title=label;btn('wide').setAttribute('aria-label',label);btn('wide').setAttribute('aria-pressed',yes);quote.scrollTop=0;plot()};
function plot(){if(!raf)raf=requestAnimationFrame(draw)}
function draw(){
 raf=0;const w=chart.clientWidth,h=chart.clientHeight,r=Math.min(2,devicePixelRatio||1);if(!w||!h)return;
 if(chart.width!==Math.round(r*w)||chart.height!==Math.round(r*h)){chart.width=Math.round(r*w);chart.height=Math.round(r*h)}
 ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);ctx.font='11px Geist,Arial,sans-serif';ctx.textBaseline='middle';
 const text=(s,x,y,c='#a9a8be',align='left')=>{ctx.textAlign=align;ctx.fillStyle=c;ctx.fillText(s,x,y)},
 rect=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,a,b)},
 seg=(x,y,a,b,c,d=[],t=1)=>{ctx.lineWidth=t;ctx.setLineDash(d);ctx.strokeStyle=c;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();ctx.setLineDash([])};
 if(!bars.length){text(pending?'Requesting candles…':'No data. Refresh to retry.',w/2,h/2,'#cec6e5','center');return}
 const n=Math.min(count,bars.length);offset=clamp(offset,0,bars.length-n);
 const end=bars.length-offset,first=end-n,rows=bars.slice(first,end),min=Math.min(...rows.map(b=>b[1])),max=Math.max(...rows.map(b=>b[2])),
 pad=Math.max((max-min)*.115,max*.00008),hi=max+pad,lo=Math.max(0,min-pad),base=h-25,bottom=base-h*.155,A=w-(w<490?64:78),dx=(A-9)/n;
 const X=i=>(i-first+.5)*dx,Y=v=>12+(hi-v)/(hi-lo)*(bottom-12),P=y=>clamp(hi-(y-12)/(bottom-12)*(hi-lo),lo,hi),I=x=>clamp(Math.floor(x/dx)+first,first,end-1);
 function at(p){const i=bars.findIndex(b=>b[0]>=p.t);if(i<0)return X(bars.length-1+(p.t-bars.at(-1)[0])/sec);if(!i)return X((p.t-bars[0][0])/sec);return X(i-(bars[i][0]-p.t)/(bars[i][0]-bars[i-1][0]))}
 view={rows,X,Y,P,I,dx,A,at,end,first};
 const ticks=clamp(Math.floor(bottom/47),4,10),nt=clamp(Math.floor(A/(sec===3600||sec===21600?105:77)),2,10);
 for(let i=0;i<=ticks;i++){const v=hi-i*(hi-lo)/ticks,y=Y(v);seg(0,y,A,y,'#d7dcff15');text(fmt(v),A+6,y)}
 for(let i=0;i<nt;i++){const ix=first+Math.floor((i+.5)*n/nt),x=X(ix);seg(x,12,x,base,'#d7dcff10');text(date(bars[ix][0],true),x,h-9,'#a9a8be','center')}
 seg(A,0,A,base,'#e4dcff20');seg(0,base,A,base,'#e4dcff20');
 ctx.save();ctx.beginPath();ctx.rect(0,0,A,base);ctx.clip();
 const active=lines.slice();if(anchor&&hover)active.push({kind:tool,a:anchor,b:hover});
 const focus=active.filter(l=>l.kind==='fib').at(-1),rates=[0,.236,.382,.5,.618,.786,1],colors=['#ede6ff','#f0af95','#e7ce87','#89dec4','#74dcea','#a3b3ff','#dfb8ff'];
 if(focus){
  const start=Math.max(0,Math.min(at(focus.a),at(focus.b)));let prev=Y(focus.b.p);
  if(start<A)rates.forEach((f,i)=>{let y=Y(focus.b.p+(focus.a.p-focus.b.p)*f);rect(start,prev,A-start,y-prev,colors[i]+'12');prev=y})
 }
 const bw=clamp(dx*.67,1,24),volume=Math.max(...rows.map(b=>b[5]||0),1e-8);
 rows.forEach(([t,l,h,o,c,v],i)=>{
  const x=X(i+first),color=c>=o?'#55debc':'#ff7795';seg(x,Y(l),x,Y(h),color,[],clamp(bw*.24,.85,1.5));
  rect(x-bw/2,Math.min(Y(o),Y(c)),bw,Math.max(1,Math.abs(Y(o)-Y(c))),color);
  if(v)rect(x-bw/2,base,bw,-(base-bottom-8)*v/volume,color+'66')
 });
 if(ma){
  ctx.beginPath();for(let i=Math.max(19,first);i<end;i++)ctx.lineTo(X(i),Y(bars.slice(i-19,i+1).reduce((s,b)=>s+b[4],0)/20));
  ctx.strokeStyle='#f4c987';ctx.lineWidth=1.6;ctx.stroke()
 }
 for(const l of active){
  const x1=at(l.a),x2=at(l.b),y1=Y(l.a.p),y2=Y(l.b.p),isFib=l.kind==='fib';
  if(isFib){
   let lastY=-1e4;
   rates.forEach((f,i)=>{
    const val=l.b.p+(l.a.p-l.b.p)*f,y=Y(val),start=Math.max(0,Math.min(x1,x2));
    if(y<3||y>bottom+8||start>A)return;seg(start,y,A,y,colors[i]+'b0');
    if(l!==focus||Math.abs(lastY-y)<15)return;
    const label=Math.round(f*1000)/10+'%  '+fmt(val),tw=ctx.measureText(label).width;
    rect(A-tw-9,y-7.5,tw+9,15,'#161727ef');text(label,A-4,y,colors[i],'right');lastY=y
   })
  }
  seg(x1,y1,x2,y2,isFib?'#d3ccffb9':'#f5ce82',isFib?[4,3]:[],isFib?1.1:1.8);
  for(const [x,y] of [[x1,y1],[x2,y2]]){ctx.beginPath();ctx.arc(x,y,4.5,0,2*Math.PI);ctx.fillStyle='#241e36';ctx.fill();ctx.lineWidth=1.7;ctx.strokeStyle='#d9ccff';ctx.stroke()}
 }
 ctx.restore();
 const latest=bars.at(-1),color=latest[4]>=latest[3]?'#65e3c2':'#ff89a3',price=latest[4];
 if(!offset){const y=Y(price);seg(0,y,A,y,color+'77',[3,4]);rect(A,y-9,w-A,18,color);text(fmt(price),A+5,y,'#111321')}
 const ix=hover?I(at(hover)):end-1;
 if(hover){
  const x=X(ix),y=Y(hover.p);seg(x,12,x,base,'#e8dcffad',[3,3]);seg(0,y,A,y,'#e8dcffad',[3,3]);rect(A,y-9,w-A,18,'#e3dafa');text(fmt(hover.p),A+5,y,'#100f16');
  const label=date(bars[ix][0]),tw=ctx.measureText(label).width+10,cx=clamp(x,tw/2,A-tw/2);
  rect(cx-tw/2,base,tw,h-base,'#403c55');text(label,cx,h-10,'#fff','center')
 }
 const [t,low,high,o,c,vol]=bars[ix];
 $('readout').textContent=date(t,false)+'  ·  O '+fmt(o)+'  H '+fmt(high)+'  L '+fmt(low)+'  C '+fmt(c)+'  Vol '+vol.toLocaleString('en-US',{maximumFractionDigits:4});
 $('price').textContent=money(price);
 const delta=(rows.at(-1)[4]/rows[0][3]-1)*100;
 $('change').dataset.trend=delta>=0?'up':'down';$('change').textContent=(delta>=0?'+':'')+delta.toFixed(2)+'% · visible';
}
function point(e){
 const b=chart.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;
 return {x,y,t:bars[view.I(x)][0],p:view.P(y)}
}
function place({t,p}){
 if(tool==='pan')return;
 if(!anchor){anchor={t,p};controls();plot();return}
 if(anchor.p===p&&anchor.t===t)return;
 add(anchor,{t,p},tool)
}
chart.onpointerdown=e=>{
 if(!view||e.button!==0||drag)return;
 hover=point(e);chart.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:hover.x,y:hover.y,move:false,offset};
 if(tool==='pan')for(let i=lines.length-1;i>=0;i--)for(const key of ['a','b']){
  const a=lines[i][key];if(Math.hypot(view.at(a)-hover.x,view.Y(a.p)-hover.y)<(e.pointerType==='touch'?17:11)){drag.handle={i,key};return}
 }
 plot()
};
chart.onpointermove=e=>{
 if(!view||drag&&drag.id!==e.pointerId)return;hover=point(e);
 if(drag&&Math.hypot(hover.x-drag.x,hover.y-drag.y)>3){
  if(drag.handle){
   if(!drag.move)remember();const {i,key}=drag.handle;lines[i][key]={t:hover.t,p:hover.p}
  }else if(tool==='pan'){offset=clamp(drag.offset+Math.round((hover.x-drag.x)/view.dx),0,bars.length-view.rows.length);hover=null}
  drag.move=true
 }
 plot()
};
function release(e,cancel){
 if(!drag||drag.id!==e.pointerId)return;
 const d=drag;drag=null;
 if(d.handle&&d.move){if(cancel)lines=JSON.parse(undo.pop());save()}
 else if(!cancel&&tool!=='pan'&&view)place(point(e));
 if(chart.hasPointerCapture(e.pointerId))chart.releasePointerCapture(e.pointerId)
}
chart.onpointerup=e=>release(e,false);chart.onpointercancel=e=>release(e,true);
chart.onpointerleave=()=>{if(!drag){hover=null;plot()}};
chart.addEventListener('wheel',e=>{
 if(view&&(e.ctrlKey||e.metaKey||quote.classList.contains('full'))){e.preventDefault();zoom(e.deltaY>0?1.17:.85,clamp(e.offsetX/view.A,0,1))}
},{passive:false});
chart.onkeydown=e=>{
 if(!view)return;
 if(e.key==='+'||e.key==='=')return zoom(.73);
 if(e.key==='-')return zoom(1.36);
 if(e.key==='Enter'&&hover){e.preventDefault();place(hover);return}
 if(!e.key.startsWith('Arrow'))return;
 e.preventDefault();let ix=hover?view.I(view.at(hover)):view.end-1;
 if(['ArrowLeft','ArrowRight'].includes(e.key)){
  ix=clamp(ix+(e.key==='ArrowLeft'?-1:1),0,bars.length-1);
  if(ix<view.first)offset++;if(ix>=view.end)offset--;
  hover={t:bars[ix][0],p:bars[ix][4]}
 }else hover={t:bars[ix][0],p:view.P(view.Y(hover?.p??bars[ix][4])+(e.key==='ArrowUp'?-4:4))};
 plot()
};
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return;
 if(tool!=='pan'||anchor){e.preventDefault();select('pan')}
 else if(quote.classList.contains('full'))btn('wide').click();
 else if(window.parent!==window)window.parent.postMessage({type:'af:close'},location.origin)
});
new ResizeObserver(plot).observe(chart);
function snapshot(attach){
 if(!bars.length)return;hover=null;if(raf)cancelAnimationFrame(raf);draw();
 const out=document.createElement('canvas'),g=out.getContext('2d'),r=chart.width/chart.clientWidth;
 out.width=chart.width;out.height=chart.height+Math.round(r*72);
 g.fillStyle='#11131f';g.fillRect(0,0,out.width,out.height);g.scale(r,r);
 g.font='600 14px Arial';g.fillStyle='#eeebff';g.fillText(pair+'   /   '+unit()+'   ·   Coinbase spot'+(ma?'   ·   MA 20':''),9,20);
 g.drawImage(chart,0,33,chart.clientWidth,chart.clientHeight);g.fillStyle='#c2b9d9';g.font='11px Arial';
 g.fillText(date(view.rows[0][0])+' – '+date(view.rows.at(-1)[0])+' · local',9,chart.clientHeight+54);
 out.toBlob(blob=>{
  if(!blob)return;
  if(attach&&window.parent!==window){window.parent.postMessage({type:'af:chart',blob,pair,sec},location.origin);return}
  const a=document.createElement('a');a.download=pair+'-'+unit()+'-'+Date.now()+'.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 },'image/png')
}
btn('shot').onclick=()=>snapshot(false);
const dest=new URLSearchParams(location.search).get('attach');
if(window.parent!==window&&['before','after'].includes(dest)){
 $('useShot').hidden=false;$('useShot').textContent='Attach to '+dest.toUpperCase();$('useShot').onclick=()=>snapshot(true)
}

function status(){let age=Date.now()-last;
 $('status').textContent=last?(age>35000?'Stale quote':via)+' · '+stamp(last)+' local'+(bars.length<=1?' · History unavailable':''):pending?'Connecting to Coinbase…':bars.length?'Last historical close · Live feed unavailable':'Market unavailable · Check your connection or retry'
}
function trade(price,t,source,size=0){
 if(!Number.isFinite(price)||price<=0||!Number.isFinite(t)||t<last||t>Date.now()+90000)return;
 if(bars.length&&Math.floor(t/1000/sec)*sec<bars.at(-1)[0])return;const volume=t>last&&Number.isFinite(size)&&size>0?size:0;last=t;spot=price;window.dispatchEvent(new CustomEvent('tradePrice',{detail:{pair,price,t}}));via=source;const bucket=Math.floor(t/1000/sec)*sec,b=bars.at(-1);
 if(!b||bucket>b[0]){if(offset)offset++;bars.push([bucket,price,price,price,price,volume])}else if(b[0]===bucket){b[1]=Math.min(price,b[1]);b[2]=Math.max(price,b[2]);b[4]=price;b[5]=(b[5]||0)+volume}
 bars=bars.slice(-300);status();if(bars.length<=2)controls();plot()
}
async function get(path){
 const urls=['https://api.exchange.coinbase.com/products/'+path,'/api/spot-chart?q='+encodeURIComponent(path),'https://alberth-web3-wallet.vercel.app/api/market?q='+encodeURIComponent(path)];
 for(const url of urls)try{const r=await fetch(url,{signal:AbortSignal.timeout(6500),cache:'no-store'});if(r.ok)return await r.json()}catch{}
 throw Error('Feed unavailable')
}
function stream(v){
 if(v!==version)return;
 try{
 const ws=socket=new WebSocket('wss://ws-feed.exchange.coinbase.com');
 ws.onopen=()=>{if(v===version)ws.send(JSON.stringify({type:'subscribe',product_ids:[pair],channels:['ticker']}))};
 ws.onmessage=e=>{if(v!==version)return;try{const d=JSON.parse(e.data);if(d.type==='ticker'&&d.product_id===pair)trade(+d.price,Date.parse(d.time),'Live trades',+d.last_size)}catch{}};
 ws.onclose=()=>{if(v===version)again=setTimeout(()=>stream(v),9000)}
 }catch{}
}
async function start(){
 delete $('change').dataset.trend;const v=++version;clearInterval(poll);clearInterval(syncTimer);clearTimeout(again);socket?.close();pair=$('pair').value;$('coin').src='../scene/tokens/'+pair.split('-')[0].toLowerCase()+'.svg';bars=[];last=0;spot=0;view=null;pending=true;loadLines();fit();;
 $('price').textContent='—';$('change').textContent='USD';$('source').href='https://exchange.coinbase.com/trade/'+pair;$('readout').textContent='Candles · '+(sec<3600?sec/60+' minute':sec/3600+' hour')+' intervals';status();plot();
 stream(v);
 const tick=async()=>{if(v!==version||document.hidden||Date.now()-last<12000)return;try{const r=await get(pair+'/ticker');if(v===version)trade(+r.price,Date.parse(r.time),'Latest trade')}catch{}};
 poll=setInterval(tick,15000);tick();
 const history=async()=>{if(v!==version||document.hidden&&!pending)return;
 try{
 const list=await get(pair+'/candles?granularity='+sec);if(v!==version)return;
 const map=new Map();for(const arr of list){if(Array.isArray(arr)&&arr.length>=5&&arr.slice(0,5).every(x=>Number.isFinite(x)&&x>0))map.set(arr[0],[...arr.slice(0,5),Number.isFinite(arr[5])?arr[5]:0])}
 for(const b of bars){let a=map.get(b[0]);if(!a)map.set(b[0],b);else if(b[0]===Math.floor(last/1000/sec)*sec){a[1]=Math.min(a[1],b[1]);a[2]=Math.max(a[2],b[2]);a[4]=b[4];a[5]=Math.max(a[5],b[5])}}
 bars=[...map.values()].sort((a,b)=>a[0]-b[0]).slice(-300)
 }catch{}finally{if(v===version){pending=false;controls();plot();status()}}};history();clearInterval(syncTimer);syncTimer=setInterval(history,60000)
}
const initialMarket=new URLSearchParams(location.search).get('asset');if([...$('pair').options].some(o=>o.value===initialMarket+'-USD'))$('pair').value=initialMarket+'-USD';
$('period').onclick=e=>{if(!e.target.dataset.seconds)return;sec=+e.target.dataset.seconds;for(const b of $('period').children)b.setAttribute('aria-pressed',+b.dataset.seconds===sec);start()};
$('pair').onchange=$('retry').onclick=start;setInterval(status,3000);start();
})();