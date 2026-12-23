"""Reads a PyTorch weights file with numpy only. Nothing in the file can run: only the few names a list of tensors needs are allowed."""
import sys, io, pickle, struct, zipfile, collections
import numpy as np
T={'FloatStorage':np.float32,'LongStorage':np.int64,'HalfStorage':np.float16,'IntStorage':np.int32}
class Ref:
    def __init__(s,key,dt,n): s.key,s.dt,s.n=key,dt,n
def rebuild(st,off,size,stride,*a): return (st,off,size,stride)
class U(pickle.Unpickler):
    def find_class(self,m,n):
        if (m,n)==('collections','OrderedDict'): return collections.OrderedDict
        if m=='torch._utils' and n in('_rebuild_tensor_v2','_rebuild_tensor'): return rebuild
        if m=='torch' and n in T: return n
        raise pickle.UnpicklingError(f'not allowed: {m}.{n}')
    def persistent_load(self,p):
        assert p[0]=='storage'; return Ref(p[2],T[p[1]],p[4])
def load(path):
    raw=open(path,'rb').read(); data={}
    if zipfile.is_zipfile(path):
        z=zipfile.ZipFile(path); names=z.namelist(); root=[n for n in names if n.endswith('data.pkl')][0]
        obj=U(io.BytesIO(z.read(root))).load(); base=root[:-8]
        get=lambda r: np.frombuffer(z.read(f'{base}data/{r.key}'),r.dt)
    else:
        f=io.BytesIO(raw)
        for _ in range(3): U(f).load()
        obj=U(f).load(); keys=U(f).load(); at=f.tell(); refs={}
        for v in obj.values(): refs[v[0].key]=v[0]
        for k in keys:
            n=struct.unpack('<q',raw[at:at+8])[0]; at+=8; dt=refs[k].dt; b=n*np.dtype(dt).itemsize
            data[k]=np.frombuffer(raw[at:at+b],dt); at+=b
        get=lambda r: data[r.key]
    out={}
    for k,(st,off,size,stride) in obj.items():
        a=get(st); out[k]=np.lib.stride_tricks.as_strided(a[off:],size,[s*a.itemsize for s in stride]).copy()
    return out
if __name__=='__main__':
    w=load(sys.argv[1]); print(len(w), sum(v.size for v in w.values())/1e6)
    for k,v in list(w.items())[:22]+list(w.items())[-8:]: print(k,v.shape,v.dtype)
