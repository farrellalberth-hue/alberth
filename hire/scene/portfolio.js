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
const timeZone=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'});
function localTime(){$$('.clock').forEach(n=>n.textContent=timeZone.format(new Date())+' WIB')}
localTime();setInterval(localTime,15000);

const summary='Alberth Farrell Hartimin · Web Developer, AI Builder, Investor & Trader · Medan, Indonesia · Open to remote roles and freelance projects. Portfolio: https://alberth-portfolio-one.vercel.app/hire/ · LinkedIn: https://www.linkedin.com/in/alberth-farrell-02aa16364/';
$('#copy-summary').onclick=async()=>{
 const note=$('#copy-message');
 try{await navigator.clipboard.writeText(summary);note.textContent='Profile copied';setTimeout(()=>note.textContent='',2600)}
 catch{note.textContent=summary;const r=document.createRange();r.selectNodeContents(note);const s=window.getSelection();s.removeAllRanges();s.addRange(r)}
};

const home=document.body.classList.contains('home');
const route=home?0:document.body.classList.contains('viel')?2:1;
const navItems=$$('#nav a');
const current=$('#contact');
const clamp=t=>Math.max(0,Math.min(1,t));
const rail=$('.rail'),cover=$('.cover'),world=$('.globe'),me=$('#about'),stage=$('#berth');
let pending=false,railLayout=null,lastSection=-3;
function measureRail(){
 if(!rail)return;
 railLayout={shift:Math.max(0,rail.scrollWidth-innerWidth),centers:[...rail.children].map(el=>[el,el.offsetLeft+el.offsetWidth/2])};
}
if(rail){
 measureRail();
 document.fonts?.ready.then(()=>{measureRail();queue()});
 if('ResizeObserver' in window)new ResizeObserver(()=>{measureRail();queue()}).observe(rail);
 addEventListener('resize',measureRail)
}
function scrollFX(){
 pending=false;
 nav.classList.toggle('pinned',scrollY>18||!home);
 const distance=document.documentElement.scrollHeight-innerHeight;
 nav.style.setProperty('--read',distance?clamp(scrollY/distance):0);
 const contactTop=current.getBoundingClientRect().top,atEnd=contactTop<innerHeight*.54;
 const index=atEnd?-1:me&&me.getBoundingClientRect().top<innerHeight*.46?3:home&&$('#projects').getBoundingClientRect().top<innerHeight*.5?1:route;
 if(index!==lastSection){lastSection=index;navItems.forEach((a,i)=>{if(i===index)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
 if(reduced.matches)return;
 const f=clamp((innerHeight-contactTop)/(innerHeight*.88));
 world.style.setProperty('--lift',((1-f)*16)+'%');
 if(!home)return;
 if(me)me.style.setProperty('--pass',clamp(1-me.getBoundingClientRect().top/innerHeight).toFixed(3));const y=clamp(scrollY/cover.offsetHeight);
 cover.style.setProperty('--fade',1-clamp((y-.35)*2.6));
 cover.style.setProperty('--depth',y);
 if(rail&&scrollY<innerHeight*2.4){
   const b=rail.parentNode.getBoundingClientRect();
   const progress=clamp((innerHeight-b.top)/(innerHeight+b.height));
   const {shift,centers}=railLayout;
   rail.style.setProperty('--slide',(-progress*shift).toFixed(1)+'px');
   for(const [item,center] of centers){
     const x=(center-progress*shift-innerWidth/2)/innerWidth;
     item.style.setProperty('--yaw',(-x*46)+'deg');
     item.style.setProperty('--curve',Math.min(22,x*x*84)+'%');
   }
 }
}
function queue(){if(!pending){requestAnimationFrame(scrollFX);pending=true}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);scrollFX();
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('shown');reveal.unobserve(e.target)}
}),{rootMargin:'0px 0px 5% 0px',threshold:.015});
for(const t of $$('.reveal')){reveal.observe(t);if(t.getBoundingClientRect().top>innerHeight*.94)t.classList.add('wait')}
const startWorld=new IntersectionObserver(entries=>{
 if(entries.some(o=>o.isIntersecting)){
  startWorld.disconnect();
  import('./aureole.js').then(m=>m.mount(world,reduced)).catch(()=>world.classList.add('still'))
 }
},{rootMargin:'600px'});startWorld.observe(world);
if(home){
 // Project covers orbit once during the opening, then reassemble as a scrolling reel.
 const satellites=$$('[data-sat]');
 const lite=matchMedia('(pointer:coarse)').matches||navigator.connection?.saveData||innerWidth<780;
 if(lite||reduced.matches)$('.satellites').hidden=true;
 let duration=1120,start=0,complete=false;
 function flight(t){
   if(!start)start=t;
   if(complete||reduced.matches||scrollY>120||$('#theater').open){
    $('.satellites').hidden=true;complete=true;return
   }
   const u=clamp((t-start)/duration),fade=1-Math.pow(u,3);
   const w=stage.clientWidth,h=stage.clientHeight;
   const radius=Math.min(w*.401,h*.483);
   for(const [i,el] of satellites.entries()){
     const k=(i/satellites.length)*Math.PI*2+.25+u*1.62;
     const depth=Math.sin(k),e=1-Math.pow(clamp((u-.5)*1.98),2);
     const r=radius*(1.12+Math.pow(1-u,6)*.6)*e;
     const x=r*Math.cos(k),v=r*.58*depth,y=v-.28*x;
     const zoom=(1+depth*.2)*(.50+e*.5);
     el.style.transform='translate(-50%,-50%) translate3d('+x+'px,'+y+'px,'+depth*r*.28+'px) rotateY('+(-Math.cos(k)*38)+'deg) rotateZ('+(-9+Math.cos(k)*12)+'deg) scale('+zoom+')';
     el.style.opacity=(.76+.24*depth)*clamp(u*8)*fade;
   }
   if(u<1)requestAnimationFrame(flight);else $('.satellites').hidden=true;
 }
 if(!lite&&!reduced.matches&&!location.hash&&!document.documentElement.classList.contains("opening"))requestAnimationFrame(flight);else $('.satellites').hidden=true;
 const switchOld=()=>{
   const target=location.hash.slice(1);
   if(target==='automation-agents'||target==='viel')location.replace('projects/viel/');
   else if(target==='projects')return;
   else if([...rail.querySelectorAll('a')].some(a=>a.getAttribute('href')==='projects/'+target+'/'))location.replace('projects/'+target+'/');
 };
 switchOld();addEventListener('hashchange',switchOld)
}
const filters=$$('[data-filter]');
if(filters.length){
 const search=$('#project-search'),empty=$('#no-matches');
 const items=$$('.work-card').map(project=>({
   project,
   keywords:[project.id,project.dataset.kind,project.textContent].join(' ').toLowerCase().replace(/\s+/g,' ')
 }));
 if(search){
  $('.finder').hidden=false;
  search.addEventListener('input',()=>show(filters.find(b=>b.getAttribute('aria-pressed')==='true')?.dataset.filter));
  $('button',empty).onclick=()=>{
    search.value='';
    filters.find(b=>b.dataset.filter==='all').click();
    search.focus({preventScroll:true});
  };
 }
 function show(k){
  const terms=search?.value.toLowerCase().trim().split(/\s+/)??[];
  if(!filters.some(b=>b.dataset.filter===k))k='all';
  filters.forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===k));
  let n=0;
  for(const {project,keywords} of items){
    const inCategory=k==='all'||project.dataset.kind.split(' ').includes(k);
    project.hidden=!inCategory||!terms.every(term=>keywords.includes(term));
    const card=$('.card-link',project);
    const u=new URL(card.href);
    if(k==='all')u.searchParams.delete('from');else u.searchParams.set('from',k);
    card.href=u.href;
    if(!project.hidden)n++;
  }
  $('#result-count').textContent=n+(n===1?' project':' projects');
  if(empty)empty.hidden=n!==0;
  queue();
 }
 function read(){
   const hash=location.hash.slice(1),from=new URL(location.href).searchParams.get('show');
   const el=document.getElementById(hash);
   if(el?.classList.contains('work-card')&&search)search.value='';
   show(el?.classList.contains('work-card')&&!el.dataset.kind.split(' ').includes(from)?'all':from);
   if(el?.classList.contains('work-card'))el.scrollIntoView({behavior:'instant',block:'start'});
 }
 filters.forEach(b=>b.onclick=()=>{
   const k=b.dataset.filter,u=new URL(location.href);u.hash='';
   if(k==='all')u.searchParams.delete('show');else u.searchParams.set('show',k);
   history.replaceState(null,'',u);show(k)
 });
 read();addEventListener('hashchange',read);
}
for(const el of $$('.artboard,.case-art')){
 el.onpointermove=e=>{
  if(reduced.matches||e.pointerType==='touch')return;
  const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
  el.style.setProperty('--rx',(3-6*y)+'deg');el.style.setProperty('--ry',(-4+8*x)+'deg');
  el.style.setProperty('--px',x*100+'%');el.style.setProperty('--py',y*100+'%');
 };
 el.onpointerleave=()=>el.removeAttribute('style')
}

