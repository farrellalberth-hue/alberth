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
const world=$('.globe'),me=$('#about'),projects=$('#projects');
let pending=false,lastSection=-3;
// Read positions together and only write when the active section changes.
function scrollFX(){
 pending=false;
 const atEnd=current.getBoundingClientRect().top<innerHeight*.54;
 const index=atEnd?-1:me&&me.getBoundingClientRect().top<innerHeight*.46?3:home&&projects.getBoundingClientRect().top<innerHeight*.5?1:route;
 const pinned=scrollY>18||!home;
 if(nav.classList.contains('pinned')!==pinned)nav.classList.toggle('pinned',pinned);
 if(index===lastSection)return;
 lastSection=index;
 navItems.forEach((a,i)=>{if(i===index)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
function queue(){if(!pending){requestAnimationFrame(scrollFX);pending=true}}
addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);scrollFX();
const reveal=new IntersectionObserver(entries=>entries.forEach(e=>{
 if(e.isIntersecting){e.target.classList.add('shown');reveal.unobserve(e.target)}
}),{rootMargin:'0px 0px 12% 0px',threshold:.015});
for(const t of $$('.reveal')){reveal.observe(t);if(t.getBoundingClientRect().top>innerHeight*.94)t.classList.add('wait')}
const startWorld=new IntersectionObserver(entries=>{
 if(entries.some(o=>o.isIntersecting)){
  startWorld.disconnect();
  import('./aureole.js').then(m=>m.mount(world,reduced)).catch(()=>world.classList.add('still'))
 }
},{rootMargin:'180px'});startWorld.observe(world);
if(home){
 const directory=$('.directory');
 const switchOld=()=>{
   const target=location.hash.slice(1);
   if(target==='automation-agents'||target==='viel')location.replace('projects/viel/');
   else if(target==='projects')return;
   else if([...directory.querySelectorAll('a')].some(a=>a.getAttribute('href')==='projects/'+target+'/'))location.replace('projects/'+target+'/');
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
// The project index uses its own stills. Only open case studies need a live model.
const firstModel=$('.story [data-object]');
if(firstModel){
 const watcher=new IntersectionObserver(entries=>{
  if(!entries.some(x=>x.isIntersecting))return;
  watcher.disconnect();import('./objects.js').then(m=>m.mountObjects()).catch(()=>{})
 },{rootMargin:'120px'});
 watcher.observe(firstModel);
}
const sculpture=$('.market-sculpture');
if(sculpture){
 let frame,x=0,y=0;
 const aim=(a,b)=>{x=a;y=b;if(!frame)frame=requestAnimationFrame(()=>{frame=0;sculpture.style.setProperty('--lookX',x+'deg');sculpture.style.setProperty('--lookY',y+'deg')})};
 sculpture.onpointermove=e=>{if(reduced.matches||e.pointerType==='touch')return;let r=sculpture.getBoundingClientRect();aim(((e.clientY-r.top)/r.height-.5)*-27,((e.clientX-r.left)/r.width-.5)*40)};
 sculpture.onpointerleave=()=>aim(0,0);
}
