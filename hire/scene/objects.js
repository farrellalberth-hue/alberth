// Glass miniatures. Local meshes use a right-handed space with +Z towards the camera.
const swatches = {
  'web3-wallet':'110825 41217d 9650f9 dfbfff',
  'alberth-docs':'030d36 133dac 387dff c2e5ff',
  'trade-atelier':'170f0c 713e1d e38c37 ffe9ae',
  'workflow-ai':'021616 045553 08bca8 adfff1',
  'sales-ai':'210a0a 802009 ff5c21 ffcb9a',
  'career-ai':'061611 245541 79c19b d9ffe1',
  'medical':'001a1b 026668 00d3bd b6fff5',
  'transaction-lab':'1e0610 771731 f73862 ffb3af',
  'alberth-erp':'050f22 13397b 458ffb caf4ff',
  'learning-journey':'001815 0a5746 2ab984 acffdd',
  'wealth':'120c04 674219 e8a43f fff3b5',
  'viel':'050e20 133974 68a7ff d3f5ff'
}
const {cos,sin,PI,sqrt,hypot} = Math, tau=2*PI, white='#ffffff'
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
const palette=slug=>swatches[slug].split(' ').map(x=>'#'+x)

function pose(parent, x=0,y=0,z=0, ax=0,ay=0,az=0) {
  const A=cos(ax),B=sin(ax),C=cos(ay),D=sin(ay),E=cos(az),F=sin(az)
  return (u,v,w=0)=>{
    const j=A*v-B*w, k=B*v+A*w, i=C*u+D*k
    const a=x+E*i-F*j,b=y+F*i+E*j,c=z+C*k-D*u
    return parent? parent(a,b,c) : [a,b,c]
  }
}
function project([x,y,z]) {
  const f=5.6/(5.6-z)
  return [x*f,-y*f]
}
const disk=(r,n=48)=>seq(n,i=>[r*cos(i*tau/n),r*sin(i*tau/n)])
function rect(w,h,r,x=0,y=0) {
  return seq(28,i=>{
    const q=i/7|0, a=(q+i%7/6)*PI/2
    return [x+(q===0||q===3?1:-1)*(w/2-r)+r*cos(a),y+(q<2?1:-1)*(h/2-r)+r*sin(a)]
  })
}
function gradient(ctx,a,b,stops){
  const g=ctx.createLinearGradient(...a,...b)
  stops.forEach((c,i)=>g.addColorStop(i/(stops.length-1),c))
  return g
}
function path(ctx,pts,closed=true){
  ctx.beginPath()
  ctx.moveTo(...pts[0])
  for(let i=1;i<pts.length;i++)ctx.lineTo(...pts[i])
  if(closed)ctx.closePath()
}
function line(ctx,pts,paint,size=.004){
  path(ctx,pts,false)
  ctx.strokeStyle=paint; ctx.lineWidth=size; ctx.stroke()
}
function fill(ctx,pts,paint,border,width=.004){
  path(ctx,pts)
  ctx.fillStyle=paint; ctx.fill()
  if(border){ctx.strokeStyle=border;ctx.lineWidth=width;ctx.stroke()}
}
function glow(ctx,x,y,r,color,b=r){
  ctx.save();ctx.translate(x,y);ctx.scale(r,b)
  const lamp=ctx.createRadialGradient(0,0,0,0,0,1)
  lamp.addColorStop(0,color); lamp.addColorStop(1,color.slice(0,7)+'00')
  ctx.fillStyle=lamp;ctx.fillRect(-1,-1,2,2);ctx.restore()
}
function flash(ctx,[x,y],r,color){
  glow(ctx,x,y,r*4,color+'7b')
  glow(ctx,x,y,r*2,white+'cd',r*.15)
  glow(ctx,x,y,r*.13,white+'dd',r)
  glow(ctx,x,y,r*.42,white)
}
// Distant, soft illumination rendered once per miniature.
function stage(ctx,slug,aspect){
  const [night,base,main,light]=palette(slug)
  ctx.fillStyle=night;ctx.fillRect(-aspect,-1,aspect*2,2)
  glow(ctx,-.47,-.37,1.9,base+'ba',1.5)
  glow(ctx,.18,.11,1.22,main+'4b',.85)
  glow(ctx,0,.86,1.63,base+'8c',.39)
  glow(ctx,0,.79,.94,main+'98',.09)
  glow(ctx,.15,.79,.66,light+'75',.016)
  ctx.save();ctx.rotate(-.55)
  glow(ctx,-.3,-.7,1.8,main+'33',.37)
  glow(ctx,1.2,.71,1.7,main+'24',.31)
  ctx.restore()
  for(let i=2;i<94;i++){
    const x=aspect*sin(i*453.7),y=sin(i*i*.48)
    ctx.fillStyle=light+(i%5?'3b':'ad')
    ctx.beginPath();ctx.arc(x,y,.0018+(i%4)*.001,0,tau);ctx.fill()
  }
}

