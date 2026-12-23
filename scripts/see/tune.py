"""Teaches the whole model, not only its last layer, on shop photos and on everyday photos. Prints how often it is right on photos kept aside.
  tune.py FOLDER pack          photos into one file
  tune.py FOLDER clean         leaves out shop photos with a wrong name
  tune.py FOLDER train [n]     n rounds, writes tuned.npz
  tune.py FOLDER test          the numbers, from tuned.npz"""
import sys,os,hashlib,time; S=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
import numpy as np, torch, torch.nn.functional as F
from PIL import Image
from fold import W as BASE, layers
torch.manual_seed(0); torch.set_flush_denormal(True); torch.set_num_threads(4); N=256; OUT=224
names=[l.split('|')[0] for l in open(S+'/kinds.txt',encoding='utf8') if l.strip()]; ix={n:i for i,n in enumerate(names)}; K=len(names)+1   # the last one is "something else"
h=lambda s:sum((i+1)*ord(c) for i,c in enumerate(s))%5

def rows():
    """file, set of right answers, part, kind of photo"""
    out=[]
    for l in open(S+'/photos.tsv',encoding='utf8').read().split('\n'):
        k,shop,url,_=l.split('\t'); f=S+'/img/'+hashlib.sha1(url.encode()).hexdigest()[:16]+'.jpg'
        if os.path.exists(f): out.append((f,[ix[k]],'test' if h(shop)==0 else 'train','shop'))
    for l in open(S+'/real.tsv',encoding='utf8').read().split('\n'):
        p,k,f=l.split('\t'); out.append((S+'/real/'+f,[ix[x] for x in k.split(',')] if k else [K-1],p,'real'))
    return out
def cutout(i):
    """Which part of a photo with a white edge is the product. None if the photo has no white edge."""
    from scipy.ndimage import label
    a=np.asarray(i); 
    if min(int(a[y,x].min()) for y in(0,-1) for x in(0,-1))<=240: return None
    l,_=label(a.min(2)>234); edge=np.unique(np.concatenate([l[0],l[-1],l[:,0],l[:,-1]])); m=~np.isin(l,edge[edge>0])
    return m if .04<m.mean()<.92 else None
def one(r):
    i=Image.open(r[0]).convert('RGB'); i.thumbnail((N,N)); 
    if max(i.size)<N: k=N/max(i.size); i=i.resize((max(1,round(i.width*k)),max(1,round(i.height*k))),Image.BICUBIC)
    m=cutout(i) if r[3]=='shop' else None; x,y=(N-i.width)//2,(N-i.height)//2
    c=np.full((N,N,3),255,'u1'); c[y:y+i.height,x:x+i.width]=np.asarray(i); q=np.zeros((N,N),'u1')
    if m is not None: q[y:y+i.height,x:x+i.width]=m*255
    return c,q,(i.width,i.height),m is not None
