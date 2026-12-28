# python worker.py <m1|m2|f1> [preview]
import os
OUT=os.environ.get('WORLD_OUT','out').rstrip('/')+'/'
from body import *
import bmesh
from mathutils.bvhtree import BVHTree
who=sys.argv[1]
SP={
 'm1':dict(W={'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':.5,'macrodetails/universal-male-young-maxmuscle-averageweight':.5},fit='male_casualsuit01',sh='shoes01',skin='skin_middleage_caucasian_male.jpg',coat=False,pants=(.045,.055,.075),top=(.09,.105,.13),hair=None),
 'm2':dict(W={'macrodetails/african-male-young':1,'macrodetails/universal-male-young-averagemuscle-averageweight':.4,'macrodetails/universal-male-young-averagemuscle-maxweight':.6},fit='male_casualsuit05',sh='shoes02',skin='skin_middleage_african_male.jpg',coat=True,pants=(.075,.07,.062),top=(.8,.8,.8),hair=None),
 'f1':dict(W={'macrodetails/asian-female-young':1,'macrodetails/universal-female-young-averagemuscle-averageweight':1},fit='male_casualsuit06',sh='shoes01',skin='skin_young_asian_female.jpg',coat=False,pants=(.05,.055,.06),top=(.14,.15,.16),hair='ponytail01'),
}[who]
reset()
cat=json.load(open(A+'catalog.json')); O={x['id']:x for x in cat['outfits']+cat['shoes']+cat['hair']}
P=body(SP['W']); C=conv(P); nb=13380
feet=C[:nb,2].min(); hgt=C[:nb,2].max()-feet; want={'m1':1.80,'m2':1.76,'f1':1.68}[who]; K=want/hgt
def fin(V): return (conv(V)-np.array([0,0,feet]))*K
BASE=fin(P)
# ── bones ──────────────────────────────────────────────
MAP=[('pelvis',['root','pelvis.L','pelvis.R','spine05']),('spine',['spine04','spine03']),('chest',['spine02','spine01','breast.L','breast.R','clavicle.L','clavicle.R']),('neck',['neck01','neck02','neck03']),('head',['head'])]
for s in 'LR': MAP+=[('uarm.'+s,['shoulder01.'+s,'upperarm01.'+s,'upperarm02.'+s]),('farm.'+s,['lowerarm01.'+s,'lowerarm02.'+s]),('hand.'+s,['wrist.'+s]),('thigh.'+s,['upperleg01.'+s,'upperleg02.'+s]),('shin.'+s,['lowerleg01.'+s,'lowerleg02.'+s]),('foot.'+s,['foot.'+s]),('toe.'+s,[])]
names=[m[0] for m in MAP]; own={b:i for i,(n,l) in enumerate(MAP) for b in l}
bones={b['name']:b for b in BM['bones']}
def owner(b):
    if b.startswith('toe'): return names.index('toe.'+b[-1])
    while b not in own: b=bones[b]['parent']
    return own[b]
BO=[owner(b['name']) for b in BM['bones']]
WD=weights_dense(); W=np.zeros((len(P0),len(names)),np.float32)
for j,o in enumerate(BO): W[:,o]+=WD[:,j]
jp=lambda n:BASE[BM['joints'][n]].mean(0)
HEAD={'pelvis':jp('root____head'),'spine':jp('spine04____head'),'chest':jp('spine02____head'),'neck':jp('neck01____head'),'head':jp('head____head')}
for s in 'LR':
    HEAD.update({'uarm.'+s:jp('upperarm01.%s____head'%s),'farm.'+s:jp('lowerarm01.%s____head'%s),'hand.'+s:jp('wrist.%s____head'%s),'thigh.'+s:jp('upperleg01.%s____head'%s),'shin.'+s:jp('lowerleg01.%s____head'%s),'foot.'+s:jp('foot.%s____head'%s),'toe.'+s:jp('foot.%s____tail'%s)})
