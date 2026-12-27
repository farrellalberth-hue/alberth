// Three intersecting torus knots, projected and depth shaded in real time.
export function orbit(canvas){
 const ctx=canvas.getContext('2d'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let n=canvas.clientWidth<480?195:310,last=0,phase=.9,xTilt=0,tilt=0;
 const dots=Array.from({length:n*4},(_,i)=>{
  const a=(i%n)*2*Math.PI/n,t=i/n|0,b=2*a+t*1.57,rad=.58+.16*Math.cos(3*a+t*.4);
  return [rad*Math.cos(b),rad*Math.sin(b),.26*Math.sin(3*a+t*.4),t]});
 function draw(t){
  if(!canvas.isConnected)return;
  if(!calm)requestAnimationFrame(draw);if(!calm&&t-last<40||document.hidden)return;
  last=t;let {width:w,height:h,top:y}=canvas.getBoundingClientRect();if(!w||y+h<0)return;
  let scale=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.floor(w*scale)||canvas.height!==Math.floor(h*scale)){canvas.width=w*scale;canvas.height=h*scale}
  ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,w,h);ctx.translate(w/2,h*.50);phase+=.004;tilt+=.07*(xTilt-tilt);
  let a=.88+Math.sin(phase)*.22+tilt,co=Math.cos(a),si=Math.sin(a),r=h*.56,C=Math.cos(phase),S=Math.sin(phase);
  const g=ctx.createRadialGradient(0,0,0,0,0,r*1.7);g.addColorStop(0,'#3076ea52');g.addColorStop(.55,'#2f70ed17');g.addColorStop(1,'#2f70ed00');ctx.fillStyle=g;ctx.fillRect(-w/2,-h/2,w,h);
  const points=dots.map(([x,y,z,j])=>{let m=x*C-y*S,v=x*S+y*C,d=v*si+z*co,k=r*3/(3-d);return [m*k,(v*co-z*si)*k,d,j]});
  for(let j=0;j<4;j++){ctx.beginPath();ctx.moveTo(...points[j*n].slice(0,2));for(let i=1;i<n;i++)ctx.lineTo(points[j*n+i][0],points[j*n+i][1]);ctx.closePath();ctx.lineWidth=1;ctx.strokeStyle=['#99deff8c','#a4bdfe91','#d1eeffa6','#927fff99'][j];ctx.stroke()}
  ctx.beginPath();for(let i=0;i<n*3;i+=3){let u=points[i],v=points[i+n];ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])}ctx.strokeStyle='#85bfff1c';ctx.lineWidth=.55;ctx.stroke();
  for(let i=0;i<points.length;i+=2){let [x,y,z,j]=points[i];ctx.globalAlpha=Math.min(1,.58+z*.53);ctx.fillStyle=j===3?'#cab6ff':'#cceeff';let size=(.85+z*.62)*(i%22===0?2.7:1);ctx.fillRect(x,y,size,size)}
  ctx.globalAlpha=1;ctx.strokeStyle='#9acbff30';ctx.lineWidth=.8;for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(0,0,r*(1.47+i*.27),r*.39,Math.sin(phase+i)*.24,0,Math.PI*2);ctx.stroke()}
 }
 if(!calm){canvas.parentNode.onpointermove=e=>{xTilt=(e.clientX/innerWidth-.5)*.95};canvas.parentNode.onpointerleave=()=>xTilt=0}draw(99)
}
