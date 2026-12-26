import { createInitialState, createOrder, createInvoice, priceOrder, formatMoney } from './model.mjs';
import { loadDemoState, saveDemoState } from './storage.mjs';

const $ = (selector) => document.querySelector(selector);
const create = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};
const loaded = loadDemoState();
let state = loaded.state;
let persistenceAvailable = loaded.persisted;
let basket = [];
const persist = () => { persistenceAvailable = saveDemoState(state); };
const getProduct = (id) => state.products.find((p) => p.id === id);

const notify = (message, error = false) => {
  const box = $('#alert');
  box.textContent = message + (persistenceAvailable ? '' : ' Browser storage is unavailable; changes may be lost when you reload.');
  box.className = `alert ${error ? 'is-error' : 'is-success'}`;
  box.hidden = false;
  box.setAttribute('role', error ? 'alert' : 'status');
  box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
};
const changeView = (id) => {
  document.querySelectorAll('section[data-view]').forEach((view) => { view.hidden = view.dataset.view !== id; });
  document.querySelectorAll('[data-tab]').forEach((button) => {
    button.setAttribute('aria-pressed', button.dataset.tab === id ? 'true' : 'false');
  });
  const headersOnly=id==='match';
  if(headersOnly!== (location.hash==='#reconcile'))history.replaceState(null,'',headersOnly?'#reconcile':location.pathname+location.search);
  $('#lab-mode').textContent=headersOnly?'LOCAL FILES':'PRACTICE MODE';
  $('.hero-tag').textContent=headersOnly?'IDR / CSV':'PLAY / 002';
  const headings = {match:['Match payments.', 'Check your invoices for missed, partial or excess payments.'], overview: ['From order to invoice.', 'Build a basket, post a sale and verify its effect on stock and invoices.'],
    orders: ['Sales orders.', 'Every order and generated invoice in your current browser session.'],
    inventory: ['Inventory ledger.', 'Actual state changes computed by the business rule module.'],
    analytics: ['Numbers with personality.', 'Explore product performance, invoice coverage and stock health.'], audit: ['Event history.', 'A chronological trace of successful demo transactions.'] };
  document.body.dataset.view = id; $('#page-title').textContent = headings[id][0];
  $('#page-subtitle').textContent = headings[id][1];
  window.scrollTo({ top: 0, behavior: 'smooth' });
};
const renderBasket = () => {
  const list = $('#cart-items'); list.replaceChildren();
  $('#cart-count').textContent = `${basket.length} / 5`;
  if (!basket.length) list.append(create('p', 'empty', 'Add a product to begin.'));
  basket.forEach((line) => {
    const product = getProduct(line.productId);
    const row = create('div', 'cart-row');
    const label = create('div', 'cart-name'); label.append(create('strong', '', product?.name ?? 'Unknown'), create('small', '', `${line.qty} × ${formatMoney(product?.price ?? 0)}`));
    const amount = create('strong', 'cart-amount', formatMoney(line.qty * (product?.price ?? 0)));
    const remove = create('button', 'remove-item', '✕');
    remove.type = 'button'; remove.setAttribute('aria-label', `Remove ${product?.name ?? 'item'}`);
    remove.addEventListener('click', () => { basket = basket.filter((p) => p.productId !== line.productId); renderBasket(); });
    row.append(label, amount, remove); list.append(row);
  });
  const total = basket.reduce((sum, line) => sum + line.qty * (getProduct(line.productId)?.price ?? 0), 0);
  $('#order-total').textContent = formatMoney(total);
  $('#create-order').disabled = basket.length === 0;
};
const renderProductOptions = () => {
  const select = $('#product'); const keep = select.value; select.replaceChildren();
  state.products.forEach((product) => {
    const option = create('option', '', `${product.name} · ${product.stock} available`);
    option.value = product.id;
    select.append(option);
  });
  if (state.products.some((p) => p.id === keep)) select.value = keep;
};
const renderMetrics = () => {
  $('#metric-revenue').textContent = formatMoney(state.orders.reduce((sum, order) => sum + order.total, 0));
  $('#metric-orders').textContent = String(state.orders.length).padStart(2, '0');
  $('#metric-invoices').textContent = String(state.invoices.length).padStart(2, '0');
  $('#metric-units').textContent = String(state.orders.flatMap((o) => o.items).reduce((sum, i) => sum + i.qty, 0)).padStart(2, '0');
};
const renderStocks = () => {
  const preview = $('#stock-preview'); preview.replaceChildren();
  const tbody = $('#inventory-body'); tbody.replaceChildren();
  state.products.forEach((product) => {
    const initial =  ([18, 32, 14, 20])[state.products.findIndex((p) => p.id === product.id)];
    const group = create('div', 'stock-item');
    const title = create('div', 'stock-line');
    const labels = create('div'); labels.append(create('strong', '', product.name), create('small', '', product.sku));
    title.append(labels, create('b', '', `${product.stock} / ${initial}`));
    const bar = create('div', 'stock-bar');
    const fill = create('div', 'stock-fill'); fill.style.width = `${Math.max(0, product.stock / initial * 100)}%`;
    bar.append(fill); group.append(title, bar); preview.append(group);
    const tr = create('tr');
    [product.sku, product.name, formatMoney(product.price), String(product.stock)].forEach((v) => tr.append(create('td', '', v)));
    tbody.append(tr);
  });
};
const fmtDate = (iso) => new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const renderEvents = () => {
  const preview = $('#activity-preview'); preview.replaceChildren();
  const audit = $('#audit-list'); audit.replaceChildren();
  $('#audit-empty').hidden = state.events.length > 0;
  state.events.slice(0, 3).forEach((event) => {
    const group = create('div', 'activity');
    group.append(create('span', 'activity-check', '✓'));
    const content = create('div'); content.append(create('strong', '', event.type.replaceAll('_', ' ')), create('p', '', event.detail), create('small', '', fmtDate(event.at)));
    group.append(content); preview.append(group);
  });
  state.events.forEach((event) => {
    const group = create('article', 'audit-row');
    const title = create('div', 'audit-title'); title.append(create('strong', '', event.type.replaceAll('_', ' ')), create('time', '', fmtDate(event.at)));
    const content = create('div', 'audit-content'); content.append(title, create('p', '', event.detail), create('code', '', `ORDER REF / ${event.orderId.slice(0, 8).toUpperCase()}`));
    group.append(create('span', 'audit-marker', '✓'), content); audit.append(group);
  });
};
const showInvoice = (invoice) => {
  const order = state.orders.find((o) => o.id === invoice.orderId);
  if (!order) return notify('Order not found.', true);
  $('#invoice-title').textContent = invoice.id;
  $('#invoice-customer').textContent = `Bill to ${order.customer} · ${fmtDate(invoice.createdAt)}`;
  const lines = $('#invoice-lines'); lines.replaceChildren();
  order.items.forEach((item) => {
    const group = create('div', 'invoice-line');
    group.append(create('span', '', `${item.name} × ${item.qty}`), create('strong', '', formatMoney(item.amount)));
    lines.append(group);
  });
  $('#invoice-total').textContent = formatMoney(invoice.amount);
  $('#invoice-dialog').showModal();
};
const renderOrders = () => {
  const tbody = $('#orders-body'); tbody.replaceChildren();
  $('#orders-empty').hidden = state.orders.length > 0;
  for (const order of state.orders) {
    const tr = create('tr');
    tr.append(create('td', 'mono', order.id.slice(0, 8).toUpperCase()), create('td', '', order.customer),
      create('td', '', order.items.map((l) => `${l.qty}× ${l.name}`).join(', ')), create('td', '', formatMoney(order.total)));
    const td = create('td');
    const existing = state.invoices.find((i) => i.orderId === order.id);
    const button = create('button', 'invoice-button', existing ? `View ${existing.id}` : '+ Generate invoice');
    button.type = 'button';
    button.addEventListener('click', () => {
      try {
        const result = createInvoice(state, order.id);
        state = result.state; persist(); renderAll(); showInvoice(result.invoice);
        if (!result.alreadyExisted) notify(`Invoice ${result.invoice.id} created and linked to its order.`);
      } catch (error) { notify(error.message, true); }
    });
    td.append(button); tr.append(td); tbody.append(tr);
  }
};
function renderAll() { renderProductOptions(); renderBasket(); renderMetrics(); renderStocks(); renderEvents(); renderOrders(); renderExtras(); }

