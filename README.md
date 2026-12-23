# Sadaf

A price search for Bahrain. Type a product, scan a box, or paste a whole list. The cheapest price comes first, in dinars. New and used, from local, Gulf and international stores.

It costs nothing to run: no paid APIs, no database, no accounts.

## What it does

- **Search** in English or Arabic, with typing mistakes fixed ("ophone 17 pro max 256 gb"). Cases, other models and fake prices are kept out of the main list.
- **Today's prices.** Prices that are old or missing are read from the store while you look at the page.
- **Used items** from Bahrain car sites and pre-owned phones, plus links that open every big used market with your search filled in.
- **Scan** a barcode, a box, a price tag or a flyer, or just the thing itself: a chair, a shoe, a guitar. The photo is read on the device.
- **Lists.** Many products searched at once, with the cheapest store for each and the total.
- **Saved items** with the change in price since you saved them.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run crawl    # refresh the prices
npm run onefile  # the whole site in one HTML file, out/sadaf.html
npm test
```

## How it works

1. `scripts/crawl.ts` reads the stores that allow it and writes `data/catalog.jsonl.gz`.
   Shops picked by hand are in `src/lib/shops.ts`. The other 10,000 are in `src/lib/more-shops.json`, picked by `scripts/pick-shops.ts` from what the "Find more shops" action finds.
   Bahrain shops are read every night, Gulf shops every second night and shops further away every third.
2. `npm run pack` turns that file into an index on disk (`data/index/`). The server opens it in a moment and answers searches in milliseconds.
3. A GitHub Action (`.github/workflows/crawl.yml`) repeats step 1 every night and publishes the file on the `catalog` branch, which makes Vercel build the site again with the new prices.

The crawler gives its own name, follows each store's `robots.txt`, opens two pages at a time at most, and never gets around a block. Shops that share one host wait in one line, and the line slows down when the host says it is too fast. Stores that refuse it are shown as links, and you can add the price you see there to your list.

## Put it online for free

Import the repository on [Vercel](https://vercel.com/new) and press Deploy. No settings are needed. Then start the "Refresh prices" action once from the Actions tab.

## Optional: eBay

Free keys from [developer.ebay.com](https://developer.ebay.com) add live eBay items that are sent to Bahrain, new and used, with the delivery price. Put them in `EBAY_CLIENT_ID` and `EBAY_CLIENT_SECRET`. This part has not been tried with real keys yet.

## Add a store

Add one entry to `src/lib/stores.ts`. If the store can be read, add it to `FEEDS` or `PAGE_STORES` in `scripts/crawl.ts` as well.
