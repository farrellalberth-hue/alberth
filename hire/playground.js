
(() => {
  'use strict';
  const canvas=document.getElementById('world'), stage=canvas?.closest('.play-stage');
  const pause=document.getElementById('world-pause'), shuffle=document.getElementById('world-shuffle'), hint=document.getElementById('world-hint');
  if(!canvas || !stage || !pause || !shuffle) return;
  const ctx=canvas.getContext('2d');
  if(!ctx){pause.disabled=true;shuffle.disabled=true;hint.textContent='Static illustration';return;}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const palettes=[[[166,116,255],[255,145,204],[220,255,105],[113,224,255],[255,172,100]],[[85,225,205],[255,202,98],[255,119,141],[177,155,255],[128,206,255]],[[255,124,190],[124,161,255],[249,216,111],[122,245,182],[205,149,255]]];
  let palette=0, W=0,H=0,dpr=1,t=0,frame=0,last=0,visible=true,paused=reduced.matches,drag=null,spinX=0,spinY=0,downX=0,downY=0;
  const TAU=Math.PI*2, sin=Math.sin, cos=Math.cos;
  function torus(){const v=[],faces=[],n=32,m=13;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=i/n*TAU,w=j/m*TAU;v.push([(1.13+.39*cos(w))*cos(u),(1.13+.39*cos(w))*sin(u),.39*sin(w)]);}for(let i=0;i<n;i++)for(let j=0;j<m;j++)faces.push([i*m+j,((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m,i*m+(j+1)%m]);return {v,faces};}
  const cube={v:[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces:[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]]};
  const gem={v:[[0,1.25,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1.25,0]],faces:[[0,2,1],[0,3,2],[0,4,3],[0,1,4],[5,1,2],[5,2,3],[5,3,4],[5,4,1]]};
  function star(){const v=[],faces=[];for(const z of [-.22,.22])for(let i=0;i<10;i++){let a=i/10*TAU+Math.PI/2,r=i%2?.42:1;v.push([r*cos(a),r*sin(a),z]);}v.push([0,0,-.22],[0,0,.22]);for(let i=0;i<10;i++){let j=(i+1)%10;faces.push([20,j,i],[21,i+10,j+10],[i,j,j+10,i+10]);}return {v,faces};}
  const objects=[
    {mesh:torus(),pos:[0,.08,0],s:1.02,r:[.55,.3,.1],speed:[.32,.52,.16],c:0},
    {mesh:cube,pos:[-1.83,.97,.15],s:.37,r:[.4,.5,.1],speed:[.36,.45,.2],c:1},
    {mesh:gem,pos:[1.76,-.95,.3],s:.56,r:[.3,.2,.4],speed:[.2,.65,.3],c:2},
    {mesh:star(),pos:[-1.68,-1.04,.6],s:.47,r:[.15,.3,.2],speed:[.19,.45,.25],c:4},
    {mesh:cube,pos:[1.72,1.02,-.5],s:.27,r:[.4,.7,.25],speed:[.6,.35,.45],c:3},
    {mesh:gem,pos:[.65,1.64,-.8],s:.22,r:[.2,.5,.1],speed:[.3,.6,.3],c:4}
  ];
  function rotate(p,a,b,c){let[x,y,z]=p;[y,z]=[y*cos(a)-z*sin(a),y*sin(a)+z*cos(a)];[x,z]=[x*cos(b)+z*sin(b),-x*sin(b)+z*cos(b)];return [x*cos(c)-y*sin(c),x*sin(c)+y*cos(c),z];}
  function rgb(c,k){return 'rgb('+c.map(x=>Math.round(Math.max(0,Math.min(255,x*k)))).join(',')+')';}
  function draw(){
    if(!W||!H)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
    const cols=palettes[palette], scale=Math.min(W/5.7,H/5.3), cy=H*.48, cx=W*.5, camera=8;
    const project=p=>{const f=camera/(camera-p[2]);return [cx+p[0]*scale*f,cy-p[1]*scale*f,p[2]];};
    // Soft floor shadow and orbit trails.
    ctx.save();ctx.translate(cx,cy+scale*1.78);ctx.scale(1,.24);const shadow=ctx.createRadialGradient(0,0,0,0,0,scale*2.25);shadow.addColorStop(0,'#0a061d77');shadow.addColorStop(1,'#0a061d00');ctx.fillStyle=shadow;ctx.beginPath();ctx.arc(0,0,scale*2.25,0,TAU);ctx.fill();ctx.restore();
    for(let j=0;j<3;j++){ctx.beginPath();ctx.ellipse(cx,cy,scale*(1.75+j*.25),scale*(.48+j*.14),-.28+j*.41,0,TAU);ctx.strokeStyle='rgba(235,220,255,'+(.25-j*.045)+')';ctx.lineWidth=1;ctx.stroke();}
    const surfaces=[];
    objects.forEach((o,i)=>{
      const bob=sin(t*.95+i*1.5)*.13;
      const points=o.mesh.v.map(p=>{let q=rotate(p,o.r[0]+t*o.speed[0]+spinX*(i? .22:1),o.r[1]+t*o.speed[1]+spinY*(i?.22:1),o.r[2]+t*o.speed[2]);return [q[0]*o.s+o.pos[0],q[1]*o.s+o.pos[1]+bob,q[2]*o.s+o.pos[2]];});
      o.mesh.faces.forEach(face=>{
        const p=face.map(j=>points[j]);const a=p[0],b=p[1],c=p[2],u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);
        const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n)||1;
        const light=Math.max(0,(n[0]*-.35+n[1]*.55+n[2]*.76)/len);const k=.48+.68*light;
        surfaces.push({p:p.map(project),z:p.reduce((sum,x)=>sum+x[2],0)/p.length,color:rgb(cols[o.c],k),edge:i===0?rgb(cols[o.c],k):'rgba(255,255,255,.18)'});
      });
    });
    surfaces.sort((a,b)=>a.z-b.z);
    for(const f of surfaces){ctx.beginPath();ctx.moveTo(f.p[0][0],f.p[0][1]);for(let j=1;j<f.p.length;j++)ctx.lineTo(f.p[j][0],f.p[j][1]);ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle=f.edge;ctx.lineWidth=.7;ctx.stroke();}
    const balls=[[-2.04,-.15,.4,.23,3],[1.97,.16,.45,.19,1],[-.78,1.55,.5,.15,2],[.72,-1.5,.7,.16,3]];
    for(let i=0;i<balls.length;i++){const [x,y,z,r,c]=balls[i],p=project([x,y+sin(t*1.3+i)*.11,z]),rad=r*scale*camera/(camera-z),g=ctx.createRadialGradient(p[0]-rad*.32,p[1]-rad*.37,rad*.03,p[0],p[1],rad);g.addColorStop(0,'#fff');g.addColorStop(.25,rgb(cols[c],1.25));g.addColorStop(.72,rgb(cols[c],.95));g.addColorStop(1,rgb(cols[c],.45));ctx.beginPath();ctx.arc(p[0],p[1],rad,0,TAU);ctx.fillStyle=g;ctx.fill();}
    for(let i=0;i<13;i++){const a=i*2.399+t*.08,r=scale*(2.1+(i%4)*.12),x=cx+cos(a)*r,y=cy+sin(a)*r*.64;ctx.globalAlpha=.38+(sin(t+i)+1)*.24;ctx.fillStyle=rgb(cols[i%5],1.18);ctx.beginPath();ctx.arc(x,y,1.5+i%3,0,TAU);ctx.fill();}ctx.globalAlpha=1;
  }
  function resize(){const rect=canvas.getBoundingClientRect();W=rect.width;H=rect.height;dpr=Math.min(devicePixelRatio||1,1.6);canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));draw();}
  function running(){return visible&&!document.hidden&&!paused;}
  function tick(now){frame=0;if(!running())return;const dt=last?Math.min((now-last)/1000,.05):0;last=now;t+=dt;draw();frame=requestAnimationFrame(tick);}
  function sync(){pause.setAttribute('aria-pressed',String(paused));pause.textContent=paused?'Play motion':'Pause motion';if(running()&&!frame){last=0;frame=requestAnimationFrame(tick);}else if(!running()&&frame){cancelAnimationFrame(frame);frame=0;last=0;}draw();}
  pause.addEventListener('click',()=>{paused=!paused;sync();});
  shuffle.addEventListener('click',()=>{palette=(palette+1)%palettes.length;stage.style.background=['radial-gradient(ellipse at 75% 8%,#845ec7,#352256 46%,#1a142c 82%)','radial-gradient(ellipse at 75% 8%,#267f83,#263a57 46%,#171d38 82%)','radial-gradient(ellipse at 75% 8%,#ad4d94,#592b63 46%,#211631 82%)'][palette];draw();});
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;drag=e.pointerId;downX=e.clientX;downY=e.clientY;canvas.setPointerCapture?.(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(drag!==e.pointerId)return;spinY+=(e.clientX-downX)*.012;spinX+=(e.clientY-downY)*.012;downX=e.clientX;downY=e.clientY;draw();});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,()=>{drag=null;});
  if(matchMedia('(pointer: coarse)').matches)hint.textContent='3D scene · shuffle colors';
  if('ResizeObserver'in window)new ResizeObserver(resize).observe(canvas);else window.addEventListener('resize',resize,{passive:true});
  if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();},{threshold:0}).observe(stage);
  document.addEventListener('visibilitychange',sync);reduced.addEventListener?.('change',()=>{paused=reduced.matches;sync();});
  resize();stage.classList.add('world-ready');sync();
})();
