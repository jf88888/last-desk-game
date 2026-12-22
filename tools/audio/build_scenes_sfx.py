"""Sounds and music of the desk, the arena, space and the last blow -> assets/audio/*.mp3, loops.json. Run from the project folder:
   uv run --with numpy --with scipy python tools/audio/build_scenes_sfx.py"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from synth_from_film import *
from concurrent.futures import ThreadPoolExecutor
OUT='assets/audio/'; J=[]; lines=[]
def out(name,x,peak=.9,br='80k'):
    x=np.asarray(x,float); x=x/(abs(x).max()+1e-9)*peak; J.append((name,x.astype(np.float32),br)); m=x if x.ndim==1 else x.mean(1); lines.append('%-12s %.2f s  rms %.1f dB  first sound at %.0f ms'%(name,len(m)/SR,20*np.log10(np.sqrt((m**2).mean())+1e-9),1000*np.argmax(abs(m)>.1*peak)/SR))
def tail(x,d=.25): return fade(x,.0005,min(d,len(x)/SR*.5))
def nh(d,lo,hi,k): return filt(noise(d,lo,hi)*np.exp(-tt(d)/k),0,0)
def at(x,s): return np.pad(x,(int(s*SR),0))
def loop(x,d,cf=1.0): n=int(d*SR); c=int(cf*SR); y=x[:n+c].copy(); w=np.linspace(0,1,c); y[:c]=y[:c]*np.sqrt(w)+y[n:n+c]*np.sqrt(1-w); return y[:n]
def wide(x,d): a=loop(x,d); return np.stack([a,np.roll(a,len(a)//3)],1)
paper=lambda st,k: rec([484967,484968,484909][k%3],[.24,.34,.50][k%3],.14,st,250)
# the desk
out('tick',rec(403001,0,.12,-2),.5); out('tock',rec(403001,1.0,.12,-3),.5)
bz=np.sin(2*np.pi*172*tt(.26))*(1+.6*np.sin(2*np.pi*344*tt(.26)))*np.sin(np.pi*tt(.26)/.26)**.4
for i in range(2): out('ping%d'%(i+1),tail(pad(filt(bz,120,2400)*.55,bell(1244.5*2**(-i/12),.9)*.8,at(bell(1661*2**(-i/12),.8)*.5,.09)),.3),.7)
for i,f in enumerate((587.3,659.3,740,880,987.8)): out('file%d'%(i+1),tail(pad(paper(i-2,i)*.8,at(bell(f,1.0)*.45,.03)),.3),.6)
out('jump',tail(pad(whoosh(.34,260,3000,.3)*.8,flap(1,2)*.5,voice(620,980,.16)*.22)),.6); out('gust',tail(pad(whoosh(1.5,120,3800,.62),sheets(1.5,3,300)*np.sin(np.pi*tt(1.5)/1.5)**1.5*.6),.4),.8)
out('storm',wide(unit(np.resize(sheets(9,2,180),int(9*SR)))*.8+unit(filt(np.resize(wind,int(9*SR)),50,700))*.7,7),.6)
out('pencil',tail(pad(wood(760)*.7,at(whoosh(.3,900,7000,.35)*.6,.05),at(bell(1174.7,1.5)*.4,.10),at(bell(1760,1.3)*.25,.16)),.4),.7); out('gasp',voice(1100,1500,.20),.45)
# the arena
for k in range(3): out('shield%d'%(k+1),tail(pad(shieldhit(k),nh(.6,200,3500,.18)*.25),.6),.95)
for i in range(3): out('thock%d'%(i+1),tail(pad(thump(230-30*i,.14),wood(300+60*i)*.4,paper(-3,i)*.5)),.8)
out('rise',tail(pad(whoosh(.24,200,3000,.8)*.8,nh(.35,300,5000,.09)*.6)),.7); out('volley',tail(pad(whoosh(1.3,180,5200,.78),sheets(1.3,1,400)*np.linspace(.1,.8,int(1.3*SR))**2),.25),.8)
out('hail',tail(sum(np.pad(pad(paper(-3+(k%5),k)*.8,thump(260+60*rng.random(),.10)*.6),(int(k*.022*SR),0),)[:int(.95*SR)] if False else np.pad(pad(paper(-3+(k%5),k)*.8,thump(260+60*rng.random(),.10)*.6),(int(k*.022*SR),int(1.0*SR)))[:int(1.0*SR)] for k in range(26)),.25),.85)
out('strike',tail(pad(whoosh(.5,700,8000,.28)*.8,at(boom(58,1.6,.6),.10),at(sheets(1.6,5,250)*np.exp(-tt(1.6)/.45)*.9,.11),at(bell(587.3,1.6)*.2,.12)),.5),.95)
# space
for i in range(3): out('zap%d'%(i+1),tail(pad(zap([0,3,-2][i])*.8,flick(3+i)*.35)),.5)
for i in range(3): out('pop%d'%(i+1),tail(pad(explo(.9,56-5*i)*.8,sheets(.9,i,300)*np.exp(-tt(.9)/.22)*.8,at(bell([880,987.8,1174.7][i],.8)*.25,.02)),.3),.85)
out('engine',wide(engine(5.2,72,72),4),.5); out('knock',tail(pad(boom(48,1.2,.8),nh(.5,150,2600,.10),thump(100,.3)),.4),.95); out('roll',tail(whoosh(.55,220,5200,.45)),.7); out('swell',tail(pad(riser(3.4,45,1500),at(boom(34,2.0,.6)*.5,.0)),.1),.9)
out('hole',wide(unit(filt(rng.standard_normal(SR*8),26,170))+unit(np.resize(sheets(8,2,300),SR*8))*.35,6),.7)
# the last blow and the morning
out('freeze',tail(pad(suck(.9),at(boom(40,2.4,.3)*.8,.86),at(metal([(293.7,1),(440,.7),(587.3,.6)],3.0,2.2,.02)*.25,.88)),1.0),.9); out('askpop',tail(pad(pop(440)*.6,at(bell(880,1.8)*.4,.02)),.5),.45)
out('approve',tail(pad(rec(194795,0,.16,1)*.9,thump(200,.14)*.5,at(bell(1174.7,2.4)*.5,.03),at(bell(1760,2.2)*.3,.05),at(shimmer(1.6,587.3,20,5)*.5,.12),at(metal([(293.7,1),(440,.7),(587.3,.7),(880,.5)],3.6,2.6,.02)*.35,.1)),.8),.85)
out('settle',tail(pad(sheets(4.4,3,600)*np.sin(np.pi*np.minimum(1,tt(4.4)/4.4))**.8*.6,*[np.pad(paper((k*5)%6-3,k)*.35,(int((1.2+3.0*(k/40)**.9)*SR),0)) for k in range(40)],*[np.pad(bell([587.3,659.3,740,880,987.8,1174.7,1318.5][(k*4)%7],1.6)*.12,(int((.3+k*.25)*SR),0)) for k in range(15)]),1.0),.8,'112k')
b1,b2=birds(9.5,3),birds(9.5,2); out('birds',np.stack([loop(b1,8),loop(b2,8)],1),.5,'96k'); out('stretch',pad(glide(430,1050,.62,.08,None,(1,.3,.12),.012,1.4),at(glide(1050,520,.45,.03,None,(1,.3,.12),.01)*.9,1.0)),.35); out('hello',pad(voice(880,1320,.14),at(voice(1320,1050,.18),.17)),.45); out('phew',voice(700,480,.45),.4)
def read(f,a=0,d=99): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(d),'-i','tools/audio/song/'+f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
def music(name,f,smin,smax,Lmin,Lmax,start,hi,rms=-17):
    """best loop: the second after the jump sounds like the second after the end"""
    x=read(f); m=x.mean(1); h=480; W=2048; fr=np.lib.stride_tricks.sliding_window_view(np.pad(m,(0,W)),W)[::h]*np.hanning(W); M=np.log1p(30*np.abs(np.fft.rfft(fr))[:,:400]); M=(M-M.mean(0)).astype(np.float32); M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-6; w=int(1.0*SR/h); G=M@M.T; n=min(len(M),int(hi*SR/h)); best=(-9,)
    for L in range(int(Lmin*SR/h),int(Lmax*SR/h)):
        dg=np.diagonal(G,L); c=np.concatenate([[0],np.cumsum(dg)]); a,b=int(smin*SR/h),min(int(smax*SR/h),n-w-L)
        if b<=a: continue
        v=(c[a+w:b+w]-c[a:b])/w+.02*L/(Lmax*SR/h); k=int(v.argmax())
        if v[k]>best[0]: best=(float(v[k]),a+k,a+k+L)
    v,s,e=best; s*=h; e*=h; r=max(range(-h,h+1,8),key=lambda d:float((m[s:s+SR//2]*m[e+d:e+d+SR//2]).sum())); e+=r; c=int(.06*SR); y=x[:e].copy(); q=np.linspace(0,1,c)[:,None]; y[e-c:e]=y[e-c:e]*np.cos(q*np.pi/2)+x[s-c:s]*np.sin(q*np.pi/2)
    y=y*10**(rms/20)/np.sqrt((y[s:e]**2).mean()); y=np.tanh(y*1.05)/1.05; cut=int(start*SR); J.append((name,y[cut:].astype(np.float32),'128k')); lines.append('%-12s loop %.2f to %.2f s, likeness %.2f'%(name,s/SR-start,e/SR-start,v)); return name,dict(loopStart=s/SR-start,loopEnd=e/SR-start)
loops=json.load(open(OUT+'loops.json')); loops.update(dict([music('calm','A-dread-12.flac',7.5,12,4.5,9.5,7.0,17.6,-23),music('dread','A-dread-12.flac',18,22,7,12.5,17.4,31),music('noon','C-arena-11.flac',10.2,17,10,19.5,9.9,31),music('orbit','D-space-12.flac',13.2,16.5,8,9.6,12.1,25)]))
x=read('v27-s2702.flac',48.6,13.2); n=len(x); e=np.ones(n); e[:SR//3]=np.linspace(0,1,SR//3); e[-2*SR:]=np.linspace(1,0,2*SR); J.append(('light',(x*e[:,None]/np.sqrt((x**2).mean())*.15).clip(-.98,.98).astype(np.float32),'128k'))
json.dump(loops,open(OUT+'loops.json','w'))
def enc(j): n,x,b=j; subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(1 if x.ndim==1 else 2),'-i','-','-ar','44100','-c:a','libmp3lame','-b:a',b,OUT+n+'.mp3'],input=x.tobytes(),check=True)
with ThreadPoolExecutor(12) as ex: list(ex.map(enc,J))
open('tools/audio/sfx_scenes_report.txt','w').write('\n'.join(lines)); print('\n'.join(lines)); print(len(J),'files; all sounds',round(sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))/1e6,2),'MB')
