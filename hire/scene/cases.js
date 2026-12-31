// Only project metadata is shared between pages. Examples run in memory.
const projects=[
  {"slug":"alberth-terminal-v6","name":"ALBERTH TERMINAL V6","categories":["web","design","finance"],"cover":null},
  {
    "slug": "viel",
    "name": "VIEL",
    "categories": [
      "ai",
      "web",
      "design"
    ],
    "cover": 10
  },
  {
    "slug": "web3-wallet",
    "name": "Alberth Web3 Wallet",
    "categories": [
      "design",
      "web",
      "finance"
    ],
    "cover": 0
  },
  {
    "slug": "alberth-docs",
    "name": "Alberth Docs",
    "categories": [
      "web"
    ],
    "cover": 1
  },
  {
    "slug": "trade-atelier",
    "name": "Trade Atelier",
    "categories": [
      "web",
      "design",
      "finance"
    ],
    "cover": 2
  },
  {
    "slug": "wealth",
    "name": "Alberth Wealth",
    "categories": [
      "web",
      "design",
      "finance"
    ],
    "cover": 2
  },
  {
    "slug": "workflow-ai",
    "name": "Alberth Invoice Desk",
    "categories": [
      "ai",
      "web",
      "finance"
    ],
    "cover": 3
  },
  {
    "slug": "sales-ai",
    "name": "Alberth.AI",
    "categories": [
      "ai",
      "web"
    ],
    "cover": 4
  },
  {
    "slug": "career-ai",
    "name": "Career AI",
    "categories": [
      "ai",
      "web"
    ],
    "cover": 5
  },
  {
    "slug": "medical",
    "name": "Alberth Medical",
    "categories": [
      "design",
      "web"
    ],
    "cover": 6
  },
  {
    "slug": "transaction-lab",
    "name": "Transaction Lab",
    "categories": [
      "web",
      "finance"
    ],
    "cover": 7
  },
  {
    "slug": "alberth-erp",
    "name": "Alberth ERP",
    "categories": [
      "web"
    ],
    "cover": 8
  },
  {
    "slug": "learning-journey",
    "name": "Learning Journey",
    "categories": [
      "design"
    ],
    "cover": 9
  },
  {"slug":"berth-vows","name":"Berth & Vows","categories":["ai","web","design"],"cover":null}
];
const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>[...p.querySelectorAll(s)];
const id=$('.story').dataset.project;
const filter=new URL(location.href).searchParams.get('from');
const labels={ai:'AI & automation',web:'Web',design:'UI/UX',finance:'Finance'};
const subset=projects.filter(p=>p.categories.includes(filter));
if(subset.some(p=>p.slug===id)){
 const num=subset.findIndex(p=>p.slug===id);
 const prev=subset.at(num-1),next=subset[(num+1)%subset.length];
 const back='../?show='+filter+'#'+id;
 const source=$('.trail'),end=$('.end-links .text-link');
 source.href=end.href=back;
 $('span',source).textContent=end.textContent=labels[filter]+' projects';
 const targets=$$('.pager a');
 for(const [i,p] of [prev,next].entries()){
   targets[i].href='../'+p.slug+'/?from='+filter;
   targets[i].setAttribute('aria-label',(i?'Next':'Previous')+' project, '+p.name);
 }
 const two=n=>String(n).padStart(2,'0');
 $('.pager span').innerHTML=two(num+1)+' <i>/</i> '+two(subset.length);
 if($('.next-case')){
 $('.next-case').href=targets[1].href;
 $('.next-case b').textContent=next.name;
 const peek=$('.next-case .peek');
 if(peek){
  const images={
   'berth-vows':'https://berth-vows-atelier.vercel.app/vows.webp',
   'alberth-terminal-v6':'../../scene/terminal-v6.svg',
   wealth:'../../scene/orbit-overview.jpg'
  };
  const src=images[next.slug];
  const tile=document.createElement(src?'img':'span');
  tile.setAttribute('aria-hidden','true');
  tile.className='plate';
  if(src){
   tile.src=src;
   tile.alt='';
   tile.style.cssText='width:100%;height:100%;object-fit:cover';
  }else{
   tile.classList.add('f'+Math.floor(next.cover/4),'q'+(next.cover%4));
  }
  peek.replaceChildren(tile);
 }
 }
}
if($('.walk')) setup();
function setup(){
 const tabs=$$('[data-step]'),stages=$$('.stage'),manual=$$('.manual'),pickers=$$('[data-choice]');
 const changed=(el,value)=>{if(el.textContent!==String(value))el.textContent=value};
 const output=(key,value)=>$$('[data-out="'+key+'"]').forEach(el=>changed(el,value));
 function sample(step,focus,sub,tag){
   const el=stages[step];
   if(focus!==null)changed($('.sample-text strong',el),focus);
   if(sub!==null)changed($('.sample-text p',el),sub);
   if(tag)changed($('.mini-top small',el),tag)
 }
 const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
 const action=name=>$('[data-act="'+name+'"]');
 const stock=id==='alberth-erp'?12:8;
 let choice=0,qty=stock===12?3:2,approved=false,issued=0;
 function update(){
  for(const b of pickers)b.setAttribute('aria-pressed',Number(b.dataset.choice)===choice);
  if(id==='wealth'){
   const allocation=Number(manual[0].value)/100,shift=Number(manual[1].value)/100;
   const delta=125000*allocation*shift,total=125000+delta;
   sample(0,Math.round(allocation*100)+'% in BTC',usd.format(125000*allocation)+' of $125,000','Allocation');
   sample(1,(shift>0?'+':'')+Math.round(shift*100)+'%',usd.format(100000*(1+shift))+' per BTC','What if');
   sample(2,usd.format(total),(delta>0?'+':'')+usd.format(delta)+' overall · '+(100*delta/125000).toFixed(2)+'%','Scenario');
   $('.allocation-ring').style.background='conic-gradient(var(--tint) '+(100*allocation)+'%,#223243 0)';
  }else if(id==='web3-wallet'){
   const amount=manual[0].valueAsNumber;
   const valid=Number.isFinite(amount)&&manual[0].validity.valid;
   sample(0,'“Swap '+['0.5','1','2'][choice]+' ETH to USDT”','Transcript ready');
   sample(1,valid?amount+' ETH':'Check the amount',valid?'Receive in USDT':'Enter 0.01 to 99 ETH');
   sample(2,valid?amount+' ETH → USDT':'Amount needed',valid?'Simulation only. No funds move.':'Return to Edit and check the amount.',valid?'Preview':'Edit');
  }else if(id==='alberth-docs'){
   const title=manual[0].value.trim()||'Untitled';
   sample(0,'Launch checklist','Headings · Lists · Emphasis','Draft');
   sample(1,title,choice?'Mia can read this draft.':'Mia can edit this draft.',choice?'View only':'Can edit');
   sample(2,'Word copy',choice?'Mia keeps viewer access.':'Mia keeps editor access.','Preview');
   output('filename',title+'.docx');
  }else if(id==='trade-atelier'){
   sample(0,choice?'BTC · Short':'BTC · Long','Reason · Breakout above resistance');
   const value=Number($('[type="range"]').value);
   $('.trade-plot').style.setProperty('--split',value+'%');
   sample(1,choice?'Short setup':'Long setup',value<55?'Slide right to see the next candles.':'Compare the move with your entry.',value<55?'Before':'After');
   sample(2,manual[0].value.trim()||'What did you notice?',choice?'BTC · Short · Breakout':'BTC · Long · Breakout','Reflection');
  }else if(id==='workflow-ai'){
   const ref=choice?'002':'001',total=choice?840:1250;
   const entered=manual[0].valueAsNumber,valid=Number.isFinite(entered)&&manual[0].validity.valid,matched=valid&&entered===total;
   sample(0,'Invoice '+ref,(choice?'Field Goods':'Studio Supply')+' · '+usd.format(total));
   sample(1,'Original '+usd.format(total),matched?'The extracted total matches.':'Correct the amount to match the original.',matched?'Matched':'Check');
   sample(2,'Invoice '+ref,approved?'1 sample record ready for export.':matched?usd.format(total)+' · Ready for review':'Return to Check to resolve the mismatch.',approved?'Approved':matched?'Review':'On hold');
   const b=action('approve');b.disabled=!matched||approved;changed(b,approved?'Sample approved':'Approve sample');
  }else if(id==='sales-ai'){
   const q=choice?'“Can we try it before buying?”':'“Can I order 20 for tomorrow?”';
   sample(0,q,'Example conversation');
   sample(1,choice?'Trial request':'Order + timing',choice?'Open question · What to test':'Open question · Delivery city');
   sample(2,choice?'“What would you like to test first?”':'“Which city should I check for tomorrow?”','Draft only. No message sent.');
   output('quote',q);
  }else if(id==='career-ai'){
   sample(0,choice?'CV B · React and TypeScript':'CV A · React','Built a checkout with '+(choice?'React and TypeScript.':'React.'));
   sample(1,choice?'70 / 100':'35 / 100',choice?'React 35 + TypeScript 35':'React 35. No TypeScript evidence.',choice?'Priority':'Below cutoff');
   output('evidence',choice?'Both terms are in the project description.':'Check the original for other relevant experience.');
   sample(2,choice?'Priority review':'Below cutoff','A recruiter decides the next step.');
   output('change',choice?'Verify what they built in TypeScript.':'Review related project work before deciding.');
  }else if(id==='medical'){
   const [product,ingredient]=[['Tylenol Extra Strength','Acetaminophen'],['Advil Tablets','Ibuprofen'],['Claritin','Loratadine'],['Zyrtec Allergy','Cetirizine HCl'],['Mucinex 12 Hour','Guaifenesin'],['Pepcid AC','Famotidine'],['Imodium A-D','Loperamide HCl']][choice];
   sample(0,product,'Choose one of seven packages.');
   sample(1,ingredient,product);
   sample(2,ingredient,'Compare this ingredient with your package.','US label');
  }else if(id==='transaction-lab'){
   const sum=90000+manual[0].valueAsNumber,diff=142000-sum,valid=manual[0].validity.valid;
   const rp=n=>'Rp'+Math.abs(n).toLocaleString('en-US');
   sample(1,valid?rp(sum):'Check the amount',valid?'Two transfers · INV-01':'Enter a positive whole amount.');
   sample(2,!valid?'Check the amount':diff===0?'Matched':diff>0?'Short':'Overpaid',valid?rp(diff)+(diff<0?' excess':' outstanding'):'Return to Payments.');
   output('balance',valid?'INV-01 · '+rp(sum)+' received':'Invalid payment');
  }else if(id==='alberth-erp'){
   const left=stock-qty;
   {
     sample(1,qty+(qty===1?' unit':' units')+' sold','House blend · 12 in stock');
     sample(2,left+(left===1?' unit':' units')+' left','12 received · '+qty+' sold');
   }
  }else if(id==='learning-journey'){
   const topic=choice?'Interface design':'Finance',related=choice?'Typography':'Statistics';
   sample(0,topic,'Choose a starting subject.');
   sample(1,choice?'Visual hierarchy':'Risk and return',choice?'Compare a heading with body text.':'Compare two samples with equal averages.');
   output('read',choice?'Which line do you read first?':'How widely do the values vary?');
   sample(2,related,choice?'Type size and contrast':'Variance and standard deviation');
   output('topic',topic);output('related',related);
  }
 }
 function switchStep(index){
  tabs.forEach((t,i)=>t.setAttribute('aria-pressed',i===index));
  stages.forEach((s,i)=>s.hidden=i!==index);
  if(matchMedia('(prefers-reduced-motion:no-preference)').matches)stages[index].animate([{opacity:.45,transform:'translate3d(14px,0,0)'},{opacity:1,transform:'none'}],{duration:360,easing:'cubic-bezier(.2,.8,.25,1)'});
  update()
 }
 function reset(){
  qty=stock===12?3:2;choice=issued=0;approved=false;
  for(const el of [...manual,...$$('.sample-tools input[type="range"]')]){
    if(el.tagName==='SELECT')el.selectedIndex=0;else el.value=el.defaultValue
  }
 }
 for(const b of pickers)b.onclick=()=>{
  choice=+b.dataset.choice;approved=false;
  if(id==='web3-wallet')manual[0].value=[.5,1,2][choice];
  if(id==='workflow-ai')manual[0].value=choice?480:1250;
  if(id==='medical')manual[0].selectedIndex=choice;
  update()
 };
 for(const el of $$('.sample-tools input,.sample-tools select'))el.oninput=()=>{
  if(id==='medical')choice=el.selectedIndex;
  approved=false;update()
 };
 for(const el of $$('[data-act]'))el.onclick=()=>{
  if(['plus','minus'].includes(el.dataset.act)){qty=Math.max(1,Math.min(stock,qty+(el.dataset.act==='plus'?1:-1)));issued=0}
  else if(el.dataset.act==='invoice')issued++;
  else if(el.dataset.act==='approve')approved=true;
  update()
 };
 tabs.forEach((b,i)=>b.onclick=()=>switchStep(i));
 $$('.advance').forEach((btn,i)=>btn.onclick=()=>{
   const next=(i+1)%tabs.length;if(next===0)reset();
   switchStep(next);tabs[next].focus({preventScroll:true});
   const top=$('.story-controls').getBoundingClientRect().top;
   if(top<$('#topbar').getBoundingClientRect().bottom)$('.story-controls').scrollIntoView({block:'start'});
 });
 update()
}