PAR={'pelvis':None,'spine':'pelvis','chest':'spine','neck':'chest','head':'neck'}
for s in 'LR': PAR.update({'uarm.'+s:'chest','farm.'+s:'uarm.'+s,'hand.'+s:'farm.'+s,'thigh.'+s:'pelvis','shin.'+s:'thigh.'+s,'foot.'+s:'shin.'+s,'toe.'+s:'foot.'+s})
# hands at rest: fingers curl a little towards the palm
def rot(ax,d): 
    ax=ax/np.linalg.norm(ax); a=math.radians(d); K_=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]); return np.eye(3)+math.sin(a)*K_+(1-math.cos(a))*K_@K_
bi={b['name']:i for i,b in enumerate(BM['bones'])}
for s in 'LR':
    kn=jp('finger2-1.%s____head'%s)-jp('finger5-1.%s____head'%s); fw=jp('finger3-1.%s____head'%s)-jp('wrist.%s____head'%s)
    pn=np.cross(kn,fw); pn*= -1 if pn[2]>0 else 1    # the palm looks down in this pose
    for f_ in range(1,6):
        ds=(20,26,22) if f_>1 else (6,10,14); H=[jp('finger%d-%d.%s____head'%(f_,k,s)) for k in(1,2,3)]; G=np.eye(3); T=H[0].copy(); acc=np.zeros_like(BASE); w0=np.zeros(len(BASE))
        for k in range(3):
            d=(H[k+1]-H[k]) if k<2 else H[2]-H[1]; ax=np.cross(d,pn)
            if k: T=T+G@(H[k]-H[k-1])
            G=G@rot(ax,ds[k]+(f_-2)*2.5*(f_>1)); w=WD[:,bi['finger%d-%d.%s'%(f_,k+1,s)]]
            acc+=w[:,None]*((BASE-H[k])@G.T+T); w0+=w
        BASE=BASE*(1-w0)[:,None]+acc
# ── garments ───────────────────────────────────────────
parts=[]; hide=np.zeros(len(P),bool)
def put(ob,wt): 
    for i,n in enumerate(names): ob.vertex_groups.new(name=n)
    top=np.argsort(-wt,1)[:,:4]
    for v in range(len(wt)):
        for g in top[v]:
            if wt[v,g]>.01: ob.vertex_groups[int(g)].add([v],float(wt[v,g]),'REPLACE')
    parts.append(ob); return ob
def mat(name,col=(.8,.8,.8),rough=.8,img=None,nrm=None,gain=None,mask=(0,0,0)):
    m=tex_mat(name,img,nrm,rough) if img else bpy.data.materials.new(name)
    n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough
    if img and gain is not None: # keep the cloth's detail, take our colour
        t=next(x for x in n if x.type=='TEX_IMAGE' and x.outputs[0].links and x.outputs[0].links[0].to_node==b)
        bw=n.new('ShaderNodeRGBToBW'); mr=n.new('ShaderNodeMapRange'); mr.inputs[1].default_value=.02; mr.inputs[2].default_value=.45; mr.inputs[3].default_value=.55; mr.inputs[4].default_value=1.5
        mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[6].default_value=(*gain,1)
        l.new(t.outputs[0],bw.inputs[0]); l.new(bw.outputs[0],mr.inputs[0]); l.new(mr.outputs[0],mx.inputs[7]); l.new(mx.outputs[2],b.inputs['Base Color'])
    elif not img: b.inputs['Base Color'].default_value=(*col,1)
    m['mask']=mask; return m
def cloth(kind,id_):
    m,a,V,r,w=proxy(kind+'_'+id_,P)
    if kind!='hair' : hide[a['deleteVerts'].astype(int)]=True
    ob=mesh(kind,fin(V),a['faceSizes'],a['faceVerts'],a['faceUVs'],a['uvs'].reshape(-1,2))
    wt=(W[r]*w[:,:,None]).sum(1); wt=np.maximum(wt,0); wt/=wt.sum(1,keepdims=True); return ob,put(ob,wt)
