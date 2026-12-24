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
 const here=scrollY+innerHeight>=document.documentElement.scrollHeight-5;
 const current=here?null:anchors.filter(a=>$(a.hash)?.getBoundingClientRect().top<innerHeight*.39).at(-1);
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
let api,mode=0,filmTime=0,prior,automatic=!reduced.matches;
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
  if(automatic){
   // Hold the title composition, play the five chapters once, then return to Cortex.
   const linger=Math.abs(t-chapters[index]);
   state.rate=linger < .42 ? (index===0 ? .145 : .38) : 1;
   if(index!==mode){mode=index;sync()}
   if(end){automatic=false;state.tour=0;mode=state.mode=0;sync()}
  }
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
  $('#screen').append(universe);state.focus=true;state.motion=true;miniState.hidden=true;
  const screen=$('#filmStars');
  if(screen.width!==$('#cosmos').width){screen.width=$('#cosmos').width;screen.height=$('#cosmos').height}
  screen.getContext('2d').drawImage($('#cosmos'),0,0,screen.width,screen.height);
 }
 seek(play?0:chapters[scene],play);
 api?.refresh();
}
function closeTheater(){
 $('#berth').append(universe);state.focus=false;miniState.hidden=false;state.motion=prior.motion;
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
 if(e.key in moves){e.preventDefault();if(state.tour===1){if(state.focus)changeMotion();else setMode(mode)}api?.turn(...moves[e.key])}
 if(e.key==='r'||e.key==='R')$('#reset').click();
 if(e.code==='Space'||e.code==='Enter'){e.preventDefault();changeMotion()}
});
viewer.addEventListener('keydown',e=>{
 if(e.key>='1'&&e.key<='5')seek(chapters[+e.key-1],false);
 if(e.code==='Space'&&(e.target===viewer||e.target===$('#scrub'))){e.preventDefault();changeMotion()}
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
  if(automatic&&!state.focus){state.rate=1;state.tour=state.motion?1:2}
  api=startSpace(universe,state,data,tick,()=>{if(state.focus&&state.tour===1)changeMotion();else if(!state.focus&&automatic)setMode(mode)});
  universe.classList.add('ready');
  if(state.focus)api.seek(filmTime);
  watchMap(data);
  sync();
 }catch(e){
  if(viewer.open)viewer.close();
  universe.classList.add('offline');
  $('.hint').textContent='3D scene unavailable';
  $$('.transport,[data-film],#enlarge,.v-bar').forEach(b=>b.hidden=true);
  $('#mini').classList.add('offline');
  console.warn(e);
 }
}
sync();

// Keep case studies and outgoing links in the HTML so they remain crawlable.
const projects=$$('.project');
const filters=$$('[data-filter]');
function showSet(value){
 let count=0;
 projects.forEach(p=>{
  const hit=value==='all'||(value==='featured'?p.classList.contains('large'):p.dataset.type.split(' ').includes(value));
  p.hidden=!hit;if(hit)count++;
 });
 for(const b of filters)b.setAttribute('aria-pressed',b.dataset.filter===value);
 $('.ai-link').hidden=value!=='ai';
 $('#projects-title').innerHTML=({featured:'Selected work',web:'Web apps',ai:'AI projects',design:'UI/UX design',all:'All projects'})[value]+'<span>.</span>';
 $('#result-count').textContent=count+' projects shown'+(value==='ai'?', plus VIEL in the spotlight':'');
 $('#browse').innerHTML=(value==='all'?'Back to featured':'View all 11 projects')+icon('down');
 $('#browse').dataset.next=value==='all'?'featured':'all';
}
filters.forEach(b=>b.onclick=()=>showSet(b.dataset.filter));
$('#browse').onclick=e=>{
 const more=e.currentTarget.dataset.next==='all',fromFeatured=$('[data-filter=featured]').getAttribute('aria-pressed')==='true';
 showSet(more?'all':'featured');
 const dest=more&&fromFeatured?$('.project.row'):$('#projects');
 dest.scrollIntoView({block:'start'});
 $(more&&fromFeatured?'h3 a':'.filter button',dest).focus({preventScroll:true});
};
function restoreLink(){
 const target=document.getElementById(location.hash.slice(1))?.closest('.project');
 if(target){if(target.hidden)showSet('all');target.scrollIntoView({block:'center',behavior:'instant'})}
}
showSet('featured');restoreLink();addEventListener('hashchange',restoreLink);
for(const p of projects){
 const panel=$('.case',p);
 $('.details',p).onclick=()=>panel.showModal();
 $('.dismiss',p).onclick=()=>panel.close();
 panel.onclick=e=>{
  if(e.target!==panel)return;
  const r=panel.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
 };
}
for(const art of $$('.cover-art')){
 art.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch'||reduced.matches)return;
  const r=art.getBoundingClientRect(),x=(e.clientX-r.x)/r.width,y=(e.clientY-r.y)/r.height;
  art.style.setProperty('--px',x*100+'%');art.style.setProperty('--py',y*100+'%');
  art.style.setProperty('--rx',(y-.5)*-13+'deg');art.style.setProperty('--ry',(x-.5)*16+'deg');
 });
 art.onpointerleave=()=>art.removeAttribute('style');
}
const enter=new IntersectionObserver(events=>{
 for(const {target,isIntersecting} of events)if(isIntersecting){
  target.classList.add('arriving');enter.unobserve(target);
 }
},{threshold:.06});
$$('.project.large,.v-window,.v-heading,.about-grid,.connect').forEach(el=>enter.observe(el));

