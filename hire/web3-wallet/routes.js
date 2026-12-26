// Only the selected external provider can sign. Never import secrets into this page.
const extensions=new Map();
window.addEventListener('eip6963:announceProvider',event=>{
 const {info,provider:p}=event.detail||{};
 if(info?.uuid&&typeof info.name==='string'&&typeof p?.request==='function'&&extensions.size<20&&!extensions.has(info.uuid))extensions.set(info.uuid,{name:info.name.slice(0,55),p})
});
window.dispatchEvent(new Event('eip6963:requestProvider'));
function connect(){
 if(!extensions.size)return connectProvider(window.ethereum);
 const entries=Array.from(extensions.values());
 modal('Connect to Ethereum','<div class="stack"><p>Choose the wallet you recognize. Check its extension window before approving access.</p>'+entries.map((w,i)=>'<button data-provider="'+i+'">'+ic('wallet')+esc(w.name)+'</button>').join('')+'<small>Wallet names are self-reported. Never enter your recovery phrase here.</small></div>');
 for(const el of $('panel').querySelectorAll('[data-provider]'))el.onclick=()=>{$('dialog').close();connectProvider(entries[+el.dataset.provider].p)}
}
const historyKey='af.eth.receipts.v1';
function txList(){
 try{return JSON.parse(localStorage.getItem(historyKey)||'[]').filter(x=>/^0x[a-f\d]{64}$/i.test(x.hash))}catch{return []}
}
function writeList(rows){
 try{localStorage.setItem(historyKey,JSON.stringify(rows.slice(0,80)))}catch{}
 showHistory()
}
function rememberTx(hash,c,a,summary){
 writeList([{hash,c,a,summary,time:Date.now(),status:'Submitted'},...txList().filter(x=>x.hash!==hash)])
}
function updateTx(hash,status){writeList(txList().map(x=>x.hash===hash?{...x,status}:x))}
function showHistory(){
 const recent=txList().filter(r=>account&&r.c===chain&&r.a.toLowerCase()===account.toLowerCase());
 $('activity').innerHTML=!recent.length?'':'<div class="bar"><h3>Recent activity</h3><button id="forgetTx" class="quiet">Clear local list</button></div>'+recent.slice(0,8).map(r=>'<a class="bar" rel="noopener noreferrer" target="_blank" href="'+explorer()+'/tx/'+r.hash+'"><b>'+esc(r.summary)+'</b><small>'+new Date(r.time).toLocaleDateString()+' · '+esc(r.status)+' ↗</small></a>').join('')+'<small>Records from this browser only. Check final status on Etherscan.</small>';
 if($('forgetTx'))$('forgetTx').onclick=()=>{if(confirm('Clear this account’s local history on this network?'))writeList(txList().filter(x=>!recent.some(v=>x.hash===v.hash)))}
}
function marketScope(){
 const symbol=$('pair').value.split('-')[0];
 $('marketScope').hidden=coins.includes(symbol);
 $('marketScope').textContent=symbol+' is a price chart only. This ticket uses Ethereum. Do not send native '+symbol+' here.';
}
$('pair').addEventListener('change',marketScope);marketScope();
const router='0xe592427a0aece92de3edee1f18e0157c05861564';
const feeLabel=n=>(Number(n)/10000).toFixed(2)+'%';
const fresh=q=>q.stamp===ticket&&q.version===epoch&&q.owner===account&&chain===main&&Date.now()>=q.time&&Date.now()-q.time<30000;
function showQuote(q){
 const {amountIn,out,s,o,rates}=q;
 const direct=s==='ETH'&&['USDC','USDT'].includes(o);
 $('routeDetails').innerHTML='<div class="routebox stack"><div class="bar"><b>Best single pool</b><span class="tag">V3 · '+feeLabel(rates[0].fee)+'</span></div><div class="bar"><small>Price per '+s+'</small><b>'+format(out*10n**BigInt(decimals(s))/amountIn,o)+' '+o+'</b></div><details><summary>Compare '+rates.length+' pool quotes</summary>'+rates.map(x=>'<p class="bar"><small>'+feeLabel(x.fee)+' fee</small>'+format(x.value,o)+' '+o+'</p>').join('')+'</details><label class="bar">Slippage limit<select id="slip"><option value="10">0.1%</option><option value="30" selected>0.3%</option><option value="50">0.5%</option></select></label><div class="bar"><small>Minimum at this limit</small><b id="floor"></b></div>'+(direct?'<button class="go" id="inspectSwap">Review in-wallet swap</button>':'<small>For a token input, set the limit again on Uniswap and check any requested allowance.</small>')+'</div>';
 function choose(){
  q.bps=BigInt($('slip').value);
  q.floor=out*(10000n-q.bps)/10000n;
  $('floor').textContent=format(q.floor,o)+' '+o;
  if($('inspectSwap'))$('inspectSwap').disabled=q.floor<=0n||!fresh(q)
 }
 $('slip').onchange=choose;choose();
 if(direct)$('inspectSwap').onclick=()=>simulateSwap(q)
}
// Ethereum V3 SwapRouter, exactInputSingle. Native ETH only, no ERC-20 approvals.
// https://developers.uniswap.org/docs/protocols/v3/deployments/v3-ethereum-deployments
function swapTx(q,deadline){
 if(q.s!=='ETH'||!['USDT','USDC'].includes(q.o)||q.floor<=0n||q.floor>q.out||q.bps<10n||q.bps>50n||!addr(q.owner))throw Error('Unsupported route.');
 const args=[contracts.ETH,contracts[q.o],q.rates[0].fee,q.owner,deadline,q.amountIn,q.floor,0n];
 return {chainId:main,from:q.owner,to:router,value:hex(q.amountIn),data:'0x414bf389'+args.map(word).join('')}
}
async function simulateSwap(q){
 const btn=$('inspectSwap'),slip=$('slip'),info=$('issue');
 if(pending||!fresh(q))return toast('Get a fresh quote first.');
 btn.disabled=slip.disabled=true;info.textContent='';
 try{
  await sameAccount(q.owner,main,q.version);
  const block=await rpc('eth_getBlockByNumber',['latest',false]);
  const now=BigInt(block.timestamp);if(Math.abs(Date.now()/1000-Number(now))>90)throw Error();
  const tx=swapTx(q,now+180n);
  const [result,gas,price,eth]=await Promise.all([rpc('eth_call',[tx,'latest']),rpc('eth_estimateGas',[tx]),rpc('eth_gasPrice'),rpc('eth_getBalance',[q.owner,'latest'])]);
  if(!fresh(q)||!btn.isConnected)return;
  if(!/^0x[0-9a-f]{64}$/i.test(result)||BigInt(result)<q.floor||BigInt(gas)<=0n||BigInt(price)<=0n)throw Error();
  const fee=BigInt(gas)*BigInt(price);
  if(BigInt(eth)<q.amountIn+fee){info.textContent='Reduce the ETH amount to leave room for gas.';return}
  const desc=format(q.amountIn,'ETH')+' ETH → '+q.o;
  modal('Review real swap','<div class="stack"><span class="tag">Ethereum mainnet · Uniswap V3</span><h2 class="flex">'+logo('ETH')+desc+logo(q.o)+'</h2><div>Simulated output <b>'+format(BigInt(result),q.o)+' '+q.o+'</b><br>Minimum <b>'+format(q.floor,q.o)+' '+q.o+'</b> · '+slip.selectedOptions[0].textContent+' limit<br>Estimated gas '+format(fee,'ETH')+' ETH</div><small>Recipient<br>'+q.owner+'<br>Token contract<br>'+contracts[q.o]+'<br>Router<br>'+router+'</small><p>Compare this price with the market. Other routes may be better. Network fees can change and a failed swap can still cost gas. This order expires three minutes after the quoted block.</p><label class="flex"><input type="checkbox" id="swapOk">I checked the token, network, amount and minimum.</label><button class="go" id="signSwap" disabled>Confirm in wallet</button><small id="swapReport"></small></div>');
  const ok=$('swapOk'),sign=$('signSwap'),report=$('swapReport');
  const expire=()=>{ok.disabled=sign.disabled=true;report.textContent='Quote expired. Close and request an updated price.'};
  const timeout=setTimeout(expire,Math.max(0,q.time+30000-Date.now()));
  ok.onchange=()=>{sign.disabled=!ok.checked||!fresh(q)};
  sign.onclick=async()=>{
   if(pending||!ok.checked||!fresh(q))return expire();
   clearTimeout(timeout);pending=ok.disabled=sign.disabled=true;
   try{
    await sameAccount(q.owner,main,q.version);
    if(!fresh(q)||!sign.isConnected||!$('dialog').open)throw Error();
    const hash=await rpc('eth_sendTransaction',[tx]);
    if(!/^0x[a-f0-9]{64}$/i.test(hash))throw Error();
    rememberTx(hash,main,q.owner,'Swap '+desc);
    if(epoch===q.version){
     if(sign.isConnected)$('dialog').close();
     $('receipt').innerHTML='<a href="'+explorer()+'/tx/'+hash+'" target="_blank" rel="noopener">Swap submitted · View receipt ↗</a>';
     amount='';ticketView();track(hash,epoch,main);$('assets').scrollIntoView({block:'center'})
    }
   }catch{report.textContent='No confirmed result. Check your wallet activity before trying again.'}finally{pending=false}
  }
 }catch{info.textContent='Simulation unavailable. Check balance, network and quote, then refresh.'}
 finally{btn.disabled=slip.disabled=false}
}
