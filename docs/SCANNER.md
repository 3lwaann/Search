# The scanner

The scanner looks for a barcode, then for text, then at the thing itself. This page is about the last one: it knows 227 everyday things by their looks. It runs on the phone, so the photo never leaves it.

## How often it is right

Measured on 23 December 2026, on photos it was never trained on. It speaks only when it is at least 45% sure (`SURE` in `src/lib/see.ts`). The live camera asks for 50%, twice in a row.

| Photos | How many | Speaks | First guess right when it speaks | Right thing among the guesses shown |
|---|---|---|---|---|
| Everyday photos (132 of the things) | 5,721 | 79% | 84% | 91% |
| Photos from shops it had never seen (all things) | 3,694 | 59% | 72% | 80% |
| Products cut out and laid on photos of rooms | 2,291 | 57% | 74% | 80% |
| Things it does not know: dogs, trees, food | 381 | 17%, always wrong | | |

- The everyday photos show the thing large and in the middle. A messy photo from far away does worse.
- Some words are wide. A photo marked only "chair" counts as right for every kind of chair.
- For 95 things there are only shop photos, so nobody has measured those at home.
- Weak spots: desk and nightstand, kettle and teapot, sandals and high heels, microwave and oven, watch and smart watch. Garden hoses, ties, washing machines and beds in shop photos are often wrong.

## What it is made of

- The model is EfficientNet-Lite0 by ML Illustrated (Apache 2.0). All but its first layers were trained further here.
- 13,780 photos from shops in the catalogue and 26,232 cut-outs from Open Images (photos CC BY 2.0, boxes CC BY 4.0). No photo is in this repository, only the trained numbers.
- One extra answer means "something else". It is how the scanner learns to stay silent.
- `public/see/things.bin` is 3.8 MB. A photo takes about 70 ms on the machine it was made on.

## Making it again

It takes about an hour and a half on four processors and 25 GB of disk.

```bash
W=~/see && mkdir -p $W/dl && cp scripts/see/kinds.txt $W/
python3 -m venv $W/venv && $W/venv/bin/pip install numpy scipy pillow torch
$W/venv/bin/pip download efficientnet_lite0_pytorch_model --no-deps -d $W/dl && unzip -q $W/dl/*.whl -d $W/x
P="$W/venv/bin/python -I"

npx tsx --conditions=react-server scripts/see/pick.mts $W   # picks shop photos, needs npm run pack first
$P scripts/see/get.py $W                                    # downloads them small, 8 minutes
$P scripts/see/real.py $W                                   # everyday photos, 8 minutes
$P scripts/see/tune.py $W pack                              # all photos into one file
$P scripts/see/tune.py $W clean                             # leaves out photos with a wrong name, 12 minutes
$P scripts/see/tune.py $W train 5                           # 1 hour
$P scripts/see/tune.py $W test                              # the numbers above, and the weak spots
$P scripts/see/export.py $W public/see/things.bin
$P scripts/see/views.py $W $W/v.raw && npx tsx scripts/see/par.mts $W/v.raw   # page code against training code
```

- `src/lib/things.ts` and `scripts/see/kinds.txt` must have the same things in the same order.
- `sheet.py $W out.png "ladder,umbrella"` shows the shop photos of some things, to check their names by eye.

## Ideas

- More rounds. The fifth round still helped a little.
- Join things that look the same.
- Real photos from phones in Bahrain, for the things Open Images does not have.
