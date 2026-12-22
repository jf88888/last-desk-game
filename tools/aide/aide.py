"""aide.py - use the 3D Aide in any Blender scene.

    import sys; sys.path.append(r'path/to/tools/aide'); from aide import Aide, pose, HOME
    a = Aide()                       # appends AIDE from aide.blend into the current scene
    a.key(frame, pose(HOME, pos=(0,0,0), yaw=0))          # frames may be fractional

A pose is a dict in Aide's own axes: X = Aide's left (viewer's right), -Y = the way Aide faces, Z = up. Aide is 3.1 units tall.
  pos, yaw            where Aide stands and which way Aide faces (degrees; 0 = towards -Y, 90 = towards +X, 180 = away)
  cog                 body offset (x,y,z);  rot = body rotation in degrees (x: + leans forwards, y: + tips to Aide's left, z: twist) around the body's centre
  sq                  squash and stretch, 1 = normal (volume is kept);  pivot of the squash is the hip line
  bend, side, twist   the sheet itself bends: forwards (+), sideways, twisted (degrees over the whole body)
  flap                navy corner, degrees opened
  hL, hR              hand targets;  pL, pR elbow direction;  rL, rR extra hand rotation (degrees, applied after it follows the arm)
  fL, fR              foot targets;  tL, tR foot rotation (pitch: + toes down, roll, turn-out);  fb = 1 makes the feet travel with the body (in the air, lying, rolling)
  gL, gR              grip: 'open' 'fist' 'point' 'relax' 'flat' or a mix dict
  face                expression: a name from FACE, or a dict of shape keys; {} is the artwork's own face
  blink               0..1 on top of any expression"""
import bpy, os, math
from mathutils import Vector as V, Quaternion as Q, Euler, Matrix
HERE=os.path.dirname(os.path.abspath(__file__)); D=math.radians
SHL,SHR=V((1.012,0,1.18)),V((-.912,0,1.556)); AL=.92; LX=(-.468,.364)
GRIP={'open':(-6,-4,-6,-10),'flat':(4,4,4,6),'relax':(28,34,40,18),'fist':(88,92,96,46),'point':(0,96,98,52)}
FACE={'home':{},'happy':dict(happy=1,laugh=1,brow_up=.7,brow_2=1),'smile':dict(smile=1,brow_up=.5),'wow':dict(wide=1,oh=1,brow_up=1,brow_2=1),'focus':dict(squint=.55,brow_mad=.8,brow_2=1,flat=1),'effort':dict(squint=1,brow_mad=1,brow_2=1,wavy=1),
 'worry':dict(wide=.35,brow_sad=1,brow_2=1,wavy=1),'sad':dict(brow_sad=1,brow_2=1,frown=1),'sleep':dict(blink_1=1,blink_2=1,brow_up=-.3,oh=.35),'bored':dict(squint=.9,flat=1,brow_up=-.3),'wink':dict(blink_2=1,smile=1,brow_up=1),'laugh':dict(laugh=1,brow_up=.8,brow_2=1),'proud':dict(happy=1,smile=1,brow_up=.6,brow_2=1),'curious':dict(brow_up=1,oh=.55,wide=.2)}
def face(f):
    if isinstance(f,str): f=FACE[f]
    return dict(f)
BASE=dict(face={},fb=0,blink=0,pos=(0,0,0),yaw=0,scale=1,cog=(0,0,0),rot=(0,0,0),sq=1,bend=0,side=0,twist=0,flap=0,hL=(1.35,-.12,.55),hR=(-1.30,-.12,.80),pL=(1,.25,-.2),pR=(-1,.25,-.2),rL=(0,0,0),rR=(0,0,0),
    fL=(LX[1],0,0),fR=(LX[0],0,0),tL=(0,0,12),tR=(0,0,12),gL='relax',gR='relax')
def pose(*ds,**k):
    o=dict(BASE)
    for d in ds: o.update(d)
    o.update(k); return o
HOME=dict(hL=(1.45,-.12,1.50),pL=(.45,-.1,-1),rL=(-90,0,0),gL='point',hR=(-1.17,-.2,.97),pR=(-1,.1,.18),rR=(0,0,0),gR='relax',tL=(0,0,55),tR=(0,0,55))    # the pose of the artwork
def lerp(a,b,t):
    if isinstance(a,(int,float)): return a+(b-a)*t
    return tuple(x+(y-x)*t for x,y in zip(a,b))
def grip(g): return GRIP[g] if isinstance(g,str) else g
def mix(p,q,t):
    o={}
    for k in p:
        if k=='face': a,b=face(p[k]),face(q[k]); o[k]={n:a.get(n,0)+(b.get(n,0)-a.get(n,0))*t for n in {**a,**b}}; continue
        o[k]=lerp(grip(p[k]),grip(q[k]),t) if k in('gL','gR') else lerp(p[k],q[k],t)
    return o
def _arc(a,c,b):            # length of the quadratic Bezier a,c,b
    l=0; p=a
    for i in range(1,13): t=i/12; q=a*(1-t)**2+c*2*t*(1-t)+b*t*t; l+=(q-p).length; p=q
    return l
