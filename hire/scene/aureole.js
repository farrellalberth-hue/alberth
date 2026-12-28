// Rotating torus knot. Sample the surface as projected lines in 3D.
export function mount(root,reduced){
 const canvas=root.querySelector('canvas'),g=canvas.getContext('2d'),tau=2*Math.PI;
 let angle=0,visible=false,frame=0,drag=null,last=0;
 const small=matchMedia('(max-width:700px)').matches;
 const curves=Array.from({length:small?23:39},(_,k)=>Array.from({length:229},(_,i)=>{
   const t=tau*i/228,h=t*3+k*tau/(small?23:39),r=.65+.16*Math.cos(h);
   return [r*Math.cos(t),r*Math.sin(t),.22*Math.sin(h)]
 }));
 function render(now){
  frame=0;if(!visible)return;
  if(!reduced.matches&&drag===null&&last)angle+=Math.min(55,now-last)*.00017;
  last=now;
  const s=canvas.width/2,c=Math.cos(angle),m=Math.sin(angle),tilt=.57+.31*Math.cos(angle*1.3),ct=Math.cos(tilt),st=Math.sin(tilt);
  g.setTransform(s,0,0,s,s,s);g.clearRect(-1,-1,2,2);
  function point([x,y,z]){
   const a=x*c-y*m,b=x*m+y*c,d=b*st+z*ct,k=1/(1-d*.23);
   return [a*k,(b*ct-z*st)*k,d]
  }
  function star(x,y,d){
   const r=.082+d*.031,grad=g.createRadialGradient(x,y,0,x,y,r);
   grad.addColorStop(0,'#fff');grad.addColorStop(.095,'#cfe3ff');grad.addColorStop(.24,'#92c3ff99');grad.addColorStop(1,'#428bff00');
   g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r)
  }
  g.globalCompositeOperation='lighter';
  curves.forEach((line,k)=>{
   g.beginPath();for(const v of line){const [x,y]=point(v);g.lineTo(x,y)}
   g.lineWidth=k%8===0?.002:.0013;g.strokeStyle=k%8===0?'#f1d497a0':'#7cb3ff76';g.stroke();
   if(k%5===0)star(...point(line[Math.floor((k*21+angle*41+22800)%228)]))
  });
  for(let j=0;j<3;j++){
   const t=angle*(j+1)*.6+j*2.1;
   g.beginPath();g.ellipse(0,0,.897,.71-j*.138,t,0,tau);g.lineWidth=.0015;g.strokeStyle='#aacaff8a';g.stroke();
   star(.897*Math.cos(t),.897*Math.sin(t),0)
  }
  if(!reduced.matches)frame=requestAnimationFrame(render)
 }
 function schedule(){if(!frame&&visible)frame=requestAnimationFrame(render)}
 new ResizeObserver(()=>{canvas.width=canvas.height=Math.min(1480,Math.max(2,canvas.clientWidth*Math.min(2,devicePixelRatio)));schedule()}).observe(root);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule()}).observe(root);
 canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.009;drag=e.clientX;schedule()}};
 canvas.onlostpointercapture=()=>drag=null;reduced.addEventListener('change',schedule);root.classList.add('ready')
}
