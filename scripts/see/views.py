"""Writes 120 photos kept aside, half shop and half everyday, as the page would see them, with the answer of the Python model, for par.mts."""
import sys,os; S,OUTF=sys.argv[1:3]; sys.argv=['tune.py',S,'none']; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tune import *
d=Data(); R=rows(); net=Net(dict(np.load(S+'/tuned.npz'))).eval(); T=np.where(d.test&~d.y[:,-1])[0]; pick=np.concatenate([a[::len(a)//60][:60] for a in(T[~d.real[T]],T[d.real[T]])]); raw=b''; txt=[]
for n in pick:
    i=Image.open(R[n][0]).convert('RGB'); v=[]
    for side in(min(i.size),max(i.size)):
        b=Image.new('RGB',(side,side),'white'); b.paste(i,((side-i.width)//2,(side-i.height)//2)); v.append(np.asarray(b.resize((224,224),Image.BICUBIC)))
    with torch.no_grad(): p=net(torch.tensor((np.stack(v).astype('f4')-127)/128).permute(0,3,1,2)).softmax(1).mean(0)[:-1].numpy()
    txt.append(names[int(p.argmax())]+'\t%.3f\t'%p.max()+','.join(names[k] for k in np.where(d.y[n,:-1])[0])); raw+=b''.join(np.dstack([a,np.full((224,224),255,'u1')]).astype('u1').tobytes() for a in v)
open(OUTF,'wb').write(raw); open(OUTF+'.txt','w',encoding='utf8').write('\n'.join(txt))
