(()=>{const $=id=>document.getElementById(id),clean=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');let timer;
function notify(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',5200)}
function display(el,html){el.innerHTML=html;if(matchMedia('(prefers-reduced-motion:no-preference)').matches)el.animate([{opacity:.58,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:325,easing:'ease-out'})}
function download(text,name,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1800)}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('Copied')}catch{notify('Clipboard unavailable. Select the text to copy it.')}}

const money=n=>'Rp '+n.toLocaleString('id-ID'),key='af-ledger-demo-2',uid=()=>crypto.randomUUID();
const seed=()=>[['product','DM-01','Desk mat',0,0],['product','LS-02','Laptop stand',0,0],['product','TP-03','Travel pouch',0,0],['purchase','DM-01','Mitra Goods',24,45000],['purchase','LS-02','North Metal',10,95000],['purchase','TP-03','Mitra Goods',30,28000],['sale','TP-03','Studio One',-24,56000],['sale','DM-01','Studio One',-16,99000],['sale','LS-02','Pilar',-7,185000],['expense','','Delivery',0,70000]].map(([kind,sku,note,qty,price],i)=>({kind,sku,note,qty,price,at:Date.now()-(12-i)*86400000,id:uid(),ref:'DEMO-'+(i+1)}));
let entries=seed(),token=uid();
try{const a=JSON.parse(localStorage.getItem(key));if(a?.length&&Array.isArray(a))entries=a}catch{}
function derive(rows){
 const reversed=new Set(rows.map(r=>r.reverses).filter(Boolean)),stock=new Map(),totals={sale:0,purchase:0,expense:0};
 for(const r of rows){
 if(r.kind==='product')stock.set(r.sku,{name:r.note,qty:0});
 if(r.sku)stock.get(r.sku).qty+=r.qty;
 if(Object.hasOwn(totals,r.kind)&&!reversed.has(r.id))totals[r.kind]+=(Math.abs(r.qty)||1)*r.price
 }
 return {stock,reversed,totals}
}
function validate(rows,b){
 const {stock,reversed}=derive(rows);
 if(!b.note.trim())throw Error('Enter a name or description.');
 if(rows.some(r=>r.id===b.id||(b.ref&&r.ref===b.ref)))throw Error('That entry or reference already exists.');
 if(b.kind==='product'&&stock.has(b.sku))throw Error('Choose another SKU.');
 if(b.kind==='reverse'&&(!rows.some(r=>r.id===b.reverses&&['purchase','sale','expense'].includes(r.kind))||reversed.has(b.reverses)))throw Error('Already reversed.');
 if(b.sku&&b.kind!=='product'&&(!stock.has(b.sku)||stock.get(b.sku).qty+b.qty<0))throw Error('Insufficient stock. Check the quantity.');
 if(!Number.isSafeInteger(b.price)||!Number.isSafeInteger(b.qty)||b.price<0||!Number.isSafeInteger(b.price*b.qty))throw Error('Use whole units and rupiah.');
 return [...rows,b]
}
function commit(rows){try{localStorage.setItem(key,JSON.stringify(rows))}catch{notify('Storage unavailable. Entries are temporary.')}entries=rows;render()}
function cash(r){if(r.kind==='reverse')return -cash(entries.find(x=>x.id===r.reverses));return r.kind==='expense'?-r.price:-r.qty*r.price}
function fields(){
 const k=$('kind').value,p=k==='product',ex=k==='expense',{stock}=derive(entries);token=uid();
 display($('fields'),(p?'<label>SKU<input id="sku" required maxlength="32" pattern="[a-zA-Z0-9][a-zA-Z0-9._\\-]{0,31}"></label>':ex?'':'<label>Product<select id="sku">'+[...stock].map(([s,x])=>'<option value="'+clean(s)+'">'+clean(x.name)+' · '+x.qty+' left</option>').join('')+'</select></label>')+
 '<label>'+({sale:'Customer',expense:'Expense description',product:'Product name',purchase:'Supplier'}[k])+'<input required id="note" maxlength="96"></label>'+
 (p||ex?'':'<label>Units<input id="qty" type="number" min="1" max="50000" required inputmode="numeric"></label>')+
 (p?'':'<label>'+(ex?'Expense':'Unit price')+' · IDR<input id="price" type="number" min="1" max="100000000000" required inputmode="numeric"></label><label>Receipt number · optional<input id="ref" maxlength="40"></label>'));
 $('total').textContent=''
}
function records(){
 const q=$('q').value.trim().toLowerCase(),{reversed}=derive(entries);
 $('records').innerHTML='<table><thead><tr><th>Date</th><th>Type</th><th>SKU</th><th>Detail</th><th>Units</th><th>Cash</th><th>Receipt</th><th></th></tr></thead><tbody>'+entries.filter(r=>[r.kind,r.note,r.sku,r.ref].join(' ').toLowerCase().includes(q)).reverse().map(r=>'<tr><td>'+new Date(r.at).toLocaleDateString('en-GB')+'</td><td>'+clean(r.kind)+(reversed.has(r.id)?' · reversed':'')+'</td><td>'+clean(r.sku)+'</td><td class="wrap">'+clean(r.note)+'</td><td>'+(r.qty||'—')+'</td><td>'+money(cash(r))+'</td><td>'+clean(r.ref||r.id.slice(0,8))+'</td><td>'+(['sale','purchase','expense'].includes(r.kind)&&!reversed.has(r.id)?'<button data-id="'+clean(r.id)+'">Reverse</button>':'')+'</td></tr>').join('')+'</tbody></table>'
}
function render(){
 const {stock,totals:t}=derive(entries),items=[...stock.values()],max=Math.max(1,...items.map(v=>v.qty));
 display($('metrics'),[['Sales',t.sale],['Purchases',t.purchase],['Expenses',t.expense],['Net cash flow',t.sale-t.purchase-t.expense]].map(([name,n])=>'<div class="metric"><span>'+name+'</span><b>'+money(n)+'</b></div>').join(''));
 $('units').textContent=items.reduce((n,v)=>n+v.qty,0)+' units';
 $('stock').innerHTML='<table><thead><tr><th>SKU</th><th>Product</th><th>Units</th><th>Availability</th></tr></thead><tbody>'+[...stock].map(([s,x])=>'<tr><td>'+clean(s)+'</td><td class="wrap">'+clean(x.name)+'</td><td>'+x.qty+'</td><td><div class="bar"><i style="width:'+x.qty/max*100+'%"></i></div></td></tr>').join('')+'</tbody></table>';records();fields()
}
$('entry').oninput=()=>{const n=Number($('price')?.value)*Number($('qty')?.value||1);$('total').textContent=n?'Total · '+money(n):''};
$('kind').onchange=fields;$('q').oninput=records;
$('entry').onsubmit=e=>{e.preventDefault();let kind=$('kind').value;
 try{commit(validate(entries,{kind,id:token,at:Date.now(),sku:($('sku')?.value||'').toUpperCase(),note:$('note').value.trim(),ref:$('ref')?.value.trim().toUpperCase()||'',price:Number($('price')?.value||0),qty:(kind==='sale'?-1:1)*Number($('qty')?.value||0)}));$('q').value='';records()}catch(err){notify(err.message)}};
$('records').onclick=e=>{const orig=entries.find(x=>x.id===e.target.dataset.id);if(!orig)return;
 const note=prompt('Why are you reversing this entry?');if(!note?.trim())return;
 try{commit(validate(entries,{...orig,id:uid(),at:Date.now(),note:note.trim().slice(0,96),ref:'',kind:'reverse',qty:-orig.qty,reverses:orig.id}))}catch(err){notify(err.message)}};
$('reset').onclick=()=>{if(confirm('Replace all local practice entries with the sample ledger?'))commit(seed())};
$('export').onclick=()=>{let cells=['id','date','kind','sku','note','qty','price','cash','ref','reverses'];
 const line=r=>r.map(x=>'"'+String(x??'').replace(/"/g,'""').replace(/^\s*[=+\-@]/,s=>typeof x==='number'?s:"'"+s)+'"').join(',');
 download([line(cells),...entries.map(r=>line(cells.map(k=>k==='cash'?cash(r):k==='date'?new Date(r.at).toISOString():r[k])))].join('\r\n'),'ledger.csv','text/csv')};render()
})();