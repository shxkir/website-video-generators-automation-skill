import bpy,bmesh,math,random,sys
from mathutils import Vector,Matrix,Euler
import numpy as np
PW,PH,PD=3.0,3.4,.32
def new(name,bm,mats=(),smooth=False):
    me=bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    if smooth:
        for p in me.polygons: p.use_smooth=True
    return o
def box(bm,c,s,mi=0,rot=None,bev=0):
    r=bmesh.ops.create_cube(bm,size=1); vs=r['verts']; M=Matrix.Translation(c)@(rot.to_matrix().to_4x4() if rot else Matrix())@Matrix.Diagonal((*s,1))
    bmesh.ops.transform(bm,matrix=M,verts=vs); fs={f for v in vs for f in v.link_faces}
    for f in fs: f.material_index=mi
    if bev:
        es=list({e for v in vs for e in v.link_edges}); q=bmesh.ops.bevel(bm,geom=es,offset=bev,segments=1,affect='EDGES',profile=.5)
        for f in q['faces']: f.material_index=mi
    return vs
def cyl(bm,a,b,r,mi=0,n=8,cap=True):
    a,b=Vector(a),Vector(b); d=b-a; q=bmesh.ops.create_cone(bm,cap_ends=cap,segments=n,radius1=r,radius2=r,depth=d.length); M=Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4()
    bmesh.ops.transform(bm,matrix=M,verts=q['verts'])
    for f in {f for v in q['verts'] for f in v.link_faces}: f.material_index=mi; f.smooth=len(f.verts)==4
def M(name,col=(.5,.5,.5),rough=.7,metal=0,em=None,ek=1):
    m=bpy.data.materials.new(name); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=ek
    return m
def concrete(name,base=(.34,.335,.325),streak=True,scale=1,ties=False):
    m=M(name,base,.82); n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']
    g=n.new('ShaderNodeTexCoord'); P=g.outputs['Object']
    def noise(s,det=6,ro=.6,vec=None,sc=None):
        q=n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value=s*scale; q.inputs['Detail'].default_value=det; q.inputs['Roughness'].default_value=ro
        v=P
        if sc: mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=sc; l.new(P,mp.inputs[0]); v=mp.outputs[0]
        l.new(v,q.inputs['Vector']); return q.outputs[0]
    def ramp(x,a,b_,c=0,d=1):
        q=n.new('ShaderNodeMapRange'); q.inputs[1].default_value=a; q.inputs[2].default_value=b_; q.inputs[3].default_value=c; q.inputs[4].default_value=d; l.new(x,q.inputs[0]); return q.outputs[0]
    def ma(op,x,y):
        q=n.new('ShaderNodeMath'); q.operation=op
        for i,v in enumerate((x,y)):
            if isinstance(v,(int,float)): q.inputs[i].default_value=v
            else: l.new(v,q.inputs[i])
        return q.outputs[0]
    cloud=ramp(noise(.9,5,.55),.3,.72,.74,1.16); fine=ramp(noise(22,4,.7),.3,.7,.9,1.08)
    v=ma('MULTIPLY',cloud,fine)
    if streak: v=ma('MULTIPLY',v,ramp(noise(3.2,4,.6,sc=(1,1,.06)),.42,.72,1.06,.76))
    vo=n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=26*scale; l.new(P,vo.inputs['Vector']); rnd=n.new('ShaderNodeTexVoronoi'); 
    hole=ramp(vo.outputs['Distance'],.05,.12,0,1); gate=ramp(noise(6,2),.56,.6,1,0); hole=ma('MAXIMUM',hole,gate)
    v=ma('MULTIPLY',v,ma('ADD',ma('MULTIPLY',hole,.55),.45))
    mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[6].default_value=(*base,1); l.new(v,mx.inputs[7]); l.new(mx.outputs[2],b.inputs['Base Color'])
    # worn edges
    bv=n.new('ShaderNodeBevel'); bv.samples=6; bv.inputs[0].default_value=.03; ge=n.new('ShaderNodeNewGeometry'); dt=n.new('ShaderNodeVectorMath'); dt.operation='DOT_PRODUCT'; l.new(bv.outputs[0],dt.inputs[0]); l.new(ge.outputs['Normal'],dt.inputs[1])
    ed=ramp(ma('SUBTRACT',1.0,dt.outputs['Value']),.01,.12,0,1); ed=ma('MULTIPLY',ed,ramp(noise(9,4),.4,.65))
    m2=n.new('ShaderNodeMix'); m2.data_type='RGBA'; l.new(ed,m2.inputs[0]); l.new(mx.outputs[2],m2.inputs[6]); m2.inputs[7].default_value=(.60,.59,.56,1); l.new(m2.outputs[2],b.inputs['Base Color'])
    h=ma('ADD',ma('MULTIPLY',hole,.5),ma('ADD',ma('MULTIPLY',noise(60,3,.7),.10),ma('MULTIPLY',noise(5,5,.6),.5)))
    bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=.5; bp.inputs['Distance'].default_value=.02; l.new(h,bp.inputs['Height']); l.new(bv.outputs[0],bp.inputs['Normal']); l.new(bp.outputs[0],b.inputs['Normal'])
    return m
