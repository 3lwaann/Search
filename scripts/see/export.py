"""Writes public/see/things.bin: scales, offsets, then whole numbers. The order is the one src/lib/see.ts reads."""
import sys,os; S=sys.argv[1]; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np
from fold import W,layers
names=[l['name'] for l in layers if l['kind'] in('conv','depth')]; kind={l['name']:l['kind'] for l in layers}
sc,of,qs=[],[],[]
def put(w,b,axis):   # axis = where the channels are in the written shape
    ax=tuple(i for i in range(w.ndim) if i!=axis); s=np.abs(w).max(ax,keepdims=True)/127; s[s==0]=1e-9
    sc.append(s.reshape(-1).astype('<f4')); of.append(np.asarray(b,'<f4')); qs.append(np.clip(np.rint(w/s),-127,127).astype('i1').tobytes())
for n in names:
    k,b=W[n]
    if kind[n]=='depth': put(k.transpose(2,3,0,1),b,2)
    else: put(k.transpose(2,3,1,0),b,3)
h=np.load(S+'/'+sys.argv[2]); put(h['w'],h['b'],1)
open(sys.argv[3],'wb').write(np.concatenate(sc).tobytes()+np.concatenate(of).tobytes()+b''.join(qs)); print(os.path.getsize(sys.argv[3])/1e6,'MB')
