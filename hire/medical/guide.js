function checkTopic(text,urgency,risk,duration){
 const t=text.toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,' ');
 if(urgency==='yes'||/dada|chest|sesak|nafas|napas|breath|bibir|pingsan|kejang|leher kaku|kaku kuduk|kelumpuhan|lumpuh|darah|hitam|parah|hebat|mendadak|tiba tiba|kebas|mati rasa|wajah mencong|bingung|sulit bicara|tercekik|bengkak|benturan|cedera kepala|kecelakaan|pandangan|penglihatan|dehidrasi|overdos|keracunan|tidak sadar|sudden|worst|severe|faint|blood|numb|swollen|swelling|unconscious|collapse|stroke|seizure|confus|speaking|stiff neck|head injury|can t breathe|cannot breathe|trouble breathing|blurred vision|vision loss|weakness|slurred|blue lips|drowsy|vomiting|black stool|poison|dehydrat|choking/.test(t))return 'urgent';
 if(!t||urgency!=='no'||risk!=='clear'||duration!=='brief')return 'refer';
 const s=t.replace(/\b(saya|aku|gw|gue|lagi|sedang|agak|sedikit|merasa|mengalami|punya|ringan|baru|mild|i have|a|i am|got)\b/g,' ').replace(/\s+/g,' ').trim();
 if(/^(sakit kepala|kepala (sakit|nyeri)|nyeri kepala|headache)$/.test(s))return 0;
 if(/^(bersin( bersin)? (karena |akibat )?alergi|alergi (debu|serbuk sari)|hay fever|allergy sneezing|sneezing from allergies|sneezing due to allergies)$/.test(s))return 2;
 if(/^(batuk (berdahak|dengan dahak)|productive cough|chesty cough)$/.test(s))return 4;
 return 'refer';
}

function guide(){return head('FREE SYMPTOM GUIDE','What are you feeling?','Compare one mild symptom with an example medicine label. Your answers stay on this device. This guide cannot diagnose a condition, prescribe treatment or rule out emergencies.')+
 '<p class="danger"><strong>Emergency signs</strong> include chest pain, difficulty breathing, swollen lips or tongue, fainting, sudden severe headache, one-sided weakness, heavy bleeding or suspected overdose. Seek emergency help now. <a href="tel:119">Call 119 in Indonesia</a> or the local emergency number where you are. Do not wait for this form.</p>'+
 '<div class="split section"><form class="panel" id="guideForm" autocomplete="off"><h2>Check a mild symptom</h2><label for="symptom">Describe one symptom without personal details</label><input id="symptom" maxlength="160" required placeholder="For example, a mild headache" spellcheck="false"><div class="choices">'+['Mild headache','Sneezing from allergies','Chesty cough'].map(t=>'<button type="button" class="chip" data-complaint="'+t+'">'+t+'</button>').join('')+'</div>'+
 '<label for="urgent">Are there any emergency signs or severe symptoms?</label><select id="urgent" required><option value="">Choose an answer</option><option value="yes">Yes</option><option value="unsure">I am unsure</option><option value="no">No</option></select>'+
 '<label for="risk">Are you 18–64, neither pregnant nor breastfeeding, with no medical conditions or medicine allergies and taking no other medication?</label><select id="risk" required><option value="">Choose an answer</option><option value="refer">No or unsure</option><option value="clear">Yes to all</option></select>'+
 '<label for="duration">How long has it lasted?</label><select id="duration" required><option value="">Choose a duration</option><option value="brief">Under 24 hours, mild and stable</option><option value="long">Longer, recurring, getting worse or unsure</option></select>'+
 '<div class="choices"><button class="btn lime">See guidance</button><button type="reset" class="btn out">Clear</button></div></form><div class="panel" id="guideOutput" role="status" tabindex="-1"><h2>What happens next?</h2><p>Select a symptom above to see what an active ingredient is used for, how it works and what to ask a pharmacist. For other symptoms, seek professional advice.</p></div></div>'+
 '<p class="notice">References · <a href="https://www.kemkes.go.id/id/layanan/psc-119">Indonesia PSC 119</a> · <a href="https://www.nhs.uk/symptoms/headaches/">NHS Headaches</a> · <a href="https://www.nhs.uk/medicines/paracetamol-for-adults/">NHS Paracetamol</a> · <a href="https://dailymed.nlm.nih.gov/dailymed/">DailyMed</a></p>'}
const emergency='<h2>Seek emergency care now</h2><p class="danger">Your answers mention a possible warning sign. If this is happening, call your local emergency number now. Do not wait to choose a medicine.</p><a href="tel:119" class="btn">119 · Indonesia</a>';
function resultGuide(){
 const n=checkTopic($('#symptom').value,$('#urgent').value,$('#risk').value,$('#duration').value),out=$('#guideOutput');
 if(n==='urgent')out.innerHTML=emergency;
 else if(n==='refer')out.innerHTML='<h2>Ask a healthcare professional</h2><p>This situation is outside this guide. Tell a doctor or pharmacist when it started, how it has changed, and which medicines and allergies apply. If there might be an emergency, seek urgent help now.</p>';
 else{
 const m=meds[n];
 out.innerHTML='<div class="eyebrow">ASK YOUR PHARMACIST ABOUT</div><h2>'+m.ingredient+'</h2><p>'+m.use+'</p><h3>Why this ingredient?</h3><p>'+m.mechanism+'</p><p class="notice">'+m.warning+'</p><p>This example uses a US label. Check the ingredients and directions on your local package with a pharmacist. Seek care if symptoms persist or worsen.</p><a class="btn" href="'+route('product',m.id)+'">Read the example label</a> <a class="af-link" href="'+m.label+'" rel="noopener" target="_blank">DailyMed</a>';
 }
 out.focus({preventScroll:true});out.scrollIntoView({block:'nearest'})
}
document.addEventListener('click',e=>{if(e.target.dataset.complaint){const s=$('#symptom');s.value=e.target.dataset.complaint;s.dispatchEvent(new Event('input',{bubbles:true}));s.focus()}});
for(const type of ['input','change','reset'])document.addEventListener(type,e=>{if(e.target.closest('#guideForm')){
 $('#guideOutput').innerHTML=type!=='reset'&&checkTopic($('#symptom').value,$('#urgent').value,'','')==='urgent'?emergency:'<h2>Next step</h2><p>Complete the questions and select See guidance.</p>'}});