// The visual demo shares only geometry with the private workspace.
const examples=[
 ['VIEL · Planning','Turn the website launch into a checklist.','Check mobile navigation, test sharing permissions, then publish the release.'],
 ['Nova · Creative direction','How should the portfolio open?','Start with three rotating rings. Let the light resolve into a brain, with the project link visible throughout.'],
 ['Atlas · Research','What should we measure after launch?','Compare how often visitors open a demo on mobile and desktop. Check for slow loads before changing the layout.']
];
const miniState={...state,mode:1,tour:0,rate:1,focus:true,motion:!reduced.matches};
let mini;
function miniScene(i){
 miniState.mode=i;miniState.reset++;miniState.zoom=1;
 $$('.mini-forms button').forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
}
function miniMotion(){withIcons($('#mini-toggle'),miniState.motion,'Pause map','Resume map')}
$('#mini-toggle').onclick=()=>{miniState.motion=!miniState.motion;miniMotion()};
$('#mini .skyTouch').addEventListener('playtoggle',()=>$('#mini-toggle').click());
$('#enlarge').onclick=()=>theater(false,miniState.mode);
$('[data-film]').onclick=()=>theater(true);
$$('[data-agent]').forEach(b=>b.onclick=()=>{
 const k=+b.dataset.agent,ex=examples[k];
 $('#agent-heading').textContent=ex[0];$('#example').textContent='“'+ex[1]+'”';$('#response').textContent=ex[2];
 $$('[data-agent]').forEach(a=>a.setAttribute('aria-pressed',a===b));
 miniScene([1,3,2][k]);
});
names.forEach((n,i)=>{
 const b=document.createElement('button');b.textContent=n;b.onclick=()=>miniScene(i);$('.mini-forms').append(b);
});
miniScene(1);miniMotion();
function watchMap(buffer){
 const loadMap=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return;
  loadMap.disconnect();
  mini=startSpace($('#mini'),miniState,buffer,()=>{},()=>{});
 },{rootMargin:'160px'});
 loadMap.observe($('#map'));
}
reduced.addEventListener('change',()=>{if(reduced.matches){miniState.motion=false;miniMotion()}});
$$('[data-panel]').forEach(b=>b.onclick=()=>{
 for(const a of $$('[data-panel]')){
  a.setAttribute('aria-pressed',a===b);$('#'+a.dataset.panel).hidden=a!==b;
 }
 $('#enlarge').hidden=b.dataset.panel!=='map';
 if(b.dataset.panel==='map')mini?.refresh();
});
for(const [id,values] of [
 ['tasks',['Check mobile navigation','Test sharing permissions','Publish the release']],
 ['memory',['Use a dark canvas and ice-blue accents.','Keep the projects link visible during the intro.']]
]){
 const root=$('#'+id),list=$('ul',root),form=$('form',root),input=$('input',form);
 const count=()=>{if(id==='tasks')$('#completed').textContent=$$('input:checked',list).length+' / '+list.children.length+' done'};
 function append(text,checked=false){
  const row=document.createElement('li'),item=document.createElement(id==='tasks'?'label':'div'),close=document.createElement('button');
  if(id==='tasks'){
   const check=document.createElement('input');check.type='checkbox';check.checked=checked;check.onchange=count;item.append(check);
  }
  item.append(document.createTextNode(text));
  close.innerHTML=icon('close');close.setAttribute('aria-label','Remove '+text);
  close.onclick=()=>{row.remove();count();input.focus({preventScroll:true})};
  row.append(item,close);list.append(row);count();
 }
 values.forEach((v,i)=>append(v,i===0));
 form.onsubmit=e=>{
  e.preventDefault();const val=input.value.trim();if(!val){input.focus();return}
  append(val);input.value='';list.scrollTop=list.scrollHeight;input.focus({preventScroll:true});
 };
}
const summary='Alberth Farrell Hartimin · Web Developer & AI Builder · Medan, Indonesia · Open to remote roles and freelance projects. Portfolio: https://alberth-portfolio-one.vercel.app/hire/ · LinkedIn: https://www.linkedin.com/in/alberth-farrell-02aa16364/';
$('#copy-summary').onclick=async()=>{
 const note=$('#copy-message');
 try{await navigator.clipboard.writeText(summary);note.textContent='Profile copied';setTimeout(()=>note.textContent='',2600)}
 catch{note.textContent=summary;const r=document.createRange();r.selectNodeContents(note);const s=window.getSelection();s.removeAllRanges();s.addRange(r)}
};

