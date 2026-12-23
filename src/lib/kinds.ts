// What ordinary things cost at the least. "Fridge" is answered by a fridge magnet when only the words are compared,
// so an item far below what the cheapest one costs new is taken for a part, an extra or a toy.

import type { Goods } from "./goods";

/** Search words, the lowest believable price of a new one in dinars, and words that make the search about something else. */
const KINDS: [RegExp, number, RegExp?][] = [
  [/refrigerator/, 14], [/freezer/, 30], [/washing machine|washer dryer/, 12], [/dishwasher/, 50], [/oven/, 10, /mitt|glove/], [/microwave/, 13],
  [/air conditioner|ac/, 55, /car|remote/], [/air cooler/, 14], [/air fryer|airfryer/, 8], [/vacuum/, 6, /seal|sealer|flask|storage|food|insulated|bag/], [/robot vacuum/, 25],
  [/sewing machine/, 9, /toy|kids|oil|needle|table|case/], [/coffee machine|espresso machine|coffee maker/, 3.5, /pod|pods|capsule|capsules/], [/water heater/, 15], [/heater/, 3, /wax/], [/iron/, 2.5, /golf|curling|hair|wrought|tablets|vitamin|man|cast|soldering|pan/], [/stove/, 3.9, /toy|camping|cover/], [/rice cooker|pressure cooker/, 5], [/kettle/, 2.5, /bell|bells/],
  [/blender/, 3, /makeup|beauty/], [/generator/, 35, /hair|steam|smoke|bubble|avr/], [/air purifier/, 10], [/dehumidifier/, 10], [/fan/, 2, /art|heater/],
  [/laptop|macbook/, 60], [/computer|desktop/, 40], [/pc/, 60, /\d+|set|piece|pieces/], [/gaming pc|gaming computer|gaming desktop/, 150], [/monitor/, 18, /baby|blood|pressure|heart|glucose|arm|studio/], [/printer/, 14, /3d|ink|paper|toner|photo/], [/projector/, 12, /star|galaxy|night|light/],
  [/tv|screen/, 28, /box|stick|android|protector|guard|phone|iphone|galaxy|ipad|projector|projection|shower|window|touch|lcd|car/], [/tablet|ipad/, 18, /vitamin|drawing|dishwasher/], [/phone|smartphone|mobile/, 5], [/iphone(?: \d+)?|galaxy s\d+|pixel \d+|oneplus \d+/, 25], [/smartwatch/, 4], [/airpods/, 25],
  [/ps5|ps4|xbox|nintendo switch|playstation/, 45], [/controller/, 5, /pid|solar|fan|temperature/],
  [/camera/, 5, /web|dash|reverse|rear|toy|instax|baby/], [/dslr|mirrorless/, 60], [/drone/, 12], [/gopro/, 50], [/power ?bank/, 1.5], [/graphics card/, 25], [/router/, 5, /wood|bit/],
  [/sofa|couch/, 18], [/bed/, 15, /cat|dog|pet|dolls|beach|flower|air|inflatable|bath|truck/], [/mattress/, 5, /topper|air|inflatable/], [/wardrobe/, 6.4], [/dining table/, 15], [/coffee table/, 4], [/desk/, 9, /lamp|fan|organizer/],
  [/table/, 4, /tennis|salt|runner/], [/office chair|gaming chair/, 10], [/chair/, 3], [/bookcase|cabinet/, 4], [/carpet|rug/, 2.5, /cutter|tape/],
  [/stroller|pram/, 10, /doll/], [/car seat/, 10], [/cot|crib/, 20, /bedding|sheet|mattress|mobile/], [/highchair/, 9],
  [/bike|bicycle/, 28, /exercise|stationary|toy/], [/exercise bike/, 30], [/scooter/, 9], [/treadmill/, 50], [/elliptical/, 50], [/tent/, 5, /pop|play/], [/tyre|tire/, 12, /bike|bicycle|scooter|inflator|pump|trailer|wheelchair|sensor|gauge|repair|shine|polish/], [/pressure washer/, 18], [/guitar/, 12, /ukulele|hero/], [/piano/, 18], [/violin/, 12],
  [/whey|whey protein|protein whey/, 5, /bars?|shake|cookies?|chips|drink|water|pancakes?|sample|serving|servings/],
  [/rolex|patek philippe|audemars piguet/, 400, /box|strap|book|poster|perfume|sticker|frame|band|cufflinks/],
  [/(?:gucci|louis vuitton|chanel|hermes|prada|dior|fendi|balenciaga|celine|burberry|goyard|saint laurent|ysl) (?:bag|handbag|backpack|tote|shoes|sneakers)/, 60, /paper|gift/],
  [/apple pencil/, 25], [/fishing rod/, 4, /holder|stand|bag/], [/suitcase/, 8, /organi[sz]er|tag|cover|belt/], [/gold (?:necklace|ring|bracelet|chain|earrings?|bangle)|diamond ring/, 25, /plated|tone|color|colour/],
  [/electric scooter|scooter electric/, 40, /kids/],
  [/kindle/, 25],
  [/watch/, 1, /strap|straps|band|box|stand|winder|glass|battery|toy/],
  [/motorcycle|motorbike/, 100, /model|kids|toy|electric/], [/aquarium|fish tank/, 4], [/golf (?:club|driver|putter|wedge|iron)/, 8], [/(?:game|gaming) console/, 12, /retro|mini/], [/water dispenser/, 4, /pet|cat|dog/], [/camera lens/, 20, /phone|iphone|galaxy/],
  [/drill/, 5, /bit|twist|sds|nail|hammer/], [/chainsaw/, 12], [/pressure washer/, 12], [/ladder/, 6], [/tyres?|tires?/, 4.5, /inflator|gauge|pump|lever|patch|repair|bike/],
];

/** Next to a kind, these words ask for something that goes with it, or for a toy. */
const ASKS_FOR_MORE =
  /^(cases?|covers?|protectors?|glass|chargers?|charging|cables?|adapters?|holders?|mounts?|straps?|bands?|pouch|sleeves?|docks?|lens|lenses|replacement|stickers?|decals?|keychains?|refill|spare|stylus|stands?|racks?|shelf|shelves|trays?|hooks?|bags?|filters?|liners?|paper|parts?|accessor(y|ies)|kits?|magnets?|handles?|knobs?|doors?|gasket|seal|cleaners?|cleaning|descaler|detergent|tablets|cream|remote|batter(y|ies)|bulbs?|light|lights|lamp|games?|skins?|grips?|headsets?|headphones|earbuds|speakers?|mouse|keyboards?|ram|ssd|memory|cooler|cooling|fans?|cushions?|pillows?|sheets?|bedding|linen|runner|cloth|topper|frames?|legs?|wheels?|tubes?|helmets?|locks?|pumps?|bells?|pedals?|saddle|strings?|picks?|toys?|dolls?|barbie|lego|puzzles?|books?|repair|service|rental|hire|gift|cards?|voucher|oil|lubricant|mats?|belt|hose|brush(es)?|nozzle|cartridges?|ink|toner|roll|trailer|organi[sz]ers?|box|boxes|costume|shirts?|tshirt|mugs?|cups?|for)$/;