function render(ctx,slug,t,px,py,aspect,background){
  const [night,base,main,light]=palette(slug), viel=slug==='viel'
  const wave=sin(t*.66),sweep=cos(t*.82),drift=.028*sin(t*1.1)
  ctx.lineCap='round';ctx.lineJoin='round'
  if(viel)ctx.clearRect(-aspect,-1,2*aspect,2)
  else {
    if(background)ctx.drawImage(background,-aspect,-1,2*aspect,2)
    else stage(ctx,slug,aspect)
    glow(ctx,.02,.79,.58+drift,'#000000bd',.065)
  }
  ctx.save()
  const fit=Math.min(1,aspect/1.3)
  ctx.scale(fit,fit)
  const world=pose(null,px*.038,drift-py*.03,0,.055*sweep+.15*py,.22*wave+.34*px,-.032*wave-.04*px)
  const at=(frame,x,y,z=0)=>project(frame(x,y,z))
  const map=(frame,pts,z=0)=>pts.map(([x,y])=>at(frame,x,y,z))
  const ramp=(a,b,...colors)=>gradient(ctx,a,b,colors)
  const glaze=(pts,colors,angle=-.7)=>{
    const dx=cos(angle),dy=sin(angle)
    let low=Infinity,high=-Infinity
    for(const [x,y] of pts){const v=x*dx+y*dy;low=Math.min(v,low);high=Math.max(v,high)}
    return gradient(ctx,[dx*low,dy*low],[dx*high,dy*high],colors)
  }
  const frost=[light,white,light,main,base,main,light]
  const glass=[light,main,base,night,base,main,light]
  const edge=[white,main,light,base,main,white]
  const shade=[base,light,main,base,night,base,light]
  const facet=(pts,colors,angle,stroke=.005)=>{
    fill(ctx,pts,glaze(pts,colors,angle),stroke?glaze(pts,edge,angle+1.3):null,stroke)
  }
  // Extrude a rounded outline. Back, radial bevel, inner rim, then front face.
  function slab(frame,pts,d,colors=glass,angle=-.8,z=0){
    const a=map(frame,pts,z-d),b=map(frame,pts,z)
    const metal=glaze(a,shade,angle+.87)
    fill(ctx,a,metal,light+'c2',.006)
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length
      fill(ctx,[a[i],a[j],b[j],b[i]],metal,metal,.002)
    }
    facet(b,colors,angle,.009)
    return b
  }
  function rule(frame,x1,y1,x2,y2,color,width=.014,z=.01){
    line(ctx,[at(frame,x1,y1,z),at(frame,x2,y2,z)],color,width)
  }
  function orbit(front){
    const frame=pose(null,0,0,0,.3+.055*sin(t*.58),.05*wave,-.27+.06*cos(t*.5)+.08*py)
    const size=viel?1.02:1.13
    const point=(a,k=1)=>at(frame,k*size*cos(a),0,k*size*.79*sin(a))
    const start=front?0:PI
    for(const n of [1,1.08]){
      const pts=seq(58,i=>point(start+PI*i/57,n))
      const c=n===1?light:main
      line(ctx,pts,glaze(pts,[c+'12',c+'73',c+'1b',c+'54',c+'12'],.1),n===1?.003:.002)
    }
    for(let j=0;j<4;j++){
      const a=(t*(.41+.05*(j%2))+j*1.56+.24)%tau
      if((a<PI)!==front)continue
      const p=point(a,j%2?1.08:1)
      const tail=seq(14,i=>point(a-.29+i*.29/13,j%2?1.08:1))
      line(ctx,tail,ramp(tail[0],p,main+'00',light+'c0'),.006)
      flash(ctx,p,j===0?.036:.021,light)
    }
  }
  orbit(false)
  if(slug==='web3-wallet'){
    const f=pose(world,0,0,0,.14,-.36+sin(t*.38)*.24,-.14)
    const band=seq(4,i=>f(.48*sin(i*PI/2),0,.38*cos(i*PI/2)))
    // Four-sided crown and pavilion with separate, dark central girdle.
    for(const bottom of [false,true]){
      const tip=at(f,0,bottom?-.74:.79)
      const rim=band.map(([x,y,z])=>[x,y+(bottom?-.047:.029),z])
      const sorted=seq(4,i=>[rim[i],rim[(i+1)%4]]).sort((a,b)=>(a[0][2]+a[1][2])-(b[0][2]+b[1][2]))
      for(const [a,b] of sorted){
        const A=project(a),B=project(b)
        const cut=at(f,0,bottom?-.22:-.14,.11)
        const rt=[(A[0]+B[0])*.5,(A[1]+B[1])*.5]
        const c=a[2]>b[2]
        const g=ramp(tip,rt,...(c?[light,base,night,base,main]:[white,light,main,base,night]))
        fill(ctx,[tip,A,B],g,light,.005)
        const mix=(u,v,f)=>u.map((k,i)=>k*(1-f)+v[i]*f)
        fill(ctx,[tip,A,mix(rt,tip,.06)],ramp(A,rt,white+'b8',main+'13',night+'32'))
        fill(ctx,[tip,mix(B,tip,.095),mix(rt,tip,.22)],ramp(B,tip,light+'94',base+'25',white+'ad'))
        fill(ctx,[A,rt,B,cut],ramp(A,B,light+'e7',main+'af',night+'a0',light+'ec'),light+'a1',.004)
        line(ctx,[A,B,tip],ramp(A,tip,white,main,light,white),.007)
      }
    }
    flash(ctx,at(f,0,.79),.042,light)
    flash(ctx,at(f,-.48,.029),.069,light)
    flash(ctx,at(f,0,-.063,.38),.064,light)
  }
  if(slug==='alberth-docs'){
    const f=pose(world,0,0,0,.46,.29,.18)
    // Pages bend separately, with the ink attached to the surface.
    for(let i=-1;i<=1;i++){
      const page=(x,y,z=0)=>f(x,y+i*.34,z+i*.055-.9*y+.082*sin(4*x+i*.4+t*.8))
      const pts=[...seq(25,j=>[-.63+j*.0525,.22]),...seq(25,j=>[.63-j*.0525,-.22])]
      facet(map(page,pts),[main,light,white,light,'#6586d9',light,white],1.2,.005)
      for(let n=0;n<5;n++){
        const y=.13-.062*n
        line(ctx,seq(18,j=>at(page,-.46+j*(n===0?.024:n===4?.032:.051),y,.004)),n===0?base:base+'77',n===0?.024:.009)
      }
    }
    const arrow=pose(world,.45,-.28,.44,.04,-.12,-.15)
    slab(arrow,[[-.21,.21],[.21,.055],[.06,.002],[.195,-.13],[.115,-.21],[-.013,-.076],[-.078,-.22]],.067,['#dafcff','#1be4ff',main,base,main,'#94fafa'],1.2)
    flash(ctx,at(arrow,-.21,.21),.056,white)
  }
  if(slug==='trade-atelier'){
    const chart=pose(world,0,0,0,.09,-.34,.055)
    const data=[[-.41,.24],[-.13,.39],[.17,.28],[-.04,.21],[-.21,.18],[.005,.34],[.26,.26],[.42,.31]]
    for(let i=0;i<data.length;i++){
      const [y,h]=data[i],rise=[0,2,4,6,7].includes(i)
      const f=pose(chart,(i-3.5)*.237,y+.041*sin(t*1.18+i*1.1),0,0,-.18)
      const d=h*(1+.1*sin(t+i))
      rule(f,0,-d/2-.131,0,d/2+.136,main,.021)
      rule(f,-.006,-d/2-.13,-.006,d/2+.135,light,.008)
      slab(f,rect(.146,d,.013),.102,rise?[main,light,white,light,main,base,main]:[base,night,base,night,base],1.12)
      rule(f,-.054,d/2-.02,-.054,-d/2+.02,light,.006)
      if(rise) flash(ctx,at(f,-.045,d/2),.036,light)
      glow(ctx,at(f,0,0)[0],.779,.12,main+'5d',.038)
    }
  }
  if(slug==='workflow-ai'){
    const board=pose(world,0,0,0,.26,-.31,.1)
    const nodes=[[-.74,0],[0,0],[.71,.41],[.71,-.41]]
    const routes=[[[0,0],[-.74,0]],[[0,0],[.36,0],[.36,.41],[.71,.41]],[[0,0],[.36,0],[.36,-.41],[.71,-.41]]]
    routes.forEach((p,i)=>{
      const pts=map(board,p)
      line(ctx,pts,main+'79',.029);line(ctx,pts,light,.007)
      const a=(t*.39+i*.45)%1*(pts.length-1),j=a|0
      flash(ctx,pts[j].map((v,k)=>v+(pts[j+1][k]-v)*(a-j)),.036,light)
    })
    nodes.forEach(([x,y],i)=>{
      const c=pose(board,x,y,.13+.065*sin(t+i),0,0,i===1?PI/4:0)
      const pts=i===0?disk(.208):rect(.388,.388,.093)
      slab(c,pts,.154,i===1?frost:glass,-1.03)
      if(i===1){
        const branch=pose(c,0,0,0,0,0,-PI/4)
        for(let side of [1,-1]){
          line(ctx,map(branch,[[-.115,0],[-.013,0],[.052,side*.08],[.115,side*.08]]),night,.022)
          fill(ctx,map(pose(branch,.115,side*.08),disk(.024,14)),night)
        }
      }else if(i===2){
        line(ctx,map(c,[[-.091,.004],[-.024,-.068],[.099,.071]]),white,.036)
      }else if(i===0){
        fill(ctx,map(c,[[-.05,.093],[.087,0],[-.05,-.093]]),white)
      }else{
        for(let side of [1,-1])rule(c,-.072,side*.072,.072,-side*.072,white,.032)
      }
      flash(ctx,at(c,-.152,.164),.034,white)
    })
  }
  if(slug==='sales-ai'){
    for(const i of [-1,1]){
      const f=pose(world,.21*i,-.158*i+.04*sin(t+i),i*.2,.01,-.32*i,-.083*i)
      const bubble=rect(.889,.62,.176)
      bubble.splice(21,0,[.01,-.31],[.215,-.47],[.213,-.31])
      slab(f,bubble,.125,i===1?[light,main,base,main,light]:glass,-1.15)
      if(i===1)for(let j=-1;j<=1;j++){
        const dot=pose(f,j*.173,.019+.027*sin(t*3-j*1.3),.03)
        slab(dot,disk(.053,20),.024,[white,light],1.15)
      }
      else {
        rule(f,-.258,.1,.23,.1,light,.029)
        rule(f,-.258,-.016,.083,-.016,light,.029)
      }
      flash(ctx,at(f,-.282,.308),.051,white)
    }
  }
  if(slug==='career-ai'||slug==='transaction-lab'){
    const cv=slug==='career-ai'
    const f=pose(world,-.067,.015,0,.08,-.35,.161)
    const body=rect(.85,1.168,.072)
    if(!cv)body.splice(21,0,...seq(15,i=>[(i-7)*.051,-.584+(i%2)*.061]))
    slab(f,body,.097,[main,light,white,light,main,light],-1.02)
    if(cv){
      const portrait=pose(f,-.221,.332,.02)
      fill(ctx,map(pose(portrait,0,.052),disk(.078,20)),base)
      const shoulders=seq(20,i=>at(portrait,-.135*cos(i*PI/19),-.12+.098*sin(i*PI/19)))
      fill(ctx,shoulders,base)
      rule(f,-.014,.378,.28,.378,base,.04)
      rule(f,-.014,.282,.19,.282,base+'bd',.017)
    }else{
      for(let j=0;j<24;j++)rule(f,-.307+j*.026,.427,-.307+j*.026,.292,night,j%3?.008:.02)
      rule(f,-.3,.2,.303,.2,base,.013)
    }
    for(let j=0;j<5;j++){
      const y=.082-j*.102
      rule(f,-.29,y,j===4?.032:cv?.267:.076,y,base+'cc',j===0?.03:.017)
      if(!cv)rule(f,.189,y,.3,y,base,.021)
    }
    const mark=pose(f,.36,-.247,.121+.038*sin(t),-.03,.21,-.12)
    slab(mark,disk(.253),.087,glass,1.15)
    line(ctx,map(mark,[[-.135,.006],[-.044,-.09],[.129,.085]]),white,.049)
    flash(ctx,at(mark,-.098,.23),.065,light)
    flash(ctx,at(f,.34,.584),.04,white)
  }
  if(slug==='medical'){
    const pill=pose(world,0,0,0,.41+.08*wave,.084,-.664+.086*sweep)
    const R=.302, h=.444
    // A capsule is a surface of revolution. Find each ring's two silhouette
    // points in camera space, then shade each half behind its curved seam.
    const center=at(pill,0,0),top=at(pill,0,h),bot=at(pill,0,-h)
    const dx=top[0]-bot[0],dy=top[1]-bot[1],len=hypot(dx,dy)
    const vx=dx/len,vy=dy/len
    const local=(p,x,y)=>[p[0]-x*vy+y*vx,p[1]+x*vx+y*vy]
    const cap=(p,r,side)=>seq(34,i=>local(p,r*cos(PI*i/33),side*r*sin(PI*i/33)))
    const rTop=R*5.6/(5.6-pill(0,h)[2]),rBot=R*5.6/(5.6-pill(0,-h)[2])
    const up=cap(top,rTop,1),down=cap(bot,rBot,-1).reverse()
    const seam=seq(36,i=>local(center,R*cos(PI*i/35),-.121*sin(PI*i/35)))
    for(const side of [-1,1]){
      const contour=side===1?[...up,...seam.slice().reverse()]:[...down,...seam]
      const c=side===1?top:bot,r=side===1?rTop:rBot
      const g=ramp(local(c,-r,0),local(c,r,0),...(side===1?
        [light,main,light,main,'#079688',base,night,base,main]:
        ['#b3e6ed','#ecfffc',white,'#edfffd','#aedbdc','#79adae','#306e73','#83bdbf']))
      ctx.save()
      fill(ctx,contour,g)
      ctx.clip()
      const rim=ctx.createRadialGradient(...c,r*.21,...c,r*1.01)
      rim.addColorStop(0,'#00000000');rim.addColorStop(.8,night+'55');rim.addColorStop(1,night+'ca')
      fill(ctx,cap(c,r*1.15,side),rim)
      glow(ctx,...local(c,-.086,.08),.208,'#ffffffbd')
      line(ctx,[local(c,-.167,-side*.42),local(c,-.16,.013)],white+'79',.047)
      line(ctx,cap(c,r*.94,side).slice(side===1?19:0),light+'80',.008)
      ctx.restore()
      line(ctx,contour,light+'ca',.006)
    }
    line(ctx,seam,night+'cb',.021)
    line(ctx,seam.map(p=>local(p,0,.014)),light,.01)
    flash(ctx,seam[25],.06,white)
    flash(ctx,up[21],.045,light)
    // Tiny suspended spheres around the blister.
    for(let j=0;j<4;j++){
      const a=t*.31+1.5*j,r=.049+j*.012
      const p=at(world,.85*cos(a),.59*sin(a),.28*sin(a))
      const ball=ctx.createRadialGradient(p[0]-.025,p[1]-.034,.002,...p,r+.03)
      ;[white,light,main,base,night,main].forEach((c,i)=>ball.addColorStop(i/5,c))
      ctx.beginPath();ctx.arc(...p,r,0,tau);ctx.fillStyle=ball;ctx.fill()
    }
  }
  if(slug==='alberth-erp'){
    const f=pose(world,0,0,0,.334,-.746+.19*sin(.46*t),.043)
    const blocks=[]
    for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1]){
      const d=.235+.028*sin(t*1.19),h=d+.042
      const pos=pose(f,x*d,y*h,z*d)
      blocks.push({pos,depth:pos(0,0,0)[2],x,y,z})
    }
    blocks.sort((a,b)=>a.depth-b.depth)
    for(const {pos,x,y,z} of blocks){
      const r=.192
      const P=(i,j,k)=>at(pos,r*i,r*j,r*k)
      if(x+y+z===3)glow(ctx,...P(-1,-1,1),.54,light+'7b')
      facet([P(1,1,-1),P(1,1,1),P(1,-1,1),P(1,-1,-1)],[main,base,night,base,main],-.81,.008)
      facet([P(-1,1,1),P(1,1,1),P(1,-1,1),P(-1,-1,1)],[light,main,base,main,light],1.07,.008)
      facet([P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1)],[main,light,white,light,main],.35,.008)
      line(ctx,[P(1,-1,.935),P(1,1,.935),P(1,1,-.98)],light+'96',.006)
      line(ctx,[P(-1,.91,1),P(.91,.91,1),P(.91,-1,1)],white+'8c',.004)
      if(x+y+z>=1)flash(ctx,P(1,1,1),.04,white)
    }
  }
  if(slug==='learning-journey'){
    const f=pose(world,0,-.04,0,.763,.018,-.12)
    for(let side of [-1,1]){
      for(let i=0;i<4;i++){
        const lift=i*.044+(i===3?.087+.027*sin(t*1.39):0)
        const page=(x,y,z=0)=>f(x*side,.021+.18*sin(x*3.31)+lift*x+.08*i*.31,-y+z)
        const pts=[...seq(23,j=>[j*.036,.6]),...seq(23,j=>[(22-j)*.036,-.6])]
        const front=map(page,pts)
        facet(front,i===0?glass:[base,light,white,'#dffff2',light,main],side===1?.004:PI,.009)
        if(i===3){
          for(let n=0;n<8;n++){
            const y=-.431+n*.12
            line(ctx,seq(16,j=>at(page,.106+j*(n===0||n===7?.023:.039),y)),base+'9d',n===0?.024:.009)
          }
          flash(ctx,at(page,.493,.59),.05,light)
        }
      }
    }
    const ribbon=seq(18,i=>[.18-.011*i,-.04+.018*sin(i*.15),.045*i])
    const tail=ribbon.slice().reverse().map(([x,y,z])=>[x+.105,y,z])
    facet([...ribbon,...tail].map(p=>at(f,...p)),glass,.36)
  }
  if(slug==='wealth'){
    const basepose=pose(world,-.12,-.47,0,.265,.01,.026)
    function coin(frame,R,thickness,w=1){
      // Coin lies in the local XZ plane. Find the near arc for the milled edge.
      const origin=frame(0,0,0)
      const start=Math.atan2(frame(R,0,0)[2]-origin[2],frame(0,0,R)[2]-origin[2])
      const arc=(y,total=PI,N=40)=>seq(N+1,i=>{
        const a=start+total*i/N
        return at(frame,R*cos(a),y,R*sin(a))
      })
      const near=arc(thickness),far=arc(0)
      facet([...near,...far.slice().reverse()],[main,base,light,white,main,base,night,base,main,light,base],.05,.005)
      for(let n=0;n<39;n++)line(ctx,[far[n],near[n]],n%2?night+'9f':light+'82',.004)
      const face=arc(thickness,tau,72)
      facet(face,[main,light,white,main,light,main,base],-.53,.006)
      const inner=disk(R*.865,64).map(([x,z])=>at(frame,x,thickness,z))
      facet(inner,[base,main,light,main,base,light],1.16,.006)
      if(w){
        const inset=(x,z)=>at(frame,x*R,thickness+.007,z*R)
        for(let s of [-1,1]){
          const outer=[inset(-.445,0),inset(0,.655*s),inset(.445,0),inset(0,.22*s)]
          facet(outer,[base,light,white,base],.48,.004)
        }
      }
    }
    for(let i=0;i<6;i++)coin(pose(basepose,-.292,i*.105,-.07),.435,.091,i===5)
    for(let i=0;i<3;i++)coin(pose(basepose,.44,i*.105,.37),.346,.091,i===2)
    const hero=pose(world,.352,.261+drift,.082,1.26,-.04+.45*sweep,-.254)
    coin(hero,.418,.077)
    flash(ctx,at(hero,-.21,.077,-.36),.071,white)
    flash(ctx,at(basepose,-.526,.615,.284),.062,white)
  }
  orbit(true)
  ctx.restore()
}

