# Progress

## Done
- Engine: store list, crawler, matching, live prices, price history, barcode numbers
- Pages: home, search, used, scan, list, saved, stores. English and Arabic
- Nightly crawl on GitHub Actions, published on the `catalog` branch (tried once, works)
- 10,542 stores with products by 23 December 2026: 696 in Bahrain, 1,159 in the Gulf, 8,687 in the world. Ten more were the same shop at a second address and were taken out. 1,712,000 products, 1,633,000 with a price. Of the 9,946 new shops tried that night, 119 could not be read
- Place switch: Bahrain, Gulf, World, All. A search opens on Bahrain when four or more prices are in stock here, else on All
- Prices in Bahrain decide which prices are too low to be true
- Index on disk, so the server starts in a moment and needs little memory
- New look: white, photo first, one accent, moving pages. See DESIGN.md
- Everyday searches ("fridge", "tv", "كنب") show the thing itself first. Lowest believable prices and look-alike names are in `src/lib/kinds.ts`
- Scanner reads names and barcodes by itself while the camera is on, with light and zoom where the phone has them
- Scanner knows 227 everyday things by their looks, on the phone itself. How often it is right: SCANNER.md
- The first answer for each of these 227 things was checked, and names that mislead ("shorts" and a tea cup, "tie" and a hair tie) are told apart in `src/lib/kinds.ts`
- Common searches are prepared with a photo and a price (`src/lib/popular.ts` and names taken from Bahrain shops). Arabic and English open with the same thing
- "iPhone 17 256", "Samsung S24", "17 Pro Max" and "اس 25" are read the way people mean them. When words do not fit together the size or the colour is given up first, never the model
- A whole search typed into the box is answered in the list with its price
- Makers' names in Arabic (`src/lib/names-ar.ts`) and measures ("5 lbs", "1 لتر", "2 Ton") are read one way everywhere
- When nobody sells the model, the page says so and shows the nearest models before cases and parts
- Car tyres and batteries come from Motolines. Its titles say only "Pilot Sport 4S", so `src/lib/tidy.ts` adds the maker from the name of the picture. The tyre size is only on the shop's own page
- Every car ad shows the month it was posted (`src/lib/posted.ts`). Bahrain Cars gives it in its page list, four dealers in the address of the photo. Checked: 1,107 Bahrain Cars ads against the day in their photo names, 95% in the right month; 95 of 95 Shams ads right. iCarTea gives no date
- Ads over a year old stand behind the others, however cheap, and say "may be sold". On 23 December 2026 that was 1,298 of 4,045 priced ads
- Privacy, cookies and terms pages in both languages (`src/lib/legal.ts`), with a button that deletes everything the site keeps in the browser. `OWNER` in that file is still empty
- The privacy page was checked against the text of Law 30 of 2018 on lloc.gov.bh. Two things only the owner can do: put a full name and address on the page (article 17), and report the site to the Personal Data Protection Authority on its website, or ask it whether a site like this has to (article 14). The United States, where the server is, is on the list of allowed countries (Decision 42 of 2022)
- Typing mistakes are read by sound and by keyboard distance (`src/lib/text.ts`)
- Shops with their own system are read from the page lists they name in robots.txt (`OWN_SHOPS`). The "Find shops" action finds them: Jarir, Boutiqaat, Mamas & Papas, GCC Gamers and others
- Quick size filters, voice search, recent searches, optional eBay results

## Next
- Look for shops abroad with wrong currencies or test products
- Try the eBay connection with real free keys
- Price alerts

## Notes
- Jalila refuses fast visits, so its pages are read 1.5 seconds apart
- FridayMarket and Labeb refuse crawlers in robots.txt, so they are links only
- Shopkees sells to Bahrain in UAE dirhams, so the crawler reads the currency from each Shopify home page
- Matalan tells search engines "in stock" for sold out items, so its own stock value is used
- Ansar Gallery and Bahrain Electronics load prices by script. adidas, Muji, BOLO, REDTAG, bfab, Bahrain Tyres, RimRubber, Petzone, Hassan's and Virgin Megastore refuse bots, so they are links only or left out
- Boutiqaat pages without a price are sold out, so they are skipped for three weeks
- eyewa lists about 600 frames at exactly 1 BHD, which looks like a stand-in, so those are left without a price
- Bahrain adds 10% VAT to imports
- The index is 173 MB and the whole server function about 184 MB. Free hosting allows 250 MB
- `out/sadaf.html` holds only Bahrain and hand-picked stores, or a phone could not open it
- Guitars and aquariums: no Bahrain shop with these can be read. Microless has both, but it refuses robots, so it is a link only
- Shops on one shared host answer "too many visits" when read fast, so they share one line of about four visits a second
