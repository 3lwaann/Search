"""Writes public/see/things.bin from tuned.npz: scales, offsets, then whole numbers. The order is the one src/lib/see.ts reads."""
import sys,os; S=sys.argv[1]; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import numpy as np
from fold import layers
h=np.load(S+'/tuned.npz'); sc,of,qs=[],[],[]
def put(w,b,axis):   # axis = where the channels are in the written shape
    ax=tuple(i for i in range(w.ndim) if i!=axis); s=np.abs(w).max(ax,keepdims=True)/127; s[s==0]=1e-9
    sc.append(s.reshape(-1).astype('<f4')); of.append(np.asarray(b,'<f4')); qs.append(np.clip(np.rint(w/s),-127,127).astype('i1').tobytes())
for l in layers:
    if l['kind'] not in('conv','depth'): continue
    k,b=h[l['name']+'.k'],h[l['name']+'.b']
    if l['kind']=='depth': put(k.transpose(2,3,0,1),b,2)
    else: put(k.transpose(2,3,1,0),b,3)
put(h['w'],h['b'],1)
open(sys.argv[2],'wb').write(np.concatenate(sc).tobytes()+np.concatenate(of).tobytes()+b''.join(qs)); print(os.path.getsize(sys.argv[2])/1e6,'MB')