const mounted=new WeakMap()
export function mountObjects(root=document){
  const nodes=[...root.querySelectorAll('[data-object]')]
  if(root.matches?.('[data-object]'))nodes.unshift(root)
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const small=matchMedia('(max-width: 760px), (pointer: coarse)')
  const items=new Map(),active=new Set()
  let raf=0,previous=0,time=0,stopped=false
  function wake(){
    if(!raf && !document.hidden && active.size && !stopped)raf=requestAnimationFrame(draw)
  }
  function draw(now){
    raf=0
    if(!active.size || document.hidden || stopped)return
    const interval=small.matches?1000/24:1000/30
    if(!motion.matches && now-previous<interval-1)return wake()
    time+=Math.min(68,now-previous)/1000;previous=now
    for(const item of active){
      const {node,slug,frame,ctx}=item
      if(!node.isConnected){active.delete(item); continue}
      if(item.parent.classList.contains('artboard') && !item.parent.matches('.in-hand,:hover') && !item.parent.closest('a:focus-visible'))continue
      if(item.dirty){
        const w=node.clientWidth,h=node.clientHeight
        if(!w||!h)continue
        const scale=Math.min(devicePixelRatio||1,small.matches?1.55:1.8,(small.matches?680:1000)/w,760/h)
        frame.width=Math.max(1,Math.round(w*scale))
        frame.height=Math.max(1,Math.round(h*scale))
        const aspect=frame.width/frame.height
        ctx.setTransform(frame.height/2,0,0,frame.height/2,frame.width/2,frame.height/2)
        if(slug!=='viel'){
          const plate=document.createElement('canvas')
          plate.width=Math.ceil(280*aspect);plate.height=280
          const bg=plate.getContext('2d')
          bg.setTransform(140,0,0,140,plate.width/2,140)
          stage(bg,slug,aspect+.01)
          item.plate=plate
        }
        item.dirty=false
      }
      item.x+=.135*(item.px-item.x);item.y+=.135*(item.py-item.y)
      const still=motion.matches
      render(ctx,slug,still?0:time+item.phase,still?0:item.x,still?0:item.y,frame.width/frame.height,item.plate)
      if(!frame.parentNode)node.append(frame)
    }
    if(!motion.matches)wake()
  }
  function setVisible(entries){
    for(const {target,isIntersecting} of entries){
      const item=items.get(target)
      if(!item)continue
      if(isIntersecting)active.add(item);else active.delete(item)
    }
    wake()
  }
  function resize(entries){
    if(entries?.length){
      for(const {target} of entries){const item=items.get(target);if(item)item.dirty=true}
    }else for(const item of items.values())item.dirty=true
    wake()
  }
  const io=window.IntersectionObserver?new IntersectionObserver(setVisible,{rootMargin:'80px'}):null
  const ro=window.ResizeObserver?new ResizeObserver(resize):null
  for(const node of nodes){
    const slug=node.dataset.object,parent=node.parentElement
    if(!Object.hasOwn(swatches,slug)||mounted.has(node)||!parent)continue
    const frame=document.createElement('canvas'),ctx=frame.getContext('2d')
    if(!ctx)continue
    frame.setAttribute('aria-hidden','true')
    const item={node,parent,frame,ctx,slug,dirty:true,phase:items.size*.44,x:0,y:0,px:0,py:0}
    item.move=e=>{
      if(motion.matches||e.pointerType==='touch')return
      const box=node.getBoundingClientRect()
      if(!box.width||!box.height)return
      item.px=Math.min(1,Math.max(-1,(e.clientX-box.left)*2/box.width-1))
      item.py=Math.min(1,Math.max(-1,(e.clientY-box.top)*2/box.height-1))
    }
    item.reset=()=>{item.px=item.py=0}
    parent.addEventListener('pointermove',item.move,{passive:true})
    parent.addEventListener('pointerleave',item.reset)
    mounted.set(node,item);items.set(node,item)
    if(io)io.observe(node);else active.add(item)
    ro?.observe(node)
  }
  if(!items.size){ro?.disconnect();io?.disconnect();return ()=>{}}
  if(!ro)window.addEventListener('resize',resize)
  const visibility=()=>{
    if(document.hidden){cancelAnimationFrame(raf);raf=0}
    else wake()
  }
  document.addEventListener('visibilitychange',visibility)
  motion.addEventListener('change',wake)
  wake()
  return ()=>{
    stopped=true;cancelAnimationFrame(raf);io?.disconnect();ro?.disconnect()
    document.removeEventListener('visibilitychange',visibility)
    motion.removeEventListener('change',wake)
    if(!ro)window.removeEventListener('resize',resize)
    for(const {node,parent,frame,move,reset} of items.values()){
      parent.removeEventListener('pointermove',move);parent.removeEventListener('pointerleave',reset)
      frame.remove();mounted.delete(node)
    }
    items.clear();active.clear()
  }
}
