// Private Apps Script installation. Enable Drive API in Services first.
// Label only recruiting threads CareerIntake. Never share this script or its token.
// To also collect CVs from a form, set its ID and exact upload question title.
const DEST='YOUR_ENDPOINT', SECRET='YOUR_INGEST_TOKEN', FORM_ID='', CV_QUESTION='Upload your CV';
function install(){
 if(!GmailApp.getUserLabelByName('CareerIntake'))GmailApp.createLabel('CareerIntake');
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='collectCVs'))ScriptApp.newTrigger('collectCVs').timeBased().everyMinutes(10).create();
 collectCVs()
}
function reference(id){
 return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,id));
}
function sendCV(read,id,source,contact,props){
 const hash=reference(id);
 if(props.getProperty(hash))return false;
 let name=String(contact||'').slice(0,82),text='';
 try{
  const file=read(),filename=file.getName()||'Attachment';
  if(!/[.](pdf|docx|txt)$/i.test(filename)){props.setProperty(hash,'skip');return false}
  name+=(name?' · ':'')+filename;
  const blob=file.getBlob?file.getBlob().setName(filename):file;
  if(blob.getBytes().length<=12000000){
   if(/\.txt$/i.test(filename))text=blob.getDataAsString();
   else{
    const doc=Drive.Files.create({name:'Temporary CV conversion',mimeType:'application/vnd.google-apps.document'},blob,{fields:'id'});
    try{text=DocumentApp.openById(doc.id).getBody().getText()}finally{Drive.Files.remove(doc.id)}
   }
  }
 }catch(error){console.warn('Could not convert application '+hash+'. Verify the original, Google permissions and conversion quotas.')}
 // Ensure a failed conversion appears in the manual queue instead of blocking subsequent files.
 const compact=text.trim();
 const res=UrlFetchApp.fetch(DEST,{method:'post',headers:{Authorization:'Bearer '+SECRET},contentType:'application/json',followRedirects:false,payload:JSON.stringify({id:hash,source,name:name||'Application '+hash.slice(0,8),text:compact&&compact.length<=22000?compact:'[NO TEXT]'})});
 if(res.getResponseCode()!==200)throw new Error('Delivery unconfirmed. Check your intake settings.');
 props.setProperty(hash,'1');return true
}
function mailbox(props,until){
 const label=GmailApp.getUserLabelByName('CareerIntake');
 if(!label)return;
 let count=0;const start=Number(props.getProperty('cursor')||0),threads=label.getThreads(start,35);
 for(const thread of threads)for(const email of thread.getMessages()){
  if(Date.now()>until)return;
  const files=email.getAttachments({includeInlineImages:false});
  for(let i=0;i<files.length;i++)if(sendCV(()=>files[i],email.getId()+'#'+i,'Gmail',email.getFrom(),props)&&++count>=12)return;
 }
 props.setProperty('cursor',threads.length<35?'0':String(start+threads.length))
}
function formFiles(props,until){
 const form=FormApp.openById(FORM_ID);
 const allowed=form.getItems(FormApp.ItemType.FILE_UPLOAD).filter(q=>q.getTitle()===CV_QUESTION);
 if(allowed.length!==1)throw Error('Set CV_QUESTION to the unique title of the CV upload question.');
 const slot='cursor_'+reference(FORM_ID+'#'+allowed[0].getId());
 let count=0;const since=Number(props.getProperty(slot)||0);
 const responses=since?form.getResponses(new Date(since-1)):form.getResponses();
 responses.sort((a,b)=>a.getTimestamp().getTime()-b.getTimestamp().getTime());
 for(const response of responses){
  if(Date.now()>until)return;
  for(const item of response.getItemResponses())if(item.getItem().getId()===allowed[0].getId()){
   for(const file of item.getResponse()||[]){
    if(sendCV(()=>DriveApp.getFileById(file),response.getId()+'#'+file,'Google Forms',response.getRespondentEmail(),props)&&++count>=12)return
   }
  }
  props.setProperty(slot,String(response.getTimestamp().getTime()))
 }
}
function collectCVs(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return;
 try{
  const props=PropertiesService.getScriptProperties(),start=Date.now();
  try{mailbox(props,start+115000)}finally{if(FORM_ID)formFiles(props,start+250000)}
 }finally{lock.releaseLock()}
}
