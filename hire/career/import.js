/* PDF.js 5.6.205, Apache 2.0. Local copies are loaded only on PDF selection. */
(()=>{
 const input=document.querySelector('#file'), cv=document.querySelector('#cv'), status=document.querySelector('#reader'), form=document.querySelector('#compare');
 let pdfjs, revision=0;
 const asset=async name=>{
   const res=await fetch('./pdfjs/'+name+'.bin');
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
 function invalidate(){revision++;status.textContent='';form.querySelector('[type=submit],.primary').disabled=false}
 form.addEventListener('reset',invalidate);
 cv.addEventListener('input',invalidate);
 document.querySelector('#example').addEventListener('click',invalidate,true);
 input.onchange=async()=>{
   const f=input.files[0];if(!f)return;
   const run=++revision, submit=form.querySelector('.primary');
   try{
    const isPdf=/\.pdf$/i.test(f.name);
    if(!isPdf&&!/\.txt$/i.test(f.name))throw Error('Choose a PDF or TXT file.');
    if(!isPdf&&f.size>240000)throw Error('Choose a shorter text file.');
    status.textContent='Reading on your device…';submit.disabled=true;
    const text=(isPdf?await extract(f):await f.text()).trim();
    if(run!==revision)return;
    if(!text||text.length>60000)throw Error('Paste between 1 and 60,000 characters.');
    cv.value=text;document.querySelector('#report').replaceChildren();
    status.textContent='Imported '+text.split(/\s+/).length+' words. Check the extracted text before comparing.'
   }catch(e){if(run===revision)status.textContent=/^(Choose|Please|Paste|No selectable|This browser|File reader)/.test(e.message)?e.message:'Could not read the file. Use an unlocked text PDF or paste the text.'}
   finally{if(run===revision){submit.disabled=false;input.value=''}}
 };
})();
