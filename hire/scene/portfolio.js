import {startSpace,chapters,duration} from './space.js';

const $ = (s,p=document)=>p.querySelector(s);
const $$ = (s,p=document)=>[...p.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const icon = name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const nav = $('#topbar'), menu=$('.menu');
function menuOpen(flag){
 nav.classList.toggle('open',flag);
 menu.setAttribute('aria-expanded',flag);
 menu.setAttribute('aria-label',flag?'Close menu':'Open menu');
}
menu.onclick=()=>menuOpen(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('.menu'))menuOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menuOpen(false);menu.focus()}});
nav.onfocusout=e=>{if(e.relatedTarget&&!nav.contains(e.relatedTarget))menuOpen(false)};
const anchors=$$('#nav a');
function mark(){
 nav.classList.toggle('pinned',scrollY>22);
 const current=anchors.filter(a=>$(a.hash)?.getBoundingClientRect().top<innerHeight*.39).at(-1);
 anchors.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
}
addEventListener('scroll',mark,{passive:true});mark();
const timeZone=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'});
function localTime(){$('#local-time').textContent=timeZone.format(new Date())+' WIB'}
localTime();setInterval(localTime,15000);

// Seeded stardust with a wide, blue emission nebula behind the sculpture.
function cosmos(){
 const sky=$('#cosmos'),c=sky.getContext('2d');
 const w=sky.clientWidth,h=sky.clientHeight,d=Math.min(devicePixelRatio,1.7);
 sky.width=Math.round(w*d);sky.height=Math.round(h*d);c.scale(d,d);
 const small=w<=720&&h>=620;
 let z=71923;
 const rng=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);
 const noise=Float32Array.from({length:65536},rng);
 function n(x,y){
  const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,fx=u*u*(3-2*u),fy=v*v*(3-2*v),i=(a+256*b)&65535;
  return ((1-fx)*noise[i]+fx*noise[(i+1)&65535])*(1-fy)+((1-fx)*noise[(i+256)&65535]+fx*noise[(i+257)&65535])*fy;
 }
 function fb(x,y){
  let f=0,a=.55;
  for(let i=0;i<7;i++){f+=a*n(x,y);const old=x;x=1.72*x+1.32*y+13;y=1.72*y-1.32*old+9;a*=.52}
  return f;
 }
 const {exp,sin,max,min,pow}=Math;
 const field=document.createElement('canvas');field.width=min(860,Math.round(w*.7));field.height=Math.round(field.width*h/w);
 const g=field.getContext('2d'),im=g.createImageData(field.width,field.height);
 const centerX=small?.5:.715,centerY=small?.70:.475,scale=small?.58:.42;
 for(let j=0,k=0;j<field.height;j++)for(let i=0;i<field.width;i++){
  const x=(i/field.width-centerX)/scale,y=(j/field.height-centerY)/(small?.31:.55);
  const u=x*2.5+14,v=y*2.28+21;
  const warp=fb(u,v),cloud=fb(u+warp*1.92+9,v+1.63*warp),tendrils=fb(u*2.6+cloud*3,v*2.6+warp*2.2);
  const band=y+.54*x-.14*sin(5*x+.5)+.46*(warp-.55);
  const mag=(.04+.8*exp(-9*band*band))*exp(-1.26*x*x-1.8*y*y);
  const power=min(1,mag*pow(max(.035,cloud*1.45+tendrils*.67-.62),3.5)*1.75+exp(-4*x*x-5*y*y)*(.03+.28*cloud));
  im.data[k++]=power*25;im.data[k++]=power*89;im.data[k++]=power*213;im.data[k++]=255;
 }
 g.putImageData(im,0,0);c.globalCompositeOperation='screen';c.drawImage(field,0,0,w,h);
 for(let i=0;i<w*h/318;i++){
  const x=rng()*w,y=rng()*h,xu=(x/w-centerX)/scale,yu=(y/h-centerY)/(small?.31:.55);
  const strength=.105+.88*exp(-xu*xu*1.5-yu*yu*1.17);
  const r=.23+pow(rng(),6)*.88;
  const b=rng();
  c.globalAlpha=(.25+rng()*.75)*strength;
  if(b>.97){
   const s=r*(b>.996?16:8);
   const fill=c.createRadialGradient(x,y,0,x,y,s);
   fill.addColorStop(0,'#ffffff');fill.addColorStop(.13,'#bce1ffed');fill.addColorStop(.27,'#4298ff8b');fill.addColorStop(1,'#1265ff00');
   c.fillStyle=fill;c.fillRect(x-s,y-s,s*2,s*2);
   if(b>.996){c.fillStyle='#badfff99';c.fillRect(x-.38,y-s,.76,s*2);c.fillRect(x-s,y-.36,s*2,.72)}
  }
  c.fillStyle=rng()<.3?'#71b2ff':'#e2f1ff';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 c.globalAlpha=1;
}
let resizeTimer;
new ResizeObserver(()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(cosmos,110)}).observe($('#work'));

