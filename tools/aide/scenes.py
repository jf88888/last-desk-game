"""scenes.py - Aide's moves for the desk, the arena, space and the last blow, in the same pose language as moves.py. Based on film shots a1-a4, c1-c5, d1, e1-e5, f1, g1.
SCENES: name -> (function of time, length, loops, bake slowness), as in sword.py."""
import math
import aide as AD, moves as mv
from aide import pose, mix, LX, FACE
from moves import STAND, CROUCH, RISE, AIR, FALL, SQUASH, seq, sm, ss, eo, cl, S, C, P
from sword import aim, with_aim, V, D0, R0, FIST, WIDE, K, FAST, SNAP
E2=lambda x: eo(x,2)
PLANT=dict(FIST,fL=(LX[1]+.2,-.18,0),fR=(LX[0]-.2,.16,0),tL=(0,0,24),tR=(0,0,26),hL=(1.45,-.05,.75),hR=(-1.58,-.25,1.25),face='focus')
UP=(-.16,-.22,1)                                                            # the pencil stands up beside Aide, never across the face
HANG=dict(fb=1,fL=(LX[1],.05,.05),fR=(LX[0],.15,.08),tL=(24,0,10),tR=(24,0,10),flap=14)
# ---- the desk
def tidy(t):
    a=pose(STAND,hL=(1.15,-.95,1.95),hR=(-1.15,-1.05,2.15),pL=(1,.3,-.4),pR=(-1,.3,-.4),gL='flat',gR='flat',face='focus',bend=6,rot=(6,0,0)); b=pose(a,hL=(1.0,-1.1,1.15),hR=(-1.0,-1.15,1.35),bend=16,rot=(12,0,0),sq=.96); c=pose(STAND,face='proud',sq=1.03)
    d=pose(c,face=dict(blink_1=1,blink_2=1,oh=.9,brow_up=.6),sq=1.08,bend=-9,hL=(1.62,-.1,2.05),hR=(-1.52,-.1,2.4),gL='fist',gR='fist',flap=12); return seq(t,[(0,a,sm),(.6,a,sm),(1.05,b,sm),(1.25,b,sm),(1.6,c,sm),(2.0,c,sm),(2.5,d,sm),(3.0,d,sm),(3.5,pose(STAND,face='smile'),sm)])
def look_up(t):
    """the count climbs: a glance, then a start"""
    c=pose(STAND,face='smile'); d=pose(c,face=dict(FACE['curious'],look_x=-.8,look_z=.4),side=-5,bend=5); e=pose(c,face=dict(FACE['worry'],wide=.9,look_x=-.7),sq=1.07,bend=-6,hL=(1.5,-.25,1.25),hR=(-1.45,-.25,1.6),gL='open',gR='open',flap=22); return pose(seq(t,[(0,c,sm),(.38,c,sm),(.62,d,sm),(1.3,d,sm),(1.55,e,E2),(2.4,pose(e,sq=1.02),sm)]),blink=mv.blink(t,(.95,)))
def worry(t):
    w=2*P*t/1.2; return pose(STAND,bend=-10,sq=1.03+.01*S(w),hL=(1.6,-.15,1.1+.05*S(w)),hR=(-1.55,-.15,1.4+.05*S(w+1)),gL='open',gR='open',face='worry',cog=(.012*S(7*w),0,.012*S(5*w)),flap=20+8*S(3*w))
def pen_draw(t):
    w=pose(STAND,face=dict(FACE['worry'],look_z=.9),bend=-4,hR=(-1.5,.15,.75),gR='fist',gL='open',hL=(1.5,-.2,.9)); g=pose(w,face=dict(FACE['focus'],look_z=.8),bend=2,sq=.98,gL='fist'); h=pose(R0); k=ss(.75,1.15,t); d=V((-.55,.55,-.55)).normalized().slerp(V(D0).normalized(),k)
    return aim(seq(t,[(0,w,sm),(.3,w,sm),(.55,pose(g,blink=1),sm),(.7,g,sm),(.8,g,sm),(1.15,pose(h,sq=1.05),E2),(1.5,h,sm),(2.0,h,sm)]),'R',d)
# ---- the arena
def plant(t): w=2*P*t/3.6; return aim(pose(STAND,PLANT,cog=(0,0,-.06+.015*S(w)),flap=12+6*S(2*w)+3*S(5*w),blink=mv.blink(t%3.6,(2.2,))),'R',UP)
def call(t):
    """the free hand flies up: a call for a shield"""
    a=pose(STAND,PLANT,cog=(0,0,-.06)); b=pose(a,hL=(1.62,-.55,2.25),pL=(1,.1,-.6),gL='open',rL=(-60,0,0),face='effort',side=-5,bend=-5,sq=1.05,flap=26); return aim(seq(t,[(0,a,sm),(.09,b,E2),(.24,pose(b,sq=1.0),sm),(.46,a,sm)]),'R',UP)
