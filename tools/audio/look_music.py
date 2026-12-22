import subprocess,numpy as np,sys,glob,os
SR=22050
for f in sys.argv[1:]:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32); h=256; W=1024
    fr=np.lib.stride_tricks.sliding_window_view(x,W)[::h]*np.hanning(W); M=np.log1p(20*np.abs(np.fft.rfft(fr))); on=np.maximum(0,np.diff(M,axis=0)).mean(1); on-=on.mean(); fps=SR/h
    a=np.correlate(on,on,'full')[len(on)-1:]; lags=np.arange(len(a))/fps; ok=(lags>.3)&(lags<1.1); best=sorted(zip(a[ok]/a[0],lags[ok]),reverse=True)[:4]
    rms=[20*np.log10(np.sqrt((x[int(s*SR):int((s+1)*SR)]**2).mean())+1e-6) for s in range(int(len(x)/SR))]
    print(os.path.basename(f),'beat candidates',[(round(l,3),round(60/l,1),round(v,2)) for v,l in best]); print('  dB/s',' '.join('%d'%r for r in rms))
