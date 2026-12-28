"""Put a model of your own into the world.

    python addmodel.py lamp.glb lamp [--height 6] [--faces 4000] [--samples 48]

Takes .glb, .gltf, .obj, .fbx or .blend (Z up in Blender's own files), joins
its meshes, stands it on the ground with its middle at the origin, bakes soft
shadow into the vertices, and adds it to src/world/assets/kit.bin beside what is
there. A model of the same name is replaced. Then stand it somewhere in
src/world/site.ts:

    many(kit.mesh.lamp, paint, [[12, 0, 58, 0.4]]);   // x, y, z, turn

Colour comes from each material's base colour; a material that gives off light
stays lit at night. Pictures on the model are not carried over: at this scale a
colour and a baked shadow read better than a small texture, and cost nothing.
"""
import argparse, os
from kit import *
import kitfile
from props import paint

a=argparse.ArgumentParser(); a.add_argument('model'); a.add_argument('name'); a.add_argument('--height',type=float); a.add_argument('--faces',type=int); a.add_argument('--samples',type=int,default=48); a=a.parse_args()
if not a.name.isidentifier(): raise SystemExit('the name has to be one word: letters, digits and _')
KIT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/world/assets/kit.bin')
path=os.path.abspath(a.model); ext=path.rsplit('.',1)[-1].lower()
bpy.ops.wm.read_factory_settings(use_empty=True)
if ext=='blend':
    with bpy.data.libraries.load(path) as (src,dst): dst.objects=src.objects
    for o in dst.objects: bpy.context.scene.collection.objects.link(o)
elif ext in('glb','gltf'): bpy.ops.import_scene.gltf(filepath=path)
elif ext=='obj': bpy.ops.wm.obj_import(filepath=path)
elif ext=='fbx': bpy.ops.import_scene.fbx(filepath=path)
else: raise SystemExit('cannot read .'+ext)
sc=bpy.context.scene; bpy.context.view_layer.update()
obs=[o for o in sc.objects if o.type=='MESH' and len(o.data.polygons)]
if not obs: raise SystemExit('no mesh in '+a.model)
bpy.ops.object.select_all(action='DESELECT')
for o in obs: o.select_set(True)
bpy.context.view_layer.objects.active=obs[0]
bpy.ops.object.make_single_user(object=True,obdata=True); bpy.ops.object.convert(target='MESH')
if len(obs)>1: bpy.ops.object.join()
ob=bpy.context.view_layer.objects.active; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for o in [o for o in sc.objects if o is not ob]: bpy.data.objects.remove(o)
me=ob.data
v=np.array([x.co[:] for x in me.vertices]); lo,hi=v.min(0),v.max(0); k=a.height/(hi[2]-lo[2]) if a.height else 1
v=(v-[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]])*k; me.vertices.foreach_set('co',v.ravel()); me.update()
if a.faces and len(me.polygons)>a.faces:
    m=ob.modifiers.new('d','DECIMATE'); m.ratio=a.faces/len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); me=ob.data
bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
if not me.materials: me.materials.append(M('plain',(.5,.5,.48)))
def look(m):
    """(colour, lit)"""
    if m is None: return (.5,.5,.48),False
    n=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None) if m.node_tree else None
    if n is None: return tuple(m.diffuse_color[:3]),False
    e=n.inputs['Emission Color'].default_value; s=n.inputs['Emission Strength'].default_value
    lit=s>.01 and (n.inputs['Emission Color'].is_linked or max(e[:3])>.05); return tuple((e if lit and max(e[:3])>.05 else n.inputs['Base Color'].default_value)[:3]),lit
cols=[look(m) for m in me.materials]
sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.world=bpy.data.worlds.new('w')
paint(ob,None,sc,sc.world.node_tree.nodes['Background'],samples=a.samples)
me=ob.data; ao=np.array([d.color[0] for d in me.color_attributes['ao'].data]); C=np.zeros((len(me.loops),3))
for p in me.polygons:
    c,lit=cols[min(p.material_index,len(cols)-1)]
    for li in p.loop_indices: C[li]=np.clip(c,0,1) if lit else np.array(c)*(.3+.7*ao[li])
glow={li for p in me.polygons if cols[min(p.material_index,len(cols)-1)][1] for li in p.loop_indices}
me.calc_loop_triangles(); key={}; V=[]; N=[]; CC=[]; G=[]; Tt=[]
for t in me.loop_triangles:
    for li in t.loops:
        n=me.corner_normals[li].vector; q=(me.loops[li].vertex_index,round(n[0],2),round(n[1],2),round(n[2],2),tuple(np.round(C[li],2)),li in glow)
        if q not in key: key[q]=len(V); V.append(me.vertices[q[0]].co[:]); N.append(n[:]); CC.append(C[li]); G.append(li in glow)
        Tt.append(key[q])
head=kitfile.read(KIT); new=a.name not in head['mesh']
g=kitfile.geo(V,N,np.zeros((len(V),2)),Tt,CC,lit=G); head['mesh'][a.name]=g; kitfile.compact(head); kitfile.write(KIT,head)
print(a.name,'added' if new else 'replaced',len(Tt)//3,'triangles, size',np.round((hi-lo)*k,2))
