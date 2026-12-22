"""moves.py - Aide's move library. Every move is a function of time (seconds) that returns a pose for aide.py.
CLIPS lists the ones baked into aide.glb: name -> (function, length, loops)."""
import math
from aide import pose,mix,HOME,LX,FACE
S,C,P=math.sin,math.cos,math.pi
def cl(x,a=0,b=1): return max(a,min(b,x))
def sm(x): x=cl(x); return x*x*(3-2*x)
def ss(a,b,x): return sm((x-a)/(b-a))
def eo(x,n=3): return 1-(1-cl(x))**n
def back(x,s=1.7): x=cl(x)-1; return 1+(s+1)*x**3+s*x*x
def seq(t,keys):
    """keys: [(time, pose, ease)], ease shapes the move INTO that key"""
    if t<=keys[0][0]: return keys[0][1]
    for (a,p,_),(b,q,e) in zip(keys,keys[1:]):
        if t<=b: return mix(p,q,(e or sm)((t-a)/(b-a)))
    return keys[-1][1]
def blink(t,at,d=.16): return max([S(P*cl((t-a)/d)) for a in at]+[0])
def foot(u,stance,s,lift,toe=34,heel=22):
    u%=1
    if u<stance: w=u/stance; y=-s/2+s*w; z=0; a=-heel*(1-ss(0,.22,w))+toe*ss(.72,1,w)
    else: w=(u-stance)/(1-stance); y=s/2-s*sm(w); z=lift*S(P*w**.85); a=toe*(1-ss(0,.45,w))-heel*ss(.55,1,w)
    z+=.40*S(math.radians(a)) if a>0 else .20*S(math.radians(-a)); return y,z,a
WALK=dict(stance=.56,s=.92); WALK_CYCLE=WALK['s']/WALK['stance']     # units travelled in one full cycle (two steps)
def walk(ph,swing=1.0,face='smile',lift=.24,**k):
    """ph = cycles. Move the root forward WALK_CYCLE units per cycle and the feet never slide."""
    yl,zl,al=foot(ph,WALK['stance'],WALK['s'],lift); yr,zr,ar=foot(ph+.5,WALK['stance'],WALK['s'],lift); a=2*P*ph; b=S(a+.5)
    return pose(dict(cog=(.05*S(a),0,.055+.05*C(2*a+2.4)),rot=(5,-3.2*S(a),6*C(a)),side=-3*S(a-.5),twist=-9*C(a),bend=2+2.5*C(2*a+1),sq=1+.022*C(2*a+2),
      fL=(LX[1]-.03,yl,zl),fR=(LX[0]+.03,yr,zr),tL=(al,0,9),tR=(ar,0,9),hL=(1.36+.05*abs(b),.62*swing*b,.50+.17*b*b),hR=(-1.32-.05*abs(b),-.62*swing*b,.80+.17*b*b),pL=(1,.7,-.2),pR=(-1,.7,-.2),flap=5+4*C(2*a),face=face),**k)
RUN=dict(stance=.36,s=1.15); RUN_CYCLE=RUN['s']/RUN['stance']
def run(ph,face='happy',**k):
    yl,zl,al=foot(ph,RUN['stance'],RUN['s'],.55,58,18); yr,zr,ar=foot(ph+.5,RUN['stance'],RUN['s'],.55,58,18); a=2*P*ph; b=S(a+.35)
    return pose(dict(cog=(.03*S(a),-.05,.17-.15*C(2*(a-P*RUN['stance']))),rot=(17,-3*S(a),9*C(a)),twist=-13*C(a),bend=-5+4*C(2*a+1),side=-3*S(a),sq=1+.05*C(2*(a-P*RUN['stance'])+P),
      fL=(LX[1]-.05,yl,zl),fR=(LX[0]+.05,yr,zr),tL=(al,0,5),tR=(ar,0,5),hL=(1.42,.62*b-.05,1.05-.30*b),hR=(-1.36,-.62*b-.05,1.32+.30*b),pL=(.5,1,-.5),pR=(-.5,1,-.5),gL='fist',gR='fist',flap=26+9*C(2*a),face=face),**k)
STAND=dict(hL=(1.36,-.10,.44),hR=(-1.32,-.10,.76),tL=(0,0,18),tR=(0,0,18),pL=(1,.4,-.2),pR=(-1,.4,-.2))
def idle(t,face='home',**k):
    w=2*P*t/2.4; return pose(STAND,dict(cog=(.025*S(w),0,.0),sq=1+.012*S(2*w),side=1.6*S(w),bend=1.2*S(2*w-.6),hL=(1.36+.03*S(2*w),-.10,.46+.025*S(2*w-.5)),hR=(-1.32-.03*S(2*w),-.10,.78+.025*S(2*w-.5)),flap=2.5+2.5*S(2*w-1),face=face,blink=blink(t%2.4,(1.5,))),**k)