/** Smaller ones cost less. */
const SMALL = /^(mini|small|portable|travel|kids|children|cheap|handheld|manual|basic|foldable|folding|camping|outdoor|plastic|wired)$/;

const cache = KINDS.map(([re, least, not]) => ({ re: new RegExp(`(?:^| )(?:${re.source})s?(?= |$)`, "g"), least, not: not && new RegExp(`(?:^| )(?:${not.source})(?= |$)`) }));

/** The lowest believable price in dinars for a search, or 0 when anything is possible. Used things can cost far less. */
export function leastPrice(query: string[], used = false): number {
  const text = query.join(" ");
  let least = 0;
  let rest = "";
  let end = -1;
  let length = 0;
  for (const k of cache) {
    for (const m of text.matchAll(k.re)) {
      const stop = m.index + m[0].length;
      // The last thing named is the thing wanted, and "gaming chair" says more than "chair".
      if (stop < end || (stop === end && m[0].trim().length <= length)) continue;
      const others = `${text.slice(0, m.index)} ${text.slice(stop)}`;
      [end, length, rest] = [stop, m[0].trim().length, others];
      least = k.not?.test(others) ? 0 : k.least;
    }
  }
  if (!least) return 0;
  const words = rest.split(" ").filter(Boolean);
  if (words.some((w) => ASKS_FOR_MORE.test(w))) return 0;
  return least * (words.some((w) => SMALL.test(w)) ? 0.4 : 1) * (used ? 0.35 : 1);
}

/** A search that names one of these wants the thing itself, however few of them there are. */
const SURE = /^(iphone|ipad|macbook|imac)$/;

/** The same, checked against what shops ask. When nearly everything is cheaper, the shops are right. */
export function partPrice(query: string[], prices: number[], used = false): number {
  const least = leastPrice(query, used);
  return least && prices.filter((p) => p >= least).length >= (query.some((w) => SURE.test(w)) ? 0 : 3) ? least : 0;
}

