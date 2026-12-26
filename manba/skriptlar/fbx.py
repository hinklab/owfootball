# FBX (ikkilik) o'quvchi: faqat ma'lumot o'qiydi, hech narsa bajarmaydi
import struct, zlib, numpy as np
KTIME = 46186158000
class Node:
    __slots__=('name','props','kids')
    def __init__(s,n,p,k): s.name,s.props,s.kids=n,p,k
    def __getitem__(s,n):
        for k in s.kids:
            if k.name==n: return k
        return None
    def all(s,n): return [k for k in s.kids if k.name==n]
def _prop(b,o):
    t=chr(b[o]); o+=1
    if t in 'CB': return bool(b[o]),o+1
    if t=='Y': return struct.unpack_from('<h',b,o)[0],o+2
    if t=='I': return struct.unpack_from('<i',b,o)[0],o+4
    if t=='F': return struct.unpack_from('<f',b,o)[0],o+4
    if t=='D': return struct.unpack_from('<d',b,o)[0],o+8
    if t=='L': return struct.unpack_from('<q',b,o)[0],o+8
    if t in 'SR':
        n=struct.unpack_from('<I',b,o)[0]; v=b[o+4:o+4+n]
        return (v.decode('utf-8','replace') if t=='S' else v),o+4+n
    if t in 'fdlib':
        n,enc,cl=struct.unpack_from('<III',b,o); o+=12; raw=b[o:o+cl]
        if enc==1: raw=zlib.decompress(raw)
        return np.frombuffer(raw,{'f':'<f4','d':'<f8','l':'<i8','i':'<i4','b':'u1'}[t],n),o+cl
    raise ValueError('prop '+t)
def _node(b,o,v64):
    if v64: end,np_,pl=struct.unpack_from('<QQQ',b,o); o+=24
    else: end,np_,pl=struct.unpack_from('<III',b,o); o+=12
    nl=b[o]; o+=1
    if end==0: return None,o
    name=b[o:o+nl].decode('ascii','replace'); o+=nl; P=[]
    for _ in range(np_): p,o=_prop(b,o); P.append(p)
    K=[]
    while o<end:
        k,o2=_node(b,o,v64)
        if k is None: o=o2; break
        K.append(k); o=o2
    return Node(name,P,K),end
def load(f):
    b=open(f,'rb').read(); assert b[:20]==b'Kaydara FBX Binary  ',b[:20]
    ver=struct.unpack_from('<I',b,23)[0]; o=27; K=[]
    while o<len(b)-160:
        n,o=_node(b,o,ver>=7500)
        if n is None: break
        K.append(n)
    return Node('root',[ver],K)
def p70(n):
    d={}
    P=n['Properties70']
    if P:
        for p in P.kids: d[p.props[0]]=p.props[4:]
    return d
class Scene:
    def __init__(s,f):
        s.r=load(f); s.ver=s.r.props[0]; O=s.r['Objects']; s.obj={}; s.kind={}
        for k in O.kids: s.obj[k.props[0]]=k; s.kind[k.props[0]]=k.name
        s.par={}; s.ch={}
        for c in s.r['Connections'].kids:
            t,a,b=c.props[0],c.props[1],c.props[2]; pn=c.props[3] if len(c.props)>3 else None
            s.par.setdefault(a,[]).append((b,pn)); s.ch.setdefault(b,[]).append((a,pn))
        gs=s.r['GlobalSettings']; s.gs=p70(gs) if gs else {}
    def models(s): return [i for i,k in s.kind.items() if k=='Model']
    def name(s,i): return s.obj[i].props[1].split('\x00')[0]
    def parent(s,i):
        for b,_ in s.par.get(i,[]):
            if b in s.kind and s.kind[b]=='Model': return b
        return None
