"""The noon sky (Poly Haven, CC0) as a normal picture -> assets/sky_noon.webp      blender -b --factory-startup -P tools/props/sky.py"""
import bpy,os,numpy as np
H=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(os.path.dirname(os.path.dirname(H)),'assets','sky_noon.webp'); im=bpy.data.images.load(H+'/kloofendal_48d_partly_cloudy_puresky.hdr'); im.scale(2048,1024); a=np.empty(2048*1024*4,np.float32); im.pixels.foreach_get(a); x=a.reshape(1024,2048,4)[...,:3]
print('SKY middle',np.median(x),'top',x.max(),'sun at (up from bottom, across)',np.unravel_index(x.sum(2).argmax(),x.shape[:2]))
y=np.clip(x*.62,0,1); y=np.where(y<=.0031308,y*12.92,1.055*y**(1/2.4)-.055); a[:]=np.concatenate([y,np.ones((1024,2048,1))],2).ravel(); o=bpy.data.images.new('s',2048,1024); o.colorspace_settings.name='Non-Color'; o.pixels.foreach_set(a); o.filepath_raw=O; o.file_format='WEBP'; o.save(quality=82); print('SKY KB',os.path.getsize(O)//1000)
