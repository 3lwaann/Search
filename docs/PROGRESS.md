# Progress

## Done
- Engine: store list, crawler, matching, live prices, price history, barcode numbers
- Pages: home, search, used, scan, list, saved, stores. English and Arabic
- Nightly crawl on GitHub Actions, published on the `catalog` branch (tried once, works)
- 526 stores read by 22 December 2026 (411,000 products, 315,000 with a price)
- 10,000 more shops that deliver to Bahrain are on the list, and the robot is reading them. The number that can be read is known after that run
- Region switch: Everywhere, Bahrain, Gulf, Worldwide, each with its cheapest price
- Index on disk, so the server starts in a moment and needs little memory
- New design, see DESIGN.md
- Quick size filters, voice search, recent searches, optional eBay results

## Next
- Check the first full read of the 10,000 shops: junk, wrong currencies, size of the index
- Try the eBay connection with real free keys
- Price alerts

## Notes
- Jalila refuses fast visits, so its pages are read 1.5 seconds apart
- FridayMarket and Labeb refuse crawlers in robots.txt, so they are links only
- Shopkees sells to Bahrain in UAE dirhams, so the crawler reads the currency from each Shopify home page
- Matalan tells search engines "in stock" for sold out items, so its own stock value is used
- Boutiqaat and Ansar Gallery load prices by script, and adidas, Muji, BOLO, REDTAG, bfab and Bahrain Tyres refuse bots, so they are links only
- Bahrain adds 10% VAT to imports
- Shops on one shared host answer "too many visits" when read fast, so they share one line of about four visits a second
