# Hamma narsani bitta odam-data.js ga joylaydi: python -I -X utf8 -c "..." ; chiqish: od/odam-data.js
import sys; sys.path.insert(0,'.')
exec(open('klip.py',encoding='utf-8').read().split("if __name__")[0])
import base64,json
from scipy.spatial.transform import Rotation as Ro, RotationSpline
from scipy.interpolate import CubicSpline
from pish import isl
b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
K=pickle.load(open('od/klip.pkl','rb')); V,Nn,UV,I,M=d['pos'],d['nor'],d['uv'],d['idx'],d['mat']
# ---- to'r ----
o=np.argsort(M,kind='stable'); I=I[o]; M=M[o]; n0=int((M==0).sum())*3
zn=np.zeros(len(V),np.uint8); Lb=isl(I[M==0]); _,Lb=np.unique(Lb,return_inverse=True); Lh=isl(I[M==1]); _,Lh=np.unique(Lh,return_inverse=True)
Zb={**{k:1 for k in(0,1,2,3,4)},**{k:2 for k in(5,6,11,14)},9:3,12:3,7:0,8:0,10:0,13:0}
for t,l in zip(I[M==0],Lb): zn[t]=Zb.get(int(l),4)
for t,l in zip(I[M==1],Lh): zn[t]=5 if l==0 else 6 if l in(7,10) else 7
sw=np.round(d['sw']*255).astype(int); sw[:,0]+=255-sw.sum(1)
nm8=np.clip(np.round(Nn/np.linalg.norm(Nn,axis=1,keepdims=True)*127),-127,127).astype(np.int8)
print('uv',UV.min(0),UV.max(0),'zonalar',np.bincount(zn))
G=dict(n=len(V),n0=n0,pos=b64(np.round(V*16000).astype('<i2')),nor=b64(nm8),uv=b64(np.round(UV*16384).astype('<i2')),si=b64(d['si'].astype(np.uint8)),sw=b64(sw.astype(np.uint8)),zn=b64(zn),idx=b64(I.astype('<u2')),par=d['par'].tolist(),nom=[a.replace('Bip01 ','') for a in nm],bp=np.round(B[:,:,3],5).ravel().tolist(),tana=[ix[b] for b in BODY],qol=[ix[b] for b in FING])
# ---- soch: har uchda soch bor-yo'qligi (bosh teksturasidan olingan niqob, od/soch.npy: bosh.py yozadi) ----
from scipy.ndimage import gaussian_filter
_s=gaussian_filter(np.load('od/soch.npy'),6); _u=np.clip((UV[:,0]*2048).astype(int),0,2047); _v=np.clip(((1-UV[:,1])*2048).astype(int),0,2047); _w=np.zeros(len(UV)); _h=np.unique(I[M==1]); _w[_h]=_s[_v[_h],_u[_h]]; G['so']=b64(np.round(np.clip(_w,0,1)*255).astype(np.uint8))
# ---- yurish-yugurish: chap oyoq tushishi 0, o'ng oyoq 0,5 ----
def qat(D):
    q=Ro.from_matrix(D.reshape(-1,3,3)).as_quat().reshape(len(D),-1,4)
    for i in range(1,len(q)): q[i]*=np.where((q[i]*q[i-1]).sum(-1)<0,-1,1)[:,None]
    q*=np.where(q[0,:,3]<0,-1,1)[None,:,None]; return q
def sole(s):
    f=B[ix[f'Bip01 {s} Foot']][:,3]; t=B[ix[f'Bip01 {s} Toe0']][:,3]; dr=(t-f)*[1,0,1]; dr/=np.linalg.norm(dr); return f,t,dr
def tegish(D,pel,T,fps):
    # yuqori chastotada: har oyoq qachon yerda
    P=fk(D,pel); R=[]
    for s in 'LR':
        f,t,dr=sole(s); H=P[s+' Foot']+np.einsum('nij,j->ni',D[:,BODY.index(f'Bip01 {s} Foot')],np.array([f[0]-dr[0]*.071,0,f[2]-dr[2]*.071])-f); T0=P[s+' Toe0']; tp=T0+np.einsum('nij,j->ni',D[:,BODY.index(f'Bip01 {s} Toe0')],np.array([f[0]+dr[0]*.222,0.,f[2]+dr[2]*.222])-t)
        Q=np.stack([H,T0,tp],1); j=Q[:,:,1].argmin(1); g=np.gradient(Q,axis=0)*fps; sp=np.hypot(g[...,0],g[...,2]); R.append(((Q[:,:,1].min(1)<.028)&(sp[np.arange(len(j)),j]<1.35)))
    return R
