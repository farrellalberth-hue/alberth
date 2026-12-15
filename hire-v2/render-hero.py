"""Render original beveled-metal AFH hero with procedural 3D lighting.
No third-party video, model or texture assets. Requires numpy and ffmpeg.
"""
import math
import sys
import subprocess
from pathlib import Path
import numpy as np

W,H,FPS,SECONDS=960,540,24,8
out=Path(sys.argv[1])
out.parent.mkdir(parents=True,exist_ok=True)
F=np.float32
xx,yy=np.meshgrid(np.linspace(-W/H,W/H,W,dtype=F),np.linspace(1,-1,H,dtype=F))
# Perspective camera, original extruded rounded cross. Static geometry is ray-marched once.
origin=np.array([.65,1.05,5.1],dtype=F)
target=np.array([.3,-.08,0],dtype=F)
def norm(v):
    return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-6)
forward=norm(target-origin)
right=norm(np.cross(forward,np.array([0,1,0],dtype=F)))
up=norm(np.cross(right,forward))
ray=norm(forward+xx[...,None]*right*.42+yy[...,None]*up*.42)
angle=-.28
cs,sn=F(math.cos(angle)),F(math.sin(angle))
def box(p, b, r):
    q=np.abs(p)-np.asarray(b,dtype=F)
    return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(np.max(q,axis=-1),0)-r
def sdf(p):
    x=p[...,0]*cs-p[...,1]*sn
    y=p[...,0]*sn+p[...,1]*cs
    q=np.stack((x,y,p[...,2]),axis=-1)
    d1=box(q,[.66,3.0,.17],.085)
    d2=box(q,[3.2,.66,.17],.085)
    k=F(.12)
    blend=np.maximum(k-np.abs(d1-d2),0)/k
    return np.minimum(d1,d2)-blend*blend*k*.25

dist=np.zeros((H,W),dtype=F)
for _ in range(68):
    p=origin+dist[...,None]*ray
    d=sdf(p)
    step=np.where((dist<12)&(d>.0015),np.maximum(d*.82,.0005),0)
    dist+=step
    if not np.any(step>0):break
p=origin+dist[...,None]*ray
hit=(dist<11)&(np.abs(sdf(p))<.009)
eps=F(.002)
n=norm(np.stack([sdf(p+np.eye(3,dtype=F)[i]*eps)-sdf(p-np.eye(3,dtype=F)[i]*eps) for i in range(3)],axis=-1))
ref=ray-2*np.sum(ray*n,axis=-1,keepdims=True)*n
X,Y,Z=p[...,0],p[...,1],p[...,2]
u=X*cs-Y*sn
v=X*sn+Y*cs
fres=np.power(np.clip(1+np.sum(ray*n,axis=-1),0,1),2.3)
# Fine parallel machined channels and a clear-coated dark chrome finish.
edge=np.minimum(np.abs(np.abs(u)-.70),np.abs(np.abs(v)-.70))
line=np.exp(-((edge-.027)/.013)**2)*.12+np.exp(-((edge-.068)/.012)**2)*.08
grain=.009*(np.sin(u*390+v*10)+np.sin(v*234-u*13))
rim=.1*np.power(np.clip(1-n[...,2],0,1),.6)
bg=np.exp(-((xx+.45)**2*1.4+yy**2*1.7))*.028
base=(.018+.17*fres+line+rim+grain)*hit+bg
encoder=subprocess.Popen(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-preset','fast','-crf','21','-pix_fmt','yuv420p','-movflags','+faststart',str(out)],stdin=subprocess.PIPE)
try:
    for j in range(FPS*SECONDS):
        t=2*math.pi*j/(FPS*SECONDS)
        # Long rectangular reflections move across the chrome like studio strip lights.
        a=F(.62*math.sin(t)+.12)
        stripe=ref[...,0]+.28*ref[...,1]-a
        white=(.17*np.exp(-(stripe/.17)**2)+.36*np.exp(-(stripe/.026)**2)+.10*np.exp(-((stripe+.25)/.12)**2))*hit
        rpos=F(.9*math.sin(t+.7))
        redpos=u+.38*v-rpos
        glow=np.exp(-(redpos/.25)**2)*(.40+.24*math.sin(t+.35)**2)
        grooves=.6+.4*np.sin(v*73+u*12)**2
        red=(glow*(.56+.44*grooves)+.25*np.exp(-(redpos/.045)**2))*hit
        red+=.035*np.exp(-((xx-.1-.42*math.sin(t))/.32)**2-yy**2)
        shade=np.clip(base+white,0,.82)
        rgb=np.stack((shade+red*.76,shade*.91+red*.045,shade*.88+red*.025),axis=-1)
        # Subtle vignette and display gamma. Keep light controlled, no hard flashes.
        rgb*=np.clip(1-.17*(xx*xx*.31+yy*yy),.62,1)[...,None]
        frame=np.uint8(np.clip(rgb,0,1)**.78*255)
        encoder.stdin.write(frame.tobytes())
finally:
    encoder.stdin.close()
if encoder.wait()!=0:raise SystemExit('ffmpeg failed')
print('Rendered original chrome film:',out, out.stat().st_size,'bytes')
