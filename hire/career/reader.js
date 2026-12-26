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