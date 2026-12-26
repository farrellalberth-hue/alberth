const routes = Object.freeze({mainnet:'https://api.bybit.com',testnet:'https://api-testnet.bybit.com'});
const WINDOW='5000';
const query='accountType=UNIFIED';
function valid(input){
  return input && Object.hasOwn(routes,input.network) &&
    typeof input.key==='string' && /^[A-Za-z0-9_-]{8,128}$/.test(input.key) &&
    typeof input.timestamp==='string' && /^\d{13}$/.test(input.timestamp) &&
    Math.abs(Date.now()-Number(input.timestamp))<4500 &&
    [input.verifySignature,input.walletSignature].every(s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s));
}
async function check(input,request=fetch){
  if(!valid(input))return {status:400,message:'Invalid or expired signed request.'};
  async function get(path,signature){
    const response=await request(routes[input.network]+path,{method:'GET',redirect:'error',signal:AbortSignal.timeout(8000),headers:{'X-BAPI-API-KEY':input.key,'X-BAPI-TIMESTAMP':input.timestamp,'X-BAPI-RECV-WINDOW':WINDOW,'X-BAPI-SIGN':signature}});
    if(!response.ok)throw Error('Upstream unavailable');
    return response.json();
  }
  try{
    const verification=await get('/v5/user/query-api',input.verifySignature);
    if(verification.retCode!==0)return {status:401,message:'Bybit rejected the key/signature. Check network, permissions and IP restrictions.'};
    if(verification.result?.readOnly!==1)return {status:403,message:'Only read-only Bybit keys are accepted. Read-write keys are rejected.'};
    const wallet=await get('/v5/account/wallet-balance?'+query,input.walletSignature);
    if(wallet.retCode!==0)return {status:422,message:'Read-only key verified, but wallet access failed. Check Unified account permissions.'};
    const account=wallet.result?.list?.find(x=>x.accountType==='UNIFIED');
    const equity=account?.totalEquity;
    return {status:200,verified:true,network:input.network,equity:typeof equity==='string'&&/^-?\d+(?:\.\d+)?$/.test(equity)?equity:null,message:'Read-only key verified. Wallet snapshot received.'};
  }catch{return {status:502,message:'Bybit unreachable from this deployment. No credentials were stored.'}}
}
async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).json({message:'POST required.'})}
  if(!req.headers['content-type']?.startsWith('application/json')||!req.headers.origin||req.headers.origin!=='https://'+req.headers.host)return res.status(403).json({message:'Same-origin JSON required.'});
  let body=req.body;
  if(typeof body==='string'){if(body.length>1024)return res.status(400).json({message:'Invalid request.'});try{body=JSON.parse(body)}catch{return res.status(400).json({message:'Invalid request.'})}}
  if(!body||typeof body!=='object'||JSON.stringify(body).length>1024)return res.status(400).json({message:'Invalid request.'});
  const result=await check(body);
  return res.status(result.status).json({verified:result.verified===true,network:result.network,equity:result.equity,message:result.message});
}
module.exports=handler;
module.exports.check=check;