document.querySelectorAll('[data-tab]').forEach((button) => button.addEventListener('click', () => changeView(button.dataset.tab)));
document.querySelectorAll('[data-go]').forEach((button) => button.addEventListener('click', () => changeView(button.dataset.go)));
$('#add-item').addEventListener('click', () => {
  try {
    const line = { productId: $('#product').value, qty: Number($('#quantity').value) };
    priceOrder(state, [...basket, line]);
    basket.push(line); renderBasket();
    $('#alert').hidden = true;
  } catch (error) { notify(error.message, true); }
});
$('#order-form').addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const result = createOrder(state, { customer: $('#customer').value, lines: basket });
    state = result.state; basket = []; persist(); renderAll(); changeView('orders');
    notify(`Order ${result.order.id.slice(0, 8).toUpperCase()} created. Inventory reduced and event log updated.`);
  } catch (error) { notify(error.message, true); }
});
$('#reset').addEventListener('click', () => {
  if (window.confirm('Reset all browser-local demo orders, invoices, and stock?')) {
    state = createInitialState(); basket = []; persist(); renderAll(); changeView('overview'); notify('Browser-only demo data reset.');
  }
});
$('#close-invoice').addEventListener('click', () => $('#invoice-dialog').close());
$('#invoice-dialog').addEventListener('click', (event) => { if (event.target === $('#invoice-dialog')) $('#invoice-dialog').close(); });
$('#print-invoice').addEventListener('click', () => window.print());

