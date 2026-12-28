from kit import *
def paint(ob,cols,sc,bg,bakeit=True,samples=48):
    """per-loop colour = part colour x baked occlusion"""
    me=ob.data; bg.inputs[0].default_value=(1,1,1,1)
    if bakeit:
        at=me.color_attributes.new('ao','FLOAT_COLOR','CORNER'); me.color_attributes.active_color=at
        bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active=ob
        gp=bpy.data.meshes.new('g'); s=60; gp.from_pydata([(-s,-s,0),(s,-s,0),(s,s,0),(-s,s,0)],[],[(0,1,2,3)]); go=bpy.data.objects.new('g',gp); sc.collection.objects.link(go)
        sc.cycles.samples=samples; bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); bpy.data.objects.remove(go)
def gate(mats):
    """0 dark steel 1 light line 2 brushed 3 glass-ish 4 screen 5 white"""
    bm=bmesh.new(); W,H=9.6,4.3
    for x in(-W/2,W/2): box(bm,(x,0,H/2),(.42,.9,H),0,bev=.03); box(bm,(x-.215*(1 if x>0 else -1),0,H/2-.1),(.03,.10,H-.4),1)
    box(bm,(0,0,H+.05),(W+.42,.9,.42),0,bev=.03); box(bm,(0,0,H-.17),(W-.5,.10,.03),1)
    box(bm,(0,0,.012),(W-.4,.12,.024),1)
    # turnstile pedestals: lanes 1.25 m
    n=6
    for i in range(n+1):
        x=-4.2+i*1.4
        box(bm,(x,0,.52),(.2,1.7,1.0),2,bev=.05); box(bm,(x,0,1.035),(.15,1.62,.03),0,bev=.01); box(bm,(x,-.55,1.055),(.11,.22,.012),4)
        box(bm,(x-.102 if i else x+.102,-.2,.62),(.006,1.1,.02),1)
    return new('gate',bm,mats)
def kiosk(mats):
    bm=bmesh.new(); box(bm,(0,0,.03),(.62,.5,.06),0,bev=.015); box(bm,(0,.05,.62),(.30,.12,1.2),2,bev=.03)
    r=Euler((math.radians(-24),0,0)); box(bm,(0,-.02,1.36),(.44,.05,.62),0,r,bev=.02); box(bm,(0,-.05,1.372),(.385,.012,.545),4,r); return new('kiosk',bm,mats)
def barrier(mats):
    bm=bmesh.new(); pr=[(-.30,0),(.30,0),(.30,.08),(.16,.34),(.09,.86),(-.09,.86),(-.16,.34),(-.30,.08)]; L=1.5
    a=[bm.verts.new((-L,y,z)) for y,z in pr]; b=[bm.verts.new((L,y,z)) for y,z in pr]
    for k in range(8): bm.faces.new((a[k],a[(k+1)%8],b[(k+1)%8],b[k]))
    bm.faces.new(a); bm.faces.new(b[::-1]); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.2],offset=.018,segments=1,affect='EDGES'); return new('barrier',bm,mats)
def cone(mats):
    bm=bmesh.new(); box(bm,(0,0,.02),(.40,.40,.04),0,bev=.01); q=bmesh.ops.create_cone(bm,cap_ends=True,segments=14,radius1=.15,radius2=.03,depth=.68); bmesh.ops.translate(bm,vec=(0,0,.38),verts=q['verts'])
    for f in {f for v in q['verts'] for f in v.link_faces}: f.material_index=1; f.smooth=True
    return new('cone',bm,mats)
COL={'st':(.10,.105,.11),'lime':(9,9,9),'br':(.34,.35,.36),'scr':(8,8,8),'wh':(.6,.6,.58),'conc':(.34,.335,.325),'or':(.75,.20,.03),'yl':(.52,.53,.50)}
def build(export,sc,bg):
    mk=lambda *k:[M(n,COL[n] if COL[n][0]<1 else (1,1,1)) for n in k]
    objs=[('gate',gate(mk('st','lime','br','br','scr','wh')),['st','lime','br','br','scr','wh']),('kiosk',kiosk(mk('st','lime','br','br','scr')),['st','lime','br','br','scr']),('barrier',barrier(mk('conc')),['conc']),('cone',cone(mk('st','or')),['st','or'])]
    for o in [x[1] for x in objs]: o.hide_render=True
    for n,o,ks in objs:
        o.hide_render=False; paint(o,None,sc,bg); o.hide_render=True; me=o.data; ao=me.color_attributes['ao'].data; c=np.zeros((len(me.loops),3))
        for p in me.polygons:
            k=ks[p.material_index]
            for li in p.loop_indices: c[li]=COL[k] if COL[k][0]>1 else np.array(COL[k])*(.3+.7*ao[li].color[0])
        o.modifiers.new('t','TRIANGULATE'); 
        # triangulate first so loops match
        o.modifiers.clear(); tri(o,c); export(o,n,CC[0])
    mast,jib=crane([M('a'),M('b'),M('c')],40,34,12)
    for n,o in(('mast',mast),('jib',jib)):
        me=o.data; cl=[COL['yl'],COL['conc'],(.42,.44,.44)]; c=np.zeros((len(me.loops),3))
        for p in me.polygons:
            for li in p.loop_indices: c[li]=cl[p.material_index]
        tri(o,c); export(o,n,CC[0])
CC=[None]
def tri(o,c):
    me=o.data; a=me.color_attributes.new('cc','FLOAT_COLOR','CORNER'); a.data.foreach_set('color',np.c_[c,np.ones(len(c))].ravel().astype(np.float32))
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); a=me.color_attributes['cc'].data; CC[0]=np.array([a[i].color[:3] for i in range(len(me.loops))])