// Translucent voice waveform on the wallet screen.
function drawVoice(){
 const canvas=$('.voice-glass'),c=canvas.getContext('2d');canvas.width=canvas.height=480;
 c.translate(240,240);c.globalCompositeOperation='lighter';
 const {PI,sin,cos}=Math;
 for(let i=0;i<155;i++){
  let u=i/155*PI*2;
  c.beginPath();
  for(let j=0;j<=200;j++){
   let t=j/200*PI*2,r=126+33*cos(t*3+u+.4)+24*cos(u*2-2*t);
   c.lineTo(r*cos(t)+23*sin(u),r*.96*sin(t)+14*cos(u));
  }
  c.lineWidth=1.6;c.strokeStyle='hsla('+(244+48*cos(u*2))+' 95% 69% / .27)';c.stroke();
 }
}
drawVoice();

// Curved particle horizon in the contact area. Static until it scrolls into view.
function horizon(){
 const canvas=$('#horizon'),c=canvas.getContext('2d'),{sin,cos,PI,max,min}=Math;
 const w=canvas.clientWidth,h=canvas.clientHeight,d=min(devicePixelRatio,1.6);
 canvas.width=w*d;canvas.height=h*d;c.scale(d,d);
 let seed=10;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const r=max(w*.79,h*.97),y=h*.758+r;
 const glow=c.createRadialGradient(w/2,y,r-h*.21,w/2,y,r+h*.32);
 for(const [f,color] of [[0,'#06173200'],[.32,'#1a59ab73'],[.385,'#4899ffd0'],[.393,'#9ed6ff'],[.4,'#3376cac7'],[.55,'#2c64d15c'],[1,'#0f1f4400']])glow.addColorStop(f,color);
 c.fillStyle=glow;c.fillRect(0,0,w,h);
 for(let i=0;i<w*3;i++){
  let x=random()*w,Y=random()*h;
  c.fillStyle='rgba(164,208,255,'+(random()*.57*(.22+Math.abs(x/w-.5)))+')';c.fillRect(x,Y,random()*1.8,1.2);
 }
 for(let i=0;i<64;i++){
  for(let j=0;j<w/4;j++){
   let a=j*4/w-.5,mag=i*.001+1,theta=a*w/r,z=.28*sin(14*a+i/10);
   const x=w/2+sin(theta)*r*mag,Y=y-cos(theta)*r*mag*(1-i*.002)+z*i*.36;
   if(Y>h)continue;
   c.fillStyle='rgba(140,206,255,'+((1-i/64)*(.2+random()*.44))+')';c.fillRect(x,Y,1.25,1.1);
  }
 }
}
new ResizeObserver(horizon).observe($('#contact'));
init();
