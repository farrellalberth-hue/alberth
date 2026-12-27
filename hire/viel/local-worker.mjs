// A dedicated worker keeps token generation off the interface thread.
let pipelineReady;
async function init(){
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
 env.allowLocalModels=false;
 env.backends.onnx.wasm.numThreads=1;
 env.backends.onnx.wasm.proxy=false;
 env.useBrowserCache=true;
 let last=-1;
 pipelineReady=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{
  dtype:'q8',device:'wasm',progress_callback:d=>{
   if(d.file?.endsWith('onnx')&&d.status==='progress'){
     const n=Math.floor(d.progress||0);if(last!==n){postMessage({progress:'Loading Qwen · '+n+'%'});last=n}
   }else if(d.status==='done'&&d.file?.endsWith('onnx'))postMessage({progress:'Initializing inference…'})
  }});
}
self.onmessage=async({data:{id,messages}})=>{
 try {
  if(!pipelineReady)await init();
  if(!messages)return postMessage({id,ready:true});
  let result=await pipelineReady(messages,{max_new_tokens:240,do_sample:false,repetition_penalty:1.12,return_full_text:false});
  let out=result[0]?.generated_text;
  if(Array.isArray(out))out=out.at(-1)?.content;
  if(typeof out!=='string'||!out.trim())throw Error('The local model returned no text.');
  postMessage({id,answer:out.trim()})
 }catch(e){postMessage({id,problem:String(e?.message||'Could not start the model.').slice(0,240)})}
};
