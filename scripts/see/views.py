"""Writes some photos as the page would see them, with the answer of the Python model, for par.mts."""
import sys,hashlib; import numpy as np, onnxruntime as ort; from PIL import Image
S,head,out=sys.argv[1:4]; h=np.load(S+'/'+head); names=[l.split('|')[0] for l in open(S+'/kinds.txt',encoding='utf8') if l.strip()]
rows=[l.split('\t') for l in open(S+'/rows.tsv',encoding='utf8').read().split('\n')]; s=ort.InferenceSession(S+'/lite0.onnx',providers=['CPUExecutionProvider']); raw=b''; txt=[]
for r in rows[::max(1,len(rows)//60)]:
    try: i=Image.open(S+'/img/'+hashlib.sha1(r[2].encode()).hexdigest()[:16]+'.jpg').convert('RGB')
    except OSError: continue
    v=[]
    for side in (min(i.size),max(i.size)):
        b=Image.new('RGB',(side,side),'white'); b.paste(i,((side-i.width)//2,(side-i.height)//2)); v.append(np.asarray(b.resize((224,224),Image.BICUBIC)))
    f=s.run(['feat'],{'x':((np.stack(v).astype('f4')-127)/128).transpose(0,3,1,2)})[0]; z=f@h['w']+h['b']; p=np.exp(z-z.max(1,keepdims=True)); p=(p/p.sum(1,keepdims=True)).mean(0)
    txt.append(names[int(p.argmax())]+'\t'+r[0]); raw+=b''.join(np.dstack([a,np.full((224,224),255,'u1')]).astype('u1').tobytes() for a in v)
open(out,'wb').write(raw); open(out+'.txt','w',encoding='utf8').write('\n'.join(txt))
