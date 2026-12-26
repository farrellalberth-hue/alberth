// In a private project at script.google.com, enable the Drive API (Services +).
// Run install once. In Gmail label only applications "CareerIntake".
// Optional: set FORM_ID to a form you own with a CV file-upload question.
const DEST='YOUR_ENDPOINT', SECRET='YOUR_INGEST_TOKEN', FORM_ID='';
function install(){
 if(!GmailApp.getUserLabelByName('CareerIntake'))GmailApp.createLabel('CareerIntake');
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='collectCVs'))ScriptApp.newTrigger('collectCVs').timeBased().everyMinutes(10).create();
 collectCVs()
}
function sendCV(blob,id,source){
 const props=PropertiesService.getScriptProperties();
 const hash=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,id));
 if(props.getProperty(hash))return false;
 if(blob.getBytes().length>12000000||!/[.](pdf|txt)$/i.test(blob.getName()))return false;
 let text='';
 if(/\.txt$/i.test(blob.getName()))text=blob.getDataAsString();
 else{
  const doc=Drive.Files.create({name:'Temporary CV conversion',mimeType:'application/vnd.google-apps.document'},blob,{fields:'id'});
  try{text=DocumentApp.openById(doc.id).getBody().getText()}finally{Drive.Files.remove(doc.id)}
 }
 const res=UrlFetchApp.fetch(DEST,{method:'post',headers:{Authorization:'Bearer '+SECRET},contentType:'application/json',followRedirects:false,payload:JSON.stringify({id:hash,source,name:blob.getName(),text:text.trim().slice(0,22000)||'[NO TEXT]'})});
 if(res.getResponseCode()===200)props.setProperty(hash,'1');
 return true
}
function collectCVs(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(5000))return;
 try{
 let count=0;
 const props=PropertiesService.getScriptProperties(),label=GmailApp.getUserLabelByName('CareerIntake'),start=Number(props.getProperty('cursor')||0);
 let threads=label.getThreads(start,35);
 for(let thread of threads)for(let email of thread.getMessages()){
  const files=email.getAttachments({includeInlineImages:false});
  for(let i=0;i<files.length;i++)if(sendCV(files[i],email.getId()+'#'+i,'Gmail')&&++count>=12)return;
 }
 props.setProperty('cursor',threads.length<35?'0':String(start+threads.length));
 if(FORM_ID)for(const response of FormApp.openById(FORM_ID).getResponses()){
  for(let item of response.getItemResponses())if(item.getItem().getType()===FormApp.ItemType.FILE_UPLOAD){
   for(const file of item.getResponse()){
    if(sendCV(DriveApp.getFileById(file).getBlob().setName(DriveApp.getFileById(file).getName()),response.getId()+'#'+file,'Google Forms')&&++count>=16)return
   }
  }
 }
 }finally{lock.releaseLock()}
}
