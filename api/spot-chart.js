// Allow only public Coinbase Exchange chart and ticker requests. No credentials.
const match=/^(BTC|ETH|SOL|ADA|AVAX|DOGE|XRP|USDT)-USD\/(ticker|candles\?granularity=(60|300|900|3600|21600|86400))$/;
module.exports=async function spot(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Read only'})}
 const path=req.query?.q;
 if(typeof path!=='string'||!match.test(path))return res.status(400).json({error:'Unknown spot market or interval'});
 try{
  const r=await fetch('https://api.exchange.coinbase.com/products/'+path,{headers:{accept:'application/json','user-agent':'AlberthSpot/1.0'},signal:AbortSignal.timeout(5500),redirect:'error'});
  if(!r.ok)throw Error('No market');
  const data=await r.json(),ticker=path.endsWith('/ticker');
  if(ticker?!(Number(data?.price)>0&&Date.parse(data?.time)):!Array.isArray(data)||!data.length)throw Error('Empty market');
  res.setHeader('Cache-Control','public, max-age=0, s-maxage='+(ticker?3:15));
  return res.status(200).json(data)
 }catch{return res.status(503).json({error:'Spot feed unavailable'})}
};
