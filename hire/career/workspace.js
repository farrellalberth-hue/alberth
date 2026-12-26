const db=vault('recruit'),pipe=relay('hr'),settingsKey='career-role-v1';
let rules=JSON.parse(localStorage.getItem(settingsKey)||'null')||{title:'Frontend developer',cutoff:70,items:[['React, Next.js',35],['JavaScript, TypeScript',35],['Accessibility, WCAG, a11y',15],['Testing, Playwright, Jest',15]]};
let people=[],view='all',page=0,shown=[],busy=false,ruleChange=0;
const scores=new WeakMap();
function assess(a){
 const prior=scores.get(a);
 if(prior?.rules===rules)return {...a,...prior.result};
 const lines=a.text.split(/[\n\r]+/);
 let pts=0;const proof=[];
 for(let [keywords,weight] of rules.items){
  const keys=keywords.split(',').map(s=>s.trim().toLowerCase()).filter(Boolean);
  let line=lines.find(l=>keys.some(k=>{
   const s=l.toLowerCase();let i=s.indexOf(k);
   while(i>=0){if(!/[\p{L}\d]/u.test(s[i-1]||' ')&&!/[\p{L}\d]/u.test(s[i+k.length]||' ')&&!/(?:\bno|never|without|lack of|not familiar with|belum|tidak)\s+(?:experience (?:in|with) )?$/i.test(s.slice(0,i)))return true;i=s.indexOf(k,i+1)}
   return false
  }));
  if(line)pts+=weight;proof.push({keywords,weight,line:line?.trim().slice(0,360)})
 }
 const group=a.issue?'check':pts>=rules.cutoff?'priority':'below';const result={proof,pts,group};scores.set(a,{rules,result});return {...a,...result}
}
function render(){
 const all=people.map(assess).sort((a,b)=>b.pts-a.pts||b.at-a.at);
 $('role').textContent=rules.title;$('threshold').textContent=rules.cutoff;$('min').textContent='At least '+rules.cutoff+' points';
 $('total').textContent=all.length.toLocaleString('en-US');$('high').textContent=all.filter(a=>a.group==='priority'&&!a.decision).length;$('picks').textContent=all.filter(a=>a.decision==='Shortlisted').length;
 const q=$('q').value.trim().toLowerCase();shown=all.filter(a=>(view==='all'||(view==='short'?a.decision==='Shortlisted':view===a.group&&(view!=='priority'||!a.decision)))&&a.name.toLowerCase().includes(q));
 for(let b of document.querySelectorAll('[data-show]'))b.classList.toggle('active',b.dataset.show===view);
 $('navTop').classList.toggle('sel',view==='priority');$('navAll').classList.toggle('sel',view!=='priority');
 if(!busy)$('note').textContent=shown.length+' records · '+(pipe.on()?'Intake enabled':'PDF, TXT or CSV')+' · Highest score first';
 page=Math.max(0,Math.min(page,Math.ceil(shown.length/40)-1));
 $('rows').innerHTML=shown.length?'<div class="row label"><span>Applicant</span><span>Score</span><span>Source</span><span>Review</span></div>'+shown.slice(page*40,page*40+40).map(a=>'<button class="row" data-person="'+a.id+'"><span class="flex"><span class="badge">'+esc(a.name.slice(0,2).toUpperCase())+'</span><strong class="cut">'+esc(a.name)+'</strong></span><span class="score"><b>'+(a.issue?'—':a.pts)+'</b><span class="line"><i style="width:'+(a.issue?0:a.pts)+'%"></i></span></span><small class="cut">'+esc(a.source)+'</small><span class="tag '+(a.group==='priority'?'':'muted')+'">'+esc(a.decision||({check:'Check manually',priority:'Priority',below:'Below cutoff'})[a.group])+'</span>'+ic('chevron-right')+'</button>').join(''):'<div class="blank">'+ic('files')+'<h3>'+(all.length?'No matching applicants':'Start with the role')+'</h3><p>'+(all.length?'Change the search or switch queues.':'Set the job skills and their weights. Import a batch of CVs to see the exact lines behind each score.')+'</p><button onclick="showRules()">Edit scoring rules</button> <button onclick="sources()">Connect email or Forms</button></div>';
 $('paging').innerHTML=shown.length>40?'<button id="prev" '+(!page?'disabled':'')+'>Previous</button><span>Page '+(page+1)+' / '+Math.ceil(shown.length/40)+'</span><button id="next" '+((page+1)*40>=shown.length?'disabled':'')+'>Next</button>':'';
 if($('prev')){$('prev').onclick=()=>{page--;render()};$('next').onclick=()=>{page++;render()}}
}
const select=s=>{view=s;page=0;render()};
$('navAll').onclick=()=>select('all');$('navTop').onclick=()=>select('priority');$('q').oninput=()=>select(view);
$('filters').onclick=e=>{if(e.target.dataset.show)select(e.target.dataset.show)};
function showRules(){
 modal('Scoring rules','<form id="rubric" class="stack"><label>Role<input id="job" required maxlength="80" value="'+esc(rules.title)+'"></label><p>Use job skills only. A match for any comma-separated alternative earns the row’s full weight. Keep unrelated skills separate. No inference about people or personal traits.</p><div id="criteria" class="stack"></div><div class="bar"><button type="button" id="more">+ Criterion</button><b id="sum"></b></div><label>Priority threshold out of 100<input type="number" required min="1" max="100" id="cutoff" value="'+rules.cutoff+'"></label><small>Saving rescans this entire batch. Human decisions stay attached. Export and clear a batch before changing roles.</small><button class="go">Apply rules</button></form>');
 function sum(){let total=[...document.querySelectorAll('.weight')].reduce((a,x)=>a+Number(x.value),0);$('sum').textContent=total+' / 100%';$('rubric').querySelector('.go').disabled=total!==100}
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
 text=String(text||'').slice(0,60000).trim();return {name:String(name||'Untitled').slice(0,150),text,source,id,at:Date.now(),issue:err||(!text||text==='[NO TEXT]'?'Text extraction requires a manual review.':'')}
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
  if(known.has(legacy)||known.has(key))continue;
  if(f.size>12000000)buffer.push(row(f.name,'','Upload',key,'Exceeds 12 MB. Review separately.'));
  else if(/\.csv$/i.test(f.name)){let records=csv(await f.text());buffer.push(...records.map((a,i)=>({...a,id:key+'-'+i})))}
  else{try{if(!/\.(txt|pdf)$/i.test(f.name))throw Error('Unsupported file.');let txt=/\.pdf$/i.test(f.name)?await readDocument(f):await f.text();buffer.push(row(f.name,txt,'Upload',key,txt.length>60000?'Long CV. Review the original.':''))}catch{buffer.push(row(f.name,'','Upload',key,'Scanned, locked or unsupported file. Review the original.'))}}
  if(buffer.length>=20){count+=await append(buffer);buffer=[]}
  $('note').textContent=(count+buffer.length)+' received…'
 }count+=await append(buffer);toast(count+' new applications saved. Identical file imports skipped.')}
 catch(err){toast(err.message)}finally{busy=false;e.target.value='';e.target.disabled=false;select('all')}
};
$('rows').onclick=e=>{
 const a=shown.find(v=>v.id===e.target.closest('[data-person]')?.dataset.person);if(!a)return;
 modal(a.name,'<div class="bar"><h2>'+(a.issue?'Manual review':a.pts+' / 100')+'</h2><span class="tag">'+esc(a.source)+'</span></div><p>'+esc(a.issue||'A keyword match is a lead to verify. Read the original before making a decision.')+'</p>'+a.proof.map(p=>'<div class="proof"><b>'+esc(p.keywords)+' · '+(p.line?p.weight:0)+' / '+p.weight+'</b><p class="wraptext">'+esc(p.line||'No direct match')+'</p></div>').join('')+'<details><summary>Extracted text</summary><pre>'+esc(a.text)+'</pre></details>'+(a.issue?'<button id="repair">Enter verified text</button>':'')+'<form class="stack" style="margin-top:18px" id="decision"><label>Reviewer note<textarea id="memo" maxlength="2000">'+esc(a.memo)+'</textarea></label><label>Human decision<select id="decide">'+['','Shortlisted','Hold','Declined'].map(x=>'<option value="'+x+'" '+(a.decision===x?'selected':'')+'>'+(x||'Awaiting review')+'</option>').join('')+'</select></label><div class="bar"><button type="button" class="bad" id="delete">Delete record</button><button class="go">Save review</button></div></form>');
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
function sources(){modal('Intake sources','<div class="stack"><b>From your computer</b><p>Import multiple PDFs or text files. For spreadsheet submissions use CSV columns <b>name</b> and <b>text</b> containing the résumé text. Unreadable files stay in manual review.</p><b>Gmail and Google Forms</b><p>Use a private Google Apps Script project. Only label recruitment mail <b>CareerIntake</b>. The script reads PDF, DOCX and TXT attachments and, optionally, CV uploads from a form you own. It includes the sender or respondent email when available. You must authorize Google access. Check quotas before a large batch.</p><p>Enabling creates a private ingestion URL. CV text, contact details and filenames pass through an encrypted queue until received or up to about eight days. Only enable with permission to process candidate data. Keep this browser storage and script private.</p><button class="go" id="install">'+(pipe.on()?'Replace intake key and download script':'Enable and download Google script')+'</button><div id="installed"></div><a href="https://script.google.com/home" target="_blank" rel="noopener">Open Google Apps Script ↗</a>'+(pipe.on()?'<button class="bad" id="disable">Disable and clear pending inbox</button>':'')+'</div>');
 $('install').onclick=async()=>{let btn=$('install');btn.disabled=true;try{if(pipe.on()&&!confirm('Rotate the intake key? Your old Google script will stop delivering until you update it.'))return;const r=await fetch('intake.gs');if(!r.ok)throw Error('Script unavailable');const script=await r.text(),secret=rand(),url=await pipe.setup({channel:'Applications',secret});download('CareerIntake.gs',script.replace('YOUR_ENDPOINT',url).replace('YOUR_INGEST_TOKEN',secret));$('installed').innerHTML='<b>Finish in your Google account</b><ol><li>Paste the downloaded script into a new private project.</li><li>Enable Drive API under Services. For Forms set FORM_ID and set CV_QUESTION to the exact title of your CV upload question.</li><li>Run install once and grant permissions. Label application threads CareerIntake. The script checks every 10 minutes.</li><li>Open this workspace to collect and score CVs. Verify unreadable files manually.</li></ol>';render()}catch(e){$('installed').textContent=e.message}finally{btn.disabled=false}};
 if($('disable'))$('disable').onclick=pipe.remove}
$('link').onclick=sources;
const sync=manual=>pipe.sync(async list=>{await append(list.map(x=>row(x.name,x.text,x.source,x.event)));render()},manual);
$('sync').onclick=()=>sync(true);db.all().then(rows=>{people=rows;render();sync(false);setInterval(()=>{if(!document.hidden&&!busy)sync(false)},90000)})
