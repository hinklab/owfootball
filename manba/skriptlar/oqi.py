import sys,re,os,glob,pickle; sys.path.insert(0,'.')
exec(open('klip.py',encoding='utf-8').read().split("if __name__")[0])
from scipy.spatial.transform import Rotation as Ro
from scipy.ndimage import gaussian_filter1d as g1
s=open('paket.py',encoding='utf-8').read(); a=s.index('def qat(D)'); b=s.index('def sole'); exec(s[a:b]); a=s.index('MAP=[('); b=s.index('Z={}\n'); exec(s[a:b])
PAPKA='D:/Game/OWFootball/manba/cmu/yurish/'; os.makedirs('od',exist_ok=True)
def kont(P,fps):
    # tovon va uch tezligi va balandligi: yerda turibdimi
    R=[]
    for s_ in 'LR':
        f,t=P[s_+' Foot'],P[s_+' Toe0']; vf=np.linalg.norm(np.gradient(f,axis=0),axis=1)*fps; vt=np.linalg.norm(np.gradient(t,axis=0),axis=1)*fps
        yt=np.percentile(t[:,1],8); yf=np.percentile(f[:,1],8); R.append(((t[:,1]<yt+.045)&(vt<1.1))|((f[:,1]<yf+.045)&(vf<1.1)))
    return np.array(R)
if __name__=='__main__':
    out={}
    for f in sorted(glob.glob(PAPKA+'*.fbx')):
        n=os.path.basename(f)[:-4]; D,p,fps,c=zarba(f); D,p=D[1:],p[1:]; P=fk(D,p); P={k:v for k,v in P.items()}
        y0=min(np.percentile(P['L Toe0'][:,1],5),np.percentile(P['R Toe0'][:,1],5)); hp=P['R Thigh']-P['L Thigh']; yaw=np.unwrap(np.arctan2(hp[:,2],hp[:,0])); yaw=g1(yaw,fps*.08) # qarash burchagi
        v=g1(np.gradient(p,axis=0)*fps,fps*.10,axis=0); sp=np.hypot(v[:,0],v[:,2]); k=kont(P,fps); bos=np.unwrap(np.arctan2(v[:,0],-v[:,2]))
        out[n]=dict(D=D,p=p,fps=fps,y0=y0); r=np.arange(0,len(p),max(1,int(fps*.25)))
        print(f"{n} {len(p)/fps:4.1f}s {fps}fps y0 {y0:.3f} tos {np.median(p[:,1]):.2f} yer L{k[0].mean():.2f} R{k[1].mean():.2f} qarash {np.degrees(yaw[-1]-yaw[0]):5.0f} v:",' '.join(f'{x:.1f}' for x in sp[r]))
    pickle.dump(out,open('od/cmu.pkl','wb'))