fit,_=cloth('outfit',SP['fit']); mt=O[SP['fit']]['material']
hipz=HEAD['thigh.L'][2]
top=mat('top',rough=.85,img=mt['diffuse'],nrm=mt.get('normal'),gain=SP['top'],mask=(1,0,0) if SP['coat'] else (0,0,0)); pants=mat('pants',rough=.88,img=mt['diffuse'],nrm=mt.get('normal'),gain=SP['pants'])
fit.data.materials.append(top); fit.data.materials.append(pants)
sh,_=cloth('shoes',SP['sh']); st=O[SP['sh']]['material']; sh.data.materials.append(mat('boot',rough=.6,img=st['diffuse'],nrm=st.get('normal'),gain=(.16,.10,.055) if who!='m2' else (.05,.05,.05)))
# skin
hb=hide.copy(); hb[nb:]=True
ob=mesh('skin',BASE,[4]*BM['faceCount'],BA['faceVerts'],BA['faceUVs'],BA['uvs'].reshape(-1,2)); ob.data.materials.append(mat('skin',rough=.5,img=SP['skin'])); put(ob,W)
bm=bmesh.new(); bm.from_mesh(ob.data); bm.verts.ensure_lookup_table(); bmesh.ops.delete(bm,geom=[v for v in bm.verts if hb[v.index] or (v.co.z<HEAD['thigh.L'][2]-.03 and abs(v.co.x)<.31)],context='VERTS'); bm.to_mesh(ob.data); bm.free()
if SP['hair']:
    h,_=cloth('hair',SP['hair']); hm=O[SP['hair']]['material']; h.data.materials.append(mat('hair',(.02,.015,.012),rough=.55))
# split shirt from trousers by connected piece, else by belt height
bm=bmesh.new(); bm.from_mesh(fit.data); bm.faces.ensure_lookup_table(); seen=set()
for f in bm.faces:
    if f.index in seen: continue
    st_=[f]; isl=[]; seen.add(f.index)
    while st_:
        g=st_.pop(); isl.append(g)
        for e in g.edges:
            for k in e.link_faces:
                if k.index not in seen: seen.add(k.index); st_.append(k)
    lo=min(v.co.z for g in isl for v in g.verts); hi=max(v.co.z for g in isl for v in g.verts)
    for g in isl:
        z=g.calc_center_median().z
        g.material_index=1 if (lo<.3 and hi<want*.66) or (lo<.3 and z<hipz+.07) else 0
