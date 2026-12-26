# Rocketbox modelini o'yin o'qlariga o'tkazadi (metr, oldinga = -z) va ixcham saqlaydi
import sys,json; sys.path.insert(0,'.')
from fbx import *
from mocap import eul
S=Scene('../rocketbox/model/Sports_Male_02.fbx')
C=np.diag([-1.,1.,-1.])
geo=[S.obj[i] for i,k in S.kind.items() if k=='Geometry'][0]
V=geo['Vertices'].props[0].reshape(-1,3); I=geo['PolygonVertexIndex'].props[0].copy(); I=np.where(I<0,~I,I).reshape(-1,3)
N=geo['LayerElementNormal']['Normals'].props[0].reshape(-1,3,3); uv=geo['LayerElementUV']; UV=uv['UV'].props[0].reshape(-1,2)[uv['UVIndex'].props[0]].reshape(-1,3,2); mat=geo['LayerElementMaterial']['Materials'].props[0]
M=np.array([[1,0,0],[0,0,1],[0,-1,0]],float) # PreRotation -90 (z tepaga -> y tepaga)
P=(V@M.T)@C.T*0.01; N=(N@M.T)@C.T
# suyaklar: bog'lash holati TransformLink dan
cl={}
for i,k in S.kind.items():
    if k=='Deformer' and S.obj[i].props[2]=='Cluster':
        b=[c for c,_ in S.ch[i] if S.kind.get(c)=='Model'][0]; o=S.obj[i]; cl[S.name(b)]=(o['TransformLink'].props[0].reshape(4,4).T.copy(),o['Indexes'].props[0] if o['Indexes'] else np.zeros(0,int),o['Weights'].props[0] if o['Weights'] else np.zeros(0),b)
print(len(cl),'klaster; bosh suyak',cl['Bip01 Head'][0].round(2).tolist())
names=[]; 
def walk(i):
    n=S.name(i)
    if n in cl: names.append(n)
    for c in [m for m in S.models() if S.parent(m)==i]: walk(c)
walk([m for m in S.models() if S.name(m)=='Bip01'][0]); ix={n:i for i,n in enumerate(names)}
par=[]
for n in names:
    p=S.parent(cl[n][3])
    while p and S.name(p) not in ix: p=S.parent(p)
    par.append(ix[S.name(p)] if p else -1)
B=[]
for n in names:
    A=cl[n][0]; R=C@(A[:3,:3]/np.linalg.norm(A[:3,:3],axis=0)); B.append(np.c_[R,C@A[:3,3]*0.01])
B=np.array(B)
W=np.zeros((len(V),len(names)))
for n in names: _,a,w,_=cl[n]; W[a,ix[n]]+=w
print('vazn yig\'indisi',W.sum(1).min(),W.sum(1).max(),'eng ko\'p suyak',(W>1e-4).sum(1).max())
o=np.argsort(-W,axis=1)[:,:4]; w=np.take_along_axis(W,o,1); w/=w.sum(1,keepdims=True)
# burchaklardan takrorlanmas nuqtalar
key={}; idx=np.zeros((len(I),3),int); out=[]
for t in range(len(I)):
    for k in range(3):
        q=(I[t,k],)+tuple(np.round(UV[t,k],5))+tuple(np.round(N[t,k],2))
        if q not in key: key[q]=len(out); out.append((I[t,k],UV[t,k],N[t,k]))
        idx[t,k]=key[q]
vi=np.array([a[0] for a in out]); 
np.savez('od/model.npz',pos=P[vi],nor=np.array([a[2] for a in out]),uv=np.array([a[1] for a in out]),si=o[vi],sw=w[vi],idx=idx,mat=mat,bind=B,par=np.array(par),names=np.array(names))
print('nuqta',len(out),'uchburchak',len(idx),'suyak',len(names)); print(P.min(0),P.max(0))
for n in ['Bip01 Pelvis','Bip01 Spine','Bip01 Spine1','Bip01 Spine2','Bip01 Neck','Bip01 Head','Bip01 L Clavicle','Bip01 L UpperArm','Bip01 L Forearm','Bip01 L Hand','Bip01 L Thigh','Bip01 L Calf','Bip01 L Foot','Bip01 L Toe0','Bip01 R UpperArm']: print(n,B[ix[n]][:,3].round(3))