def oraliq(m):
    # davriy qatordagi eng uzun yaxlit bo'lak: (boshi, uzunligi)
    n=len(m); best=(0,0)
    for i in range(n):
        if m[i] and not m[i-1]:
            k=0
            while k<n and m[(i+k)%n]: k+=1
            if k>best[1]: best=(i,k)
    return best
NS=32; KL={}
for n in ['walk_slow_01','walk_neutral','run_slow_01','run_slow_02','run_neutral_01','run_neutral','run_fast_01','run_fast_02']:
    k=K[n]; D=k['D']; p=k['pel'].copy(); N=len(D); fps=k['fps']; v=-(p[-1]-p[0])[2]/(N-1)*fps; t=np.arange(N)/(N-1); NU=480; tu=np.arange(NU)/NU
    q=qat(D); q[-1]=q[0]*np.where((q[0]*q[-1]).sum(-1)<0,-1,1)[:,None]
    pr=p.copy(); pr[:,2]-=p[0,2]+(p[-1,2]-p[0,2])*t; pr[:,0]-=p[:,0].mean(); pr[-1]=pr[0]
    Q=np.stack([RotationSpline(t,Ro.from_quat(np.concatenate([q[:-1,b],q[:1,b]])))(tu).as_quat() for b in range(22)],1); PP=CubicSpline(t,pr,bc_type='periodic')(tu)
    Dm=Ro.from_quat(Q.reshape(-1,4)).as_matrix().reshape(NU,22,3,3); T_=(N-1)/fps; w=PP.copy(); w[:,2]-=v*T_*tu
    m=tegish(Dm,w,tu,NU/T_); (a0,al),(b0,bl)=oraliq(m[0]),oraliq(m[1]); d0=(al+bl)/2/NU; Ls,Rs=a0/NU,b0/NU; r=(Rs-Ls)%1
    X=[0,d0,.5,.5+d0,1] if d0<.5 else [0,d0-.5,.5,d0,1]; Yy=[0,al/NU,r,r+bl/NU,1] if d0<.5 else [0,(r+bl/NU)%1,r,al/NU,1]; ph=np.arange(NS)/NS; s=(np.interp(ph,X,Yy)+Ls)%1
    q2=np.stack([RotationSpline(t,Ro.from_quat(np.concatenate([q[:-1,b],q[:1,b]])))(s).as_quat() for b in range(22)],1); p2=CubicSpline(t,pr,bc_type='periodic')(s)
    q2=qat(Ro.from_quat(q2.reshape(-1,4)).as_matrix().reshape(NS,22,3,3)); print(f'{n:15s} v {v:.2f} sikl {T_:.3f} turish ulushi {d0:.3f} (chap {al/NU:.3f} ong {bl/NU:.3f}) ong oyoq fazasi {r:.3f} tos {p2[:,1].min():.3f}-{p2[:,1].max():.3f}')
    KL[n]=dict(v=round(v,3),T=round(T_,4),d=round(d0,4),q=b64(np.round(q2*32767).astype('<i2')),p=np.round(p2,4).ravel().tolist())
# ---- o'tish harakatlari (to'xtash, boshlash): asl kadrlar, 30/s ----
for n in ['run_stop','run_start','run_to_walk','walk_to_run']:
    k=K[n]; q=qat(k['D']); p=k['pel']-[k['pel'][0,0],0,k['pel'][0,2]]; KL[n]=dict(fps=k['fps'],n=len(q),q=b64(np.round(q*32767).astype('<i2')),p=np.round(p,4).ravel().tolist())
