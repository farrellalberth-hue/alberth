// Paired public data and private checks. Nothing in the private stages leaves the device.
import {amount,pct,marketReport,dateKey} from './engine.mjs';
import {snapshot} from '../wealth-lab/ledger.mjs';
export const symbols=['BTC','ETH','SOL','BNB','XRP','AVAX','DOGE','ADA'];
export const defaults={watch:['BTC','ETH','SOL'],wealth:false,todos:false,auto:false};
export function tasks(notes){
 const out=[];
 for(const n of notes)for(const str of n.text.split(/\r?\n/)){
  let line=str.trim().replace(/^[-*] (?=TODO)/i,'');
  if(/^(?:[-*] \[ \]|(?:todo|deadline|follow up|tugas|ingatkan)\b)/i.test(line)&&out.length<10)out.push(line.slice(0,190))
 }
 return out
}
export async function briefing({cfg,notes,proposal,api,daily,book=snapshot,add=()=>{}}){
 const alerts=[],sections=[],sources=[],watched=symbols.filter(t=>cfg.watch.includes(t));
 const board=await daily().catch(()=>null);
 if(!board)alerts.push('News feeds unavailable.');
 else{
  const down=board.health.filter(t=>!t.ok).map(x=>x.name);
  add('PULSE · Source health',board.health.filter(t=>t.ok).length+' of '+board.health.length+' feeds available.');
  if(down.length)alerts.push('Check '+down.join(', ')+'.');
  const news=board.news.slice(0,4);
  if(news.length){
   const evidence=news.map(x=>x.source+' · '+x.date.slice(0,16)+'\n'+x.title).join('\n\n');
   add('ROBIN · Latest publications',evidence);
   sections.push('Policy releases\n'+evidence);
   for(let n of news)sources.push({name:n.source+' · '+n.title,url:n.url})
  }else alerts.push('No releases returned today.')
 }
 if(watched.length){
  const quotes=await Promise.allSettled(watched.map(s=>api('market',null,'&symbol='+s)));
  const data=[];
  for(let [i,q] of quotes.entries()){
   try{marketReport([q.value]);data.push(q.value)}catch{alerts.push(watched[i]+' observations incomplete.')}
  }
  if(data.length){
   const result=marketReport(data),worst=[...result.rows].sort((a,b)=>a.draw-b.draw)[0];
   add('KAIDO · Weekly screen',result.summary);add('ZORO · Trend',result.trend);add('KATAKURI · Risk',result.risk);
   sections.push('Market screen\n'+result.summary+'\n\n'+result.trend+'\n\nLargest drawdown in the observed daily closes · '+worst.pair+' '+pct(worst.draw)+' over '+worst.arr.length+' sessions.');
   sources.push(...result.rows.map(x=>({name:x.pair+' · '+x.provider+' · '+x.stamp+' UTC',url:x.url})))
  }
 }
 if(cfg.wealth){
  try{
   const data=book();if(!data.rows.length)alerts.push('Wealth has no balances on this device.');
   else if(data.missing.length)alerts.push('Incomplete Wealth balances. Add missing prices.');
   else{
    if(data.rows.some(x=>x.auto&&(!x.quoted||Date.now()-x.quoted>180000)))alerts.push('Wealth includes saved or manual prices.');
    const due=data.rows.filter(x=>x.kind==='debt'&&x.due&&x.value>0&&x.due<=dateKey()).length;
    let value='Net worth '+amount(data.net)+' · Cash '+amount(data.cash)+' · Debt '+amount(data.debt)+'\nLiabilities due by today · '+due;
    add('JIMBE · Saved balances',value);sections.push('Personal balance sheet\n'+value)
   }
  }catch{alerts.push('Unable to read the local Wealth register.')}
 }
 if(cfg.todos){
  const checks=tasks(notes);
  add('MAT · Memory',checks.length+' open reminders from '+notes.length+' notes.');
  sections.push('Reminders\n'+(checks.join('\n')||'No unchecked items. Start a note with TODO or - [ ] to add one.'))
 }
 if(proposal){add('FORGE · Approval request',proposal.name+' · '+proposal.title);sections.push('Owner decision\n'+proposal.name+' · '+proposal.title+'. Open Team to review the request.')}
 add('TRACE · Source review',alerts.length?alerts.join('\n'):sources.length+' linked sources. Personal checks ran locally.');
 return {answer:'Owner briefing · '+dateKey()+' WIB\n\n'+(sections.join('\n\n')||'No requested inputs were available.'),warning:alerts.join(' '),sources}
}
