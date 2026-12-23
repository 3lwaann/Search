import sys,json; import numpy as np
S=sys.argv[1]; d=np.load(S+'/feat.npz'); F=d['f'].astype('f4'); white=d['white']
rows=[l.split('\t') for l in open(S+'/rows.tsv',encoding='utf8').read().split('\n')]
names=[l.split('|')[0] for l in open(S+'/kinds.txt',encoding='utf8') if l.strip()]; ix={n:i for i,n in enumerate(names)}
y=np.array([ix[r[0]] for r in rows]); K=len(names)
h=lambda s:sum((i+1)*ord(c) for i,c in enumerate(s))%5
test=np.array([h(r[1])==0 for r in rows]); print(len(y),'photos',K,'kinds, test',test.sum())
def fit(X,Y,W,epochs=14,reg=2e-5,seed=0,smooth=.08):
    g=np.random.default_rng(seed); w=np.zeros((X.shape[1],K),'f4'); b=np.zeros(K,'f4'); m=[np.zeros_like(w),np.zeros_like(b)]; v=[np.zeros_like(w),np.zeros_like(b)]; t=0; n=len(X); B=512; steps=epochs*(n//B)
    for e in range(epochs):
        o=g.permutation(n)
        for s in range(0,n-B+1,B):
            j=o[s:s+B]; x=X[j]; z=x@w+b; z-=z.max(1,keepdims=True); p=np.exp(z); p/=p.sum(1,keepdims=True); p-=smooth/K; p[np.arange(B),Y[j]]-=1-smooth; p*=W[j][:,None]/B
            G=[x.T@p+reg*w,p.sum(0)]; t+=1; lr=.004*(.5+.5*np.cos(np.pi*t/steps))+1e-5
            for i,(q,a) in enumerate(((w,G[0]),(b,G[1]))):
                m[i]=.9*m[i]+.1*a; v[i]=.999*v[i]+.001*a*a; q-=lr*(m[i]/(1-.9**t))/(np.sqrt(v[i]/(1-.999**t))+1e-8)
    return w,b
def prob(X,w,b): z=X@w+b; z-=z.max(-1,keepdims=True); p=np.exp(z); return p/p.sum(-1,keepdims=True)
def flat(i): return F[i].reshape(-1,1280),np.repeat(y[i],F.shape[1])
cw=lambda i:(lambda c:np.clip((np.median(c[c>0])/np.maximum(c,1))**.5,.5,2))(np.bincount(y[i],minlength=K).astype('f4'))
def run(i,**k):
    X,Y=flat(i); return fit(X,Y,cw(i)[Y].astype('f4'),**k)
def score(p,yy): 
    o=np.argsort(-p,1)[:,:3]; return (o[:,0]==yy).mean(),(o==yy[:,None]).any(1).mean()
# Photos the others disagree with strongly are mostly wrong labels: a shop sells a case under "iphone".
tr=np.where(~test)[0]; fold=np.array([hash(rows[i][1])%4 for i in tr]); keep=np.ones(len(tr),bool)
for f in range(4):
    a,b=tr[fold!=f],tr[fold==f]; w=run(a,epochs=6); p=prob(F[b,:3],*w).mean(1); r=(p>p[np.arange(len(b)),y[b]][:,None]).sum(1); keep[fold==f]=(r<12)
print('kept',keep.sum(),'of',len(tr))
w,b=run(tr[keep]); te=np.where(test)[0]
two=lambda i:prob(F[i][:,[0,1]],w,b).mean(1)
p=two(te); print('studio, two views: first %.3f, in three %.3f'%score(p,y[te]))
wt=te[white[te]]; ph=prob(F[wt,3],w,b); print('at home (cut out): first %.3f, in three %.3f'%score(ph,y[wt]))
for th in(.3,.5): c=p.max(1)>=th; print(th,'shown for %.2f, right %.3f, home shown %.2f right %.3f'%(c.mean(),score(p[c],y[te][c])[0],(ph.max(1)>=th).mean(),score(ph[ph.max(1)>=th],y[wt][ph.max(1)>=th])[0]))
bad=[]
for k in range(K):
    j=y[te]==k
    if j.sum()>=3: a=score(p[j],y[te][j]); c=np.bincount(p[j].argmax(1),minlength=K); c[k]=0; bad.append((a[1],a[0],int(j.sum()),names[k],names[c.argmax()] if c.max() else ''))
for q in sorted(bad)[:45]: print('%.2f %.2f %d %s <- %s'%q)
np.savez(S+'/head_test.npz',w=w,b=b)
if len(sys.argv)>2:
    al=np.arange(len(y)); pp=prob(F[:,:3],w,b).mean(1); r=(pp>pp[al,y][:,None]).sum(1); a=al[r<12]; w,b=run(a,epochs=16); np.savez(S+'/head.npz',w=w,b=b); print('final on',len(a))
