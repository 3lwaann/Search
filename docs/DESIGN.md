# Design

The photos do the talking. White page, big product photos, one accent colour, frosted glass and almost no text.

## Colour, 60 / 30 / 10
- 60% white `#ffffff`: the page
- 30% pearl grey `#f5f4f6`: photo tiles, fields and soft buttons
- 10% garnet `#8f1d3f`: the main button, the lowest price, how much a price was cut, an ad that is over a year old, and the page you are on. One full field of it on the front page, for the scanner
- The top of the front page is the one place with other colours: soft fields of light mixed from the product on show (`tint` in `showcase.json`), with a fine grain, fading into the white page. Text on it is `#1d1b1f` and `#544f57`
- Every page starts with a very faint wash of colour, so the glass menu has something to blur
- Text is `#1d1b1f`, small text `#68636b`

## Glass
- One recipe (`--frost`, `--pane`, `--rim`) for the menu, the front search box, the price card, the product picker and the scanner's label. Nothing else is glass
- The menu is one floating bar: logo, five pages with icons, then Saved and the language. The page you are on is a garnet capsule
- When a device asks for less transparency, the glass turns solid
- A blur only sees what is inside the nearest element with its own transition name, filter or opacity. The menu's name sits on the glass itself for this reason

## Front page
1. One product in its own light, its lowest price and what three more stores ask. Six products below it: a tap changes the light, the photo and the prices. Nothing changes by itself
2. Twelve kinds of things, two rows. On a phone they slide
3. The biggest price cuts, with how much was cut
4. The scanner, as a phone looking at a chair
5. The newest car ads
- A product whose lowest price is under 60% of the next store's price is left out of the top, because the price may be a mistake. It stays in the search

## Privacy, cookies and terms
- What matters in three large lines, then the whole text, at most 80 letters to a line. These are the only pages with headings
- The words are in `src/lib/legal.ts`, in English and Arabic. They say what the site really does, so they change together with the site

## Type
- One family. The device's own font on Apple devices (San Francisco, also in Arabic), Hanken Grotesk and Noto Sans Arabic everywhere else
- Nothing under 12 px

## Photos
- A white photo background melts into the grey tile (`mix-blend-mode: multiply`)
- A photo on one plain colour gives its colour to the whole tile. A photo that runs to its edges fills the tile
- `src/lib/photo.ts` measures each photo in the browser and finds the product in it, so every product fills the same share of its tile. A plain coloured background becomes the colour of the tile, and the photo fades into it at its edges. Photos of cars and rooms fill the whole tile. This only works for photo servers that let a page read the pixels (Shopify and IKEA, about nine in ten photos). Others keep their own white space.
- A nearly white studio wall is lifted to white by a light tone curve (`--lift`), so it melts into the tile on every photo server
- On the big answer card, a picture with its own background runs to the edge of the card
- `src/lib/showcase.json` holds the front page photos and where the product sits inside each one, so they all show at the same size. The prices beside them are today's

## Text
- No headings between sections and no text that explains the page. A section has a name for screen readers only
- A card is price, name, store. A car ad also has the month it was posted. Anything else only when it matters: import, used, out of stock, or a price older than two days

## Motion
- The search box and the product photo fly from the front page into the answer
- The lowest price rolls into place and rolls again when it changes
- Capsules slide, buttons give way under the finger, the heart pops when it is pressed
- A saved photo flies into "Saved" in the menu
- A new filter leaves the page still: cards glide to their new place, new ones fade in
- The hint in the search box rolls through examples once and stops
- The search button turns into a ring when an answer takes longer than a moment
- The shell in the logo opens like a fan once when a page loads
- The front page product leans up to 11 px toward the mouse
- In the search list one highlight glides from row to row, and what was not typed yet stands out
- On a phone the search box moves to the top when it is tapped, so the list fits above the keyboard
- Saving, and sliding along the phone menu, give a short tap in the hand where the phone has it
- Front page products rise once when the page opens. Nothing appears because of scrolling
- All of it is off when the device asks for less motion

## Checks before a change is done
- `npx impeccable detect` on every page at 1280 and 390 wide: 0 findings
- axe on every page in English and Arabic: 0 problems
- Look at the pages at 390, 820, 1440 and 1920 wide
