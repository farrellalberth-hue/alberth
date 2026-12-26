const $=s=>document.getElementById(s),esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),today=()=>new Date(Date.now()-60000*new Date().getTimezoneOffset()).toISOString().slice(0,10),rand=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
document.querySelectorAll('[data-ic]').forEach(el=>el.insertAdjacentHTML('afterbegin',ic(el.dataset.ic)));
let timer;function toast(t){clearTimeout(timer);$('toast').textContent=t;$('toast').hidden=false;timer=setTimeout(()=>$('toast').hidden=true,5000)}
function download(name,text,type='text/plain'){const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([text],{type}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function exportCSV(name,rows){download(name,'\ufeff'+rows.map(row=>row.map(x=>'"'+String(x??'').replace(/^(\s*[=+@-])/, "'$1").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')}
async function copyText(text){try{await navigator.clipboard.writeText(text);toast('Copied')}catch{prompt('Copy this text',text)}}
function modal(title,content){$('dialogTitle').textContent=title;$('panel').innerHTML=content;if(!$('dialog').open)$('dialog').showModal()}
$('dismiss').onclick=()=>$('dialog').close();
document.addEventListener('click',e=>{const b=e.target.closest('[data-close]');if(b)$('dialog').close()});
const vault=(app)=>{
 const open=new Promise((yes,no)=>{const req=indexedDB.open('af-'+app+'-v1',1);req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'id'});req.onsuccess=()=>yes(req.result);req.onerror=()=>no(req.error)});
 async function run(f){const db=await open;return new Promise((ok,err)=>{const tx=db.transaction('items','readwrite'),p=f(tx.objectStore('items'));tx.oncomplete=()=>ok(p?.result);tx.onabort=()=>err(tx.error);tx.onerror=()=>err(tx.error)})}
 return {all:()=>run(s=>s.getAll()),put:a=>run(s=>{for(let r of a)s.put(r)}),remove:v=>run(s=>s.delete(v)),clear:()=>run(s=>s.clear())}
};
function relay(app){
 const base='https://alberth-intake-bridge.farrellalberth.workers.dev/',k='af-connect-'+app;
 const secret=()=>{let v=localStorage.getItem(k);if(!v){v=rand();localStorage.setItem(k,v)}return v};
 let busy=false;
 async function api(action,obj={}){
  let r;try{r=await fetch(base+action,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret()},body:JSON.stringify(obj),signal:AbortSignal.timeout(24000)})}catch{throw Error('Could not reach the connector. Check your connection.')}
  if(!r.ok)throw Error(r.status===422?'Provider did not confirm. Check permissions, recipient, messaging window and credentials before retrying.':'Request declined. Review connection settings.');return r.json()
 }
 async function sync(receive,manual){
  if(!localStorage.getItem(k+'on')){if(manual)toast('Set up an intake channel first.');return}
  if(busy)return;
  busy=true;let received=0;
  try{for(let i=0;i<50;i++){const {items}=await api('pull');if(!items.length)break;await receive(items);received+=items.length;await api('ack',{ids:items.map(x=>x.event)});if(items.length<25)break}
   if(received||manual)toast(received?received+' inbound records processed.':'No new records.')
  }catch(e){if(manual)toast(e.message)}finally{busy=false}
 }
 // Use an isolated, throwaway mailbox. Never pull from the operator's real inbox.
 async function probe(){
  const space=rand(),secret=rand(),id=rand();
  const send=async(path,body,token=space)=>{
    const r=await fetch(base+path,{method:'POST',redirect:'error',credentials:'omit',cache:'no-store',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
    if(!r.ok)throw Error('The connector could not complete the test.');
    return r.json()
  };
  let created=false;
  try{
   const config=await send('setup',{channel:'Applications',secret});
   created=true;
   const endpoint=new URL(config.url);
   if(endpoint.origin!==new URL(base).origin||!/^\/in\/[0-9a-f]{64}\/Applications$/.test(endpoint.pathname))throw Error('Unexpected connector URL.');
   await send(endpoint.pathname.slice(1),{name:'Connection check',text:id,id,source:'Diagnostic'},secret);
   const {items}=await send('pull',{});
   if(items?.length!==1||items[0].text!==id||items[0].id!==id)throw Error('The test record was not received.');
   await send('ack',{ids:[items[0].event]});
   if((await send('pull',{})).items?.length!==0)throw Error('Delivery acknowledgement failed.');
  }finally{if(created)await send('revoke',{})}
 }
 function diagnostic(){
  const container=document.createElement('div');
  container.className='stack';
  container.innerHTML='<div class="bar"><b>Intake connector</b><button type="button" class="quiet">Test connection</button></div><small role="status">Check delivery with a temporary record. No account, messages or personal data required.</small>';
  const button=container.querySelector('button'),status=container.querySelector('small');
  button.onclick=async()=>{
   button.disabled=true;status.textContent='Checking delivery in a separate test inbox…';
   try{
    await probe();
    status.textContent='Connector working. The test record arrived and was cleared. '+(app==='hr'?'Test your Google script separately with a labeled CV.':'Verify each channel separately with a new incoming message.');
   }catch{
    status.textContent='Could not verify delivery. Check your connection and try again. '+(app==='hr'?'You can still import files directly.':'You can still log conversations manually.');
   }finally{button.disabled=false}
  };
  $('panel').firstElementChild.prepend(container)
 }
 return {api,sync,diagnostic,on:()=>!!localStorage.getItem(k+'on'),setup:async cfg=>{const r=await api('setup',cfg);localStorage.setItem(k+'on','1');return r.url},remove:async()=>{if(confirm('Disable these webhooks and erase pending deliveries? Saved records on this device will stay.')){await api('revoke');localStorage.removeItem(k+'on');localStorage.removeItem(k);$('dialog').close();toast('Intake disabled.')}}}
}
window.addEventListener('unhandledrejection',e=>{toast(e.reason?.name==='QuotaExceededError'?'Device storage is full. Export your records before continuing.':e.reason?.message||'Action failed. Check your browser storage.')})
