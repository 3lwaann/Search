# Progress

## Done
- Engine: store list, crawler, matching, live prices, price history, barcode numbers
- Pages: home, search, used, scan, list, saved, stores. English and Arabic
- Nightly crawl on GitHub Actions, published on the `catalog` branch (tried once, works)
- 23 stores read (164,000 products, 68,000 with a price on 22 December 2026), including IKEA, Mumzworld, Matalan, Ajmal, Shopkees and two car dealers
- Quick size filters, voice search, recent searches, optional eBay results

## Next
- More stores that allow reading
- Try the eBay connection with real free keys
- Price alerts

## Notes
- Jalila refuses fast visits, so its pages are read 1.5 seconds apart
- FridayMarket and Labeb refuse crawlers in robots.txt, so they are links only
- Shopkees sells to Bahrain in UAE dirhams, so the crawler reads the currency from each Shopify home page
- Matalan tells search engines "in stock" for sold out items, so its own stock value is used
- Boutiqaat and Ansar Gallery load prices by script, and adidas, Muji, BOLO, REDTAG, bfab and Bahrain Tyres refuse bots, so they are links only
- Bahrain adds 10% VAT to imports