CROUCH=dict(sq=.76,bend=16,rot=(6,0,0),hL=(1.42,.55,.62),hR=(-1.38,.55,.92),pL=(1,.6,0),pR=(-1,.6,0),tL=(0,0,18),tR=(0,0,18),face='focus',flap=-3)
RISE=dict(sq=1.17,bend=-7,rot=(-3,0,0),hL=(1.45,-.15,1.98),hR=(-1.35,-.15,2.33),pL=(1,.1,-.4),pR=(-1,.1,-.4),gL='open',gR='open',fL=(LX[1],.10,.30),fR=(LX[0],.16,.28),tL=(62,0,6),tR=(66,0,6),face='happy',flap=0)
AIR=dict(sq=1.03,bend=6,hL=(1.62,-.25,1.55),hR=(-1.55,-.25,1.95),pL=(1,.2,-.6),pR=(-1,.2,-.6),gL='open',gR='open',fL=(LX[1]+.05,-.32,.42),fR=(LX[0]-.05,.20,.34),tL=(-12,0,14),tR=(48,0,14),face='happy',flap=25)
FALL=dict(sq=1.07,bend=-4,hL=(1.55,-.12,1.95),hR=(-1.45,-.12,2.35),pL=(1,.2,-.6),pR=(-1,.2,-.6),gL='open',gR='open',fL=(LX[1]+.06,-.20,.06),fR=(LX[0]-.06,-.16,.04),tL=(8,0,14),tR=(8,0,14),face='wow',flap=52)
SQUASH=dict(sq=.68,bend=20,rot=(5,0,0),hL=(1.60,-.15,.72),hR=(-1.56,-.15,1.02),pL=(1,.4,.4),pR=(-1,.4,.4),gL='open',gR='open',fL=(LX[1]+.08,0,0),fR=(LX[0]-.08,0,0),tL=(0,0,26),tR=(0,0,26),face='effort',flap=-4)
def jump(t,air=.7,H=1.6,end=STAND,face='happy',spin=None,wind=.26,lead=None):
    """t=0 is take-off. Returns (pose, height). wind-up before 0, landing at t=air."""
    c=pose(CROUCH); st=pose(lead or STAND)
    if t<0: return seq(t,[(-wind-.12,st,sm),(-.07,c,sm),(0,pose(RISE),sm)]),0
    if t<air:
        x=t/air; p=seq(x,[(0,pose(RISE),sm),(.42,pose(AIR,face=face),sm),(.62,pose(AIR,face=face),sm),(.97,pose(FALL),sm),(1,pose(FALL),sm)]); return p,4*H*x*(1-x)
    d=t-air; q=pose(end); return seq(d,[(0,pose(FALL,flap=30),sm),(.075,pose(SQUASH),lambda x:eo(x,2)),(.24,mix(q,pose(q,sq=1.09,bend=-5,flap=26),1),sm),(.38,pose(q,sq=.975,bend=2,flap=-2),sm),(.52,q,sm)]),0
def fly(t,face='happy',roll=0,flap=1,reach=0,**k):
    """gliding: body pitched forwards, arms as wings; reach=1 is the superhero arm"""
    w=2*P*t/1.3; f=S(2*P*t/.42)
    wing=dict(hL=(1.86,.10+.05*C(w),1.36+.16*S(w)*flap),hR=(-1.76,.10+.05*C(w),1.72+.16*S(w)*flap),pL=(.1,.2,1),pR=(-.1,.2,1),gL='flat',gR='flat')
    p=pose(dict(fb=1,cog=(0,0,.05*S(w)),rot=(60+3*S(w-.6),roll,0),bend=-34+4*S(w-1),side=3*S(w*.5),fL=(LX[1]-.02,.28+.10*f,.02),fR=(LX[0]+.02,.28-.10*f,.02),tL=(58,0,3),tR=(58,0,3),flap=26+9*S(2*P*t/.3)+4*S(2*P*t/.17),face=face),wing)
    if reach: p=mix(p,pose(p,hL=(1.30,-.28,2.16),pL=(1,.4,-.4),gL='fist'),reach)
    p.update(k); return p