def _ctl(a,b,L,pole):       # middle control so the limb keeps its length L
    d=b-a; m=(a+b)/2; n=V(pole); n=n-d*(n.dot(d)/max(d.length_squared,1e-9)); n=n.normalized() if n.length>1e-5 else V((0,1,0))
    lo,hi=0,2*L
    if _arc(a,m,b)>=L: return m+n*.02
    for _ in range(18):
        h=(lo+hi)/2
        if _arc(a,m+n*h,b)<L: lo=h
        else: hi=h
    return m+n*lo
class Aide:
    def __init__(self,blend=None,name='AIDE'):
        with bpy.data.libraries.load(blend or HERE+'/aide.blend',link=False) as (s,d): d.collections=['AIDE']
        self.col=d.collections[0]; bpy.context.scene.collection.children.link(self.col); self.rig=next(o for o in self.col.objects if o.type=='ARMATURE'); self.b=self.rig.pose.bones; self.last={}
        self.rig.animation_data_clear(); self.faceobj=next(o for o in self.col.objects if o.name.startswith('Aide face')); self.k=self.faceobj.data.shape_keys.key_blocks
    def _r(self,n,q,f):
        b=self.b[n]; q=q.copy()
        if n in self.last and self.last[n].dot(q)<0: q.negate()
        self.last[n]=q; b.rotation_quaternion=q; b.keyframe_insert('rotation_quaternion',frame=f)
    def _l(self,n,v,f): self.b[n].location=v; self.b[n].keyframe_insert('location',frame=f)
    def _e(self,n,e,f): self.b[n].rotation_euler=e; self.b[n].keyframe_insert('rotation_euler',frame=f)
    def key(self,f,p):
        b=self.b; bone=self.rig.data.bones
        self._l('root',V(p['pos']),f); self._r('root',p['q'] if p.get('q') is not None else Q((0,0,1),D(p['yaw'])),f); b['root'].scale=(p['scale'],)*3; b['root'].keyframe_insert('scale',frame=f)
        sq=p['sq']; w=1/math.sqrt(max(.2,sq)); R=Euler([D(x) for x in p['rot']],'XYZ').to_quaternion()
        c=V(p['cog']); c+=V((0,0,-1.34))-R@V((0,0,-1.34*sq)) if p.get('hipfix',0) else V((0,0,-1.34*(1-sq)))
        self._l('cog',c,f); self._r('cog',R,f); b['cog'].scale=(w,w,sq); b['cog'].keyframe_insert('scale',frame=f)
        for n,k in(('spine2',.38),('spine3',.34),('spine4',.28)): self._e(n,(D(p['bend'])*k,D(p['side'])*k,D(p['twist'])*k),f)
        b['corner'].rotation_euler=(0,D(p['flap']),0); b['corner'].keyframe_insert('rotation_euler',frame=f)
        fc=face(p['face']); bl=p['blink']; hap=fc.get('happy',0)
        for k in self.k[1:]:
            v=fc.get(k.name,0)
            if k.name in('blink_1','blink_2'): v=max(v,bl*(1-hap))
            elif k.name in('wide','squint'): v*=1-max(bl,fc.get('blink_1',0),fc.get('blink_2',0) if k.name=='squint' else 0)
            k.value=v; k.keyframe_insert('value',frame=f)
        for s,sg,sh in(('L',1,SHL),('R',-1,SHR)):
            h=V(p['h'+s]); el=_ctl(sh,h,AL,p['p'+s]); r0=sh+V((sg*AL,0,0)); self._l('hand.'+s,h-r0,f); self._l('elbow.'+s,el-(sh+V((sg*AL/2,0,0))),f)
            t=(h-el).normalized(); q=V((sg,0,0)).rotation_difference(t)@Euler([D(x) for x in p['r'+s]],'XYZ').to_quaternion(); self._r('hand.'+s,q,f)
            g=grip(p['g'+s])
            for n,a in zip(('index','mid','pinky'),g): self._e(n+'1.'+s,(0,sg*D(a),0),f); self._e(n+'2.'+s,(0,sg*D(a*1.02),0),f)
            self._e('thumb1.'+s,(0,sg*D(g[3]*.5),sg*D(g[3])),f); self._e('thumb2.'+s,(0,0,sg*D(g[3])),f)
            x=LX[1] if s=='L' else LX[0]; ft=V(p['f'+s]); tp=p['t'+s]; fq=Euler((D(tp[0]),D(tp[1]),sg*D(tp[2])),'XYZ').to_quaternion(); fb=p['fb']
            if fb>0: ft=ft.lerp(V((0,0,1.7))+c+R@(ft-V((0,0,1.7))),fb); fq=Q().slerp(R,fb)@fq
            self._l('foot.'+s,ft-V((x,0,0)),f); self._r('foot.'+s,fq,f)
            hip=V((0,0,1.7))+c+R@V((x*w,0,(.47-1.7)*sq)); an=ft+fq@V((0,0,.17)); kn=_ctl(hip,an,.32,R@V((sg*.25,-1,0))); self._l('knee.'+s,kn-V((x,0,.32)),f)
