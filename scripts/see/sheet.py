import sys,hashlib; from PIL import Image,ImageDraw
S=sys.argv[1]; rows=[l.split('\t') for l in open(S+'/photos.tsv',encoding='utf8').read().split('\n')]; ks=sys.argv[3].split(','); N=14
o=Image.new('RGB',(N*110,len(ks)*122),'white'); d=ImageDraw.Draw(o)
for r,k in enumerate(ks):
    d.text((2,r*122),k,fill='red')
    for c,x in enumerate([x for x in rows if x[0]==k][::3][:N]):
        i=Image.open(S+'/img/'+hashlib.sha1(x[2].encode()).hexdigest()[:16]+'.jpg').convert('RGB'); i.thumbnail((106,106)); o.paste(i,(c*110,r*122+12))
o.save(sys.argv[2])
