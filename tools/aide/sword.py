"""sword.py - Aide's fighting moves for the game, in the same pose language as moves.py. Based on film shots b1, b2, b4, b5, b6.
Aide's own axes: +X = Aide's left, -Y = forwards, +Z = up. SWORD: name -> (function of time, length, loops, bake slowness).
A clip with slowness 2 is baked twice as long, for clean fast frames, and played at double speed by the game."""
import math
from mathutils import Vector as V, Matrix
import aide as AD, moves as mv
from aide import pose, mix, LX, FACE
from moves import STAND, CROUCH, RISE, AIR, FALL, SQUASH, seq, sm, ss, eo, cl, S, C, P

def aim(p,side,d):
    """turn the hand so that the thumb side (where a held blade points) looks along d"""
    sg,sh=(1,AD.SHL) if side=='L' else (-1,AD.SHR); h=V(p['h'+side]); el=AD._ctl(sh,h,AD.AL,p['p'+side]); f=(h-el).normalized(); d=V(d).normalized(); x=f-d*f.dot(d); x=x.normalized() if x.length>.05 else V((sg,0,0)); X=x*sg; Y=-d; Z=X.cross(Y); q=Matrix((X,Y,Z)).transposed().to_quaternion(); b=V((sg,0,0)).rotation_difference(f); e=(b.inverted()@q).to_euler('XYZ'); p['r'+side]=tuple(math.degrees(a) for a in e); return p

FIST=dict(gL='fist',gR='fist')
WIDE=dict(fL=(LX[1]+.22,-.20,0),fR=(LX[0]-.22,.18,0),tL=(0,0,26),tR=(0,0,30))
def with_aim(keys):
    """keys: [(time, pose, blade direction, ease)] -> pose at t; the blade direction is blended too, then the hand is aimed"""
    def f(t):
        p=seq(t,[(a,q,e) for a,q,_,e in keys]); d=V(keys[-1][2])
        if t<=keys[0][0]: d=V(keys[0][2])
        else:
            for (a,_,u,_e),(b,_,v,e) in zip(keys,keys[1:]):
                if t<=b: k=(e or sm)((t-a)/(b-a)); d=V(u).normalized().slerp(V(v).normalized(),max(0,min(1,k))); break
        return aim(p,'R',d)
    return f
FAST=lambda x: eo(x,3)
SNAP=lambda x: cl(x)**1.6

# ---- stances
R0=dict(FIST,**WIDE,cog=(0,0,-.10),rot=(5,0,-10),hL=(1.42,-.32,.92),pL=(1,.3,-.2),hR=(-1.66,-.28,1.22),pR=(-1,.35,-.25),face='focus',flap=10)
D0=(-.30,-.62,.95)                                                        # ready: blade up and forwards, off to Aide's right, never over the face
def ready(t,**k):
    w=2*P*t/1.8; p=pose(R0,cog=(.02*S(w),0,-.10+.018*S(2*w)),sq=1+.010*S(2*w),flap=11+6*S(2*w)+3*S(6*w),hR=(-1.66,-.28,1.22+.03*S(2*w-.5)),hL=(1.42,-.32,.92+.03*S(2*w-.7)),blink=mv.blink(t%1.8,(1.2,)),**k)
    return aim(p,'R',D0)
B1=dict(FIST,fL=(LX[1]+.22,-.18,0),fR=(LX[0]-.22,.16,0),tL=(0,0,28),tR=(0,0,28),hL=(1.45,-.05,.75),hR=(-1.75,.10,1.05),face='focus')
def low(t):
    """film b1: feet planted, blade held low to the side"""
    w=2*P*t/3.6; p=pose(STAND,B1,cog=(0,0,-.12+.015*S(w)),flap=16+8*S(2*w)+5*S(5*w),blink=mv.blink(t%3.6,(2.4,))); return aim(p,'R',(-.80,.25,-.50))
def run(t):
    p=pose(mv.run(t/.44,face='effort')); p.update(hR=(-1.72,.55,1.35),pR=(-1,.6,.2),gR='fist'); return aim(p,'R',(-.42,.55,.80))
def draw(t):
    """film b2"""
    k=ss(.55,1.05,t); w=S(t*1.7); e=ss(1.65,2.2,t); p=pose(STAND,face=dict(FACE['focus'],look_z=.8),cog=(0,0,-.05+.012*w),rot=(3,0,0),hL=(1.45,-.05,.75),gL='fist',gR='fist',hR=(-1.62+.24*k,-.30-.40*k,.80+.62*k),pR=(-1,.1,-.3),flap=14+6*S(t*3.1)+4*S(t*7.3),blink=mv.blink(t,(.38,)))
    d=V((-.55+.13*k,-.3-.05*k,-.75+1.65*k)); return aim(mix(p,pose(R0),e),'R',d.lerp(V(D0),e))