/** Words that show a different thing with the same name: a PC cooler called "Liquid Freezer", a "TV unit" to put the TV on. */
const NAMESAKES: [RegExp, RegExp][] = [
  [/^(rolex|cartier|gucci|vuitton|chanel|hermes|prada|dior|goyard)$/, /^(impossible|edition|dummy|essence|style|styled|inspired|replica|dupe|copy|paper|sticker|stickers|poster|print|canvas|3ml|5ml|10ml)$/],
  [/^(wallet|purse|handbag)$/, /^(envelopes?|envelops\w*|paper|pkt|50pcs|100pcs|sadaf)$/],
  [/^trainers?$/, /^(thobe|bear|bra|pants?|potty|chopsticks?)$/],
  [/^(handbag|purse|tote)$/, /^(pencil|vases?|ceramic|roleplay|playset|toys?|dolls?|buddies|pads?|liners?|ready|organi[sz]er|insert|hook|hanger|charms?|candle|sticker|mou?ld|makeup)$/],
  [/^lego$/, /^(hats?|boxes|party|balloons?|napkins?|plates?|cups?|invitations?|topper|cake|candles?|favou?rs?|giveaways?|shirt|tshirt|socks?|mou?ld|علب)$/],
  [/^(machine|maker)$/, /^(whole|block|blocks|roast|roasted|arabica|robusta|descaler|descaling)$/],
  [/^diapers?$/, /^(حامل|اكياس|أكياس|holder|bags?|caddy|disposal|pail|refill|rash|cream|backpack)$/],
  [/^crib$/, /^(bedding|mobile|sheets?|mattress|quilts?|blankets?|comforter)$/],
  [/^(clothes|clothing)$/, /^(stain|laundry|detergent|remover|hangers?|rack|dryer|pegs?|softener|steamer)$/],
  [/^walker$/, /^(pre|trainers?|shoes?|sandals?|boots?|sneakers?|socks?)$/],
  [/^(headphones|headset)$/, /^(stand|holder|hanger|hook|cushions?|pads?|splitter|adapter|case|stickers?)$/],
  [/^controller$/, /^(mugs?|cushion|tshirt|poster|cookie|cutter|clock)$/],
  // A computer with this chip inside is not the chip.
  [/^\d{4,5}(x|x3d|xt|g|f|k|kf|ks)$/, /^(b\d{3}m?|x\d{3}e?|z\d{3}|rtx|laptop|notebook|pc|desktop|motherboard|cooler)$/],
  [/^mixer$/, /^(whisk|bowl|beater|beaters|paddle|attachments?|lid|bag|audio|dj|sink|shower|tap|faucet|cocktail)$/],
  [/^pool$/, /^(bag|goggle|cap|ring|kickboard|tiles?|noodle|toys?|chlorine|pump|filter|cue|slides|towel|float|goggles|cover|ladder|light|test|vacuum|table)$/],
  [/^cap$/, /^(end|ruber|rubber|grip|plastic|pipe|pvc|gel|screw|tube|valve|wheel|hub|radiator|bottle|fuel|oil|drain|lens|pipette|gun|needle|softgels?|capsules?|\d*mm|pen|swimming|swim|tire|tyre|shower)$/],
  [/^mascara$/, /^(wands?|brush|disposable|spoolie)$/],
  [/^shampoo$/, /^(abaya|carpet|car|upholstery|dogs?|cats?|pets?|colou?r|dye|brush|dispenser|basin|chair)$/],
  [/^bakhoor$/, /^(sanitizer|lighter|charcoal|soap|lotion|shampoo)$/],
  [/^barbie$/, /^(bags?|pots?|stickers?|cups?|plates?|napkins?|balloons?|topper|bottle|lunch|backpack|umbrella|socks?|pyjamas?|shirt|tshirt|mug|costume|puzzle|colou?ring)$/],
  [/^gun$/, /^(refill|refills)$/],
  [/^skateboard$/, /^(helmet|pads?|wheels?|bearings?|protection|protective|guards?|stickers?|shirt)$/],
  [/^tennis$/, /^(table|beach|shoes?|bracelet|elbow|necklace)$/],
  [/^powder$/, /^(spread|bars?)$/],
  [/^sheets?$/, /^(disposable|paper|baking|tissue)$/],
  [/^highchair$/, /^(dolls?|toys?|wheel|cushion|cover|mat|tray|bar|stool)$/],
  [/^aquarium$/, /^(instrumental|vinyl|lp|cd|ep|lid|handle|poster|print|shirt|tshirt|nozzle|powerhead|outflow|carnival|dreams?|book|hoodie|mug|puzzle|animals|rubber|bands|tool|nest|holder|solution|scissors|tweezers|magnet|magnetic|brush|tubing|valve|tee|connector|coral|rock|driftwood|medicine|treatment|bacteria|conditioner|sticker|pipe|wood|feeder|skimmer|controller|cleaning)$/],
  [/^(thobe|thawb|thob)$/, /^(pin|دبوس|خشبيات|socks?|trainer|bear|doll|toy|hanger|figure)$/],
  [/^(tuna|salmon|fish)$/, /^(cat|cats|kitten|kittens|dog|dogs|puppy|whiskas|litter|handprint)$/],
  [/^coat$/, /^(sugar|lip|top|base|clear|nail|gel|polish|varnish|rack|hanger|hangers|hook|hooks|stand|paint|dog)$/],
  [/^honey$/, /^(cream|body|hand|cuticle|shampoo|soap|lotion|scrub|mask|conditioner|lip|wax|dipper|jar|pot|perfume|candle)$/],
  [/^perfume$/, /^(hand|cream|empty|atomi[sz]er|refillable|funnel|tray|organi[sz]er|stand|display)$/],
  [/^dates$/, /^(milk|syrup|vinegar|molasses)$/],
  [/^beans$/, /^(tray|canister|jar|scoop)$/],
  [/^grinder$/, /^(brush|burr|burrs)$/],
  [/^whiteboard$/, /^(marker|markers|eraser|pen|pens|magnets?|cleaner|spray)$/],
  [/^filter$/, /^(wrench|remover)$/],
  [/^brake$/, /^(ebike|bike|bicycle|scooter|escooter|mtb|cycling|shimano|sram)$/],
  [/^hose$/, /^(connector|connectors|reel|nozzle|clamp|clamps|holder|fitting|inlet)$/],
  [/^pool$/, /^(noodle|noodles|toys?|cue|diving|connector|chlorine|slippers|ampoule|armbands|goggles|fins|float|vacuum|cleaner|cleaning)$/],
  [/^(grill|bbq)$/, /^(spice|spices|powder|sauce|brush|tongs|gloves?|lighter|seasoning|marinade|chips|crisps)$/],
  [/^cage$/, /^(lamp|lamps|cover|swing|perch|liner|cups?|earrings?|bra)$/],
  [/^(guitar|violin|instrument|piano)$/, /^(tshirt|shirt|hoodie|hat|cap|mug|poster|sticker|sonatas?|concertos?|cds?|2cds|lp|vinyl|rosin|strings?|picks?|capo|rest|bow|strap|book|cotton|print|wall)$/],
  [/^quran$/, /^(bookmarks?|فواصل|holder|bag|box)$/],
  [/^(cot|crib)$/, /^(belt|حزام|bumper|sheets?|mobile|rail)$/],
  [/^chair$/, /^(patmat|mat|doll)$/],
  [/^(house|dollhouse)$/, /^(wallpaper|sample|plant|music)$/],
  [/^curtains?$/, /^(party|decoration|foil|fringe|tinsel|backdrop|balloon)$/],
  [/^bookshelf$/, /^(console|speaker|speakers|game)$/],
  [/^doorbell$/, /^(panel|addon|chime|plate|transformer)$/],
  [/^humidifier$/, /^(fragrance|oil|filter|refill|essential|wick)$/],
  [/^dress$/, /^(steffi|barbie|doll|swap|dolls)$/],
  [/^dryer$/, /^(diffusor|attachment|brush)$/],
  [/^clipper$/, /^(combs?)$/],
  [/^thermos$/, /^(luminarc|arcoroc|hang|bag)$/],
  [/^(kitchenaid|mixer)$/, /^(hooks?|attachments?|beaters?|paddle|flex)$/],
  [/^high$/, /^(office|gaming|mesh|desk|floorpad|executive|bar|stool)$/],
  // Party, craft and hardware shops use the names of other things.
  [/^(barbie|lego|football|makeup|spiderman|frozen|pokemon)$/, /^(blowers?|napkins?|tableware|banners?|balloons?|cupcake|invitations?|tablecloth|popcorn)$/],
  [/^nuts?$/, /^(ss|316|304|304l|316l|\d+mm|m\d+|bolts?|hex|dome|flange|steel|washers?|nylon|galvani[sz]ed)$/],
  [/^(jeans|socks|sweater|hijab)$/, /^(خيط|خيوط|صبغه|yarn|thread)$/],
  [/^(book|books)$/, /^(فاصل|فواصل)$/],
  [/^mattress$/, /^(واقي|حامي)$/],
  [/^(handbag|bag)$/, /^(مقبض)$/],
  [/^wallet$/, /^(envelopes?|envelops|window)$/],
  [/^saffron$/, /^(paper|photocopy|yellow|dye|shirt|candle)$/],
  [/^vitamin$/, /^(corn|sunflower|paneer|flour)$/],
  [/^tool$/, /^(foot|manicure|pedicure|nail|skin)$/],
  [/^newbalance$/, /^(pierrot|toothbrush)$/],
  [/^heels?$/, /^(ankle|support)$/],
  [/^moisturizer$/, /^(mask|masks|shampoo|conditioner|soap|cleanser|cleansing|wash|gloves|socks|lipstick|mist|wipes|shower|essence|foot|lip|hair|shaving)$/],
  [/^blender$/, /^(pastry)$/],
  [/^graphics$/, /^(mounting|bracket|holder|riser)$/],
  [/^lock$/, /^(manscaping|shaver|trimmer|hair|box|proof|protein)$/],
  [/^controller$/, /^(covers?|case|body|shell|buttons?|keyboard|keypad|chatpad|thumb|grips?|skin|sticker|printed|keychain|lamp|holder|stand|dock)$/],
  [/^games?$/, /^(controller|printed|headset|holder|rack|storage|organi[sz]er|console|chair|stand|dock)$/],
  [/^pencil$/, /^(tips?|holder|case|sleeve|grip|cap|sharpener|powerology)$/],
  [/^cooler$/, /^(cpu|argb|rgb|pwm|ssd|aio|laptop|notebook|phone|thermal|gpu|ram|processor)$/],
  [/^dryer$/, /^(hang|pegs|rack|salad|lettuce|nail|shoe|diffuser|holder|nozzle|stand|pouch|vent|clip)$/],
  [/^mixer$/, /^(paint|hex|shower|basin|sink|tap|faucet|bath|bathtub|audio|dj|cement|concrete|sds|cocktail|lever|bidet|shattaf|channel)$/],
  [/^dispenser$/, /^(bee|feeder|poultry|chicken|bird|cat|dog|pet|tape|soap|candy|toy)$/],
  [/^thermos$/, /^(popcorn|glas|glass|acrylic|plastic|paper|crystal)$/],
  [/^clipper$/, /^(brush|duster|cleaning|guard|guards|oil|blade|blades|cape|nail|lighter)$/],
  [/^blanket$/, /^(painting|welding|fire|emergency|rescue|scarf)$/],
  [/^chandelier$/, /^(ring|rings|necklace|pendant|charm|bulb|bulbs|lumen|earrings?|remote)$/],
  [/^tree$/, /^(tea|soap|card|greeting|topper|skirt|ornament|oil|shampoo|scented|candle|sticker|serum|cream|costume|socks|headband)$/],
  [/^bukhoor$/, /^(burner|holder|charcoal|مبخره|tongs)$/],
  [/^heels?$/, /^(jaw|pin|wrench|cup|cups|cushions?|cream|balm|protectors?|pads?|grips?|socks|stick|gel|shield|repair|liners?)$/],
  [/^boots?$/, /^(flask|aquaflask|bottle|silicone|tumbler|cup|car|tray|liner|trunk|drive|warmer|dryer|polish)$/],
  [/^jacket$/, /^(life|potato|cable|book|water)$/],
  [/^earrings?$/, /^(findings?|backs?|hooks?|holder|organi[sz]er|stand|box|making)$/],
  [/^necklace$/, /^(مفاتيح|المفاتيح|hanger|holder|stand|keychain|extender)$/],
  [/^makeup$/, /^(sponge|sponges|brush|brushes|puff|fake|tattoos?|halloween|zombie|mirror|bag|bags|pouch|organi[sz]er|remover|wipes|table|case|box|headband)$/],
  [/^foundation$/, /^(sachet|equipment|spatula|brush|puff|sponge|book|asimov|bolt)$/],
  [/^(multi)?vitamins?$/, /^(lollipop|candy|cat|dog|rabbit|bird|puppy)$/],
  [/^scooter$/, /^(lighting|fork|tires?|tyres?|screws?|brake|brakes|disc|dashboard|charger|battery|throttle|tube|rear|spare|bell|holder|handles?|handlebar|heads?|helmet|bag|motor|mudguard|fender|cover|stem|bearing|toy|protect|lock|wheel)$/],
  [/^glove$/, /^(pen|keychain|keyring|charm|ornament)$/],
  [/^bottle$/, /^(wash|nipples?|teats?|cleaner|applicator|single|hair|perfume|opener|brush|warmer|washer|holder|rack|bag|cap|cooler|steriliser|sterilizer)$/],
  [/^cards?$/, /^(sleeves?|binder|toploaders?|album|holder|stand|reader|case|wallet|display|portfolio)$/],
  [/^dolls?$/, /^(cathy|cream|powder|perfume|mist|serum|sunscreen|lip|bb|cushion|cooling)$/],
  [/^paint$/, /^(brush|brushes|roller|tray|tape|sprayer|remover|pens?|marker|markers|mixer|palette|scraper|sticks?|protection|film|by|book|thinner|numbers?)$/],
  [/^nuts?$/, /^(meg|nutmeg|bolts?|hex|screw|wing|lock|flange|butter|spread|stainless|m\d+)$/],
  [/^flowers?$/, /^(soap|pots?|vase|stickers?|mou?ld|foam|wrapping|paper|girl|shaped|pattern|hair|cookie|earrings?|socks|mug|cup|dress)$/],
  [/^tool$/, /^(hair|styling|manicure|nail|pottery|clay|makeup|baking|cake|bbq|eyebrow|facial|sculpting)$/],
  [/^ladder$/, /^(games?|ludo|snakes|agility|training|toy|truck|rope|hook|cat)$/],
  [/^chainsaw$/, /^(keycap|artisan|lollipop|repop|jp|massacre|texas|man|ps\d|oil|bar|file|helmet|toy|chain|sharpener)$/],
  [/^turntable$/, /^(issue|magazine|magnet|cat|sticker|cover|mat|slipmat|belt|stylus|platter|needle|cake|jewel(le)?ry|cosmetic|microwave)$/],
  [/^(earbuds|airpods)$/, /^(cotton|case|cover|protective|cleaning|cleaner|tips?|strap|holder)$/],
  [/^kindle$/, /^(emotional|case|cover|sticker|paperback|sleeve|stand|bookmark)$/],
  [/^(sunglasses|glasses)$/, /^(حافظه|case|holder|chain|strap|cleaner|cleaning|stand|display|dolls?|toy|led|party|balloon|العاب|الدمى|دمى|paper|funny)$/],
  [/^machine$/, /^(maintenance|request|repair|service|rental|descal\w+)$/],
  [/^cot$/, /^(حزام|sheet|sheets|bumper|mobile|toy|book|mattress)$/],
  [/^notebook$/, /^(coloring|colouring|تلوين)$/],
  [/^zara$/, /^(skimmer|handle|wire|spoon|ladle|strainer)$/],
  [/^philips$/, /^(screw|screwdrivers?|driver|bits?|ph\d.*|head)$/],
  [/^mat$/, /^(box|bag|strap|holder|carrier|spray|towel|rack)$/],
  [/^freezer$/, /^(liquid|aio|bag|bags|tray|gel|argb)$/],
  [/^(oven|microwave)$/, /^(casdon|container|containers|jar|lunchbox|plastic|toy|bowl|bowls|lid|lids|safe)$/],
  [/^vacuum$/, /^(packing|pack|sealed|sealer|sealing|flask|wall|insulated|filament|tumbler|jug|suction|holder|bags?|storage|therapy|cupping|pores?|blackhead)$/],
  [/^heater$/, /^(wax|warmer|eyelash|coil|cable|aquarium|bottle|roll|connector|pipe|hand|pocket|core|relay|resistor|matrix)$/],
  [/^iron$/, /^(soldering|solder|golf|curling|hair|wrought|cast|tablets|capsules|vitamin|supplement|man|marvel|flat|straightener|welding|irons|beard|skillet|zinc|folic|syrup|mg)$/],
  [/^generator$/, /^(iron|steam|toy|avr|hair|dryer|ionic|smoke|bubble|fog|number|signal|hydrogen|ozone)$/],
  [/^blender$/, /^(sponge|makeup|brush|fluffy|concealer|foundation)$/],
  [/^fan$/, /^(brush|brushes|paint|pendant|jewelry|jewellery|necklace|heater|art|earrings|cable|hub|rgb|argb|120mm|140mm|pwm|coil|shaped)$/],
  [/^(computer|desktop)$/, /^(chair|desk|monitor|controller|speaker|speakers|glasses|bike|cycle|cycling|mouse|keyboard|table|bag|cooler|24inch|27inch|headset|case)$/],
  [/^(monitor|screen)$/, /^(kvm|switch|webcam|cam|splitter|cable|privacy|cleaner|watch|smartwatch|tracker|indoor|intercom|door|doorbell|blood|pressure|wrist|arm|arms|mount|mounts|stand|baby|glucose|heart|light|lightbar|riser|riserstand|bracket|screenbar|studio|holder)$/],
  [/^printer$/, /^(filament|nozzle|nozzles|resin|extruder|hotend|bed|paper|ribbon|labels)$/],
  [/^projector$/, /^(نجوم|مجرات|mobile|galaxy|star|stars|night|crib|musical|screen|astronaut)$/],
  [/^pc$/, /^(pcs|power|supply|atx|modular|cockpit|racing|motherboard|bottles?|clips?|delivery|joystick|gamepad|hub|usb|cable|headset|headphones|mouse|keyboard|monitor|chair|case|fan|fans|cooler|speakers?|controller|desk|psu|ram|microphone|webcam|mousepad|wheel|earbuds|bag|lamp|light|sticker)$/],
  [/^ice$/, /^(whey|protein|isolate|fidget|clicker|sand|plush|candle|perfume|squishy|stickers?|socks|playset|eyeshadow|scoop|sticks?|hand|hydrating|maker|moulds?|molds?|bowl|toy|lip|machine|pack|roller|mask|glass|tray)$/],
  [/^(tv|screen)$/, /^(splitter|cable|coaxial|connector|protector|apple|player|storage|backlight|light|lights|lightbar|bars?|valve|clamp|game|games|remote|box|unit|units|chromecast|cart|stick|dongle|streamer|streaming|cabinet|console|furniture|wall|bench|receiver|antenna|soundbar|hdmi|trolley|table)$/],
  [/^tablet$/, /^(supplement|supplements|vitamin|vitamins|mg|reagents|effervescent|chewable|capsules|dishwasher|descaling|chlorine|hair|drawing|graphics|pen|calcium|zinc|iron|cleaning|\d+mg|\d+tablets|ct)$/],
  [/^(phone|mobile|smartphone)$/, /^(tab|buds|watch|fit|projector|book|tshirt|bank|powerbank|reader|gimbal|tripod|earphones?|wallet|wifi|magcharge|mag|skinarma|flash|drive|otg|cooler|clamp|door|tpu|camera|toy|crossbody|chain|pocket|landline|corded|cordless|desk|universal|lens|car|kids|ring|charms?|beads|print|sticker)$/],
  [/^camera$/, /^(cage|speedlite|ipad|iphone|tablet|smartphone|macbook|laptop|galaxy|umbrella|webcam|doorbell|battery|backdrop|flash|softbox|plate|drone|quadcopter|vest|harness|detector|strap|bag|lens)$/],
  [/^drone$/, /^(combat|zone|miniatures?|dice|lenspen|cleaning|warhammer|deck|album|vinyl|osmo|mic|rs|ronin|gimbal|propeller|propellers|landing|nd)$/],
  [/^router$/, /^(welding|battery|table|wood|trimmer|woodworking|ups|bits?|collet)$/],
  [/^(sofa|couch)$/, /^(perfume|throw|gaming|armrest|slipcover|spray|leg|legs|side|table)$/],
  [/^bed$/, /^(bedding|quilts?|duvet|comforter|nurse|call|head|wetting|storage|lounger|newborn|garden|raised|galvanized|inflatable|air|truck|side|bedside|flower|sunbed|warmer|tray|sheet|skirt|canopy|beach|rail|guard|table|bench|camping|camp|travel|kidz|cot|bathtub|sofa|cushion|dolls?|crib|legs?|frame|riser|risers|slats)$/],
  [/^belt$/, /^(شنطه|شنطة|bag|seat|safety|jelly|candy|sour|loofah|sander|sanding|conveyor|timing|fan|pulley|drive|جلي|حامض)$/],
  [/^bra$/, /^(hoses?|dicsa|fittings?|hydraulic|clips?|washing|bag)$/],
  [/^(plant|rose)s?$/, /^(clips?|support|pots?|stand|fertili[sz]er|mask|masks|facial|serum|cream|soap|toner|lotion|scrub|moisturizing|moisturizer|shampoo|essence|cleanser|protein|labels?|tags?|seeder|hanger|sugar|سكر)$/],
  [/^jeans$/, /^(يارن|yarn|yarnart|ربطه|شعر|gaultier|paul|eastpak|hair|ties?|scrunchie|belt|buttons?|patch|patches|perfume|edt|edp)$/],
  [/^guitar$/, /^(lp|cd|vinyl|album|romantic|ep|hero|ps\d|xbox|wii|keychain|strings?|picks?|capo|strap|stand|tuner|hanger|amplifier|pedal|bag|humidifier|sahara|humidipak|maintain|tuning|machine|heads?|cartoon|souvenir|pin|princess|disney|cable|wall|mount|holder|case|capos?|polish|string|bridge|nut|slide|inflatable|charm|pendant|magnet|balloon|dolls?|baby|puzzle|rest|parts?|knobs?|pickups?)$/],
  [/^(diapers?|nappies)$/, /^(cream|rash|bag|bags|bin|pail|caddy|backpack|ointment|sacks?|disposal|كريم)$/],
  [/^litter$/, /^(shovel|scoop|scooper|scoops|mat|mats|box|tray|deodorizer|deodoriser|freshener|liners?|toilet|pan|bags)$/],
  [/^lego$/, /^(ps\d|xbox|switch|wii|gergaoon|storage|keychain|lunch|bottle)$/],
  [/^drone$/, /^(strobe|propellers?|props?|battery|batteries|bag|motor|frame|antenna|charger|backpack|filter|landing)$/],
  [/^mattress$/, /^(shoes?|trekking|camping|inflatable|air|topper|sleeping|hiking|encasement|cot|yoga|baby|crib|pram|moses|basket|kids|toddler|folding)$/],
  [/^wardrobe$/, /^(evening|elevate|your|summer|staple|dress|essential|hinge|interior|malfunction|lighting|light|strip|strp|organi[sz]er|hanger)$/],
  [/^desk$/, /^(doodle|stencils?|fisher|chair|tray|penholder|holder|mounted|usb|hub|clock|easel|calendar|alarm|fan|lamp|organizer|bell|sign|vacuum|decor|phone|arm|mount|converter|pad|mat|riser|toy|shelf|drawer|protector|fan)$/],
  [/^stroller$/, /^(rc|doll|shoes|kids|handlebar|leather|liner|cup|caddy|rain|net|toy|hook|organizer|fan|cat|dog|pet)$/],
  [/^(carpet|rug)$/, /^(underlay|shampoo|cutter|gripper|coaster|coasters|cleaner|tape|sweeper|brush)$/],
  [/^(bike|bicycle)$/, /^(supply|adapter|workstand|stand|toolkit|tools?|pannier|stabilisers?|stabilizers?|stiff|beads|pads?|spacer|brakes?|die|diecast|escooter|scooter|mirror|horn|pedal|fork|rim|hub|spokes?|water|cover|mudguard|trainer|light|lights|mount|mou|handle|handlebar|bar|grip|holder|rack|motorcycle|dirt|stationary|exercise|stem|chain|tyre|tire|seat|bag|toy|key|phone|carrier|repair|jersey|bib|cage|tail|saddle|helmet|pump|gloves?|shorts|shoes|bell|basket|pedals?|cassette|glasses|computer|lock|tricycle|trike|hanger|wall|cover)$/],
  [/^drill$/, /^(manicure|nail|nibbler|bit|bits|ladder|agility|chuck|sds|twist|bushing|adapter|attachment|doctor|dentist|sharpener|brush|press)$/],
  [/^(tyres?|tires?)$/, /^(jump|starter|jack|lift|escooter|sensor|sensors|tpms|chandelier|converting|finish|care|polish|gel|cleaner|dressing|foam|wheelchair|electric|stroller|scooter|bike|air|منفاخ|seal|sealant|patch|inflator|gauge|pump|lever|levers|valve|plug|shine|repair|toy|changer|foam)$/],
  [/^tent$/, /^(cords|poles?|netting|pegs|pop|play|hammock|lantern|light|marquee|cat|dog)$/],
  [/^piano$/, /^(hinge|compartment|pendant|book|keyring|socks|lamp|mat|black|wire)$/],
  [/^guitar$/, /^(book|keyring|hanger|toy|lamp|pick|picks|strings?|capo|pedal)$/],
  [/^(ring|rings)$/, /^(potato|onion|key|light|piston|curtain|napkin|tasbeeh|snap|retaining|seal|oring|teething|doorbell|holder|squid|toss|magic|magnetic|screw|mounting|binder|swim|cake|gym|scrunchie|bearing|foil|balloon|pirate|thread|cushion|الخيط|خيط)$/],
  [/^(honey|tea|dates|coffee|milk|rice|chocolate)$/, /^(dipper|gel|conditioning|conditioner|shampoo|hydration|mask|masque|keratin|soap|shea|repair|lozenges|seeds|roasted|nuts|cereal|almonds|calcite|stones?|melon|sauce|onesie|acrylic|lip|balm|bioaqua|strainer|infuser|essence|botanical|moisturizer|towel|towels|cup|cups|mug|mugs|coaster|table|spoon|spoons|scarf|colour|color|brown|person|sticker|addict|wax|cookies|maamoul|grinder|machine|maker|scoop|filter|filters|server|tamper|frother|kettle|set|canary|bath|scale|glass|paper|papers|candle|dripper)$/],
  [/^(speaker|headphone|earphone|headset)$/, /^(motherboard|internal|wire|grille|connector|bracket|hanger|hook|adapter|splitter|earpads?|cushions?)$/],
  [/^(dryer|straightener)$/, /^(diffuser|holder|nozzle|stand|pouch|vent)$/],
  [/^bag$/, /^(kraft|paper|urine|collection|tea|garbage|trash|ziplock|zipper|sandwich|freezer|vacuum|poly|courier|bin|bean|punching|boxing|sleeping|ice|bread|bubble|treat|candy|popcorn|wrapping|christmas|recloseable|plastic|disposable|drip|sand|organza|gift|blood|resuscitator|grow|carrier|رز)$/],
  [/^(backpack|bag)$/, /^(buckle|fastening|clip|clips|sealer|sealing|keychain|charm|hook|hanger|insert|resealable)$/],
  [/^school$/, /^(lunch|lunchbox|pencil|sticker|costume|labels?)$/],
  [/^knife$/, /^(thumb|palette|painting|craft|blade|glue|putty|sharpener|holder|block|toy|sheath|removal|stand|rack)$/],
  [/^towel$/, /^(\d*sht|sheets|tissue|مبلله|disposable|polish|remover|wet|paper|rail|rack|holder|ring|hook|warmer|clip|refreshing|bar|radiator|stand)$/],
  [/^curtain$/, /^(cup|mug|rod|ring|hook|track|tieback|tape|rail|shower|light|lights|holder|bracket|glider|finial|clip|wire|runner|liner)$/],
  [/^lamp$/, /^(plug|socket|holder|shade|lampshade|adapter|base|wick)$/],
  [/^(football|basketball|volleyball)$/, /^(boxes|hats?|balloons?|gift|wrap|thermal|sleeved|tights|top|food|picks?|bracelet|soft|keychain|cards?|cake|shorts|jersey|shirt|tshirt|socks?|shoes?|boots?|pump|goals?|gloves?|stickers?|table|net|hoop|needle|bag|costume|plush|cookie|cutter|game|ps4|ps5|xbox|balloon|balloons|candle|lamp|book|cup|mug)$/],
  [/^(dumbbell|barbell)$/, /^(bar|rack|collar|threaded|stand|holder|grip)$/],
  [/^yoga$/, /^(bag|strap|carrier|pants|leggings|top|bra|socks|book|holder|towel)$/],
  [/^vitamin$/, /^(rapid|test|makeup|fixer|primer|facial|mask|serum|cream|whitening|cleanser|toner|sunscreen|soap|lotion|skin|gel|face|moisturi[sz]er|eye|lip|scrub|foam|wash|ampoule|shampoo|hair|essence|peel|nail)$/],
  [/^battery$/, /^(cordless|pressure|washer|outlet|audio|jump|jumper|starter|leads|soldering|compressor|isolator|checker|tester|charger|rc|sensor|clamp|terminals?|organi[sz]er|analy[sz]er|holder|case|box|operated|powered|toy|cover|tray|hydrometer|bridge)$/],
  [/^oil$/, /^(plug|gasket|drain|filter|seal|cap|sensor|switch|pump|dipstick|painting|burner|separator|strainer|cooler|hose|wrench|dispenser|control|free|spill|absorber|can|ring|oring)$/],
  [/^oud$/, /^(disinfectant|floor|cleaner|خشبيات|ناصفه|ناصفة|hand|wash|soap|shampoo|lotion|lamp|decoration|softener|detergent)$/],
  [/^ecotank$/, /^(ink|inks|bottle|bottles|refill)$/],
  [/^books?$/, /^(hanging|decoration|pot|vase|stand|holder|light|lamp|ends|shelf|bag|cover|nook|planter)$/],
  [/^umbrella$/, /^(cap|hat|holder|stand|base|stroller|cocktail|light|softbox|plant|decoration)$/],
  [/^(suitcase|luggage)$/, /^(tag|cover|scale|organi[sz]er|strap|sticker|lock|toy|rack|belt|protector|wheel|cubes?)$/],
  [/^wallet$/, /^(case|cover|iphone|magsafe|galaxy|assortment|chain|finder|tracker|toy|insert|pattern|holster)$/],
  [/^pillow$/, /^(تغيير|رضاعه|للاستعمال|lip|lipstick|matte|blush|case|pillowcase|cover|protector|spray|toy|insert|mist|sham|box|chocolate)$/],
  [/^refrigerator$/, /^(connecting|connector|deodori[sz]er|organi[sz]er|thermometer|compressor)$/],
  [/^protector$/, /^(lid|pan|pot|bowl|table|cup|jar|scale|panel|atx|hob|teapot|kettle|mattress|corner|ear|shin|mouth|surge|knee|socket|edge|voltage|pillow|heel|elbow|chest)$/],
  [/^(hijab|shayla)$/, /^(lotion|gluta|vaseline|shampoo|spray|serum|conditioner|pins?|magnet|cap|undercap)$/],
  [/^(bbq|barbecue|grill)$/, /^(corn|stick|flavou?r|flavou?red|chips?|crisps|potato|sauce|snack|piattos|chicken|cheese|seasoning|nuts?|peanuts?|cashews?|noodles?|spicy|ps\d|car|bumper|speaker)$/],
  [/^tap$/, /^(metric|eyelid|masking|tape|dance|shoes|thread|die|wrench|screw|hss|spiral|shoe|flute|m\d+)$/],
  [/^(torch|flashlight)$/, /^(gas|lighter|butane|welding|blow|flame|creme|cutting|nozzle)$/],
  [/^stove$/, /^(cover|liner|guard|knob|lighter|protector|igniter|stand|cleaner|toy|pot|fuel)$/],
  [/^dress$/, /^(socks?|cookies?|cake|jewel(le)?ry|roleplay|shoes|barbie|hanger|sticker|card|pattern|tape|form)$/],
  [/^watch$/, /^(dogs|ps\d|xbox|stop|clock|timer|jigsaw|puzzle|figurine)$/],
  [/^toaster$/, /^(pastr(y|ies)|bags?|tongs?|rack|cover)$/],
  [/^clock$/, /^(razor|blade|gillette|movement|kit|spring|book|puzzle|toy)$/],
  [/^candle$/, /^(bag|gift|holder|warmer|mou?ld|snuffer|wick|lighter|stand|lamp|sticker|trimmer|jar)$/],
  [/^vase$/, /^(stem|bouquet|roses|sponge|foam|filler)$/],
  [/^microphone$/, /^(windscreen|foam|earphone|headphone|headset|webcam|stand|arm|cable|pop|adapter|mount|clip|holder|speaker|camera|karaoke|remote)$/],
  [/^drums?$/, /^(lid|ltr|liter|litre|\d+l|\d+ltr|round|brake|paper|trash|waste|oil|steel|poster|print|shirt|tshirt|vinyl|lp|sticks?|unit|toner|sanding|cable|washing|key|pad|skin|head|stand|bag|throne|machine|grater|speaker|bbq|musical|mop|dehumidifier|pump|smoker|grill|washer|fan|bin|barrel|toy)$/],
  [/^ties?$/, /^(hair|cable|zip|rod|wire|bow|curtain|dye|beanie|front|waist|top|dress|blouse|sandals?|clip|bar|pin|tack|rack|down|wraps?|bag|twist|belt|side|bikini|knot|buckle|swimsuit|skirt|pants|trousers|shoulder|sleeve|waistcoat|cover|scarf|balloon)$/],
  [/^shorts?$/, /^(shorthand|hand|note|notebook|cup|tea|tail|bow|clip|sleeves?|sleeved|stories|story|film|necklace|wig|hair|cable|usb|socks|dress|boots?|jacket|crust|grain|handle|pile|vase|brush|glass|wrench|spoon|extension|screwdriver|knife|nose|bracket|mug|curtain|sticks?)$/],
  [/^soaps?$/, /^(dish|dishes|box|boxes|dispenser|holder|tray|case|saver|mold|mould|pump|bubbles?|opera)$/],
  [/^(remote|ريموت)$/, /^(teether|عضاضه|bulb|key|cover|case|holder|car|toy|fan|light|lamp)$/],
  [/^hammers?$/, /^(sds|drill|bit|bits|chisel|toy|massage|curl|dumbbell|pendant|necklace)$/],
  [/^(trouser|trousers|pant|pants)$/, /^(diapers?|jumbo|pull|hangers?|rack|\d+kg|adult|trucare|kokoshi|pampers|babyjoy)$/],
  [/^cutlery$/, /^(stand|tray|holder|organi[sz]er|drainer|basket|caddy|box|rest|pouch|drawer)$/],
  [/^(mug|cup)$/, /^(cake|cupcake|bath|vanilla|strawberry|chocolate|rack|holder|warmer|noodles?|sleeve|menstrual|suction)$/],
  [/^cushions?$/, /^(foot|lipliner|lipstick|foundation|cut|halo|ring|bb|cc|protective|makeup|compact|spf\d*|plast|filler|insert)$/],
  [/^teapot$/, /^(base|stand|warmer|lid|handle|toy|earrings?|charm)$/],
  [/^boots?$/, /^(pipe|brake|cards?|santa|scraper|tray|cover|covers|car|disk|laces?|socks?|polish|cleaner|charm)$/],
  [/^motorcycles?$/, /^(headlight|light|lamp|beam|cover|gloves?|helmet|jacket|lock|holder|mount|phone|chain|oil|tyre|tire|battery|mirror|seat|horn|switch|lift|stand|bag|cleaner|stickers?|poster|toy|model|puzzle|boots?|pants|goggles|intercom|tools?|rack|pump|grips?|lego|diecast)$/],
  [/^golf$/, /^(ball|balls|vintage|tees?|glove|towel|umbrella|shirt|polo|cap|poster|print|stirrers?|drink|car|sweatshirt|hoodie|cover|covers|headcover|grip|grips|brush|cleaner|bag|organi[sz]er|rack|holder|pen|charm|sock|socks|hat|book|cufflinks)$/],
  [/^lens$/, /^(dual|security|dome|case|cases|protector|protection|magsafe|pan|tilt|wifi|cleaning|wiper|cloth|pen|cap|hood|contact|solution|filter|bag|pouch|mug|adapter|screen)$/],
  [/^ssd$/, /^(heatsink|enclosure|cooler|airflow|laptop|adapter|bracket|dock|docking|reader|screws?|case|caddy|thermal|pads?|mounting)$/],
  [/^aquarium$/, /^(filter|pump|light|heater|gravel|plant|decoration|decor|ornament|sand|net|salt|cleaner|toy|thermometer|siphon|sponge|stone|background|test|siphon|lego|puzzle|food|hose|scraper)$/],
  [/^mouse$/, /^(cat|toy|mickey|minnie|pad|mat|bungee|trap|glue|catnip|grip|plush|feet|skates|jiggler|ميكي|stencil|استنسل)$/],
  [/^keyboard$/, /^(display|storage|rack|keycaps|keycap|switches|lube|cleaning|piano|sticker|stickers|cleaner|tray|yamaha|casio|protector|puller|wrist|palm)$/],
];

