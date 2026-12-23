# Handoff

Written on 23 December 2026, 8:45 in the morning in Bahrain. It says what Sadaf is, where the work stopped and what comes next. Give this file to a new session, or to a developer, and they can go on from here.

## In short

- The site is finished enough to use, and everything finished is on `main`.
- It is **not online yet**. Only the owner can connect it to Vercel (step 1 below).
- One thing is half done: the scanner that recognises an object by its looks. It is on the branch `claude/dazzling-goodall-mjlvtt`, not on `main`.

## What it is

Sadaf (صدف) is a price search for Bahrain. You type, say, scan or paste what you want, in English or Arabic. It shows the prices of all stores in dinars, the cheapest first. It costs nothing to run: no paid service, no database, no accounts.

| Page | What it does |
|---|---|
| `/` | Search box, everyday things with a photo and a price |
| `/search` | Prices, cheapest first. Switch: Bahrain, Gulf, World, All |
| `/used` | Used cars, phones, laptops, consoles and links to the used markets |
| `/scan` | Barcode and text from the camera or a photo, read on the phone itself |
| `/list` | Many things at once, the cheapest store for each and the total |
| `/saved` | Saved things and how their price changed |
| `/stores` | All stores |

## Numbers

| | |
|---|---|
| Stores with products | 10,542 (696 in Bahrain, 1,159 in the Gulf, 8,687 in the world) |
| Products | 1,712,176, of which 1,632,782 have a price |
| Newest prices | Full robot run 51228706525, finished 23 December, 05:11 UTC |
| New in that run | Jarir 4,485 prices, Mamas & Papas 8,999, Boutiqaat 1,548 |
| Tests | 338 pass on `main` |
| Speed | 948 test searches took 123 seconds before, 12 now |
| Size on the server | Index 175 MB. Free Vercel allows 250 MB for the whole function |

## Where the work stopped

**Finished and on `main`, the last change:** 60 more everyday Arabic words (كنزة, شمعة, قفازات, خوذة...), sunglasses and solar power are no longer read as "umbrella", "العاب PS5" finds games, and baby searches no longer open on quilts and soap.

All GitHub checks on `main` passed.

**Half done, on the branch only:** the scanner that recognises a thing without text or barcode, like a chair or a shoe. The last commit there is "Scanner sees things by their looks (unfinished)".

| Part | State |
|---|---|
| Code that runs on the phone (`src/lib/see.ts`) | Works. On 61 photos it gave another answer than the training code only once. About 73 ms a photo on this machine |
| Scanner page and prices for what it sees (`Scanner.tsx`, `/api/read?things=`) | Written, passes the type check. Not yet tried in a browser |
| List of 227 things in English and Arabic (`src/lib/things.ts`) | Done |
| Training, first try | Too weak: 45% right on the first guess, 59% within three guesses, on shops it had never seen. Many example photos were wrong ("Protein Ladder" for a ladder) |
| Training, second try | Done, cleaner photos picked by a stricter rule (18,969). Better, not good enough yet: 51% right on the first guess, 67% within three. When it is at least 50% sure it speaks up for 45% of the photos and is right for 76% of those. For products cut out and pasted onto pictures of rooms: 34% on the first guess, 68% when sure |
| Model file `public/see/things.bin` (3.8 MB) | **Not made on purpose,** because the result is not good enough. That is why one test, and the GitHub check, fail on the branch. Do not merge the branch into `main` before it is there |

## What to do next, in this order

1. **Put the site online (owner, about 5 minutes).** Open vercel.com/new, sign in with GitHub, import `3lwaann/Search`, press Deploy. No settings are needed. After that every push to `main` and every night's prices go online by themselves.
2. **Finish the scanner.** Steps are in the next part. Then try it with real photos from a phone. All training photos came from shops, so photos taken at home are the real test.
3. **Check that the nightly robot starts by itself.** "Refresh prices" is set to 22:17 UTC (1:17 at night in Bahrain). GitHub often starts it hours late. So far the full runs were started by hand. If there is still no run with the event "schedule", move the minute in `.github/workflows/crawl.yml`.
4. **Fill the gaps in Bahrain:** guitars and aquariums. No Bahrain shop with these was found that can be read.
5. **After the next nightly run,** see whether the tyres from Motolines have their size in the name. The rule is in `src/lib/extract.ts` (`withTyreSize`).
6. **Ideas for later:** price alerts, eBay with free keys (`EBAY_CLIENT_ID`, `EBAY_CLIENT_SECRET`), foreign shops with a wrong currency or test products.

## How to finish the scanner

The training files are not in the repository, because they are large and can be made again. It takes about 25 minutes on four processors.