def sheathe(t):
    """film b6: a flick of the rain, the blade goes down, eyes close, then a small smile"""
    k=ss(.9,1.25,t); w=S(t*1.6); a,b=AD.face('focus'),dict(blink_1=1,blink_2=1,flat=1); m=ss(.25,.45,t)*(1-ss(1.9,2.15,t)); fc={n:a.get(n,0)*(1-m)+b.get(n,0)*m for n in {**a,**b}}
    if t>2.0: c=AD.face('smile'); m=ss(2.2,2.5,t); fc={n:fc.get(n,0)*(1-m)+c.get(n,0)*m for n in {**fc,**c}}
    p=pose(STAND,face=fc,cog=(0,0,-.16+.12*ss(.8,1.3,t)+.012*w),fL=(LX[1]+.2,-.16,0),fR=(LX[0]-.2,.14,0),tL=(0,0,26),tR=(0,0,26),gR='fist',gL='fist',hL=(1.4,-.1,.7),hR=(-1.78+.12*k,-.35+.25*k,1.75-.85*k),flap=16+7*S(t*3)+4*S(t*7)); return aim(p,'R',V((-.8,-.45,.35)).lerp(V((-.62,-.1,-.78)),k))

# ---- cuts (t in real seconds; the blade passes the front at about .13)
def K(*d,**k): return pose(R0,*d,**k)
cut1=with_aim([(0,K(),D0,sm),
 (.07,K(rot=(-4,0,-38),bend=-6,hR=(-1.62,.30,2.12),pR=(-1,.6,.2),face='effort',flap=20),(-.35,.55,.80),FAST),
 (.17,K(rot=(16,0,26),bend=10,cog=(0,-.16,-.16),hR=(-.72,-.88,1.42),pR=(-1,-.1,-.2),face='effort',flap=34,fL=(LX[1]+.12,-.46,0),fR=(LX[0]-.12,.34,0)),(.20,-.97,-.05),SNAP),
 (.24,K(rot=(14,0,44),bend=10,cog=(0,-.18,-.18),hR=(-.42,-.74,1.12),pR=(-1,-.2,-.2),face='effort',flap=40,fL=(LX[1]+.12,-.46,0),fR=(LX[0]-.12,.34,0)),(.92,-.30,-.25),FAST),
 (.42,K(rot=(9,0,30),cog=(0,-.12,-.14),hR=(-.62,-.72,1.22),pR=(-1,-.1,-.2),flap=8,fL=(LX[1]+.16,-.34,0),fR=(LX[0]-.16,.26,0)),(.85,-.45,.10),sm)])
cut2=with_aim([(0,K(rot=(9,0,30),cog=(0,-.12,-.14),hR=(-.62,-.72,1.22),pR=(-1,-.1,-.2),flap=8),(.85,-.45,.10),sm),
 (.06,K(rot=(4,0,46),hR=(-.48,-.72,1.40),pR=(-1,-.2,-.2),face='effort',flap=16),(.95,-.10,.25),FAST),
 (.15,K(rot=(14,0,-12),cog=(0,-.18,-.16),bend=8,hR=(-1.12,-.90,1.38),pR=(-1,.1,-.2),face='effort',flap=34,fL=(LX[1]+.12,-.22,0),fR=(LX[0]-.12,-.10,0)),(-.05,-1,.05),SNAP),
 (.23,K(rot=(8,0,-44),cog=(0,-.16,-.16),bend=4,hR=(-1.78,-.30,1.42),pR=(-1,.4,-.2),face='effort',flap=42,fL=(LX[1]+.12,-.22,0),fR=(LX[0]-.12,-.10,0)),(-.95,.05,.22),FAST),
 (.42,K(rot=(4,0,-28),cog=(0,-.08,-.12),hR=(-1.74,-.18,1.50),pR=(-1,.4,-.2),flap=8),(-.75,.10,.70),sm)])
