"""Everyday photos from Open Images (photos CC BY 2.0, boxes CC BY 4.0): what a phone sees at home, not what a shop shows.
Writes real.tsv (part, things, file) and small cut-outs in real/. The photos stay here, only the trained numbers go to the site.
Part "train" is for training. Part "test" comes from the photos Open Images itself keeps aside, and is never trained on."""
import sys, os, io, csv, random, urllib.request, collections, time
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S=sys.argv[1]; D=S+'/oi'; os.makedirs(D,exist_ok=True); os.makedirs(S+'/real',exist_ok=True)
WEB='https://storage.googleapis.com/openimages/'
FILES={'classes.csv':WEB+'v7/oidv7-class-descriptions-boxable.csv','valbox.csv':WEB+'v5/validation-annotations-bbox.csv','testbox.csv':WEB+'v5/test-annotations-bbox.csv','trainbox.csv':WEB+'v6/oidv6-train-annotations-bbox.csv'}
# Their name = our names. Where theirs is wider, each of ours counts as right.
MAP='''Mobile phone=phone|Tablet computer=tablet|Laptop=laptop|Computer monitor=monitor,tv,desktop computer|Television=tv,monitor|Computer keyboard=keyboard|Computer mouse=mouse|Headphones=headphones|Camera=camera|Watch=watch,smart watch
Remote control=remote control|Calculator=calculator|Microphone=microphone|Printer=printer|Flashlight=torch|Light bulb=light bulb|Refrigerator=refrigerator|Washing machine=washing machine|Dishwasher=dishwasher|Microwave oven=microwave|Oven=oven|Gas stove=oven
Mechanical fan=fan|Hair dryer=hair dryer|Coffeemaker=coffee machine|Kettle=kettle|Toaster=toaster|Blender=blender|Mixer=stand mixer|Toothbrush=toothbrush|Frying pan=frying pan|Kitchen knife=knife|Knife=knife|Plate=plate|Bowl=bowl|Mug=mug|Coffee cup=mug|Wine glass=drinking glass
Teapot=teapot|Fork=cutlery|Spoon=cutlery|Cutting board=cutting board|Couch=sofa|Studio couch=sofa|Loveseat=sofa,armchair|Sofa bed=sofa|Chair=dining chair,armchair,office chair,gaming chair,camping chair|Stool=bar stool|Kitchen & dining room table=dining table|Coffee table=coffee table|Desk=desk
Bed=bed|Pillow=pillow,cushion|Curtain=curtains|Lamp=table lamp|Mirror=mirror|Wardrobe=wardrobe|Closet=wardrobe|Bookcase=bookshelf|Nightstand=nightstand|Vase=vase|Candle=candle|Wall clock=wall clock|Picture frame=wall art|Flowerpot=plant pot,plant|Houseplant=plant,plant pot|Towel=towel|Waste container=trash can
Shirt=shirt,t shirt,polo shirt|Suit=blazer|Jacket=jacket|Coat=jacket|Jeans=jeans|Trousers=trousers,jeans|Shorts=shorts|Dress=dress|Skirt=skirt|Miniskirt=skirt|Swimwear=swimsuit|Sock=socks|Footwear=sneakers,boots,loafers,sandals,football boots,slippers,high heels|Boot=boots|Sandal=sandals,slippers|High heels=high heels
Handbag=handbag|Backpack=backpack|Belt=belt|Scarf=scarf|Glove=gloves,boxing gloves|Tie=tie|Sunglasses=sunglasses|Glasses=glasses|Necklace=necklace|Earrings=earrings|Earring=earrings|Suitcase=suitcase|Umbrella=umbrella|Perfume=perfume|Lipstick=lipstick|Infant bed=crib|Diaper=diapers|Teddy bear=teddy bear|Doll=doll
Bicycle=bicycle|Stationary bicycle=exercise bike|Treadmill=treadmill|Dumbbell=dumbbells|Football=football|Tennis racket=tennis racket|Tent=tent|Skateboard=skateboard|Helmet=helmet|Bicycle helmet=helmet|Drill (Tool)=drill|Screwdriver=screwdriver|Hammer=hammer|Ladder=ladder|Tire=tyre,wheel rim|Car=car|Motorcycle=motorcycle
Guitar=guitar|Piano=piano|Musical keyboard=piano|Violin=violin|Drum=drum|Book=book|Pen=pen|Dog bed=pet bed|Cat furniture=cat tree|Wheelchair=wheelchair|Swimming pool=swimming pool'''
# Things the scanner does not know. It should learn to stay silent.
NONE='Tree,Building,House,Person,Man,Woman,Human face,Human hand,Dog,Cat,Bird,Horse,Food,Fruit,Sandwich,Cake,Boat,Airplane,Train,Bus,Truck,Window,Door,Stairs,Sculpture,Toilet,Sink,Bathtub,Street light,Fish,Pizza,Salad,Tower,Insect,Flag,Poster,Tap,Scissors,Box,Tin can'.split(',')
MOST={'train':260,'test':60}
kinds={l.split('|')[0] for l in open(S+'/kinds.txt',encoding='utf8') if l.strip()}
to={}
for part in MAP.replace('\n','|').split('|'):
    a,b=part.split('='); to[a]=b; assert set(b.split(','))<=kinds,part