def panelA(mats):
    """outward is -y. a deep splayed window, off centre"""
    bm=bmesh.new(); w,h=PW/2-.015,PH/2-.015; f,b=-PD/2,PD/2
    out=[(-w,-h),(w,-h),(w,h),(-w,h)]; mo=[(-1.18,-1.22),(1.12,-1.22),(1.12,1.36),(-1.18,1.36)]; inn=[(-.36,-.92),(.94,-.92),(.94,1.18),(-.36,1.18)]
    R=lambda pts,y:[bm.verts.new((x,y,z)) for x,z in pts]
    o=R(out,f); q=R(mo,f); i=R(inn,b-.10); ib=R(inn,b); ob=R(out,b)
    def ring(a,c,mi=0):
        for k in range(4): bm.faces.new((a[k],a[(k+1)%4],c[(k+1)%4],c[k])).material_index=mi
    ring(o,q); ring(q,i); ring(i,ib,1); ring(ib,ob); ring(ob,o)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.25],offset=.022,segments=2,affect='EDGES',profile=.6)
    # frame
    y=b-.13
    for (c,s) in [((.29,y,-.89),(1.3,.05,.06)),((.29,y,1.15),(1.3,.05,.06)),((-.33,y,.13),(.06,.05,2.1)),((.91,y,.13),(.06,.05,2.1)),((.29,y,.55),(1.24,.04,.04))]: box(bm,c,s,1)
    for x in(-1.1,1.1):
        for z in(-1.45,1.5): box(bm,(x,b+.04,z),(.26,.08,.16),1,bev=.01)
    return new('panelA',bm,mats)
def panelB(mats):
    bm=bmesh.new(); w,h=PW/2-.015,PH/2-.015; b=PD/2; f=-PD/2
    xs=[-w]; N=7; st=2*w/N; prof=[]
    for k in range(N):
        x=-w+k*st; prof+=[(x+.02,f),(x+st*.52,f),(x+st*.62,f+.085),(x+st*.90,f+.085),(x+st-.0,f)] if k<N-1 else [(x+.02,f),(x+st-.02,f)]
    prof=[(-w,f)]+prof[1:-1]+[(w,f)]
    P=[(x,y) for x,y in prof]; lo=[bm.verts.new((x,y,-h)) for x,y in P]+[bm.verts.new((w,b,-h)),bm.verts.new((-w,b,-h))]; hi=[bm.verts.new((v.co.x,v.co.y,h)) for v in lo]
    n=len(lo)
    for k in range(n): bm.faces.new((lo[k],lo[(k+1)%n],hi[(k+1)%n],hi[k]))
    bm.faces.new(lo[::-1]); bm.faces.new(hi); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.25],offset=.014,segments=1,affect='EDGES')
    for x in(-1.1,1.1):
        for z in(-1.45,1.5): box(bm,(x,b+.04,z),(.26,.08,.16),1,bev=.01)
    return new('panelB',bm,mats)
def glass(mats):
    bm=bmesh.new(); y=PD/2-.13; vs=[bm.verts.new(p) for p in[(-.33,y,-.89),(.91,y,-.89),(.91,y,1.15),(-.33,y,1.15)]]; bm.faces.new(vs); return new('glass',bm,mats)
