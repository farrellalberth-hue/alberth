const baseToken='../scene/tokens/',logo=s=>'<img class="token" width="28" height="28" alt="'+s+'" src="'+baseToken+s.toLowerCase()+'.svg">';
const main='0x1',test='0xaa36a7',contracts={ETH:'0xc02aaa39b223fe8d0a0e5c4f27ead9083c756cc2',USDT:'0xdac17f958d2ee523a2206206994597c13d831ec7',USDC:'0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48'},coins=Object.keys(contracts);
const decimals=s=>s==='ETH'?18:6,hex=n=>'0x'+n.toString(16),word=x=>(typeof x==='bigint'?x.toString(16):x.replace(/^0x/,'')).padStart(64,'0'),addr=x=>/^0x[a-fA-F\d]{40}$/.test(x)&&!/^0x0{40}$/i.test(x);
function units(value,s){const d=decimals(s);if(!/^(0|[1-9]\d{0,11})(\.\d{1,18})?$/.test(value))throw Error('Enter a positive decimal amount.');const [a,b='']=value.split('.');if(b.length>d)throw Error(s+' allows '+d+' decimal places.');const n=BigInt(a+b.padEnd(d,'0'));if(!n)throw Error('Enter a positive amount.');return n}
function format(n,s){if(n==null)return '—';const d=decimals(s),a=n.toString().padStart(d+1,'0');return (a.slice(0,-d)+'.'+a.slice(-d)).replace(/\.?0+$/,'')||'0'}
let provider,account='',chain='',balance={},mode='swap',from='ETH',to='USDT',amount='',epoch=0,ticket=0,pending=false;
const network=()=>chain===main?'Mainnet':chain===test?'Sepolia':'Switch network',explorer=()=>chain===test?'https://sepolia.etherscan.io':'https://etherscan.io',rpc=(method,params=[])=>provider.request({method,params});
const coinSymbol=x=>x==='ETH'?'ETH':contracts[x];
function rail(){
 $('rail').innerHTML=['BTC','ETH','USDT','SOL','XRP'].map(t=>'<button class="'+($('pair').value===t+'-USD'?'active':'')+'" data-symbol="'+t+'">'+logo(t)+t+'</button>').join('')
}
$('rail').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('pair').value=b.dataset.symbol+'-USD';$('pair').dispatchEvent(new Event('change'))};$('pair').addEventListener('change',rail);rail();
function funds(){
 $('chain').textContent=account?network():'Connect';$('connect').textContent=account?account.slice(0,6)+'…'+account.slice(-4)+' ×':'Connect wallet';
 const supported=account&&[main,test].includes(chain);
 $('balances').innerHTML=(chain===test?['ETH']:coins).map(s=>'<div class="asset bar"><span class="flex">'+logo(s)+'<b>'+s+'</b><small>'+(s==='ETH'?(chain===test?'Sepolia test ether':'Ethereum'):s==='USDT'?'Tether':'USD Coin')+'</small></span><b>'+format(balance[s],s)+'</b></div>').join('');
 $('account').innerHTML=supported?'<a target="_blank" rel="noopener" href="'+explorer()+'/address/'+account+'">Account activity ↗</a><button id="copy">Copy address</button>':'<small>'+(account?'Switch to Ethereum mainnet or Sepolia.':'Connect a browser wallet to see your balances. No private keys or seed phrases.')+'</small>';if($('copy'))$('copy').onclick=()=>copyText(account);window.showHistory?.()
}
async function readFunds(a,c){
 const eth=BigInt(await rpc('eth_getBalance',[a,'latest'])),values={ETH:eth};
 if(c===main)await Promise.all(['USDT','USDC'].map(async s=>{try{values[s]=BigInt(await rpc('eth_call',[{to:contracts[s],data:'0x70a08231'+word(a)},'latest']))}catch{values[s]=null}}));return values
}
async function refresh(){
 if(!account)return connect();
 const id=epoch;
 try{const updated=[main,test].includes(chain)?await readFunds(account,chain):{};if(epoch!==id)return;balance=updated;funds();ticketView()}catch{toast('Could not refresh balances. Check the network.')}
}
function clear(){
 epoch++;account='';balance={};chain='';amount='';pending=false;$('receipt').replaceChildren();$('dialog').close();provider?.removeListener?.('chainChanged',clear);provider?.removeListener?.('accountsChanged',clear);provider?.removeListener?.('disconnect',clear);provider=null;funds();ticketView()
}
async function connectProvider(chosen){
 if(!chosen?.request){modal('Connect your wallet','<p>Open this page in the browser inside your Ethereum wallet or install a compatible extension from its official site. You can view prices without connecting.</p><button id="linkcopy">Copy page URL</button>');$('linkcopy').onclick=()=>copyText(location.href);return}
 $('connect').disabled=true;
 try{provider=chosen;let [a]=await rpc('eth_requestAccounts');if(!addr(a))throw Error();chain=await rpc('eth_chainId');account=a;for(const ev of ['chainChanged','accountsChanged','disconnect'])provider.on?.(ev,clear);funds();await refresh()}catch{clear();toast('Connection cancelled or unavailable.')}finally{$('connect').disabled=false}
}
$('connect').onclick=()=>account?clear():connect();$('refresh').onclick=refresh;
$('chain').onclick=()=>{if(!account)return connect();modal('Switch network','<div class="stack"><p>Confirm the network in your wallet, then reconnect. Mainnet uses real funds. Sepolia uses test ETH.</p><button id="mainnet">Ethereum mainnet</button><button id="sepolia">Sepolia testnet</button></div>');for(let [id,c] of [['mainnet',main],['sepolia',test]])$(id).onclick=async()=>{try{await rpc('wallet_switchEthereumChain',[{chainId:c}]);clear()}catch{$('dialog').close();toast('Switch unavailable or declined.')}}};
function bucket(incoming){
 let s=incoming?to:from;
 return '<div class="bucket"><small>'+(incoming?'Quoted receive':mode==='send'?'Amount':'You pay')+'</small><div class="flex"><input '+(incoming?'readonly id="estimate" aria-label="Quote"':'id="qty" inputmode="decimal" aria-label="Amount" autocomplete="off" maxlength="32" value="'+esc(amount)+'"')+' placeholder="0.00"><span class="choice flex">'+logo(s)+'<select aria-label="'+(incoming?'Receive token':'Pay token')+'" id="'+(incoming?'outCoin':'inCoin')+'">'+(mode==='send'&&chain===test?['ETH']:coins).map(c=>'<option '+(s===c?'selected':'')+'>'+c+'</option>').join('')+'</select></span></div><small>'+(incoming?'Uniswap v3 · single pool':account&&!(mode==='swap'&&chain!==main)?'Balance '+format(balance[s],s):'Ethereum mainnet')+'</small></div>'
}
function ticketView(){
 ticket++;for(const b of $('modes').children){b.classList.toggle('act',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode)}
 if(mode==='receive'){
  $('order').innerHTML=!account?'<button class="go" id="get">Connect wallet</button>':![main,test].includes(chain)?'<p>Switch network first.</p>':'<div class="qrTag"><span class="tag">'+network()+'</span><small>Address only</small></div><canvas id="addressQR" aria-label="Wallet address QR code"></canvas><strong class="address">'+account+'</strong><small>Verify the network and address after scanning. Only receive '+(chain===test?'Sepolia test ETH':'ETH and Ethereum ERC-20 tokens')+' here. Never send native BTC or Solana to this address.</small><button class="go" id="get">Copy address</button>';
  if($('addressQR')){if(window.addressQR)addressQR($('addressQR'),account);else $('addressQR').hidden=true}if($('get'))$('get').onclick=()=>account?copyText(account):connect();return
 }
 if(mode==='send'&&chain===test){from='ETH';to='USDT'}
 $('order').innerHTML=bucket(false)+(mode==='swap'?'<button id="flip" aria-label="Reverse pair">'+ic('arrow-down-up')+'</button>'+bucket(true)+'<button class="go" id="quoteNow">'+(account?'Get on-chain quote':'Connect to quote')+'</button><button id="dex">Continue to Uniswap ↗</button><small id="quoteNote">Ethereum mainnet. Check the final rate, slippage and fees on Uniswap before signing. Rates can change.</small>':'<label>Recipient<input id="recipient" placeholder="0x…" autocapitalize="none" spellcheck="false" autocomplete="off"></label><button class="go" id="transfer">'+(account?'Review transfer':'Connect wallet')+'</button><small>Confirm the exact network and address. Mainnet transfers use real assets and cannot be reversed.</small>')+'<div id="routeDetails"></div><small class="danger" id="issue" role="alert"></small>';
 if(account&&balance[from]&&[main,test].includes(chain)){const presets=document.createElement('div');presets.className='quick';for(const part of [25,50,75,100]){if(part===100&&from==='ETH')continue;const b=document.createElement('button');b.textContent=part+'%';b.onclick=()=>{$('qty').value=format(balance[from]*BigInt(part)/100n,from);$('qty').dispatchEvent(new Event('input'))};presets.append(b)}$('qty').closest('.bucket').append(presets)}
 $('qty').oninput=()=>{ticket++;$('routeDetails').replaceChildren();amount=$('qty').value.trim();$('issue').textContent='';if($('estimate')){$('estimate').value='';$('quoteNote').textContent='Request a new quote for this amount.';$('quoteNow').disabled=false}};
 $('inCoin').onchange=()=>{let next=$('inCoin').value;if(next===to)to=from;from=next;ticketView()};
 if(mode==='send'){$('transfer').onclick=review;return}
 $('outCoin').onchange=()=>{let next=$('outCoin').value;if(next===from)from=to;to=next;ticketView()};
 $('flip').onclick=()=>{[to,from]=[from,to];amount='';ticketView()};
 $('quoteNow').onclick=quote;
 $('dex').onclick=()=>{
 try{if(account&&chain!==main)throw Error('Switch to mainnet first.');const q=new URLSearchParams({chain:'mainnet',inputCurrency:coinSymbol(from),outputCurrency:coinSymbol(to)});if(amount){units(amount,from);q.set('exactAmount',amount);q.set('exactField','input')}
 modal('Review swap route','<div class="stack"><span class="tag">Ethereum mainnet</span><h3 class="flex">'+logo(from)+esc(amount)+' '+from+' → '+logo(to)+to+'</h3><p>Opens app.uniswap.org in another tab. Verify both token contracts, amount, minimum received and network fees there. No transaction has been sent.</p><a class="btn go" rel="noopener noreferrer" target="_blank" href="https://app.uniswap.org/swap?'+esc(q.toString())+'">Open Uniswap ↗</a></div>')}catch(err){$('issue').textContent=err.message}
 }
}
async function quote(){
 if(!account)return connect();if(chain!==main)return $('issue').textContent='Switch to Ethereum mainnet for swap quotes.';
 $('routeDetails').replaceChildren();const id=++ticket;const btn=$('quoteNow');btn.disabled=true;$('issue').textContent='';$('estimate').value='';
 try{
 const a=units(amount,from),s=from,o=to;
 const rates=await Promise.allSettled([100n,500n,3000n,10000n].map(async fee=>{
 const data='0xf7729d43'+word(contracts[s])+word(contracts[o])+word(fee)+word(a)+word(0n);
 const result=await rpc('eth_call',[{to:'0xb27308f9f90d607463bb33ea1bebb41c27ce5ab6',data},'latest']);if(!/^0x[a-f0-9]{64}$/i.test(result))throw Error();return {value:BigInt(result),fee}}));
 if(id!==ticket)return;const available=rates.filter(x=>x.status==='fulfilled'&&x.value.value>0n).map(x=>x.value).sort((x,y)=>x.value===y.value?0:x.value>y.value?-1:1);const out=available[0]?.value;
 if(!out)throw Error('No single-pool quote available. Check routes on Uniswap.');
 $('estimate').value=format(out,o);showQuote({amountIn:a,out,s,o,rates:available,stamp:id,time:Date.now(),owner:account,version:epoch});$('quoteNote').textContent='Indicative quote at '+new Date().toLocaleTimeString()+'. Gas excluded. Check final routing and minimum received on Uniswap.';
 setTimeout(()=>{if(id===ticket){$('routeDetails').replaceChildren();$('estimate').value='';$('quoteNote').textContent='Quote expired. Refresh before proceeding.'}},30000)
 }catch(e){if(id===ticket)$('issue').textContent=e.message}finally{btn.disabled=false}
}
async function sameAccount(a,c,id){
 const [accounts,network]=await Promise.all([rpc('eth_accounts'),rpc('eth_chainId')]);if(id!==epoch||accounts[0]?.toLowerCase()!==a.toLowerCase()||network!==c)throw Error('Wallet changed. Reconnect.')
}
async function review(){
 if(!account)return connect();
 const a=account,c=chain,id=epoch,s=from,recipient=$('recipient').value.trim(),btn=$('transfer'),issue=$('issue');issue.textContent='';btn.disabled=true;const stamp=++ticket;
 try{
 if(pending||![main,test].includes(c)||c===test&&s!=='ETH')throw Error('Check network and pending requests.');
 if(!addr(recipient)||[...Object.values(contracts),router,a.toLowerCase()].includes(recipient.toLowerCase()))throw Error('Enter a valid recipient address, different from your own and the token contracts.');
 const n=units(amount,s),tx={from:a,chainId:c,to:s==='ETH'?recipient:contracts[s],value:s==='ETH'?hex(n):'0x0',...s==='ETH'?{}:{data:'0xa9059cbb'+word(recipient)+word(n)}};
 await sameAccount(a,c,id);
 const funds=await readFunds(a,c);if(funds[s]==null||funds[s]<n)throw Error('Balance unavailable or insufficient.');
 if(s!=='ETH'){const result=await rpc('eth_call',[tx,'latest']);if(result!=='0x'&&BigInt(result)!==1n)throw Error('The token transfer could not be simulated.')}
 const gas=BigInt(await rpc('eth_estimateGas',[tx])),fee=gas*BigInt(await rpc('eth_gasPrice'));
 if(funds.ETH<fee+(s==='ETH'?n:0n))throw Error('Insufficient ETH for estimated network fee.');
 if(stamp!==ticket||epoch!==id||$('recipient').value.trim()!==recipient)return;
 modal(c===main?'Real transfer · Mainnet':'Test transfer · Sepolia','<div class="stack"><h2 class="flex">'+logo(s)+format(n,s)+' '+s+'</h2><div>Recipient<br><strong>'+recipient+'</strong></div><small>From '+a+'</small><p>Estimated fee '+format(fee,'ETH')+' ETH. Final fees appear in your wallet. Check every character of the address.</p><label class="flex"><input type="checkbox" id="approved">I verified the amount, recipient and network.</label><button class="go" id="sign" disabled>Confirm in wallet</button><small id="report"></small></div>');
 const deadline=Date.now()+45000;const originalSign=$('sign');setTimeout(()=>{if($('sign')===originalSign&&$('dialog').open&&!pending){originalSign.disabled=true;$('approved').disabled=true;$('report').textContent='Review expired. Close this panel and refresh the fee estimate.'}},45001);$('approved').onchange=()=>$('sign').disabled=!$('approved').checked;
 $('sign').onclick=async e=>{if(pending||!$('approved').checked)return;pending=true;e.currentTarget.disabled=true;$('approved').disabled=true;
 try{await sameAccount(a,c,id);if(stamp!==ticket||deadline<Date.now()||!$('dialog').open||$('sign')!==originalSign)throw Error();
 const hash=await rpc('eth_sendTransaction',[tx]);if(!/^0x[0-9a-f]{64}$/i.test(hash))throw Error();
 rememberTx(hash,c,a,'Sent '+format(n,s)+' '+s);if(epoch===id){$('dialog').close();$('receipt').innerHTML='<a href="'+explorer()+'/tx/'+hash+'" target="_blank" rel="noopener">Submitted · Check receipt ↗</a>';amount='';ticketView();$('assets').scrollIntoView({block:'center'});track(hash,id,c)}
 }catch{if($('report'))$('report').textContent='No confirmed result. Check wallet activity before retrying.'}finally{pending=false}}
 }catch(e){issue.textContent=e.code?'Wallet could not simulate this transfer. Verify funds, recipient and network.':e.message}finally{btn.disabled=false}
}
async function track(hash,id,c){
 const link=$('receipt').querySelector('a');
 for(let i=0;i<30;i++){
  await new Promise(resolve=>setTimeout(resolve,6000));
  if(epoch!==id||chain!==c||!link.isConnected)return;
  try{
   const r=await rpc('eth_getTransactionReceipt',[hash]);
   if(!r||epoch!==id||!link.isConnected||r.transactionHash?.toLowerCase()!==hash.toLowerCase())continue;
   if(r.status!=='0x0'&&r.status!=='0x1')continue;
   updateTx(hash,r.status==='0x1'?'Included':'Failed');link.textContent=(r.status==='0x1'?'Included in block':'Failed on-chain')+' · View receipt ↗';
   const latest=await readFunds(account,c);
   if(epoch===id&&chain===c){balance=latest;funds()}
   return
  }catch{}
 }
 if(epoch===id&&link.isConnected)link.textContent='Status unknown · Check explorer before retrying ↗'
}
$('modes').onclick=e=>{if(e.target.dataset.mode){mode=e.target.dataset.mode;amount='';ticketView()}};
$('speak').onclick=()=>{
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!Speech)return $('transcript').textContent='Speech unavailable. Enter the amount and tokens in the ticket.';
 const mic=new Speech();$('speak').disabled=true;mic.onend=()=>$('speak').disabled=false;mic.lang='en-US';mic.onstart=()=>$('transcript').textContent='Listening for amount and pair…';mic.onerror=()=>$('transcript').textContent='Microphone unavailable. Enter the swap manually.';
 mic.onresult=e=>{let t=e.results[0][0].transcript.toUpperCase().replace(/\bTETHER\b/g,'USDT').replace(/\b(?:ETHEREUM|ETHER|E\s*T\s*H)\b/g,'ETH').replace(/\bUSD COIN\b/g,'USDC').replace(/\bU\s*S\s*D\s*([TC])\b/g,'USD$1').replace(/\s+/g,' ').trim();let m=t.match(/^(?:SWAP )?(\d+(?:\.\d+)?) (ETH|USDT|USDC) (?:TO|FOR|INTO) (ETH|USDT|USDC)[.?!]?$/);if(!m||m[2]===m[3])return $('transcript').textContent='Use the example format. No order was placed.';mode='swap';amount=m[1];from=m[2];to=m[3];ticketView();$('transcript').textContent=t+' · Review the amount before continuing.'};try{mic.start()}catch{$('speak').disabled=false;$('transcript').textContent='Speech unavailable. Type your amount instead.'}
};
funds();ticketView();
