const db=vault('conversations'),pipe=relay('sales'),channels=['WhatsApp','Telegram','Instagram','TikTok','Other'],providers=['OpenAI','Anthropic'],states=['New','Qualified','Proposal','Won','Lost','Do not contact'],keys={};
const opt=(list,v)=>list.map(q=>'<option '+(q===v?'selected':'')+'>'+q+'</option>').join(''),active=x=>states.indexOf(x.stage)<3,contact=(ch,peer)=>Array.from(new TextEncoder().encode(ch+'-'+peer)).map(v=>v.toString(16).padStart(2,'0')).join(''),ava=n=>'<span class="ava">'+esc(n.slice(0,2).toUpperCase())+'</span>';
let list=[],focus='',filter='all',ai='Local',facts='',drafts={};
const last=x=>x.log.filter(m=>!m.out).at(-1);
function signals(x){
 const t=last(x)?.text||'',id=/\b(ya|kak|saya|beli|bisa|berapa|kapan|ini|mau|harga|pesan|besok|pak|ada)\b/i.test(t),stop=/\b(stop|unsubscribe|jangan hubungi|jangan kirim|berhenti|do not contact|no more messages)\b/i.test(t);
 const tests=[['Order','beli|invoice|order|bayar|purchase|checkout|pesan|ready to buy|transfer'],['Timing','besok|hari ini|kapan|deadline|tomorrow|today|kirim|delivery'],['Budget','harga|cost|price|price list|budget|ongkir|diskon|discount']];
 const tags=tests.filter(([l,s])=>new RegExp('\\b('+s+')\\b','i').test(t)).map(a=>a[0]);
 const declines=/\b(not interested|not ready|i don.t want|don't need|do not want|cancel|tidak jadi|gak jadi|nggak jadi|batal|tidak tertarik|ga jadi)\b/i.test(t);
 const label=stop?'Stop request':declines?'Order on hold':tags.length?tags.join(' + '):'Needs context';
 const informal=/kak|bro|hey|hai|gak|dong|please|hi\b/i.test(t);let reply=tags.includes('Order')?(id?'Boleh konfirmasi jumlah dan alamat tujuannya? Saya cek ketersediaan dan totalnya dulu.':'Could you confirm the quantity and destination so I can check availability and the total?'):tags.includes('Timing')?(id?'Kapan paling lambat pesanan perlu sampai dan di kota mana?':'What delivery date and city should I check?'):tags.includes('Budget')?(id?'Produk dan jumlah berapa yang mau dicek harganya?':'Which item and quantity should I quote?'):(id?'Boleh cerita lebih lanjut apa yang sedang dicari?':'Could you tell me a little more about what you need?');
 const follow=tags.includes('Order')?(id?'Apakah masih ingin melanjutkan pesanan atau ada yang perlu saya cek dulu?':'Would you like to continue with the order, or is there anything I can check first?'):tags.includes('Budget')?(id?'Apakah ada yang mau ditanyakan soal penawaran ini?':'Is there anything else you’d like to know about the quote?'):(id?'Apakah ada informasi lain yang bisa saya bantu cek?':'Is there anything else I can help you check?');
 if(declines)reply=id?'Baik, saya catat. Terima kasih sudah memberi kabar.':'Thanks for letting me know. I’ll leave it with you.';
 return {label,stop,hot:!declines&&tags.includes('Order'),declines,follow:(informal?(id?'Hai, Kak! ':'Hi! '):(id?'Halo. ':'Hello. '))+follow,reply:(informal?(id?'Hai, Kak! ':'Hi! '):(id?'Terima kasih. ':'Thank you. '))+reply}
}
async function ingest(events){
 const changed=new Map();
 for(let ev of events){
 const id=contact(ev.channel,ev.peer),existing=changed.get(id)||list.find(x=>x.id===id);
 let x=existing?{...existing,log:existing.log.slice()}:{name:ev.name||ev.peer,handle:ev.handle||'',channel:ev.channel,peer:ev.peer,id,stage:'New',log:[]};
 if(x.log.some(m=>m.id===ev.event))continue;
 x.log.push({text:ev.text,at:ev.ts,id:ev.event});x.at=ev.ts;const s=signals(x);
 if(s.stop){x.stage='Do not contact';x.due=''}
 else if(s.declines)x.due='';
 else if(s.hot&&active(x)&&!x.due)x.due=today();
 if(!x.handle&&ev.handle)x.handle=ev.handle;
 if(x.name===x.peer&&ev.name)x.name=ev.name;
 changed.set(id,x)
 }
 if(changed.size){await db.put([...changed.values()]);list=[...changed.values(),...list.filter(v=>!changed.has(v.id))];render()}
}
function render(){
 const q=$('find').value.toLowerCase(),rows=list.filter(x=>(filter!=='due'||x.due&&active(x)&&x.due<=today())&&[x.name,x.peer,x.handle,...x.log.map(m=>m.text)].join(' ').toLowerCase().includes(q)).sort((a,b)=>filter==='crm'?a.name.localeCompare(b.name):b.at-a.at);
 $('scope').textContent={all:'Customer inbox',crm:'Contacts',due:'Due today or earlier'}[filter];$('count').textContent=rows.length+(rows.length===1?' contact':' contacts');
 document.querySelector('.live').classList.toggle('online',pipe.on());$('sync').title=pipe.on()?'Sync connected sources':'Configure inbound channels first';
 $('contacts').innerHTML=rows.map(x=>'<button class="person '+(focus===x.id?'active':'')+'" data-key="'+x.id+'">'+ava(x.name)+'<span style="min-width:0"><b class="cut">'+esc(x.name)+'</b><span class="cut">'+esc(filter==='crm'?x.handle||x.peer:x.log.at(-1).text)+'</span><small>'+esc(x.channel+' · '+(filter==='crm'?x.stage:signals(x).label))+'</small></span></button>').join('')||'<div class="blank">'+ic('inbox')+'<h4>'+(list.length?'No matches':'Inbox empty')+'</h4><p>'+(list.length?'Try another view.':'Add a customer or connect an inbox.')+'</p></div>';
 let x=rows.find(x=>x.id===focus)||rows[0];focus=x?.id||'';if(x)$('contacts').querySelector('[data-key="'+x.id+'"]').classList.add('active');
 if(!x){$('chat').innerHTML='<div class="blank"><div class="orb"></div><h2>Pick up the conversation.</h2><p>Bring in a customer message. See what they asked for, prepare a reply and set a follow-up date in the same thread.</p><button class="go" id="create">'+ic('plus')+' Add conversation</button></div>';$('create').onclick=()=>newContact();$('detail').innerHTML='<h3>Sales assistant</h3><div class="stack"><div class="insight"><b>'+ic('sparkles')+' Read the latest message</b><p>Order, price and timing requests appear next to the original wording.</p></div><div class="tip"><b>Connect channels</b><p>WhatsApp Business, Telegram, Instagram and TikTok need an authorized business account or bot.</p></div><div class="tip"><b>You control replies</b><p>Review every draft. Use copy or explicitly confirm an API send. Stop requests disable outreach.</p></div></div>';return}
 const s=signals(x),stop=s.stop||x.stage==='Do not contact',src=last(x);
 $('chat').innerHTML='<div class="bar"><div class="flex">'+ava(x.name)+'<span style="min-width:0"><h3 class="cut">'+esc(x.name)+'</h3><small class="cut">'+esc(x.channel+' · '+x.peer)+'</small></span></div><button class="quiet" id="inbound">'+ic('plus')+' Log message</button></div><div id="thread">'+x.log.map(m=>'<div class="bubble wraptext '+(m.out?'mine':'')+'">'+esc(m.text)+'<small>'+(m.out?'Accepted by provider · ':'')+new Date(m.at).toLocaleString()+'</small></div>').join('')+'</div><div class="composer" id="composer">'+(stop?'<b>Do not contact</b><p>Outreach paused.</p>':'<div class="intent"><button type="button" data-intent="reply" class="current">Reply</button>'+(active(x)&&!s.declines?'<button type="button" data-intent="follow">Follow-up</button>':'')+'</div><textarea maxlength="1000" rows="3" id="reply" placeholder="Write a reply…" aria-label="Reply">'+esc(drafts[x.id])+'</textarea><div class="bar"><button id="suggest">'+ic('sparkles')+' '+(ai==='Local'?'Suggest reply':ai+' draft')+'</button><div class="tools"><button id="copy" aria-label="Copy draft">'+ic('copy')+'</button><button class="go" id="send">Review send '+ic('send')+'</button></div></div><small>'+(keys[x.channel]?'Manual approval required.':'Copy a reply or add a provider token to send.')+'</small>')+'</div>';
 $('thread').scrollTop=$('thread').scrollHeight;
 $('detail').innerHTML='<h3>Customer details</h3><form class="stack" id="details"><div class="insight"><span class="label">'+ic('sparkles')+' '+s.label+'</span><p class="wraptext">'+esc(src.text.slice(0,160))+'</p></div><label>Name<input id="fullname" required maxlength="100" value="'+esc(x.name)+'"></label><label>Phone or handle<input id="handle" maxlength="100" value="'+esc(x.handle)+'"></label><div class="grid"><label>Stage<select id="stage">'+opt(states,x.stage)+'</select></label><label>Follow-up<input type="date" id="when" value="'+esc(x.due)+'"></label></div><label>Notes<textarea id="notes" rows="2" maxlength="3000">'+esc(x.notes)+'</textarea></label><div class="bar"><button class="go">Save contact</button><button type="button" class="bad quiet" id="delete" aria-label="Delete contact">'+ic('trash-2')+'</button></div></form>';
 $('details').onsubmit=async e=>{e.preventDefault();await save({...x,name:$('fullname').value,handle:$('handle').value,notes:$('notes').value,stage:s.stop?'Do not contact':$('stage').value,due:s.stop?'':$('when').value});toast('Contact saved')};
 $('delete').onclick=async()=>{if(confirm('Delete this contact and their messages from this browser?')){await db.remove(x.id);list=list.filter(y=>x.id!==y.id);delete drafts[x.id];render()}};
 $('inbound').onclick=()=>newContact(x);if(stop)return;
 $('reply').oninput=()=>drafts[x.id]=$('reply').value;
 let follow=false;
 for(const b of document.querySelectorAll('[data-intent]'))b.onclick=()=>{
  follow=b.dataset.intent==='follow';
  for(const other of document.querySelectorAll('[data-intent]'))other.classList.toggle('current',other===b);
  $('suggest').innerHTML=ic('sparkles')+' '+(ai!=='Local'?ai+' draft':follow?'Draft follow-up':'Suggest reply');
  $('reply').placeholder=follow?'Write a follow-up…':'Write a reply…'
 };
 $('suggest').onclick=async e=>{
 const btn=e.currentTarget;btn.disabled=true;
 const previous=$('reply').value;
 if(previous.trim()&&!confirm('Replace the current draft?')){btn.disabled=false;return}
 try{let text=follow?s.follow:s.reply;if(ai!=='Local'){
 if(!confirm('Share the last six messages and business instructions with '+ai+' for this draft? Provider charges may apply.'))return;
 const r=await pipe.api('draft',{...keys[ai],channel:ai,text:(follow?'Draft a short, polite follow-up about their latest question. Do not pressure the buyer. ':'Reply directly to the latest message. ')+'Merchant facts: '+facts+'\nConversation:\n'+x.log.slice(-6).map(m=>(m.out?'Agent':'Customer')+': '+m.text.slice(0,800)).join('\n')});text=r.text}
 if(focus===x.id&&$('reply')&&$('reply').value===previous&&btn.isConnected)$('reply').value=drafts[x.id]=text
 }finally{btn.disabled=false}};
 $('copy').onclick=()=>$('reply').value?copyText($('reply').value):toast('Write a reply first');
 $('send').onclick=async e=>{
 const text=$('reply').value.trim(),cfg=keys[x.channel];if(!text)return toast('Write a reply first');
 if(!cfg)return connections(x.channel);
 if(x.channel!=='Telegram'&&Date.now()-src.at>86400000)return toast('Check the messaging window. Request a new inbound message first.');
 if(!confirm('Send via '+x.channel+' to '+x.name+' ('+x.peer+')? Check permission and any provider fees.\n\n'+text))return;
 e.currentTarget.disabled=true;
 try{await pipe.api('send',{channel:x.channel,peer:x.peer,text,...cfg,confirm:true});delete drafts[x.id];const current=list.find(v=>v.id===x.id);if(current)await save({...current,due:current.due&&current.due<=today()&&last(current).id===src.id?'':current.due,log:[...current.log,{at:Date.now(),out:true,text}],at:Date.now()});toast('Accepted by provider')}catch(err){toast(err.message);render()}
 }
}
async function save(v){await db.put([v]);list=list.map(x=>x.id===v.id?v:x);render()}
function newContact(a){
 modal(a?'Log incoming message':'New conversation','<form class="stack" id="new">'+(a?'':'<label>Customer<input id="name" required maxlength="100"></label><div class="grid"><label>Channel<select id="channel">'+opt(channels)+'</select></label><label>Number or conversation ID<input id="peer" required maxlength="100"></label></div><small>For WhatsApp use country code and digits. For Instagram use the scoped ID, Telegram the chat ID and TikTok the conversation ID. Save the handle separately.</small>')+'<label>Customer message<textarea rows="5" id="msg" required maxlength="5000"></textarea></label><button class="go">Save conversation</button></form>');
 $('new').onsubmit=async e=>{e.preventDefault();let channel=a?.channel||$('channel').value,peer=a?.peer||$('peer').value.trim(),name=a?.name||$('name').value.trim();if(channel==='WhatsApp')peer=peer.replace(/[\s()+-]/g,'');if(!name||!peer||!$('msg').value.trim())return;
 $('find').value='';filter='all';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('selected',b.id==='all'));focus=contact(channel,peer);await ingest([{event:rand(),ts:Date.now(),channel,peer,name,text:$('msg').value,handle:channel==='WhatsApp'?'+'+peer:''}]);$('dialog').close()}
}
function connections(initial='Telegram'){
 const choices=channels.slice(0,-1).concat(providers,'Local');
 modal('Connections','<div class="stack"><label>Service<select id="svc">'+opt(choices,choices.includes(initial)?initial:'Telegram')+'</select></label><div id="config"></div><small>Stored on this device. Incoming text waits in an encrypted queue for up to eight days or until this browser collects it. Access tokens and AI keys are used only in this tab and sent via the connector for the requested action. Providers may charge for use.</small><div class="bar"><button id="forget">Clear session keys</button><button id="off" class="bad">Revoke inbound webhooks</button></div></div>');
 function change(){
 const p=$('svc').value,aiService=providers.includes(p),bot=p==='Telegram',meta=['WhatsApp','Instagram'].includes(p);
 $('config').innerHTML=p==='Local'?'<button class="go" id="local">Use local suggestions</button>':'<form id="cfg" class="stack" autocomplete="off">'+(aiService?'<label>Model ID<input required id="model" value="'+(p==='OpenAI'?'gpt-4.1-mini':'claude-haiku-4-5')+'"></label><label>Merchant instructions and product details<textarea rows="3" id="facts" maxlength="950">'+esc(facts)+'</textarea></label>':bot?'':('<label>'+({'Instagram':'Instagram professional account ID','WhatsApp':'WhatsApp phone number ID','TikTok':'TikTok Business ID'})[p]+'<input id="target" maxlength="100" required value="'+esc(keys[p]?.target)+'"></label>'))+'<label>'+(aiService?'API key':bot?'Bot token for replies':'Access token for replies')+'<input id="token" type="password" autocomplete="new-password" maxlength="2048" '+(aiService?'required':'')+'></label>'+(aiService?'':('<label class="flex"><input type="checkbox" id="setup">Enable or rotate incoming webhook</label>'+(bot?'':'<label>App secret for webhook verification<input type="password" id="sign" autocomplete="new-password"></label>')))+'<button class="go">Save settings</button><div class="stack" id="info" role="status"></div></form>';
 if(p==='Local'){$('local').onclick=()=>{ai='Local';$('dialog').close();render()};return}
 $('cfg').onsubmit=async e=>{e.preventDefault();let target=$('target')?.value.trim()||'',key=$('token').value.trim(),status=$('info');
 if(!key&&!$('setup')?.checked){status.textContent='Provide a token or enable the incoming webhook.';return}
 if(key){keys[p]={target,key,model:$('model')?.value.trim()};if(aiService){ai=p;facts=$('facts').value}}
 $('token').value='';status.textContent=key?'Saved for this tab only.':'';
 if($('setup')?.checked){const verify=rand(),secret=bot?verify:$('sign').value.trim();
 if(secret.length<16){status.textContent='Provide the app secret to sign incoming events.';return}
 const btn=$('cfg').querySelector('button');btn.disabled=true;
 try{const url=await pipe.setup({channel:p,target,verify,secret});if($('sign'))$('sign').value='';
 status.innerHTML='<b>Register this URL with '+p+'</b><input readonly value="'+esc(url)+'">'+(meta||bot?'<label>'+(bot?'setWebhook · secret_token':'Verify token')+'<input readonly value="'+verify+'"></label>':'')+'<small>'+(bot?'Set the webhook and secret_token in your bot integration. This can replace a previous bot webhook, so use a dedicated bot.':meta?'Subscribe to messages in the authorized Meta app. Use Instagram Login for Instagram.':'Subscribe to Business Messaging events with an approved account. Check signed event delivery in the developer console.')+' Test with a new inbound message, then click Sync.</small>'
 }catch(err){status.textContent=err.message}finally{btn.disabled=false}}
 render()}
 }
 $('svc').onchange=change;change();$('forget').onclick=()=>{for(let k of Object.keys(keys))delete keys[k];facts='';ai='Local';$('dialog').close();render()};$('off').onclick=pipe.remove
}
$('add').onclick=()=>newContact();$('connect').onclick=()=>connections();$('find').oninput=render;$('contacts').onclick=e=>{const b=e.target.closest('button');if(b){focus=b.dataset.key;render();if(innerWidth<650)$('chat').scrollIntoView({block:'start'})}};
for(let id of ['all','crm','due'])$(id).onclick=()=>{filter=id;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('selected',b.id===id));render()};
$('export').onclick=()=>exportCSV('contacts.csv',[['Name','Channel','ID','Contact','Stage','Follow-up','Notes','Last incoming'],...list.map(x=>[x.name,x.channel,x.peer,x.handle,x.stage,x.due,x.notes,last(x).text])]);
$('sync').onclick=()=>pipe.sync(ingest,true);
db.all().then(data=>{list=data;render();pipe.sync(ingest,false);setInterval(()=>{if(!document.hidden&&!$('dialog').open&&!document.activeElement.matches('input,textarea,select'))pipe.sync(ingest,false)},60000)})
