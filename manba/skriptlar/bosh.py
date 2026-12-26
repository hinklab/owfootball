# Bosh teksturasi: ko'zi jigarrang, sochi va qoshi to'qroq (namuna varag'idagidek); butsi yorliqlari normaldan ham o'chiriladi
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S=2048; Z=np.load('od/pish_head.npz'); O,I=Z['O'],Z['I']; a=np.asarray(Image.open('od/head_color.png').convert('RGB')).astype(np.float32)/255
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); L=a@np.array([.3,.59,.11],np.float32); VV,UU=np.mgrid[0:S,0:S]+.5
# ko'z rangi: yorug'lik saqlanadi, tusi jigarrangga o'tadi
r=np.hypot(UU-539,VV-1910)/35; k=(1-ss(.94,1.06,r))*(1-ss(.62,.8,L)*0); q=np.clip(L*1.0,0,1)[...,None]*np.array([1.02,.62,.36],np.float32); b=a*(1-k[...,None])+q*k[...,None]
# ko'z oqi: bir oz to'qroq va iliq, yuqorisida qovoq soyasi
w=((I==7)|(I==10))&(r>1); sh=.80-.24*ss(1865,1800,VV)*0-.18*ss(-.1,-1.6,(VV-1910)/35); b=np.where(w[...,None],b*sh[...,None]*np.array([1,.965,.93],np.float32),b)
# soch: teridan ajratib to'qlashtirish
f=I==0; rb=(a[...,0]-a[...,2])/(L+.05); s=f*ss(.50,.34,nd.gaussian_filter(L,3))*ss(1.655,1.70,O[...,1]+.10*ss(-.02,.06,O[...,2])+.0); yuz=(np.abs(O[...,0])<.062)&(O[...,2]<-.075)&(O[...,1]<1.735); s=np.where(yuz,0,s)
b=b*(1-s[...,None])+b*np.array([.74,.66,.60],np.float32)*s[...,None]
# qosh
g=nd.gaussian_filter(L,14); q=f&(np.abs(O[...,0])<.060)&(np.abs(O[...,0])>.010)&(O[...,1]>1.688)&(O[...,1]<1.722)&(O[...,2]<-.06); k=q*np.clip((g-L-.012)/.09,0,1); b=b*(1-(.55*k)[...,None])
ok=I>=0; j=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); b=b[j[0],j[1]]
Image.fromarray((np.clip(b,0,1)*255+.5).astype(np.uint8)).save('od/bosh.png'); np.save('od/soch.npy',s.astype(np.float32))
n=np.asarray(Image.open('od/body_normal.png').convert('RGB')).copy()
for x0,y0,x1,y1 in((502,1866,541,1920),(688,1866,729,1920),(496,1753,530,1779),(592,1938,645,1962)):
    for p,q in((x0,x1),(S-x1,S-x0)): n[y0-3:y1+3,p-3:q+3]=(128,128,255)
Image.fromarray(n).save('od/tana_n.png'); print('bosh tayyor')