# ---- barmoqlar: kaftga nisbatan burilish. bo'sh (yurish) va yarim musht (yugurish) ----
def barm(n):
    F=K[n]['F']; D=K[n]['D']; o=[]
    for j,b in enumerate(FING): s=b[6]; H=D[:,BODY.index(f'Bip01 {s} Hand')]; o.append(Ro.from_matrix(np.einsum('nji,njk->nik',H,F[:,j])).mean().as_quat())
    return np.array(o)
fb=barm('walk_neutral'); fr=barm('run_fast_01'); print('barmoq farqi (grad) bosh/yugurish',np.degrees(2*np.arccos(np.clip(np.abs((fb*fr).sum(1)),0,1))).round(0)[:15],'bogʻlashdan',np.degrees(2*np.arccos(np.clip(np.abs(fr[:,3]),0,1))).round(0)[:15])
# ---- zarbalar: CMU skeleti T-holatidan ----
MAP=[('Pelvis','hip'),('Spine','hip+abdomen'),('Spine1','abdomen'),('Spine2','chest'),('Neck','neck'),('Head','head'),('L Clavicle','lCollar'),('L UpperArm','lShldr'),('L Forearm','lForeArm'),('L Hand','lHand'),('R Clavicle','rCollar'),('R UpperArm','rShldr'),('R Forearm','rForeArm'),('R Hand','rHand'),('L Thigh','lThigh'),('L Calf','lShin'),('L Foot','lFoot'),('L Toe0','lFoot'),('R Thigh','rThigh'),('R Calf','rShin'),('R Foot','rFoot'),('R Toe0','rFoot')]
NX={'lShldr':('lForeArm','L UpperArm','L Forearm'),'lForeArm':('lHand','L Forearm','L Hand'),'rShldr':('rForeArm','R UpperArm','R Forearm'),'rForeArm':('rHand','R Forearm','R Hand'),'lThigh':('lShin','L Thigh','L Calf'),'lShin':('lFoot','L Calf','L Foot'),'rThigh':('rShin','R Thigh','R Calf'),'rShin':('rFoot','R Calf','R Foot')}
def eng(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); s=np.linalg.norm(c); return np.eye(3) if s<1e-9 else Ro.from_rotvec(c/s*np.arctan2(s,a@b)).as_matrix()
def zarba(f):
    c=Clip(f); D=np.zeros((c.n,22,3,3)); R=lambda n:np.einsum('ij,njk,kl->nil',C,np.einsum('nij,kj->nik',c.rot(n),c.rot(n)[0]),C)
    for i,(b,s) in enumerate(MAP):
        if '+' in s: u,w=s.split('+'); X=Ro.from_matrix(R(u)); Y=Ro.from_matrix(R(w)); D[:,i]=(X*Ro.from_rotvec((X.inv()*Y).as_rotvec()*.5)).as_matrix(); continue
        D[:,i]=R(s); 
        if s in NX: ch,b0,b1=NX[s]; A=eng(B[ix['Bip01 '+b1]][:,3]-B[ix['Bip01 '+b0]][:,3],C@(c.pos(ch)[0]-c.pos(s)[0])); D[:,i]=D[:,i]@A
        elif s in('lHand','rHand'): k=s[0]; ch,b0,b1=NX[k+'ForeArm']; A=eng(B[ix['Bip01 '+b1]][:,3]-B[ix['Bip01 '+b0]][:,3],C@(c.pos(ch)[0]-c.pos(k+'ForeArm')[0])); D[:,i]=D[:,i]@A
    # tos o'rni: son bo'g'imlari o'rtasi, oyoq uzunligi nisbati bilan
    hm=(c.pos('rThigh')+c.pos('lThigh'))/2@C.T; leg=np.linalg.norm(c.pos('rShin')[0]-c.pos('rThigh')[0])+np.linalg.norm(c.pos('rFoot')[0]-c.pos('rShin')[0]); k=(.399+.397)/leg; return D,hm*k,c.fps,c