/** What a real one nearly always has in its name. Only for short searches: "samsung tv stand" already says what it wants. */
const SIGNS: [RegExp, RegExp][] = [
  [/^(tv|screen)$/, /^(\d+(\.\d+)?inch|led|qled|oled|uhd|4k|fhd|smart|hd|stand|mount|box|remote|unit|\d+gb)$/],
  [/^monitor$/, /^(\d+(\.\d+)?inch|\d+(\.\d+)?hz|ips|led|fhd|qhd|uhd|curved|gaming|oled|va|arm|stand|baby|blood|pressure)$/],
  [/^(phone|mobile|smartphone)$/, /^(\d+(gb|mb|tb)|sim|nokia|keypad|[45]g|unlocked|case|cover|holder|stand|charger)$/],
  [/^pc$/, /^(gaming|desktop|computer|core|i[3579]|ryzen|intel|amd|mini|windows|rtx|\d+gb)$/],
  [/^tablet$/, /^(\d+(gb|tb)|\d+(\.\d+)?inch|android|ipad|tab|matepad|stand|case|cover|holder)$/],
  [/^iron$/, /^(steam|dry|garment|clothes|cordless|handheld|travel|electric|philips|tefal|braun|\d+w|board|vitamin|pan|golf)$/],
  [/^drone$/, /^(dji|gps|camera|4k|hd|quadcopter|fpv|mavic|mini|foldable|flying|rc|remote|brushless|kids|avata|neo|flip|combo|show|agriculture|battery)$/],
  [/^drill$/, /^(cordless|electric|impact|power|driver|rechargeable|machine|\d+v|\d+w|bits?|press|set)$/],
];

