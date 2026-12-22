# Design

One strong thing on each screen, a lot of space, and as few choices as possible.

## Colour, 60 / 30 / 10
- 60% nacre `#f7f4f5`: the page and the rows
- 30% wine `#360c28`: the top of every page, and all text
- 10% lime `#cff24b`: the main button, the cheapest pearl and the cheapest price. Nothing else

## Type
- Ysabeau Office for names, titles and prices
- Hanken Grotesk for small text
- Noto Sans Arabic for both in Arabic
- Nothing under 12 px, and prices always use figures of the same width

## The string of prices
Every price is a pearl on one string, cheap to dear. The cheapest is lime. It hangs the way a necklace does and settles once when the page opens. In Arabic it runs from the right.

## Layout
- Every page starts with the same wine top: title, then the search box
- The front title is one line, exactly as wide as the search box under it
- Results are columns: photo, name, store, price, heart. On a phone they stack in the order name, store, price
- Filters stay closed until asked for, and apply by themselves

## Checks before a change is done
- `npx impeccable detect` on every page at 1280 and 390 wide: 0 findings
- axe on every page in English and Arabic: 0 problems
- Look at the pages at 390, 820, 1440 and 1920 wide