Z={}
for n in ['10_01','10_02','10_03','10_05','10_06','11_01']:
    D,p,fps,c=zarba(f'../cmu/{n}.fbx'); q=qat(D[1:]); p=p[1:]; N=len(q); t=np.arange(N)/fps; S=[RotationSpline(t,Ro.from_quat(q[:,b])) for b in range(22)]; Pp=CubicSpline(t,p); tu=np.arange(0,t[-1],1/240); 
    Dm=np.stack([s(tu).as_matrix() for s in S],1); P=fk(Dm,Pp(tu)); y0=min(np.percentile(P['L Toe0'][:,1],5),np.percentile(P['R Toe0'][:,1],5)); vf={s:np.linalg.norm(np.gradient(P[s+' Toe0'],axis=0),axis=1)*240 for s in 'LR'}; 
    s='R' if vf['R'][60:].max()>vf['L'][60:].max() else 'L'; j=60+int(vf[s][60:].argmax()); g=np.gradient(P[s+' Toe0'],axis=0)*240; o='L' if s=='R' else 'R'; a=np.arctan2(g[j,0],-g[j,2])
    # tayanch oyoq qachon tushgan
    vs=vf[o]; i=j
    while i>0 and vs[i]<1.3: i-=1
    print(f"{n} tepgan {s} t={tu[j]:.2f} uch tezligi {vf[s][j]:.1f} m/s, tayanch {(j-i)/240:.2f}s oldin tushgan, yoʻnalish {np.degrees(a):.0f}°, yer y {y0:.3f}, toʻqnashishda uch balandligi {P[s+' Toe0'][j,1]-y0:.2f}, tayanchdan yonga/oldinga",((P[s+' Toe0'][j]-P[o+' Toe0'][j])@np.array([np.cos(a),0,np.sin(a)])).round(2),((P[s+' Toe0'][j]-P[o+' Toe0'][j])@np.array([np.sin(a),0,-np.cos(a)])).round(2))
    T0,T1=-.95,1.05; ts=np.arange(T0,T1+1e-6,1/40)+tu[j]; ts=np.clip(ts,0,t[-1]); y=Ro.from_euler('y',a).as_matrix(); Q=np.stack([(Ro.from_matrix(y)*sp(ts)).as_quat() for sp in S],1); Q=qat(Ro.from_quat(Q.reshape(-1,4)).as_matrix().reshape(len(ts),22,3,3)); O=P[o+' Toe0'][j]; pp=(Pp(ts)-[O[0],y0,O[2]])@y.T
    Z[n]=dict(t0=T0,fps=40,n=len(ts),k=s,q=b64(np.round(Q*32767).astype('<i2')),p=np.round(pp,4).ravel().tolist())
J=dict(g=G,k=KL,z=Z,f=[np.round(fb,4).ravel().tolist(),np.round(fr,4).ravel().tolist()])
def jpg(f): return 'data:image/jpeg;base64,'+base64.b64encode(open(f,'rb').read()).decode()
from PIL import Image
def kich(src,dst,s,q): Image.open(src).convert('RGB').resize((s,s),Image.LANCZOS).save(dst,quality=q,subsampling=0 if q>85 else 2,optimize=True); return dst
J['t']=dict(tc=jpg(kich('od/forma.png','od/tc.jpg',2048,86)),tn=jpg(kich('od/tana_n.png','od/tn.jpg',1024,88)),bc=jpg(kich('od/bosh.png','od/bc.jpg',1024,90)),bn=jpg(kich('od/head_normal.png','od/bn.jpg',1024,86)),kn=jpg(kich('od/kn.png','od/kn.jpg',1024,90)),hn=jpg(kich('od/hn.png','od/hn.jpg',512,88)))
print({k:len(v)//1024 for k,v in J['t'].items()},'KB')
lits=open('../rocketbox/LICENSE.md',encoding='utf-8').read().strip().replace('*/','* /') # MIT sharti: matn har nusxa bilan birga yuradi
s='''/* OWFootball: haqiqiy odam modeli va harakat yozuvlari (manba/skriptlar bilan yasalgan, qo'lda o'zgartirilmaydi).
   Model va yugurish: Microsoft Rocketbox, MIT litsenziyasi, Copyright (c) 2020 Microsoft. Forma teksturasi OWFootball uchun qayta chizilgan.
   Zarbalar: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."

   Rocketbox litsenziyasining to'liq matni:

'''+lits+''' */
window.OdamData='''+json.dumps(J,separators=(',',':'))+';\n'
open('od/odam-data.js','w',encoding='utf-8').write(s); print('odam-data.js',len(s)//1024,'KB')
