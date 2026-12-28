import numpy as np
F=32
def per(xs,ys):
    # periodic smooth curve through (percent,value)
    xs=np.array(xs)/100; ys=np.array(ys,float); t=np.arange(256)/256
    X=np.concatenate([xs-1,xs,xs+1]); Y=np.tile(ys,3); v=np.interp(t,X,Y)
    k=np.exp(-.5*(np.arange(-24,25)/8.)**2); k/=k.sum(); v=np.convolve(np.concatenate([v[-24:],v,v[:24]]),k,'valid')
    return lambda p: np.interp(np.mod(p,1),np.append(t,1),np.append(v,v[0]))
HIP=per([0,8,20,35,50,60,72,85,95],[29,27,16,2,-11,-5,18,33,31])
KNEE=per([0,6,14,28,40,50,60,70,80,92],[4,10,19,11,4,8,36,64,48,8])
ANK=per([0,6,18,35,46,54,62,72,85],[0,-7,2,8,11,2,-19,-6,1])
def rx(d): a=np.radians(-d); c,s=np.cos(a),np.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(d): a=np.radians(d); c,s=np.cos(a),np.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(d): a=np.radians(d); c,s=np.cos(a),np.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
# blender frame: x = the person's left, -y forward, z up. rx(+) tips the top backwards (towards +y)... so a leg swings forward with rx(-)?
def axr(ax,d):
    ax=np.array(ax,float); ax/=np.linalg.norm(ax); a=np.radians(d); K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
FT=[np.zeros(65)]
def FIX(p): return float(np.interp(np.mod(p,1),np.linspace(0,1,65),FT[0]))
VEL=1.12   # metres in one full cycle
FA={}   # forearm axis in the rest pose, set by clips()
def pose(clip,t):
    """t in 0..1 → dict bone: 3x3 local rotation, plus root offset"""
    R={}; tau=2*np.pi
    down=dict(L=ry(44),R=ry(-44))      # out of the A pose; x>0 is left
    if clip=='walk':
        pl,pr=t,t+.5
        R['pelvis']=rz(5*np.cos(tau*(t)))@ry(-3.5*np.sin(tau*(t+.02)))@rx(-3)
        R['spine']=rz(-4*np.cos(tau*t))@ry(2.2*np.sin(tau*t))@rx(-1)
        R['chest']=rz(-6*np.cos(tau*t))@ry(1.5*np.sin(tau*t))@rx(-1)
        R['neck']=rz(2.5*np.cos(tau*t))@rx(-1); R['head']=rz(2.5*np.cos(tau*t))@rx(-2.5+1.2*np.cos(2*tau*t))
        for s,p in(('L',pl),('R',pr)):
            sg=1 if s=='L' else -1
            R['thigh.'+s]=rx(HIP(p)*.88+FIX(p))@ry(sg*7.4); R['shin.'+s]=rx(-KNEE(p)); R['foot.'+s]=rx(ANK(p)-FIX(p)*.6)@ry(-sg*7.4)@rz(sg*5)
            R['toe.'+s]=rx(max(0,28*np.exp(-((np.mod(p,1)-.57)/.06)**2)))
            sw=-np.cos(tau*(p-.02))
            R['uarm.'+s]=rx(-6+17*sw)@ry(-sg*3)@down[s]; R['farm.'+s]=axr(FA[s],sg*38)@rx(2+12*(sw*.5+.5)); R['hand.'+s]=axr(FA[s],sg*24)
        return R,np.array([.018*np.sin(tau*(t-.02)),0,0])
    b=np.sin(tau*t); q=np.sin(tau*t*1+1.1)
    if clip=='idle':
        R['pelvis']=ry(1.3*b); R['spine']=ry(-1.6*b)@rx(.6*q); R['chest']=rx(.8*np.sin(tau*2*t))@rz(1.5*q); R['neck']=rz(5*q)@rx(1); R['head']=rz(9*np.sin(tau*t+.4))@rx(-1+2*b)
        for s in 'LR':
            sg=1 if s=='L' else -1
            R['thigh.'+s]=ry(sg*4.5-1.3*b)@rx(1.5); R['shin.'+s]=rx(-3); R['foot.'+s]=rx(1.5)@ry(-sg*4.5)@rz(sg*9)
            R['uarm.'+s]=rx(-5+1.5*q)@ry(-sg*4)@down[s]; R['farm.'+s]=axr(FA[s],sg*38)@rx(2+2*b); R['hand.'+s]=axr(FA[s],sg*24)
        return R,np.array([.012*b,0,0])
    # tablet: both hands up, eyes down
    R['pelvis']=ry(1.0*b); R['spine']=ry(-1.2*b)@rx(-1.5); R['chest']=rx(-3+.6*np.sin(tau*2*t)); R['neck']=rx(-12)@rz(3*q); R['head']=rx(-13)@rz(6*np.sin(tau*t))
    for s in 'LR':
        sg=1 if s=='L' else -1
        R['thigh.'+s]=ry(sg*4.5-1.0*b)@rx(1.5); R['shin.'+s]=rx(-3); R['foot.'+s]=rx(1.5)@ry(-sg*4.5)@rz(sg*8)
        R['uarm.'+s]=rx(14)@ry(-sg*2)@down[s]; R['farm.'+s]=rz(-sg*24)@rx(70+(2.5*b if s=='R' else 0))@axr(FA[s],sg*20); R['hand.'+s]=axr(FA[s],sg*20)
    return R,np.array([.010*b,0,0])
