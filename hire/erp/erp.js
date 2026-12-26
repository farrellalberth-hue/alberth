(()=>{
'use strict';
const $=s=>document.querySelector(s),app=$('#app'),online=document.body.dataset.mode==='company',key='af-ledger-demo-2';
const clean=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';'),fmt=new Intl.NumberFormat('id-ID',{maximumFractionDigits:0}),money=x=>'Rp '+fmt.format(x),id=()=>crypto.randomUUID();
let data,token,timer,working=false,tab='overview',filter='all';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(new Date());
const cash=e=>e.due?0:e.kind==='received'?e.price:e.kind==='paid'?-e.price:net(e);
const title=s=>s[0].toUpperCase()+s.slice(1);
const label={customer:'Customers',supplier:'Suppliers',employee:'Employees'};
const status=(e,cancelled,settled)=>cancelled.has(e.id)?'Reversed':!e.due||settled.has(e.id)?'Paid':e.due<today()?'Overdue':'Open';
const receipt=e=>e.ref||('INV-'+e.id.slice(0,8).toUpperCase());
function ledgerState(){const cancelled=new Set(data.entries.filter(e=>e.reverses).map(e=>e.reverses));const settled=new Set(data.entries.filter(e=>e.settles&&!cancelled.has(e.id)).map(e=>e.settles));return {cancelled,settled}}
const report=message=>{clearTimeout(timer);$('#notice').textContent=message;timer=setTimeout(()=>$('#notice').textContent='',5500)};
function seed(){return {role:'owner',name:'Nusa Goods · Sample',directory:[['customer','Studio One','Retail'],['customer','Pilar','Wholesale'],['supplier','Mitra Goods','Packaging'],['supplier','North Metal','Office supplies'],['employee','Rina','Warehouse']].map(([kind,name,detail])=>({id:id(),name,kind,detail,active:1,updated:Date.now()})),entries:[['product','DM-01','Desk mat',0,0],['product','LS-02','Laptop stand',0,0],['product','TP-03','Travel pouch',0,0],['purchase','DM-01','Mitra Goods',24,45000],['purchase','LS-02','North Metal',10,95000],['purchase','TP-03','Mitra Goods',30,28000],['sale','TP-03','Studio One',-24,56000],['sale','DM-01','Studio One',-16,99000],['sale','LS-02','Pilar',-7,185000],['expense','','Delivery',0,70000]].map(([kind,sku,note,qty,price],n)=>({id:id(),at:Date.now()-(14-n)*86400000,actor:'Sample',kind,sku,note,qty,price}))}}
async function api(body){
 const r=await fetch('/api/books',{method:body?'POST':'GET',cache:'no-store',headers:{'Content-Type':'application/json','X-ERP':'app'},body:body?JSON.stringify(body):undefined});
 if(!r.headers.get('Content-Type')?.includes('json'))throw Error('Reopen the workspace to sign in.');
 const v=await r.json();if(!r.ok)throw Error(v.error||'Try refreshing your workspace.');return v
}
const net=e=>e.kind==='sale'?Math.abs(e.qty)*e.price:e.kind==='expense'?-e.price:e.kind==='purchase'?-e.qty*e.price:0;
const sum=a=>a.reduce((x,y)=>x+y,0);
function derive(){
 const entries=data.entries,cancelled=new Set(entries.map(e=>e.reverses).filter(Boolean)),stock=new Map(),totals={sale:0,purchase:0,expense:0};
 for(const e of entries){
  if(e.kind==='product')stock.set(e.sku,{name:e.note,qty:0});
  if(e.sku&&stock.has(e.sku))stock.get(e.sku).qty+=e.qty;
  if(!cancelled.has(e.id)&&Object.hasOwn(totals,e.kind))totals[e.kind]+=Math.abs(net(e))
 }
 return {stock,cancelled,totals};
}
function localWrite(b){
 const {stock,cancelled}=derive(),{settled}=ledgerState();
 const persist=next=>{localStorage.setItem(key,JSON.stringify(next));data=next};
 if(b.action==='directory'){
  if(data.directory.some(d=>d.kind===b.kind&&d.name.trim().toLowerCase()===b.name.trim().toLowerCase()&&d.id!==b.id))throw Error('A record already exists for this name.');
  let next={...b,updated:Date.now(),active:b.active===false?0:1};
  return persist({...data,directory:b.updated?data.directory.map(d=>d.id===b.id?next:d):data.directory.concat(next)})
 }
 if(b.kind==='settle'){
  const item=data.entries.find(e=>e.id===b.settles);
  if(!item?.due||settled.has(item.id)||cancelled.has(item.id))throw Error('This invoice is no longer open.');
  b={id:b.id,kind:item.kind==='sale'?'received':'paid',sku:'',price:Math.abs(net(item)),qty:0,note:item.note,settles:item.id}
 }
 if(data.entries.some(e=>e.id===b.id||b.ref&&e.ref===b.ref))throw Error('That reference already exists.');
 let qty=b.qty,price=b.price,sku=b.sku;
 if(b.kind==='reverse'){
  const orig=data.entries.find(e=>e.id===b.reverses);
  if(settled.has(b.reverses))throw Error('Reverse the payment before correcting the invoice.');
  if(!orig||cancelled.has(orig.id)||!['sale','expense','purchase','received','paid'].includes(orig.kind))throw Error('Already corrected.');
  qty=-orig.qty;price=-orig.price;sku=orig.sku;
 }else if(b.kind==='product'){if(stock.has(sku))throw Error('Choose a different SKU.')}
 else if(b.kind==='sale')qty=-qty;
 if(sku&&b.kind!=='product'&&(!stock.has(sku)||stock.get(sku).qty+qty<0))throw Error('Insufficient stock. Check the quantity.');
 const next={...data,entries:[...data.entries,{...b,qty,sku,price,at:Date.now(),actor:'Demo user'}]};
 localStorage.setItem(key,JSON.stringify(next));data=next;
}
async function post(body){
 if(working)return;working=true;
 try{
 if(!online){const prev=JSON.parse(localStorage.getItem(key)||'null');if(prev&&JSON.stringify(prev)!==JSON.stringify(data)){working=false;report('The practice ledger changed in another tab. Refresh before posting.');return}}
 if(online){const r=await api(body);if(r.code){$('#invite-code').textContent='Single-use code · 15 minutes · '+r.code;return}await load()}
 else{localWrite(body);render()}
 report(body.action==='directory'?'Directory updated.':body.kind==='settle'?'Payment recorded.':'Saved to your ledger.')
 }catch(e){report(e.message)}finally{working=false}
}
function setup(){
 app.innerHTML='<div class="cols even"><form class="sheet" id="create"><h2>Create a company</h2><p class="small">Start with an empty ledger. You will be the owner. Each sign-in can belong to one company.</p><label>Company name<input required maxlength="64" name="name" pattern=".*\\S.*"></label><button class="primary">Create workspace</button></form><form class="sheet" id="join"><h2>Join your team</h2><p class="small">Use a single-use code from your company owner. You also need access to this private site.</p><label>Invitation code<input required name="code"></label><button>Join company</button></form></div>';
 for(const form of app.querySelectorAll('form'))form.onsubmit=e=>{e.preventDefault();post({action:form.id,...Object.fromEntries(new FormData(form))})};
}
function field(kind){
 const {stock}=derive(),product=kind==='product',expense=kind==='expense',order=!expense&&!product;
 $('#inputs').innerHTML=(product?'<label>SKU<input name="sku" required maxlength="32" placeholder="DM-01" pattern="[a-zA-Z0-9][a-zA-Z0-9._\\-]{0,31}"></label>':expense?'':'<label>Product<select name="sku" required><option value="">Choose a product</option>'+[...stock].map(([s,x])=>'<option value="'+clean(s)+'">'+clean(x.name)+' · '+x.qty+' in stock</option>').join('')+'</select></label>')+
 '<label>'+({product:'Product name',sale:'Customer',purchase:'Supplier',expense:'Expense description'}[kind])+'<input name="note" list="contacts" required maxlength="96"></label><datalist id="contacts">'+data.directory.filter(d=>d.active&&d.kind===(kind==='sale'?'customer':kind==='purchase'?'supplier':'')).map(d=>'<option value="'+clean(d.name)+'"></option>').join('')+'</datalist>'+
 (order?'<label>Units<input name="qty" type="number" min="1" max="50000" required inputmode="numeric"></label>':'')+
 (!product?'<label>'+(expense?'Amount':'Unit price')+' · IDR<input type="number" name="price" min="1" max="100000000000" required inputmode="numeric"></label><label>Receipt reference · optional<input name="ref" maxlength="40" placeholder="Unique document number"></label>':'');
 if(order){
 $('#inputs').insertAdjacentHTML('beforeend','<label>Payment<select id="terms"><option value="cash">Paid now</option><option value="credit">On account</option></select></label><label id="when" hidden>Due date<input type="date" name="due" disabled min="2000-01-01" max="2099-12-31"></label>');
 $('#terms').onchange=()=>{const due=$('#when input'),credit=$('#terms').value==='credit';$('#when').hidden=!credit;due.disabled=!credit;due.required=credit};
 }
 $('#calc').textContent='';token=id();
}
function amount(e){return e.kind==='reverse'?-cash(data.entries.find(a=>a.id===e.reverses)||{}):cash(e)}
function tabs(owner){
 const items={overview:'Overview',invoices:'Invoices',customer:'Customers',supplier:'Suppliers',...(owner?{employee:'Employees'}:{}),reports:'Reports',...(online&&owner?{team:'Access'}:{})};
 if(!Object.hasOwn(items,tab))tab='overview';
 return '<nav id="desk-nav" aria-label="Workspace">'+Object.entries(items).map(([k,v])=>'<button data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+v+'</button>').join('')+'</nav>'
}
function balances(){
 const {settled,cancelled}=ledgerState(),due=data.entries.filter(e=>e.due&&!settled.has(e.id)&&!cancelled.has(e.id));
 return '<div class="balances">'+['sale','purchase'].map((kind,i)=>'<button data-tab="invoices">'+(i?'To pay':'To collect')+'<b>'+money(sum(due.filter(e=>e.kind===kind).map(e=>Math.abs(net(e)))))+'</b></button>').join('')+'</div>'
}
const empty=t=>'<p class="small empty">'+t+'</p>';
function invoices(can){
 const {settled,cancelled}=ledgerState(),bills=data.entries.filter(e=>['sale','purchase'].includes(e.kind)).reverse();
 $('#module').innerHTML='<section class="sheet"><div class="row"><h2>Invoices</h2><div class="buttons">'+['all','unpaid','overdue','paid'].map(k=>'<button data-view="'+k+'" aria-pressed="'+(k===filter)+'">'+title(k)+'</button>').join('')+'</div></div>'+balances()+'<p class="small">Open a document to print or export a PDF. Recording a payment only changes your books.</p><div id="bill-list"></div></section>';
 const cards=bills.map(e=>{
  const state=status(e,cancelled,settled),open=['Open','Overdue'].includes(state);
  if(filter!=='all'&&!(filter==='unpaid'&&open)&&state.toLowerCase()!==filter)return '';
  return '<article class="record"><div><b>'+clean(e.note)+'</b><small>'+title(e.kind)+' · '+clean(receipt(e))+(e.due?' · Due '+clean(e.due):'')+'</small></div><div><b>'+money(Math.abs(net(e)))+'</b><small class="'+state+'">'+state+'</small></div><div class="buttons"><button data-bill="'+clean(e.id)+'">View</button>'+(can&&open?'<button class="primary" data-apply="'+clean(e.id)+'">'+(e.kind==='sale'?'Record receipt':'Record payment')+'</button>':'')+'</div></article>'
 }).join('');
 $('#bill-list').innerHTML=cards||empty('No matching invoices. Post a purchase or sale in Overview.')
}
function printBill(e){
 const {settled,cancelled}=ledgerState(),dialog=document.createElement('dialog'),item=derive().stock.get(e.sku);
 dialog.className='sheet invoice';dialog.innerHTML='<div class="row"><strong>'+clean(data.name)+'</strong><button class="skip" aria-label="Close document">Close</button></div><h2>'+title(e.kind)+' invoice</h2><p>'+clean(receipt(e))+' · '+new Date(e.at).toLocaleDateString('en-GB')+'</p><p>'+(e.kind==='sale'?'Customer':'Supplier')+' · '+clean(e.note)+'</p><hr><h3>'+clean(item?.name||e.sku)+'</h3><p>'+clean(e.sku)+' · '+Math.abs(e.qty)+' × '+money(e.price)+'</p><hr><div class="row"><b>'+status(e,cancelled,settled)+'</b><h2>'+money(Math.abs(net(e)))+'</h2></div><p class="small">'+(e.due?'Due '+clean(e.due)+' · ':'')+(online?'Internal record':'Practice document')+' · Not a tax invoice</p><button class="primary skip" id="print">Print / Save PDF</button>';
 document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.querySelector('button').onclick=()=>dialog.close();$('#print').onclick=()=>window.print();dialog.showModal()
}
function directory(can){
 const list=data.directory.filter(c=>c.kind===tab);
 $('#module').innerHTML='<div class="'+(can?'cols':'')+'">'+(can?'<form class="sheet" id="directory"><h2>Add '+tab+'</h2><label>Name<input name="name" required maxlength="96"></label><label>'+(tab==='employee'?'Job title':'Business contact or note')+'<input name="detail" maxlength="120"></label><button class="primary">Save record</button><button type="reset">Clear</button><small>'+(tab==='employee'?'Employee records are visible only to the owner. Access is managed separately.':'Names are suggested when entering a '+(tab==='customer'?'sale':'purchase')+'.')+'</small></form>':'')+'<section class="sheet"><div class="row"><h2>'+label[tab]+'</h2><input type="search" id="dirSearch" aria-label="Search directory" placeholder="Find a name"></div><div id="contactsList"></div></section></div>';
 const rows=()=>{$('#contactsList').innerHTML=list.filter(d=>(d.name+' '+d.detail).toLowerCase().includes($('#dirSearch').value.toLowerCase().trim())).map(d=>'<div class="record"><div><b>'+clean(d.name)+'</b><small>'+clean(d.detail)+'</small></div><small>'+(d.active?'Active':'Archived')+'</small>'+(can?'<div class="buttons"><button data-contact="'+clean(d.id)+'">Edit</button><button data-archive="'+clean(d.id)+'">'+(d.active?'Archive':'Restore')+'</button></div>':'')+'</div>').join('')||empty('No records match yet.')};
 $('#dirSearch').oninput=rows;rows();
 if(!can)return;
 const form=$('#directory');
 form.onreset=()=>{delete form.dataset.edit;form.elements.namedItem('name').readOnly=false;form.querySelector('button').textContent='Save record'};
 form.onsubmit=ev=>{ev.preventDefault();const info=Object.fromEntries(new FormData(form)),old=list.find(d=>d.id===form.dataset.edit);
 if(!info.name.trim())return report('Enter a name.');
 post({id:old?.id||id(),kind:tab,name:info.name.trim(),detail:info.detail.trim(),active:old?!!old.active:true,action:'directory',updated:old?.updated})}
}
function reports(){
 const months=new Map();
 for(const e of data.entries){const key=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Jakarta'}).format(new Date(e.at)).slice(0,7),m=months.get(key)||[0,0];const a=amount(e);if(a>0)m[0]+=a;else m[1]-=a;months.set(key,m)}
 const peak=Math.max(1,...[...months.values()].flat());
 $('#module').innerHTML='<section class="sheet"><h2>Cash flow by month</h2><p class="small">Jakarta time · Settled amounts and reversals. Blue shows inflow and orange shows outflow.</p>'+([...months].sort().reverse().map(([month,[a,b]])=>'<div class="record"><b>'+month+'</b><div class="summary"><i style="width:'+100*a/peak+'%"></i><i style="width:'+100*b/peak+'%"></i><small>In '+money(a)+' · Out '+money(b)+'</small></div><b>Net '+money(a-b)+'</b></div>').join('')||empty('No movements yet.'))+'</section>'
}

function render(){
 if(data.setup)return setup();
 data.directory??=[];
 const {settled}=ledgerState();
 const {stock,totals:t,cancelled}=derive(),owner=data.role==='owner',can=data.role!=='viewer',max=Math.max(1,...[...stock.values()].map(x=>x.qty));
 const table=(cols,rows)=>'<div class="scrollable"><table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
 app.innerHTML='<div class="row" style="margin:26px 0"><h2>'+clean(data.name)+'</h2><div class="buttons"><span class="pill">'+clean(data.role)+'</span>'+(online?'<button id="reload">Refresh</button>':'<button id="reset">Reset sample</button>')+(owner?'<button id="download">Export ledger</button>':'')+'</div></div><div class="metrics">'+[['Sales',t.sale],['Purchases',t.purchase],['Expenses',t.expense],['Net cash flow',sum(data.entries.map(amount))]].map(([k,v])=>'<div class="metric"><span>'+k+'</span><b>'+money(v)+'</b></div>').join('')+'</div>'+
 tabs(owner)+'<section id="overview"><div '+(can?'class="cols"':'')+'>'+(can?'<form class="sheet" id="entry"><h2>New entry</h2><label>Record type<select name="kind" id="kind"><option value="product">New product</option><option value="purchase">Purchase · stock in</option><option value="sale">Sale · stock out</option><option value="expense">Operating expense</option></select></label><div id="inputs" class="stack"></div><output id="calc" class="small"></output><button class="primary">Post entry</button></form>':'')+
 '<div class="stack"><section class="sheet"><div class="row"><h2>On hand</h2><span class="pill">'+sum([...stock.values()].map(x=>x.qty))+' units</span></div>'+
 (stock.size?table(['SKU','Item','Units','Availability'],[...stock].map(([sku,x])=>'<tr><td>'+clean(sku)+'</td><td class="wrap">'+clean(x.name)+'</td><td>'+x.qty+'</td><td><div class="bar"><i style="width:'+x.qty/max*100+'%"></i></div></td></tr>')):'<p>Register a product, then record its first purchase.</p>')+'</section><section class="sheet"><h3>Cash movements</h3>'+balances()+'<p class="small">Sales and purchases include open invoices. Cash flow counts settled amounts only. Figures exclude stock valuation and taxes.</p></section></div></div>'+
 '<section class="sheet space"><div class="row"><h2>Activity ledger</h2><label>Search entries<input type="search" id="query" placeholder="SKU, customer, receipt"></label></div><div id="rows"></div></section>'+
 '</section><div id="module"></div>'+
 (online&&owner?'<section id="teamPanel"  class="sheet space"><h2>Team</h2><p class="small">Only members with site access can redeem a code. Operators post entries. Viewers can read sales, purchases, contacts and balances. Only owners can access employee records. Owners manage members, reverse entries and export the ledger.</p><div class="space">'+data.members.map((m,i)=>'<div class="row">'+clean(m.name)+' · '+clean(m.role)+(m.role==='owner'?'':'<button data-remove="'+i+'">Remove</button>')+'</div>').join('')+'</div><hr><div class="buttons"><button data-role="viewer">Create viewer code</button><button data-role="operator">Create operator code</button></div><p class="wrap space" id="invite-code" role="status"></p></section>':'');
 $('#overview').hidden=tab!=='overview';
 if($('#teamPanel'))$('#teamPanel').hidden=tab!=='team';
 if(tab==='invoices')invoices(can);
 if(label[tab])directory(can);
 if(tab==='reports')reports();
 const rows=()=>{$('#rows').innerHTML=table(['Date','Type','SKU','Name / reason','Units','Cash','Reference','By',''],data.entries.filter(e=>[e.kind,e.sku,e.note,e.ref,e.actor,e.id,e.settles,e.due].join(' ').toLowerCase().includes($('#query').value.trim().toLowerCase())).reverse().map(e=>'<tr><td>'+new Date(e.at).toLocaleDateString('en-GB')+'</td><td>'+clean(e.kind)+(cancelled.has(e.id)?' · reversed':e.due?' · '+status(e,cancelled,settled):'')+'</td><td>'+clean(e.sku)+'</td><td class="wrap">'+clean(e.note)+'</td><td>'+(e.qty||'—')+'</td><td>'+money(amount(e))+'</td><td>'+clean(['sale','purchase'].includes(e.kind)?receipt(e):e.ref||e.id.slice(0,8))+(e.reverses?' / '+clean(e.reverses.slice(0,8)):e.settles?' / '+clean(receipt(data.entries.find(o=>o.id===e.settles))):'')+'</td><td>'+clean(e.actor)+'</td><td>'+(owner&&['sale','purchase','expense','received','paid'].includes(e.kind)&&!cancelled.has(e.id)&&!settled.has(e.id)?'<button data-reverse="'+clean(e.id)+'">Reverse</button>':'')+'</td></tr>'))};
 $('#query').oninput=rows;rows();
 if(can){
 $('#kind').value=stock.size?'sale':'product';field($('#kind').value);$('#kind').onchange=e=>field(e.target.value);
 $('#entry').oninput=()=>{const f=new FormData($('#entry')),a=Number(f.get('price'))*(Number(f.get('qty'))||1);$('#calc').textContent=a?'Total · '+money(a):''};
 $('#entry').onsubmit=e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.target));if(f.sku&&!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,31}$/.test(f.sku))return report('Use letters, numbers, dash, dot or underscore for SKU.');if(!f.note.trim())return report('Enter a name or description.');post({...f,sku:(f.sku||'').trim().toUpperCase(),ref:(f.ref||'').trim().toUpperCase()||null,note:f.note.trim(),id:token,qty:+f.qty||0,price:+f.price||0})};
 }
 if(owner)$('#download').onclick=()=>{
 const names=['id','date','actor','kind','sku','note','qty','price','cash','ref','reverses','due','settles'];
 const cell=x=>'"'+String(x??'').replace(/"/g,'""').replace(/^[\s]*[=+@-]/,s=>typeof x==='number'?s:"'"+s)+'"';
 const csv=[names,...data.entries.map(e=>names.map(n=>n==='date'?new Date(e.at).toISOString():n==='cash'?amount(e):e[n]))].map(a=>a.map(cell).join(',')).join('\r\n');
 const link=document.createElement('a');link.download='alberth-ledger.csv';link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1200)
 };
 if(!online)$('#reset').onclick=()=>{if(confirm('Replace your local sample entries with the initial set?')){localStorage.removeItem(key);load()}};
 else $('#reload').onclick=load;
}
app.onclick=e=>{let d=(e.target.closest('button')||e.target).dataset;
 if(d.tab){if(d.tab===tab)return;tab=d.tab;filter='all';render();$('#desk-nav [aria-pressed=true]')?.scrollIntoView({block:'start',inline:'nearest'});return}
 if(d.view){filter=d.view;invoices(data.role!=='viewer');return}
 if(d.bill){printBill(data.entries.find(x=>x.id===d.bill));return}
 if(d.apply){const item=data.entries.find(x=>x.id===d.apply);if(item&&confirm('Record payment in full for '+receipt(item)+' · '+money(Math.abs(net(item)))+'? This only updates the ledger.'))post({kind:'settle',id:id(),note:item.note,settles:item.id});return}
 if(d.contact||d.archive){
 const person=data.directory.find(x=>x.id===(d.contact||d.archive));
 if(!person)return;
 if(d.archive)post({...person,action:'directory',active:!person.active});
 else{const form=$('#directory');form.dataset.edit=person.id;form.elements.namedItem('name').value=person.name;form.elements.namedItem('name').readOnly=true;form.elements.namedItem('detail').value=person.detail;form.elements.namedItem('detail').focus();form.querySelector('button').textContent='Update record';}
 return}
 if(d.reverse){const note=prompt('Explain this reversal. It will be recorded in the ledger.');if(note?.trim())post({kind:'reverse',reverses:d.reverse,id:id(),note:note.trim()})}
 if(d.role)post({action:'invite',role:d.role});if(d.remove&&confirm('Remove this member from the company?'))post({action:'remove',person:data.members[+d.remove].person})};
async function load(){try{data=online?await api():JSON.parse(localStorage.getItem(key))||seed();if(!online){if(Array.isArray(data))data={role:'owner',entries:data,directory:[],name:'Nusa Goods · Sample'};localStorage.setItem(key,JSON.stringify(data))}render()}catch(e){app.innerHTML='<p class="sheet">Could not read the workspace. '+clean(e.message)+' <button id="retry">Retry</button></p>';$('#retry').onclick=load}}
load();
})();