```bash
git checkout claude/dazzling-goodall-mjlvtt && npm install
W=~/see && mkdir -p $W && cp scripts/see/kinds.txt $W/
python3 -m venv $W/venv && $W/venv/bin/pip install numpy scipy pillow onnx onnxruntime
$W/venv/bin/pip download efficientnet_lite0_pytorch_model --no-deps -d $W/dl && unzip -q $W/dl/*.whl -d $W/x

$W/venv/bin/python -I scripts/see/fold.py $W                      # the model, ready to run
npx tsx --conditions=react-server scripts/see/pick.mts $W          # picks photos from the catalogue (needs npm run pack first)
$W/venv/bin/python -I scripts/see/get.py $W                        # downloads small copies, about 6 minutes
$W/venv/bin/python -I scripts/see/feat.py $W                       # photos into numbers, about 10 minutes
$W/venv/bin/python -I scripts/see/train.py $W final                # prints how often it is right, writes head.npz
$W/venv/bin/python -I scripts/see/export.py $W head.npz public/see/things.bin
npm test
```

- `train.py` prints the honest number: photos from shops kept aside. A fair bar for shipping: when it says something, it is right at least 7 times out of 10.
- Making the cleaning stricter (`r<5` in place of `r<12` in `train.py`) was tried and changed nothing.
- What to try next, the most promising first:
  1. Speak only when at least 50% sure: change `0.3` to `0.5` in `likely()` in `src/lib/see.ts`. That alone gives the 76%.
  2. Join things that look the same (sandals and slippers, mug and drinking glass, desk and dining table).
  3. Check the test photos by eye with `sheet.py $W out.png "ladder,umbrella"`. Some still have the wrong name, so the true result may be better than the number.
  4. Add real photos taken at home.
- `src/lib/things.ts` and `scripts/see/kinds.txt` must have the same things in the same order.
- `views.py` and `par.mts` compare the phone code with the training code.
- Then write `docs/SCANNER.md` with the number, and name the model there: EfficientNet-Lite0, Apache 2.0 licence, by ML Illustrated.

## Start on a new machine

```bash
git clone https://github.com/3lwaann/Search && cd Search && npm install
git update-index --skip-worktree data/catalog.jsonl.gz     # so the big file is never committed again
git fetch --depth=1 origin catalog && git show FETCH_HEAD:catalog.jsonl.gz > data/catalog.jsonl.gz
NODE_OPTIONS=--max-old-space-size=10000 npx tsx scripts/merge.ts data/catalog.jsonl.gz   # tidies names and prices with today's rules
npm run build && npm start      # http://localhost:3000, the build takes about 4 minutes
```

Before every push: `npx tsc --noEmit`, `npx eslint . --max-warnings 0`, `npm test`.

## Map of the code

| Place | What is there |
|---|---|
| `src/lib/text.ts`, `names-ar.ts` | Reads English and Arabic into the same simple words |
| `src/lib/match.ts`, `kinds.ts` | Decides if a product is the thing itself, a part or something that only shares its name. Lowest believable prices |
| `src/lib/server/catalog.ts`, `shelf.ts` | The search and the index on disk |
| `src/lib/popular.ts` | Common searches in both languages |
| `src/lib/shops.ts`, `more-shops.json` | Shops picked by hand, and the other 10,000 |
| `src/lib/extract.ts`, `tidy.ts` | Reads shop pages, cleans names and prices |
| `scripts/crawl.ts` | The robot. Runs on GitHub, publishes on the `catalog` branch |
| `scripts/pack.ts` | Makes the index from the catalogue |
| `docs/DESIGN.md` | Colours, type, motion, and what the design leaves out |
| `docs/PROGRESS.md` | What is done, with notes on single shops |

## Rules to keep

- **Free.** No paid service, no card.
- **Never get around a block.** The robot gives its name, follows `robots.txt` and slows down when asked. Shops that refuse it, or that cannot be read, stay links: Sharaf DG, noon, LuLu, Virgin Megastore, Carrefour, Home Centre, Centrepoint and others.
- **No secrets in the repository.** It is public.
- **Design:** 60% white, 30% pearl grey, 10% garnet. Photo first, almost no text, no small headings. Details in `docs/DESIGN.md`.
- **Honest numbers only,** on the site and in these files.

## What still runs by itself

- The nightly robot on GitHub. It needs no computer and no open session.
- Nothing else. The 10-minute check and the reminder of the old Claude session are switched off.

## Traps

- `data/catalog.jsonl.gz` in the repository is only a spare copy, 72 MB. GitHub refuses files over 100 MB. Do not commit a new version; the newest is on the `catalog` branch.
- After a change in `text.ts`, `names-ar.ts` or `popular.ts` run `npm run pack`, or the index and the search speak different languages.
- Arabic words are matched whole. "شمسية" is an umbrella, "نظارة شمسية" sunglasses, "طاقة شمسية" solar.
- The server needs up to about 680 MB of memory.
- `npm run onefile` makes `out/sadaf.html`, the site in one file. It holds only Bahrain and hand-picked stores, and it does not have the latest changes until it is made again.
