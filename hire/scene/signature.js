const film=document.querySelector('#signature'), canvas=film.querySelector('canvas')
const ctx=canvas.getContext('2d'), launch=document.querySelector('.launch')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const range=film.querySelector('input'), pause=film.querySelector('.toggle')
const clock=film.querySelector('output'), caption=film.querySelector('.caption')
const {sin,cos,PI}=Math, tau=2*PI
const clamp=x=>Math.max(0,Math.min(1,x))
function ease(x){x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,k)=>a+(b-a)*k
let seed=74
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
let w,h,size,frame,time,start,playing=false,points,automatic
const stars=Array.from({length:300},()=>[rnd(),rnd(),rnd()])
// Sample the portfolio mark as two extruded paths. Each point keeps its identity across cuts.
function build(){
 const a=new Path2D('M2 61 31 6H45L48 42 43.5 61H36L35 49H22L16 61ZM27 38H34L33 25Z')
 const f=new Path2D('M47 61 60 6H98L92 18H70L67 30H87L81 42H64L59.5 61Z')
 const count=w<650?4608:9216
 return Array.from({length:count},(_,i)=>{
  let x,y
  do{x=rnd()*100;y=rnd()*62}while(!ctx.isPointInPath(a,x,y,'evenodd')&&!ctx.isPointInPath(f,x,y))
  const u=(i%192)/192,v=Math.floor(i/192)/(count/192-1)-.5
  return [tau*u,v,(x-50)/49,(y-34)/49,rnd(),rnd()]
 })
}
function resize(){
 w=canvas.clientWidth;h=canvas.clientHeight
 const d=Math.min(devicePixelRatio,1.75,2400/Math.max(w,h))
 canvas.width=w*d;canvas.height=h*d
 if(!points)points=build()
 ctx.setTransform(d,0,0,d,w/2,h/2)
 size=Math.min(w*.35,h*.32)
}
function paint(t){
 ctx.clearRect(-w/2,-h/2,w,h)
 ctx.fillStyle='#b2dfff'
 for(const [x,y,r] of stars){
  ctx.globalAlpha=(.13+.32*r)*(.7+.3*sin(x*22+t))
  ctx.fillRect((x-.5)*w,((y+t*.002*r)%1-.5)*h,1+r,1+r)
 }
 const curl=ease((t-2.2)/2.6), knot=ease((t-6.7)/2.6), lock=ease((t-10.6)/2.9)
 const tilt=.65*sin(t*.76)*(1-lock), spin=t*.57*(1-lock)+.28*sin((t-13.5)*1.7)*(1-ease((t-13.5)/2))
 const ca=cos(tilt),sa=sin(tilt),cb=cos(spin),sb=sin(spin)
 const scale=size*(1+.18*sin(t*1.12)*(1-lock)-.25*ease((t-13.4)/2))
 const sweep=(t-13.5)*1.1-1.3
 ctx.globalCompositeOperation='lighter'
 for(const [u,v,X,Y,r,s] of points){
  const p=u+t*.45,q=3*p+t*.55
  const radius=.84+v*.68*cos(p*1.5)+.28*knot*cos(q)
  const theta=p
  const x0=(u-PI)*.61
  const k=ease(curl*1.35-.35*(v+.5))
  let x=mix(x0,radius*mix(cos(theta),cos(2*p),knot),k)
  let y=mix(.45*sin(u*1.55-t*1.65+v*2)+v*.64,.76*radius*mix(sin(theta),sin(2*p),knot),k)
  let z=mix(v,.68*v*sin(p*1.5)+.49*knot*sin(q),k)
  const d=ease((t-10.5-r*.95)/2.5), burst=sin(d*PI)
  const yy=y*ca-z*sa, zz=y*sa+z*ca
  x=mix(x,X,d)+burst*(s-.5)*.85
  y=mix(yy,Y,d)+burst*(r-.5)*.85
  z=mix(zz,(r-.5)*.14,d)
  const depth=z*cb-x*sb, lens=4/(4-depth)
  const px=(x*cb+z*sb)*lens*scale,py=y*lens*scale-size*.18*lock
  const glint=Math.max(0,1-Math.abs(X-sweep)*4)*lock
  const light=clamp(.45+depth*.43+.25*sin(q+v*6)*(1-lock)+glint)
  ctx.globalAlpha=(.36+.61*s)*ease((t-r*.85)/.75)
  ctx.fillStyle=light>.7?'#efffff':light>.38?(d>.9&&X>0?'#508cff':'#a6ceff'):'#345ff0'
  const dot=(.65+light*1.28+glint)*lens*(w<650?.78:1)
  ctx.fillRect(px,py,dot,dot)
 }
 ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1
 const n=t<4?0:t<8?1:t<12?2:3
 const label=['01   /   SIGNAL','02   /   FORM','03   /   MOTION','Alberth Farrell'][n]
 if(caption.firstElementChild.textContent!==label){
  caption.firstElementChild.textContent=label
  caption.classList.toggle('name',n===3)
 }
 caption.style.opacity=n===3?ease((t-13)/1.1):ease((t%4)/.6)*ease((4-t%4)/.6)
 film.style.opacity=1-ease((t-16.25)/.75)
 range.value=t;range.style.setProperty('--progress',t/17*100+'%')
 clock.value='00:'+String(Math.floor(t)).padStart(2,'0')
}
function cycle(now){
 time=Math.min(17,Math.max(0,(now-start)/1000))
 if(time>=17){film.close();return}
 paint(time);frame=requestAnimationFrame(cycle)
}
function run(on){
 cancelAnimationFrame(frame);playing=on
 pause.textContent=on?'Pause':'Play'
 if(on){start=performance.now()-time*1000;frame=requestAnimationFrame(cycle)}
}
function open(auto){
 if(film.open)return
 automatic=auto;time=0;film.showModal()
 try{resize();paint(0);run(true)}catch(err){film.close();console.warn(err)}
}
film.onclose=()=>{run(false);if(!automatic)launch.focus({preventScroll:true})}
film.querySelector('.afskip').onclick=()=>film.close()
pause.onclick=()=>run(!playing)
film.querySelector('.restart').onclick=()=>{time=0;run(true)}
film.onkeydown=e=>{if(e.code==='Space'&&e.target===film){e.preventDefault();run(!playing)}}
range.oninput=()=>{time=+range.value;if(time===17){film.close();return}paint(time);if(playing)run(true)}
window.addEventListener('resize',()=>{if(film.open){resize();paint(time)}})
launch.onclick=()=>open(false)
const forced=new URLSearchParams(location.search).get('intro')
let first=false
try{first=!sessionStorage.getItem('af.signature.1')}catch{}
if(!location.hash&&(forced==='1'||(first&&!reduced.matches&&forced!=='0'&&performance.getEntriesByType('navigation')[0]?.type==='navigate'))){
 open(true)
 try{sessionStorage.setItem('af.signature.1','1')}catch{}
}