def brace(t):
    a=pose(STAND,PLANT,cog=(0,.05,-.16),face='effort',bend=10,sq=.90,hL=(1.2,-.5,1.9),gL='open',flap=4); b=pose(a,sq=.84,bend=15,cog=(0,.18,-.18),flap=30); return aim(seq(t,[(0,pose(STAND,PLANT),sm),(.06,b,E2),(.2,a,sm),(.45,pose(STAND,PLANT,cog=(0,0,-.06)),sm)]),'R',(-.3,-.1,1))
def pleap(t):
    """film c5: crouch, up with the pencil high, the thrust at .80 to .92, falling after"""
    c=pose(CROUCH,gR='fist',hR=(-1.6,.3,1.0),face='focus'); u=pose(AIR,face='effort',fb=1,rot=(14,0,0),bend=-22,gR='fist',gL='open',hR=(-1.45,.15,2.65),pR=(-1,.3,.2),hL=(1.75,.1,1.1),flap=22,sq=1.06); h=pose(u,rot=(34,0,12),bend=16,hR=(-1.05,-1.12,1.55),pR=(-1,0,-.2),hL=(1.7,.35,1.7),flap=48,sq=1.0); f=pose(FALL,gR='fist',face='effort',hR=(-1.72,-.1,1.65),fb=1)
    p=seq(t,[(0,c,sm),(.10,c,sm),(.24,u,E2),(.76,u,sm),(.90,h,SNAP),(1.05,h,sm),(1.30,f,sm)]); k=ss(.10,.24,t); m=cl((t-.76)/.14)**1.4; e=ss(1.05,1.3,t); d=V((-.6,.5,.4)).normalized().slerp(V((-.25,.35,1)).normalized(),k).slerp(V((-.05,-1,.02)).normalized(),m).lerp(V((-.8,-.3,.35)),e); return aim(p,'R',d)
# ---- space
PIT=dict(fb=1,hL=(1.0,-.75,1.75),hR=(-1.0,-.75,1.95),pL=(1,.1,-.6),pR=(-1,.1,-.6),gL='fist',gR='fist',face='focus',fL=(LX[1],-.55,.78),fR=(LX[0],-.55,.78),tL=(-60,0,8),tR=(-60,0,8))
def pit(t): w=2*P*t/1.2; return pose(STAND,PIT,flap=26+6*S(3*w)+3*S(7*w),side=1.5*S(w),blink=mv.blink(t,(.7,)))
def pit_hit(t): a=pose(STAND,PIT,flap=26); b=pose(a,face='worry',sq=.84,bend=14,side=8,flap=50); return seq(t,[(0,a,sm),(.06,b,E2),(.2,pose(a,face='effort',sq=1.05,bend=-8,side=-5),sm),(.5,a,sm)])
def pit_grin(t): w=2*P*t/1.2; return pose(STAND,PIT,flap=26+6*S(3*w),face=dict(FACE['smile'],brow_mad=.7,brow_2=1,squint=.3),side=4*S(w))
# ---- the last blow
def dive(t): w=2*P*t/1.0; return aim(pose(FALL,face='effort',fb=1,rot=(38+2*S(w),0,0),bend=-26+3*S(w-1),gR='fist',gL='open',hR=(-1.35,-.85,2.25),pR=(-1,.2,.2),hL=(1.8,.3+.08*S(w),1.5+.08*C(w)),flap=36+9*S(4*w)),'R',(-.10,-1,.15))
def hang(t): w=2*P*t/3.6; return aim(pose(FALL,HANG,rot=(8,0,0),bend=-8,gR='fist',gL='open',face=dict(FACE['focus'],squint=.2),hR=(-1.55,-.55,1.75),pR=(-1,.3,-.2),hL=(1.6,-.1,1.4),flap=16+5*S(2*w),cog=(0,0,.04*S(w)),blink=mv.blink(t%3.6,(1.8,))),'R',(-.35,-.85,.45))
def ask(t):
    """film e3: Aide turns to you, asks, and holds out a hand"""
    a=pose(STAND,HANG,rot=(4,0,0),face=dict(FACE['curious'],oh=.2,brow_sad=.35)); b=pose(a,rot=(2,5,0),side=6,face=dict(FACE['smile'],brow_2=1,brow_up=.8),hL=(1.45,-.55,1.35),gL='open',rL=(-60,0,0)); p=seq(t,[(0,a,sm),(.6,a,sm),(1.1,b,sm),(2.0,b,sm)]); p['blink']=mv.blink(t,(.35,1.45)); p['gR']='fist'; return aim(p,'R',(-.5,-.2,-.8))