const art = ["<svg viewBox=\"0 0 120 88\" aria-hidden=\"true\"><g transform=\"translate(13 11) rotate(-10 48 32)\"><rect x=\"2\" y=\"18\" width=\"95\" height=\"51\" rx=\"10\" fill=\"#211d36\"/><rect x=\"2\" y=\"10\" width=\"95\" height=\"51\" rx=\"10\" fill=\"#fff\" stroke=\"#211d36\" stroke-width=\"2\"/><g fill=\"#9d83ef\"><rect x=\"9\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"21\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"33\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"45\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"57\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"69\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"81\" y=\"17\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"9\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"21\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"33\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"45\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"57\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"69\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"81\" y=\"28\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"9\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"21\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"33\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"45\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"57\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"69\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/><rect x=\"81\" y=\"39\" width=\"9\" height=\"8\" rx=\"2\"/></g><rect x=\"30\" y=\"49\" width=\"39\" height=\"6\" rx=\"3\" fill=\"#f52b46\"/></g></svg>","<svg viewBox=\"0 0 120 88\" aria-hidden=\"true\"><g transform=\"rotate(20 60 44)\"><rect x=\"37\" y=\"9\" width=\"50\" height=\"76\" rx=\"25\" fill=\"#311827\"/><rect x=\"33\" y=\"4\" width=\"50\" height=\"76\" rx=\"25\" fill=\"#ff6271\" stroke=\"#311827\" stroke-width=\"2\"/><path d=\"M33 34H83M58 4V34\" stroke=\"#311827\" stroke-width=\"2\"/><rect x=\"54\" y=\"15\" width=\"8\" height=\"15\" rx=\"4\" fill=\"#fff\"/><path d=\"M40 43q0 24 16 29\" fill=\"none\" stroke=\"#ffb9bf\" stroke-width=\"3\" stroke-linecap=\"round\"/></g></svg>","<svg viewBox=\"0 0 120 88\" aria-hidden=\"true\"><g transform=\"translate(13 14) rotate(-12 48 25)\"><rect x=\"3\" y=\"22\" width=\"90\" height=\"41\" rx=\"9\" fill=\"#282a1e\"/><rect x=\"3\" y=\"12\" width=\"90\" height=\"41\" rx=\"9\" fill=\"#d6f76c\" stroke=\"#282a1e\" stroke-width=\"2\"/><path d=\"M12 31H84\" stroke=\"#a1c23b\" stroke-width=\"2\"/><rect x=\"15\" y=\"38\" width=\"16\" height=\"9\" rx=\"2\" fill=\"#282a1e\"/><rect x=\"37\" y=\"38\" width=\"16\" height=\"9\" rx=\"2\" fill=\"#282a1e\"/><rect x=\"59\" y=\"38\" width=\"20\" height=\"9\" rx=\"3\" fill=\"#282a1e\"/><path d=\"M93 32q23 0 13 28\" fill=\"none\" stroke=\"#282a1e\" stroke-width=\"4\"/></g></svg>","<svg viewBox=\"0 0 120 88\" aria-hidden=\"true\"><ellipse cx=\"60\" cy=\"76\" rx=\"28\" ry=\"8\" fill=\"#342b4a\"/><ellipse cx=\"60\" cy=\"71\" rx=\"28\" ry=\"8\" fill=\"#f5c66b\" stroke=\"#342b4a\" stroke-width=\"2\"/><path d=\"M61 70V25L82 17\" fill=\"none\" stroke=\"#342b4a\" stroke-width=\"6\" stroke-linecap=\"round\"/><path d=\"M57 26Q55 5 77 4Q99 7 100 26Z\" fill=\"#f5c66b\" stroke=\"#342b4a\" stroke-width=\"2\"/><path d=\"M63 31l-8 18m20-16v22m13-23 10 17\" stroke=\"#fff\" stroke-width=\"3\" stroke-linecap=\"round\"/></svg>"];
const initialProducts = createInitialState().products;
const csv = (name, rows) => {
  const cell = (value) => { let s = String(value ?? ''); if (typeof value!=='bigint' && (/^[\s]*[=+@-]/.test(s) || /^[\t\r\n]/.test(s))) s = "'" + s; return '"' + s.replaceAll('"','""') + '"'; };
  const blob = new Blob(['\uFEFF', rows.map(r=>r.map(cell).join(',')).join('\r\n')], {type:'text/csv;charset=utf-8'});
  const url = URL.createObjectURL(blob), a = create('a'); a.href=url; a.download=name+'.csv'; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000);
};
function addOne(id) {
  try {
    const next = basket.map(x=>({...x})), found = next.find(x=>x.productId===id);
    if(found) found.qty++; else next.push({productId:id,qty:1});
    priceOrder(state,next); basket=next; renderBasket(); $('#alert').hidden=true;
    $('#cart-count').classList.remove('pop'); void $('#cart-count').offsetWidth; $('#cart-count').classList.add('pop');
  } catch(error) { notify(error.message,true); }
}
function productPerformance() {
  return state.products.map(p=>{ const lines=state.orders.flatMap(o=>o.items).filter(i=>i.productId===p.id); return {name:p.name,qty:lines.reduce((s,i)=>s+i.qty,0),revenue:lines.reduce((s,i)=>s+i.amount,0)}; });
}
function chart(selector, items, key, format) {
  const el=$(selector); el.replaceChildren(); const max=Math.max(1,...items.map(p=>p[key]));
  items.forEach((p,i)=>{ const row=create('div','chart-row'); const label=create('div','chart-label'); label.append(create('strong','',p.name),create('b','',format(p[key]))); const track=create('div','stock-bar'), bar=create('div','stock-fill tone-'+i); bar.style.width=(p[key]/max*100)+'%'; track.append(bar); row.append(label,track); el.append(row); });
}
function applyFilters() {
  const q=$('#order-search').value.trim().toLowerCase(), status=$('#invoice-filter').value;
  [...$('#orders-body').rows].forEach((row,i)=>{ const o=state.orders[i]; if(!o)return; const has=state.invoices.some(x=>x.orderId===o.id); row.hidden=!row.textContent.toLowerCase().includes(q)||(status==='pending'&&has)||(status==='done'&&!has); });
  $('#orders-empty').hidden=[...$('#orders-body').rows].some(r=>!r.hidden); $('#orders-empty').textContent=state.orders.length?'No orders match your filters.':'No orders yet. Create one in Overview.';
  const iq=$('#inventory-search').value.trim().toLowerCase(), stock=$('#stock-filter').value;
  [...$('#inventory-body').rows].forEach((row,i)=>{ const p=state.products[i]; row.hidden=!row.textContent.toLowerCase().includes(iq)||(stock==='low'&&p.stock>5)||(stock==='out'&&p.stock!==0); });
  const aq=$('#audit-search').value.trim().toLowerCase(), kind=$('#event-filter').value;
  [...$('#audit-list').children].forEach((row,i)=>{row.hidden=!row.textContent.toLowerCase().includes(aq)||(kind!=='all'&&state.events[i].type!==kind);});
  $('#audit-empty').hidden=[...$('#audit-list').children].some(r=>!r.hidden); $('#audit-empty').textContent=state.events.length?'No events match your filters.':'No events yet. Create an order to add the first event.';
}
function renderExtras() {
  const cards=$('#product-cards'); cards.replaceChildren();
  state.products.forEach((p,i)=>{const btn=create('button','product-card tone-'+i); btn.type='button'; btn.disabled=p.stock===0; btn.setAttribute('aria-label','Add one '+p.name+' to basket'); const visual=create('div','product-art'); visual.innerHTML=art[i]; const name=create('strong','',p.name), price=create('span','product-price',formatMoney(p.price)), bottom=create('div','product-bottom'); bottom.append(create('span','stock-chip',p.stock===0?'Sold out':p.stock+' in stock'),create('span','product-plus','+')); btn.append(visual,name,price,bottom); btn.addEventListener('click',()=>addOne(p.id));cards.append(btn);});
  $('#stock-value').textContent=formatMoney(state.products.reduce((s,p)=>s+p.stock*p.price,0));
  const rate=state.orders.length?Math.round(100*state.invoices.length/state.orders.length):0;
  $('#invoice-rate').textContent=rate+'%'; $('#invoice-progress').style.width=rate+'%'; $('#invoice-detail').textContent=state.invoices.length+' of '+state.orders.length+' orders invoiced';
  $('#low-count').textContent=state.products.filter(p=>p.stock<=5).length;
  const perf=productPerformance(); chart('#revenue-chart',perf,'revenue',formatMoney); chart('#units-chart',perf,'qty',String);
  applyFilters();
}
['order-search','invoice-filter','inventory-search','stock-filter','audit-search','event-filter'].forEach(id=>{ const el=$('#'+id); el.addEventListener(el.tagName==='SELECT'?'change':'input',applyFilters); });
$('#sample-order').addEventListener('click',()=>{const next=state.products.filter(p=>p.stock>0).slice(0,2).map(p=>({productId:p.id,qty:Math.min(p.stock,2)}));if(!next.length)return notify('All products are out of stock. Reset to try again.',true); changeView('overview');basket=next;$('#customer').value='Studio Sample';renderBasket();notify('Sample basket loaded. Review it, then create the order.');});
$('#quick-reset').addEventListener('click',()=>$('#reset').click());
$('#theme-toggle').addEventListener('click',()=>{const dark=document.documentElement.dataset.theme!=='dark';document.documentElement.dataset.theme=dark?'dark':'light';$('#theme-toggle').setAttribute('aria-pressed',String(dark));try{localStorage.setItem('alberth-demo-theme',dark?'dark':'light');}catch{}});
try{if(localStorage.getItem('alberth-demo-theme')==='dark'){document.documentElement.dataset.theme='dark';$('#theme-toggle').setAttribute('aria-pressed','true');}}catch{}
$('#export-orders').addEventListener('click',()=>csv('demo-orders',[['Order ID','Customer','Created','Items','Total IDR','Invoice'],...state.orders.map(o=>[o.id,o.customer,o.createdAt,o.items.map(i=>i.name+' x '+i.qty).join('; '),o.total,state.invoices.find(i=>i.orderId===o.id)?.id||'Pending'])]));
$('#export-stock').addEventListener('click',()=>csv('demo-inventory',[['SKU','Product','Price IDR','Stock'],...state.products.map(p=>[p.sku,p.name,p.price,p.stock])]));
$('#export-audit').addEventListener('click',()=>csv('demo-events',[['Event','Order ID','Date','Detail'],...state.events.map(e=>[e.type,e.orderId,e.at,e.detail])]));
$('#export-analytics').addEventListener('click',()=>csv('demo-performance',[['Product','Units sold','Revenue IDR'],...productPerformance().map(p=>[p.name,p.qty,p.revenue])]));
document.body.dataset.view='overview';

