"""GAME VERSION for The Last Desk (copied from aide-3d, adds the sword and the fighting clips; textures are cropped to the same boxes).
Aide, step 3: bake every clip in moves.py onto a light, engine-neutral skeleton -> aide.glb. Then prove it: compare skinned points with the film rig.
   "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/aide/src/3_game.py   -> assets/aide.glb"""
import sys,os,math,numpy as np; R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,R); OUT=os.path.join(os.path.dirname(os.path.dirname(R)),'assets','aide.glb')
import bpy; from aide import *; import moves, sword, scenes
from mathutils import Euler
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; sc.render.fps=30; A=Aide(); src=A.rig
# --- textures: cropped to what is used
def crop(name,x0,y0,x1,y1,w,h):
    im=bpy.data.images.load(R+'/tex/aide_%s.png'%name); W,H=im.size; a=np.empty(W*H*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(H,W,4)
    a=a[int((1-y1)*H):int((1-y0)*H),int(x0*W):int(x1*W)]; o=bpy.data.images.new('aide_'+name+'_game',a.shape[1],a.shape[0]); o.pixels.foreach_set(a.ravel()); o.scale(w,h); o.filepath_raw=R+'/tex/game_%s.jpg'%name; o.file_format='JPEG'; o.save(); return bpy.data.images.load(R+'/tex/game_%s.jpg'%name)
BX=dict(front=(170/1024,95/1024,795/1024,840/1024),flap=(530/1024,110/1024,785/1024,385/1024))
IM=dict(front=crop('front',*BX['front'],1536,1830),flap=crop('flap',*BX['flap'],512,552),orange=crop('orange',0,0,1,1,512,322),navy=crop('navy',0,0,1,1,512,322))
def mat(n,img=None,col=None,rough=.65,cull=False):
    m=bpy.data.materials.new(n); m.use_nodes=True; nt=m.node_tree; b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=rough; m.use_backface_culling=cull
    if img: t=nt.nodes.new('ShaderNodeTexImage'); t.image=IM[img]; nt.links.new(t.outputs[0],b.inputs['Base Color'])
    else: b.inputs['Base Color'].default_value=col
    return m
MM={'Aide front':mat('Aide_front','front'),'Aide navy':mat('Aide_navy','navy',rough=.6),'Aide orange':mat('Aide_orange','orange'),'Aide corner':mat('Aide_corner','flap',rough=.6),'Aide tongue':mat('Aide_tongue',col=(1,.22,.10,1)),'Aide ink line':mat('Aide_ink',col=(.0056,.0123,.0452,1),rough=1,cull=True)}
# --- skeleton: every skinning bone hangs directly under "root", so any engine rebuilds exactly the same matrices
DB=[b.name for b in src.data.bones if b.use_deform]; ar=bpy.data.armatures.new('Aide'); G=bpy.data.objects.new('Aide',ar); sc.collection.objects.link(G); bpy.context.view_layer.objects.active=G; bpy.ops.object.mode_set(mode='EDIT')
r=ar.edit_bones.new('root'); r.head=(0,0,0); r.tail=(0,.4,0)
for n in DB: s=src.data.bones[n]; b=ar.edit_bones.new(n); b.head=s.head_local; b.tail=s.tail_local; b.align_roll(s.matrix_local.to_3x3()@V((0,0,1))); b.parent=r
bpy.ops.object.mode_set(mode='OBJECT')
for b in G.pose.bones: b.rotation_mode='QUATERNION'
# --- meshes
TG={'Aide body':7600,'Aide corner':700,'Aide hand.L':2300,'Aide hand.R':2300,'Aide leg.L':700,'Aide leg.R':700,'Aide arm.L':1100,'Aide arm.R':1100}; parts=[]
def light(o):
    n=o.copy(); n.data=o.data.copy(); sc.collection.objects.link(n); n.parent=None; ink=o.modifiers.get('ink line'); th=ink.thickness if ink else 0; n.modifiers.clear(); tri=sum(len(p.vertices)-2 for p in n.data.polygons)
    if o.name!='Aide face':
        def dome(k):                                                         # a flat sheet decimates into long slivers that bend badly; decimate it as a dome, then flatten it again
            if o.name=='Aide body':
                for v in n.data.vertices: v.co.y+=k*(v.co.x**2+(v.co.z-1.7)**2)
        dome(.45)
        d=n.modifiers.new('d','DECIMATE'); d.ratio=min(1,TG[o.name]/tri); bpy.context.view_layer.objects.active=n; n.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); dome(-.45)
        hi=o.copy(); hi.data=o.data.copy(); hi.modifiers.clear(); hi.parent=None; hi.matrix_world=n.matrix_world.copy(); sc.collection.objects.link(hi)          # keep the smooth shading of the full mesh
        t=n.modifiers.new('t','DATA_TRANSFER'); t.object=hi; t.use_loop_data=True; t.data_types_loops={'CUSTOM_NORMAL'}; t.loop_mapping='POLYINTERP_NEAREST'; bpy.ops.object.modifier_apply(modifier='t'); bpy.data.objects.remove(hi); n.select_set(False)
    me=n.data; uv=me.uv_layers[0]
    for p in me.polygons:
        k={'Aide front':'front','Aide corner':'flap'}.get(me.materials[p.material_index].name)
        if k:
            x0,y0,x1,y1=BX[k]
            for l in p.loop_indices: u=uv.data[l].uv; uv.data[l].uv=((u[0]-x0)/(x1-x0),(u[1]-(1-y1))/(y1-y0))
    for i,m in enumerate(me.materials): me.materials[i]=MM[m.name]
    out=[n]
    if th:
        h=n.copy(); h.data=me.copy(); sc.collection.objects.link(h); q=h.data; nr=[v.normal.copy() for v in q.vertices]
        for v,a in zip(q.vertices,nr): v.co+=a*th
        q.flip_normals(); q.materials.clear(); q.materials.append(MM['Aide ink line']); q.polygons.foreach_set('material_index',np.zeros(len(q.polygons),np.int32)); out.append(h)
    return out
