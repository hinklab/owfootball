# Harakat yozuvini o'qib, har kadrda bo'g'imlarning dunyodagi o'rni va burilishini hisoblaydi
import sys; sys.path.insert(0,'.')
from fbx import *
def eul(r,order=0):
    x,y,z=[np.radians(np.asarray(v,float)) for v in (r[...,0],r[...,1],r[...,2])]
    def R(ax,a):
        c,s=np.cos(a),np.sin(a); o=np.zeros(a.shape+(3,3)); i,j=[(1,2),(2,0),(0,1)][ax]
        o[...,ax,ax]=1; o[...,i,i]=c; o[...,j,j]=c; o[...,i,j]=-s; o[...,j,i]=s; return o
    X,Y,Z=R(0,x),R(1,y),R(2,z); seq={0:(Z,Y,X),1:(Y,Z,X),2:(X,Z,Y),3:(Z,X,Y),4:(Y,X,Z),5:(X,Y,Z)}[order]
    return seq[0]@seq[1]@seq[2]
class Clip:
    def __init__(s,f,fps=None):
        S=s.S=Scene(f); s.M=S.models(); s.names={S.name(i):i for i in s.M}
        tm=S.gs.get('TimeMode',[6])[0]; s.src={1:120,2:100,3:60,4:50,5:48,6:30,7:30,11:24}.get(tm,30)
        # egri chiziqlar
        C={}; t0,t1=1e30,-1e30
        for i,k in S.kind.items():
            if k!='AnimationCurveNode': continue
            tg=[(b,p) for b,p in S.par.get(i,[]) if S.kind.get(b)=='Model']
            if not tg: continue
            mdl,prop=tg[0]; d=p70(S.obj[i]); base=[float(d.get('d|'+a,[0])[0]) if 'd|'+a in d else None for a in 'XYZ']; cur=[None]*3
            for c,p in S.ch.get(i,[]):
                if S.kind.get(c)=='AnimationCurve':
                    kt=S.obj[c]['KeyTime'].props[0]/KTIME; kv=S.obj[c]['KeyValueFloat'].props[0].astype(float); cur['XYZ'.index(p[-1])]=(kt,kv)
                    if len(kt)>1: t0=min(t0,kt[0]); t1=max(t1,kt[-1])
            C[(mdl,prop)]=(base,cur)
        s.t0,s.t1=t0,t1; s.nk=max((len(c[1][0][0]) for c in C.values() if c[1][0] is not None),default=0)
        fps=fps or round((s.nk-1)/(t1-t0)) ; s.fps=fps; n=int(round((t1-t0)*fps))+1; s.n=n; T=t0+np.arange(n)/fps; s.T=T
        W={}; s.G={}
        def chan(i,prop,dv):
            p=p70(S.obj[i]); v=np.array([float(x) for x in p.get(prop,[dv]*3)[:3]]); o=np.tile(v,(n,1))
            if (i,prop) in C:
                base,cur=C[(i,prop)]
                for a in range(3):
                    if cur[a] is not None: o[:,a]=np.interp(T,cur[a][0],cur[a][1])
                    elif base[a] is not None: o[:,a]=base[a]
            return o
        def glob(i):
            if i in W: return W[i]
            p=p70(S.obj[i]); order=int(p.get('RotationOrder',[0])[0]); t=chan(i,'Lcl Translation',0.); r=eul(chan(i,'Lcl Rotation',0.),order); sc=chan(i,'Lcl Scaling',1.)
            pre=eul(np.array([float(x) for x in p.get('PreRotation',[0,0,0])[:3]])[None])[0]; post=eul(np.array([float(x) for x in p.get('PostRotation',[0,0,0])[:3]])[None])[0]
            L=pre@r@post.T; A=np.zeros((n,4,4)); A[:,3,3]=1; A[:,:3,:3]=L*sc[:,None,:]; A[:,:3,3]=t; pa=S.parent(i)
            W[i]=A if pa is None else glob(pa)@A; return W[i]
        for i in s.M: s.G[S.name(i)]=glob(i)
        s.par={S.name(i):(S.name(S.parent(i)) if S.parent(i) else None) for i in s.M}
    def pos(s,n): return s.G[n][:,:3,3]
    def rot(s,n):
        a=s.G[n][:,:3,:3]; return a/np.linalg.norm(a,axis=1,keepdims=True)
