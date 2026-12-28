# python bakekit.py panelA|panelB|floor [samples]|props
import os
OUT=os.environ.get('WORLD_OUT','out').rstrip('/')+'/'
from kit import *
from PIL import Image
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
reset(); D=OUT; what=sys.argv[1]; sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_denoising=True
sc.world=bpy.data.worlds.new('w'); bg=sc.world.node_tree.nodes['Background']
def bake(ob,kind,w,h,spp,cs='Non-Color',**kw):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
    im=bpy.data.images.new('b',w,h,float_buffer=True); im.colorspace_settings.name=cs
    for m in ob.data.materials: n=m.node_tree.nodes.new('ShaderNodeTexImage'); n.image=im; n.name='BK'; m.node_tree.nodes.active=n
    sc.cycles.samples=spp; bpy.ops.object.bake(type=kind,margin=8,**kw); px=np.array(im.pixels[:],np.float32).reshape(h,w,4)[::-1,:,:3].copy()
    for m in ob.data.materials: m.node_tree.nodes.remove(m.node_tree.nodes['BK'])
    return px
def uv(ob,margin=.004,angle=66,scale=None):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
    if not ob.data.uv_layers: ob.data.uv_layers.new(name='uv')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(angle),island_margin=.002,area_weight=0)
    bpy.ops.object.mode_set(mode='OBJECT')
    if scale:
        u=ob.data.uv_layers[0].data
        for p in ob.data.polygons:
            k=scale(p)
            for li in p.loop_indices: u[li].uv=u[li].uv*k
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=margin,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
srgb=lambda x: np.where(x<=.0031308,12.92*x,1.055*np.clip(x,1e-6,None)**(1/2.4)-.055)
def save(px,name,q=86,gam=True): Image.fromarray((np.clip(srgb(px) if gam else px,0,1)*255+.5).astype(np.uint8)).save(D+name+'.webp',quality=q,method=6)
def export(ob,name,color=None,only=None):
    me=ob.data; t=ob.modifiers.new('t','TRIANGULATE'); bpy.context.view_layer.objects.active=ob; bpy.ops.object.modifier_apply(modifier='t'); me=ob.data; me.calc_loop_triangles(); u=me.uv_layers[0].data if me.uv_layers else None
    key={};V=[];N=[];U=[];C=[];T=[]
    g=me.attributes.get('grp')
    for tr in me.loop_triangles:
        if only and g.data[tr.polygon_index].value!=only: continue
        for li in tr.loops:
            vi=me.loops[li].vertex_index; n=me.corner_normals[li].vector; q=u[li].uv if u else (0,0); c=color[li] if color is not None else (1,1,1)
            k=(vi,round(q[0],4),round(q[1],4),round(n[0],2),round(n[1],2),round(n[2],2),tuple(np.round(c,2)))
            if k not in key: key[k]=len(V); V.append(me.vertices[vi].co[:]); N.append(n[:]); U.append((q[0],1-q[1])); C.append(tuple(c))
            T.append(key[k])
    print(name,len(T)//3,'tris',len(V),'verts'); np.savez(D+'k_'+name+'.npz',V=V,N=N,U=U,C=C,T=T)
con=concrete('con'); steel=M('steel',(.12,.125,.13),.4,.0)
if what in('panelA','panelB'):
    ob=(panelA if what=='panelA' else panelB)([con,steel]); front=lambda p: 1.0 if p.normal.y<-.05 or abs(p.center.y)<PD/2-.03 else .38
    uv(ob,scale=front); bg.inputs[0].default_value=(1,1,1,1)
    Z=1024; c=bake(ob,'DIFFUSE',Z,Z,4,pass_filter={'COLOR'}); a=bake(ob,'AO',Z,Z,64); n=bake(ob,'NORMAL',Z,Z,4,normal_space='TANGENT')
    save(c*(.25+.75*np.clip(a[...,:1],0,1)**1.2)*1.6,what+'_c'); save(n,what+'_n',88,False); export(ob,what)
if what=='floor':
    lamp=M('lamp',(1,1,1),.5,0,(1,.84,.62),22)
    mats=[concrete('slab',(.30,.295,.285),False,.6),concrete('core',(.42,.415,.40),True,.5),lamp,M('st',(.30,.31,.32),.45,0),M('timber',(.42,.27,.14),.8),M('board',(.62,.60,.56),.85),M('lime',(.62,.75,.05),.5),M('duct',(.50,.52,.53),.4,0),M('dark',(.03,.032,.035),.5)]
    ob=floor(mats)
    def k(p):
        if p.material_index==2: return .25
        if p.material_index==0: return 1.0 if abs(p.normal.z)>.9 and p.center.z>-.05 else .35
        if p.material_index==1: return 1.15
        return .8
    uv(ob,.0025,scale=k); bg.inputs[0].default_value=(.42,.5,.6,1); bg.inputs[1].default_value=.25
    # the storey above, so light stays in
    px=bake(ob,'COMBINED',2048,2048,int(sys.argv[2]) if len(sys.argv)>2 else 256,pass_filter={'DIRECT','INDIRECT','DIFFUSE','EMIT'})
    np.save(D+'floor_raw.npy',px.astype(np.float16)); print('range',np.percentile(px,[50,90,99,99.9]))
    save(px/2.2,'floor_l',84); [export(ob,n,None,k) for n,k in(('floor',1),('stuff',2),('rails',3))]
if what=='props':
    # gate house, turnstiles, kiosks, barriers, crane: ambient occlusion in the vertices, colour by part
    from props import *
    build(export,sc,bg)
