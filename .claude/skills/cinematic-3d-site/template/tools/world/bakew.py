# python bakew.py <who> : atlas, LODs, animation → out/<who>.bin + webp
import os
OUT=os.environ.get('WORLD_OUT','out').rstrip('/')+'/'
from body import *
import bmesh, struct
from gait import clips,F
from PIL import Image
who=sys.argv[1]; D=OUT
bpy.ops.wm.open_mainfile(filepath=D+who+'.blend'); sc=bpy.context.scene
rig=np.load(D+'rig_%s.npz'%who); names=[str(n) for n in rig['names']]; head=rig['head']; par=rig['par']
obs=[o for o in bpy.data.objects if o.type=='MESH' and len(o.vertex_groups)]
bpy.ops.object.select_all(action='DESELECT')
for o in obs:
    o.select_set(True)
    for l in list(o.data.uv_layers)[1:]: o.data.uv_layers.remove(l)
    o.data.uv_layers[0].name='uv'; a=o.data.uv_layers.new(name='atlas')
bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); ob=bpy.context.object; ob.name='W'; me=ob.data
me.uv_layers.active=me.uv_layers['atlas']; me.uv_layers['uv'].active_render=True
# atlas: every part's own islands, scaled to real size, faces favoured
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
A2=me.uv_layers['atlas'].data; mats=[m.name for m in me.materials]
for p in me.polygons:
    n=mats[p.material_index]; k=1.0
    if n=='skin': k=2.1 if me.vertices[p.vertices[0]].co.z>head[names.index('neck')][2] else 1.0
    if n in('vest','top'): k=1.15
    if n=='hat': k=.9
    if n=='boot' : k=.8
    for li in p.loop_indices: A2[li].uv=A2[li].uv*k
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.004,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; sc.cycles.device='CPU'
def bake(kind,size,spp,**kw):
    im=bpy.data.images.new(kind+'_b',size,size,float_buffer=False); im.colorspace_settings.name='sRGB' if kind=='DIFFUSE' else 'Non-Color'
    for m in me.materials:
        n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; n.name='BK'; m.node_tree.nodes.active=n
        # uv for source textures stays on 'uv'
    sc.cycles.samples=spp; bpy.ops.object.bake(type=kind,margin=6,**kw)
    px=np.array(im.pixels[:],np.float32).reshape(size,size,4)[::-1]
    for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BK'])
    return px
for m in me.materials: # pin source maps to the first uv
    for t in [n for n in m.node_tree.nodes if n.type=='TEX_IMAGE']:
        u=m.node_tree.nodes.new('ShaderNodeUVMap'); u.uv_map='uv'; m.node_tree.links.new(u.outputs[0],t.inputs[0])
    for t in [n for n in m.node_tree.nodes if n.type=='NORMAL_MAP']: t.uv_map='uv'
Z=1024
col=bake('DIFFUSE',Z,1,pass_filter={'COLOR'}); ao=bake('AO',Z,24)
nrm=bake('NORMAL',Z,1,normal_space='TANGENT')
# masks: r = high-vis colour, g = hat colour, b = tape, a unused
for m in me.materials:
    n=m.node_tree.nodes; l=m.node_tree.links; e=n.new('ShaderNodeEmission'); c=n.new('ShaderNodeCombineColor'); mk=list(m.get('mask',(0,0,0)))
    if 'tapeOut' in n:
        iv=n.new('ShaderNodeMath'); iv.operation='SUBTRACT'; iv.inputs[0].default_value=1; l.new(n['tapeOut'].outputs[0],iv.inputs[1]); mu=n.new('ShaderNodeMath'); mu.operation='MULTIPLY'; mu.inputs[1].default_value=mk[0]; l.new(iv.outputs[0],mu.inputs[0]); l.new(mu.outputs[0],c.inputs[0]); l.new(n['tapeOut'].outputs[0],c.inputs[2])
    else: c.inputs[0].default_value=mk[0]
    c.inputs[1].default_value=mk[1]; l.new(c.outputs[0],e.inputs[0]); out=next(x for x in n if x.type=='OUTPUT_MATERIAL'); l.new(e.outputs[0],out.inputs[0])
