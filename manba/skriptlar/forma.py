# Namuna varag'idagi forma: 3D joyi bo'yicha teksturaga chiziladi
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
S=2048; Z=np.load('od/pish_body.npz'); O,N,I=Z['O'],Z['N'],Z['I']; X,Y,F=O[...,0],O[...,1],-O[...,2]; NF=-N[...,2]; NX=N[...,0]; NY=N[...,1]
src=np.asarray(Image.open('od/body_color.png').convert('RGB')).astype(np.float32)/255; nm=np.asarray(Image.open('od/body_normal.png').convert('RGB')).astype(np.float32)/255*2-1
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); srg=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-9)**(1/2.4)-.055)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1)); W=.0012; aa=lambda d,w=W:ss(-w,w,d)
C=dict(shirt='#12294f',naqsh='#1f5178',zar='#f4b400',shorts='#13264c',yol='#f4b400',sock='#13264c',koyu='#0f2042',boot='#2b4a6c',teal='#00a38c'); C={k:hx(v) for k,v in C.items()}
isl=lambda *a:np.isin(I,a)
torso,sleeve,shortr,sock,arm,leg,boot,sole=isl(0),isl(1,2,3,4),isl(5,6,11,14),isl(9,12),isl(7,8),isl(10,13),isl(15,26,22,23,24,25,33,34,35,36,17,18,19,20,21,28,29,30,31,32),isl(16,27)
cloth=torso|sleeve|shortr|sock
# matoning burmasi: normal xaritadan balandlik, undan soya
def fold(nm,m):
    gx=np.where(m,-nm[...,0]/np.maximum(nm[...,2],.25),0); gy=np.where(m,-nm[...,1]/np.maximum(nm[...,2],.25),0)*SGN
    gx,gy=np.clip(gx,-2,2),np.clip(gy,-2,2); fx=np.fft.fftfreq(S)[None]*2*np.pi; fy=np.fft.fftfreq(S)[:,None]*2*np.pi; d=fx**2+fy**2; d[0,0]=1
    h=np.real(np.fft.ifft2((-1j*fx*np.fft.fft2(gx)-1j*fy*np.fft.fft2(gy))/d)); return h
SGN=float(sys.argv[2]) if len(sys.argv)>2 else -1.
h=fold(nm,cloth)
def hp(h,m,s):
    w=nd.gaussian_filter(m.astype(np.float32),s)+1e-4; return h-nd.gaussian_filter(np.where(m,h,0),s)/w
sh=np.ones((S,S),np.float32)
for m,k in [(torso,1.),(sleeve,1.),(shortr,1.),(sock,.8)]:
    a=hp(h,m,22); b=hp(h,m,7); sa=np.std(a[m])+1e-6; sb=np.std(b[m])+1e-6; sh=np.where(m,1+k*(.20*np.tanh(a/sa/1.3)+.10*np.tanh(b/sb/1.4)),sh)
col=np.zeros((S,S,3),np.float32)+C['koyu']
def mix(c,k): 
    global col; k=np.clip(k,0,1)[...,None]; col=col*(1-k)+c*k
ax=np.abs(X); back=NF<0
# ---- futbolka ----
def tone(P,A,w):
    a=np.mod((P-A*.95)*3.7+.12,1); b=np.mod((P+A*.62)*2.6+.42,1); t=.10+.62*a*a*ss(0,w*3.7+.004,1-a)*(b>.35)+.30*b*ss(0,w*2.6+.004,1-b)+.22*ss(1.18,.95,P); t+=.10*np.sin((P+A*.6)*1300); return t
AN=np.arctan2(X,F+.0)  # tana atrofidagi burchak
q=torso|sleeve; t=np.where(q,tone(Y-.06,ax,W),0); t=np.where(sleeve,.25+.10*np.sin((Y*.7+ax*.7)*1300),t); mix(C['shirt'],q); mix(C['naqsh'],q*np.clip(t,0,1))
# yon sariq panel: etakda keng, qo'ltiqqa torayadi; yon chiziqdan masofa bilan
sid=np.abs(np.abs(np.arctan2(X,F+.015))-np.pi/2); xe=.62-.60*np.clip((Y-.96)/.30,0,1)**.8; mix(C['zar'],torso*aa((xe-sid)*.12)*(Y<1.275))
# yelka: yoqadan yengga tushadigan sariq bo'lak
el=Y+.38*(ax-.07)-1.488; mix(C['zar'],torso*aa(el)*aa(.215-ax))
# yoqa
VV,UU=np.mgrid[0:S,0:S]+.5; hole=np.hypot((UU-1023)/87,(VV-982)/82); hole=np.where(torso,hole,9); mix(C['zar'],aa((1-hole)*.05)); col*=(1-.42*aa(.0011-np.abs(hole-1.0)*.05)*torso)[...,None]
mix(C['teal'],torso*aa(.018-ax)*aa(Y-1.462)*back*aa((hole-1.03)*.05))
# yeng: qo'l o'qi bo'ylab masofa
SH=np.array([.21,1.428]); D=np.array([.416-.21,1.23-1.428]); D/=np.hypot(*D); ta=(ax-SH[0])*D[0]+(Y-SH[1])*D[1]
mix(C['zar'],sleeve*aa(ta-.172)); col*=(1-.30*(sleeve*aa(.0011-np.abs(ta-.1705))))[...,None]
def matn(s,h,cond=75,bold=700):
    f=ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf',h)
    try: f.set_variation_by_axes([bold,cond])
    except Exception as e: print('shrift',e)
    b=f.getbbox(s); im=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8)); ImageDraw.Draw(im).text((4-b[0],4-b[1]),s,fill=255,font=f); return np.asarray(im).astype(np.float32)/255
