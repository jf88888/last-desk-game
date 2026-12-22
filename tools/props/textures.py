"""Small textures for the desk and the arena, and the noon sky -> assets/*.webp    uv run --with pillow --with numpy python tools/props/textures.py"""
import os,numpy as np; from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); A=os.path.join(os.path.dirname(os.path.dirname(H)),'assets')
def small(src,out,n,q): Image.open(f'{H}/{src}').convert('RGB').resize((n,n),Image.LANCZOS).save(f'{A}/{out}.webp',quality=q,method=6); print(out,os.path.getsize(f'{A}/{out}.webp')//1000,'KB')
for d,o in(('oak_veneer_01','oak'),('aerial_sand','sand'),('sandstone_blocks_05','stone')): small(d+'/Diffuse.jpg',o+'_c',1024,76); small(d+'/nor_gl.jpg',o+'_n',1024,74)
