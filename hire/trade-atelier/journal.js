(()=>{const $=id=>document.getElementById(id),clean=s=>String(s??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');let timer;
function notify(t){clearTimeout(timer);$('notice').textContent=t;timer=setTimeout(()=>$('notice').textContent='',5200)}
function display(el,html){el.innerHTML=html;if(matchMedia('(prefers-reduced-motion:no-preference)').matches)el.animate([{opacity:.58,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:325,easing:'ease-out'})}
function download(text,name,type='text/plain'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1800)}
async function copy(t){try{await navigator.clipboard.writeText(t);notify('Copied')}catch{notify('Clipboard unavailable. Select the text to copy it.')}}

const section=$('journal'),voice=section.querySelector('.voice-feature');section.querySelector('.panelhead').after(voice);
$('quickvoice').onclick=()=>{document.querySelector('[data-tab="journal"]').click();voice.scrollIntoView({block:'center'});$('demoVoiceExample').focus({preventScroll:true})};
const title=()=>{$('entryTitle').textContent=$('demoPair').value+' · '+$('demoDirection').value};
section.addEventListener('input',()=>{title();$('entryReason').textContent=$('reason').value});new MutationObserver(title).observe($('demoVoiceStatus'),{childList:true});
for(const area of section.querySelectorAll('.chartImport')){
 const file=area.querySelector('input'),img=area.querySelector('img'),remove=area.querySelector('button');
 function clear(){if(img.hasAttribute('src'))URL.revokeObjectURL(img.src);img.hidden=remove.hidden=true;img.removeAttribute('src');file.value=''}
 function set(f){if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>6000000){$('demoVoiceStatus').textContent='Use a PNG, JPG or WebP file up to 6 MB.';return}clear();img.src=URL.createObjectURL(f);img.hidden=remove.hidden=false}
 file.onchange=()=>set(file.files[0]);remove.onclick=e=>{e.preventDefault();clear()};area.onpaste=e=>{const f=e.clipboardData.files[0];if(f){e.preventDefault();set(f)}};area.ondragover=e=>e.preventDefault();area.ondrop=e=>{e.preventDefault();set(e.dataTransfer.files[0])}
}
const draft=document.createElement('button');draft.className='btn';draft.textContent='Download journal note';section.querySelector('.entry').append(draft);draft.onclick=()=>download([$('demoPair').value,$('demoDirection').value,section.querySelector('[data-strategy].active')?.textContent,'Reason',$('reason').value,'What I learned',$('demoLearning').value].join('\n'),'trade-note.txt');
})();