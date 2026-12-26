(()=>{
 const root=document.currentScript.src; let pdfjs, revision=0;
 const asset=async name=>{
   const res=await fetch(new URL('./pdfjs/'+name+'.bin',root));
   if(!res.ok)throw Error('File reader unavailable. Paste your résumé text instead.');
   const bytes=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
   return URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
 };
 const engine=async()=>{
   const [api,worker]=await Promise.all([asset('pdf'),asset('pdf.worker')]);
   const mod=await import(api);mod.GlobalWorkerOptions.workerSrc=worker;return mod
 };
 async function extract(f){
   if(!('DecompressionStream' in window))throw Error('This browser needs plain text. Copy and paste your résumé instead.');
   if(f.size>12*1024*1024)throw Error('Choose a PDF below 12 MB.');
   const pdf=await(pdfjs??=engine().catch(e=>{pdfjs=null;throw e}));
   const task=pdf.getDocument({data:new Uint8Array(await f.arrayBuffer()),disableFontFace:true,isEvalSupported:false,enableXfa:false,useWorkerFetch:false,maxImageSize:0});
   try{
     const doc=await task.promise;
     if(doc.numPages>25)throw Error('Please choose a résumé with 25 pages or fewer.');
     const pages=[];
     for(let n=1;n<=doc.numPages;n++){
       const page=await doc.getPage(n);
       const body=await page.getTextContent();
       pages.push(body.items.map(i=>i.str==null?'':i.str+(i.hasEOL?'\n':' ')).join('').trim());
       page.cleanup()
     }
     const result=pages.join('\n').trim();
     if(!result)throw Error('No selectable text found. Paste the text of a scanned résumé.');
     return result
   }finally{await task.destroy()}
 }
 window.readDocument=extract;
})();
// Read only the document text from a DOCX. Do not load linked media or macros.
window.readDocx=async file=>{
 if(file.size>12000000)throw Error('Too large');
 const data=await file.arrayBuffer(),dv=new DataView(data);
 const u16=i=>dv.getUint16(i,true),u32=i=>dv.getUint32(i,true);
 let tail=data.byteLength-22;
 while(tail>=Math.max(0,data.byteLength-65557)&&u32(tail)!==0x06054b50)tail--;
 if(tail<0||u32(tail)!==0x06054b50||u16(tail+10)>2500)throw Error('Invalid DOCX');
 const dec=new TextDecoder('utf-8',{fatal:true});
 for(let p=u32(tail+16),n=0;n<u16(tail+10);n++){
  if(u32(p)!==0x02014b50)throw Error('Invalid entry');
  const name=dec.decode(new Uint8Array(data,p+46,u16(p+28)));
  if(name==='word/document.xml'){
   const compression=u16(p+10),size=u32(p+20),offset=u32(p+42);
   if(u32(offset)!==0x04034b50||(u16(p+8)&1)||u32(p+24)>8000000||![0,8].includes(compression))throw Error('Unsupported document');
   const start=offset+30+u16(offset+26)+u16(offset+28);
   const stream=new Blob([new Uint8Array(data,start,size)]).stream();
   const reader=(compression?stream.pipeThrough(new DecompressionStream('deflate-raw')):stream).getReader();
   let length=0,xml='';
   while(true){
    const chunk=await reader.read();if(chunk.done)break;
    length+=chunk.value.length;
    if(length>8000000){await reader.cancel();throw Error('Document too large')}
    xml+=dec.decode(chunk.value,{stream:true})
   }
   xml+=dec.decode();
   if(length!==u32(p+24)||/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error('Unsupported markup');
   const doc=new DOMParser().parseFromString(xml,'application/xml');
   if(doc.querySelector('parsererror')||doc.documentElement.localName!=='document')throw Error('Invalid document');
   const ns=doc.documentElement.namespaceURI;
   return Array.from(doc.getElementsByTagNameNS(ns,'p'),para=>Array.from(para.getElementsByTagNameNS(ns,'t'),t=>t.textContent).join('')).join('\n').trim()
  }
  p+=46+u16(p+28)+u16(p+30)+u16(p+32)
 }
 throw Error('Document text missing')
};
