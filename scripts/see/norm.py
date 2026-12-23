import sys,re,hashlib; import numpy as np, onnxruntime as ort; from PIL import Image
S=sys.argv[1]; lab=dict((int(a),b.strip().strip("'\",")) for a,b in re.findall(r"(\d+): ([^\n]*)\n",open(S+'/package/dist/imagenet_classes.js').read()))
s=ort.InferenceSession(S+'/lite0.onnx',providers=['CPUExecutionProvider']); rows=[l.split('\t') for l in open(S+'/rows.tsv',encoding='utf8').read().split('\n')]
want={'guitar':'guitar','laptop':'laptop|notebook','mug':'mug|cup','sunglasses':'sunglass','teapot':'teapot','jeans':'jean','sofa':'couch|sofa','backpack':'backpack|rucksack','umbrella':'umbrella','washing machine':'washer','football':'soccer','ladder':'ladder|staircase'}
F={'imagenet':lambda a:(a/255-[.485,.456,.406])/[.229,.224,.225],'half':lambda a:(a-127)/128,'imagenet bgr':lambda a:(a[...,::-1]/255-[.485,.456,.406])/[.229,.224,.225],'half bgr':lambda a:(a[...,::-1]-127)/128}
X={}
for k in want:
    r=[x for x in rows if x[0]==k][:40]; X[k]=[]
    for x in r:
        i=Image.open(S+'/img/'+hashlib.sha1(x[2].encode()).hexdigest()[:16]+'.jpg').convert('RGB'); m=max(i.size); b=Image.new('RGB',(m,m),'white'); b.paste(i,((m-i.width)//2,(m-i.height)//2)); X[k].append(np.asarray(b.resize((224,224),Image.BICUBIC),'f4'))
for n,f in F.items():
    out=[]
    for k,w in want.items():
        l=s.run(['logits'],{'x':np.stack([f(a) for a in X[k]]).astype('f4').transpose(0,3,1,2)})[0]; top=l.argmax(1); out.append(np.mean([bool(re.search(w,lab[int(t)])) for t in top]))
    print(n,round(float(np.mean(out)),3),dict(zip(want,[round(float(v),2) for v in out])))
f=s.run(['feat'],{'x':F['half'](X['guitar'][0]).astype('f4').transpose(2,0,1)[None]})[0]; print('feat',f.min(),f.max(),f.mean(),(f==0).mean())