def pack():
    from concurrent.futures import ProcessPoolExecutor
    R=rows(); n=len(R); P=np.lib.format.open_memmap(S+'/pix.npy','w+','u1',(n,N,N,3)); M=np.lib.format.open_memmap(S+'/mask.npy','w+','u1',(n,N//2,N//2)); size=np.zeros((n,2),'i4'); has=np.zeros(n,bool)
    with ProcessPoolExecutor(4) as ex:
        for i,(c,q,s,g) in enumerate(ex.map(one,R,chunksize=32)): P[i]=c; M[i]=q[::2,::2]; size[i]=s; has[i]=g
    Y=np.zeros((n,K),bool)
    for i,r in enumerate(R): Y[i,r[1]]=True
    np.savez(S+'/meta.npz',size=size,has=has,y=Y,test=np.array([r[2]=='test' for r in R]),real=np.array([r[3]=='real' for r in R]))
    print(n,'photos,',has.sum(),'can be cut out')

class Net(torch.nn.Module):
    """The model with its averages already folded in, so what is trained is exactly what the phone runs."""
    def __init__(s,w=None):
        super().__init__(); w=w or {}; s.p=torch.nn.ParameterDict(); s.ls=layers
        for l in layers:
            if l['kind'] in('conv','depth'):
                n=l['name']; k,b=(w[n+'.k'],w[n+'.b']) if n+'.k' in w else BASE[n]; s.p[n+'_k']=torch.nn.Parameter(torch.tensor(np.array(k,'f4')).contiguous(memory_format=torch.channels_last)); s.p[n+'_b']=torch.nn.Parameter(torch.tensor(np.array(b,'f4')))
        s.w=torch.nn.Parameter(torch.tensor(w['w']) if 'w' in w else torch.zeros(1280,K)); s.b=torch.nn.Parameter(torch.tensor(w['b']) if 'b' in w else torch.zeros(K)); s.stop=''; s.fast=False
    def deep(s,x,drop=0.):
        x=x.contiguous(memory_format=torch.channels_last); keep=None; bi=0; free=not s.stop; g=torch.is_grad_enabled(); torch.set_grad_enabled(g and free); short=torch.autocast('cpu',torch.bfloat16,enabled=s.fast); short.__enter__()
        for l in s.ls:
            n=l['name']
            if l['kind']=='start':
                if n==s.stop: torch.set_grad_enabled(g); short.__exit__(None,None,None); short=None; x=x.float()
                keep=x; continue
            if l['kind']=='end':
                if l['skip']:
                    bi+=1
                    if s.training and drop: x=x*(torch.rand(len(x),1,1,1)>=drop*bi/9)/(1-drop*bi/9)
                    x=x+keep
                continue
            k,b=s.p[n+'_k'],s.p[n+'_b']; z=k.shape[-1]; t=max((-(-x.shape[-1]//l['stride'])-1)*l['stride']+z-x.shape[-1],0)
            if t: x=F.pad(x,(t//2,t-t//2,t//2,t-t//2))
            x=F.conv2d(x,k,b,l['stride'],groups=len(k) if l['kind']=='depth' else 1)
            if l['relu']: x=x.clamp(0,6)
        torch.set_grad_enabled(g)
        if short: short.__exit__(None,None,None)
        return x.float().mean((2,3))
    def forward(s,x,drop=0.):
        f=s.deep(x,drop); return (F.dropout(f,.2) if s.training else f)@s.w+s.b
    def save(s,f):
        o={'w':s.w.detach().numpy(),'b':s.b.detach().numpy()}
        for n,v in s.p.items(): o[n[:-2]+'.'+n[-1]]=v.detach().numpy()
        np.savez(f,**o)

class Data:
    def __init__(s):
        s.P=np.load(S+'/pix.npy',mmap_mode='r'); s.M=np.load(S+'/mask.npy',mmap_mode='r'); m=np.load(S+'/meta.npz'); s.size,s.has,s.y,s.test,s.real=[m[k] for k in('size','has','y','test','real')]
        s.bg=np.where(s.real&~s.test)[0]; s.bgt=np.where(s.real&s.test&s.y[:,-1])[0]
    def pic(s,i): return torch.from_numpy(s.P[i]).permute(0,3,1,2).float()
def rnd(n,a,b,g): return torch.rand(n,generator=g)*(b-a)+a
def warp(x,side,cx,cy,turn,flip,wide,mode='border'):
    """Cuts a turned square out of each picture. side and centre are parts of the picture's own side."""
    c,s=torch.cos(turn),torch.sin(turn); f=torch.where(flip,-1.,1.); A=torch.stack([torch.stack([side*wide*c*f,-side*s,cx*2-1],1),torch.stack([side*wide*s*f,side*c,cy*2-1],1)],1)
    return F.grid_sample(x,F.affine_grid(A,(len(x),x.shape[1],OUT,OUT),align_corners=False),mode='bilinear',padding_mode=mode,align_corners=False)
def shaken(d,i,g,home=.6,small=OUT):
    """Every photo a little different each time. Cut-out products are laid on pieces of everyday photos."""
    n=len(i); x=d.pic(i); wh=torch.tensor(d.size[i]).float()/N; lo,hi=wh.min(1)[0],wh.max(1)[0]; flip=torch.rand(n,generator=g)<.5; turn=rnd(n,-.26,.26,g)*(torch.rand(n,generator=g)<.7); wide=torch.exp(rnd(n,-.15,.15,g))
    z=torch.rand(n,generator=g); side=torch.exp(torch.log(lo*.6)*(1-z)+torch.log(hi)*z); room=(wh-side[:,None]).clamp(min=0)/2
    c=.5+room*(torch.rand(n,2,generator=g)*2-1)+rnd(2*n,-.04,.04,g).view(n,2); out=warp(x,side,c[:,0],c[:,1],turn,flip,wide)
    lay=torch.from_numpy(d.has[i])&(torch.rand(n,generator=g)<home); j=torch.where(lay)[0]
    if len(j):
        b=d.pic(np.sort(d.bg[torch.randint(len(d.bg),(len(j),),generator=g).numpy()])); out[j]=laid(x[j],torch.from_numpy(d.M[i[j.numpy()]]).float()[:,None]/255,b,wh[j],g,flip[j],turn[j],wide[j])
    out=out*rnd(n,.6,1.25,g)[:,None,None,None]*(1+(torch.rand(n,3,generator=g)-.5)*torch.tensor([.2,.1,.3]))[:,:,None,None]; mean=out.mean((1,2,3),keepdim=True); out=(out-mean)*rnd(n,.7,1.25,g)[:,None,None,None]+mean
    grey=out.mean(1,keepdim=True); out=(out-grey)*rnd(n,.5,1.35,g)[:,None,None,None]+grey
    soft=torch.where(torch.rand(n,generator=g)<.2)[0]
    if len(soft): out[soft]=F.interpolate(F.interpolate(out[soft],scale_factor=float(rnd(1,.35,.7,g)),mode='bilinear',antialias=True),(OUT,OUT),mode='bilinear')
    if small<OUT: out=F.interpolate(out,(small,small),mode='bilinear',antialias=True)
    return (out.clamp(0,255)-127)/128
def laid(x,m,b,wh,g,flip,turn,wide):
    n=len(x); m=F.interpolate(m,(N,N),mode='bilinear'); side=rnd(n,.85,1.7,g); c=.5+rnd(2*n,-.22,.22,g).view(n,2)*(side[:,None]-.6).clamp(min=0); q=warp(torch.cat([x,m*255],1),side,c[:,0],c[:,1],turn,flip,wide,'zeros'); a=(q[:,3:]/255).clamp(0,1)
    back=warp(b,rnd(n,.3,.8,g),rnd(n,.4,.6,g),rnd(n,.4,.6,g),torch.zeros(n),torch.rand(n,generator=g)<.5,torch.ones(n)); return a*q[:,:3]*rnd(n,.75,1.,g)[:,None,None,None]+(1-a)*back
def two(d,i):
    """The two views the page takes: the middle square, and the whole photo on white."""
    x=d.pic(i); wh=torch.tensor(d.size[i]).float()/N; n=len(i); o=torch.zeros(n); q=torch.full((n,),.5); f=torch.zeros(n,dtype=torch.bool); e=torch.ones(n)
    return [(warp(x,s,q,q,o,f,e)-127)/128 for s in(wh.min(1)[0],wh.max(1)[0])]
@torch.no_grad()
def answers(net,d,idx,home=False):
    net.eval(); out=[]; g=torch.Generator().manual_seed(1)
    for s in range(0,len(idx),64):
        i=idx[s:s+64]
        if home:
            n=len(i); b=d.pic(np.sort(d.bgt[torch.randint(len(d.bgt),(n,),generator=g).numpy()])); x=laid(d.pic(i),torch.from_numpy(d.M[i]).float()[:,None]/255,b,None,g,torch.zeros(n,dtype=torch.bool),torch.zeros(n),torch.ones(n)); vs=[(x-127)/128]
        else: vs=two(d,i)
        out.append(sum(net(v).softmax(1) for v in vs)/len(vs))
    return torch.cat(out).numpy()
def report(net,d,full=False,every=1):
    T=np.where(d.test)[0][::every]; known=T[~d.y[T,-1]]; no=T[d.y[T,-1]]; res={}
    for name,idx,home in(('shop',known[~d.real[known]],0),('laid on rooms',known[~d.real[known]&d.has[known]],1),('everyday',known[d.real[known]],0),('unknown',no,0)):
        p=answers(net,d,idx,home)[:,:K-1] if len(idx) else np.zeros((0,K-1)); y=d.y[idx,:K-1]; o=np.argsort(-p,1)[:,:3]; r=np.take_along_axis(y,o,1); t=p.max(1); res[name]=(p,y,idx)
        if name=='unknown': print('  %-14s %5d photos; speaks up at .3 %.2f, .4 %.2f, .5 %.2f, .6 %.2f'%(name,len(idx),*[(t>=q).mean() for q in(.3,.4,.5,.6)])); continue
        print('  %-14s %5d photos; first %.3f, in three %.3f;'%(name,len(idx),r[:,0].mean(),r.any(1).mean()),' '.join('at %.1f speaks %.2f right %.2f'%(q,(t>=q).mean(),r[t>=q,0].mean()) for q in(.3,.4,.5,.6)),flush=True)
    return res

if __name__=='__main__':
    do=sys.argv[2]
    if do=='pack': pack()
    if do=='clean':
        d=Data(); net=Net().eval(); t=time.time(); f=[]
        with torch.no_grad():
            for s in range(0,len(d.y),128): f.append(net.deep(two(d,np.arange(s,min(s+128,len(d.y))))[1]))
        f=torch.cat(f); print('looked at all',round(time.time()-t),'s'); Y=torch.from_numpy(d.y); keep=np.ones(len(f),bool); fold=torch.randint(4,(len(f),),generator=torch.Generator().manual_seed(3)); tr=torch.from_numpy(~d.test)
        for q in range(4):
            a=torch.where(tr&(fold!=q))[0]; w=torch.zeros(1280,K,requires_grad=True); b=torch.zeros(K,requires_grad=True); opt=torch.optim.AdamW([w,b],.004)
            for e in range(6):
                for j in a[torch.randperm(len(a))].split(512): l=(f[j]@w+b).log_softmax(1).masked_fill(~Y[j],-1e9).logsumexp(1).neg().mean(); opt.zero_grad(); l.backward(); opt.step()
            j=torch.where(fold==q)[0]; p=(f[j]@w+b).detach(); best=p.masked_fill(~Y[j],-1e9).max(1,keepdim=True)[0]; keep[j.numpy()]=((p>best).sum(1)<10).numpy()
        keep|=d.real; np.save(S+'/keep.npy',keep); print('left out',(~keep&~d.test).sum(),'of',(~d.real&~d.test).sum(),'shop photos,',round(time.time()-t),'s')
    if do=='train':
        d=Data(); epochs=int(sys.argv[3]) if len(sys.argv)>3 else 8; B=64; net=Net(); net.stop='b5'; net.fast=True; g=torch.Generator().manual_seed(5)
        keep=np.load(S+'/keep.npy'); tr=np.where(~d.test&keep)[0]; Y=torch.from_numpy(d.y); c=(d.y[tr]/d.y[tr].sum(1,keepdims=True)).sum(0); cw=np.clip((np.median(c)/np.maximum(c,1))**.5,.5,2); weight=torch.tensor((d.y*cw).sum(1)/d.y.sum(1)).float()
        head=[net.w,net.b]; body=[v for n,v in net.p.items()]; opt=torch.optim.AdamW([{'params':body,'lr':1.,'k':3e-4,'weight_decay':1e-2},{'params':head,'lr':1.,'k':3e-3,'weight_decay':1e-2}],betas=(.9,.99)); steps=epochs*(len(tr)//B); n=0; t=time.time(); print(len(tr),'photos,',steps,'steps',flush=True)
        slow={k:v.detach().clone() for k,v in net.named_parameters()}
        for e in range(epochs):
            net.train(); o=tr[torch.randperm(len(tr),generator=g).numpy()]; tot=0.
            for s in range(0,len(o)-B+1,B):
                i=np.sort(o[s:s+B]); warm=min(1,n/300); f=warm*(.5+.5*np.cos(np.pi*n/steps))+.01
                for z in opt.param_groups: z['lr']=z['k']*f
                lp=net(shaken(d,i,g,small=176 if e<epochs*.6 else OUT),.1).log_softmax(1); y=Y[i]; right=lp.masked_fill(~y,-1e9).logsumexp(1); loss=-((.92*right+.08*lp.mean(1))*weight[i]).mean()
                opt.zero_grad(set_to_none=True); loss.backward(); torch.nn.utils.clip_grad_norm_(net.parameters(),5.); opt.step(); n+=1; tot+=loss.item(); a=min(.998,n/(n+50))
                with torch.no_grad():
                    for k,v in net.named_parameters(): slow[k].lerp_(v,1-a)
                if n in(20,100,400) or n%1000==0: print('step',n,'%.2f s each'%((time.time()-t)/n),flush=True)
            print('round',e+1,'loss %.3f'%(tot/(len(o)//B)),round(time.time()-t),'s',flush=True)
            fast={k:v.detach().clone() for k,v in net.named_parameters()}
            with torch.no_grad():
                for k,v in net.named_parameters(): v.copy_(slow[k])
            net.save(S+'/tuned.npz'); report(net,d,every=1 if e==epochs-1 else 4)
            with torch.no_grad():
                for k,v in net.named_parameters(): v.copy_(fast[k])
    if do=='test':
        d=Data(); net=Net(dict(np.load(S+'/tuned.npz'))); r=report(net,d); np.savez(S+'/answers.npz',**{k.replace(' ','_')+'_'+a:v for k,q in r.items() for a,v in zip('pyi',q)})
        for part in('everyday','shop'):
            p,y,_=r[part]; top=p.argmax(1); bad=[]
            for k in range(K-1):
                j=y[:,k]&(y.sum(1)==y[y[:,k]].sum(1).min() if y[:,k].any() else False)
                if j.sum()>=5: c=np.bincount(top[j],minlength=K-1); ok=y[j][np.arange(j.sum()),top[j]].mean(); c[k]=0; bad.append((ok,int(j.sum()),names[k],', '.join(f'{names[z]} {c[z]}' for z in np.argsort(-c)[:3] if c[z])))
            print(part); [print('  %.2f of %d %s <- %s'%b) for b in sorted(bad)[:50]]
