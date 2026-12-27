// Optional Node 20+ command line utility. No listener, no shell execution.
// Set read-only environment variables in your local environment, never on Hire.
import {writeFile} from 'node:fs/promises';
const cmd=process.argv[2],env=process.env;
const jobs={
 vercel:['VERCEL_TOKEN','VERCEL_PROJECT','https://api.vercel.com/v6/deployments?limit=5&projectId=',v=>v.deployments.map(d=>[d.name,d.state,new Date(d.createdAt||d.created).toISOString()])],
 figma:['FIGMA_TOKEN','FIGMA_FILE','https://api.figma.com/v1/files/',v=>v.document.children.map(p=>[p.name,p.type])],
 supabase:['SUPABASE_TOKEN','SUPABASE_PROJECT','https://api.supabase.com/v1/projects/',v=>[[v.name,v.region,v.status]]]
};
if(!Object.hasOwn(jobs,cmd)){console.log('Usage: node viel-connect.mjs vercel | figma | supabase. Configure a read-only token and project ID for the chosen service.');for(let [k,j] of Object.entries(jobs))console.log(k,j[0],j[1]);process.exit(0)}
const [token,project,url,rows]=jobs[cmd];
if(!env[token]||!/^[-\w]{4,128}$/.test(env[project]||''))throw Error('Check '+token+' and '+project);
const result=await fetch(url+encodeURIComponent(env[project])+(cmd==='figma'?'?depth=1':''),{headers:cmd==='figma'?{'X-Figma-Token':env[token]}:{Authorization:'Bearer '+env[token]},redirect:'error',signal:AbortSignal.timeout(15000)});
if(!result.ok)throw Error('No report. Check read permissions. HTTP '+result.status);
const output=rows(await result.json()).map(row=>'- '+row.map(x=>String(x).replace(/[^\p{L}\d_ .-]/gu,' ').slice(0,90)).join(' · '));
const file='VIEL-'+cmd+'-'+Date.now()+'.md';await writeFile(file,['# '+cmd+' project status',new Date().toISOString(),...output].join('\n'),{flag:'wx',mode:0o600});console.log('Saved '+file);
