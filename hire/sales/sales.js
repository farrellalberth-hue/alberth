(()=>{const $=id=>document.getElementById(id),clean=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');let timer;
function notify(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',5200)}
function display(el,html){el.innerHTML=html;if(matchMedia('(prefers-reduced-motion:no-preference)').matches)el.animate([{opacity:.58,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:325,easing:'ease-out'})}
function download(text,name,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1800)}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('Copied')}catch{notify('Clipboard unavailable. Select the text to copy it.')}}

const rules=[
 ['Do not contact',/unsubscribe|stop (?:messaging|contacting)|do not (?:call|contact|email)|jangan (?:hubungi|kontak)|tidak berminat|not interested/i,'Respect this request and stop outreach.'],
 ['Budget',/budget|mahal|anggaran|expensive|price|pricing|biaya|harga|discount|diskon/i,'Would it help to compare the essential scope and an expanded option, with the price of each?'],
 ['Timing',/today|tomorrow|week|deadline|bulan|hari ini|minggu|besok|by (monday|friday)|end of/i,'Which date do you need the first deliverable by?'],
 ['Approval',/approve|approval|direktur|boss|manager|atasan|stakeholder|procurement/i,'Who else needs to review the details before we move ahead?'],
 ['Next step',/proposal|demo|quotation|penawaran|meeting|call|invoice|buy|order|purchase|pesan|beli|jadwal/i,'What would you like me to include in the next step?']
];
function inspect(text){
 const sentences=text.split(/[\n.?!]+/).map(t=>t.trim()).filter(Boolean);
 return rules.map(([name,rx,question])=>({name,question,line:sentences.find(t=>rx.test(t))})).filter(t=>t.line)
}
let leads=[],key='af-sales-local-v1',stages=['New','Qualified','Proposal','Won','Lost','Do not contact'];
try{const s=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(s))leads=s.filter(l=>typeof l?.name==='string'&&stages.includes(l.stage))}catch{}
function persist(next){try{localStorage.setItem(key,JSON.stringify(next));leads=next;render();return true}catch{notify('Storage blocked or full. No changes saved.');return false}}
function render(){
 const q=$('find').value.toLowerCase(),today=new Date(),day=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
 $('stats').textContent=leads.length+' leads · '+leads.filter(l=>l.date&&l.date<=day&&stages.indexOf(l.stage)<3).length+' follow-ups due';
 $('pipeline').innerHTML=leads.length?'<table><thead><tr><th>Lead</th><th>Stage</th><th>Next contact</th><th>Draft</th><th></th></tr></thead><tbody>'+leads.map((l,i)=>(l.name+' '+l.stage).toLowerCase().includes(q)?'<tr><td class="wrap">'+clean(l.name)+'<br><small>'+clean(l.signals)+'</small></td><td><select style="min-width:155px" aria-label="Stage" data-stage="'+i+'">'+stages.map(s=>'<option '+(s===l.stage?'selected':'')+'>'+s+'</option>').join('')+'</select></td><td><input aria-label="Follow-up date" type="date" data-date="'+i+'" value="'+clean(l.date)+'" '+(l.stage===stages[5]?'disabled':'')+'></td><td class="wrap">'+(l.stage===stages[5]?'No contact':'<details><summary>Read draft</summary>'+clean(l.reply)+'</details>')+'</td><td><button data-remove="'+i+'">Remove</button></td></tr>':'').join('')+'</tbody></table>':'<p class="small space">No saved leads yet.</p>'
}
$('pipeline').onchange=e=>{let el=e.target,i=+(el.dataset.stage??el.dataset.date);if(!leads[i])return;let next=structuredClone(leads);if(el.dataset.stage!==undefined){next[i].stage=el.value;if(el.value===stages[5])next[i].date=''}else next[i].date=el.value;if(!persist(next))render()};
$('pipeline').onclick=e=>{if(e.target.dataset.remove!==undefined&&confirm('Remove this local lead?'))persist(leads.filter((_,i)=>i!==+e.target.dataset.remove))};
$('sample').onclick=()=>{$('name').value='Linden Studio';$('text').value='Can you send a proposal this week? The price is above our budget. We need approval from a manager.';$('analyze').requestSubmit()};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>50000)return notify('Choose a .txt file under 50 KB.');$('text').value=await f.text();$('text').dispatchEvent(new Event('input'))};
for(const i of ['text','name'])$(i).oninput=()=>{$('insight').innerHTML='<h2>Ready for review</h2><p>Analyze the updated conversation to see matching phrases.</p>'};
$('analyze').onsubmit=e=>{
 e.preventDefault();const name=$('name').value.trim(),t=$('text').value.trim();if(!t||!name)return notify('Enter a name and message.');
 const matches=inspect(t),block=matches[0]?.name==='Do not contact',id=/harga|biaya|kami|saya|minggu|jadwal|mahal|kapan|bisa/i.test(t);
 const reply=block?'':id?'Halo '+name+', terima kasih sudah berbagi kebutuhan. '+(matches.some(v=>v.name==='Budget')?'Boleh saya kirim perbandingan biaya untuk dua pilihan lingkup kerja?':'Kapan waktu yang tepat untuk membahas langkah selanjutnya?'):'Hi '+name+', thanks for sharing this. '+(matches[0]?.question||'What outcome matters most for this project?');
 display($('insight'),'<div class="row"><h2>Evidence</h2><span class="pill">'+matches.length+' signals</span></div>'+(matches.map(a=>'<div><h3>'+a.name+'</h3><p>“'+clean(a.line.slice(0,420))+'”</p></div>').join('')||'<p>No direct matches. Review the conversation manually.</p>')+(block?'<p>Possible opt-out. No draft generated. Stop outreach and check the original message.</p>':'<label>Proposed reply<textarea id="reply" rows="4" maxlength="4000">'+clean(reply)+'</textarea></label><label>Follow-up date<input type="date" id="due"></label>')+'<div class="buttons"><button class="primary" id="add">Save lead</button>'+(block?'':'<button id="copy">Copy draft</button>')+'</div>');
 if(!block)$('copy').onclick=()=>copy($('reply').value);
 $('add').onclick=()=>{if(persist([{name,stage:block?stages[5]:stages[0],date:$('due')?.value||'',reply:$('reply')?.value||'',signals:matches.map(a=>a.name).join(', ')},...leads])){$('add').disabled=true;notify('Lead saved on this device.')}};
 if(innerWidth<860)$('insight').scrollIntoView({block:'start'})
};
$('purge').onclick=()=>{if(leads.length&&confirm('Remove all saved leads from this device?'))persist([])};
$('find').oninput=render;$('export').onclick=()=>download(JSON.stringify(leads,null,2),'leads.json','application/json');render()
})();