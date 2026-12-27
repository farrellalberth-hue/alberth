import {salesURL,salesExample,isSales,checkSales} from './penjualan.mjs';
import {briefing,defaults,symbols} from './briefing.mjs';
import {run,loadModel,setKey,unload} from './compute.mjs';
import {teams,jobs,dateKey,route,marketReport,ledger,amount,pct,proposal,samples,matchNotes} from './engine.mjs';
import {orbit} from './core.mjs';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),stamp=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}),uid=()=>crypto.randomUUID();
const key='af-viel-personal-2',screens=[['chat','Chat','message-circle'],['team','Team','network'],['jobs','Workflows','layers'],['memory','Memory','files'],['daily','Daily','calendar-days'],['links','Connect','plug']];
let store={runs:[],notes:[],active:[],declined:[],queue:null,checked:'',flows:[],...JSON.parse(localStorage.getItem(key)||'{}')};
let current='',kind='',draft='',busy=false,trace=[],channel='local',timer,thread=[],board=null,revision=0,contextId='',sourceFile='',auditData=null;
const job=id=>jobs.find(a=>a[0]===id),btn=(id,title,cl='',ico='')=>'<button type="button" class="btn '+cl+'" data-do="'+id+'">'+(ico?ic(ico):'')+esc(title)+'</button>';
const link=(url,title)=>'<a class="btn" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' ↗</a>';
const intro=(eye,title,desc)=>'<div class="intro"><div class="eyebrow">'+eye+'</div><h1>'+title+'</h1><p>'+desc+'</p></div>';
function notice(text){clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=text;timer=setTimeout(()=>$('notice').hidden=true,4200)}
function save(){try{localStorage.setItem(key,JSON.stringify(store));return true}catch{notice('Storage is full. Export a copy before leaving.');return false}}
function download(name,content,type='text/markdown'){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([content],{type:type+';charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function modal(title,html){$('label').textContent=title;$('content').innerHTML='<div class="stack">'+html+'</div>';if(!$('sheet').open)$('sheet').showModal()}
function close(){$('sheet').close()}
$('dismiss').onclick=close;
async function api(action,data,opts=''){
 const r=await fetch('/api/viel?action='+action+opts,{...(data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(action==='chat'?50000:17000)});
 let v;try{v=await r.json()}catch{throw Error('The VIEL service is unavailable on this host.')}
 if(!r.ok)throw Error(v.error||'Check the data source and try again.');return v
}
async function daily(){if(board?.day!==dateKey())board=await api('brief');return board}
function updateQueue(){
 if(store.checked!==dateKey()&&!store.queue){store.queue=proposal(store.runs,store.active,store.declined);store.checked=dateKey();save()}
}
updateQueue();
const modelName=m=>({local:'Local tools',device:'Qwen · Device',router:'OpenRouter · Free',cloud:'Nemotron · Free'})[m];
function modelDialog(){
 if(busy)return notice('Let the active job finish first.');
 modal('Intelligence mode','<p><b>Qwen 2.5 · On this device</b><br>Free multilingual chat, powered by a small 0.5B model. No API key. The first load downloads about 550 MB from Hugging Face and jsDelivr. Use Wi-Fi and a recent laptop. Replies can take a minute. Verify its answers.</p><button class="btn primary" id="offline">Load free Qwen</button><small id="loadInfo" role="status">Your questions stay on this device. The browser may cache the model.</small><button id="cancelLoad" class="btn" hidden>Cancel download</button><details><summary>OpenRouter · Free models</summary><p>Use a personal OpenRouter key for public tasks. It stays in memory in this tab and goes directly to OpenRouter. Public prompts, recent public context and selected public evidence go to a provider chosen by its free router. Provider logging policies vary.</p><label>Session key<input id="routerKey" type="password" autocomplete="off" placeholder="OpenRouter key"></label><div class="buttons">'+link('https://openrouter.ai/keys','Get a key')+'<button id="routeOn" class="btn">Enable free router</button></div></details><p><b>Local tools</b><br>Use calculations and memory without a language model. Public data tasks fetch market prices, pages or news. Personal ledgers and accounts stay local.</p>'+btn('local','Use local tools','','layers')+'<small id="state">Hosted Nemotron is unavailable for this deployment. No paid fallback.</small>');
 const trigger=$('offline'),info=$('loadInfo'),stop=$('cancelLoad'),router=$('routeOn');
 trigger.onclick=async()=>{
  trigger.disabled=router.disabled=true;stop.hidden=false;info.textContent='Loading the runtime…';
  try{
   if(channel==='router'){unload();channel='local';mode()}
   await loadModel(note=>info.textContent=note);
   if(!trigger.isConnected||!$('sheet').open){unload();return}
   channel='device';mode();close();notice('Qwen ready. Send your question.')
  }catch(e){info.textContent='Qwen · '+e.message+' Local tools are available.'}
  finally{stop.hidden=true;trigger.disabled=router.disabled=false}
 };
 stop.onclick=()=>{unload();channel='local';mode()};
 $('sheet').onclose=()=>{if(!stop.hidden&&channel!=='device')unload();$('sheet').onclose=null};
 router.onclick=()=>{const input=$('routerKey');if(!/^sk-or-[a-zA-Z0-9_-]{20,}$/.test(input.value.trim())){input.setCustomValidity('Enter an OpenRouter key.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}setKey(input.value.trim());input.value='';channel='router';mode();close();notice('Free models only. Use public data.')}
}
function mode(){$('model').innerHTML='<i class="'+channel+'"></i><span>'+modelName(channel)+'</span>'+ic('chevron-down');if(current==='chat')chat()}
$('model').onclick=modelDialog;
$('privacy').onclick=()=>modal('Your data','<p>This device stores your notes, settings, workflows, decisions and the latest 50 run summaries in this browser. This space is separate from Alberth’s private accounts. Anyone using this browser profile can view its saved data.</p><p>Only turn on free AI for public information. The browser sends public tickers and approved URLs on request. VIEL never uploads the Wealth register or an attached ledger to the model.</p>'+btn('backup','Download personal workspace','','download')+btn('removeRuns','Clear report history','danger')+btn('purge','Clear this VIEL workspace','danger'));
function tiles(all=false){return '<div class="tiles">'+jobs.slice(0,all?jobs.length:4).map(([id,name,icon,prompt,flow])=>'<button class="tile" data-job="'+id+'"><div class="top">'+ic(icon)+ic('arrow-up-right')+'</div><div><b>'+name+'</b><small>'+(all?esc(flow):({market:'Rank BTC, ETH and SOL',audit:'Check cash or ERP invoices',macro:'Read central bank releases',workflow:'Set up repeatable steps'})[id])+'</small></div></button>').join('')+'</div>'}
function sources(list){return list.filter(x=>/^https:\/\//.test(x.url)).map(x=>'<a class="source" rel="noopener noreferrer" target="_blank" href="'+esc(x.url)+'">'+esc(x.name)+' ↗</a>').join('')}
function details(steps){return steps.map(x=>'<div class="flowitem"><b>'+esc(x.who)+'</b><div class="pre">'+esc(x.text)+'</div></div>').join('')}
function report(r){
 return '<article class="report"><div class="top"><span class="eyebrow">You · '+esc(stamp(r.time))+'</span><small>'+esc(r.label)+'</small></div><div class="quote">'+esc(r.q)+'</div><div class="row"><img src="../scene/viel.svg" width="24" alt=""><b>VIEL</b><span class="badge '+(r.failed||r.warning?'warn':'')+'">'+esc(r.model)+'</span></div><div class="text">'+esc(r.answer)+'</div>'+(r.warning?'<p class="note">'+esc(r.warning)+'</p>':'')+'<details><summary>View handoffs · '+r.steps.length+' steps</summary>'+details(r.steps)+'</details>'+sources(r.sources)+'<div class="buttons">'+btn('note/'+r.id,'Remember','','plus')+btn('export/'+r.id,'Report','','download')+btn('again/'+r.id,'Repeat','','refresh-cw')+(r.kind==='mail'?btn('mail/'+r.id,'Open email draft','','mail'):'')+'</div></article>'
}
function chat(){
 let running=thread.length||busy;
 $('main').innerHTML=(running?'<div class="top chatHead"><h2>VIEL <em>workspace</em></h2>'+btn('new','New chat','','plus')+'</div><div id="runs">'+thread.map(report).join('')+'</div><div class="job" id="working" '+(busy?'':'hidden')+'><b>VIEL is coordinating…</b><div class="bars"></div><div id="progress" aria-live="polite">'+details(trace)+'</div></div>':'<section class="hero"><canvas class="core" aria-hidden="true"></canvas><h1>What should we <em>work on?</em></h1><p>Talk to VIEL. Run a <button class="direct" data-do="runBrief">daily briefing ↗</button> or give a task to your team.</p></section>')+
 '<form id="ask" class="ask"><textarea maxlength="1600" required id="query" placeholder="Ask VIEL in English or Indonesian…" aria-label="Message VIEL">'+esc(draft)+'</textarea><div class="top"><div class="buttons"><button type="button" class="pill" data-do="choose">'+ic('layers')+esc(job(kind)?.[1]||'Auto route')+'</button><button type="button" class="pill" data-do="upload">'+ic('plus')+'Attach</button></div><button class="go primary" aria-label="Send to VIEL" '+(busy?'disabled':'')+'>'+ic("arrow-right")+'</button></div>'+(sourceFile?'<div class="row note">'+esc(sourceFile)+btn('detach','Remove')+'</div>':'')+'</form>'+
 '<div class="subnote">'+(channel==='router'?'Public prompts only · Free provider selected by OpenRouter.':channel==='device'?'Qwen · Local generation with matching notes. English works best. Check the answer.':'Local tools are on. <button data-do="model"><strong>Enable free AI ↗</strong></button> for open-ended questions.')+'</div>'+
 (!running?'<div class="lane"><div class="top"><span class="eyebrow">Start a workflow</span><a class="muted" href="#jobs">View all ↗</a></div>'+tiles()+'</div>':'');
 if(!running)orbit(document.querySelector('.core'));
 $('query').oninput=e=>{draft=e.target.value};$('query').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('ask').requestSubmit()}};
 $('ask').onsubmit=e=>{e.preventDefault();if(busy)return;let q=$('query').value.trim();if(q)start(q,kind||route(q))}
}
function step(who,text){trace.push({who,text});if($('progress'))$('progress').innerHTML=details(trace)}
function prepare(id,text){
 if(busy)return notice('Wait until the current task finishes.');
 if(id==='audit'&&!auditData)return auditForm(/penjualan|\berp\b|piutang/i.test(text||''));
 draft=text||job(id)?.[3]||draft;kind=id;
 close();if(current!=='chat')location.hash='chat';else chat();
 requestAnimationFrame(()=>{$('query')?.focus();$('ask')?.scrollIntoView({block:'center'})})
}
function auditForm(forSales=false){
 if(busy||building)return notice('Let the active job finish first.');
 modal('Audit a ledger','<label>Source<select id="format"><option value="cash">IDR cash ledger</option><option value="erp">Alberth ERP · Penjualan</option></select></label><p id="cashTip">Paste reference,amount or import a cash ledger. Receipts are positive. Payments are negative. Use whole IDR.</p><div id="erpTip" hidden><p>Choose a period in Penjualan and select <b>Ekspor CSV</b>. Import that file below to check unpaid, overdue and duplicate invoices.</p>'+link(salesURL,'Open Penjualan')+'</div><label>CSV file<input id="csv" type="file" accept=".csv,.txt,.tsv"></label><textarea id="input" rows="5" placeholder="reference,amount" aria-label="Ledger entries"></textarea><div class="grid" id="cashFields"><label>Opening IDR<input id="opening" type="number" step="1" value="0"></label><label>Counted IDR (optional)<input id="counted" type="number" step="1"></label></div><div class="buttons">'+btn('example','Use example')+btn('audit','Run local audit','primary')+'</div><small id="check" role="status"></small>');
 const csv=$('csv'),area=$('input'),status=$('check'),format=$('format');
 function show(erp){
  format.value=erp?'erp':'cash';$('erpTip').hidden=!erp;$('cashTip').hidden=$('cashFields').hidden=erp;
  area.placeholder=erp?'Invoice,Pelanggan,Tanggal,Jatuh tempo,Total IDR,…':'reference,amount';
  status.textContent=erp?'Your CSV stays here. Reports save totals and record positions locally without customer names or invoice numbers.':'The ledger stays here. This browser stores reports with flagged references.'
 }
 show(forSales);
 format.onchange=()=>show(format.value==='erp');
 area.oninput=()=>{csv.value='';if(area.value.trim())show(isSales(area.value))};
 csv.onchange=async()=>{
  let f=csv.files[0];if(!f)return;area.value='';
  if(f.size>5000000)return status.textContent='Use a file under 5 MB.';
  try{const text=await f.text();if(csv.files[0]!==f||!csv.isConnected)return;area.value=text;show(isSales(text))}
  catch{status.textContent='Unable to read this file. Paste the rows instead.'}
 }
}
function upload(){
 modal('Attach to this task','<p>Read a local note, exported email or spreadsheet. Only the selected file is read. Local analysis stays in your browser.</p><label>Markdown, TXT or EML · 150 KB maximum<input type="file" id="mdfile" accept=".md,.txt,.eml"></label>'+btn('ledger','Open ledger CSV')+'<small id="fileMsg">A note is saved only when you choose to remember it.</small>');
 $('mdfile').onchange=async e=>{let f=e.target.files[0];if(!f)return;if(f.size>150000)return $('fileMsg').textContent='File is too large.';contextId=(await f.text()).slice(0,120000);sourceFile=f.name;prepare('memory','Summarize the main points of this file and extract action items.')}
}
const library=()=>store.notes.slice(0,100);
function extract(text){
 const parts=text.split(/\n+|(?<=[.!?])\s+/).map(x=>x.trim()).filter(x=>x.length>8);
 const top=parts.filter(x=>/^#|^\-|^\*|todo|urgent|deadline|action|next|perlu|check|harus/i.test(x));
 return [...new Set([...top,...parts])].slice(0,7).map(x=>'• '+x.slice(0,280)).join('\n')||text.slice(0,1300)
}
async function start(q,id){
 if(busy)return;
 if(id==='brief'&&!sourceFile)return ownerBrief(true);
 if(id==='audit'&&!auditData)return auditForm(/penjualan|\berp\b|piutang|invoice|tagihan/i.test(q));
 const manual=sourceFile,attached=contextId;
 if(manual)id='memory';
 const spec=job(id),modeAtStart=channel,custom=store.active.filter(a=>a.kind===id);
 if(id==='ask'&&modeAtStart==='local')return modelDialog();
 busy=true;trace=[];draft='';kind='';sourceFile='';contextId='';
 const prior=thread.filter(r=>r.model===modelName(channel)&&!r.failed).slice(-2);const r={time:Date.now(),id:uid(),q,kind:id,label:spec?.[1]||'Conversation',model:'Local tools',sources:[],steps:trace,answer:''};
 chat();$('working').scrollIntoView({block:'center'});
 step('VIEL · Dispatch',spec?.[4]||'Analyze → Review → Respond');
 let facts='',remoteAllowed=modeAtStart!=='local'&&!['portfolio','audit','memory','health','mail'].includes(id);
 try{
 if(id==='market'){
 let labels=q.replace(/bitcoin/gi,'BTC').replace(/ethereum/gi,'ETH').replace(/solana/gi,'SOL').toUpperCase().match(/\b(BTC|ETH|SOL|XRP|AVAX|BNB|DOGE|ADA)(?=USDT|USD|\b)/g)||[];
 if(!/cardano|ADAUSDT|\bADA\b/.test(q))labels=labels.filter(x=>x!=='ADA');
 const syms=labels.length?[...new Set(labels)].slice(0,8):['BTC','ETH','SOL'];
 const raw=await Promise.allSettled(syms.map(s=>api('market',null,'&symbol='+s)));
 const inputs=raw.filter(x=>x.status==='fulfilled').map(x=>x.value);
 const m=marketReport(inputs);
 if(inputs.length<syms.length)r.warning='No data for '+syms.filter((s,i)=>raw[i].status!=='fulfilled').join(', ')+'.';
 if(custom.some(c=>c.name==='DELTA'))step('DELTA · Relative performance','Highest 7-day change · '+m.rows[0].pair+' '+pct(m.rows[0].change)+'\nDeepest drawdown · '+[...m.rows].sort((a,b)=>a.draw-b.draw)[0].pair+' · Compare USD and USDT separately.');
 step('KAIDO · Price screen',m.summary);step('ZORO · Moving averages',m.trend);step('KATAKURI · Risk',m.risk);
 r.sources=m.rows.map(x=>({name:x.provider+' · '+x.pair+' · '+x.stamp+' UTC',url:x.url}));
 facts=m.summary+'\n\n'+m.trend+'\n\n'+m.risk;
 r.answer=facts+'\n\nSeven-day change uses completed UTC sessions. Volatility is the standard deviation of daily returns × √365. Drawdown is the largest fall from a prior closing peak. Quote currencies may differ. No trade was placed.'
 }else if(id==='audit'&&auditData?.erp){
 const result=auditData.erp;r.example=!!auditData.example;auditData=null;
 r.label=r.example?'Alberth ERP · Example':'Alberth ERP · Sales audit';
 step('BROOK · Penjualan import',result.countsText);
 step('CHOPPER · Exceptions',result.review||'No invalid or repeated records.');
 step('NAMI · Receivables',result.summary+'\n'+result.aging);
 if(result.next)step('FLOW · Collection priorities',result.next);
 if(custom.some(c=>c.name==='LEDGER'))step('LEDGER · Check receipts',result.review||'No held records. Verify the receipt for each paid invoice.');
 r.answer=(r.example?'Example invoices · report stays in this chat unless you save it.\n\n':'')+result.answer;r.warning=result.warning;r.sources=[{name:'Review in Penjualan',url:salesURL}]
 }else if(id==='audit'){
 const result=ledger(auditData.csv,auditData.open,auditData.end);
 const errors=result.issues.slice(0,25).map(x=>'Row '+x[0]+' · '+x[1].slice(0,36)+' · '+x[2]).join('\n');
 step('BROOK · Intake',result.count+' transactions. '+result.ok+' unique, valid references.');
 step('CHOPPER · Exceptions',errors||'No duplicate or malformed rows detected.');
 if(custom.some(c=>c.name==='LEDGER'))step('LEDGER · Evidence checklist',result.issues.length?[...new Set(result.issues.map(x=>x[1]))].slice(0,30).map(id=>'[ ] Verify '+id+' with statement and receipt · reviewer ____').join('\n'):'No exceptions to assign.');
 step('NAMI · Cash bridge',amount(auditData.open)+' + '+amount(result.credit)+' − '+amount(result.debit)+' = '+amount(result.closing));
 r.answer='Provisional closing balance · '+amount(result.closing)+'\n'+result.ok+' accepted of '+result.count+' rows. '+result.issues.length+' held out for review.'+(result.gap===null?'':'\nCounted cash less provisional balance · '+amount(result.gap))+'\n\n'+(errors?'All occurrences of duplicate references are excluded until reviewed.\n'+errors+(result.issues.length>25?'\nFirst 25 exceptions shown.':''):'No duplicate references or invalid amounts found.')+'\n\nConfirm against the statement before posting.';
 auditData=null
 }else if(id==='macro'){
 const data=await daily();if(!data.news.length)throw Error('No dated news feed was reachable.');
 step('ROBIN · Sources',data.health.slice(0,3).map(h=>h.name+' · '+(h.ok?'available':'unavailable')).join('\n'));
 const list=data.news.slice(0,6);facts=list.map(x=>x.source+' · '+x.date+'\n'+x.title).join('\n\n');
 if(custom.some(c=>c.name==='LENS'))step('LENS · Release types',list.map(x=>x.source+' · '+(/interview|speech|remarks|talk|lecture/i.test(x.title)?'Commentary':'Check the full announcement')+' · '+x.title).join('\n'));
 step('ATLAS · Headlines',list.length+' official entries. Sorted by publication date.');r.sources=list.map(x=>({name:x.source+' · '+x.title,url:x.url}));r.answer='Latest available releases as checked '+stamp(data.time)+'\n\n'+facts+'\n\nHeadlines include speeches and interviews. Open the source before treating a headline as a policy decision.'
 }else if(id==='read'){
 const url=q.match(/https:\/\/[^\s]+/i)?.[0]?.replace(/[.,)]$/,'');if(!url)throw Error('Paste an HTTPS link from an approved source. See Connect for the list.');
 const page=await api('read',{url});facts=page.head+'\n'+page.text;step('ATLAS · Reader',page.head);step('ROBIN · Evidence',page.text.split('\n').length+' passages. No login or page actions.');r.answer=page.head+'\n\n'+extract(page.text);r.sources=[{name:'Original page',url:page.url}];remoteAllowed=false
 }else if(id==='portfolio'){
 const {snapshot}=await import('../wealth-lab/ledger.mjs');const book=snapshot();
 if(!book.rows.length)throw Error('Add your accounts in Alberth Wealth on this device first.');
 if(book.missing.length)throw Error('Set missing asset prices in Wealth before calculating exposure.');
 if(book.rows.some(x=>x.auto&&(!x.quoted||Date.now()-x.quoted>180000)))r.warning='Some positions use manual or older prices. Review your Wealth register.';
 const shock=Number(q.match(/(\d+(?:\.\d+)?)\s*%/)?.[1]??15);if(shock>100)throw Error('Use a loss between 0 and 100%.');
 const largest=book.rows.filter(x=>x.kind!=='debt').sort((a,b)=>b.value-a.value)[0];
 step('JIMBE · Exposure',book.rows.length+' positions · '+(book.assets&&largest?'largest '+pct(largest.value/book.assets):'no valued asset'));
 let loss=(book.assets-book.cash)*shock/100;
 step('KATAKURI · Stress',amount(book.assets-book.cash)+' × '+shock+'% = '+amount(loss));
 r.answer='Net worth · '+amount(book.net)+'\nAssets '+amount(book.assets)+' less debts '+amount(book.debt)+'\nCash and accounts '+amount(book.cash)+'\nDebt to assets '+(book.assets?pct(book.debt/book.assets):'undefined')+'\n\nIf non-cash assets lose '+shock+'%, net worth becomes '+amount(book.net-loss)+'. Cash, debts and exchange rates are held constant. Uses your last saved prices.';
 r.sources=[{name:'Open your Wealth register',url:new URL('../wealth-lab/',location.href).href}]
 }else if(id==='health'){
 const [data,state]=await Promise.all([daily(),api('status')]);let ok=false;
 try{localStorage.setItem('viel-test',r.id);ok=localStorage.getItem('viel-test')===r.id;localStorage.removeItem('viel-test')}catch{}
 step('PULSE · Data sources',data.health.map(x=>x.name+' · '+(x.ok?'passed':'needs attention')).join('\n'));
 step('MAT · Memory',library().length+' notes. Local read and write '+(ok?'passed':'unavailable')+'.');
 updateQueue();step('FORGE · Growth review',store.queue?'Awaiting approval for '+store.queue.name:'No proposal pending.');
 r.answer=trace.slice(1).map(x=>x.text).join('\n\n')+'\n\nAI mode · '+modelName(channel)+(state.hosted?' · Hosted model configured.':'. Hosted model disabled.')+'\nFeeds checked '+stamp(data.time)+'.'
 }else if(id==='memory'){
 const notes=matchNotes(q,library());step('MAT · Local recall',manual?'Selected file · '+manual:notes.length+' notes with matching terms');
 r.answer=manual?'Extracted highlights from '+manual+'\n\n'+extract(attached):notes.length?notes.map(x=>x.text.slice(0,1200)).join('\n\n'):'No matching notes. Open Memory to add a note or import Markdown.';
 }else if(id==='mail'){
 const ref=q.match(/\b[A-Z]{1,6}-?\d{1,12}\b/)?.[0]||'[reference]';let idLang=/tolong|minta|buat|kirim|tagih|bukti/i.test(q);
 step('NOVA · Correspondence',ref+' · draft only. No recipient supplied.');
 r.answer=idLang?'Permintaan dokumen '+ref+'\n\nHalo,\n\nMohon bantu kirim dokumen pendukung untuk '+ref+' agar kami dapat mencocokkannya dengan catatan internal. Terima kasih atas bantuannya.\n\nSalam,':'Supporting document for '+ref+'\n\nHello,\n\nCould you send the supporting document for '+ref+' so we can reconcile it with our records? Thank you for your help.\n\nBest regards,';r.warning='Template for a document request. Review the text and add the recipient in your own email app.'
 }else if(id==='workflow'){
 const sales=/sales|café|penjualan|kas|report/i.test(q);
 const actions=sales?['BROOK · Export sales by date and check for missing invoice references.','CHOPPER · Match receipts to invoices. Put duplicates in a separate queue.','NAMI · Reconcile opening cash plus receipts less payments to closing cash.','TRACE · Review discrepancies and assign a correction owner.']:['Define one required outcome for '+q.slice(0,170)+'.','List the source and the person responsible for its accuracy.','Pass one verified input and its deadline to the next step.','Check completeness, flag exceptions and request owner review.'];
 step('FLOW · Process',actions.join('\n'));step('NOVA · Handoff','Draft checklist ready for review.');facts=actions.join('\n');r.answer=actions.map((x,i)=>(i+1)+'. '+x).join('\n\n')
 }
 for(const agent of custom){step(agent.name+' · Approved specialist',agent.rule+' '+(remoteAllowed?'Included in the next model request.':'Review checklist only in local mode.'))}
 if(remoteAllowed){
 const ctx=prior.map(x=>x.q.slice(0,160)+' → '+x.answer.slice(0,220)).join(' / ');
 const mem=modeAtStart==='device'&&id==='ask'?matchNotes(q,library()).slice(0,2):[];
 if(mem.length){step('MAT · Relevant local memory',mem.length+' relevant notes included for on-device generation.');facts=mem.map(n=>n.text.slice(0,360)).join('\n')}
 const original=(!ctx&&!facts&&!custom.length)?q:'Original request: '+q+'\nEarlier public requests: '+ctx+'\nRequired checks: '+custom.map(x=>x.rule).join(' ').slice(0,500)+'\nEvidence: '+facts.slice(0,1750);
 let analysis='';
 try{
 const infer=(role,task)=>run(modeAtStart,role,task);
 let detailed=$('depth')?.checked||/deep|detail|mendalam|audit|compare.*risk/i.test(q)||custom.length;
 if(detailed){
 step('VIEL · Model assignment','Analyst receives the public brief and evidence.');
 analysis=await infer('Analyst',original);step(custom[0]?.name||'Analyst',analysis);
 const check=await infer('Auditor',original+'\nFirst pass: '+analysis.slice(0,1400));step('SENTRY · Model review',check);analysis=analysis.slice(0,850)+'\nReview: '+check.slice(0,700)}
 step('VIEL · '+modelName(modeAtStart),'Preparing the final answer…');const response=await infer('VIEL',original+(analysis?'\nTeam handoff: '+analysis:''));
 step('VIEL · Synthesis','Combined public evidence'+(analysis?' and the reviewed analysis.':'.'));
 r.answer=(r.answer?r.answer+'\n\nModel commentary · verify against the source\n':'')+response;r.model=modelName(modeAtStart);r.public=modeAtStart==='router';
 }catch(e){r.warning=e.message;r.model='Local result · AI incomplete';if(!r.answer)throw e}
 }
 if(!r.answer)throw Error('No result. Try a listed workflow.');
 if(id==='portfolio'&&custom.some(c=>c.name==='RESERVE')){const {snapshot}=await import('../wealth-lab/ledger.mjs');const b=snapshot();const review='Cash less liabilities · '+amount(b.cash-b.debt)+' · Coverage '+(b.debt?pct(b.cash/b.debt):'No debt.');step('RESERVE · Liquidity',review);r.answer+='\n\n'+review}
 step('TRACE · Completion',r.warning?'Review the stated limitations.':'Output present. '+r.sources.length+' linked sources. Human review remains available.');
 }catch(e){r.answer=e.message;r.failed=true;r.model='Needs attention';r.warning='No external action was taken.';step('TRACE · Stopped',e.message)}
 thread.push(r);thread=thread.slice(-10);if(!r.example){store.runs.unshift(r);store.runs=store.runs.slice(0,50);save()}busy=false;
 if(current==='chat'){chat();document.querySelector('.report:last-child')?.scrollIntoView({block:'start',behavior:'instant'})}else notice('VIEL finished. Open Chat for the report.')
}
function team(){
 const p=store.queue;
 return intro('Organization · '+(teams.flatMap(t=>t[1]).length+store.active.length)+' roles','One conversation. <em>Four teams.</em>','You own this workspace. VIEL routes each request. Select a role to inspect its inputs, work and handoff. Roles use shared tools and one optional language model.')+
 '<div class="mid badge">You · Owner</div><div class="bridge"></div><a href="#chat" class="mid headnode row"><img width="28" src="../scene/viel.svg" alt=""> VIEL · Orchestrator</a><div class="bridge"></div><div class="branches">'+teams.map(([name,staff])=>'<div class="branch"><div class="eyebrow">'+name+'</div>'+staff.map(([agent,role,desc,flow])=>'<details><summary><b>'+agent+'</b><small>'+role+'</small></summary><p>'+desc+'</p><small>'+flow+'</small></details>').join('')+'</div>').join('')+'</div>'+
 '<div class="grid" style="margin-top:20px"><div class="panel"><div class="eyebrow">FORGE → VIEL → You</div><h2 style="margin-top:12px">Hiring desk</h2>'+(p?'<p><b>'+esc(p.name)+' · '+esc(p.title)+'</b></p><p>'+esc(p.reason)+'</p><small>Candidate since '+esc(p.date)+'</small><p>'+esc(p.rule)+'</p><div class="buttons">'+btn('approve','Approve role','primary')+btn('reject','Decline')+'</div>':'<p>No open proposal. VIEL checks again on the next active day.</p>')+'</div><div class="panel"><h2>Approved roles</h2><p>These roles add a review step to matching work in this browser. They cannot grant access, spend money or run new code.</p>'+store.active.map(x=>'<div class="top"><b>'+esc(x.name)+'</b>'+btn('retire/'+x.name,'Retire')+'</div><p class="note">'+esc(x.title)+' · '+esc(job(x.kind)?.[1]||'Chat')+'</p>').join('')+btn('custom','Propose a specialist','','user-round-plus')+'</div></div>'
}
const dailyOptions=()=>store.brief||defaults;
function briefingCard(){
 const cfg=dailyOptions(),recent=store.runs.find(r=>r.kind==='brief');
 return '<div class="panel day-plan"><div class="top"><span class="eyebrow">VIEL · Owner briefing</span><span class="badge">'+(cfg.auto?'Daily on this device':'Manual')+'</span></div><h2>Start with a single report.</h2><p>Check the feeds → read policy releases → compare '+(cfg.watch.join(', ')||'no markets')+(cfg.wealth?' → check Wealth':'')+(cfg.todos?' → find reminders':'')+' → review exceptions.</p><div class="buttons">'+btn('runBrief','Run briefing','primary','layers')+btn('settingsBrief','Customize','','sliders-horizontal')+(recent?btn('show/'+recent.id,'Last report ↗'):'')+'</div></div>'
}
function configureBriefing(){
 const cfg=dailyOptions();
 const flag=(key,label)=>'<label class="check"><input type="checkbox" id="'+key+'" '+(cfg[key]?'checked':'')+'>'+label+'</label>';
 modal('Owner briefing','<form class="stack" id="dailyPrefs"><b>Price watch</b><div class="buttons">'+symbols.map(t=>'<label class="check ticker"><input type="checkbox" name="watch" value="'+t+'" '+(cfg.watch.includes(t)?'checked':'')+'>'+t+'</label>').join('')+'</div>'+flag('wealth','Include balances and debt deadlines from this device')+flag('todos','Include TODO and unchecked items from saved notes')+flag('auto','Run once a day while this workspace is open')+'<small>Public feeds and selected tickers are requested online. Private checks use local data only. The result stays in your browser history. Daily runs start after 07:00 WIB, including when you next open this page. No email is sent.</small><button class="btn primary">Save briefing</button></form>');
 $('dailyPrefs').onsubmit=e=>{e.preventDefault();store.brief={watch:new FormData(e.target).getAll('watch'),wealth:$('wealth').checked,todos:$('todos').checked,auto:$('auto').checked};if(save()){close();page();notice('Briefing settings saved.');scheduleBrief()}}
}
let building=false;
async function ownerBrief(manual){
 if(busy||building)return manual?notice('Let the current job finish first.'):null;
 building=true;updateQueue();
 const r={time:Date.now(),id:uid(),q:'Prepare my daily briefing.',kind:'brief',label:'Owner briefing',model:'Local tools',steps:[],sources:[],answer:''};
 if(manual){busy=true;draft='';kind='';trace=r.steps;close();history.replaceState(null,'','#chat');page()}
 function add(who,text){r.steps.push({who,text});if(manual&&$('progress'))$('progress').innerHTML=details(r.steps)}
 try{
  add('VIEL · Dispatch','Gather public evidence and run the approved local checks.');
  Object.assign(r,await briefing({cfg:dailyOptions(),notes:store.notes,proposal:store.queue,api,daily,add}));
  add('VIEL · Delivery','Report ready. No messages or orders were sent.');
  store.lastBrief=dateKey()
 }catch(e){r.answer='Could not finish this briefing. Check the connection and try again.';r.failed=true}
 finally{
  if(!manual){try{if(JSON.parse(localStorage.getItem(key)||'{}').lastBrief===dateKey())building=false}catch{}}
  if(building){store.runs.unshift(r);store.runs=store.runs.slice(0,50);save()}
  building=false;
  if(manual){busy=false;thread=[...thread.slice(-9),r];if(current==='chat'){chat();document.querySelector('.report:last-child')?.scrollIntoView({block:'start'})}}
  else if(current==='daily'||current==='jobs')page();
  notice(r.failed?'Briefing incomplete.':'Briefing saved in Memory.')
 }
}
function scheduleBrief(){
 if(document.hidden||busy||building||$('sheet').open)return;
 updateQueue();
 if(dailyOptions().auto&&store.lastBrief!==dateKey()&&new Date(Date.now()+25200000).getUTCHours()>=7)ownerBrief(false)
}

function workflows(){
 return intro('Reusable procedures','Workflows <em>that hand off.</em>','Choose a job, adjust the prompt and send it to VIEL. Daily public sources refresh separately. Choose whether to include private checks on this device.')+
 briefingCard()+tiles(true)+'<div class="top" style="margin:32px 0 14px"><h2>My routines</h2><div class="buttons">'+btn('routine','Save a routine','primary','plus')+btn('n8n','Export n8n workflow','','download')+'</div></div><div class="stack">'+(store.flows.map(x=>'<div class="top panel"><div><b>'+esc(x.name)+'</b><div class="muted">'+esc(job(x.kind)?.[4]||'VIEL')+'</div></div><div class="buttons">'+btn('routineRun/'+x.id,'Open')+btn('delFlow/'+x.id,'Delete','danger')+'</div></div>').join('')||'<div class="panel note">Save a prompt with its route here. Use the n8n export to fetch public macro data and format it in your own instance.</div>')+'</div>'
}
function memory(){
 return intro('On this device','Project <em>memory.</em>','Store decisions and reports. Search private notes without sending them to a hosted model. Reports expire from this list after 50 runs. Saved notes stay until deleted.')+
 '<div class="grid"><div><div class="top"><h2>Notes · '+store.notes.length+'</h2>'+btn('importNote','Import Markdown','','file-up')+'</div><form class="stack panel" style="margin:17px 0" id="remember"><textarea id="memo" rows="3" placeholder="Add a decision or preference…" aria-label="Add a note" required maxlength="12000"></textarea><div class="buttons"><button class="btn primary">Save note</button>'+btn('vault','Save to Obsidian folder')+'</div></form><div class="stack">'+store.notes.map(n=>'<article class="panel"><small>'+stamp(n.at)+'</small><p class="pre">'+esc(n.text.slice(0,240))+'</p><div class="buttons">'+btn('openNote/'+n.id,'Read')+btn('delNote/'+n.id,'Delete','danger')+'</div></article>').join('')+'</div></div><div><h2>Run history</h2><div class="stack" style="margin-top:17px">'+(store.runs.map(r=>'<button data-do="show/'+r.id+'" class="panel" style="text-align:left"><div class="top"><b>'+esc(r.label)+'</b><small>'+stamp(r.time)+'</small></div><p>'+esc(r.q.slice(0,130))+'</p><small>'+esc(r.model)+' · '+r.steps.length+' handoffs ↗</small></button>').join('')||'<p class="muted">Your first completed task will appear here.</p>')+'</div></div></div>'
}
async function feed(view){
 const board=await daily();if(current!=='daily'||revision!==view)return;
 $('dailyBoard').innerHTML='<div class="panel"><div class="top"><h2>Latest releases</h2><span class="badge">'+esc(board.day)+' WIB</span></div>'+sources(board.news.map(n=>({url:n.url,name:n.source+' · '+n.title+' — '+n.date.slice(0,16)})))+'<div class="buttons">'+btn('macro','Prepare a briefing','primary')+'</div></div><div class="stack" style="align-content:start"><div class="panel"><h2>Source health</h2><p class="note">Last public check · '+stamp(board.time)+'</p>'+board.health.map(h=>'<div class="top"><b>'+esc(h.name)+'</b><span class="badge '+(h.ok?'':'warn')+'">'+(h.ok?'Available':'Check')+'</span></div>').join('')+'</div><div class="panel"><h3>Private checks</h3><p>MAT can read '+store.notes.length+' saved notes and '+store.runs.length+' reports. '+(store.queue?'One proposal needs review.':'No proposal pending.')+'</p><div class="buttons"><a class="btn" href="#team">Review team</a>'+btn('health','Run checks')+'</div></div></div>'
}
const shortLinks=[['TradingView','https://www.tradingview.com/chart/?symbol=BINANCE%3ABTCUSDT'],['Arkham','https://intel.arkm.com/'],['CoinGlass','https://www.coinglass.com/'],['Supabase','https://supabase.com/dashboard'],['Vercel','https://vercel.com/dashboard'],['Figma','https://www.figma.com/files/'],['ChatGPT','https://chatgpt.com/']];
function connections(){
 return intro('Boundaries & access','Your <em>connections.</em>','See which tools run here, which require local files, and which open another service. Your private accounts are never shared with visitors.')+
 '<div class="grid">'+[
 ['Alberth ERP','Local CSV','Use your Penjualan export to review overdue invoices, duplicates and the paid balance. Customer names stay out of reports.',btn('salesAudit','Audit invoices')+link(salesURL,'Open ERP')],
 ['Public data','Built in','Binance daily candles with a Coinbase fallback. Official Fed, ECB and BIS releases include dates and links. '+(modelName(channel)+' selected in this tab.'),btn('model','Choose model')+btn('market','Market scan')],
 ['Web reader','Read only','Extract evidence from public HTTPS pages on supported domains. The reader does not execute scripts, access accounts or click links.',btn('reader','Open reader')+btn('domains','View sources')],
 ['Laptop & Obsidian','Selected files','Choose a Markdown note, text file or email. Export notes to a folder in your vault. VIEL can only write the new file you approve.',btn('upload','Read a file')+btn('vault','Write notes')],
 ['Email','Read & draft','Use an .eml file or read recent subject lines from a dedicated IMAP inbox on your laptop. No mailbox is provisioned here. Drafts open in your mail app and wait for you to send them.',btn('compose','New draft')+btn('upload','Import')+btn('bridge','IMAP setup')],
 ['MCP & n8n','Public tools','Use the read-only MCP URL to request daily news and market observations from a compatible client. The n8n file includes manual and 07:15 WIB triggers. The scheduled run starts only when you activate it in n8n.',btn('mcp','MCP endpoint')+btn('n8n','Workflow JSON')],
 ['Laptop companion','Local setup','Run a separate browser for public research, read IMAP subject lines, check Vercel, Figma or Supabase projects and export funding history with existing CoinGlass access. Credentials stay on your machine.',btn('bridge','Local setup')],['Devilth GPT','Setup required','In the GPT editor add a read-only Action. Import this schema, choose no authentication and test a public ticker. It cannot access private memory or submit orders.','<a class="btn" download href="./devilth-actions.json">Action schema ↓</a>'+link('https://chatgpt.com/gpts/mine','My GPTs')],
 ['External workspaces','Open links','Open your own dashboard or GPT separately. Links do not grant access to its data.',shortLinks.map(x=>link(x[1],x[0])).join('')]
 ].map(([a,b,c,d])=>'<div class="panel"><div class="top"><h3>'+a+'</h3><span class="badge">'+b+'</span></div><p>'+c+'</p><div class="buttons">'+d+'</div></div>').join('')+'</div>'
}
function page(){
 updateQueue();current=location.hash.slice(1);if(!screens.some(s=>s[0]===current))current='chat';
 $('nav').innerHTML=screens.map(([id,title,icon])=>'<a href="#'+id+'" '+(current===id?'aria-current="page" class="active"':'')+'>'+ic(icon)+title+'</a>').join('');
 const view=++revision;
 $('main').className='';if(current==='chat')chat();else if(current==='daily'){
 $('main').innerHTML=intro('Daily briefing','Policy <em>watch.</em>','The server checks public feeds and market data daily around 07:00 WIB. Private memory and role proposals refresh when you open VIEL.')+briefingCard()+'<div class="grid" id="dailyBoard" aria-live="polite"><div class="panel">Checking available data…</div></div>';
 feed(view).catch(e=>{if($('dailyBoard'))$('dailyBoard').innerHTML='<div class="panel">'+esc(e.message)+'<div class="buttons">'+btn('reload','Retry')+'</div></div>'})
 }else $('main').innerHTML=({team,jobs:workflows,memory,links:connections})[current]();
 if($('remember'))$('remember').onsubmit=e=>{e.preventDefault();if($('memo').value.trim()){remember($('memo').value.trim());page()}};
 requestAnimationFrame(()=>$('main').classList.add('enter'));window.scrollTo({top:0,behavior:'instant'})
}
function remember(text){if(store.notes.length>=100)return notice('Export and remove a note before saving another.');store.notes.unshift({text:text.slice(0,20000),at:Date.now(),id:uid()});if(save())notice('Saved in Memory')}
function markdown(r){return '# '+r.label+'\n\n'+stamp(r.time)+' · '+r.model+'\n\n## Request\n\n'+r.q+'\n\n## Result\n\n'+r.answer+'\n\n'+(r.warning||'')+'\n\n## Handoffs\n\n'+r.steps.map(x=>'### '+x.who+'\n\n'+x.text).join('\n\n')+'\n\n'+r.sources.map(x=>x.name+' — '+x.url).join('\n')}
function notebook(){return '# VIEL · '+dateKey()+'\n\n'+store.notes.map(x=>'## '+stamp(x.at)+'\n\n'+x.text).join('\n\n')}
async function vault(){
 if(!store.notes.length)return notice('Save a note in Memory first.');
 const name='VIEL-'+dateKey()+'-'+uid().slice(0,6)+'.md';
 if(!window.showDirectoryPicker){download(name,notebook());return notice('Move the downloaded Markdown file into your vault.')}
 try{const dir=await showDirectoryPicker({mode:'readwrite'});if(!confirm('Save '+name+' in '+dir.name+'?'))return;
 const file=await dir.getFileHandle(name,{create:true});if((await file.getFile()).size)throw Error();
 const stream=await file.createWritable();await stream.write(notebook());await stream.close();notice('Saved '+name)}
 catch(e){if(e.name!=='AbortError'){download(name,notebook());notice('Folder unavailable. Downloaded a Markdown copy.')}}
}
function n8n(){
 const name='VIEL daily public briefing';
 download('VIEL-briefing.json',JSON.stringify({name,active:false,settings:{executionOrder:'v1',timezone:'Asia/Jakarta'},nodes:[
 {name:'Morning schedule',type:'n8n-nodes-base.scheduleTrigger',typeVersion:1.2,position:[0,200],parameters:{rule:{interval:[{field:'days',daysInterval:1,triggerAtHour:7,triggerAtMinute:15}]}}},
 {name:'Run briefing',type:'n8n-nodes-base.manualTrigger',typeVersion:1,position:[0,0],parameters:{}},
 {name:'Read releases',type:'n8n-nodes-base.httpRequest',typeVersion:4.2,position:[250,0],parameters:{url:location.origin+'/api/viel?action=brief',options:{}}},
 {name:'Format daily report',type:'n8n-nodes-base.code',typeVersion:2,position:[500,0],parameters:{jsCode:"const d = $input.first().json; return [{json:{day:d.day, report:d.news.map(n=>n.source+' - '+n.title+' '+n.url).join('\\n'), health:d.health}}];"}}
 ],connections:{'Morning schedule':{main:[[{node:'Read releases',type:'main',index:0}]]},'Run briefing':{main:[[{node:'Read releases',type:'main',index:0}]]},'Read releases':{main:[[{node:'Format daily report',type:'main',index:0}]]}}},null,2),'application/json')
}
const options=()=>jobs.map(j=>'<option value="'+j[0]+'">'+j[1]+'</option>').join('')+'<option value="ask">General AI</option>';
document.addEventListener('click',async e=>{
 const jobEl=e.target.closest('[data-job]');if(jobEl){close();return prepare(jobEl.dataset.job)}
 const el=e.target.closest('[data-do]');if(!el)return;
 const [a,id]=el.dataset.do.split('/'),r=store.runs.find(x=>x.id===id)||thread.find(x=>x.id===id),n=store.notes.find(x=>x.id===id);
 if(a==='choose')modal('Select a workflow','<button class="btn" data-do="auto">Automatic routing</button>'+jobs.map(x=>'<button class="btn" data-job="'+x[0]+'">'+ic(x[2])+x[1]+'</button>').join(''));
 if(a==='auto'){kind='';close();chat()}
 if(a==='new'&&!busy){thread=[];draft='';kind='';contextId=sourceFile='';chat()}
 if(a==='detach'){contextId=sourceFile=kind='';draft='';chat()}
 if(a==='local'&&!busy){unload();channel='local';mode();close()}
 if(a==='model')modelDialog();
 if(a==='upload')upload();
 if(a==='ledger')auditForm();
 if(a==='salesAudit')auditForm(true);
 if(a==='example'){
  $('csv').value='';$('input').value=$('format').value==='erp'?salesExample:samples;if($('format').value!=='erp'){$('opening').value=50000;$('counted').value=250000;}
  $('check').textContent='Example data only. Review or change the entries before running.'
 }
 if(a==='audit'){
  if(busy||building)return notice('Let the current task finish first.');
  const csv=$('input').value,erp=$('format').value==='erp';
  if(!erp&&isSales(csv))return $('check').textContent='Select Alberth ERP · Penjualan to review this file.';
  try{
   if(erp)auditData={erp:checkSales(csv),example:csv===salesExample};
   else{
    const data={csv,open:Number($('opening').value),end:$('counted').value===''?null:Number($('counted').value)};
    ledger(data.csv,data.open,data.end);auditData=data
   }
  }catch(err){$('check').textContent=err.message;return}
  contextId=sourceFile='';close();$('content').replaceChildren();if(current!=='chat'){history.replaceState(null,'','#chat');page()}
  start(erp?'Review my Penjualan export for overdue and repeated invoices.':'Reconcile this IDR ledger and find duplicate references.','audit')
 }
 if(a==='note'&&r)remember(markdown(r));
 if(a==='export'&&r)download('VIEL-'+r.kind+'-'+dateKey()+'.md',markdown(r));
 if(a==='again'&&r){if(r.kind==='brief')return ownerBrief(true);prepare(r.kind,r.q)}
 if(a==='mail'&&r){let [s,...rest]=r.answer.split('\n');location.href='mailto:?subject='+encodeURIComponent(s)+'&body='+encodeURIComponent(rest.join('\n').trim())}
 if(a==='show'&&r&&!busy){thread=[r];location.hash='chat'}
 if(a==='approve'&&store.queue){const p=store.queue;if(!confirm('Activate '+p.name+' for '+(job(p.kind)?.[1]||'general AI')+'? This adds a review rule only.'))return;store.active.push(p);store.queue=null;save();page()}
 if(a==='reject'&&store.queue){store.declined.push(store.queue.name);store.queue=null;save();page()}
 if(a==='retire'){store.active=store.active.filter(x=>x.name!==id);save();page()}
 if(a==='custom'||a==='routine'){
 const custom=a==='custom';
 if(custom&&store.queue)return notice('Approve or decline the open proposal first.');
 modal(custom?'New role proposal':'New routine','<form class="stack" id="make"><label>Name<input id="title" required maxlength="36"></label><label>Route<select id="role">'+options()+'</select></label><label>'+(custom?'Public review instructions. Do not include private data.':'Message for VIEL')+'<textarea id="jobRule" required maxlength="420" rows="4"></textarea></label><button class="btn primary">'+(custom?'Send for my approval':'Save routine')+'</button><small id="err"></small></form>');
 $('make').onsubmit=e=>{e.preventDefault();const name=$('title').value.trim(),rule=$('jobRule').value.trim(),kind=$('role').value;if(!name||!rule||name.includes('/')||custom&&[...store.active.map(x=>x.name),...teams.flatMap(t=>t[1].map(u=>u[0])),'VIEL'].some(x=>x.toLowerCase()===name.toLowerCase()))return $('err').textContent='Choose a unique name without a slash and describe the task.';
 if(custom)store.queue={name,title:'Custom specialist',kind,rule,date:dateKey(),reason:'Owner proposal. This instruction can be shared with the model in online mode.'};
 else store.flows.push({name,kind,rule,id:uid()});save();close();page()}
 }
 if(a==='routineRun'){const f=store.flows.find(t=>t.id===id);if(f)prepare(f.kind,f.rule)}
 if(a==='delFlow'){store.flows=store.flows.filter(x=>x.id!==id);save();page()}
 if(a==='importNote'){modal('Import a note','<input type="file" id="import" accept=".md,.txt"><small>Import up to 20,000 characters from the selected file.</small>');$('import').onchange=async e=>{const f=e.target.files[0];if(!f||f.size>90000)return;remember(await f.text());close();page()}}
 if(a==='delNote'&&confirm('Delete this saved note?')){store.notes=store.notes.filter(x=>x.id!==id);save();page()}
 if(a==='openNote'&&n){modal('Memory','<div class="pre">'+esc(n.text)+'</div>'+btn('md/'+id,'Download Markdown'))}
 if(a==='md'&&n)download('VIEL-note.md',n.text);
 if(a==='vault')await vault();
 if(a==='backup')download('VIEL-personal.json',JSON.stringify(store,null,2),'application/json');
 if(a==='purge'&&!busy&&confirm('Clear VIEL notes, approvals, reports and routines in this browser?')){localStorage.removeItem(key);location.reload()}
 if(a==='removeRuns'&&!busy&&confirm('Clear all saved run summaries?')){store.runs=[];thread=[];save();close();page()}
 if(a==='reload')page();
 if(a==='runBrief')return ownerBrief(true);
 if(a==='settingsBrief')return configureBriefing();
 if(a==='n8n')n8n();
 if(a==='mcp'){modal('Read-only MCP server','<p>Add this Streamable HTTP URL in a compatible MCP client.</p><input readonly aria-label="MCP endpoint" value="'+esc(location.origin+'/api/viel?action=mcp')+'"><p class="note">Two public tools provide a macro briefing and daily market data. This endpoint has no access to your notes, balances, accounts or inbox. Your GPT client may require its own setup.</p>')}
 if(a==='bridge')modal('Laptop companion','<p>Use Node.js 20 or later. Save the script in a private folder, such as an Obsidian vault. Run <b>node viel-connect.mjs</b> first for all options. Each command writes one new Markdown report in the current folder.</p><a class="btn primary" download href="./viel-connect.mjs">Download local utility ↓</a><details open><summary>Public reports</summary><p>No key required. Run <b>node viel-connect.mjs briefing</b>. For isolated browser reading, install Playwright with <b>npm install playwright</b> and <b>npx playwright install chromium</b>. Then run <b>node viel-connect.mjs browser https://www.federalreserve.gov/monetarypolicy.htm</b>. Only supported public pages can be opened.</p></details><details><summary>Dedicated email</summary><p>Use a mailbox you control. Install <b>npm install imapflow</b>. Set VIEL_MAIL_USER, VIEL_IMAP_HOST and VIEL_MAIL_OAUTH or VIEL_MAIL_APP_PASSWORD in your local environment. Optionally set VIEL_FOLDER. Run <b>node viel-connect.mjs inbox</b>. The report contains up to 25 senders, dates and subjects. No message bodies, attachments, sending or flag changes.</p></details><details><summary>Developer and market accounts</summary><p>Choose a read-only token and a project. The help command lists environment variables for each service. Run <b>node viel-connect.mjs vercel</b>, <b>figma</b>, <b>supabase</b> or <b>coinglass BTC</b> with existing access. Keep secrets off the website. No subscriptions are created.</p></details><small>Review the file. Open Memory to import the Markdown you choose. Treat external text as untrusted.</small>');
 if(a==='domains'){modal('Supported sources','<p>Public pages with no query parameters. Paywalls, interactive pages, redirects and signed-in content may be unavailable.</p><div class="note" id="domains">Checking sources…</div>');try{$('domains').textContent=(await daily()).services.join(' · ')}catch{}}
 if(['health','market','macro'].includes(a))prepare(a);
 if(a==='reader')prepare('read');if(a==='compose')prepare('mail')
});
window.addEventListener('hashchange',page);window.addEventListener('unhandledrejection',()=>notice('This action could not finish. Check the connection and storage.'));
mode();page();
addEventListener('storage',e=>{if(e.key===key&&e.newValue&&!busy&&!building){try{store=JSON.parse(e.newValue);if(!$('sheet').open&&['daily','jobs','team'].includes(current))page()}catch{}}});
document.addEventListener('visibilitychange',scheduleBrief);setInterval(scheduleBrief,60000);
const requested=new URLSearchParams(location.search).get('task');
if(current==='chat'&&requested==='erp'){history.replaceState(null,'',location.pathname+'#chat');auditForm(true)}
else if(current==='chat'&&job(requested)){history.replaceState(null,'',location.pathname+'#chat');prepare(requested)}
scheduleBrief();
