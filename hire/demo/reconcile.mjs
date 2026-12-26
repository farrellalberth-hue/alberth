// Local CSV reconciliation. Each file contains one currency, whole rupiah.
// A payment ID must be unique even across invoices. Never guess duplicate matches.
function parse(text,side){
 if(text.length>3000000)throw Error(side+' file exceeds 3 MB.');
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 const delim=text.split('\n',1)[0].includes('\t')?'\t':text.split('\n',1)[0].includes(';')?';':',';
 let quoted=false,closed=false,f='',row=[],rows=[];
 for(let i=0;i<=text.length;i++){
  const c=text[i]||'\n';
  if(quoted){
   if(c!=='"')f+=c;
   else if(text[i+1]==='"'){f+=c;i++}
   else{quoted=false;closed=true}
  }else if(c===delim||c==='\n'){
   row.push(f.trim());f='';closed=false;
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[];if(rows.length>15001)throw Error('Use at most 15,000 rows per file.')}
  }else if(c==='"'&&!f&&!closed)quoted=true;
  else if(closed||c==='"')throw Error('Invalid CSV quoting in '+side+'.');
  else f+=c
 }
 if(quoted)throw Error('Unclosed quotation mark in '+side+'.');
 const head=(rows.shift()||[]).map(x=>x.toLowerCase().replace(/\s+/g,' '));
 const find=names=>{let matches=head.map((h,i)=>names.includes(h)?i:-1).filter(i=>i!==-1);
  if(matches.length!==1)throw Error(side+' requires exactly one '+names[0]+' column.');return matches[0]};
 const col=find(['invoice','invoice id','invoice no','invoice number','nomor faktur']);
 const isPayment=side==='Payments',amount=find(isPayment?['amount idr','amount','paid','payment amount','jumlah']:['total idr','total','invoice total','nilai faktur']);
 const payment=isPayment?find(['payment id','transaction id','reference','id pembayaran']):-1;
 const seen=new Set();
 return rows.map((r,i)=>{
  const id=r[col],pid=isPayment?r[payment]:id,am=r[amount],label=side+' row '+(i+2);
  if(r.length!==head.length||!id||!pid||/^pending$/i.test(id)||[id,pid].some(k=>k.length>128||/[\r\n\t]/.test(k)))throw Error(label+' needs a valid invoice, reference and matching columns.');
  if(!/^-?\d{1,16}$/.test(am)||(!isPayment&&BigInt(am)<=0n)||BigInt(am)===0n)throw Error(label+' needs whole rupiah without currency symbols or separators. Use positive invoice totals and non-zero payments.');
  if(seen.has(pid))throw Error(label+' repeats '+(isPayment?'payment':'invoice')+' ID '+pid+'. Resolve the duplicate before continuing.');
  seen.add(pid);
  return {id,pid,amount:BigInt(am)}
 })
}
export function reconcile(bills,receipts){
 const invoices=parse(bills,'Invoices'),payments=parse(receipts,'Payments'),book=new Map();
 if(!invoices.length)throw Error('Include at least one issued invoice.');
 for(const record of invoices)book.set(record.id,{id:record.id,total:record.amount,paid:0n,refs:[]});
 for(const line of payments){
  if(!book.has(line.id))book.set(line.id,{id:line.id,total:null,paid:0n,refs:[]});
  const row=book.get(line.id);row.refs.push(line.pid);row.paid+=line.amount;
 }
 return [...book.values()].map(r=>{
  const diff=r.total===null?null:r.total-r.paid;
  return {...r,diff,status:diff===null?'No invoice':!r.refs.length?'No payment':diff===0n?'Matched':diff<0n?'Overpaid':'Short'}
 })
}
