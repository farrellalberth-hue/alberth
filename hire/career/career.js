(()=>{const $=id=>document.getElementById(id),clean=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');let timer;
function notify(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',5200)}
function display(el,html){el.innerHTML=html;if(matchMedia('(prefers-reduced-motion:no-preference)').matches)el.animate([{opacity:.58,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:325,easing:'ease-out'})}
function download(text,name,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1800)}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('Copied')}catch{notify('Clipboard unavailable. Select the text to copy it.')}}

const skills='React|Next.js|JavaScript|TypeScript|HTML|CSS|Tailwind|Vue|Angular|Python|Node.js|API|REST|SQL|PostgreSQL|Supabase|Git|GitHub|Vercel|AWS|Docker|Kubernetes|WebGL|Three.js|Web3|Solidity|Figma|UI|UX|wireframes|accessibility|testing|Playwright|LLM|automation|n8n|OpenAI|Excel|Power BI|Tableau|DCF|financial modeling|financial analysis|accounting|CRM|marketing|sales|communication|leadership|project management|English|Indonesian'.split('|');
const stop=new Set('this that work your have with from team skills experience role years will should their strong knowledge required responsibilities candidates working looking about also using ability build must our untuk yang atau dalam dengan kami bisa dari pada dan'.split(' '));
const norm=t=>' '+t.toLowerCase().replace(/next\.?js/g,'nextjs').replace(/node\.?js/g,'nodejs').replace(/react\.?js/g,'react').replace(/\bapis\b/g,'api').replace(/[^a-z0-9+#]+/g,' ').trim()+' ';
const has=(s,t)=>norm(t).trim()!==''&&norm(s).includes(norm(t));
function analyze(cv,job,extra){
 const words=new Map();for(const w of norm(job).trim().split(' '))if(w.length>=4&&!stop.has(w))words.set(w,(words.get(w)||0)+1);
 const terms=[...extra.split(',').map(t=>t.trim()).filter(Boolean),...skills.filter(s=>has(job,s)),...[...words].filter(x=>x[1]>1).map(x=>x[0]).slice(0,8)];
 if(!terms.length)terms.push(...[...words.keys()].slice(0,10));
 const unique=[...new Map(terms.filter(s=>norm(s).trim()).map(s=>[norm(s),s])).values()].slice(0,42);
 const lines=cv.split(/[\n•]+/).map(s=>s.trim()).filter(Boolean);
 const items=unique.map(t=>({term:t,line:lines.find(s=>has(s,t))})),hit=items.filter(v=>v.line),missing=items.filter(v=>!v.line).map(v=>v.term);
 const numbers=lines.filter(l=>/\b\d+(?:\.\d+)?(?:%|\s+(?:users?|projects?|clients?|tests?|teams?|days?|hours?|pages?|customers?|orang|jam|hari))/.test(l));
 return {hit,missing,count:items.length,numbers}
}
$('example').onclick=()=>{$('cv').value='Frontend Developer\nBuilt 12 pages in React and TypeScript.\nCreated accessible form layouts in Figma.\nTested sign-up flows with Playwright.';$('job').value='Build responsive web pages using React, TypeScript, Next.js and CSS. Work with Figma and Playwright.';$('extra').value='';$('compare').requestSubmit()};
$('file').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>60000)return notify('Choose a plain text file under 60 KB.');$('cv').value=await f.text();$('report').replaceChildren()};
$('compare').onreset=$('compare').oninput=()=>$('report').replaceChildren();
$('compare').onsubmit=e=>{e.preventDefault();
 const cv=$('cv').value.trim(),job=$('job').value.trim(),a=analyze(cv,job,$('extra').value);if(!cv||!job||!a.count)return notify('Enter the texts and at least one specific skill.');
 let pct=Math.round(100*a.hit.length/a.count),missing=a.missing.join(', ')||'All detected terms appear in the résumé.';
 const tips=[a.missing.length?'Add evidence for '+a.missing.slice(0,3).join(', ')+' only if it reflects your work.':'Review each match for genuine experience. A skill list alone rarely explains your contribution.',a.numbers.length?'Check that each number has context and can be verified.':'Add one verifiable outcome or scale, such as modules built or hours saved.','Connect an action to a result. For example, “Built a reusable form component that replaced three separate checkout screens.”'];
 const summary=['Keyword coverage '+pct+'% ('+a.hit.length+'/'+a.count+')','Missing terms',missing,'Evidence',...a.hit.map(m=>m.term+' · '+m.line),'Editing checklist',...tips].join('\n');
 display($('report'),'<div class="metrics"><div class="metric"><span>Keyword coverage</span><b>'+pct+'%</b><div class="bar"><i style="width:'+pct+'%"></i></div></div><div class="metric"><span>Matched terms</span><b>'+a.hit.length+' / '+a.count+'</b></div><div class="metric"><span>Lines with metrics</span><b>'+a.numbers.length+'</b></div></div><div class="cols even"><div class="sheet stack"><h2>Résumé evidence</h2>'+(a.hit.map(v=>'<div><span class="pill">'+clean(v.term)+'</span><p>'+clean(v.line.slice(0,440))+'</p></div>').join('')||'<p>No direct keyword matches found.</p>')+'</div><div class="sheet stack"><h2>Terms to check</h2><p>'+clean(missing)+'</p><h3>Editing checklist</h3><ul>'+tips.map(s=>'<li>'+clean(s)+'</li>').join('')+'</ul><p class="small">Matches use whole words, named skills, repeated terms and any skills you added. Each term counts once. Similar wording can be missed.</p><button id="download">Download review</button></div></div>');
 $('download').onclick=()=>download(summary,'resume-review.txt');$('report').scrollIntoView({block:'start'})
}
})();