UPR=dict(hR=(-1.20,.12,2.38),pR=(-1,.5,.2),hL=(1.30,-.35,1.88),pL=(1,.4,-.3))
cut3=with_aim([(0,K(rot=(4,0,-28),cog=(0,-.08,-.12),hR=(-1.74,-.18,1.50),pR=(-1,.4,-.2)),(-.75,.10,.70),sm),
 (.10,K(sq=.86,bend=10,hR=(-1.55,.1,2.0),pR=(-1,.5,.2),flap=0),(-.3,.5,.85),FAST),
 (.21,K(UPR,cog=(0,-.05,.55),fb=1,rot=(-14,0,-12),bend=-16,sq=1.08,face='effort',flap=6,fL=(LX[1]+.05,-.10,.30),fR=(LX[0]-.05,.25,.36),tL=(24,0,10),tR=(48,0,10)),(-.18,.92,.45),FAST),
 (.31,K(cog=(0,-.22,-.20),rot=(30,0,12),bend=26,sq=.92,hR=(-.95,-.92,1.06),pR=(-1,-.1,.2),hL=(1.5,.1,1.25),face='effort',flap=62,fL=(LX[1]+.16,-.52,0),fR=(LX[0]-.18,.40,0)),(.02,-.92,-.42),SNAP),
 (.44,K(cog=(0,-.20,-.24),rot=(26,0,12),bend=22,sq=.95,hR=(-.98,-.88,.98),pR=(-1,-.1,.2),hL=(1.5,.1,1.25),face='effort',flap=16,fL=(LX[1]+.16,-.52,0),fR=(LX[0]-.18,.40,0)),(.02,-.88,-.50),sm),
 (.66,K(),D0,sm)])
def leap(t):
    """film b5: 0 crouch .14 take-off, sword high, cut .58 to .72, falling after. The game moves Aide along the arc."""
    x=ss(.56,.70,t); hi=pose(AIR,face='effort',rot=(8,0,-25),bend=-14,fb=1,flap=20,gR='fist',gL='open',hL=(1.75,-.1,1.2),hR=(-1.62,.45,2.25),pR=(-1,.2,.2)); lo=pose(hi,rot=(14,0,62),bend=14,flap=46,hR=(-.90,-1.10,1.25)); c=pose(CROUCH,gR='fist',gL='fist',hR=(-1.62,.45,1.2),rot=(12,0,-15))
    p=mix(c,hi,ss(.10,.22,t)); p=mix(p,lo,x); p=mix(p,pose(FALL,gR='fist',face='effort',hR=(-1.72,-.1,1.65),rot=(0,0,10),fb=1),ss(.80,1.0,t))
    d=V((-.45,.75,.55)).normalized().slerp(V((.35,-.85,-.35)).normalized(),x).lerp(V((-.8,-.3,.35)),ss(.80,1.0,t)); return aim(p,'R',d)
land=with_aim([(0,K(FALL,FIST,face='effort',hR=(-1.72,-.1,1.65),flap=30),(-.8,-.3,.35),sm),(.07,K(SQUASH,FIST,hR=(-1.74,.10,1.02),pR=(-1,.4,.2)),(-.9,.25,.12),FAST),(.26,K(sq=1.05,flap=24),D0,sm),(.42,K(),D0,sm)])

# ---- defence
GUARD=K(rot=(-4,0,6),cog=(0,.06,-.20),bend=-6,hR=(-1.30,-.52,2.12),pR=(-1,.1,-.3),hL=(1.42,-.50,1.86),pL=(1,.2,-.4),gL='flat',face='effort',flap=2)
GD=(.86,-.34,.38)                                                          # the blade lies across, above the head
def block(t): w=2*P*t/.8; return aim(pose(GUARD,cog=(0,.06,-.20+.012*S(w)),flap=2+4*S(2*w)),'R',GD)
parry=with_aim([(0,GUARD,GD,sm),(.05,pose(GUARD,sq=.86,bend=8,cog=(0,.12,-.22),flap=-6,hR=(-1.32,-.50,2.32)),(.86,-.22,.30),FAST),(.17,pose(GUARD,sq=1.10,bend=-12,rot=(-8,0,-18),hR=(-1.62,-.50,2.20),hL=(1.55,-.3,1.7),flap=48),(-.25,-.62,.90),FAST),(.40,K(),D0,sm)])
guardhit=with_aim([(0,GUARD,GD,sm),(.05,pose(GUARD,sq=.80,bend=14,cog=(0,.20,-.24),face='worry',flap=-8,hR=(-1.34,-.46,2.42),hL=(1.42,-.46,2.02)),(.88,-.16,.26),FAST),(.34,GUARD,GD,sm)])
def wheel(t,d,sg):
    """a cartwheel to the side: the sheet stays flat to the camera, so Aide reads all the way round. sg +1 = to Aide's left"""
    x=cl(t/d); a=360*(x*.35+.65*sm(x))*sg; p=pose(fb=1,cog=(0,0,.10*S(P*x)+.12*abs(S(math.radians(2*a)))),hL=(1.72,-.05,1.60),hR=(-1.62,-.10,1.98),pL=(0,1,.4),pR=(0,1,.4),gL='open',gR='fist',fL=(LX[1]+.26,0,.03),fR=(LX[0]-.26,0,.03),tL=(10,0,40),tR=(10,0,40),sq=1.02,flap=18+14*S(P*x*3),face='effort')
    e=ss(0,.12,x)*(1-ss(.86,1,x)); p=mix(K(),p,e); p['rot']=(p['rot'][0]*(1-e),a,p['rot'][2]*(1-e)); p['fb']=1; return aim(p,'R',V(D0).lerp(V((-.55,-.55,.60)),e))