def bosma(im,u,v,x0,y0,hh,mask,c,sx=1.):
    # im: qoliplangan belgi; hh: balandligi (m)
    H,Wd=im.shape[:2]; px=(u-x0)/hh*H/sx+Wd/2; py=(y0-v)/hh*H+H/2; a=nd.map_coordinates(im,[py,px],order=1,cval=0)*mask; mix(c,a)
def gerb(a,b,n=512):
    k=n/100; im=Image.new('RGBA',(n,n),(0,0,0,0)); g=ImageDraw.Draw(im); R=lambda c:tuple(int(v*255) for v in c)+(255,)
    def q(s,c):
        p=[]; T=np.linspace(0,1,14)
        def qb(p0,p1,p2): 
            for t in T: p.append(((1-t)**2*p0[0]+2*t*(1-t)*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*t*(1-t)*p1[1]+t*t*p2[1]))
        qb((0,-50),(20,-40),(40,-40)); p.append((40,4)); qb((40,4),(38,34),(0,52)); qb((0,52),(-38,34),(-40,4)); p.append((-40,-40)); qb((-40,-40),(-20,-40),(0,-50)); g.polygon([(n/2+x*s*k*.94,n/2+y*s*k*.94) for x,y in p],fill=R(c))
    q(1,b); q(.93,a); q(.84,b)
    L=Image.new('L',(n,n)); 
    for x0 in(-30,-12,6,24): g.rectangle([n/2+(x0-1)*k*.94,n/2-10*k,n/2+(x0+8)*k*.94,n/2+28*k*(1-abs(x0+3)/90)],fill=R(a))
    g.rectangle([n/2-33*k,n/2-13*k,n/2+33*k,n/2-10*k],fill=R(a)); f=ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf',int(25*k)); f.set_variation_by_axes([700,85]); b0=f.getbbox('OW'); g.text((n/2-(b0[0]+b0[2])/2,n/2-25*k-(b0[1]+b0[3])/2),'OW',fill=R(a),font=f)
    for r,c in((17,b),(14.5,a)): g.ellipse([n/2-r*k*.94,n/2+(14-r)*k*.94,n/2+r*k*.94,n/2+(14+r)*k*.94],fill=R(c))
    for i in range(6):
        cx,cy=(0,14) if i==0 else (np.cos(-np.pi/2+i*2*np.pi/5)*12,14+np.sin(-np.pi/2+i*2*np.pi/5)*12); r=5.6 if i==0 else 4.4; g.polygon([(n/2+(cx+np.cos(-np.pi/2+j*2*np.pi/5+(np.pi if i else 0))*r)*k*.94,n/2+(cy+np.sin(-np.pi/2+j*2*np.pi/5+(np.pi if i else 0))*r)*k*.94) for j in range(5)],fill=R(b))
    return np.asarray(im).astype(np.float32)/255
def rasm(im,u,v,x0,y0,hh,mask):
    H=im.shape[0]; px=(u-x0)/hh*H+H/2; py=(y0-v)/hh*H+H/2; c=np.stack([nd.map_coordinates(im[...,i],[py,px],order=1,cval=0) for i in range(4)],-1); global col; a=(c[...,3]*mask)[...,None]; col=col*(1-a)+c[...,:3]/np.maximum(c[...,3:],1e-3)*a
