import {startSpace,chapters,duration} from './space.js';

const $ = (s,p=document)=>p.querySelector(s);
const $$ = (s,p=document)=>[...p.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const icon = name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const names=['Cortex','Andromeda','Genome','Oracle','Singularity'];
const universe=$('#universe'),viewer=$('#theater');
const state={mode:0,spin:false,motion:!reduced.matches,explode:false,zoom:1,reset:0,born:0,tour:0,rate:1,focus:false,keys:[],active:0};
let api,mode=0,filmTime=0,prior;
let playingIntro=false;
function clearIntro(){playingIntro=false;document.documentElement.classList.remove('opening');}
const launch=$('.launch');
const controls=$('.scene-control'),shapeName=$('#shape-name');
for(const step of $$('[data-scene-step]')){
 step.onclick=()=>seek(chapters[(mode+Number(step.dataset.sceneStep)+names.length)%names.length],false);
}

const withIcons=(btn,on,label,offLabel)=>{
 const name=on?label:offLabel;
 btn.setAttribute('aria-label',name);btn.title=name;
 $('use',btn).setAttribute('href',on?'#pause':'#play');
};
function sync(){
 if(shapeName&&shapeName.textContent!==names[mode])shapeName.textContent=names[mode];
 $(".viewer-body").dataset.scene=names[mode];


 for(const group of ['.chapters'])$$('button',$(group)).forEach((b,i)=>b.setAttribute('aria-pressed',mode===i));

 withIcons($('.film-play'),state.tour===1,'Pause sequence','Play sequence');
}
function setMode(i){
 mode=state.mode=(i+names.length)%names.length;
 state.tour=0;state.reset++;state.zoom=1;sync();
}
function preview(t){
 filmTime=t;
 const elapsed=t.toFixed(2).padStart(5,'0');
 if($('#elapsed').textContent===elapsed)return;
 $('#scrub').value=t;$('#elapsed').textContent=elapsed;
}
function tick(t,index,end){
 if(!state.focus)return;
 preview(t);
 if(mode!==index||end){mode=index;if(end){state.tour=2;if(playingIntro&&viewer.open)requestAnimationFrame(()=>{if(playingIntro&&viewer.open)viewer.close()})}sync()}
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
  state.motion=!state.motion;sync();
 }
}
function theater(play=false,scene=mode){
 if(!viewer.open){
  prior={mode:mode,motion:state.motion};viewer.showModal();
  $('#screen').append(universe);state.focus=true;state.motion=true;miniState.hidden=true;

 }
 seek(play?0:chapters[scene],play);
 api?.refresh();
}
function closeTheater(){
 api?.suspend();clearIntro();$('#berth').append(universe);state.focus=false;miniState.hidden=false;mini?.refresh();state.motion=prior.motion;
 setMode(prior.mode);
}
viewer.onclose=closeTheater;
$('.close-view').onclick=()=>viewer.close();

$('.film-play').onclick=changeMotion;


$('#scrub').oninput=e=>seek(+e.target.value,false);
$('.replay').onclick=()=>seek(0,true);
$('#closer').onclick=()=>state.zoom=Math.min(3,state.zoom*1.2);
$('#further').onclick=()=>state.zoom=Math.max(.5,state.zoom/1.2);
$('#reset').onclick=()=>{state.zoom=1;state.reset++};
for(const g of ['.chapters']){
 names.forEach((name,i)=>{
  const b=document.createElement('button');
  b.title=name;b.setAttribute('aria-label',name);
  if(g==='.chapters')b.textContent=name;
  b.onclick=()=>state.focus?seek(chapters[i],false):setMode(i);
  $(g).append(b);
 });
}
const touch=$('.skyTouch',universe);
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
export async function openIntro(automatic){
 if(!api)await init();
 if(automatic&&(scrollY>50||location.hash))return;
 playingIntro=automatic;
 theater(true);
}
async function init(){
 try{
  const result=await fetch(new URL('cortex.bin',import.meta.url));
  if(!result.ok)throw Error('Missing sculpture');
  const data=await result.arrayBuffer();
  if(data.byteLength!==462750)throw Error('Incomplete sculpture');
  api=startSpace(universe,state,data,tick,()=>{if(state.focus&&state.tour===1)changeMotion();});
  universe.classList.add('ready');
  if(controls)controls.hidden=false;
  if(state.focus)api.seek(filmTime);
  if($('#mini'))watchMap(data);
  sync();
 }catch(e){
  if(viewer.open)viewer.close();
  clearIntro();if(launch)throw e;
  universe.classList.add('offline');
  if(controls)controls.hidden=true;
  else if($('.hint'))$('.hint').textContent='3D scene unavailable';
  $$('[data-film],#enlarge,.v-bar').forEach(b=>b.hidden=true);
  $('#mini')?.classList.add('offline');
  console.warn(e);
 }
}
sync();

