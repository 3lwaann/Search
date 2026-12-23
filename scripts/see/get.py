import sys,os,io,hashlib,time,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S=sys.argv[1]; os.makedirs(S+'/img',exist_ok=True); Image.MAX_IMAGE_PIXELS=40_000_000
rows=[l.split('\t') for l in open(S+'/photos.tsv',encoding='utf8').read().split('\n')]
def one(r):
    url=r[2]; f=S+'/img/'+hashlib.sha1(url.encode()).hexdigest()[:16]+'.jpg'
    if os.path.exists(f): return 1
    if 'shopify' in url: url=url+('&' if '?' in url else '?')+'width=288'
    try:
        q=urllib.request.Request(url,headers={'User-Agent':'SadafBot/0.1 (price search)','Accept':'image/jpeg,image/png,image/webp'})
        b=urllib.request.urlopen(q,timeout=25).read(6_000_000)
        im=Image.open(io.BytesIO(b)); im.load()
        if im.mode in('P','LA','RGBA'):
            im=im.convert('RGBA'); bg=Image.new('RGBA',im.size,(255,255,255,255)); bg.alpha_composite(im); im=bg
        im=im.convert('RGB'); im.thumbnail((288,288)); im.save(f,quality=88); return 1
    except Exception as e: return 0
t=time.time()
with ThreadPoolExecutor(8) as ex: ok=sum(ex.map(one,rows))
print(ok,'of',len(rows),round(time.time()-t),'s')