para=lambda u,v,x0,y0,w,m,c:mix(c,m*aa(.27*w-np.abs(v-y0),.0008)*aa(.46*w-np.abs(u-x0-.6*(v-y0)),.0008))
fr=torso&(NF>.05); bk=torso&(NF<-.05); num=matn('10',420); GB=gerb(C['zar'],C['koyu']); GS=gerb(C['yol'],C['koyu'])
bosma(num,-X,Y,0,1.262,.112,fr,C['zar']); rasm(GB,-X,Y,.088,1.372,.082,fr); para(-X,Y,-.088,1.375,.034,fr,C['zar'])
bosma(num,X,Y,0,1.232,.205,bk,C['zar']); bosma(matn('SIZ',300,85),X,Y,0,1.388,.043,bk,C['zar'])
# kapitan bog'ichi (chap qo'l) 
b=(I==2)|(I==4); m=b*aa(ta-.098)*aa(.148-ta); mix(C['zar'],m); col*=(1-.35*(b*(aa(.0011-np.abs(ta-.0995))+aa(.0011-np.abs(ta-.1465)))))[...,None]
sd=(-(ax-SH[0])*D[1]+(Y-SH[1])*D[0]); osh=NX*np.sign(X)*-D[1]+NY*D[0]; bosma(matn('C',300,95),-F,-ta,.022,-.123,.034,(I==2)&(osh>.25),C['koyu'])
# ---- shorti ----
mix(C['shorts'],shortr); mix(C['shorts']*1.25,shortr*(.35+.35*np.sin(Y*1500))*.25)
ox=ax; st=np.abs(np.arctan2(ax-.095,F+.012)-np.pi/2); mix(C['yol'],shortr*(ax>.1)*aa((.24-st)*.10)*(Y>.55)); 
fs=shortr&(NF>.0); bosma(num,-X,Y,.118,.655,.082,fs&(X<0),C['yol']); rasm(GS,-X,Y,-.118,.665,.078,fs&(X>0))
col*=(1-.28*(shortr*aa(.0011-np.abs(Y-.589))))[...,None]
# ---- getra ----
mix(C['sock'],sock); mix(C['sock']*1.35,sock*(.5+.5*np.sin(np.arctan2(F,ax-.115)*70))*.18); col*=(1-.35*(sock*aa(.0014-np.abs(Y-.402))))[...,None]; para(ax,Y,.128,.315,.036,sock&(F>.01),C['yol'])
# ---- butsi: asl suratning yorug'ligi saqlanadi, rangi almashadi ----
L=src@np.array([.3,.59,.11],np.float32); bt=boot|sole
def yop(x0,y0,x1,y1,v=None):
    # to'rtburchak ichini atrofdagi rang bilan yopish (ikkala butsi uchun)
    for a,b in((x0,x1),(S-x1,S-x0)):
        r=L[y0-6:y1+6,a-6:b+6]; m=np.zeros(r.shape,bool); m[6:-6,6:-6]=True; w=nd.gaussian_filter((~m).astype(np.float32),9)+1e-4; f=nd.gaussian_filter(np.where(m,0,r),9)/w; L[y0-6:y1+6,a-6:b+6]=np.where(m,f if v is None else v,r); TOZA.append((a,y0,b,y1))
TOZA=[]; yop(502,1866,541,1920); yop(688,1866,729,1920); yop(496,1753,530,1779,.05); yop(592,1938,645,1962,.06)
out=srg(np.clip(lin(np.clip(col,0,1))*np.clip(sh,.5,1.6)[...,None]**1.6,0,1)); 
bc=lin(C['boot'])[None,None]*(np.clip(L/.82,0,1.15)[...,None]**1.9)*1.0; chok=boot&(L<.30)&(Y<.06); bc=np.where(nd.gaussian_filter(chok.astype(np.float32),1)[...,None]>.35,lin(C['zar'])[None,None]*.9,bc)
sl=lin(np.array([.62,.68,.74],np.float32))*np.clip(L/.8,0,1.1)[...,None]**1.6
for i in(0,1):
    l=F-(Y-.02)*.62-.030-.024*i; m=boot*aa(.0068-np.abs(l),.0007)*aa(Y-.030,.0007)*aa(.074-Y,.0007)*(NX*np.sign(X)>.18); bc=bc*(1-m[...,None])+lin(C['zar'])[None,None]*np.clip(L/.8,.55,1.1)[...,None]*m[...,None]
out=np.where(boot[...,None],srg(np.clip(bc,0,1)),out); out=np.where(sole[...,None],srg(np.clip(sl,0,1)),out)
sk=arm|leg; out=np.where(sk[...,None],src,out)
# bilakdagi oq bog'lam (chap)
E=np.array([-.416,1.230,-.019]); H=np.array([-.588,1.046,.081]); d=H-E; Lf=np.linalg.norm(d); d/=Lf; tf=(X-E[0])*d[0]+(Y-E[1])*d[1]+(F-E[2])*d[2]; m=((I==7)*aa(tf-Lf*.80)*aa(Lf*.955-tf))[...,None]; tape=np.array([.86,.84,.79],np.float32)*(.90+.10*np.clip(np.abs(np.mod((tf+F*.15)/.0125,1)-.5)*8,0,1))[...,None]; out=out*(1-m)+tape*m
# bo'lak chetlarini tashqariga cho'zish: mip'da qora chok chiqmasin
ok=(I>=0); i2=nd.distance_transform_edt(~ok,return_distances=False,return_indices=True); out=out[i2[0],i2[1]]
im=Image.fromarray((np.clip(out,0,1)*255+.5).astype(np.uint8)); im.save(sys.argv[1]); print('tayyor')
