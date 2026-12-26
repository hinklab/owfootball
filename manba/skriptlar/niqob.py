# Qolgan to'qqiz futbolchi uchun umumiy niqoblar: ranglar o'yinda beriladi, teksturada faqat joyi va soyasi turadi
#   kn.png: R naqsh (butsida taglik, bilakda bog'lam), G zar rang (panel, yoqa, chiziq, butsi bog'ichi), B soya: ildiz(soya / 2.2)
#   hn.png: R soch, G soqol joyi, B qosh
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src_=open('forma.py',encoding='utf-8').read(); a,b=src_.index("# ---- butsi:"),src_.index('def matn(')
# forma.py chizgan bo'laklarning og'irligi yig'iladi; raqam, ism, gerb va kapitan bog'ichi tushib qoladi (ular o'yinda alohida bosiladi)
ns={'__name__':'niqob'}; import sys; sys.argv=['forma.py','od/_n.png']
bosh_=src_[:src_.index('col=np.zeros')]; exec(bosh_,ns); S=ns['S']; C=ns['C']; ss=ns['ss']
W={'q':np.zeros((S,S),np.float32),'z':np.zeros((S,S),np.float32)}; ns['soya']=np.ones((S,S),np.float32)
tur={id(C['naqsh']):'q',id(C['zar']):'z',id(C['yol']):'z',id(C['teal']):'z'}
def mix(c,k):
    k=np.clip(k,0,1).astype(np.float32); t=tur.get(id(c))
    if t is None and c.max()>.0:
        for n,m in(('shorts',1.25),('sock',1.35)):
            if np.allclose(c,C[n]*m): ns['soya']*=1+(m**2.2-1)*k; return
    for n in W: W[n]*=1-k
    if t: W[t]+=k
class Kol: # col*=... qatorlari: soyaga o'tadi
    def __imul__(s,v): ns['soya'][...]=ns['soya']*np.clip(v[...,0],0,1)**2.2; return s
ns['mix']=mix; ns['col']=Kol(); body_=src_[src_.index('ax=np.abs(X)'):a]
out=[]
for ln in body_.split('\n'):
    if ln.startswith(('bosma(','fr=torso','# kapitan','b=(I==2)','sd=(')): continue
    if ln.startswith('fs=shortr'): continue
    if ' bosma(' in ln or ' rasm(' in ln: ln=';'.join(p for p in ln.split(';') if 'bosma(' not in p and 'rasm(' not in p and 'para(' not in p)
    out.append(ln)
exec('\n'.join(out),ns)
g=lambda n:ns[n]; cloth,boot,sole,arm,leg=g('cloth'),g('boot'),g('sole'),g('arm'),g('leg'); X,Y,F,NX,I=g('X'),g('Y'),g('F'),g('NX'),g('I'); aa=g('aa'); lin=g('lin')
soya=np.clip(g('sh'),.5,1.6)**1.6*ns['soya']; R,G=W['q'],W['z']
# butsi: src yorug'ligi soya bo'ladi (forma.py dagi formulalar)
i0=src_.index("L=src@"); i1=src_.index('out=srg('); exec(src_[i0:i1],ns); L=ns['L']; chok=boot&(L<.30)&(Y<.06); z=(nd.gaussian_filter(chok.astype(np.float32),1)>.35).astype(np.float32); sb=np.clip(L/.82,0,1.15)**1.9; sb=np.where(z>0,.9,sb)
for i in(0,1):
    l=F-(Y-.02)*.62-.030-.024*i; m=boot*aa(.0068-np.abs(l),.0007)*aa(Y-.030,.0007)*aa(.074-Y,.0007)*(NX*np.sign(X)>.18); z=np.maximum(z,m); sb=sb*(1-m)+np.clip(L/.8,.55,1.1)*m
R=np.where(boot,0,np.where(sole,1,R)); G=np.where(boot,z,np.where(sole,0,G)); soya=np.where(boot,sb,np.where(sole,np.clip(L/.8,0,1.1)**1.6,soya))
# teri: bilakdagi bog'lam joyi (boshqalarda shu joy o'ng qo'lnikidan olinadi)
E=np.array([-.416,1.230,-.019]); H=np.array([-.588,1.046,.081]); d=H-E; Lf=np.linalg.norm(d); d/=Lf; tf=(X-E[0])*d[0]+(Y-E[1])*d[1]+(F-E[2])*d[2]; tp=(I==7)&(tf>Lf*.78)&(tf<Lf*.975)
sk=arm|leg; R=np.where(sk,tp,R); G=np.where(sk,0,G); soya=np.where(sk,1.,soya)
out=np.stack([np.clip(R,0,1),np.clip(G,0,1),np.sqrt(np.clip(soya/2.2,0,1))],-1); ok=I>=0; j=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); out=out[j[0],j[1]]
Image.fromarray((out*255+.5).astype(np.uint8)).save('od/kn.png')
s=g('src'); f=s[:,::-1]; print('ikki qo\'l teksturasi farqi',np.abs(s-f)[arm].mean().round(4),'orol',np.unique(I[:,::-1][I==7],return_counts=True))
# ---- bosh ----
Z=np.load('od/pish_head.npz'); O,I=Z['O'],Z['I']; a=np.asarray(Image.open('od/head_color.png').convert('RGB')).astype(np.float32)/255; L=a@np.array([.3,.59,.11],np.float32); x,y,f=np.abs(O[...,0]),O[...,1],-O[...,2]; teri=I==0
soch=np.load('od/soch.npy')
g_=nd.gaussian_filter(L,14); q=teri&(x<.060)&(x>.010)&(y>1.688)&(y<1.722)&(f>.06); qosh=q*np.clip((g_-L-.012)/.09,0,1)
# soqol: chakkadan jag' bo'ylab og'iz atrofiga; lab va lab osti ochiq
ust=np.interp(f,[.00,.02,.035,.05,.08,.105,.14],[1.670,1.660,1.636,1.622,1.610,1.630,1.637]); yon=ss(-.009,.007,ust-y)*ss(.010,.028,f)
quyi=np.interp(f,[.0,.03,.06,.085,.11],[1.622,1.604,1.588,1.573,1.566]); ost=ss(-.006,.007,y-quyi); lab=(1-ss(.62,1.12,np.hypot(x/.0265,(y-1.6125)/.0095)))
mo=ss(.036,.028,x)*ss(1.6390,1.6325,y)*ss(1.617,1.622,y)*(f>.08)
yon=yon*(1-ss(.0655,.0705,x)*ss(.045,.030,f)); yon=yon*(.42+.58*np.maximum(ss(1.618,1.588,y),ss(.040,.026,x)*(f>.08))); sq=teri*np.maximum(yon*ost,mo*.9)*(1-lab)*(1-ss(.35,.8,soch)); sq=nd.gaussian_filter(sq.astype(np.float32),6)
out=np.stack([soch,np.clip(sq,0,1),np.clip(qosh,0,1)],-1); ok=I>=0; j=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); out=out[j[0],j[1]]
Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)).save('od/hn.png')
yz=teri&(y>1.60)&(y<1.70)&(f>.05)&(L>.4); print('yuz terisining o\'rtacha rangi (chiziqli)',lin(a[yz]).mean(0).round(3),'qo\'l',lin(ns['src'][arm]).mean(0).round(3))