const firstModel=$('[data-object]');
if(firstModel){
 const watcher=new IntersectionObserver(entries=>{
  if(!entries.some(x=>x.isIntersecting))return;
  watcher.disconnect();import('./objects.js').then(m=>m.mountObjects()).catch(()=>{})
 },{rootMargin:home?'235px':'460px'});
 watcher.observe(firstModel)
}
const sculpture=$('.market-sculpture');
if(sculpture){
 let frame,x=0,y=0;
 const aim=(a,b)=>{x=a;y=b;if(!frame)frame=requestAnimationFrame(()=>{frame=0;sculpture.style.setProperty('--lookX',x+'deg');sculpture.style.setProperty('--lookY',y+'deg')})};
 sculpture.onpointermove=e=>{if(reduced.matches||e.pointerType==='touch')return;let r=sculpture.getBoundingClientRect();aim(((e.clientY-r.top)/r.height-.5)*-27,((e.clientX-r.left)/r.width-.5)*40)};
 sculpture.onpointerleave=()=>aim(0,0);
}


// Touchscreens use the same alternate view as hovering a card.
if(!reduced.matches&&matchMedia('(hover:none)').matches&&'IntersectionObserver' in window){
 const focusCard=new IntersectionObserver(changes=>{
  for(const entry of changes)entry.target.classList.toggle('in-hand',entry.isIntersecting);
 },{rootMargin:'-36% 0px -36% 0px'});
 for(const el of $$('.artboard'))focusCard.observe(el);
}