def hover(t,face='smile',**k):
    w=2*P*t/1.6; f=2*P*t/.8; return pose(dict(cog=(0,0,.32+.09*S(w)),rot=(4,2*S(w),0),sq=1+.015*S(w-.8),bend=3*S(w-1),fb=.0,hL=(1.72,-.08,1.12+.26*S(f)),hR=(-1.66,-.08,1.46+.26*S(f)),pL=(.2,.1,1),pR=(-.2,.1,1),gL='flat',gR='flat',
      fL=(LX[1],.10+.05*S(f),.30+.09*S(w)),fR=(LX[0],.10-.05*S(f),.30+.09*S(w)),tL=(38,0,6),tR=(38,0,6),flap=12+8*S(f+1),face=face,blink=blink(t%1.6,(1.0,))),**k)
def sit(t,face='smile',dangle=1,**k):
    """seat height is z=0 at the root; feet hang over an edge at y about -0.35 when dangle=1, or rest in front when 0"""
    w=2*P*t/2.0; a=S(w); q=dict(cog=(0,0,-.34),rot=(-3+1.5*S(w),2*S(w),0),sq=1+.010*S(2*w),side=2.5*S(w-.4),hL=(1.32,-.22,.60),hR=(-1.28,-.22,.84),pL=(1,.7,.1),pR=(-1,.7,.1),gL='flat',gR='flat',flap=3+3*S(w),face=face,blink=blink(t%2,(1.3,)))
    d=dict(fL=(LX[1],-.50-.13*a,-.32+.05*a),fR=(LX[0],-.50+.13*a,-.32-.05*a),tL=(-6-26*a,0,8),tR=(-6+26*a,0,8)); r=dict(fL=(LX[1],-.62,.15),fR=(LX[0],-.62,.15),tL=(-68+8*a,0,14),tR=(-68-8*a,0,14))
    return pose(q,d if dangle else r,**k)
def wave(t,face='laugh',**k):
    e=ss(0,.22,t)*(1-ss(1.0,1.25,t)); a=S(2*P*t/.36); p=pose(STAND,face=face); w=pose(STAND,hL=(1.60+.10*a,-.18,1.92),pL=(1,0,-.7),gL='open',rL=(-90,0,0),side=-5,rot=(0,3,0),sq=1.03,face=face); return pose(mix(pose(STAND),w,e),**k)
def cheer(t,face='happy',**k):
    u=t%.5; z=4*.42*(u/.34)*(1-u/.34) if u<.34 else 0; p=mix(pose(RISE,face=face,hL=(1.62,-.1,2.02),hR=(-1.52,-.1,2.4),flap=22),pose(SQUASH,hL=(1.6,-.1,1.7),hR=(-1.5,-.1,2.1),face=face,sq=.86,fL=(LX[1],.1,0),fR=(LX[0],.1,0)),S(P*cl((u-.34)/.16)) if u>.34 else 0); p['pos']=(0,0,z); p.update(k); return p
def dance(t,face='happy',**k):
    w=2*P*t/1.0; a=S(w); u=abs(a); return pose(dict(cog=(.17*a,0,-.02),rot=(0,7*a,16*S(w/2)*0+10*a),side=13*a,sq=1-.07*C(2*w),hL=(1.50,-.30,1.25+.55*a),hR=(-1.45,-.30,1.6-.55*a),pL=(1,.2,-.4),pR=(-1,.2,-.4),gL='point',gR='point',rL=(-90,0,0),rR=(90,0,0),
      fL=(LX[1]+.06,0,.20*max(0,-a)),fR=(LX[0]-.06,0,.20*max(0,a)),tL=(18*max(0,-a),0,22),tR=(18*max(0,a),0,22),flap=9+9*C(2*w),face=face),**k)
def cartwheel(t,d=.85,face='happy',**k):
    """one turn to Aide's left; travel CART units in +X (Aide's left) while t goes 0..d"""
    x=cl(t/d); a=360*(x*.35+.65*sm(x)); p=pose(fb=1,rot=(0,a,0),cog=(0,0,.10*S(P*x)+.12*abs(S(math.radians(2*a)))),hL=(1.78,0,1.72),hR=(-1.66,0,2.05),pL=(0,1,.4),pR=(0,1,.4),gL='open',gR='open',fL=(LX[1]+.26,0,.03),fR=(LX[0]-.26,0,.03),tL=(10,0,40),tR=(10,0,40),sq=1.02,flap=18+14*S(P*x*3),face=face)
    q=pose(STAND,face=face); e=S(P*cl(x))**.35; p=mix(q,p,cl(e*1.0)) if x<.12 or x>.88 else p; p['rot']=(0,a,0); p['fb']=1; p.update(k); return p
