"""Turns every photo into numbers, several times: whole, cropped, turned, darker, and cut out onto a picture of a room, the way a phone photo at home looks."""
import sys,os,hashlib,time; import numpy as np, onnxruntime as ort; from PIL import Image, ImageEnhance, ImageDraw, ImageFilter
from scipy.ndimage import label
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
import multiprocessing as mp
S=sys.argv[1]; rows=[l.rstrip('\n').split('\t') for l in open(S+'/photos.tsv',encoding='utf8')]
P=lambda r:S+'/img/'+hashlib.sha1(r[2].encode()).hexdigest()[:16]+'.jpg'
rows=[r for r in rows if os.path.exists(P(r))]; print(len(rows),'photos')
o=ort.SessionOptions(); o.intra_op_num_threads=4
def white(i):
    a=np.asarray(i); c=[a[0,0],a[0,-1],a[-1,0],a[-1,-1]]; return min(int(x.min()) for x in c)>240
def cut(i):
    """Mask of the product: everything that white from the edge does not reach."""
    a=np.asarray(i).min(2)>234; l,n=label(a); edge=np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])); bg=np.isin(l,edge[edge>0])
    return Image.fromarray(((~bg)*255).astype('u1')).filter(ImageFilter.GaussianBlur(.7)), bg.mean()
rooms=[]
def sq(i,fill):
    m=max(i.size); b=Image.new('RGB',(m,m),fill); b.paste(i,((m-i.width)//2,(m-i.height)//2)); return b
def views(k):
    r=rows[k]; g=np.random.default_rng(k); i=Image.open(P(r)).convert('RGB'); w,h=i.size; isw=white(i); out=[]
    out.append(sq(i,(255,255,255)))                       # 0 whole
    c=min(w,h); out.append(i.crop(((w-c)//2,(h-c)//2,(w+c)//2,(h+c)//2)))   # 1 middle square, as the page does
    def shake(j):
        if g.random()<.5: j=j.transpose(Image.FLIP_LEFT_RIGHT)
        j=j.rotate(float(g.uniform(-14,14)),Image.BICUBIC,fillcolor=tuple(int(v) for v in np.asarray(j)[0,0]))
        a=g.uniform(.62,1); n=int(min(j.size)*a**.5); x=int(g.integers(0,j.width-n+1)); y=int(g.integers(0,j.height-n+1)); j=j.crop((x,y,x+n,y+n))
        for E,l,u in((ImageEnhance.Brightness,.6,1.2),(ImageEnhance.Color,.6,1.3),(ImageEnhance.Contrast,.7,1.2)): j=E(j).enhance(float(g.uniform(l,u)))
        j=Image.fromarray(np.clip(np.asarray(j,'f4')*g.uniform([.9,.95,.8],[1.05,1.02,1.08]),0,255).astype('u1'))
        if g.random()<.4: j=j.filter(ImageFilter.GaussianBlur(float(g.uniform(.4,1.4))))
        return j
    out.append(shake(sq(i,(255,255,255))))                # 2 shaken
    for _ in range(2):                                    # 3..5 at home
        if isw and rooms:
            m,share=cut(i)
            if share>.08:
                b=Image.open(rooms[int(g.integers(len(rooms)))]).convert('RGB'); z=float(g.uniform(.35,1)); n=int(min(b.size)*z); x=int(g.integers(0,b.width-n+1)); y=int(g.integers(0,b.height-n+1))
                b=b.crop((x,y,x+n,y+n)).resize((288,288)).filter(ImageFilter.GaussianBlur(float(g.uniform(0,2.2))))
                box=m.getbbox() or (0,0,w,h); p=i.crop(box); q=m.crop(box); f=float(g.uniform(.55,1.05))*288/max(p.size); size=(max(8,int(p.width*f)),max(8,int(p.height*f)))
                p=p.resize(size); q=q.resize(size); b.paste(p,(int(g.uniform(-.05,1.05)*(288-size[0])),int(g.uniform(-.05,1.05)*(288-size[1]))),q); out.append(shake(b)); continue
        out.append(shake(sq(i,(255,255,255))))
    return np.stack([np.asarray(v.resize((224,224),Image.BILINEAR),'f4') for v in out]), isw
# Photos that run to the edge are the rooms. Those with a plain edge are not.
def busy(k):
    a=np.asarray(Image.open(P(rows[k])).convert('RGB').resize((32,32)),'f4'); e=np.concatenate([a[0],a[-1],a[:,0],a[:,-1]]); return e.std(0).mean()>34
with ThreadPoolExecutor(4) as ex: rooms=[P(rows[k]) for k,b in enumerate(ex.map(busy,range(len(rows)))) if b]
print(len(rooms),'rooms'); t=time.time(); F=[];L=[];W=[]
mean,std=(np.array([127.]*3,'f4'),np.array([128.]*3,'f4'))
with ProcessPoolExecutor(4,mp_context=mp.get_context('fork')) as ex:
    list(ex.map(int,range(8))); s=ort.InferenceSession(S+'/lite0.onnx',o,providers=['CPUExecutionProvider'])
    for at in range(0,len(rows),64):
        got=list(ex.map(views,range(at,min(at+64,len(rows))),chunksize=8)); x=np.concatenate([a for a,_ in got]); x=((x-mean)/std).transpose(0,3,1,2)
        f,l=[np.concatenate(z) for z in zip(*[s.run(['feat','logits'],{'x':x[j:j+64]}) for j in range(0,len(x),64)])]
        F.append(f.reshape(len(got),-1,1280).astype('f2')); W+= [b for _,b in got]
        if at%3200==0: print(at,round(time.time()-t),'s',flush=True)
np.savez(S+'/feat.npz',f=np.concatenate(F),white=np.array(W)); open(S+'/rows.tsv','w',encoding='utf8').write('\n'.join('\t'.join(r) for r in rows)); print('done',round(time.time()-t))
