"""Every sound of the samurai level -> assets/audio/*.mp3 + tools/audio/sfx_report.txt. Run from the project folder:
   uv run --with numpy --with scipy python tools/audio/build_sfx.py"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from synth_from_film import *
from concurrent.futures import ThreadPoolExecutor
OUT='assets/audio/'; J=[]; lines=[]
def out(name,x,peak=.9,br='80k'):
    x=np.asarray(x,float); x=x/(abs(x).max()+1e-9)*peak; J.append((name,x.astype(np.float32),br)); m=x if x.ndim==1 else x.mean(1); X=np.abs(np.fft.rfft(m))**2; f=np.fft.rfftfreq(len(m),1/SR); lines.append('%-12s %.2f s  rms %.1f dB  centre %5.0f Hz  first sound at %.0f ms'%(name,len(m)/SR,20*np.log10(np.sqrt((m**2).mean())+1e-9),(X*f).sum()/X.sum(),1000*np.argmax(abs(m)>.1*peak)/SR))
def tail(x,d=.25): return fade(x,.0005,min(d,len(x)/SR*.5))
def noisehit(d,lo,hi,k): return filt(noise(d,lo,hi)*np.exp(-tt(d)/k),0,0)
sheet_=lambda s,d,sd: sheets(d,sd,200)*np.minimum(1,tt(d)/.01)*np.exp(-tt(d)/s)
# Aide's sword
out('draw',pad(draw(.62)*.8,np.pad(ring(0,1.8)*.55,(int(.52*SR),0))))
for i,(d,h) in enumerate(((.34,8500),(.30,9500),(.42,7200))): out('cut%d'%(i+1),tail(pad(whoosh(d,800,h,.36),.18*np.pad(ring(5+i,d*.8),(int(.05*SR),0)))),.7)
for i in range(3): out('hit%d'%(i+1),tail(pad(sheet_(.16,.55,i+1)*.9,noisehit(.12,1200,9000,.02)*.7,thump(150-15*i,.22)*.8,np.pad(flick(i-1),(int(.03*SR),0))*.35)))
out('bigcut',tail(pad(slashS(.55),np.pad(ring(7,2.0)*.4,(int(.14*SR),0)),np.pad(boom(66,1.2,.5)*.8,(int(.12*SR),0)),np.pad(sheet_(.5,1.4,5)*.7,(int(.14*SR),0))),.5),.95)
for i in range(2): out('perfect%d'%(i+1),tail(pad(ring(2+i*3,2.4),clang(4+i)*.55,bell(1174.7*(1+.122*i),1.6)*.35),.6),.92)
for i in range(2): out('guard%d'%(i+1),tail(clang(-6-3*i),.4),.85)
out('sheathe',pad(draw(.5)[::-1]*.5,np.pad(rec(484967,.24,.12,-2,500)*.9,(int(.46*SR),0)),np.pad(ring(-2,1.0)*.18,(int(.47*SR),0))),.7)
# Aide's body
for i in range(6): out('step%d'%(i+1),tail(pad(rec(404799,[.30,1.03,1.75,2.53,3.38,4.25][i],.22,3+i%3,90,5200)*.75,noisehit(.16,400,6500,.04)*.5),.05),.6)
for i in range(2): out('dodge%d'%(i+1),tail(pad(whoosh(.42,300,4200-500*i,.35),flap(i,-2)*.6)),.7)
out('land',tail(pad(land(1),noisehit(.28,400,6000,.06)*.7)),.8)
out('hurt',tail(pad(sheet_(.22,.7,3),thump(95,.3)*1.1,boom(70,.8,.6)*.6),.2))
out('fall',tail(pad(thump(80,.35),noisehit(.4,250,5000,.09)*.8,np.pad(sheet_(.25,.7,2)*.6,(int(.02*SR),0)))),.8)
out('hum',voice(700,1250,.34),.4); out('oof',voice(900,480,.30),.45)
# the Backlog
for i in range(2): out('swing%d'%(i+1),tail(whoosh(.85-.1*i,80,3000,.62)),.9)
for i in range(2): out('ground%d'%(i+1),tail(pad(boom(38+4*i,2.2,1),explo(1.4,42)*.55,noisehit(.6,250,6000,.13)*.5,clang(-5)*.18),.8),.95)
for i in range(3): out('gstep%d'%(i+1),tail(pad(boom(40+3*i,1.1,.7),sheet_(.18,.6,i)*.18),.4),.8)
out('growl1',growl(1.3,44),.8); out('growl2',growl(1.6,38),.8)
rr=growl(2.3,33); out('roar',tail(pad(rr,sheets(2.3,4,250)*np.sin(np.pi*tt(2.3)/2.3)**.6*.45,np.pad(boom(40,1.8,.8)*.6,(int(.25*SR),0))),.6),.95)
out('raise',tail(pad(whoosh(.95,90,1700,.8)*.7,sheets(.95,2,300)*np.linspace(.1,.4,int(.95*SR)))),.7)
out('glint',tail(pad(bell(2349.3,.9),bell(3520,.7)*.6,ring(9,.8)*.25),.3),.7)
out('warn',tail(pad(taiko(58,1.0),np.pad(taiko(58,1.0)*.9,(int(.17*SR),0))),.3),.85)
out('crumble',tail(pad(sheets(3.4,8,200)*np.sin(np.pi*np.minimum(1,tt(3.4)/3.4))**.7,growl(1.8,34)*.5,np.pad(boom(44,2.0,.6)*.5,(int(.1*SR),0))),1),.9)
out('stagger',tail(pad(growl(.9,52)*.8,sheet_(.4,1.1,6)*.7,boom(48,1.2,.6)*.6),.3),.9)
out('suck',suck(.66),.8); out('heart',heart(),.9); out('taiko',taiko(62,1.6),.9)
out('smile',pad(*[np.pad(bell(f,1.6),(int(k*.09*SR),0)) for k,f in enumerate((587.3,880,1174.7))]),.5); out('click',pad(wood(520),flick(2)*.3),.4); out('hover',flick(5),.16)
# weather. A loop is made by fading its own beginning in over its end
def loop(x,d,cf=1.2): n=int(d*SR); c=int(cf*SR); y=x[:n+c].copy(); w=np.linspace(0,1,c); y[:c]=y[:c]*np.sqrt(w)+y[n:n+c]*np.sqrt(1-w); return y[:n]
def wide(x,d): a=loop(x,d); return np.stack([a,np.roll(a,len(a)//3)],1)
r1=unit(load(23234)); r2=unit(load(467326)); out('rain',wide(r1[SR:],11)*.8+wide(r2[SR:],11)*.5,.7,'128k'); wn=np.resize(wind,int(14*SR)); out('wind',wide(filt(wn,60,900),6),.6)
def thunder(i,a,d,lo=30): x=rec(i,a,d,0,lo,0,.01,1.2); return x
ths=[]
for i in (469612,672776,585077):
    x=load(i); e=np.abs(x); k=int(np.argmax(np.convolve(e,np.ones(2400)/2400,'same'))); a=max(0,k/SR-.35); ths.append((i,a))
for n,(i,a) in enumerate(ths): out('thunder%d'%(n+1),thunder(i,a,min(5.0,len(load(i))/SR-a)),.9)
# ---------- music: take 13 (the film's), then take 11 for the last phase, each with a loop point found by comparing the sound before and after the jump
def music(name,f,lo,hi,smin,smax,Lmin,Lmax,start=0,rms=-17):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','tools/audio/song/'+f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float); m=x.mean(1); h=480; W=2048
    fr=np.lib.stride_tricks.sliding_window_view(np.pad(m,(0,W)),W)[::h]*np.hanning(W); M=np.log1p(30*np.abs(np.fft.rfft(fr))[:,:400]); M=M-M.mean(0); M/=np.linalg.norm(M,axis=1,keepdims=True)+1e-6; w=int(1.0*SR/h); best=(-9,)
    end=min(len(M)-w,int(hi*SR/h))
    for s in range(int(smin*SR/h),int(smax*SR/h)):
        for e in range(s+int(Lmin*SR/h),min(end,s+int(Lmax*SR/h))):
            if (e-s)%1: continue
            v=(M[s:s+w:4]*M[e:e+w:4]).sum(1).mean()+.02*((e-s)*h/SR)/Lmax
            if v>best[0]: best=(v,s,e)
    v,s,e=best; s*=h; e*=h; r=max(range(-h,h+1,8),key=lambda d:float((m[s:s+SR//2]*m[e+d:e+d+SR//2]).sum())); e+=r; c=int(.06*SR); y=x[:e].copy(); q=np.linspace(0,1,c)[:,None]; y[e-c:e]=y[e-c:e]*np.cos(q*np.pi/2)+x[s-c:s]*np.sin(q*np.pi/2)
    y=y*10**(rms/20)/np.sqrt((y[s:e]**2).mean()); y=np.tanh(y*1.05)/1.05; cut=int(start*SR); J.append((name,y[cut:].astype(np.float32),'160k')); lines.append('%-12s loop %.3f to %.3f s, likeness %.2f (1 = the same)'%(name,s/SR-start,e/SR-start,v)); return dict(loopStart=s/SR-start,loopEnd=e/SR-start)
with ThreadPoolExecutor(2) as ex:
    a=ex.submit(music,'duel','B-samurai-13.flac',0,31.4,6.0,10.0,16,25,1.85); b=ex.submit(music,'fury','B-samurai-11.flac',0,31.4,2.0,14.0,12,26,0); loops=dict(duel=a.result(),fury=b.result())
x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss','5.5','-t','17','-i','tools/audio/song/E-sunrise-11.flac','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float); n=len(x); e=np.ones(n); e[:SR//2]=np.linspace(0,1,SR//2); e[-4*SR:]=np.linspace(1,0,4*SR)**1.5; J.append(('dawn',(unit(x)*e[:,None]*.7).astype(np.float32),'128k'))
json.dump(loops,open(OUT+'loops.json','w'))
def enc(j): n,x,b=j; subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac',str(1 if x.ndim==1 else 2),'-i','-','-ar','44100','-c:a','libmp3lame','-b:a',b,OUT+n+'.mp3'],input=x.tobytes(),check=True)
with ThreadPoolExecutor(12) as ex: list(ex.map(enc,J))
open('tools/audio/sfx_report.txt','w').write('\n'.join(lines)); print('\n'.join(lines)); print(len(J),'files',sum(os.path.getsize(OUT+f) for f in os.listdir(OUT))/1e6,'MB')