mask=bake('EMIT',512,1)
sm=lambda a: np.clip(a,0,1)
occ=np.clip(ao[...,:1],0,1)**1.1
rgb=col[...,:3]*(.35+.65*occ)
Image.fromarray((sm(rgb)*255).astype(np.uint8)).save(D+who+'_c.webp',quality=86,method=6)
Image.fromarray((sm(mask[...,:3])*255).astype(np.uint8)).save(D+who+'_m.webp',quality=80,method=6)
Image.fromarray((sm(nrm[...,:3])*255).astype(np.uint8)).save(D+who+'_n.webp',quality=84,method=6)
# LODs
def lod(tris):
    o=ob.copy(); o.data=ob.data.copy(); sc.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    o.data.uv_layers.remove(o.data.uv_layers['uv'])
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    m=o.modifiers.new('t','TRIANGULATE'); bpy.ops.object.modifier_apply(modifier='t')
    m=o.modifiers.new('d','DECIMATE'); m.ratio=tris/n; m.use_collapse_triangulate=True; bpy.ops.object.modifier_apply(modifier='d')
    me=o.data; me.calc_loop_triangles(); uv=me.uv_layers['atlas'].data
    key={};V=[];N=[];U=[];I=[];W=[];T=[]
    for t in me.loop_triangles:
        for li in t.loops:
            vi=me.loops[li].vertex_index; u=uv[li].uv; nn=me.corner_normals[li].vector; k=(vi,round(u.x,4),round(u.y,4),round(nn.x,1),round(nn.y,1))
            if k not in key:
                key[k]=len(V); v=me.vertices[vi]; V.append(v.co[:]); N.append(nn[:]); U.append((u.x,1-u.y)); g=sorted([(q.weight,q.group) for q in v.groups],reverse=True)[:4]; s=sum(x[0] for x in g) or 1
                g+=[(0,0)]*(4-len(g)); I.append([x[1] for x in g]); W.append([x[0]/s for x in g])
            T.append(key[k])
    print(who,'lod',len(T)//3,'tris',len(V),'verts'); return [np.array(x) for x in(V,N,U,I,W,T)]
L=[lod(t) for t in(9000,2200,520)]
V,N,U,I,W,T=L[0]
A3,speed=clips(head,par,names,V,I,W); print('metres per cycle',speed)
np.savez(D+who+'_lod.npz',**{k+str(i):x for i,l in enumerate(L) for k,x in zip('VNUIWT',l)},anim=A3,speed=speed,names=names)
if 'preview' in sys.argv:
    bpy.data.objects.remove(ob)
    for o in list(bpy.data.objects): 
        if o.type=='MESH': bpy.data.objects.remove(o)
    m=bpy.data.materials.new('p'); n=m.node_tree.nodes; t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(D+who+'_c.webp'); k=n.new('ShaderNodeTexImage'); k.image=bpy.data.images.load(D+who+'_m.webp'); k.image.colorspace_settings.name='Non-Color'; sp=n.new('ShaderNodeSeparateColor'); q=n.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type='MULTIPLY'; q.inputs[7].default_value=(.95,.32,.03,1)
    l=m.node_tree.links; l.new(t.outputs[0],q.inputs[6]); l.new(k.outputs[0],sp.inputs[0]); l.new(sp.outputs[0],q.inputs[0]); l.new(q.outputs[2],n['Principled BSDF'].inputs['Base Color'])
    for j,f in enumerate([0,5,10,16,21,27,32+8,64+4]):
        V,N,U,I,W,T=L[0 if j not in(1,2) else j]; M=A3[f]; p=np.einsum('vk,vkij,vj->vi',W,M[I],np.c_[V,np.ones(len(V))])
        me=bpy.data.meshes.new('x'); me.from_pydata([tuple(v) for v in p],[],T.reshape(-1,3).tolist()); u=me.uv_layers.new(name='a'); u.data.foreach_set('uv',np.c_[U[T][:,0],1-U[T][:,1]].ravel().astype(np.float32)); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); me.materials.append(m)
        o=bpy.data.objects.new('x%d'%j,me); sc.collection.objects.link(o); o.location.x=j*1.05; o.rotation_euler.z=math.radians(50 if j<6 else 0)
    bpy.ops.mesh.primitive_plane_add(size=40)
    render(OUT+'g_%s.png'%who,1600,480,16,(3.7,-11,1.3),(3.7,0,.92),43)
