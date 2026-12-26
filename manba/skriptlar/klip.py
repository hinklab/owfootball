# Rocketbox yozuvlarini modelning bog'lash holatiga nisbatan burilishlarga aylantiradi
import sys; sys.path.insert(0,'.')
from mocap import *
import glob,os,pickle
C=np.diag([-1.,1.,-1.]); d=np.load('od/model.npz'); nm=[str(a) for a in d['names']]; B=d['bind']; ix={n:i for i,n in enumerate(nm)}
BODY=['Bip01 '+a for a in ['Pelvis','Spine','Spine1','Spine2','Neck','Head','L Clavicle','L UpperArm','L Forearm','L Hand','R Clavicle','R UpperArm','R Forearm','R Hand','L Thigh','L Calf','L Foot','L Toe0','R Thigh','R Calf','R Foot','R Toe0']]
FING=[n for n in nm if 'Finger' in n]
def fk(D,pel):
    # D: (n,22,3,3), pel (n,3) -> bo'g'im o'rni; sonlar tosga bog'langan
    P={}; PA={'Pelvis':None,'Spine':'Pelvis','Spine1':'Spine','Spine2':'Spine1','Neck':'Spine2','Head':'Neck','L Clavicle':'Neck','L UpperArm':'L Clavicle','L Forearm':'L UpperArm','L Hand':'L Forearm','R Clavicle':'Neck','R UpperArm':'R Clavicle','R Forearm':'R UpperArm','R Hand':'R Forearm','L Thigh':'Pelvis','L Calf':'L Thigh','L Foot':'L Calf','L Toe0':'L Foot','R Thigh':'Pelvis','R Calf':'R Thigh','R Foot':'R Calf','R Toe0':'R Foot'}
    for i,b in enumerate(BODY):
        s=b[6:]; p=PA[s]
        P[s]=pel if p is None else P[p]+np.einsum('nij,j->ni',D[:,BODY.index('Bip01 '+p)],B[ix[b]][:,3]-B[ix['Bip01 '+p]][:,3])
    return P
if __name__=='__main__':
    out={}
    for f in sorted(glob.glob('../rocketbox/harakat/*.fbx')):
        c=Clip(f); D=np.stack([np.einsum('ij,njk,kl->nil',C,c.rot(b),B[ix[b]][:,:3].T) for b in BODY],1); G={b[6:]:c.pos(b)@C.T*.01 for b in BODY}
        F=np.stack([np.einsum('ij,njk,kl->nil',C,c.rot(b),B[ix[b]][:,:3].T) for b in FING],1) if all(b in c.G for b in FING) else None
        P=fk(D,G['Pelvis']); e={}
        for a,b in [('L Thigh','L Calf'),('L Calf','L Foot'),('L Foot','L Toe0'),('L UpperArm','L Forearm'),('L Forearm','L Hand'),('R Clavicle','R UpperArm'),('Spine','Spine1'),('Neck','Head')]:
            u=G[b]-G[a]; v=P[b]-P[a]; e[a]=np.degrees(np.arccos(np.clip((u*v).sum(1)/np.linalg.norm(u,axis=1)/np.linalg.norm(v,axis=1),-1,1))).max()
        L=np.linalg.norm(G['L Calf']-G['L Thigh'],axis=1).mean(),np.linalg.norm(G['L Foot']-G['L Calf'],axis=1).mean(),np.linalg.norm(G['L Forearm']-G['L UpperArm'],axis=1).mean()
        n=os.path.basename(f)[2:-4]; out[n]=dict(D=D,F=F,pel=G['Pelvis'],fps=c.fps,P=P,G=G)
        print(f"{n:14s} yo'nalish xatosi (gradus)",{k:round(float(v),1) for k,v in e.items()},'son/boldir/yelka',[round(float(a),3) for a in L],'barmoq',F is not None,'to\'piq min',P['L Foot'][:,1].min().round(3),P['R Foot'][:,1].min().round(3),'asl',G['L Foot'][:,1].min().round(3))
    pickle.dump(out,open('od/klip.pkl','wb'))
