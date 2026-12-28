import bpy, sys, math
from mh import *
from mathutils import Vector, Matrix
BM,BA=pack('base.pack'); P0=BA['positions'].reshape(-1,3).copy()
TM,TA=pack('targets.pack')
def target(name):
    o,n,s=TM['targets'][name]; idx=TA['idx'][o:o+n].astype(int)
    d=np.zeros_like(P0)
    for i,c in enumerate('xyz'):
        v=(TA[c+'lo'][o:o+n].astype(np.uint16)|(TA[c+'hi'][o:o+n].astype(np.uint16)<<8)).astype(np.int16)
        d[idx_(name,idx),i]=np.cumsum(v.astype(int)).astype(np.int16)*s
    return d
def idx_(name,idx):
    return DELTA(idx)
# index encoding: try plain first
def DELTA(idx): return np.cumsum(idx)
def body(weights):
    P=P0.copy()
    for k,w in weights.items(): P+=target(k)*w
    return P
def proxy(f,P):
    m,a=pack('proxies/'+f+'.pack'); r=a['refs'].reshape(-1,3).astype(int); w=a['weights'].reshape(-1,3); off=a['offsets'].reshape(-1,3)
    sc=np.array([abs(P[s[0]][i]-P[s[1]][i])/s[2] if s else 1. for i,s in enumerate(m['scale'])]) if m.get('scale') else np.ones(3)
    V=(P[r]*w[:,:,None]).sum(1)+off*sc
    return m,a,V,r,w
def weights_dense():
    n=len(P0); W=np.zeros((n,len(BM['bones'])),np.float32); o=BA['wOff'].astype(int)
    for i in range(n):
        for k in range(o[i],o[i+1]): W[i,BA['wBone'][k]]+=BA['wVal'][k]
    return W/np.maximum(W.sum(1,keepdims=True),1e-6)
def conv(V): # dm y-up -> m z-up, facing -y
    return np.stack([V[:,0],-V[:,2],V[:,1]],1)*0.1
def mesh(name,V,sizes,fv,fuv,uvs,hide=None):
    faces=[];uvl=[];o=0
    for s in map(int,sizes):
        f=fv[o:o+s]; 
        if hide is None or not all(hide[x] for x in f): faces.append(tuple(int(x) for x in f)); uvl+= [tuple(uvs[u]) for u in fuv[o:o+s]]
        o+=s
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],faces); 
    l=me.uv_layers.new(name='uv'); l.data.foreach_set('uv',np.array(uvl,np.float32).ravel())
    me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(ob); return ob
def tex_mat(name,img,nrm=None,rough=.8,tint=None):
    m=bpy.data.materials.new(name); 
    n=m.node_tree.nodes; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(A+'textures/'+img); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
    if nrm:
        q=n.new('ShaderNodeTexImage'); q.image=bpy.data.images.load(A+'textures/'+nrm); q.image.colorspace_settings.name='Non-Color'
        k=n.new('ShaderNodeNormalMap'); m.node_tree.links.new(q.outputs[0],k.inputs[1]); m.node_tree.links.new(k.outputs[0],b.inputs['Normal'])
    return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def render(path,w,h,spp,cam,look,fov=35,sky=(.6,.65,.7),sun=True,expo=0):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.device='CPU'; s.render.threads_mode='AUTO'
    s.render.resolution_x=w; s.render.resolution_y=h; s.render.filepath=path; s.view_settings.view_transform='AgX'; s.view_settings.exposure=expo
    if not s.world: s.world=bpy.data.worlds.new('w')
    bg=s.world.node_tree.nodes.get('Background') if s.world.node_tree else None
    if bg: bg.inputs[0].default_value=(*sky,1)
    c=bpy.data.objects.get('cam') or bpy.data.objects.new('cam',bpy.data.cameras.new('cam'))
    if c.name not in s.collection.objects: s.collection.objects.link(c)
    c.location=cam; c.rotation_euler=(Vector(look)-Vector(cam)).to_track_quat('-Z','Y').to_euler(); c.data.angle=math.radians(fov); s.camera=c
    if sun and not bpy.data.objects.get('sun'):
        l=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN')); l.data.energy=3; l.data.angle=.03; l.rotation_euler=(math.radians(50),0,math.radians(-40)); s.collection.objects.link(l)
    bpy.ops.render.render(write_still=True)