def wait(t): w=2*P*t/3.6; return aim(pose(STAND,HANG,rot=(2+S(w),5,0),side=6+S(w),gR='fist',face=dict(FACE['smile'],brow_2=1,brow_up=.8),hL=(1.45,-.55,1.35+.04*S(w)),gL='open',rL=(-60,0,0),cog=(0,0,.04*S(w)),flap=14+5*S(2*w),blink=mv.blink(t%3.6,(1.2,2.9))),'R',(-.5,-.2,-.8))
def about(t): w=2*P*t/4.0; return aim(pose(STAND,HANG,gR='fist',rot=(2,0,14*S(w)),face=dict(FACE['curious'],look_x=.9*S(w),look_z=.5*C(w)),hL=(1.40,-.3,.9),flap=14+5*S(2*w),cog=(0,0,.04*S(w)),blink=mv.blink(t%4.0,(1.0,3.0))),'R',(-.5,-.2,-.8))
def yes(t):
    a=pose(wait(0)); c=pose(STAND,HANG,face='happy',sq=1.08,bend=-6,hL=(1.6,-.2,2.0),hR=(-1.5,-.2,2.35),gL='fist',gR='fist',flap=30); return aim(seq(t,[(0,a,sm),(.24,c,E2),(1.0,pose(c,sq=1.03),sm)]),'R',V((-.5,-.2,-.8)).lerp(V((-.35,.1,1)),ss(0,.24,t)))
def morning(t):
    a=pose(mv.sit(t%2,face='smile',dangle=0)); d=pose(a,face=dict(blink_1=1,blink_2=1,oh=.8,brow_up=.6),sq=1.09,bend=-9,hL=(1.62,-.1,2.05),hR=(-1.52,-.1,2.4),gL='fist',gR='fist',flap=12); z=pose(a,face=dict(blink_1=.75,blink_2=.75,smile=.6),bend=8,sq=.96); w=pose(a,face='smile',hL=(1.55+.10*S(t*15),-.2,1.95),pL=(1,0,-.7),gL='open',rL=(-90,0,0),side=-4)
    return seq(t,[(0,z,sm),(.7,z,sm),(1.4,d,sm),(1.95,d,sm),(2.5,a,sm),(2.9,a,sm),(3.2,w,sm),(4.3,w,sm),(4.7,a,sm),(5,a,sm)])
def card(t):
    """film g1: guard, one stroke, at rest, a wink"""
    b=pose(STAND,gR='fist'); g=pose(b,face='focus',hR=(-1.45,-.55,1.55),pR=(-1,.1,-.3),cog=(0,0,-.1),fL=(LX[1]+.2,-.18,0),fR=(LX[0]-.2,.16,0),hL=(1.3,-.35,1.0),gL='fist'); s=pose(b,face='focus',hR=(-1.7,-.3,1.9),hL=(1.5,-.1,.9)); r=pose(b,face='proud',hR=(-1.55,-.15,1.0),hL=(1.22,-.2,.95),pL=(1,.2,.2),gL='relax'); w=pose(r,face='wink',side=5,sq=1.02)
    p=seq(t,[(0,g,sm),(.45,g,sm),(.62,s,E2),(.95,s,sm),(1.45,r,sm),(3.2,r,sm),(3.45,w,sm),(4.0,w,sm),(4.3,pose(r,face='smile'),sm),(5,pose(r,face='smile'),sm)]); k=ss(.45,.62,t); q=ss(.95,1.45,t); p['blink']=max(p.get('blink',0),mv.blink(t,(2.4,))); return aim(p,'R',V((-.30,-.30,.90)).lerp(V((-.8,-.3,.45)),k).lerp(V((-.14,-.05,1)),q))
SCENES={'tidy':(tidy,3.5,0,1),'look_up':(look_up,2.4,0,1),'worry':(worry,1.2,1,1),'pen_draw':(pen_draw,2.0,0,1),'plant':(plant,3.6,1,1),'call':(call,.46,0,2),'brace':(brace,.45,0,2),'pleap':(pleap,1.3,0,2),'pit':(pit,1.2,1,1),'pit_hit':(pit_hit,.5,0,2),'pit_grin':(pit_grin,1.2,1,1),
 'dive':(dive,1.0,1,1),'hang':(hang,3.6,1,1),'ask':(ask,2.0,0,1),'wait':(wait,3.6,1,1),'about':(about,4.0,1,1),'yes':(yes,1.0,0,1),'morning':(morning,5.0,0,1),'card':(card,5.0,0,1)}
