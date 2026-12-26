# Motion matching bazasi: har yozuv 30 kadr/s, har kadr yurish ildiziga (silliq tos yo'li va qarash tomoni) nisbatan.
# python yasa_mm.py [hammasi] -> od/mos.js (hammasi) yoki od/mos-sinov.js (HOLD siz), od/hamma.json
BOSH='''/* OWFootball: harakat moslash uchun yozuvlar (manba/skriptlar/yasa_mm.py yasaydi, qo'lda o'zgartirilmaydi).
   "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." */
'''
import json,base64; exec(open('oqi.py',encoding='utf-8').read().split("\nif __name__")[0]); CM=pickle.load(open('od/cmu.pkl','rb')); b64=lambda a:base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()
HOLD=['16_38','16_40','16_42','16_44','16_50','16_52','16_54','127_19','128_03','128_07','104_10','104_57','104_54','102_24','102_31']
KES={'102_18':(27,None),'102_19':(24,None)} # boshida qo'lini ko'tarib to'p so'raydi
HIM={'102_22','102_23','102_24','102_25','102_26','102_27','102_28'} # past turib himoyalanish
def gx(a,s):
    n=min(int(4*s)+1,len(a)-1); return g1(np.pad(a,((n,n),)+((0,0),)*(a.ndim-1),mode='reflect',reflect_type='odd'),s,axis=0)[n:-n] # chetida tezlik saqlanadi
def ildiz(D,p,fps):
    P=fk(D,p); hp=P['R Thigh']-P['L Thigh']; return P,gx(np.unwrap(np.arctan2(hp[:,2],hp[:,0])),fps*.10),gx(p[:,[0,2]],fps*.12)
def faza(P,fps,n):
    k=kont(P,fps); E=[]
    for s_ in (0,1):
        m=k[s_].copy()
        for i in range(1,n-1):
            if m[i-1]==m[i+1]!=m[i]: m[i]=m[i-1]
        k[s_]=m
        for i in range(1,n):
            if m[i] and not m[i-1]: E.append((i,s_*.5))
    E.sort(); F=[]
    for i,f in E:
        if F and F[-1][1]==f: continue
        F.append((i,f))
    ph=np.full(n,np.nan)
    for (i,f),(j,g) in zip(F,F[1:]):
        if (j-i)/fps<=.75: ph[i:j]=f+.5*(np.arange(i,j)-i)/(j-i)
    if F:
        st=np.median([j-i for (i,_),(j,_) in zip(F,F[1:]) if (j-i)/fps<=.75] or [10]); i,f=F[0]; a=max(0,i-int(st)); ph[a:i]=f-.5*(i-np.arange(a,i))/st; i,f=F[-1]; b=min(n,i+int(st)); ph[i:b]=f+.5*(np.arange(i,b)-i)/st
    return ph%1,k
if __name__=='__main__':
    hm=sys.argv[1:]==['hammasi']; A={k:[] for k in 'qpvyfk'}; nom=[]; S_={}
    for n,c in CM.items():
        D,p,fps=c['D'],c['p'].copy(),c['fps']; p[:,1]-=c['y0']; P,yaw,r=ildiz(D,p,fps); N=len(D); ph,k=faza(P,fps,N); R=Ro.from_euler('y',yaw[:,None]).as_matrix()
        L=np.einsum('nij,nbjk->nbik',R,D); lp=np.einsum('nij,nj->ni',R,p-np.stack([r[:,0],np.zeros(N),r[:,1]],1)); v=np.gradient(r,axis=0)*fps; vl=np.einsum('nij,nj->ni',R,np.stack([v[:,0],np.zeros(N),v[:,1]],1)); q=qat(L); g=np.isfinite(ph)
        G=fk(L,lp); S_[n]=dict(P=np.round(np.concatenate([G[a]-lp for a in ('L Calf','L Foot','R Calf','R Foot','L Forearm','L Hand','R Forearm','R Hand','Head')],1),4).tolist(),py=np.round(lp[:,1],3).tolist(),v=np.round(vl[:,[0,2]],3).tolist(),y=np.round(yaw,4).tolist(),r=np.round(r,4).tolist(),k=k.astype(int).tolist(),him=n in HIM)
        if not hm and n in HOLD: continue
        a,b=KES.get(n,(0,None)); s=slice(a,b); m=len(D[s]); nom.append([n,m,int(n in HIM)])
        A['q'].append(np.round(q[s]*32767).astype('<i2')); A['p'].append(np.round(lp[s]*10000).astype('<i2')); A['v'].append(np.round(vl[s][:,[0,2]]*4000).astype('<i2')); A['y'].append(np.round((yaw[s]-yaw[s][0])*4000).astype('<i2')); A['f'].append(np.where(g,np.round(np.nan_to_num(ph)*250),255)[s].astype('u1')); A['k'].append((k[0]*1+k[1]*2)[s].astype('u1'))
    J={'nom':nom,**{k:b64(np.concatenate(v)) for k,v in A.items()}}; f='od/mos.js' if hm else 'od/mos-sinov.js'
    open(f,'w',encoding='utf-8',newline='\n').write(BOSH+'window.MosData='+json.dumps(J,separators=(',',':'))+';\n'); json.dump({n:S_[n] for n in HOLD},open('od/sinov.json','w')); json.dump(S_,open('od/hamma.json','w')); print(f,len(nom),'yozuv',sum(a[1] for a in nom),'kadr',os.path.getsize(f)//1024,'KB')
