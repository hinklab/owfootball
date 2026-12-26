# har bir tekstura nuqtasi uchun: 3D joyi, normali, qaysi bo'lak (UV orolchasi)
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
d=np.load('od/model.npz'); pos,nor,uv,idx,mat=d['pos'],d['nor'],d['uv'],d['idx'],d['mat']
def isl(tri):
    # bir xil (nuqta joyi+uv) bo'yicha bog'langan uchburchaklar
    k={}; w=np.array([k.setdefault((round(uv[i,0],5),round(uv[i,1],5),round(pos[i,0],4),round(pos[i,1],4),round(pos[i,2],4)),len(k)) for i in range(len(uv))]); T=w[tri]; n=len(k)
    e=np.r_[T[:,[0,1]],T[:,[1,2]]]; c,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),False); return l[T[:,0]]
def bake(m,S):
    tri=idx[mat==m]; L=isl(tri); _,L=np.unique(L,return_inverse=True); O=np.zeros((S,S,3),np.float32); N=np.zeros((S,S,3),np.float32); I=np.full((S,S),-1,np.int16)
    U=np.c_[uv[:,0]*S,(1-uv[:,1])*S]
    for t,l in zip(tri,L):
        a,b,c=U[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,S),min(y1,S)
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(D)<1e-9: continue
        w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/D; w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/D; w0=1-w1-w2; e=.02; q=(w0>-e)&(w1>-e)&(w2>-e); yy,xx=np.nonzero(q); yy+=y0; xx+=x0; W=np.stack([w0[q],w1[q],w2[q]],1)
        O[yy,xx]=W@pos[t]; N[yy,xx]=W@nor[t]; I[yy,xx]=l
    return O,N,I,tri,L
if __name__=='__main__':
    for m,nm in [(0,'body'),(1,'head')]:
        O,N,I,tri,L=bake(m,2048); np.savez_compressed(f'od/pish_{nm}.npz',O=O.astype(np.float32),N=N.astype(np.float32),I=I)
        print(nm,'orolcha',L.max()+1)
        for l in range(L.max()+1):
            q=I==l; 
            if not q.any(): continue
            yy,xx=np.nonzero(q); P=O[q]; print(f' {l:2d} uchb {(L==l).sum():5d} uv x{xx.min()}-{xx.max()} y{yy.min()}-{yy.max()}  3D x{P[:,0].min():+.2f}..{P[:,0].max():+.2f} y{P[:,1].min():.2f}..{P[:,1].max():.2f} z{P[:,2].min():+.2f}..{P[:,2].max():+.2f}')
