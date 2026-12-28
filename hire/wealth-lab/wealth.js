import {storageKey,loadBook,validate,snapshot,day,groups,tokens,currencies} from './ledger.mjs';
const $=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const colors=['#86f2cb','#b19afa','#7baeff','#ffada6','#a8dceb','#ecb7e6','#c5e98b','#b8b2ae'];
const pages={overview:'Overview',register:'Register',markets:'Markets',stress:'Stress test',history:'History'};
const act=(a,text,cls='',icon='')=>'<button type="button" class="btn '+cls+'" data-act="'+a+'">'+(icon?ic(icon):'')+text+'</button>';
const card=(s,cl='')=>'<section class="card '+cl+'">'+s+'</section>';
let b,p,s,updated=false,busy=false,search='',filter='all',time,shock=-15,stressGroup='assets',view='kind',more=60,raw;
const fmt=(n,c)=>new Intl.NumberFormat(c==='IDR'?'id-ID':'en-US',{style:'currency',currency:c,minimumFractionDigits:0,maximumFractionDigits:c==='IDR'?0:Math.abs(n)<1?6:2}).format(n);
const money=n=>fmt(b.cc==='USD'?n/b.rate:n,b.cc),num=n=>Number(n).toLocaleString('en-US',{maximumFractionDigits:9}),date=t=>new Date(t).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'});
const stale=t=>!t||Date.now()-t>180000;
const sym=(name,icon)=>'<span class="symbol">'+(tokens.includes(name)?'<img src="../scene/tokens/'+name.toLowerCase()+'.svg" alt="">':ic(icon))+'</span>';
const line=(l,r)=>'<div class="statline"><span>'+l+'</span><b>'+r+'</b></div>';
function toast(t){if($('dialog').open&&$('msg')){$('msg').textContent=t;return}clearTimeout(time);$('toast').textContent=t;$('toast').hidden=false;time=setTimeout(()=>$('toast').hidden=true,4600)}
function load(){try{raw=localStorage.getItem(storageKey);b=validate(loadBook());s=snapshot(b);updated=false;return true}catch{$('main').innerHTML=card('<h2>Unable to read saved balances</h2><p>Check storage permissions or back up your previous data before editing. The original records are unchanged.</p>'+act('raw','Download previous data'));return false}}
function save(changes){
 try{
 if(raw!==localStorage.getItem(storageKey)||updated)throw Error('Balances changed in another tab. Close and reopen this view to use the latest copy.');
 const next=validate({...b,...changes});snapshot(next);const value=JSON.stringify(next);localStorage.setItem(storageKey,value);b=next;raw=value;return true
 }catch(e){toast(e.name==='QuotaExceededError'?'Storage full. Export a backup first.':e.message);return false}
}
const modal=(name,body)=>{$('dialogTitle').textContent=name;$('panel').innerHTML=body+'<p class="down hint" style="margin-top:10px" role="status" id="msg"></p>';if(!$('dialog').open)$('dialog').showModal()};
const done=msg=>{$('dialog').close();render();toast(msg)};
function balances(rows){return rows.map(x=>'<button class="item" data-act="edit/'+x.id+'"><div class="flex">'+sym(x.symbol,x.kind==='bank'?'wallet':x.kind==='debt'?'calendar-days':'briefcase-business')+'<div><b>'+esc(x.name)+'</b><small>'+esc(x.place)+'</small></div></div><div class="context">'+groups[x.kind]+'<small>'+esc((x.due?'Due '+x.due:x.qty!==1?num(x.qty)+' × '+fmt(x.px,x.currency):x.asof||'Set date'))+'</small></div><div class="val '+(x.kind==='debt'?'down':'')+'"><b>'+(x.unpriced?'Price needed':money(x.value*(x.kind==='debt'?-1:1)))+'</b><small>'+(x.auto&&x.quoted?(stale(x.quoted)?'Last quote · ':'Spot · ')+date(x.quoted):x.auto?'Manual fallback':fmt(x.qty*x.price,x.currency))+'</small></div>'+ic('chevron-right')+'</button>').join('')}
const quick=(kind,icon,t,d)=>'<button class="quick" data-act="add/'+kind+'">'+sym('',icon)+'<div><b>'+t+'</b><small>'+d+'</small></div></button>';
function entries(){return '<div class="two" style="margin-top:19px">'+quick('bank','wallet','Bank & cash','Account or e-wallet')+quick('stock','chart-candlestick','Investments','Stocks, funds, crypto')+quick('property','briefcase-business','Physical assets','Property, gold, vehicles')+quick('debt','calendar-days','Debt & loans','Credit cards, mortgages')+'</div>'}
function allocation(){
 const aggregate=new Map();for(let x of s.rows)if(x.kind!=='debt'&&x.value){const k=view==='kind'?groups[x.kind]:x.place;aggregate.set(k,(aggregate.get(k)||0)+x.value)}
 let parts=[...aggregate].sort((a,c)=>c[1]-a[1]);if(parts.length>6)parts=[...parts.slice(0,5),['Remaining assets',parts.slice(5).reduce((a,c)=>a+c[1],0)]];
 let start=0;
 const wheel=parts.map(([,v],i)=>{const end=start+v/s.assets*100,part=colors[i]+' '+start+'% '+end+'%';start=end;return part}).join(',')||'#384056 0% 100%';
 const rows=parts.map(([k,v],i)=>line('<span class="flex"><i class="key" style="background:'+colors[i]+'"></i>'+esc(k)+'</span>',money(v)+'<small>'+(100*v/s.assets).toFixed(1)+'%</small>')).join('');
 return '<div class="bar"><h2>Allocation</h2>'+act('view',view==='kind'?'By type ⇄':'By location ⇄','compact')+'</div><div class="mix"><div class="wheel" style="--mix:conic-gradient('+wheel+')"><div><span>'+aggregate.size+'</span><small>'+(view==='kind'?'categories':'locations')+'</small></div></div><div>'+(rows||'<div class="emptyMix"><h3>Where is your money?</h3><p class="hint">Add an asset to see how your wealth is split by type or location.</p></div>'+act('add/bank','Add a balance','','plus'))+'</div></div>'

}
function overview(){
 let due=s.rows.filter(x=>x.due&&x.value&&['debt','receivable','deposit'].includes(x.kind)).sort((a,c)=>a.due.localeCompare(c.due));
 let coins='<div class="vault" aria-hidden="true"><div class="slabs"><i></i><i></i><i><span class="plateHead"><img src="../scene/af.svg" alt=""> Wealth</span><span class="chipGold"></span><small>ALBERTH &nbsp; / &nbsp; PRIVATE</small></i></div></div>';
 const history=[...b.history].sort((a,c)=>a.date.localeCompare(c.date)).slice(-24);
 let trend='<p class="hint">Save a snapshot to start your history.</p>';
 if(history.length){
  const v=history.map(h=>h.net),hi=Math.max(...v),lo=Math.min(...v),gap=s.net-v.at(-1);
  const path=v.map((y,i)=>(i?'L':'M')+(i*175/Math.max(1,v.length-1)).toFixed(2)+' '+(hi===lo?16:29-26*(y-lo)/(hi-lo)).toFixed(2)).join(' ');
  trend='<div class="hint">'+(v.length>1?'<svg aria-label="Recent snapshots" class="spark" viewBox="0 0 176 32"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="2"/></svg>':'')+'<span class="'+(gap<0?'down':'up')+'">'+(gap>0?'+':'')+money(gap)+'</span> since '+history.at(-1).date+'</div>'
 }
 let metrics=[['Total assets',s.assets],['Liabilities',s.debt],['Liquid cash',s.cash]];
 const hero='<section class="hero opal">'+coins+'<div class="bankText"><div class="eyebrow">'+(s.missing.length?'Partial net worth':'Net worth')+' · '+b.cc+'</div><div class="balance">'+money(s.net)+'</div><p class="hint">'+(s.rows.length?s.rows.length+(s.rows.length===1?' entry':' entries')+' · '+new Set(s.rows.map(r=>r.place)).size+' '+(new Set(s.rows.map(r=>r.place)).size===1?'location':'locations')+'. Assets less liabilities.':'Your assets, less what you owe.')+'</p>'+trend+'<div class="actions">'+act('snap','Save snapshot','','calendar-days')+'<a href="#history">History ↗</a></div></div><div class="metrics">'+metrics.map(([k,v])=>'<div><small>'+k+'</small><b>'+money(v)+'</b></div>').join('')+'</div></section>';
 const holdings='<div class="bar"><h2>'+(s.rows.length?'Largest balances':'Build your register')+'</h2><a class="gold" href="#register">All entries ↗</a></div>'+(s.rows.length?'<div>'+balances([...s.rows].sort((a,c)=>c.value-a.value).slice(0,5))+'</div>':entries());
 return '<div class="row">'+hero+card(allocation())+'</div><div class="bottom"><div class="stack">'+card(holdings)+(due.length?card('<h2>Payment dates</h2>'+balances(due.slice(0,5))):'')+'</div><div class="stack">'+card('<div class="bar"><h2>Market watch</h2><a class="gold" href="#markets">Markets ↗</a></div>'+spots(tokens.slice(0,3)))+card('<h2>Risk check</h2>'+line('Debt / assets',s.assets?(100*s.debt/s.assets).toFixed(1)+'%':'—')+line('Cash less debt',money(s.cash-s.debt))+'<a href="#stress" class="btn">Test a change ↗</a>')+'</div></div>'
}
function spots(list){return list.map(t=>{const q=b.prices[t];return '<div class="spot"><div class="flex">'+sym(t)+'<a target="_blank" rel="noopener" href="https://www.tradingview.com/chart/?symbol=COINBASE%3A'+t+'USD">'+t+' ↗</a></div><div><b>'+(q?fmt(q.usd,'USD'):'—')+'</b><small>'+(q?(stale(q.at)?'Saved · ':'')+date(q.at):busy?'Updating…':'No price')+'</small></div>'+(!['USDC','BNB'].includes(t)?'<button class="graphLink" data-chart="'+t+'" aria-label="Open '+t+' chart" title="Interactive chart"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 3v18h20M7 6v12m5-15v11m5-9v13M6 11h2v4H6zM11 6h2v5h-2zM16 9h2v5h-2z"/></svg></button>':'')+(p==='markets'?act('token/' +t,'Add','compact','plus'):'')+'</div>'}).join('')}
function register(){
 return card('<div class="bar"><input class="search" id="search" placeholder="Find a name, location or note" aria-label="Search register" type="search" value="'+esc(search)+'"><div class="actions">'+act('csv','Export CSV','compact','download')+act('snap','Save snapshot','compact','calendar-days')+'</div></div><div class="tabs">'+Object.entries({all:'All',bank:'Cash & banks',invest:'Investments',real:'Other assets',debt:'Liabilities',due:'Dated entries'}).map(([k,v])=>'<button data-act="tab/'+k+'" class="'+(filter===k?'on':'')+'">'+v+'</button>').join('')+'</div><div id="results"></div>')+'<div class="spacer"></div>'+card('<h2>Record another balance</h2>'+entries())
}
function results(){
 const items=s.rows.filter(x=>(filter==='all'||(filter==='due'?x.due:filter===(x.kind==='debt'?'debt':['bank','cash'].includes(x.kind)?'bank':['stock','bond','crypto','deposit'].includes(x.kind)?'invest':'real')))&&[x.name,x.notes,x.symbol,x.place,groups[x.kind]].join(' ').toLowerCase().includes(search.toLowerCase()));
 $('results').innerHTML='<div class="hint">'+items.length+' entries · '+money(items.reduce((a,x)=>a+(x.kind==='debt'?-x.value:x.value),0))+' net</div>'+(items.length?'<div>'+balances(items.slice(0,more))+'</div>':'<div class="blank"><h3>'+(s.rows.length?'No matching entries':'Record your first balance')+'</h3><p>One entry per account or holding. Record loan balances separately so your net worth includes both sides.</p>'+act('add/bank','Add entry','primary','plus')+'</div>')+(items.length>more?act('more','Show more'):'')
}
function stress(){
 return '<div class="row">'+card('<div class="stack"><h2>Price change</h2><label>Exposure<select id="exposure">'+options({assets:'All assets except bank & cash',...groups},stressGroup)+'</select></label><div class="bar"><label for="range">Percentage change</label><h2 id="move"></h2></div><input id="range" type="range" min="-100" max="100" value="'+shock+'"><div class="actions">'+[-50,-20,-10,10,20].map(n=>act('move/'+n,(n>0?'+':'')+n+'%','compact')).join('')+'</div><p class="hint">All other values and exchange rates stay fixed. A rise in debt reduces net worth.</p></div>')+card('<h2>Scenario result</h2><div id="projection" aria-live="polite"></div>')+'</div>'
}
function project(){
 const before=s.rows.filter(r=>stressGroup==='assets'?!['bank','cash','debt'].includes(r.kind):r.kind===stressGroup).reduce((a,x)=>a+x.value,0);
 const delta=Math.round(before*shock/100)*(stressGroup==='debt'?-1:1);
 $('move').textContent=(shock>0?'+':'')+shock+'%';
 $('projection').innerHTML=s.missing.length?'<p class="down">Price the missing items first.</p>':line('Exposure',money(before))+line('Current net worth',money(s.net))+line('Change','<span class="'+(delta<0?'down':'up')+'">'+money(delta)+'</span>')+line('New net worth',money(s.net+delta))+(before?'':'<p class="hint">No balance in this category.</p>')
}
function historyView(){
 let h=[...b.history].sort((a,c)=>a.date.localeCompare(c.date)),base=Math.max(1,...h.map(x=>Math.abs(x.net)));
 return card('<div class="bar"><h2>Net worth over time</h2>'+act('snap','Save snapshot','primary','plus')+'</div>'+(h.length?'<div class="dist">'+h.slice(-30).map(x=>'<i class="'+(x.net<0?'down':'')+'" title="'+x.date+' · '+money(x.net)+'" style="height:'+Math.abs(x.net)/base*110+'px"></i>').join('')+'</div><small>Last 30 observations · Mint above zero, red below zero. Height shows magnitude.</small>'+h.reverse().map(x=>'<div class="spot"><div>'+x.date+'<small>Assets '+money(x.assets)+' · Debt '+money(x.debt)+'</small></div><b>'+money(x.net)+'</b></div>').join(''):'<div class="blank"><h3>Start a timeline</h3><p>Save today’s net worth when your register is up to date. Snapshots are recorded in rupiah. Dollar views use your current conversion rate.</p></div>'))
}
function render(){
 if(!b)return;s=snapshot(b);
 const screen=location.hash.slice(1);p=Object.hasOwn(pages,screen)?screen:screen==='holdings'?'register':screen==='scenario'?'stress':'overview';
 $('currency').textContent=b.cc+' ⇄';
 $('nav').innerHTML=Object.entries(pages).map(([k,v])=>'<a '+(p===k?'class="on" aria-current="page" ':'')+'href="#'+k+'">'+v+'</a>').join('');
 const heading={overview:['Wealth <em>overview.</em>','Your accounts, investments and debts at a glance.'],register:['Asset <em>register.</em>','Select an entry to view its details, update the balance or remove it.'],markets:['Market <em>watch.</em>','Coinbase Exchange · USD per token. Saved quotes show the last observation.'],stress:['Stress <em>test.</em>','See how a change affects net worth without editing the register.'],history:['Wealth <em>history.</em>','One snapshot per day in Jakarta time. Amounts include deposits and withdrawals.']}[p];
 const note=(s.missing.length?'<p class="down">Incomplete totals. Set a price for '+s.missing.map(x=>esc(x.name)).join(', ')+'.</p>':'')+(s.rows.some(r=>r.auto&&stale(r.quoted))?'<p class="hint">Some token values use saved or manual prices. <a class="gold" href="#markets">Check quotes ↗</a></p>':'');
 $('main').innerHTML='<div class="enter"><div class="bar heading"><div><div class="dateTag">'+new Date().toLocaleDateString('en-GB',{timeZone:'Asia/Jakarta',weekday:'long',day:'numeric',month:'short',year:'numeric'})+' · WIB</div><h1>'+heading[0]+'</h1><p class="hint">'+heading[1]+'</p></div><div class="actions">'+(p==='markets'?act('sync',busy?'Updating…':'Refresh','', 'refresh-cw'):act('add/debt','Add liability'))+act('add/bank','Add asset','primary','plus')+'</div></div>'+(note?'<div style="margin-bottom:16px">'+note+'</div>':'')+({overview,register,markets:()=>card('<div class="bar marketCaption"><h2>Spot prices</h2><small>Open a chart for candles and Fibonacci tools.</small></div>'+spots(tokens)),stress,history:historyView}[p]())+'</div>';
 $('stamp').textContent='Saved in this browser · 1 USD = '+num(b.rate)+' IDR · Manual rate';
 if(p==='register'){results();$('search').oninput=e=>{search=e.target.value;more=60;results()}}
 if(p==='stress'){$('exposure').onchange=e=>{stressGroup=e.target.value;project()};$('range').oninput=e=>{shock=Number(e.target.value);project()};project()}
}
function options(map,k){return Object.entries(map).map(([key,v])=>'<option value="'+esc(key)+'" '+(key===k?'selected':'')+'>'+esc(v)+'</option>').join('')}
const choices=list=>Object.fromEntries(list.map(k=>[k,k]));
function edit(x={},kind='bank',token=''){
 if(x.qty!==1&&x.id&&!['crypto','stock','gold','bond','other'].includes(x.kind))x={...x,price:x.qty*x.price,qty:1};
 const k=x.kind||kind,cc=x.currency||(k==='crypto'?'USD':'IDR'),ticker=x.symbol||token||'BTC';
 const field=(title,id,value='',type='text',extra='')=>'<label id="label-'+id+'">'+title+'<input type="'+type+'" id="'+id+'" value="'+esc(value)+'" '+extra+'></label>';
 modal(x.id?'Edit balance':k==='debt'?'New liability':'New asset','<form id="editor" class="stack">'+
 '<label>Type<select id="kind">'+options(groups,k)+'</select></label><label id="coinField">Token<select id="ticker">'+options({...choices(tokens),'':'Other · enter price manually'},ticker)+'</select></label>'+
 '<div class="two">'+field('Name','name',x.name||token,'text','required maxlength="85" placeholder="e.g. Savings"')+field('Bank, broker or location','place',x.place,'text','required maxlength="100" placeholder="e.g. BCA"')+'</div>'+
 '<label id="autoField" class="check"><input type="checkbox" id="auto" '+((x.auto??k==='crypto')?'checked':'')+'>Use the latest available USD quote</label>'+
 '<div class="two"><label>Currency<select id="fxcc">'+options(choices(currencies),cc)+'</select></label>'+field('IDR per unit of currency','fx',x.fx||1,'number','required step="any" min="0.00000001"')+'</div>'+
 '<div class="two">'+field('Units held','qty',x.qty||1,'number','required step="any" min="0.000000000001"')+field('<span id="what">Balance</span>','price',x.price??'','number','required step="any" min="0" placeholder="Enter amount"')+'</div>'+
 '<div class="two">'+field('Valuation date','asof',x.asof||day(),'date','required max="'+day()+'"')+field('Due or maturity date','due',x.due,'date')+'</div>'+
 '<div class="two">'+field('Annual rate (%)','apr',x.apr??'','number','min="0" max="10000" step="any"')+field('Last four digits (optional)','suffix',x.suffix||'','text','inputmode="numeric" pattern="[0-9]{4}" maxlength="4"')+'</div>'+
 '<label>Notes<textarea id="notes" rows="2" maxlength="900" placeholder="Purpose, owner or repayment terms">'+esc(x.notes)+'</textarea></label><small>Use an account nickname. Never store full numbers, PINs, recovery phrases or passwords.</small><div class="bar"><b id="value"></b><button class="btn primary">Save balance</button></div>'+(x.id?act('remove/'+x.id,'Remove entry','down'):'')+'</form>');
 const read=()=>({id:x.id||crypto.randomUUID(),kind:$('kind').value,name:$('name').value.trim(),place:$('place').value.trim(),currency:$('fxcc').value,fx:Number($('fx').value),price:Number($('price').value),qty:Number($('qty').value),auto:$('kind').value==='crypto'&&$('auto').checked&&!!$('ticker').value,symbol:$('kind').value==='crypto'?$('ticker').value:'',asof:$('asof').value,due:$('due').value,notes:$('notes').value.trim(),suffix:$('suffix').value,apr:$('apr').value});
 function calc(e){
 const type=$('kind').value,coin=type==='crypto',debt=type==='debt',multi=['crypto','stock','gold','bond','other'].includes(type),live=coin&&$('auto').checked&&!!$('ticker').value;
 if(e?.target.id==='kind'){if(coin){$('auto').checked=true;$('fxcc').value='USD'}else $('auto').checked=false;$('price').value='';$('qty').value=1;return calc()}
 if(e?.target.id==='ticker'){if(tokens.includes($('name').value))$('name').value=$('ticker').value;$('price').value=''}
 $('coinField').hidden=!coin;$('autoField').hidden=!coin||!$('ticker').value;$('label-qty').hidden=!multi;
 if(!multi)$('qty').value=1;if(live)$('fxcc').value='USD';$('fxcc').disabled=live;
 const c=$('fxcc').value;
 $('fx').disabled=['USD','IDR'].includes(c);
 if($('fx').disabled)$('fx').value=c==='USD'?b.rate:1;
 else if(e?.target.id==='fxcc')$('fx').value=x.currency===c?x.fx:'';
 $('what').textContent=live?'Fallback per unit (USD)':debt?'Outstanding principal':multi?'Price per unit':'Balance or value';
 $('label-apr').hidden=!['debt','deposit','receivable','bond'].includes(type);
 const row=read(),quote=live&&b.prices[row.symbol];$('price').required=!quote;$('price').min=quote?'0':'0.000000000001';
 const v=(quote?.usd||row.price)*row.qty*row.fx*(debt?-1:1);
 $('value').textContent=(quote?(stale(quote.at)?'Saved quote · ':'Spot · '):'')+money(v);
 }
 $('editor').oninput=calc;calc();
 $('editor').onsubmit=e=>{
 e.preventDefault();let row=read();
 if(!row.name||!row.place)return toast('Enter a name and a location.');
 if($('label-apr').hidden)row.apr='';
 if(!row.price&&!(row.auto&&b.prices[row.symbol]))return toast('Enter a value or a fallback price first.');
 let rows=x.id?b.rows.map(r=>r.id===x.id?row:r):[row,...b.rows];
 if(save({rows})){filter='all';search='';done('Balance saved on this device.');if(row.auto&&!b.prices[row.symbol])refresh()}
 }
}
function ask(t,body,label,callback){
 modal(t,'<div class="stack"><p>'+esc(body)+'</p><div class="actions">'+act('cancel','Cancel')+'<button id="yes" class="btn primary">'+label+'</button></div></div>');$('yes').onclick=callback
}
function settings(){
 modal('Settings & backups','<form class="stack" id="prefs"><div class="two"><label>USD to IDR<input required type="number" id="rate" min="1" max="10000000" step="any" value="'+b.rate+'"></label><label>Capital contributed (USD)<input required type="number" min="0" step="any" id="cost" value="'+b.capital+'"></label></div><p class="hint">The rate revalues all USD balances. Contributions are for reference only. Your net worth also includes non-investment assets and debt.</p><button class="btn primary">Save settings</button><hr><h2>Personal backup</h2><p class="hint">Records are kept in this browser. Backups contain unencrypted financial data. Keep them private.</p><div class="actions">'+act('backup','Export JSON','','download')+act('csv','Export CSV','','download')+'</div><label>Restore from a Wealth JSON backup<input type="file" accept=".json" id="restore"></label></form>');
 $('prefs').onsubmit=e=>{e.preventDefault();if(save({rate:+$('rate').value,capital:+$('cost').value}))done('Settings updated.')};
 $('restore').onchange=async e=>{try{
 let f=e.target.files[0];if(!f)return;if(f.size>5e6)throw Error('Backup too large.');
 let data=validate(JSON.parse(await f.text()));snapshot(data);
 ask('Replace this register?',data.rows.length+' entries and '+data.history.length+' snapshots will replace this browser’s records. A recovery copy will download first.','Restore',()=>{backup();if(save(data)){filter='all';search='';done('Backup restored.')}})
 }catch{toast('Invalid file. Choose a valid Wealth JSON backup under 5 MB. No records changed.')}}
}
function download(name,content,mime='application/json'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:mime+';charset=utf-8'}));a.download='wealth-'+day()+'-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6000)
}
function backup(){download('register.json',JSON.stringify(b,null,2))}
function csv(){
 let data=[['Type','Name','Location','Last four','Currency','Units','Unit value','FX to IDR','Signed IDR','Price source','As of','Due','APR','Notes'],...s.rows.map(r=>[groups[r.kind],r.name,r.place,r.suffix,r.currency,r.qty,r.px,r.fx,r.value*(r.kind==='debt'?-1:1),r.quoted?new Date(r.quoted).toISOString():r.unpriced?'Missing':'Manual',r.asof,r.due,r.apr,r.notes])];
 const cell=x=>'"'+(typeof x==='string'&&/^\s*[=+@-]/.test(x)?"'":'')+String(x??'').replace(/"/g,'""')+'"';
 download('balances.csv','\uFEFF'+data.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv')
}
function record(){
 if(!s.rows.length||s.missing.length)return toast('Add balances and fill missing prices first.');
 const date=day(),existing=b.history.some(h=>h.date===date),write=()=>{if(save({history:[...b.history.filter(h=>h.date!==date),{date,net:s.net,debt:s.debt,assets:s.assets}]}))done('Snapshot saved.')};
 if(existing||s.rows.some(x=>x.auto&&stale(x.quoted)))ask('Save today’s snapshot?',(existing?'Today’s previous snapshot will be replaced. ':'')+(s.rows.some(x=>x.auto&&stale(x.quoted))?'Some quotes are saved or manual. ':'' )+'Net worth is '+money(s.net)+'.','Save',write);else write()
}
async function refresh(manual=false){
 if(busy||!b)return;busy=true;const quotes={};
 if(p==='markets')render();
 async function get(t){
 for(const url of ['https://api.exchange.coinbase.com/products/'+t+'-USD/ticker','https://alberth-web3-wallet.vercel.app/api/market?q='+t+'-USD%2Fticker'])try{
 const res=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(4800)});if(!res.ok)continue;
 const d=await res.json(),at=Date.parse(d.time),usd=Number(d.price);
 if(Number.isFinite(usd)&&usd>0&&at&&at<Date.now()+60000&&!stale(at)){quotes[t]={at,usd};return}
 }catch{}
 }
 const list=tokens.slice();await Promise.all(Array.from({length:5},async()=>{while(list.length)await get(list.shift())}));
 busy=false;
 if(!updated&&Object.keys(quotes).length){const prices={...b.prices,...quotes};if(b.rows.some(x=>x.auto)){if(!save({prices}))return}else b.prices=prices}
 if(!updated&&['overview','markets'].includes(p))render();
 if(manual)toast(Object.keys(quotes).length+' of '+tokens.length+' quotes refreshed. Unavailable prices retain their last timestamp.')
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-act]');if(!button)return;
 const [a,k]=button.dataset.act.split('/');
 if(a==='raw')return download('previous.json',raw||localStorage.getItem('alberth-asset-ledger-v1')||'{}');
 if(!b)return;
 if(a==='add')edit({},k);
 if(a==='token')edit({},'crypto',k);
 if(a==='edit')edit(b.rows.find(x=>x.id===k));
 if(a==='remove')ask('Remove this entry?',b.rows.find(x=>x.id===k).name+' will be removed from the current register. Existing snapshots stay unchanged.','Remove',()=>{if(save({rows:b.rows.filter(x=>x.id!==k)}))done('Entry removed.')});
 if(a==='more'){more+=60;results()}
 if(a==='tab'){filter=k;more=60;render()}
 if(a==='view'){view=view==='kind'?'place':'kind';render()}
 if(a==='snap')record();
 if(a==='csv')csv();if(a==='backup')backup();
 if(a==='sync')refresh(true);
 if(a==='move'){shock=+k;$('range').value=shock;project()}
 if(a==='cancel')$('dialog').close();
});
$('close').onclick=()=>$('dialog').close();
$('dialog').onclose=()=>{if(updated&&load())render()};
$('settings').onclick=()=>{if(b)settings()};
$('currency').onclick=()=>{if(b&&save({cc:b.cc==='IDR'?'USD':'IDR'}))render()};
addEventListener('storage',e=>{if(e.key===storageKey||e.key===null){if($('dialog').open){updated=true;toast('Another tab changed the register. Reopen to get the latest values.')}else if(load())render()}});
addEventListener('hashchange',()=>{render();window.scrollTo(0,0);if(p==='markets')refresh()});
if(load()){render();refresh()}

const vaultMotion=matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)');
let frame=0;
$('main').addEventListener('pointermove',e=>{
 if(!vaultMotion.matches||frame)return;
 frame=requestAnimationFrame(()=>{frame=0;const hero=$('main').querySelector('.opal');if(!hero)return;
 const box=hero.getBoundingClientRect();
 hero.style.setProperty('--dx',(hero.contains(e.target)?((e.clientX-box.left)/box.width-.5)*20:0)+'deg');
 hero.style.setProperty('--dy',(hero.contains(e.target)?(.5-(e.clientY-box.top)/box.height)*25:0)+'deg')
 })
},{passive:true});
