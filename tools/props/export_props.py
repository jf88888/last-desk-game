"""Grass clumps, lantern, desk lamp and four space rocks, simplified, small textures -> assets/props.glb
   blender -b --factory-startup -P tools/props/export_props.py"""
import bpy,os
from mathutils import Matrix,Vector as V
H=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(os.path.dirname(os.path.dirname(H)),'assets','props.glb'); U=28.57
bpy.ops.wm.read_factory_settings(use_empty=True)
def load(n,only,scale,ratio,tex):
    b4=set(bpy.data.objects); i4=set(bpy.data.images); bpy.ops.import_scene.gltf(filepath=f'{H}/{n}/{n}.gltf'); new=[o for o in bpy.data.objects if o not in b4]; out=[]
    for i in bpy.data.images:
        if i not in i4 and i.size[0]>tex: i.scale(tex,tex)
    bpy.context.view_layer.update()
    for o in new:
        if o.type=='MESH' and (only is None or any(o.name==n+'_'+k for k in only)):
            m=o.matrix_world.copy(); o.parent=None; o.matrix_world=Matrix(); o.data.transform(m); o.data.transform(Matrix.Scale(U*scale,4)); out.append(o)
        else: bpy.data.objects.remove(o)
    for o in out:
        d=o.modifiers.new('d','DECIMATE'); d.ratio=ratio; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); o.select_set(False)
    return out
def ground(o):
    c=[v.co for v in o.data.vertices]; mid=V(((min(p.x for p in c)+max(p.x for p in c))/2,(min(p.y for p in c)+max(p.y for p in c))/2,min(p.z for p in c))); o.data.transform(Matrix.Translation(-mid))
g=load('grass_medium_01',('tall_a_LOD0','tall_b_LOD0','tall_c_LOD0'),1,1.0,512)
for o,k in zip(g,'abc'): ground(o); o.name=o.data.name='grass_'+k
l=load('wooden_lantern_01',None,.28,.45,1024)
bpy.ops.object.select_all(action='DESELECT')
for o in l: o.select_set(True)
bpy.context.view_layer.objects.active=l[0]; bpy.ops.object.join(); l=l[0]; ground(l); l.name=l.data.name='lantern'
lamp=load('desk_lamp_arm_01',None,.92,.5,1024)
bpy.ops.object.select_all(action='DESELECT')
for o in lamp: o.select_set(True)
bpy.context.view_layer.objects.active=lamp[0]
if len(lamp)>1: bpy.ops.object.join()
lamp=lamp[0]; ground(lamp); lamp.name=lamp.data.name='desklamp'; R=[]
for n in('01','03','05','06'):
    q=load('moon_rock_'+n,('LOD0',) if n=='01' else None,1,1,512)[0]; tri=sum(len(p.vertices)-2 for p in q.data.polygons); d=q.modifiers.new('d','DECIMATE'); d.ratio=min(1,1500/tri); bpy.context.view_layer.objects.active=q; q.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); q.select_set(False)
    c=[v.co.copy() for v in q.data.vertices]; m=sum(c,V((0,0,0)))/len(c); r=max((x-m).length for x in c); q.data.transform(Matrix.Scale(1/r,4)@Matrix.Translation(-m)); q.name=q.data.name='rock_'+n; R.append(q)      # one unit from the middle to the furthest point
for o in g+[l,lamp]+R: print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons),'tris',tuple(round(x,2) for x in o.dimensions),[m.name for m in o.data.materials])
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_image_format='WEBP',export_image_quality=80,export_yup=True)
print('PROPS %.2f MB'%(os.path.getsize(OUT)/1e6))