def fk(head,par,names,R,root):
    n=len(names); G=np.zeros((n,3,3)); T=np.zeros((n,3))
    for i,nm in enumerate(names):
        r=R.get(nm,np.eye(3))
        if par[i]<0: G[i]=r; T[i]=head[i]+root
        else: p=par[i]; G[i]=G[p]@r; T[i]=T[p]+G[p]@(head[i]-head[p])
    M=np.zeros((n,3,4)); M[:,:,:3]=G; M[:,:,3]=T-np.einsum('nij,nj->ni',G,head); return M
def clips(head,par,names,V,I,W):
    """V rest verts, I,W skin. grounds every frame on its lowest foot; returns (3*F,n,3,4) and the stride speed"""
    for s_ in 'LR': FA[s_]=head[names.index('hand.'+s_)]-head[names.index('farm.'+s_)]
    # the planted foot must cross the ground at one steady speed
    FT[0]=np.zeros(65); a=names.index('foot.L'); g=np.linspace(0,1,65); win=np.clip((.60-g)/.12,0,1); win=win*win*(3-2*win); win=np.where(g>.94,(g-.94)/.06,win)
    for _ in range(6):
        y=np.array([(fk(head,par,names,*pose('walk',q))[a]@np.r_[head[a],1])[1] for q in g]); leg=.86
        tgt=-.30+VEL*np.where(g>.94,g-1,g); FT[0]=FT[0]-np.degrees((tgt-y)/leg)*win*.9
        FT[0][-1]=FT[0][0]
    out=[]; ft=[i for i,n in enumerate(names) if n[:4] in('foot','toe.')]; low=np.isin(I[:,0],ft)&(V[:,2]<.06); fv,fi,fw=V[low],I[low],W[low]
    def sk(M): return np.einsum('vk,vkij,vj->vi',fw,M[fi],np.c_[fv,np.ones(len(fv))])
    left=fv[:,0]>0; ys=[]
    for c in('walk','idle','tablet'):
        zs=[];Ms=[]
        for f in range(F):
            M=fk(head,par,names,*pose(c,f/F)); p=sk(M); Ms.append(M); zs.append(p[:,2].min()); 
            if c=='walk': ys.append(p[left,1].mean())
        zs=np.array(zs); 
        k=np.array([.25,.5,.25]); zs=np.convolve(np.r_[zs[-1],zs,zs[0]],k,'valid')
        for M,z in zip(Ms,zs): M[:,2,3]-=z; out.append(M)
    ys=np.array(ys); print('foot speed in stance',np.round(np.diff(ys[2:14])*F,2)); return np.array(out),VEL
