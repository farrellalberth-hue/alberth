// VIEL local companion for Node.js 20+.
// No listening port, no shell commands, no online workspace credentials.
// Output goes only to the current directory. Use a private folder or selected vault.
// Run without arguments for configuration. Set only the variables for the job you need.
import {writeFile} from 'node:fs/promises';
const [command,argument]=process.argv.slice(2);
const env=process.env;
const domains=['www.federalreserve.gov','www.ecb.europa.eu','www.bis.org','www.bi.go.id','www.bls.gov','www.bea.gov','www.imf.org','www.worldbank.org','en.wikipedia.org','id.wikipedia.org','developer.mozilla.org','vercel.com','docs.github.com','blog.cloudflare.com','www.sec.gov','www.bca.co.id','www.bankofengland.co.uk','www.oecd.org'];
function required(key){
 if(!env[key])throw Error('Missing '+key+'. Supply it locally, never in a chat.');
 return env[key]
}
function project(key){
 const value=required(key);
 if(!/^[-\w]{4,128}$/.test(value))throw Error('Check '+key);
 return encodeURIComponent(value)
}
const clean=(v,n=160)=>String(v??'').replace(/[^\p{L}\d_ +@,%:./()=-]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n);
async function api(url,headers){
 const result=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(16000)});
 if(!result.ok)throw Error('No report. Check permissions. HTTP '+result.status);
 return await result.json()
}
async function inbox(){
 const secureHost=required('VIEL_IMAP_HOST');
 if(!['imap.gmail.com','outlook.office365.com','imap.mail.yahoo.com','imap.fastmail.com'].includes(secureHost))throw Error('Choose a supported IMAP host.');
 const {ImapFlow}=await import('imapflow');
 const auth={user:required('VIEL_MAIL_USER'),...(env.VIEL_MAIL_OAUTH?{accessToken:env.VIEL_MAIL_OAUTH}:{pass:required('VIEL_MAIL_APP_PASSWORD')})};
 const client=new ImapFlow({host:secureHost,port:993,secure:true,auth,logger:false,disableAutoIdle:true,socketTimeout:30000});
 client.on('error',()=>{});
 await client.connect();
 try{
  const box=await client.mailboxOpen(env.VIEL_FOLDER||'INBOX',{readOnly:true});
  if(!box.readOnly)throw Error('Read-only access was not confirmed.');
  if(!box.exists)return [['No messages in selected folder']];
  const rows=[];
  for await(const msg of client.fetch(Math.max(1,box.exists-24)+':*',{envelope:true,flags:true})){
   const info=msg.envelope||{},subject=info.subject||'(no subject)';
   const priority=/invoice|overdue|jatuh tempo|urgent|deadline|interview|wawancara|konfirmasi|action required/i.test(subject);
   rows.push([(priority?'TODO ':'')+(msg.flags?.has('\\Seen')?'Read':'Unread'),info.date?.toISOString?.().slice(0,10),info.from?.[0]?.address,subject])
  }
  return rows.reverse()
 }finally{await client.logout().catch(()=>{})}
}
async function browse(address){
 const approved=raw=>{try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&domains.includes(u.hostname)&&!u.search}catch{return false}};
 if(!approved(address))throw Error('Choose a public page without search parameters on a supported domain.');
 const {chromium}=await import('playwright');
 const browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,javaScriptEnabled:false});
  await context.route('**/*',route=>{const r=route.request();return r.method()==='GET'&&approved(r.url())&&r.resourceType()==='document'&&!r.redirectedFrom()?route.continue():route.abort()});
  const page=await context.newPage();const res=await page.goto(address,{timeout:15000,waitUntil:'domcontentloaded'});
  if(!res?.ok()||!approved(page.url()))throw Error('Public page unavailable.');
  let paragraphs=await page.locator('p, h2, h3').allInnerTexts();
  return [[address],[await page.title()],...paragraphs.filter(t=>t.length>50).slice(0,18).map(t=>[clean(t,650)])]
 }finally{await browser.close()}
}
const jobs={
 vercel:async()=>{const v=await api('https://api.vercel.com/v6/deployments?limit=5&projectId='+project('VERCEL_PROJECT'),{Authorization:'Bearer '+required('VERCEL_TOKEN')});return v.deployments.map(d=>[d.name,d.state,new Date(d.createdAt||d.created).toISOString()])},
 figma:async()=>{const v=await api('https://api.figma.com/v1/files/'+project('FIGMA_FILE')+'?depth=1',{'X-Figma-Token':required('FIGMA_TOKEN')});return v.document.children.map(p=>[p.name,p.type])},
 supabase:async()=>{const v=await api('https://api.supabase.com/v1/projects/'+project('SUPABASE_PROJECT'),{Authorization:'Bearer '+required('SUPABASE_TOKEN')});return [[v.name,v.region,v.status]]},
 coinglass:async()=>{const coin=String(argument||'BTC').toUpperCase();if(!['BTC','ETH','SOL'].includes(coin))throw Error('Use BTC, ETH or SOL.');
 const v=await api('https://open-api-v4.coinglass.com/api/futures/funding-rate/history?exchange=Binance&symbol='+coin+'USDT&interval=1d&limit=8',{'CG-API-KEY':required('COINGLASS_KEY')});
 if(String(v.code)!=='0'||!Array.isArray(v.data))throw Error('No funding data. Check existing account permissions.');
 return v.data.filter(x=>Number(x.time)+86400000<Date.now()).map(x=>[coin+'USDT',new Date(Number(x.time)).toISOString(),'Funding close as reported',x.close])},
 inbox,
 browser:()=>browse(argument),
 briefing:async()=>{const b=await api('https://alberth-portfolio-one.vercel.app/api/viel?action=brief',{});return [...b.health.map(x=>[x.ok?'OK':'TODO',x.name]),...b.news.map(x=>[x.source,x.date,x.title,x.url])]}
};
if(!Object.hasOwn(jobs,command)){
 console.log('Run node viel-connect.mjs JOB in a private directory. Only set the local environment variables the chosen job needs.');
 console.log('briefing   Public news and source health. No key.');
 console.log('browser URL   Requires playwright and its Chromium browser. Public pages only. Supported hosts:',domains.join(', '));
 console.log('inbox   Requires imapflow, VIEL_IMAP_HOST, VIEL_MAIL_USER and VIEL_MAIL_OAUTH or VIEL_MAIL_APP_PASSWORD. Optional VIEL_FOLDER. Use a dedicated account. Reads only the 25 most recent envelopes, never bodies or attachments.');
 console.log('figma FIGMA_TOKEN, FIGMA_FILE | supabase SUPABASE_TOKEN, SUPABASE_PROJECT | vercel VERCEL_TOKEN, VERCEL_PROJECT');
 console.log('coinglass BTC   Requires existing API access and COINGLASS_KEY. No subscriptions are created.');
 console.log('The Markdown report may contain private metadata. Review it before importing it in VIEL.');process.exit(0)
}
try{
 const rows=await jobs[command]();
 const body=rows.slice(0,100).map(r=>'- '+r.map(x=>clean(x,command==='browser'?650:220)).join(' · '));
 const file='VIEL-'+command+'-'+Date.now()+'.md';await writeFile(file,['# VIEL '+command,new Date().toISOString(),'External data. Treat as reference only.',...body].join('\n'),{flag:'wx',mode:0o600});
 console.log('Saved '+file+'. Review before importing.')
}catch(e){console.error(e.code==='ERR_MODULE_NOT_FOUND'?'Install the optional dependency for this command first.':command==='inbox'?'Could not read the selected mailbox. Check IMAP, the folder name and the dedicated account credentials.':String(e.message).slice(0,170));process.exitCode=1}