def flip(t,air=.8,H=2.2,turns=1,face='wow'):
    """forward somersault: t=0 take-off. returns (pose,height)"""
    p,z=jump(t,air,H,face=face)
    if 0<t<air:
        x=t/air; tuck=S(P*x)**.6; p=mix(p,pose(p,hL=(1.18,-.50,.70),hR=(-1.12,-.50,.85),bend=26,fL=(LX[1],-.35,.42),fR=(LX[0],-.35,.42),sq=.92),tuck); p['rot']=(p['rot'][0]+360*turns*sm((x-.06)/.86),0,0); p['fb']=1
    return p,z
def sleep(t,face='sleep',**k):
    w=2*P*t/3.0; b=S(w); return pose(dict(fb=1,cog=(0,0,-1.53+.0),rot=(-90,0,0),bend=3+4*b,sq=1+.012*b,hL=(1.42,.02,.80),hR=(-1.36,-.32,1.60),pL=(1,0,0),pR=(-1,-.3,.2),gL='relax',gR='relax',fL=(LX[1]+.05,.02,.06),fR=(LX[0]-.05,.02,.06),tL=(18,0,42),tR=(18,0,42),flap=6+16*max(0,b)**.7,face=face),**k)
def think(t,**k):
    w=2*P*t/2.4; return pose(STAND,dict(hL=(1.02,-.52,1.42),pL=(1,-.1,-1),gL='point',rL=(0,0,0),hR=(-1.17,-.2,.97),pR=(-1,.1,.18),side=4+1.5*S(w),rot=(0,2,8),face=dict(FACE['curious'],look_x=.8*S(w),look_z=.9),blink=blink(t%2.4,(.3,1.6)),flap=3+2*S(w)),**k)
def surprise(t,**k):
    return pose(seq(t,[(0,pose(STAND),sm),(.10,pose(STAND,sq=.84,face='worry',bend=8),sm),(.24,pose(STAND,sq=1.17,face='wow',hL=(1.62,-.2,1.6),hR=(-1.58,-.2,2.0),gL='open',gR='open',pL=(1,0,-1),pR=(-1,0,-1),flap=48,pos=(0,0,.28),fL=(LX[1],0,0),fR=(LX[0],0,0)),lambda x:eo(x,2)),(.42,pose(STAND,sq=.92,face='wow',hL=(1.6,-.2,1.4),hR=(-1.56,-.2,1.8),gL='open',gR='open',flap=6),sm),(.60,pose(STAND,sq=1.02,face='wow',hL=(1.6,-.2,1.45),hR=(-1.56,-.2,1.85),gL='open',gR='open',flap=10),sm),(.8,pose(STAND,face='wow'),sm)]),**k)
def star(t):
    """into the pose of the artwork"""
    h=pose(HOME); return seq(t,[(0,pose(CROUCH),sm),(.20,pose(HOME,sq=1.10,flap=28,hL=(1.52,-.15,1.66),face='smile'),lambda x:eo(x,2)),(.34,pose(HOME,sq=.97,flap=-3),sm),(.48,h,sm),(9,h,sm)])
def _j(f): return lambda t:f(t)[0]
CLIPS={'idle':(idle,2.4,1),'walk':(lambda t:walk(t/.8),.8,1),'run':(lambda t:run(t/.5),.5,1),'jump_start':(lambda t:jump(t-.38)[0],.38,0),'jump_up':(lambda t:pose(RISE),.2,1),'jump_air':(lambda t:pose(AIR,flap=25+8*S(2*P*t/.3),hL=(1.62,-.25,1.55+.12*S(2*P*t/.3)),hR=(-1.55,-.25,1.95+.12*S(2*P*t/.3))),.6,1),'jump_fall':(lambda t:pose(FALL,flap=52+8*S(2*P*t/.2)),.6,1),'jump_land':(lambda t:jump(t+.7,.7)[0],.52,0),
 'fly':(lambda t:fly(t,flap=1),2.6*1.0,1),'hover':(hover,1.6,1),'sit':(lambda t:sit(t,dangle=0),2.0,1),'sit_edge':(sit,2.0,1),'wave':(wave,1.25,0),'cheer':(cheer,1.0,1),'dance':(dance,1.0,1),'cartwheel':(cartwheel,.85,0),'flip':(lambda t:flip(t)[0],.8,0),'sleep':(sleep,3.0,1),'think':(think,2.4,1),'surprise':(surprise,.8,0),'star':(star,.6,0)}