renderAll();
if (!persistenceAvailable) notify('Demo is running in memory only.', true);

for(const [i,metric] of [...document.querySelectorAll('#view-overview .metrics article')].entries()){
 const target=['analytics','orders','orders','inventory'][i];
 if(!target)continue;metric.classList.add('metric-route');metric.tabIndex=0;metric.setAttribute('role','link');metric.title='Open '+target;
 const open=()=>{changeView(target);if(i===2||i===1){$('#invoice-filter').value=i===2?'done':'all';$('#order-search').value='';applyFilters()}$('#page-title').tabIndex=-1;$('#page-title').focus({preventScroll:true});$('#main').scrollIntoView({block:'start'})};
 metric.onclick=open;metric.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}
}

import {reconcile} from './reconcile.mjs';
{
 const bills=$('#bill-text'),paid=$('#paid-text'),form=$('#match-form'),box=$('#match-result'),scope=$('#match-scope'),search=$('#match-search'),msg=$('#match-message');
 const rupiah=n=>n===null?'—':'Rp'+n.toLocaleString('id-ID');
 let ledger=[],found=[],page=0,version=0;
 function clearResult(){box.hidden=true;msg.textContent='';ledger=[];found=[];$('#match-table').replaceChildren();$('#match-kpis').replaceChildren()}
 function draw(){
  const q=search.value.trim().toLowerCase();
  found=ledger.filter(r=>(scope.value==='All'||(scope.value==='Exceptions'?r.status!=='Matched':r.status===scope.value))&&(!q||[r.id,...r.refs].some(x=>x.toLowerCase().includes(q))));
  const list=$('#match-table');list.replaceChildren();
  for(const r of found.slice(page*40,page*40+40)){
   const tr=create('tr');for(const col of [r.id,rupiah(r.total),rupiah(r.paid),rupiah(r.diff),r.status,r.refs.join(', ')||'—'])tr.append(create('td',col===r.status&&r.status!=='Matched'?'attention':'',col));list.append(tr)
  }
  $('#match-prev').disabled=page===0;$('#match-next').disabled=(page+1)*40>=found.length;
  $('#match-count').textContent=found.length?(page*40+1)+'–'+Math.min(found.length,(page+1)*40)+' of '+found.length:'No matching records';
  $('#match-export').disabled=!found.length
 }
 form.oninput=clearResult;
 form.onreset=()=>{version++;clearResult();search.value=''};
 for(const [key,field] of [['bill',bills],['paid',paid]]){
  const el=$('#'+key+'-file');
  el.onchange=async()=>{
   const file=el.files[0];if(!file)return;clearResult();
   const id=version;el.value='';field.value='';field.readOnly=true;el.disabled=true;
   try{
    if(file.size>3000000)throw Error();const raw=await file.text();if(id===version)field.value=raw
   }catch{msg.textContent='Use a UTF-8 CSV or TSV up to 3 MB.'}finally{field.readOnly=false;el.disabled=false}
  }
 }
 $('#match-example').onclick=()=>{
  if((bills.value||paid.value)&&!confirm('Replace both inputs with a practice example?'))return;
  form.reset();bills.value='Invoice,Total IDR\nINV-01,142000\nINV-02,350000\nINV-03,80000\nINV-04,65000';
  paid.value='Invoice,Payment ID,Amount IDR\nINV-01,P1,90000\nINV-01,P2,52000\nINV-02,P3,300000\nINV-03,P4,85000\nINV-05,P5,120000';form.requestSubmit()
 };
 form.onsubmit=e=>{
  e.preventDefault();clearResult();
  try{ledger=reconcile(bills.value,paid.value)}catch(err){msg.textContent=err.message;return}
  const matched=ledger.filter(r=>r.status==='Matched').length;
  const sum=sign=>ledger.reduce((n,r)=>n+(r.diff!==null&&r.diff*sign>0n?r.diff*sign:0n),0n);
  const kpis=$('#match-kpis');
  for(const [name,v] of [['Matched',matched],['Check',ledger.length-matched],['Outstanding',rupiah(sum(1n))],['Overpaid',rupiah(sum(-1n))]]){
   const cell=create('div');cell.append(create('small','',name),create('b','',String(v)));kpis.append(cell)
  }
  box.hidden=false;page=0;scope.value=ledger.length===matched?'All':'Exceptions';search.value='';draw();box.scrollIntoView({block:'nearest'})
 };
 scope.onchange=search.oninput=()=>{page=0;draw()};
 $('#match-next').onclick=()=>{page++;draw()};$('#match-prev').onclick=()=>{page--;draw()};
 $('#match-export').onclick=()=>csv('reconciliation',[['Invoice','Total IDR','Paid IDR','Balance IDR','Status','Payment IDs'],...found.map(r=>[r.id,r.total??'',r.paid,r.diff??'',r.status,r.refs.join(' | ')])]);
 const navigate=()=>changeView(location.hash==='#reconcile'?'match':'overview');
 if(location.hash==='#reconcile')navigate();window.addEventListener('hashchange',navigate)
}