def fetch(u,f):
    if not os.path.exists(f): urllib.request.urlretrieve(u,f+'.part'); os.rename(f+'.part',f)
with ThreadPoolExecutor(4) as ex: list(ex.map(lambda n:fetch(FILES[n],D+'/'+n),FILES))
code={r[0]:r[1] for r in csv.reader(open(D+'/classes.csv',encoding='utf8')) if len(r)>1}
want={c:n for c,n in code.items() if n in to or n in NONE}; print('not in Open Images:',sorted((set(to)|set(NONE))-set(want.values())))
pick=[]
for part,files in(('train',['trainbox.csv']),('test',['valbox.csv','testbox.csv'])):
    per=collections.defaultdict(dict)
    for f in files:
        folder={'trainbox.csv':'train','valbox.csv':'validation','testbox.csv':'test'}[f]
        for line in open(D+'/'+f):
            r=line.split(',',13)
            n=want.get(r[2])
            if not n or r[3]!='1' or r[9]=='1' or r[10]=='1' or r[11]=='1' or r[12][:1]=='1': continue   # cut off, a group, a drawing, seen from inside
            x0,x1,y0,y1=map(float,r[4:8]); a=(x1-x0)*(y1-y0)
            if a>=.08 and a>per[n].get(r[0],(0,))[0]: per[n][r[0]]=(a,folder,x0,x1,y0,y1)
    share=collections.Counter(to.get(n,'') for n in per)
    for n,got in per.items():
        most=MOST[part]//(share[to[n]] if n in to else 6); ids=sorted(got); random.Random(n+part).shuffle(ids)
        pick+=[(part,to.get(n,''),i,*got[i][1:]) for i in ids[:most]]
print(len(pick),'chosen')
def cut(p):
    part,k,i,folder,x0,x1,y0,y1=p; f=f'{S}/real/{i}_{(k or "none").split(",")[0].replace(" ","-")}.jpg'
    if not os.path.exists(f):
        try:
            im=Image.open(io.BytesIO(urllib.request.urlopen(f'https://open-images-dataset.s3.amazonaws.com/{folder}/{i}.jpg',timeout=30).read())).convert('RGB')
            w,h=im.size; s=max((x1-x0)*w,(y1-y0)*h)*1.3; cx,cy=(x0+x1)/2*w,(y0+y1)/2*h
            im=im.crop((int(max(0,cx-s/2)),int(max(0,cy-s/2)),int(min(w,cx+s/2)),int(min(h,cy+s/2))))   # the thing and some of what stands around it
            if min(im.size)<64: return None
            im.thumbnail((288,288)); im.save(f,quality=88)
        except Exception: return None
    return part,k,os.path.basename(f)
t=time.time()
with ThreadPoolExecutor(24) as ex: rows=[r for r in ex.map(cut,pick) if r]
open(S+'/real.tsv','w').write('\n'.join('\t'.join(r) for r in rows)); print(len(rows),'photos',round(time.time()-t),'s')
for part in MOST:
    c=collections.Counter(k for p,k,_ in rows if p==part); print(part,len(c),'kinds; few:',[(k,n) for k,n in c.items() if n<(60 if part=='train' else 15)])
