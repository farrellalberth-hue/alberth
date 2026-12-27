// Read exported invoices locally. Drop customer identifiers before preparing a report.
import {dateKey,amount} from './engine.mjs';
export const salesURL='https://alberth-erp-6ec0e7d5.base44.app/penjualan';
const fields=['Invoice','Pelanggan','Tanggal','Jatuh tempo','Total IDR','Status','Hari lewat','Metode','Dibayar'];
export const salesExample=[fields.join(','),
 'INV-01,"Toko, Contoh",2026-01-01,2026-01-05,450000,Lunas,0,Transfer,2026-01-03',
 'INV-02,Sample,2026-01-03,2026-01-10,150000,Terkirim,0,,',
 'INV-03,Sample,2026-01-04,,70000,Draft,0,,',
 'INV-04,Sample,2026-01-04,,30000,Dibatalkan,0,,',
 'INV-05,Sample,2026-01-05,2026-01-15,90000,Terkirim,0,,',
 'INV-05,Sample,2026-01-05,2026-01-15,90000,Terkirim,0,,'].join('\n');
export const isSales=csv=>/^\s*"?invoice"?\s*[,;\t]\s*"?pelanggan"?/i.test(csv);
function records(src){
 if(src.length>5000000)throw Error('Export a smaller period (up to 5 MB).');
 const text=src.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 const sep=text.split('\n',1)[0].match(/[,;\t]/)?.[0];
 const out=[];let row=[],field='',quoted=false,closed=false;
 for(let i=0;i<=text.length;i++){
  const c=i===text.length?'\n':text[i];
  if(quoted){
   if(c==='"'){if(text[i+1]==='"'){field+='"';i++}else{quoted=false;closed=true}}
   else field+=c;
  }else if(c===sep||c==='\n'){
   row.push(field.trim());field='';closed=false;
   if(row.length>fields.length)throw Error('Extra columns. Use the unmodified Penjualan file.');
   if(c==='\n'){
    if(row.length>1||row[0])out.push(row);
    if(out.length>20001)throw Error('Limit each audit to 20,000 invoices.');
    row=[]
   }
  }else if(c==='"'&&!closed&&!field)quoted=true;
  else if(c==='"'||closed)throw Error('Invalid quoting in the export. Download the CSV again.');
  else field+=c;
 }
 if(quoted||out.length<2||out[0].length!==fields.length||fields.some((x,i)=>x.toLowerCase()!==out[0][i].toLowerCase()))throw Error('Use the original Penjualan export with its nine column names and at least one invoice.');
 return out.slice(1)
}
function day(s){
 if(!/^\d{4}-\d\d-\d\d$/.test(s))return null;
 const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n:null
}
export function checkSales(csv,today=dateKey()){
 const rows=records(csv),counts=new Map(),now=day(today);
 if(now===null)throw Error('Check the reporting date.');
 for(const r of rows){let k=r[0].toUpperCase();counts.set(k,(counts.get(k)||0)+1)}
 let paid=0,paidCount=0,open=0,openCount=0,late=0,lateCount=0,excluded=0,noDate=0,noPaidDate=0;
 const exceptions=[],bands=[0,0,0],priority=[];
 for(const [idx,row] of rows.entries()){
  const [ref,,date,due,raw,status,,,settled]=row, n=Number(raw),issued=day(date),deadline=day(due);
  const problem=row.length!==9||!ref?'Incomplete invoice':counts.get(ref.toUpperCase())>1?'Repeated invoice number':
   !/^\d+(?:\.0+)?$/.test(raw)||!Number.isSafeInteger(n)?'Check IDR amount':
   !['Terkirim','Lunas','Draft','Jatuh Tempo','Dibatalkan'].includes(status)?'Unknown status':
   issued===null||issued>now||due&&(deadline===null||deadline<issued)?'Check invoice dates':
   (status==='Terkirim'||status==='Jatuh Tempo')&&settled?'Payment date on open invoice':'';
  if(problem){exceptions.push('Record '+(idx+1)+' · '+problem);continue}
  if(status==='Draft'||status==='Dibatalkan'){excluded++;continue}
  if(status==='Lunas'){paid+=n;paidCount++;if(!settled||!Number.isFinite(Date.parse(settled)))noPaidDate++;continue}
  open+=n;openCount++;
  if(deadline===null){noDate++;continue}
  const days=(now-deadline)/86400000;
  if(days>0){late+=n;lateCount++;bands[days<=7?0:days<=30?1:2]+=n;priority.push({idx:idx+1,days,n})}
 }
 if(!Number.isSafeInteger(paid+open))throw Error('Totals outside the safe range. Export a shorter period.');
 const countsText=rows.length+' invoices · '+excluded+' drafts or cancellations excluded · '+exceptions.length+' records held for review.';
 const summary=paidCount+' marked paid · '+amount(paid)+'\n'+openCount+' outstanding · '+amount(open)+'\n'+lateCount+' overdue (included in outstanding) · '+amount(late);
 const aging=['1–7 days','8–30 days','Over 30 days'].map((x,i)=>x+' · '+amount(bands[i])).join('\n');
 const next=priority.sort((a,b)=>b.days-a.days||b.n-a.n).slice(0,5).map(x=>'Record '+x.idx+' · '+x.days+' days · '+amount(x.n)).join('\n');
 const review=exceptions.slice(0,25).join('\n')+(exceptions.length>25?'\nFirst 25 shown.':'');
 const warning=[exceptions.length&&'Provisional totals. All duplicate occurrences and invalid records are held out.',noDate&&noDate+' open without a due date, omitted from aging.',noPaidDate&&noPaidDate+' marked paid with no usable payment date.'].filter(Boolean).join(' ');
 const answer='Alberth ERP · Penjualan · '+today+' WIB\n'+countsText+'\n\n'+summary+'\n\nOverdue by age\n'+aging+(next?'\n\nReview oldest first\n'+next:'')+(review?'\n\nHeld for review\n'+review:'')+'\n\nRecord 1 is the first invoice after the header. Status reflects the exported rows. Aging uses the due dates as of today. Verify paid invoices against receipts before reconciling cash.';
 return {answer,warning,summary,countsText,aging,review,next,paid,open,late,bands,held:exceptions.length,excluded}
}
