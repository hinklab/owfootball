# Qaysi son nimaga ta'sir qiladi: python sonlar-hisob.py NAMUNA.jsonl (sonlar-namuna.js chiqargan fayl)
import json,sys,numpy as np
L=[json.loads(l) for f in sys.argv[1:] for l in open(f)]
K=list(L[0]['v']); X=np.array([[r['v'][k] for k in K] for r in L]); lo,hi=X.min(0),X.max(0); Z=(X-lo)/(hi-lo)-.5
R=[r['R'] for r in L]; g=lambda f:np.array([f(r) for r in R],float)
M={'gol':g(lambda r:r['gol']),'ortida':g(lambda r:r['ortida']/r['ega']),'zarba':g(lambda r:r['zarba']),'orqaga':g(lambda r:100*r['orqaga']/r['tepdi']),'aniq':g(lambda r:100*r['pasOk']/r['pas']),'zanjir':g(lambda r:100*r['zanjir']/r['hujum']),'yoq':g(lambda r:100*r['yoq']/r['ega']),'hm':g(lambda r:r['hm']),'bir':g(lambda r:100*r['bir']/r['tepdi'])}
A=np.c_[np.ones(len(Z)),Z]; print(len(L),'match; o\'rtacha',{k:round(v.mean(),2) for k,v in M.items()})
B={};E={}
for k,y in M.items():
    b,_,_,_=np.linalg.lstsq(A,y,rcond=None); s2=((y-A@b)**2).sum()/(len(y)-A.shape[1]); e=np.sqrt(np.diag(np.linalg.inv(A.T@A))*s2); B[k]=b;E[k]=e
print('%-6s %-13s'%('','oraliq')+''.join('%9s'%k for k in M))
for i,k in enumerate(K): print('%-6s %-13s'%(k,'%g..%g'%(lo[i],hi[i]))+''.join(('%7.2f%s'%(B[m][i+1],'**' if abs(B[m][i+1])>3*E[m][i+1] else '* ' if abs(B[m][i+1])>2*E[m][i+1] else '  ')) for m in M))
