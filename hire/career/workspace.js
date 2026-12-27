const db=vault('recruit'),pipe=relay('hr'),settingsKey='career-role-v1';
let rules=JSON.parse(localStorage.getItem(settingsKey)||'null')||{title:'Frontend developer',cutoff:70,items:[['React, Next.js',35],['JavaScript, TypeScript',35],['Accessibility, WCAG, a11y',15],['Testing, Playwright, Jest',15]]};
let blind=false;let people=[],view='all',page=0,shown=[],busy=false,ruleChange=0;
const scores=new WeakMap();
function assess(a,ruleset=rules){
 const prior=scores.get(a);
 if(prior?.rules===ruleset)return {...a,...prior.result};
 const lines=a.text.normalize('NFKC').split(/[\n\r]+/);
 let pts=0;const proof=[];
 for(let [keywords,weight] of ruleset.items){
  const keys=keywords.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  let start=0;let line=lines.find(l=>keys.some(k=>{
   const s=l.toLowerCase();let i=s.indexOf(k);
   while(i>=0){if(!/[\p{L}\d]/u.test(s[i-1]||' ')&&!/[\p{L}\d]/u.test(s[i+k.length]||' ')&&!/(?:\bno|never|without|lack of|not familiar with|haven.t|have not|don.t know|not|belum|tidak|tanpa)\s+(?:(?:experience|worked|used|knowledge|know|familiar|with|in|using|of|any|pernah|bisa|menggunakan|menguasai|pengalaman|dengan|di|paham|mengenal|ada|professional|prior)\s+)*$/i.test(s.slice(0,i))&&!/^\s*[:=–-]\s*(?:none|no|never|tidak|belum)\b/i.test(s.slice(i+k.length))){start=Math.max(0,i-100);return true}i=s.indexOf(k,i+1)}
   return false
  }));
  if(line)pts+=weight;proof.push({keywords,weight,line:line?.slice(start,start+360).trim()})
 }
 const group=a.issue?'check':pts>=ruleset.cutoff?'priority':'below';const result={proof,pts,group};if(ruleset===rules)scores.set(a,{rules,result});return {...a,...result}
}
function render(){
 const all=people.map(p=>assess(p)).sort((a,b)=>b.pts-a.pts||b.at-a.at);
 $('role').textContent=rules.title;$('threshold').textContent=rules.cutoff;$('min').textContent='At least '+rules.cutoff+' points';
 $('total').textContent=all.length.toLocaleString('en-US');$('high').textContent=all.filter(a=>a.group==='priority'&&!a.decision).length;$('picks').textContent=all.filter(a=>a.decision==='Shortlisted').length;
 stats(all);
 const q=$('q').value.trim().toLowerCase();shown=all.filter(a=>(view==='all'||(view==='short'?a.decision==='Shortlisted':view===a.group&&(view!=='priority'||!a.decision)))&&[(blind?alias(a):a.name),a.source,...a.proof.filter(v=>v.line).map(v=>v.keywords)].join(' ').toLowerCase().includes(q));
 for(let b of document.querySelectorAll('[data-show]'))b.classList.toggle('active',b.dataset.show===view);
 $('navTop').classList.toggle('sel',view==='priority');$('navAll').classList.toggle('sel',view!=='priority');
 document.querySelector('.mainpanel').classList.toggle('empty',!all.length);if(!busy)$('note').textContent=shown.length+(shown.length===1?' record · ':' records · ')+(pipe.on()?'Intake enabled':'PDF, DOCX, TXT or CSV')+' · Highest score first';
 page=Math.max(0,Math.min(page,Math.ceil(shown.length/40)-1));
 $('rows').innerHTML=shown.length?'<div class="row label"><span>Applicant</span><span>Score</span><span>Source</span><span>Review</span></div>'+shown.slice(page*40,page*40+40).map(a=>'<button class="row" data-person="'+a.id+'"><span class="flex"><span class="badge">'+(blind?ic('user-round'):esc(a.name.slice(0,2).toUpperCase()))+'</span><strong class="cut">'+esc(blind?alias(a):a.name)+'</strong></span><span class="score"><b>'+(a.issue?'—':a.pts)+'</b><span class="line"><i style="width:'+(a.issue?0:a.pts)+'%"></i></span></span><small class="cut">'+esc(a.source)+'</small><span class="tag '+(a.group==='priority'?'':'muted')+'">'+esc(a.decision||({check:'Check manually',priority:'Priority',below:'Below cutoff'})[a.group])+'</span>'+ic('chevron-right')+'</button>').join(''):'<div class="blank">'+ic('files')+'<h3>'+(all.length?'No matching applicants':'Start with the role')+'</h3><p>'+(all.length?'Change the search or switch queues.':'Set the job skills and their weights. Import a batch of CVs to see the exact lines behind each score.')+'</p><button onclick="showRules()">Edit scoring rules</button> <button onclick="sources()">Connect email or Forms</button></div>';
 if(!all.length){
  $('rows').innerHTML='<div class="intake"><div class="papers" aria-hidden="true"><i></i><i></i><span>'+ic('file-text')+'</span></div><h2>Add your first applicants</h2><p>Drop PDF, DOCX, TXT or CSV files here. You can also connect an inbox or a Google Form.</p><div class="tools"><button class="go" id="pickfiles">'+ic('file-up')+' Choose files</button><button id="importMail">'+ic('mail')+' Connect Gmail or Forms</button></div><button class="quiet" id="template">Download CSV template ↓</button></div><div class="rubricSummary"><div class="bar"><b>Scoring criteria</b><button class="quiet" id="setupRole">'+ic('pencil')+' Edit</button></div>'+rules.items.map(([k,w])=>'<div class="bar criteria" style="--weight:'+Math.max(0,Math.min(100,Number(w)))+'%"><span>'+esc(k)+'</span><b>'+w+'%</b></div>').join('')+'<p><b>'+rules.cutoff+'+</b> goes to priority review. Unreadable files always go to a separate queue.</p></div>';
  $('setupRole').onclick=showRules;$('importMail').onclick=sources;$('pickfiles').onclick=()=>$('batch').click();
  $('template').onclick=()=>download('applications.csv','name,text\r\n','text/csv')
 }
 $('paging').innerHTML=shown.length>40?'<button id="prev" '+(!page?'disabled':'')+'>Previous</button><span>Page '+(page+1)+' / '+Math.ceil(shown.length/40)+'</span><button id="next" '+((page+1)*40>=shown.length?'disabled':'')+'>Next</button>':'';
 if($('prev')){$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()}}
}
const select=s=>{view=s;page=0;render()};
for(const [element,state] of [['allMetric','all'],['shortMetric','short'],['topMetric','priority']]){
 const el=$(element);if(el)el.onclick=()=>{$('q').value='';select(state);document.querySelector('.mainpanel')?.scrollIntoView({block:'nearest'})}
}
$('navAll').onclick=()=>select('all');$('navTop').onclick=()=>select('priority');$('q').oninput=()=>select(view);
$('filters').onclick=e=>{if(e.target.dataset.show)select(e.target.dataset.show)};
function showRules(){
 modal('Scoring rules','<form id="rubric" class="stack"><label>Role<input id="job" required maxlength="80" value="'+esc(rules.title)+'"></label><p>Use job skills only. A match for any comma-separated alternative earns the row’s full weight. Keep unrelated skills separate. No inference about people or personal traits.</p><div id="criteria" class="stack"></div><div class="bar"><button type="button" id="more">+ Criterion</button><b id="sum"></b></div><div class="distribution" id="dist"></div><label>Priority threshold out of 100<input type="number" required min="1" max="100" id="cutoff" value="'+rules.cutoff+'"></label><p id="projected"></p><small>Saving rescans this entire batch. Human decisions stay attached. Export and clear a batch before changing roles.</small><button class="go">Apply rules</button></form>');
 let previewId;function sum(){let total=[...document.querySelectorAll('.weight')].reduce((a,x)=>a+Number(x.value),0);$('sum').textContent=total+' / 100%';$('rubric').querySelector('.go').disabled=total!==100;
 $('dist').innerHTML=[...document.querySelectorAll('.weight')].map((x,i)=>'<i style="flex:'+Math.min(100,Math.max(0,+x.value))+';background:hsl('+(154+i*12%70)+' 36% '+(28+i%5*10)+'%)"></i>').join('');
 clearTimeout(previewId);$('projected').textContent=total===100?'':'Weights must total 100%.';
 if(total===100&&people.length)previewId=setTimeout(()=>{
  if(!$('projected')||!$('dialog').open||!$('rubric').checkValidity())return;
  const test={items:[...document.querySelectorAll('.rule')].map(d=>[d.querySelector('.skill').value.trim(),Number(d.querySelector('.weight').value)]),cutoff:+$('cutoff').value};
  const n=people.reduce((n,x)=>n+(!x.decision&&assess(x,test).group==='priority'?1:0),0);
  $('projected').textContent=n+' would enter priority review under these rules.'
 },220)
 }
 function add([label='',weight=0]=[]){if($('criteria').children.length>=20)return;
 const d=document.createElement('div');d.className='rule';d.innerHTML='<label>Skill or alternatives<input class="skill" required maxlength="150" value="'+esc(label)+'"></label><label>Weight %<input class="weight" type="number" min="1" max="100" required value="'+weight+'"></label><button type="button" aria-label="Remove rule">'+ic('x')+'</button>';$('criteria').append(d);d.querySelector('button').onclick=()=>{d.remove();sum()};sum()}
 rules.items.forEach(add);$('more').onclick=()=>add();$('rubric').oninput=sum;
 $('rubric').onsubmit=e=>{e.preventDefault();const items=[...document.querySelectorAll('.rule')].map(d=>[d.querySelector('.skill').value.trim(),Number(d.querySelector('.weight').value)]);
 if(!$('job').value.trim()||items.some(([s])=>!s.replaceAll(',','').trim()||/\b(age|gender|religion|race|ethnicity|disability|pregnant|marital|gender|nationality|male|female|agama|usia|ras|kelamin)\b/i.test(s)))return alert('Enter a role and job-related skills only.');
 if(items.reduce((a,x)=>a+x[1],0)!==100)return;
 rules={items,title:$('job').value.trim(),cutoff:+$('cutoff').value};localStorage.setItem(settingsKey,JSON.stringify(rules));$('dialog').close();select('all')}
}
$('rules').onclick=$('edit').onclick=showRules;
function row(name,text,source,id=crypto.randomUUID(),err=''){
 const long=String(text||'').length>60000;text=String(text||'').slice(0,60000).trim();return {name:String(name||'Untitled').slice(0,150),text,source,id,at:Date.now(),issue:err||(long?'Long CV. Check the original.':!text||text==='[NO TEXT]'?'Text extraction requires a manual review.':'')}
}
async function append(items){const seen=new Set(people.map(p=>p.id)),fresh=items.filter(v=>!seen.has(v.id)&&seen.add(v.id));await db.put(fresh);people.push(...fresh);return fresh.length}
$('add').onclick=()=>{modal('Add an application','<form id="manual" class="stack"><label>Applicant or reference<input id="who" required maxlength="150"></label><label>Résumé text<textarea id="doc" rows="10" required maxlength="60000"></textarea></label><button class="go">Add to batch</button></form>');$('manual').onsubmit=async e=>{e.preventDefault();await append([row($('who').value,$('doc').value,'Manual')]);$('dialog').close();select('all')}};
function csv(s){
 let rows=[],line=[],f='',quote=false;
 for(let i=0;i<=s.length;i++){let c=s[i]||'\n';
 if(c==='"'){if(quote&&s[i+1]==='"'){f+='"';i++}else quote=!quote}
 else if(!quote&&(c===','||c==='\n')){line.push(f.trim());f='';if(c==='\n'){if(line.some(Boolean))rows.push(line);line=[]}}
 else f+=c
 }
 if(quote)throw Error('Incomplete CSV quoting.');
 let head=(rows.shift()||[]).map(x=>x.toLowerCase()),n=head.findIndex(s=>['name','candidate','nama','applicant','email'].includes(s)),t=head.findIndex(s=>['cv','text','resume','résumé','resume text','cv text','skills'].includes(s));
 if(t<0||n<0)throw Error('Use CSV columns name and text with the actual résumé text.');
 return rows.map(r=>row(r[n],r[t],'CSV',undefined,/^https?:\/\//.test(r[t])?'This row contains a link. Import the actual file.':''))
}
$('batch').onchange=async e=>{
 if(busy)return;let files=Array.from(e.target.files),count=0,buffer=[];const known=new Set(people.map(x=>x.id.split('-').slice(0,2).join('-')));busy=true;$('batch').disabled=true;
 try{for(let f of files){
  const keyFor=async bytes=>'file-'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
  const legacy=await keyFor(new TextEncoder().encode(f.name+'/'+f.size+'/'+f.lastModified));
  let key=f.size>12000000?legacy:await keyFor(await f.arrayBuffer());
  if(known.has(legacy)||known.has(key))continue;known.add(key);
  if(f.size>12000000)buffer.push(row(f.name,'','Upload',key,'Exceeds 12 MB. Review separately.'));
  else if(/\.csv$/i.test(f.name)){try{const records=csv(await f.text());if(records.length>25000)throw Error('Split this CSV into files of up to 25,000 rows.');if(!records.length)throw Error('No application rows in this CSV.');records.forEach((a,i)=>buffer.push({...a,id:key+'-'+i}))}catch(err){buffer.push(row(f.name,'','CSV',key,err.message))}}
  else{try{if(!/\.(txt|pdf|docx)$/i.test(f.name))throw Error('Unsupported file.');let txt=/\.pdf$/i.test(f.name)?await readDocument(f):/\.docx$/i.test(f.name)?await readDocx(f):await f.text();buffer.push(row(f.name,txt,'Upload',key,txt.length>60000?'Long CV. Review the original.':''))}catch{buffer.push(row(f.name,'','Upload',key,'Scanned, locked or unsupported file. Review the original.'))}}
  if(buffer.length>=20){count+=await append(buffer);buffer=[]}
  $('note').textContent=(count+buffer.length)+' received…'
 }count+=await append(buffer);toast(count+' new applications saved. Identical file imports skipped.')}
 catch(err){toast(err.message)}finally{busy=false;e.target.value='';e.target.disabled=false;select('all')}
};
$('rows').onclick=e=>{
 const a=shown.find(v=>v.id===e.target.closest('[data-person]')?.dataset.person);if(!a)return;
 modal(blind?alias(a):a.name,'<div class="bar"><h2>'+(a.issue?'Manual review':a.pts+' / 100')+'</h2><span class="tag">'+esc(a.source)+'</span></div><p>'+esc(a.issue||'A keyword match is a lead to verify. Read the original before making a decision.')+'</p>'+a.proof.map(p=>'<div class="proof"><b>'+esc(p.keywords)+' · '+(p.line?p.weight:0)+' / '+p.weight+'</b><p class="wraptext">'+esc(p.line||'No direct match')+'</p></div>').join('')+'<details><summary>Extracted text</summary><pre>'+esc(a.text)+'</pre></details>'+(a.issue?'<button id="repair">Enter verified text</button>':'')+'<form class="stack" style="margin-top:18px" id="decision"><label>Reviewer note<textarea id="memo" maxlength="2000">'+esc(a.memo)+'</textarea></label><label>Human decision<select id="decide">'+['','Shortlisted','Hold','Declined'].map(x=>'<option value="'+x+'" '+(a.decision===x?'selected':'')+'>'+(x||'Awaiting review')+'</option>').join('')+'</select></label><div class="bar"><button type="button" class="bad" id="delete">Delete record</button><button class="go">Save review</button></div></form>');
 if($('repair'))$('repair').onclick=()=>{
  modal('Correct extracted text','<form id="correct" class="stack"><label>Copy the text from the original CV<textarea rows="12" maxlength="60000" required id="copycv"></textarea></label><small>Saving recalculates the score and reopens human review. Your note will be retained.</small><button class="go">Save and rescore</button></form>');
  $('correct').onsubmit=async e=>{e.preventDefault();let cv=$('copycv').value.trim();if(!cv)return;
   const before=people.find(p=>p.id===a.id),next={...before,text:cv,issue:'',decision:'',reviewed:'',source:before.source+' · corrected'};await db.put([next]);people=people.map(p=>p.id===a.id?next:p);$('dialog').close();select('all');toast('Text updated. Score '+assess(next).pts+' / 100.')
  }
 };
 $('decision').onsubmit=async e=>{e.preventDefault();let v=people.find(x=>x.id===a.id);const next={...v,memo:$('memo').value,decision:$('decide').value,reviewed:new Date().toISOString()};await db.put([next]);Object.assign(v,next);$('dialog').close();render()};
 $('delete').onclick=async()=>{if(confirm('Delete this applicant from this device?')){await db.remove(a.id);people=people.filter(x=>x.id!==a.id);$('dialog').close();render()}}
};
$('download').onclick=()=>exportCSV('applicants.csv',[['Applicant','Source','Role','Score','Group','Decision','Notes','Reviewed',...rules.items.map(([rule,w])=>rule+' ('+w+'%)')],...shown.map(a=>[a.name,a.source,rules.title,a.issue?'':a.pts,a.group,a.decision,a.memo,a.reviewed,...a.proof.map(x=>x.line)])]);
$('erase').onclick=async()=>{if(people.length&&confirm('Delete all '+people.length+' applications from this browser? Export any records you need first.')){await db.clear();people=[];select('all')}};
function sources(){modal('Intake sources','<div class="stack"><b>From your computer</b><p>Import multiple PDF, DOCX or text files. For spreadsheet submissions use CSV columns <b>name</b> and <b>text</b> containing the résumé text. Unreadable files stay in manual review.</p><b>Gmail and Google Forms</b><p>Use a private Google Apps Script project. Only label recruitment mail <b>CareerIntake</b>. The script reads PDF, DOCX and TXT attachments and, optionally, CV uploads from a form you own. It includes the sender or respondent email when available. You must authorize Google access. Check quotas before a large batch.</p><p>Enabling creates a private ingestion URL. CV text, contact details and filenames pass through an encrypted queue until received or up to about eight days. Only enable with permission to process candidate data. Keep this browser storage and script private.</p><button class="go" id="install">'+(pipe.on()?'Replace intake key and download script':'Enable and download Google script')+'</button><div id="installed"></div><a href="https://script.google.com/home" target="_blank" rel="noopener">Open Google Apps Script ↗</a>'+(pipe.on()?'<button class="bad" id="disable">Disable and clear pending inbox</button>':'')+'</div>');
 pipe.diagnostic();$('install').onclick=async()=>{let btn=$('install');btn.disabled=true;try{if(pipe.on()&&!confirm('Rotate the intake key? Your old Google script will stop delivering until you update it.'))return;const r=await fetch('intake.gs');if(!r.ok)throw Error('Script unavailable');const script=await r.text(),secret=rand(),url=await pipe.setup({channel:'Applications',secret});download('CareerIntake.gs',script.replace('YOUR_ENDPOINT',url).replace('YOUR_INGEST_TOKEN',secret));$('installed').innerHTML='<b>Finish in your Google account</b><ol><li>Paste the downloaded script into a new private project.</li><li>Enable Drive API under Services. For Forms set FORM_ID and set CV_QUESTION to the exact title of your CV upload question.</li><li>Run install once and grant permissions. Label application threads CareerIntake. The script checks every 10 minutes.</li><li>Open this workspace to collect and score CVs. Verify unreadable files manually.</li></ol>';render()}catch(e){$('installed').textContent=e.message}finally{btn.disabled=false}};
 if($('disable'))$('disable').onclick=pipe.remove}
$('link').onclick=sources;
const sync=manual=>pipe.sync(async list=>{await append(list.map(x=>row(x.name,x.text,x.source,x.event)));render()},manual);
$('sync').onclick=()=>sync(true);db.all().then(rows=>{people=rows;render();sync(false);setInterval(()=>{if(!document.hidden&&!busy&&!$('dialog').open)sync(false)},90000)})

const alias=a=>'CV '+a.id.replace(/^file-/,'').slice(0,6).toUpperCase()+(a.source.startsWith('CSV')&&a.id.split('-').length===3?' · '+(Number(a.id.split('-').at(-1))+1):'');
function stats(all){
 const groups=[
  ['priority','Priority','#137558',all.filter(x=>!x.decision&&x.group==='priority').length],
  ['below','Below cutoff','#e0a362',all.filter(x=>!x.decision&&x.group==='below').length],
  ['check','Manual check','#9a8ab9',all.filter(x=>!x.decision&&x.group==='check').length],
  ['reviewed','Reviewed','#718995',all.filter(x=>x.decision).length]
 ];
 $('inspect').hidden=!all.length;
 $('pageTitle').textContent=({all:'Applications',priority:'Priority review',below:'Below cutoff',check:'Manual review',short:'Shortlist'})[view];
 $('context').textContent=blind?'Names are hidden in the list. Original CV text and CSV exports may contain personal data.':(all.length?'Open a CV to see what matched and record your decision.':'Score CVs against your criteria. Decide who moves forward.');
 $('rangeInfo').textContent=groups[3][3]+' of '+all.length.toLocaleString('en-US')+' reviewed';
 $('flowbar').innerHTML=groups.filter(x=>x[3]).map(([,name,c,n])=>'<i title="'+name+' · '+n+'" style="background:'+c+';flex:'+n+'"></i>').join('');
 $('flowlabels').innerHTML=groups.map(([,name,c,n])=>'<span><i style="background:'+c+'"></i>'+name+' <b>'+n+'</b></span>').join('');
 $('download').disabled=!all.length
}
$('blind').onclick=()=>{blind=!blind;$('q').value='';$('blind').setAttribute('aria-pressed',blind);$('blind').textContent=blind?'Show names':'Mask names';render()};
const dropzone=document.querySelector('.mainpanel');
for(const event of ['dragover','dragleave','drop'])dropzone.addEventListener(event,e=>{
 e.preventDefault();dropzone.classList.toggle('over',event==='dragover');
 if(event==='drop'&&!busy&&e.dataTransfer.files.length){$('batch').files=e.dataTransfer.files;$('batch').dispatchEvent(new Event('change'))}
});