FX,FY=24,18
def floor(mats,seed=3):
    """one storey. 0 slab 1 column/core 2 lights 3 steel 4 timber 5 board 6 lime 7 duct 8 dark"""
    rnd=random.Random(seed); bm=bmesh.new(); H=PH; G=bm.faces.layers.int.new('grp')
    def grp(k):
        for f in bm.faces:
            if f[G]==0: f[G]=k
    box(bm,(0,0,-.13),(FX-.72,FY-.72,.26),0,bev=.015)                  # slab
    box(bm,(0,0,H-.30),(FX-.76,FY-.76,.04),0)                          # soffit
    cx=[-FX/2+1.6,-4,4,FX/2-1.6]; cy=[-FY/2+1.6,FY/2-1.6]
    for x in cx:
        for y in cy: box(bm,(x,y,(H-.32)/2),(.46,.46,H-.30),1,bev=.03)
    box(bm,(0,0,(H-.32)/2),(6.4,4.6,H-.30),1,bev=.03)                  # core
    for sx in(-1,1):  # lift doors, core door
        for x in(-1.6,1.0): box(bm,(x,sx*2.33,1.08),(1.35,.08,2.16),3,bev=.012); box(bm,(x,sx*2.36,1.08),(.02,.08,2.1),8)
        box(bm,(-.3,sx*2.34,1.15),(.13,.05,.22),6)
        box(bm,(sx*3.23,.6,1.05),(.06,1.0,2.1),8,bev=.01)
    for y in(-6.4,-3.6,3.6,6.4): # long luminaires
        for x in(-7.7,0,7.7):
            if abs(y)<4 and abs(x)<1: pass
            box(bm,(x,y,H-.42),(5.2,.12,.05),2); box(bm,(x,y,H-.38),(5.3,.17,.05),3)
    for x in(-9.4,9.4): box(bm,(x,0,H-.42),(.12,4.6,.05),2)
    for y,r in((-5.0,.24),(5.0,.24)): cyl(bm,(-FX/2+.8,y,H-.62),(FX/2-.8,y,H-.62),r,7,14)
    for x in(-5.2,5.2): box(bm,(x,0,H-.62),(.55,FY-1.6,.34),7,bev=.02)
    for y in(-2.9,2.9): box(bm,(0,y,H-.52),(FX-2,.35,.05),3); [box(bm,(x,y+.0,H-.47),(FX-2.2,.05,.05),8) for x in(0,)]
    grp(1)
    # materials at rest
    def pallet(x,y,a,kind):
        r=Euler((0,0,a)); m=Matrix.Rotation(a,3,'Z')
        P=lambda p:Vector((x,y,0))+m@Vector(p)
        for i in(-.5,0,.5): box(bm,P((i,0,.05)),(.1,.8,.1),4,r)
        for j in range(5): box(bm,P((0,-.36+j*.18,.115)),(1.2,.12,.025),4,r)
        if kind==0:
            for k in range(6): box(bm,P((rnd.uniform(-.02,.02),0,.155+k*.05)),(1.15,.76,.045),5,r,bev=.004)
        elif kind==1:
            for i in range(3):
                for j in range(2):
                    for k in range(3): box(bm,P((-.38+i*.38,-.19+j*.38,.235+k*.215)),(.36,.36,.205),1,r,bev=.012)
        else:
            for i in range(4):
                for k in range(3 if i<3 else 2): cyl(bm,P((-.6,-.27+i*.18,.21+k*.17)),P((.6,-.27+i*.18,.21+k*.17)),.08,7,8)
    pallet(-7.4,-5.3,.1,0); pallet(-8.1,3.2,1.5,1); pallet(7.2,5.3,-.08,2); pallet(8.2,-2.2,1.62,0); pallet(2.4,-5.0,.04,1); pallet(-2.4,5.2,.0,2)
    # scaffold tower
    X,Y=6.6,-5.2
    for dx in(-.9,.9):
        for dy in(-.4,.4): cyl(bm,(X+dx,Y+dy,0),(X+dx,Y+dy,2.5),.024,6,6)
        for z in(.5,1.0,1.5,2.0,2.45): cyl(bm,(X+dx,Y-.4,z),(X+dx,Y+.4,z),.018,6,6)
    for dy in(-.4,.4): cyl(bm,(X-.9,Y+dy,.4),(X+.9,Y+dy,1.5),.018,6,6); cyl(bm,(X-.9,Y+dy,2.45),(X+.9,Y+dy,2.45),.02,6,6)
    box(bm,(X,Y,1.52),(1.8,.72,.05),4)
    # stud wall, half boarded
    for k in range(9): box(bm,(-6.0+k*.0,-1.8+k*.45,1.35),(.05,.045,2.7),3)
    box(bm,(-6.0,0,2.7),(.06,3.7,.05),3); box(bm,(-6.0,0,.03),(.06,3.7,.05),3); box(bm,(-6.05,-1.0,1.25),(.025,1.75,2.4),5)
    # bench, drum, boxes, barriers
    box(bm,(8.1,2.6,.82),(1.7,.7,.05),4,bev=.006); [box(bm,(8.1+a,2.6+b,.4),(.05,.05,.8),3) for a in(-.75,.75) for b in(-.28,.28)]; box(bm,(7.9,2.6,.95),(.42,.26,.2),6,bev=.02); box(bm,(8.5,2.7,.90),(.3,.2,.12),8,bev=.01)
    cyl(bm,(-8.0,-2.4,.42),(-8.0,-1.8,.42),.24,8,18); [cyl(bm,(-8.0,y,.42),(-8.0,y+.05,.42),.42,4,22) for y in(-2.45,-1.8)]
    for k in range(3): box(bm,(4.6+k*.0,3.4+k*.45,.5),(.05,.04,1),3)
    grp(2)
    for x in(-10.6,10.6):
        for z in(.55,1.08): cyl(bm,(x,-7.8,z),(x,7.8,z),.022,6,6)
        for y in(-7.6,-3.8,0,3.8,7.6): cyl(bm,(x,y,0),(x,y,1.12),.026,3,6)
    for y in(-7.7,7.7):
        for z in(.55,1.08): cyl(bm,(-10.6,y,z),(10.6,y,z),.022,6,6)
        for x in(-7.1,-3.5,0,3.5,7.1): cyl(bm,(x,y,0),(x,y,1.12),.026,3,6)
    grp(3)
    return new('floor',bm,mats)
