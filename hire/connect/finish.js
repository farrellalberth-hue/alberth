(()=>{
 const site=document.body.dataset.atelier,motion=matchMedia('(prefers-reduced-motion: reduce)');
 if(motion.matches||navigator.connection?.saveData)return;
 const shapes={sample:'.hero-visual',voice:'.hero-img,.brand img',review:'.brand img,.af-logo',career:'.illustration .cards',sales:'.orb',medical:'.hero .scene canvas,.hero .scene .shape',viel:'.core',demo:'.hero-art',trade:'.brand img',journey:'.studyArt',wallet:'#coin',resume:'.sheet header'};
 const seen=new WeakSet(),curve='cubic-bezier(.19,.84,.26,1)';
 function animateArt(){
  if(motion.matches)return;
  for(const t of document.querySelectorAll(shapes[site]||'.brand img')){
   if(seen.has(t)||!t.getClientRects().length)continue;seen.add(t);
   const arc=site==='resume'?7:site==='viel'?24:46;
   t.animate([{opacity:.28,rotate:'y '+arc+'deg',scale:'.81',translate:'0 17px'},{opacity:1,rotate:'y -4deg',scale:'1.025',translate:'0 -2px',offset:.7},{opacity:1,rotate:'y 0deg',scale:'1',translate:'0 0'}],{duration:1010,easing:curve})
  }
 }
 const title=document.querySelector('main h1,.intro h1,#page-title,#pageTitle');
 if(title)title.animate([{opacity:.42,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:630,easing:curve});
 const brand=document.querySelector('header .brand img,aside .brand img,.logo .af-logo,.identity img');
 if(brand&&site!=='trade')brand.animate([{transform:'perspective(340px) rotateY(-85deg) translateZ(16px)'},{transform:'perspective(340px) rotateY(0deg) translateZ(0)'}],{duration:750,easing:curve});
 animateArt();addEventListener('load',animateArt,{once:true});
 let tick=0;
 function enter(){
  cancelAnimationFrame(tick);tick=requestAnimationFrame(()=>{
   if(motion.matches)return;
   animateArt();
   const next=document.querySelector(({career:'.mainpanel',sales:'.chats',medical:'#app>section',trade:'.view:not([hidden]):not(.hidden)',demo:'section[data-view]:not([hidden])',wallet:'#coin'})[site]||'body .af-page');
   if(next?.getClientRects().length)next.animate([{opacity:.6,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:375,easing:curve})
  })
 }
 addEventListener('hashchange',enter);
 document.addEventListener('click',e=>{if(e.target.closest('nav button,.navs button,#rail button,.side-nav button'))enter()});
 document.querySelector('#pair')?.addEventListener('change',()=>{if(brand&&site==='wallet'){seen.delete(document.querySelector('#coin'));enter()}});
})();
