# The file the world loads: "KIT1", a length, a JSON header, then aligned arrays.
import json
import numpy as np
blob=bytearray()
def put(a):
    while len(blob)%4: blob.append(0)
    o=len(blob); blob.extend(a.tobytes()); return [o,int(a.size)]
Y=lambda v: np.stack([v[:,0],v[:,2],-v[:,1]],1)
def geo(V,N,U,T,C=None,I=None,W=None,lit=None):
    # C over 8.5 is a line lit in the brand colour, over 1 a screen; `lit` says so outright and keeps the colour
    V=Y(np.asarray(V,float)); N=Y(np.asarray(N,float)); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6); lo=V.min(0); hi=V.max(0); c=(lo+hi)/2; h=np.maximum((hi-lo)/2,1e-4)
    # keep source order of first use for the vertex cache
    T=np.asarray(T); 
    g={'n':len(V),'c':[round(float(x),5) for x in c],'h':[round(float(x),5) for x in h]}
    pad=lambda a: np.c_[a,np.zeros(len(a),a.dtype)]
    g['p']=put(pad(np.round((V-c)/h*32767).astype(np.int16))); g['nr']=put(pad(np.round(N*127).astype(np.int8))); g['uv']=put(np.round(np.clip(np.asarray(U,float),0,1)*65535).astype(np.uint16)); g['i']=put(T.astype(np.uint16 if len(V)<65536 else np.uint32)); g['w32']=int(len(V)>=65536)
    if C is not None:
        C=np.asarray(C,float); em=np.where(C.max(1)>8.5,1.0,np.where(C.max(1)>1,.35,0.0))
        if lit is not None: em=np.where(lit,.14,0.0)
        C=np.sqrt(np.clip(C,0,1)); g['col']=put(np.round(np.clip(np.c_[C,em],0,1)*255).astype(np.uint8))
    if I is not None: g['si']=put(np.asarray(I).astype(np.uint8)); w=np.round(np.asarray(W)*255).astype(np.uint8); g['sw']=put(w)
    return g
def write(path,head):
    h=json.dumps(head,separators=(',',':')).encode(); h+=b' '*((-len(h)-8)%4)
    open(path,'wb').write(b'KIT1'+np.uint32(len(h)).tobytes()+h+bytes(blob)); print('kit',(len(h)+len(blob))//1024,'KB')
def read(path):
    """Take up an existing file, so that geo() adds to it. Returns its header."""
    b=open(path,'rb').read(); n=int.from_bytes(b[4:8],'little'); blob[:]=b[8+n:]; return json.loads(b[8:8+n])
SIZE={'p':2,'nr':1,'uv':2,'i':2,'col':1,'si':1,'sw':1,'anim':2}
def compact(head):
    """Drop the arrays nothing points at any more, after a mesh was replaced."""
    old=bytes(blob); blob.clear()
    for part in [*head['mesh'].values(),*(l for p in head['people'].values() for l in p['lod']),*head['people'].values()]:
        for k,size in SIZE.items():
            if k not in part or not isinstance(part[k],list): continue
            o,n=part[k]; b=old[o:o+n*(4 if k=='i' and part.get('w32') else size)]
            while len(blob)%4: blob.append(0)
            part[k]=[len(blob),n]; blob.extend(b)