/** Words are compared in the singular too. */
const has = (list: string[], re: RegExp) => list.some((w) => re.test(w) || (w.endsWith("s") && re.test(w.slice(0, -1))));

/** The rules that a search can meet. Worked out once, because one search looks at thousands of titles. */
function rulesFor(query: string[]) {
  const named = NAMESAKES.filter(([kind]) => has(query, kind));
  return {
    only: query.length <= 2 && named.length === 1 ? named[0][0] : null,
    others: named.filter(([, other]) => !has(query, other)).map(([, other]) => other),
    signs: query.length <= 2 ? SIGNS.filter(([kind]) => query.some((w) => kind.test(w))).map(([, sign]) => sign) : [],
    cooling: query.includes("air") && query.includes("conditioner"),
    solidGold: query.includes("gold") && has(query, /^(ring|necklace|bracelet|earring|chain|pendant|bangle|anklet)$/) && !query.some((w) => /^(tone|plated|color|colour)$/.test(w)),
  };
}
const known = new WeakMap<string[], ReturnType<typeof rulesFor>>();

/** True when the title is about another thing that shares its name with the one searched for. */
export function isNamesake(query: string[], full: string[]): boolean {
  let rules = known.get(query);
  if (!rules) known.set(query, (rules = rulesFor(query)));
  // "Sofa with table" is a sofa.
  const stop = full.findIndex((w) => w === "with" || w === "includes");
  const title = stop > 0 ? full.slice(0, stop) : full;
  // "Kissing couple with bike" is a figure, and a toy kitchen "with oven" is not an oven.
  if (stop > 0 && rules.only && !has(title, rules.only) && !title.some((w) => query.includes(w)) && has(full, rules.only)) return true;
  if (rules.others.some((other) => has(title, other))) return true;
  if (rules.signs.some((sign) => !full.some((w) => sign.test(w)))) return true;
  if (rules.cooling) {
    // "AC" is also a kind of electric current.
    const named = title.some((w, i) => (w === "conditioner" || w === "conditioning") && title[i - 1] === "air");
    const parts = title.some((w) => /^(compressor|capacitor|remote|bracket|filter|cover|cleaner|cleaning|spray|hose|valve|thermostat|car|vent|deflector|gun)$/.test(w));
    if (parts || !(named || (title.includes("ac") && title.some((w) => /btu|^(ton|split|inverter|window|cassette)$|^\d+(\.\d+)?ton$/.test(w))))) return true;
  }
  // "Gold-tone" is not gold.
  if (rules.solidGold && full.some((w) => /^(tone|toned|plated|filled|vermeil|colou?r|alloy|brass)$/.test(w))) return true;
  // DJI also makes microphones and phone grips.
  return query.includes("drone") && !title.some((w) => /^(drone|quadcopter|mavic|avata|neo|mini|air|flip|inspire|matrice|phantom|fpv)$/.test(w));
}

/** Shops that only answer when a good part of the answers are theirs: a pet shop has "mouse" and "bowl", and is right for "cat food". */
export const SIDE_SHOPS: Goods[] = ["pets", "books", "cards", "flowers", "stationery", "boats"];
/** For household things these are side shops too: a make-up "blender", a "wardrobe" of dresses, a wax "heater". */
export const SIDE_SHOPS_FOR_THINGS: Goods[] = [...SIDE_SHOPS, "perfume", "jewellery", "clothes", "abayas", "shoes", "beauty", "watches", "glasses", "health", "medical", "nutrition", "sweets", "bags"];

/** And for clothes: an end cap, a pill in caps. */
export const SIDE_SHOPS_FOR_CLOTHES: Goods[] = [...SIDE_SHOPS, "garden", "tools", "health", "medical", "nutrition", "beauty", "kitchens", "cleaning", "packaging", "computers", "electronics"];

/** "Sofa 1:50" is a scale model for architects. */
export const isScaleModel = (title: string[]) => title.some((w, i) => w === "1" && /^(12|18|24|32|35|43|48|50|64|72|76|87|100)$/.test(title[i + 1] ?? ""));
