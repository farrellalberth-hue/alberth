const $ = id => document.getElementById(id);
const controls = ['strategy', 'sample', 'costs'].map($);
const fmt = new Intl.NumberFormat('en-US', {style:'currency',currency:'USD'});
const date = new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
const pct = value => (value < 0 ? '−' : value > 0 ? '+' : '') + Math.abs(value).toFixed(2) + '%';
const money = value => fmt.format(value / 100);
const rules = [
 'Trend following uses 13- and 50-day exponential moving averages and an ADX threshold of 18.',
 'Breakout buys a close above the prior 20-day high when volume reaches its 20-day average. A close below the prior 10-day low signals an exit.',
 'Mean reversion buys when the close is at least 1.7 standard deviations below its 20-day average and RSI is at most 38. It exits on a return to the average.'
];
const cursor = $('cursor');
const panel = document.querySelector('.desk');
const fallback = document.querySelector('.fallback');
let data;
function render(){
 const [strategy,period,cost] = controls.map(control => control.selectedIndex);
 const run = data[strategy][cost][period];
 const {equity, trades} = run;
 const last = equity.length - 1;
 const ret = (equity[last]-1000000)/10000;
 const day = i => date.format(Date.parse(run.start) + i * 86400000);
 $('return').textContent = pct(ret);
 $('return').dataset.gain = ret > 0;
 $('balance').textContent = money(equity[last]);
 $('drawdown').textContent = pct(run.dd/100);
 $('trades').textContent = trades.length;
 $('fees').textContent = 'Fees & slippage ' + money(run.cost);
 $('start').textContent = day(0);
 $('end').textContent = day(last);
 $('rule-text').textContent = rules[strategy] + ' ' + ['Costs per side are 0.10% fees plus 0.05% slippage.', 'Fees and slippage are set to zero.', 'Costs per side are 0.20% fees plus 0.10% slippage.'][cost];
 const bottom = Math.min(1000000,...equity), top = Math.max(1000000,...equity);
 const floor = Math.floor(bottom/25000)*25000;
 const step = Math.max(25000, Math.ceil((top-floor)/100000)*25000);
 const lo = floor;
 const range = 4*step;
 const y = v => 1 - (v-lo)/range;
 const d = 'M' + equity.map((v,i)=> (i*1000/last).toFixed(2)+','+(240*y(v)).toFixed(2)).join(' ');
 $('curve').setAttribute('d',d);
 $('fill').setAttribute('d',d+' L1000,240 H0 Z');
 $('initial').setAttribute('d','M0 '+(240*y(1000000))+' H1000');
 $('ticks').replaceChildren(...Array.from({length:5},(_,i)=>{
   const label=document.createElement('span');
   label.textContent='$'+((lo+(4-i)*step)/100).toLocaleString('en-US');
   return label;
 }));
 function inspect(i){
  const readout=day(i)+'  ·  '+money(equity[i]);
  $('point').textContent=readout;
  cursor.setAttribute('aria-valuetext',readout);
  $('marker').style.left=(100*i/last)+'%';
  $('marker').style.setProperty('--y',(100*y(equity[i]))+'%');
 }
 cursor.max=last;
 cursor.value=last;
 cursor.oninput=()=>inspect(cursor.valueAsNumber);
 cursor.onpointermove=e=>{
  if(e.pointerType!=='mouse')return;
  const box=cursor.getBoundingClientRect();
  cursor.value=Math.round((e.clientX-box.left)/box.width*last);
  inspect(cursor.valueAsNumber);
 };
 cursor.onpointerleave=()=>{ if(document.activeElement!==cursor){cursor.value=last;inspect(last)} };
 inspect(last);
 $('log').replaceChildren(...trades.map(([entry,exit,pnl,reason])=>{
  const row=document.createElement('tr');
  for(const cell of [entry,exit,reason,money(pnl)])row.insertCell().textContent=cell;
  return row;
 }));
 $('ledger-label').textContent='Trade log ('+trades.length+')';
 $('export').onclick=()=>{
  const rows=[['entry_utc','exit_utc','net_pnl_usd','exit_rule'],...trades.map(([a,b,v,r])=>[a,b,(v/100).toFixed(2),r])];
  const blob=new Blob([rows.map(row=>row.join(',')).join('\r\n')+'\r\n'],{type:'text/csv;charset=utf-8'});
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);
  link.download='BTC-USD-'+controls.map(c=>c.value.toLowerCase().replace(/[^a-z0-9]+/g,'-')).join('-')+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
 };
}
async function load(){
 try{
  const response=await fetch('./runs.json');
  if(!response.ok)throw Error('Missing archive');
  data=await response.json();
  render();
  panel.hidden=false;
  fallback.hidden=true;
  $('example').hidden=false;
  controls.forEach(control=>control.onchange=render);
  $('example').onclick=()=>{
    controls.forEach((c,i)=>c.selectedIndex=i===0?1:0);
    render();
    $('replay').scrollIntoView({block:'start'});
    $('costs').focus({preventScroll:true});
  };
 }catch{
  $('load-note').textContent='Interactive results could not load. ';
  const retry=document.createElement('button');
  retry.textContent='Try again';
  retry.onclick=()=>{retry.disabled=true;load()};
  $('load-note').append(retry);
 }
}
load();
