# Design

The photos do the talking. White page, big product photos, one accent colour and almost no text.

## Colour, 60 / 30 / 10
- 60% white `#ffffff`: the page
- 30% pearl grey `#f5f4f6`: photo tiles, fields and soft buttons
- 10% garnet `#8f1d3f`: the main button, the lowest price and the page you are on. Nothing else
- Text is `#1d1b1f`, small text `#68636b`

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
- A card is price, name, store. Anything else only when it matters: import, used, out of stock, or a price older than two days

## Motion
- The search box and the product photo fly from the front page into the answer
- The lowest price rolls into place and rolls again when it changes
- Capsules slide, buttons give way under the finger, the heart pops when it is pressed
- A saved photo flies into "Saved" in the menu
- A new filter leaves the page still: cards glide to their new place, new ones fade in
- The hint in the search box rolls through examples once and stops
- The search button turns into a ring when an answer takes longer than a moment
- The shell in the logo opens like a fan once when a page loads
- A big front page product leans up to 8 px toward the mouse
- In the search list one highlight glides from row to row, and what was not typed yet stands out
- On a phone the search box moves to the top when it is tapped, so the list fits above the keyboard
- Saving, and sliding along the phone menu, give a short tap in the hand where the phone has it
- Front page products rise once when the page opens. Nothing appears because of scrolling
- All of it is off when the device asks for less motion

## Checks before a change is done
- `npx impeccable detect` on every page at 1280 and 390 wide: 0 findings
- axe on every page in English and Arabic: 0 problems
- Look at the pages at 390, 820, 1440 and 1920 wide