const names=['Cortex','Andromeda','Genome','Oracle','Singularity'];
const universe=$('#universe'),viewer=$('#theater');
const state={mode:0,spin:false,motion:!reduced.matches,explode:false,zoom:1,reset:0,born:0,tour:0,rate:1,focus:false,keys:[],active:0};
let api,mode=0,filmTime=0,first=true,prior,automatic=!reduced.matches;
const withIcons=(btn,on,label,offLabel)=>{
 const name=on?label:offLabel;
 btn.setAttribute('aria-label',name);btn.title=name;
 $('use',btn).setAttribute('href',on?'#pause':'#play');
};
function sync(){
 $('#number').textContent='0'+(mode+1);
 $('#chapter').textContent=names[mode];
 for(const group of ['.ticks','.chapters'])$$('button',$(group)).forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));
 withIcons($('.motion'),state.motion,'Pause motion','Resume motion');
 withIcons($('.film-play'),state.tour===1,'Pause sequence','Play sequence');
}
function setMode(i){
 mode=state.mode=(i+names.length)%names.length;
 state.tour=0;state.reset++;state.zoom=1;automatic=false;sync();
}
function preview(t){
 filmTime=t;$('#scrub').value=t;$('#elapsed').textContent=t.toFixed(2).padStart(5,'0');
}
function tick(t,index,end){
 if(!state.focus){
  if(automatic&&t>=chapters[0]){state.tour=0;automatic=false;sync()}
  return;
 }
 preview(t);
 if(mode!==index||end){mode=index;if(end)state.tour=2;sync()}
}
function seek(t,run){
 state.zoom=1;state.reset++;state.rate=1;state.tour=run?1:2;mode=chapters.filter((_,i)=>t>=[0,3.94,7.29,10.625,13.885][i]).length-1;
 api?.seek(t);preview(t);sync();
}
function changeMotion(){
 if(state.focus){
  if(filmTime>=duration-.01)seek(0,true);
  else{state.tour=state.tour===1?2:1;sync()}
 }else{
  if(automatic)state.tour=state.motion?2:1;
  state.motion=!state.motion;sync();
 }
}
function theater(play=false,scene=mode){
 if(!viewer.open){
  prior={mode:mode,motion:state.motion};automatic=false;viewer.showModal();
  $('#screen').append(universe);state.focus=true;state.motion=true;
 }
 seek(play?0:chapters[scene],play);
 api?.refresh();
}
function closeTheater(){
 $('#berth').append(universe);state.focus=false;state.motion=prior.motion;
 setMode(prior.mode);api?.refresh();
}
viewer.onclose=closeTheater;
$('.close-view').onclick=()=>viewer.close();
$('.expand').onclick=()=>theater(false);
$('.motion').onclick=$('.film-play').onclick=changeMotion;
$('.prev').onclick=()=>setMode(mode-1);
$('.next').onclick=()=>setMode(mode+1);
$('#scrub').oninput=e=>seek(+e.target.value,false);
$('.replay').onclick=()=>seek(0,true);
$('#closer').onclick=()=>state.zoom=Math.min(3,state.zoom*1.2);
$('#further').onclick=()=>state.zoom=Math.max(.5,state.zoom/1.2);
$('#reset').onclick=()=>{state.zoom=1;state.reset++};
for(const g of ['.ticks','.chapters']){
 names.forEach((name,i)=>{
  const b=document.createElement('button');
  b.title=name;b.setAttribute('aria-label',name);
  if(g==='.chapters')b.textContent=name;
  b.onclick=()=>state.focus?seek(chapters[i],false):setMode(i);
  $(g).append(b);
 });
}
const touch=$('.skyTouch');
touch.addEventListener('playtoggle',changeMotion);
touch.addEventListener('keydown',e=>{
 const moves={ArrowRight:[.22,0],ArrowLeft:[-.22,0],ArrowUp:[0,-.22],ArrowDown:[0,.22]};
 if(e.key in moves){e.preventDefault();if(state.tour===1)changeMotion();api?.turn(...moves[e.key])}
 if(e.key==='r'||e.key==='R')$('#reset').click();
 if(e.code==='Space'||e.code==='Enter'){e.preventDefault();changeMotion()}
});
viewer.addEventListener('keydown',e=>{
 if(e.key>='1'&&e.key<='5')seek(chapters[+e.key-1],false);
 if(e.code==='Space'&&e.target===viewer){e.preventDefault();changeMotion()}
});
reduced.addEventListener('change',()=>{
 if(reduced.matches){state.motion=false;if(state.focus)state.tour=2;else setMode(mode);sync()}
});
async function init(){
 try{
  const result=await fetch(new URL('cortex.bin',import.meta.url));
  if(!result.ok)throw Error('Missing sculpture');
  const data=await result.arrayBuffer();
  if(data.byteLength!==462750)throw Error('Incomplete sculpture');
  if(automatic&&!state.focus){state.rate=1.38;state.tour=1}
  api=startSpace(universe,state,data,tick,()=>{if(state.focus&&state.tour===1)changeMotion();else if(!state.focus&&automatic)setMode(0)});
  if(state.focus)api.seek(filmTime);
  sync();
 }catch(e){
  universe.classList.add('offline');
  $('.hint').textContent='3D scene unavailable';
  $('.transport').hidden=true;$$('[data-film],[data-scene]').forEach(b=>b.hidden=true);
  console.warn(e);
 }
}
sync();init();
