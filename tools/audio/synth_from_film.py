"""From the film's own sound build: recordings and synthesised sounds.
The Last Desk: orchestral score in cues + sound design. Every effect sits on an animation event (shot start + local seconds).
   -> assets/audio/mix.wav (+ .t/music.wav, .t/sfx.wav) + tools/cues.json      uv run --with numpy --with scipy python tools/build_audio.py"""
import subprocess,json,sys,numpy as np; from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=48000; ORDER=dict(a1=4.5,a2=2.5,a3=4,a4=2.5,a5=3,b1=4,b2=2,b3=2,b4=2,b5=3.5,b6=3,c1=3,c2=2,c3=3,c4=2.5,c5=2.5,d1=4,d2=2.5,d3=3.5,d4=3.5,e1=3.5,e2=3,e3=2.5,e4=3.5,e5=5,f1=5,g1=6); T={}; END=0
for k,d in ORDER.items(): T[k]=END; END+=d
N=int(END*SR); rng=np.random.default_rng(27); dry=np.zeros((N+SR*4,2)); wet=np.zeros_like(dry); cues=[]; _c={}
def load(i):
    if i not in _c: x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-t','70','-i','tools/audio/src/%s.mp3'%i,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float); _c[i]=x
    return _c[i]
def filt(x,lo=0,hi=0):
    if lo: x=sosfilt(butter(2,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(2,min(hi,SR*.48),'low',fs=SR,output='sos'),x)
    return x
def rec(i,a=0,d=None,st=0,lo=40,hi=0,fi=.002,fo=.03,trim=True):
    """a recording: from a, d seconds long, st semitones up, peak 1; trim = start exactly at its first real sound"""
    x=load(i)[int(a*SR):int((a+d)*SR) if d else None].copy(); x=filt(x,lo,hi); x/=abs(x).max()+1e-9
    if trim: k=int(np.argmax(abs(x)>.12)); x=x[max(0,k-60):]
    if st: r=2**(st/12); x=np.interp(np.arange(0,len(x)-1,r),np.arange(len(x)),x)
    return fade(x,fi,fo)
def fade(x,fi=.002,fo=.03): n=len(x); a=min(n,max(1,int(fi*SR))); b=min(n,max(1,int(fo*SR))); x=x.copy(); x[:a]*=np.linspace(0,1,a); x[-b:]*=np.linspace(1,0,b); return x
def put(shot,t,x,g=.5,pan=0,rv=.18,name=None,pan1=None):
    """placed around the listener: level, a tiny delay and a duller tone at the far ear; pan..pan1 moves it"""
    s=T[shot]+t; k=int(round(s*SR))
    if k<0: x=x[-k:]; k=0
    x=np.asarray(x)[:N+SR*2-k]*g; n=len(x); 
    if not n: return
    p=np.linspace(pan,pan if pan1 is None else pan1,n); idx=np.arange(n); dl=filt(x,0,2600); out=[]
    for ear in(-1,1):
        far=np.clip(-p*ear,0,1); d=far*.00062*SR; a=np.interp(idx-d,idx,x,left=0); b=np.interp(idx-d,idx,dl,left=0); out.append((a*(1-.75*far)+b*.75*far)*np.cos(far*np.pi/2*.62)*.85)
    y=np.stack(out,1); dry[k:k+n]+=y; wet[k:k+n]+=y*rv
    if name: cues.append((round(s,3),name))
# ---------- synthesised layers
tt=lambda d: np.arange(int(d*SR))/SR
def glide(f0,f1,d,a=.004,dec=None,h=(1,.25,.08),vib=0,c=1):
    t=tt(d); f=f0*(f1/f0)**((t/d)**c); 
    if vib: f=f*(1+vib*np.sin(2*np.pi*7*t))
    ph=2*np.pi*np.cumsum(f)/SR; x=sum(k*np.sin((i+1)*ph) for i,k in enumerate(h)); e=np.minimum(1,t/a)*(np.exp(-t/dec) if dec else np.sin(np.pi*np.minimum(1,t/d*.98+.02))**.6); return fade(x*e,.001,.012)
def noise(d,lo,hi): x=filt(rng.standard_normal(int(d*SR)),lo,hi); return x/abs(x).max()
def whoosh(d,lo=300,hi=3500,peak=.55):                      # air moving past: noise whose colour rises and falls
    n=int(d*SR); t=np.arange(n)/n; e=np.where(t<peak,(t/peak)**2.2,((1-t)/(1-peak))**1.6); out=np.zeros(n); B=6; ed=np.geomspace(lo,hi,B+1)
    w=noise(d,60,0)
    for i in range(B): c=(i+.5)/B; out+=sosfilt(butter(2,[ed[i],ed[i+1]],'band',fs=SR,output='sos'),w)*np.exp(-((e-c)/.33)**2)*e
    return out/abs(out).max()
thump=lambda f=120,d=.22: glide(f,f*.42,d,.002,.055,(1,.2))+.35*np.pad(noise(.03,200,2600)*np.exp(-tt(.03)/.007),(0,int(d*SR)-int(.03*SR)))
pop=lambda f=520: glide(f,f*2.1,.075,.002,.03,(1,.2))
def bell(f,d=1.4): t=tt(d); return fade(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k/d) for r,a,k in((1,1,5),(2.76,.32,9),(5.4,.16,16),(8.9,.06,26)))*np.minimum(1,t/.001),.0005,.05)
wood=lambda f: glide(f,f*.98,.30,.001,.055,(1,.0,.0,.28))+.12*np.pad(noise(.012,1500,7000),(0,int(.30*SR)-int(.012*SR)))
def voice(f0,f1,d=.18,c=1): x=glide(f0,f1,d,.012,None,(1,.34,.16,.05),.012,c); return filt(x,200,3800)                      # Aide's tiny wordless whistle-hum
def step(k,run=False): i=[.30,1.03,1.75,2.53,3.38,4.25,4.81,5.42][k%8]; return rec(404799,i,.22,3+(k%3),90,5200)*.75+np.pad(rec(484967,.24,.12,2,900)*.22,(0,60000))[:len(rec(404799,i,.22,3+(k%3),90,5200))]
land=lambda s=1: (lambda a,b: np.pad(a,(0,max(0,len(b)-len(a))))+np.pad(b,(0,max(0,len(a)-len(b)))))(thump(130*s,.24)*.9,rec(484967,.24,.15,-2,400)*.42)
flick=lambda st=0: rec(484910,.80,.28,st,300); flap=lambda k=0,st=0: rec(389440,[.12,.41,.62,1.13,1.58][k%5],.17,st,250)
def bed(shot,x,g,a=0,b=None,fi=.25,fo=.25,rv=0):
    """a wide steady layer from a to b seconds after the shot's start; left and right are different parts of the recording"""
    b=ORDER[shot] if b is None else b; n=int((b-a)*SR); k=int((T[shot]+a)*SR); L=np.resize(x,n); R=np.resize(np.roll(x,len(x)//3),n); y=np.stack([fade(L,fi,fo),fade(R,fi,fo)],1)*g; y=y[:max(0,len(dry)-k)]; dry[k:k+len(y)]+=y; wet[k:k+len(y)]+=y*rv
room=filt(rng.standard_normal(SR*7),60,420); room/=abs(room).max(); wind=filt(load(146932)[int(.3*SR):int(7.2*SR)],70,2600); wind/=abs(wind).max()
def birds(d,seed): x=filt(load(182796),1300,9000); a=int([.7,4.7,11,19][seed%4]*SR); y=x[a:a+int(d*SR)]; return y/abs(y).max()*1.0        # a real recording
def crickets(d):
    t=tt(d); y=0
    for f,r,ph in((4300,1.35,0),(4720,1.12,.4)): y=y+np.sin(2*np.pi*f*t)*(np.sin(2*np.pi*27*t)>0)*np.clip(np.sin(2*np.pi*r*t+ph)*3-1.2,0,1)
    return filt(y,3000,6500)*.5

pad=lambda *v: (lambda n: sum(np.pad(a,(0,n-len(a))) for a in v))(max(len(a) for a in v))
unit=lambda x: x/(abs(x).max()+1e-9)
drive=lambda x,k=2.0: np.tanh(x*k)/np.tanh(k)
# ---------- big sounds
def boom(f=52,d=2.6,dirt=.5): t=tt(d); a=drive(np.sin(2*np.pi*np.cumsum(f*(1+1.6*np.exp(-t*22)))/SR)*np.exp(-t*2.6/d*1.6),2.2); return unit(a+dirt*filt(rng.standard_normal(len(t)),30,420)*np.exp(-t*4.2)*.8+.35*filt(rng.standard_normal(len(t)),900,6000)*np.exp(-t*38))
def taiko(f=78,d=1.1): t=tt(d); return unit(np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t*38)))/SR)*np.exp(-t*5)+.45*np.sin(2*np.pi*f*1.62*t)*np.exp(-t*11)+.5*filt(rng.standard_normal(len(t)),120,1800)*np.exp(-t*55))
def riser(d,f0=90,f1=900): t=tt(d); u=t/d; return unit(whoosh(d,180,7000,.985)*.8+.35*np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**u)/SR)*u**2.2)
def suck(d=.7): return unit(whoosh(d,120,5000,.96))
def metal(fs,d=1.8,k=4.5,att=.0008): t=tt(d); return unit(sum(a*np.sin(2*np.pi*f*t+i)*np.exp(-t*k*(1+.35*i)/d) for i,(f,a) in enumerate(fs))*np.minimum(1,t/att))
def ring(st=0,d=1.8): r=2**(st/12); return metal([(2130*r,1),(3370*r,.7),(4890*r,.5),(6410*r,.35),(8230*r,.22)],d)
def draw(d=.62): t=tt(d); u=t/d; sc=filt(rng.standard_normal(len(t)),2200,9500)*(.35+.65*np.abs(np.sin(2*np.pi*(38+30*u)*t)))*np.sin(np.pi*u)**.5; return unit(sc*.7+pad(np.zeros(len(t)))*0+.35*np.sin(2*np.pi*np.cumsum(1900+1500*u)/SR)*u**1.5)
def slashS(d=.45): return unit(pad(whoosh(d,900,9000,.32),.5*np.pad(ring(5,d*.8),(int(.05*SR),0))))
def clang(st=0): return unit(pad(metal([(310,1),(543,.8),(871,.6),(1290,.5),(2210,.35),(3570,.2)],1.6,7)*1.0,ring(st,1.1)*.35,thump(120,.3)*.9,boom(60,1.2,.3)*.7))
def shieldhit(k=0): r=2**([0,-2,-5][k]/12); return unit(pad(boom(56*r,1.8,.8),metal([(196*r,1),(331*r,.8),(520*r,.6),(843*r,.45),(1370*r,.3),(2240*r,.18)],2.2,6)*.85,filt(rng.standard_normal(int(.3*SR)),300,5000)*np.exp(-tt(.3)*16)*.4))
def explo(d=1.7,f=44): t=tt(d); return unit(drive(filt(rng.standard_normal(len(t)),25,900)*np.exp(-t*3.4)*1.6,1.6)+.8*np.sin(2*np.pi*np.cumsum(f*(1+1.4*np.exp(-t*14)))/SR)*np.exp(-t*2.6)+.3*filt(rng.standard_normal(len(t)),1500,9000)*np.exp(-t*12))
def zap(st=0): r=2**(st/12); return glide(1900*r,260*r,.20,.001,.07,(1,.45,.3,.2))
def growl(d=1.6,f=41): t=tt(d); m=1+.5*np.sin(2*np.pi*23*t)+.3*np.sin(2*np.pi*31.7*t); x=drive(sum(np.sin(2*np.pi*f*h*t*(1-.10*t/d))/h**.7 for h in range(1,16))*m,1.4); return unit(filt(x,35,900)*np.sin(np.pi*np.minimum(1,t/d))**.7+.35*filt(rng.standard_normal(len(t)),60,500)*np.sin(np.pi*t/d))
def heart(g=1): return pad(boom(46,.5,.05),np.pad(boom(40,.5,.05)*.7,(int(.24*SR),0)))
def engine(d,f0=70,f1=70): t=tt(d); u=t/d; f=f0*(f1/f0)**u; ph=2*np.pi*np.cumsum(f)/SR; return unit(filt(rng.standard_normal(len(t)),90,2600)*.8+drive(sum(np.sin(ph*h)/h for h in range(1,9)),1.5)*.7)
def sheets(d,seed=0,lo=200): x=filt(load([389438,389440][seed%2]),lo,8000); n=int(d*SR); return unit(np.resize(np.roll(x,-seed*SR//3),n))
def shimmer(d,root=587.33,n=26,seed=1,up=True):
    r=np.random.default_rng(seed); o=np.zeros(int((d+2)*SR)); sc=[0,2,4,7,9,12,14,16,19,21,24]
    for i in range(n): u=i/n; q=bell(root*2**(sc[int((u if up else 1-u)*8+r.integers(0,3))%11]/12),1.6)*(.4+.6*u if up else 1); k=int(u*d*SR); o[k:k+len(q)]+=q[:len(o)-k]
    return unit(o)