face=None
for o in list(A.col.objects):
    if o.type!='MESH': continue
    q=light(o)
    if o.name=='Aide face': face=q[0]
    else: parts+=q
bpy.ops.object.select_all(action='DESELECT')
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active=parts[0]; bpy.ops.object.join(); body=parts[0]; body.name=body.data.name='Aide_body'
for k in face.data.shape_keys.key_blocks:
    for q in k.data: q.co.y-=.010                                            # keep the face clear of the simplified sheet
face.name=face.data.name='Aide_face'
for o in(body,face):
    o.parent=G; m=o.modifiers.new('Armature','ARMATURE'); m.object=G
    bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL',limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False); o.select_set(False)
tris=sum(len(p.vertices)-2 for o in(body,face) for p in o.data.polygons); print('TRIS',tris,'BONES',len(ar.bones))
# --- bake
face.data.shape_keys.animation_data_clear(); fk=face.data.shape_keys; G.animation_data_create(); fk.animation_data_create(); worst=0; dg=bpy.context.evaluated_depsgraph_get()
def pts(o,idx): e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m=e.data; return np.array([m.vertices[i].co[:] for i in idx])
legs=A.col.objects
KEEP=('idle','cheer','surprise','wave','run','jump_up','jump_air','jump_fall','jump_land','flip','hover','sit','think')
CL={k:(f,d,l,1) for k,(f,d,l) in moves.CLIPS.items() if k in KEEP}; CL.update(sword.SWORD); CL.update(scenes.SCENES)
for name,(fn,d,loop,slow) in CL.items():
    n=max(1,round(d*slow*30)); src.animation_data_clear(); A.faceobj.data.shape_keys.animation_data_clear(); A.last={}
    for i in range(n+1): A.key(i,fn(d*i/n))
    a=bpy.data.actions.new(name); G.animation_data.action=a; f=bpy.data.actions.new(name+'_face'); fk.animation_data.action=f; last={}
    for i in range(n+1):
        sc.frame_set(i)
        for bn in DB:
            s=src.pose.bones[bn]; t=G.pose.bones[bn]; t.matrix_basis=ar.bones[bn].matrix_local.inverted()@s.matrix; q=t.rotation_quaternion
            if bn in last and last[bn].dot(q)<0: t.rotation_quaternion=-q
            last[bn]=t.rotation_quaternion.copy()
            for c in('location','rotation_quaternion','scale'): t.keyframe_insert(c,frame=i)
        for k in fk.key_blocks[1:]: k.value=A.k[k.name].value; k.keyframe_insert('value',frame=i)
        if i in(0,n//3,2*n//3):                                              # proof: same points on the face mesh, film rig v game rig
            bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); ix=range(0,len(face.data.vertices),37); worst=max(worst,float(np.abs(pts(A.faceobj,ix)-pts(face,ix)).max()))
            for bn in DB: worst=max(worst,(G.pose.bones[bn].matrix.translation-src.pose.bones[bn].matrix.translation).length)
    for ad,act in((G.animation_data,a),(fk.animation_data,f)): ad.action=None; tr=ad.nla_tracks.new(); tr.name=name; st=tr.strips.new(name,0,act); st.name=name; tr.mute=True