def crane(mats,H=46,J=38,back=13):
    bm=bmesh.new(); w=.85
    def lattice(a,b,u,v,r=.05,step=1.7,tri=False):
        a,b,u,v=map(Vector,(a,b,u,v)); d=b-a; n=max(1,round(d.length/step)); cs=[u+v,u-v,-u-v,-u+v] if not tri else [v*1.3,u-v*.6,-u-v*.6]
        for c in cs: cyl(bm,a+c,b+c,r*1.5,0,5,False)
        for k in range(n):
            p,q=a+d*k/n,a+d*(k+1)/n
            for i in range(len(cs)):
                c1,c2=cs[i],cs[(i+1)%len(cs)]; cyl(bm,p+c1,p+c2,r*.7,0,4,False); cyl(bm,p+(c1 if k%2 else c2),q+(c2 if k%2 else c1),r*.7,0,4,False)
    lattice((0,0,0),(0,0,H),(w,0,0),(0,w,0)); box(bm,(0,0,.3),(4,4,.6),1,bev=.05)
    mast=new('mast',bm,mats); bm=bmesh.new()
    lattice((0,0,1),(J,0,1),(0,.55,0),(0,0,.7),.045,1.5,True); lattice((0,0,1),(-back,0,1),(0,.55,0),(0,0,.5),.045,1.5,True); lattice((0,0,1),(0,0,7),(.5,0,0),(0,.5,0),.05,1.5)
    for x in(J*.42,J*.82,-back*.92): cyl(bm,(0,0,7),(x,0,1.9),.035,0,4,False)
    box(bm,(-back+1.6,0,-.4),(2.6,1.3,2.0),1,bev=.05); box(bm,(1.3,-1.1,-.2),(1.5,1.4,1.9),2,bev=.08); box(bm,(0,0,.2),(1.9,1.9,.7),1,bev=.05)
    jib=new('jib',bm,mats); return mast,jib
