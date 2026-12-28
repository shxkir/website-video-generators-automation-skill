# tileable poured-concrete detail: R,G = normal xy, B = tone. everything periodic by construction (built in fourier space)
import os
import numpy as np
from PIL import Image
N=1024; rng=np.random.default_rng(7); fx=np.fft.fftfreq(N)*N; k=np.hypot(*np.meshgrid(fx,fx)); k[0,0]=1
def noise(beta,lo=0,hi=1e9,sx=1,sy=1):
    kk=np.hypot(fx[None,:]*sx,fx[:,None]*sy); kk[0,0]=1
    f=np.fft.fft2(rng.standard_normal((N,N)))*kk**(-beta/2)*(k>=lo)*(k<=hi); f[0,0]=0; x=np.fft.ifft2(f).real; return x/x.std()
wrap=lambda d: d-N*np.round(d/N)
yy,xx=np.mgrid[0:N,0:N]
def dots(n,rmin,rmax,soft):
    h=np.zeros((N,N))
    for _ in range(n):
        cx,cy=rng.integers(0,N,2); r=rmin+(rmax-rmin)*rng.random()**3; R=int(r*2+3); ys=np.arange(cy-R,cy+R+1); xs=np.arange(cx-R,cx+R+1)
        d=np.hypot((xs-cx)[None,:],(ys-cy)[:,None]*rng.uniform(.8,1.2)); v=np.clip((r-d)/soft,0,1); ix=np.ix_(ys%N,xs%N); h[ix]=np.maximum(h[ix],v)
    return h
def cracks(n):
    h=np.zeros((N,N))
    for _ in range(n):
        x,y=rng.random(2)*N; a=rng.random()*6.28; L=rng.integers(120,420)
        for s in range(L):
            a+=rng.normal()*.16; x+=np.cos(a); y+=np.sin(a); i,j=int(y)%N,int(x)%N; h[i,j]=1; 
            if s%2: h[(i+1)%N,j]=max(h[(i+1)%N,j],.5)
    return h
big=noise(2.6,1,14); mid=noise(2.0,8,90); fine=noise(1.0,90,420); trowel=noise(1.6,6,200,1,5)
pits=dots(1500,.8,5.5,1.2); crack=cracks(7); agg=dots(5200,.8,2.6,1.0)
h=mid*.55+trowel*.35+fine*.24-pits*2.6-crack*2.2+agg*.25
f=np.fft.fft2(h)*np.exp(-(k/330)**2); h=np.fft.ifft2(f).real
gx=(np.roll(h,-1,1)-np.roll(h,1,1))*.5; gy=(np.roll(h,-1,0)-np.roll(h,1,0))*.5
nz=1/np.sqrt((gx*.55)**2+(gy*.55)**2+1); R=.5-.5*gx*.55*nz; G=.5+.5*gy*.55*nz
tone=.5+big*.070+mid*.040+trowel*.030+fine*.030-pits*.24-crack*.22+agg*rng.normal(0,.05,(N,N))
im=np.clip(np.stack([R,G,tone],2),0,1); Image.fromarray((im*255).astype(np.uint8)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/world/assets/concrete.webp'),quality=82); Image.fromarray((im*255).astype(np.uint8)).save('concrete.png')
print(os.path.getsize(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/world/assets/concrete.webp'))//1024,'KB',im.mean((0,1)),im.std((0,1)))
