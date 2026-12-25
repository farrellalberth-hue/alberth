// Orthographic ray-sphere hit. The surface, cloud layer and terminator move independently.
const vert=`attribute vec2 corner;
varying vec2 v;
void main(){v=corner;gl_Position=vec4(corner,0.,1.);}`;
const frag=`precision highp float;
varying vec2 v;
uniform sampler2D earth;
uniform sampler2D weather;
uniform float angle,cloudTime;
const float pi=3.14159265;
vec2 uv(vec3 normal,float rotation){
  float a=.24;
  normal.xy=mat2(cos(a),sin(a),-sin(a),cos(a))*normal.xy;
  a=.26;
  normal.yz=mat2(cos(a),-sin(a),sin(a),cos(a))*normal.yz;
  return vec2(fract(.5+rotation+atan(normal.x,normal.z)/(2.*pi)),.5-asin(clamp(normal.y,-1.,1.))/pi);
}
void main(){
  vec2 p=v*1.24;
  float r=length(p);
  vec3 light=normalize(vec3(-.87,.51,-.028));
  float sun=max(0.,dot(normalize(p),light.xy));
  float dist=max(0.,r-1.);
  vec3 atmo=(vec3(.18,.50,1.)*exp(-dist*101.)+vec3(.023,.15,.58)*exp(-dist*22.))*(.15+sun);
  atmo+=vec3(.75,.87,1.)*exp(-dist*188.)*pow(sun,3.);
  vec2 sparkle=p-light.xy;
  atmo+=vec3(.19,.32,.53)*exp(-length(sparkle)*14.);
  if(r>1.){
   gl_FragColor=vec4(atmo*(1.-smoothstep(.15,.24,dist)),1.); return;
  }
  vec3 normal=vec3(p,sqrt(max(0.,1.-r*r)));
  vec2 pos=uv(normal,angle);
  vec3 color=texture2D(earth,pos).rgb;
  vec3 aux=texture2D(weather,pos).rgb;
  float water=smoothstep(.28,.8,aux.b);
  vec3 cn=vec3(p/1.006,sqrt(max(0.,1.-r*r/1.012036)));
  vec2 cloudUV=uv(cn,angle+cloudTime);
  float clouds=texture2D(weather,cloudUV).g;
  float shadow=texture2D(weather,cloudUV+vec2(-.002,-.001)).g;
  float day=dot(light,normal);
  float sunlight=smoothstep(-.12,.54,day);
  float terminator=1.-smoothstep(.0,.25,abs(day));
  float spec=pow(max(0.,dot(reflect(-light,normal),vec3(0.,0.,1.))),44.);
  vec3 sea=mix(color*vec3(.43,.81,1.18),vec3(.014,.115,.30),.42);
  vec3 rock=color*vec3(.85,.96,1.08)+vec3(.008,.043,.076);
  vec3 surface=mix(rock,sea,water)*(1.-.54*shadow);
  surface+=vec3(.96,.86,.72)*water*spec*.55;
  vec3 lit=mix(surface,vec3(1.,1.,1.),clamp(clouds*1.15,0.,1.));
  lit*=.36+.84*sqrt(max(0.,day));
  vec3 dark=vec3(.004,.011,.031)+vec3(.05,.09,.18)*(.43*color.r+.32*clouds+.17*(1.-water));
  float city=max(0.,aux.r-.014)*pow(1.-.72*clouds,2.);
  dark+=vec3(1.,.62,.23)*pow(city,.78)*1.7;
  vec3 col=mix(dark,lit,sunlight);
  col+=terminator*(vec3(.13,.045,.018)*clouds+vec3(.008,.019,.052));
  float rim=1.-normal.z;
  col+=pow(rim,2.9)*vec3(.085,.34,.86)*(.24+sun);
  col+=pow(rim,13.)*vec3(.74,.89,1.)*(.14+.96*sun);
  col+=vec3(.23,.36,.52)*exp(-length(sparkle)*14.);
  gl_FragColor=vec4(col,1.);
}`;
// Canvas fallback for browsers with hardware acceleration disabled.
// Cache the sphere normals, UVs and solar lighting once per render size.
function software(canvas,maps){
 const ctx=canvas.getContext('2d',{alpha:false});
 const tex=document.createElement('canvas');
 const W=tex.width=2048,H=tex.height=1024,mask=W-1;
 const read=tex.getContext('2d',{willReadFrequently:true});
 const [map,weather]=maps.map(img=>{
   read.drawImage(img,0,0,W,H);return read.getImageData(0,0,W,H).data
 });
 tex.width=tex.height=1;
 const {cos,sin,sqrt,exp,max,min,PI,asin,atan2}=Math;
 const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const sx=cos(.24),sy=sin(.24),tx=cos(.26),ty=sin(.26);
 function lookup(x,y,z){
   const u=.5+atan2(sx*x-sy*y,tx*z-ty*(sy*x+sx*y))/(2*PI);
   const v=.5-asin(min(1,max(-1,tx*(sy*x+sx*y)+ty*z)))/PI;
   return min(H-1,v*H|0)*W+((u*W|0)&mask)
 }
 let frame,idx,uv,cloud,shape,n;
 function prepare(size){
   canvas.width=canvas.height=size;
   frame=ctx.createImageData(size,size);
   const dim=Math.ceil(.52*size*size)+2*size;
   idx=new Int32Array(dim);uv=new Int32Array(dim);cloud=new Int32Array(dim);
   shape=new Float32Array(dim*7);n=0;
   const b=frame.data;
   for(let iy=0;iy<size;iy++)for(let ix=0;ix<size;ix++){
     const x=2.48*((ix+.5)/size-.5),y=2.48*(.5-(iy+.5)/size);
     const r=sqrt(x*x+y*y),p=(iy*size+ix)*4,lum=-.862*x+.506*y;
     const sun=max(0,lum/(r||1)),dx=x+.862,dy=y-.506,spark=exp(-14*sqrt(dx*dx+dy*dy));
     b[p+3]=255;
     if(r>1){
       const d=r-1,f=255*(1-smooth((d-.15)/.09)),k=(.15+sun)*exp(-d*101),m=(.15+sun)*exp(-d*22),l=exp(-d*188)*sun**3;
       b[p]=f*(.18*k+.023*m+.75*l+.19*spark);
       b[p+1]=f*(.5*k+.15*m+.87*l+.32*spark);
       b[p+2]=f*(k+.58*m+l+.53*spark);continue;
     }
     const z=sqrt(1-r*r),day=lum-.028*z,light=smooth((day+.12)/.66);
     const edge=(1-z)**2.9*(.24+sun),air=(1-z)**13*(.14+.96*sun),band=1-smooth(Math.abs(day)*4);
     const i=n*7;
     idx[n]=p;uv[n]=lookup(x,y,z);cloud[n]=lookup(x/1.006,y/1.006,sqrt(1-r*r/1.012036));
     shape[i]=light*(.36+.84*sqrt(max(0,day)));
     shape[i+1]=1-light;
     shape[i+2]=min(1,max(0,2*day*z+.028))**44*135;
     shape[i+3]=255*(.085*edge+.74*air+.23*spark+.008*band);
     shape[i+4]=255*(.34*edge+.89*air+.36*spark+.019*band);
     shape[i+5]=255*(.86*edge+air+.52*spark+.052*band);
     shape[i+6]=band;n++;
   }
 }
 function paint(angle,time){
   const a=Math.round(W*angle),c=Math.round(W*(angle+time)),b=frame.data;
   for(let j=0,i=0;j<n;j++,i+=7){
     const hit=uv[j],q=cloud[j],p=idx[j],pos=((hit&~mask)|((hit+a)&mask))*4;
     const cp=((q&~mask)|((q+c)&mask))*4;
     const co=weather[cp+1]/255,haze=min(1,co*1.15),water=weather[pos+2]/255;
     const strength=shape[i],dark=shape[i+1],spec=shape[i+2]*water;
     const city=max(0,weather[pos]-3.57)*(1-0.72*co)**2;
     const lights=(city*1.63+sqrt(city)*3.5)*dark;
     const base=(.43*map[pos]+81.6*co+43.35*(1-water))*dark;
     const land=strength*(1-haze)*(1-.0021*weather[max(0,cp-4*W-16)+1]);
     const sea=land*water,rock=land-sea;
     const white=255*haze*strength,glint=spec*strength*(1-haze),dawn=shape[i+6]*co;
     b[p]=rock*(.85*map[pos]+2)+sea*(.249*map[pos]+1.5)+.96*glint+white+lights+dark+.05*base+shape[i+3]+33*dawn;
     b[p+1]=rock*(.96*map[pos+1]+11)+sea*(.47*map[pos+1]+12)+.86*glint+white+.62*lights+2.8*dark+.09*base+shape[i+4]+11*dawn;
     b[p+2]=rock*(1.08*map[pos+2]+19)+sea*(.684*map[pos+2]+32)+.72*glint+white+.23*lights+7.9*dark+.18*base+shape[i+5]+5*dawn;
   }
   ctx.putImageData(frame,0,0);
 }
 return {paint,prepare};
}
function hardware(gl,maps){
 const pipeline=gl.createProgram();
 function add(kind,source){
   const unit=gl.createShader(kind);gl.shaderSource(unit,source);gl.compileShader(unit);
   if(!gl.getShaderParameter(unit,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(unit));
   gl.attachShader(pipeline,unit);gl.deleteShader(unit);
 }
 add(gl.VERTEX_SHADER,vert);add(gl.FRAGMENT_SHADER,frag);gl.linkProgram(pipeline);
 if(!gl.getProgramParameter(pipeline,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pipeline));
 gl.useProgram(pipeline);
 const corner=gl.getAttribLocation(pipeline,'corner');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
 const loc=name=>gl.getUniformLocation(pipeline,name);
 const longitude=loc('angle'),clouds=loc('cloudTime');
 maps.forEach((img,i)=>{
   gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.uniform1i(loc(i?'weather':'earth'),i);
 });
 return {paint(a,t){gl.uniform1f(longitude,a%1);gl.uniform1f(clouds,t%1);gl.drawArrays(gl.TRIANGLES,0,3);},prepare(size){
    gl.canvas.width=gl.canvas.height=size;gl.viewport(0,0,size,size);
 }};
}
export async function earth(box,reduce){
 let canvas=box.querySelector('canvas'),button=box.querySelector('button');
 const maps=await Promise.all(['surface','weather'].map(async name=>{
    const img=new Image();img.src=new URL('art/'+name+'.webp',import.meta.url);await img.decode();return img;
 }));
 let instance,accelerated=false;
 try{
   const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});
   if(gl){instance=hardware(gl,maps);accelerated=true}
 }catch{
   const copy=canvas.cloneNode(false);canvas.replaceWith(copy);canvas=copy
 }
 instance??=software(canvas,maps);
 let active=false,spin=!reduce.matches,a=.295,t=0,last=0,id=0,held=false,dirty=true,x=0;
 function draw(now){
  id=0;
  if(!active||document.hidden)return;
  const delta=last?Math.min(now-last,150):0;
  if(last&&!dirty&&delta<(accelerated?40:56)){if(spin&&!held)request();return}
  if(spin&&!held){a+=delta*.000016;t+=delta*.0000018}
  last=now;dirty=false;
  instance.paint(a,t);
  box.classList.add('ready');
  if(spin&&!held)request();
 }
 function request(){if(!id&&active)id=requestAnimationFrame(draw)}
 function redraw(){dirty=true;request()}
 function resize(){
   const size=Math.min(accelerated?1440:760,Math.round(box.clientWidth*Math.min(window.devicePixelRatio,1.65)));
   if(!size||canvas.width===size&&canvas.height===size)return;instance.prepare(size);redraw()
 }
 function status(){
   button.setAttribute('aria-label',spin?'Pause Earth rotation':'Rotate Earth');
   button.querySelector('use').setAttribute('href',spin?'#pause':'#play');
   last=0;redraw();
 }
 button.hidden=false;
 button.onclick=()=>{spin=!spin;status()};
 reduce.addEventListener('change',()=>{spin=!reduce.matches;status()});
 canvas.onpointerdown=e=>{held=true;x=e.clientX;canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(held){a-=(e.clientX-x)/Math.max(1,canvas.clientWidth)*.56;x=e.clientX;redraw()}};
 canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{held=false;last=0;redraw()};
 document.addEventListener('visibilitychange',()=>{last=0;redraw()});
 new IntersectionObserver(([o])=>{active=o.isIntersecting;last=0;redraw()}).observe(canvas);
 canvas.addEventListener('webglcontextlost',()=>{active=false;box.classList.remove('ready');button.hidden=true});
 new ResizeObserver(resize).observe(box);resize();status();
}
