(()=>{
const motion=matchMedia('(prefers-reduced-motion:no-preference)');
if(!motion.matches)return;
if(matchMedia('(pointer:fine)').matches){
 const g=document.createElement('i');g.setAttribute('aria-hidden','true');g.style.cssText='pointer-events:none;position:fixed;left:-210px;top:-210px;width:420px;height:420px;z-index:70;opacity:0;background:radial-gradient(circle,#90b0ff18,transparent 66%);transition:opacity .32s;will-change:transform';
 document.body.append(g);let p=0,x,y;
 document.addEventListener('pointermove',e=>{if(e.pointerType==='touch'||!motion.matches)return;x=e.clientX;y=e.clientY;if(!p)p=requestAnimationFrame(()=>{p=0;g.style.opacity=1;g.style.transform='translate3d('+x+'px,'+y+'px,0)'})},{passive:true});document.addEventListener('pointerleave',()=>g.style.opacity=0)
}
let io=new IntersectionObserver(e=>e.forEach(v=>{if(v.isIntersecting){io.unobserve(v.target);if(motion.matches)v.target.animate([{opacity:.65,translate:'0 13px'},{opacity:1,translate:'0 0'}],{duration:470,easing:'cubic-bezier(.18,.92,.34,1)'})}}),{rootMargin:'50px'});
document.querySelectorAll('.sheet,.panel,.card,.product,.item,.metrics article,.stage,.af-intro,[data-reveal]').forEach(t=>io.observe(t))
})();