def somer(t,d,sg):
    x=cl(t/d); tuck=S(P*x)**.5; p=K(); q=pose(AIR,gL='fist',gR='fist',face='effort',hL=(1.25,-.50,.80),hR=(-1.52,-.40,1.05),bend=24,fL=(LX[1],-.35,.42),fR=(LX[0],-.35,.42),sq=.90,flap=30); p=mix(p,q,tuck); p['cog']=(0,0,.35*S(P*x)); p['rot']=(360*sg*sm(x),0,0); p['fb']=1; return aim(p,'R',V(D0).lerp(V((-.92,-.2,.25)),tuck))
hurt=with_aim([(0,K(),D0,sm),(.06,K(sq=.80,bend=26,rot=(14,0,10),face='worry',flap=-8,cog=(0,.05,-.2)),(-.8,-.3,.3),FAST),(.18,K(sq=1.10,bend=-26,side=10,rot=(-24,8,24),cog=(0,.18,.10),face=dict(FACE['worry'],oh=1),hL=(1.62,-.5,2.0),hR=(-1.62,-.4,2.2),gL='open',flap=62,fL=(LX[1]+.1,-.45,.10),fR=(LX[0]-.1,.30,0)),(-.75,.10,.65),FAST),(.38,K(bend=10,rot=(10,0,8),cog=(0,.05,-.22),face='worry',flap=6),(-.7,-.4,.5),sm),(.60,K(),D0,sm)])
def _down(t): p=mv.sleep(t,face=dict(FACE['sad'],squint=.7)); p.update(gR='fist',hR=(-1.55,-.15,1.55)); return aim(p,'R',(-.95,-.05,.15))
fall=with_aim([(0,K(),D0,sm),(.12,K(sq=1.08,bend=-22,rot=(-20,0,14),face=dict(FACE['worry'],oh=1),hL=(1.62,-.4,2.1),hR=(-1.6,-.3,2.2),gL='open',flap=60),(-.7,.1,.7),FAST),(.50,pose(_down(0),cog=(0,0,-1.30)),(-.95,-.05,.15),lambda x:x*x),(.62,pose(_down(0),sq=.93,flap=40),(-.95,-.05,.15),sm),(.90,_down(0),(-.95,-.05,.15),sm)])
rise=with_aim([(0,_down(0),(-.95,-.05,.15),sm),(.35,K(sq=.80,bend=24,rot=(16,0,0),cog=(0,0,-.35),face='effort',hR=(-1.6,-.1,.75)),(-.85,-.4,.1),sm),(.62,K(sq=1.07,bend=-6,flap=30),D0,sm),(.85,K(),D0,sm)])
W=2                                                                         # slowness of the quick clips
SWORD={'ready':(ready,1.8,1,1),'low':(low,3.6,1,1),'srun':(run,.44,1,2),'draw':(draw,2.2,0,1),'sheathe':(sheathe,3.0,0,1),'cut1':(cut1,.42,0,W),'cut2':(cut2,.42,0,W),'cut3':(cut3,.66,0,W),'leap':(leap,1.0,0,W),'sland':(land,.42,0,W),'block':(block,.8,1,1),'parry':(parry,.40,0,W),'guardhit':(guardhit,.34,0,W),
 'dodge_l':(lambda t:wheel(t,.5,1),.5,0,W),'dodge_r':(lambda t:wheel(t,.5,-1),.5,0,W),'dodge_f':(lambda t:somer(t,.5,1),.5,0,W),'dodge_b':(lambda t:somer(t,.5,-1),.5,0,W),'hurt':(hurt,.60,0,W),'fall':(fall,.90,0,1),'down':(_down,3.0,1,1),'rise':(rise,.85,0,1)}