const miniState={...state,mode:1,tour:0,rate:1,focus:true,motion:!reduced.matches};
let mini;
function miniScene(i){
 miniState.mode=i;miniState.reset++;miniState.zoom=1;
 $$('.mini-forms button').forEach((b,k)=>b.setAttribute('aria-pressed',i===k));
}
function miniMotion(){withIcons($('#mini-toggle'),miniState.motion,'Pause map','Resume map')}
function watchMap(buffer){
 const loadMap=new IntersectionObserver(entries=>{
  if(!entries[0].isIntersecting)return;
  loadMap.disconnect();
  mini=startSpace($('#mini'),miniState,buffer,()=>{},()=>{});$('#mini').classList.add('loaded');
 },{rootMargin:'160px'});
 loadMap.observe($('#map'));
}
if($('#mini')){
const examples=[
 ["VIEL","Workspace coordinator","Turn the website launch into a checklist.","Check the mobile menu, verify sharing permissions and publish the reviewed build.",0],
 ["Nova","Creative partner","How should my portfolio open?","Let the projects orbit a set of silver rings, then bring the first interactive model into focus.",1],
 ["Atlas","Research & systems","Does a portfolio need a database?","Use static pages for the public gallery. Reserve storage and authentication for the owner’s notes.",3],
 ["BOB","Research briefs","How should I compare two hosting options?","Collect their deployment limits, supported regions and rollback policies. Mark missing evidence separately.",3],
 ["EXEL","Data & reporting","Weekly signups rose from 35 to 42. What changed?","That’s 7 more signups. Dividing 7 by the first week’s 35 gives a 20% increase.",2],
 ["MAT","Knowledge & memory","Group these notes on typography, a menu bug and release timing.","Save typography under design decisions, the menu issue under fixes and timing under open questions.",0],
 ["VUDI","Engineering & QA","How do I check a mobile gallery?","Use a narrow viewport, open the last project, go back and confirm the filter and scroll position are intact.",2],
 ["SENTRY","Risk & review","What should I check before sharing a demo?","Open it signed out. Confirm the examples contain no customer records and private links still require permission.",4],
 ["PULSE","Monitoring plans","Which signs suggest a broken upload?","Compare attempts, completed uploads and validation errors. Set an alert for repeated failures.",3],
 ["FORGE","Automation design","Design a review workflow for invoices.","Read each reference, flag duplicates and ask a reviewer to compare the amounts before approval.",1],
 ["FLOW","Operations","What belongs in a café shift handoff?","List stock shortages, unresolved orders and cash discrepancies. Give each one an owner.",0],
 ["TRACE","Diagnostics","A 3D scene stutters on mobile. Where do I start?","Compare frame times with particles and shadows enabled separately, then test a lower pixel ratio.",4]
];
const chips=$$('[data-agent]');
const labels=chips.map(btn=>btn.innerHTML);
function chooseAgent(k){
 const [name,job,q,answer,scene]=examples[k];
 $('#agent-heading').textContent=name+' · '+job;
 $('#example').textContent='“'+q+'”';
 $('#response').textContent=answer;
 const first=k-k%3;
 for(const [i,btn] of chips.entries()){
   const profile=examples[i+first];btn.dataset.agent=i+first;
   btn.innerHTML=first===0?labels[i]:'<i class="local-dot"></i>'+profile[0];
   btn.setAttribute('aria-pressed',k===i+first);
   btn.title=profile[1];
 }
 $$('.roster button').forEach((item,i)=>{item.setAttribute('aria-pressed',i===k%3);item.textContent=examples[first+i][0];item.title=examples[first+i][1]});
 miniScene(scene);
}
chips.forEach((b,i)=>{
 b.onclick=()=>chooseAgent(+b.dataset.agent);
 const pill=document.createElement('button');pill.onclick=()=>chooseAgent(+chips[i].dataset.agent);
 $('.roster').append(pill);
});
$('#squad').onchange=e=>{
  $('[data-panel="map"]').click();
  chooseAgent(+e.target.value*3)
};
$('#mini-toggle').onclick=()=>{miniState.motion=!miniState.motion;miniMotion()};
$('#mini .skyTouch').addEventListener('playtoggle',()=>$('#mini-toggle').click());
$('#enlarge').onclick=()=>theater(false,miniState.mode);
$('[data-film]').onclick=()=>theater(true);
names.forEach((n,i)=>{
 const b=document.createElement('button');b.textContent=n;b.onclick=()=>miniScene(i);$('.mini-forms').append(b);
});
chooseAgent(0);miniMotion();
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
 const key='af.planner.'+id+'.v1',help=$('small',root);
 let loading=true;
 const persist=()=>{
  if(loading)return;
  const records=[...list.children].map(li=>({text:li.firstChild.textContent,checked:!!$('input',li)?.checked}));
  try{localStorage.setItem(key,JSON.stringify(records));help.textContent='Saved in this browser.'}
  catch{help.textContent='Device storage unavailable. Changes are temporary.'}
 };
 const count=()=>{persist();if(id==='tasks')$('#completed').textContent=$$('input:checked',list).length+' / '+list.children.length+' done'};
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
 let prior;
 try{prior=JSON.parse(localStorage.getItem(key)||'null')}catch{}
 if(Array.isArray(prior))prior.forEach(v=>{if(typeof v?.text==='string')append(v.text,v.checked)});
 else values.forEach((v,i)=>append(v,i===0));
 loading=false;
 if(id==='tasks')$('#takeAction').onclick=()=>{
  const text=$('#response').textContent;
  if(![...list.children].some(li=>li.firstChild.textContent===text))append(text);
  $('[data-panel="tasks"]').click();list.scrollTop=list.scrollHeight;
  root.scrollIntoView({block:'nearest'})
 };
 form.onsubmit=e=>{
  e.preventDefault();const val=input.value.trim();if(!val){input.focus();return}
  append(val);input.value='';list.scrollTop=list.scrollHeight;input.focus({preventScroll:true});
 };
}
}
if(!launch)init();