bm.to_mesh(fit.data)
# ── vest: the torso, pushed clear of the shirt ─────────
if not SP['coat']:
    tv=BVHTree.FromBMesh(bm)
    b2=bmesh.new(); src=mesh('v',BASE,[4]*BM['faceCount'],BA['faceVerts'],BA['faceUVs'],BA['uvs'].reshape(-1,2)); b2.from_mesh(src.data); b2.verts.ensure_lookup_table()
    dl=b2.verts.layers.deform.verify(); 
    sx=abs(HEAD['uarm.L'][0]); sz=HEAD['uarm.L'][2]; cz=HEAD['neck'][2]
    ti=[names.index(n) for n in('pelvis','spine','chest','neck','thigh.L','thigh.R')]; tw=W[:,ti].sum(1)
    keep=lambda i,c: i<nb and tw[i]>.52 and hipz-.10<c.z and abs(c.x)<sx*1.02 and math.hypot(c.x,(c.y-HEAD['neck'][1]))>.083 or False
    def ok(v):
        c=v.co; i=v.index
        if i>=nb or tw[i]<(.5 if c.z<HEAD['chest'][2]+.06 else .22) or c.z<hipz-.045: return False
        if abs(c.x)>sx*(1.0 if c.z<sz+.02 else .93): return False
        if c.z>cz-.03 and math.hypot(c.x,c.y-HEAD['neck'][1])<.088: return False
        if c.y<HEAD['chest'][1] and c.z>cz-.16 and abs(c.x)<(c.z-(cz-.16))*.42: return False
        return True
    bmesh.ops.delete(b2,geom=[v for v in b2.verts if not ok(v)],context='VERTS'); bmesh.ops.delete(b2,geom=[v for v in b2.verts if not v.link_faces],context='VERTS')
    for _ in range(14 if who=='f1' else 6): bmesh.ops.smooth_vert(b2,verts=b2.verts,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    b2.normal_update()
    for v in b2.verts:
        h=tv.ray_cast(v.co-v.normal*.02,v.normal,.14); d=(h[3]-.02 if h[0] else 0)
        v.co+=v.normal*(max(d,0)+.013)
    for _ in range(3): bmesh.ops.smooth_vert(b2,verts=b2.verts,factor=.4,use_axis_x=True,use_axis_y=True,use_axis_z=True)
    b2.normal_update()
    for v in b2.verts:
        h=tv.ray_cast(v.co-v.normal*.03,v.normal,.10)
        if h[0]: v.co+=v.normal*max(0,h[3]-.03+(.007 if v.co.z<cz-.12 else .012))
    b2.to_mesh(src.data); bpy.data.objects.remove(src,do_unlink=False) if False else None
    src.name='vest'
    kd=__import__('mathutils').kdtree.KDTree(nb); [kd.insert(BASE[i],i) for i in range(nb)]; kd.balance()
    wt=np.stack([np.mean([W[q[1]] for q in kd.find_n(v.co,6)],0) for v in src.data.vertices]); arm=[i for i,n in enumerate(names) if n[1:4]=='arm' or n[:4]=='hand']; wt[:,arm]*=.35; wt/=wt.sum(1,keepdims=True); put(src,wt)
    md=src.modifiers.new('s','SOLIDIFY'); md.thickness=.006; md.offset=1; bpy.context.view_layer.objects.active=src; bpy.ops.object.modifier_apply(modifier='s')
    vest=src
if not SP['coat']:
    bv=bmesh.new(); bv.from_mesh(vest.data); vt=BVHTree.FromBMesh(bv); bf=bmesh.new(); bf.from_mesh(fit.data); bf.normal_update(); bf.verts.ensure_lookup_table()
    flag=set()
    for v in bf.verts:
        if not v.link_faces or v.link_faces[0].material_index==1: continue
        c=v.co; n=v.normal; o=vt.ray_cast(c+n*.0005,n,.07); q=vt.ray_cast(c-n*.0005,-n,.045)
        if (o[0] or q[0]) and abs(c.x)<sx*1.02: flag.add(v)
        if c.z<hipz+.10 and abs(c.x)<.30: flag.add(v)
    bmesh.ops.delete(bf,geom=[f for f in bf.faces if all(v in flag for v in f.verts)],context='FACES'); bf.to_mesh(fit.data)
# tape: procedural in rest pose, on vest or coat
def tape(m,sleeves):
    n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; g=n.new('ShaderNodeNewGeometry'); sp=n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'],sp.inputs[0])
    M=lambda op,x,y=None,z=None:(lambda q:([l.new(v,q.inputs[i]) if not isinstance(v,(int,float)) else setattr(q.inputs[i],'default_value',v) for i,v in enumerate((x,y,z)) if v is not None],q.outputs[0])[1])(n.new('ShaderNodeMath')) if False else None
    def m1(op,*xs):
        q=n.new('ShaderNodeMath'); q.operation=op
        for i,v in enumerate(xs):
            if isinstance(v,(int,float)): q.inputs[i].default_value=v
            else: l.new(v,q.inputs[i])
        return q.outputs[0]
    z=sp.outputs[2]; x=m1('ABSOLUTE',sp.outputs[0])
    wz=hipz+.105; cz2=HEAD['chest'][2]+.045
    band=lambda v,c,h:m1('LESS_THAN',m1('ABSOLUTE',m1('SUBTRACT',v,c)),h)
    inner=m1('LESS_THAN',x,abs(HEAD['uarm.L'][0])*1.06)
    r=m1('MULTIPLY',m1('MAXIMUM',band(z,wz,.026),band(z,cz2,.026)),inner)
    up=m1('MULTIPLY',m1('MULTIPLY',band(x,abs(HEAD['uarm.L'][0])*.62,.026),m1('GREATER_THAN',z,cz2)),inner)
    r=m1('MAXIMUM',r,up)
    if sleeves: # rings on the forearm, square to the arm
        a=HEAD['farm.L']; d=HEAD['hand.L']-a; d=d/np.linalg.norm(d)
        for t in(.06,.15):
            q=m1('ADD',m1('ADD',m1('MULTIPLY',m1('SUBTRACT',x,float(a[0])),float(d[0])),m1('MULTIPLY',m1('SUBTRACT',z,float(a[2])),float(d[2]))),m1('MULTIPLY',m1('SUBTRACT',sp.outputs[1],float(a[1])),float(d[1])))
            r=m1('MAXIMUM',r,m1('MULTIPLY',band(q,t,.024),m1('GREATER_THAN',x,.27)))
    old=b.inputs['Base Color'].links[0].from_socket if b.inputs['Base Color'].links else None
    mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; l.new(r,mx.inputs[0]); mx.inputs[7].default_value=(.62,.64,.66,1)
    if old: l.new(old,mx.inputs[6])
    else: mx.inputs[6].default_value=b.inputs['Base Color'].default_value
    l.new(mx.outputs[2],b.inputs['Base Color']); m['tape']=1
    k=n.new('ShaderNodeValue'); k.label='tape'; k.name='tape'; e=n.new('NodeReroute'); e.name='tapeOut'; l.new(r,e.inputs[0]); return m
if SP['coat']: tape(top,True)
else: vest.data.materials.clear(); vest.data.materials.append(tape(mat('vest',(.8,.8,.8),.75,mask=(1,0,0)),False)); 
for p in(vest.data.polygons if not SP['coat'] else []): p.use_smooth=True; p.material_index=0
# ── hard hat ───────────────────────────────────────────
hv=BASE[:nb][W[:nb,names.index('head')]>.6]; topz=hv[:,2].max(); cr=hv[hv[:,2]>topz-.09]; cx=0; cy=(cr[:,1].min()+cr[:,1].max())/2; ry=(cr[:,1].max()-cr[:,1].min())/2+.017; rx=np.abs(cr[:,0]).max()+.017
if SP['hair']: ry+=.008; rx+=.008
bh=bmesh.new(); NU,NV=40,12; z0=topz-.088; H=.118
rows=[]
for j in range(NV+1):
    t=j/NV*math.pi/2; rw=[]
    for i in range(NU):
        a=i/NU*2*math.pi; c,s=math.sin(a),-math.cos(a)
        rad=math.cos(t)**.82; zz=math.sin(t)**.95*H
        X=c*rx*rad; Y=s*ry*rad
        ridge=max(0,1-abs(X)/.021)**.6*.0085*(math.sin(t)**.5) + (max(0,1-abs(abs(X)-.045)/.010)**.7*.004*(math.sin(t)**.6))
        rw.append(bh.verts.new((X,cy+Y,z0+zz+ridge*(.35+.65*math.sin(t)))))
    rows.append(rw)
brim=[]
for k,(e,dz) in enumerate([(0,0),(.010,-.004),(.018,-.007),(.017,-.011),(.002,-.008)]):
    rw=[]
    for i in range(NU):
        a=i/NU*2*math.pi; c,s=math.sin(a),-math.cos(a); f=max(0,-s)**2.2
        ex=e*(1+f*2.1); rw.append(bh.verts.new((c*(rx+ex*(1-f*.5)),cy+s*(ry+ex),z0+dz-f*.010*(e>0)-.002)))
    brim.append(rw)
def quad(A_,B_): 
    for i in range(NU): j=(i+1)%NU; bh.faces.new((A_[i],A_[j],B_[j],B_[i]))
for j in range(NV-1): quad(rows[j],rows[j+1])
cen=bh.verts.new((0,cy,z0+H+.0085)); [bh.faces.new((rows[NV-1][i],rows[NV-1][(i+1)%NU],cen)) for i in range(NU)]
quad(brim[0][:],rows[0]); [quad(brim[k+1],brim[k]) for k in range(4)]
bmesh.ops.delete(bh,geom=[v for v in bh.verts if not v.link_faces],context='VERTS'); bmesh.ops.recalc_face_normals(bh,faces=bh.faces)
hm=bpy.data.meshes.new('hat'); bh.to_mesh(hm); hat=bpy.data.objects.new('hat',hm); bpy.context.collection.objects.link(hat); hm.uv_layers.new(name='uv')
for p in hm.polygons: p.use_smooth=True
nr=[0]; ring=rows[:0]
luv=hm.uv_layers['uv'].data
def ruv(co,k):
    a=math.atan2(co.x/rx,-(co.y-cy)/ry); return (.5+math.sin(a)*k,.5+math.cos(a)*k)
nV=(NV)*NU
for p in hm.polygons:
    for li,vi in zip(p.loop_indices,p.vertices):
        co=hm.vertices[vi].co
        if vi<nV: j=vi//NU; k=.36*(1-j/NV)
        elif co.z>z0+H*.9: k=0
        else: k=.36+.028*(1+((vi-nV)//NU if vi>=nV else 0))
        luv[li].uv=ruv(co,k)
hm.materials.append(mat('hat',(.82,.82,.82),.32,mask=(0,1,0))); hw=np.zeros((len(hm.vertices),len(names))); hw[:,names.index('head')]=1; put(hat,hw)
# drop skull and hair under the hat
for nme in('skin','hair'):
    o=bpy.data.objects.get(nme)
    if o:
        b=bmesh.new(); b.from_mesh(o.data)
        dead=[v for v in b.verts if v.co.z>z0+.012 and ((v.co.x/(rx*.985))**2+((v.co.y-cy)/(ry*.985))**2+(max(0,v.co.z-z0)/(H*.98))**2<1.05 or v.co.z>z0+.03)]
        bmesh.ops.delete(b,geom=dead,context='VERTS'); b.to_mesh(o.data)
np.savez(OUT+'rig_%s.npz'%who,names=names,head=np.array([HEAD[n] for n in names]),par=[names.index(PAR[n]) if PAR[n] else -1 for n in names])
print(who,'tris',sum(len(p.vertices)-2 for o in parts for p in o.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=OUT+'%s.blend'%who)
if 'preview' in sys.argv:
    for m in bpy.data.materials:
        if m.get('mask') and m['mask'][0]:
            b=m.node_tree.nodes['Principled BSDF']; s=b.inputs['Base Color'].links[0].from_node
            if s.type=='MIX': 
                q=m.node_tree.nodes.new('ShaderNodeMix'); q.data_type='RGBA'; q.blend_type='MULTIPLY'; q.inputs[0].default_value=1; q.inputs[7].default_value=(.95,.32,.03,1) if who!='f1' else (.7,.95,.06,1)
                if s.inputs[6].links: m.node_tree.links.new(s.inputs[6].links[0].from_socket,q.inputs[6])
                else: q.inputs[6].default_value=s.inputs[6].default_value
                m.node_tree.links.new(q.outputs[2],s.inputs[6])
    render(OUT+'w_%s.png'%who,620,620,24,(1.3,-3.6,1.5),(0,0,.95),32)