print('CLIPS',len(CL),'worst difference film rig v game rig %.4f units (Aide is 3.1 tall)'%worst)
for ad in(G.animation_data,fk.animation_data):
    for t in ad.nla_tracks: t.mute=False
for k in fk.key_blocks[1:]: k.value=0
for b in G.pose.bones: b.matrix_basis.identity()
# --- the sword, held exactly as in the film: the fist closes on the handle just below the guard
def katana(L=3.6,U=28.57,tris=3200):
    b4=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.dirname(R)+'/props/antique_katana_01/antique_katana_01.gltf'); o=next(x for x in bpy.data.objects if x not in b4 and x.type=='MESH'); o.name=o.data.name='Katana'
    for i in bpy.data.images:
        if 'katana' in i.name and i.size[0]>1024: i.scale(1024,1024)
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/sum(len(p.vertices)-2 for p in o.data.polygons)); b='hand.R'; o.parent=G; o.parent_type='BONE'; o.parent_bone=b; ln=ar.bones[b].length; o.matrix_parent_inverse.identity(); k=L/28.65
    o.matrix_basis=Matrix.Translation(V((0,-ln,0))+V((-.25,0,-.10)))@Euler((math.radians(90),0,0)).to_matrix().to_4x4()@Matrix.Scale(k*U,4)@Matrix.Translation(V((-.004,0,.115))); return o
kat=katana(); bpy.context.view_layer.update(); print('KATANA z',min(v.co.z for v in kat.data.vertices),max(v.co.z for v in kat.data.vertices))
# --- the pencil, in the same hand: the fist closes a fifth of the way up; the point is its own part so the game can light it
def pencil(l=4.2,r=.125):
    a=-l*.22; b=l*.70; col=lambda n,c,ro=.4,me=0:mat(n,col=c,rough=ro)
    def lathe(prof,n,smooth=True):
        v=[(q*math.cos(2*math.pi*i/n),q*math.sin(2*math.pi*i/n),z) for i in range(n) for q,z in prof]; k=len(prof); f=[(i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1) for i in range(n) for j in range(k-1)]; me=bpy.data.meshes.new('pc'); me.from_pydata(v,[],f); me.update(); [setattr(p,'use_smooth',smooth) for p in me.polygons]; o=bpy.data.objects.new('pc',me); sc.collection.objects.link(o); return o
    def part(o,m): o.data.materials.append(m); return o
    body_=[part(lathe([(.0001,a),(r,a),(r,b),(.0001,b)],6,False),col('Pencil_body',(1,.527,.027,1),.35)),part(lathe([(r,b),(r*.36,b+l*.10)],20),col('Pencil_wood',(.76,.45,.20,1),.7)),part(lathe([(r*1.06,a-l*.05),(r*1.06,a+.02)],20),col('Pencil_band',(.62,.65,.70,1),.25)),part(lathe([(.0001,a-l*.12),(r*.7,a-l*.115),(r*.98,a-l*.09),(r*.98,a-l*.05)],20),col('Pencil_end',(.89,.25,.30,1),.7))]
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in body_]; bpy.context.view_layer.objects.active=body_[0]; bpy.ops.object.join(); o=body_[0]; o.name=o.data.name='Pencil'; t=part(lathe([(r*.36,b+l*.10),(.0001,b+l*.14)],20),col('Pencil_tip',(.013,.016,.025,1),.3)); t.name=t.data.name='Pencil_tip'
    ln=ar.bones['hand.R'].length
    for x in(o,t): x.parent=G; x.parent_type='BONE'; x.parent_bone='hand.R'; x.matrix_parent_inverse.identity(); x.matrix_basis=Matrix.Translation(V((0,-ln,0))+V((-.27,0,-.10)))@Euler((math.radians(90),0,0)).to_matrix().to_4x4()
    return o,t
pen,pent=pencil(); bpy.context.view_layer.update()
bpy.ops.object.select_all(action='DESELECT')
for o in(G,body,face,kat,pen,pent): o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_animation_mode='NLA_TRACKS',export_anim_single_armature=True,export_optimize_animation_size=True,export_morph_normal=False,export_image_format='WEBP',export_image_quality=88,export_apply=False,export_yup=True,export_all_influences=False)
print('GLB %.2f MB'%(os.path.getsize(OUT)/1e6))
