// Decides whether an item is what the person searched for, or only something close to it.

import { isNamesake } from "./kinds";
import type { Tier } from "./types";

/** Words that mean the item goes with a product and is not the product itself. */
const ACCESSORY = new Set(
  "case cases cover covers protector protectors protection tempered charger chargers charging cable cables adapter adaptor adapters adaptors holder mount strap straps pouch sleeve dock docking lens replacement compatible sticker decal keychain lanyard magsafe refill spare hub stylus tripod bumper wallet folio adhesive bracket screwdriver service installation pegs peg poles netting".split(" "),
);

/** Words that only mean "accessory" when the search is for a device or for shoes. */
const DEVICE_EXTRA = new Set(
  "bag bags backpack controller controllers dualsense headset headphones game games stand stands grip grips film skin skins band bands remote organizer cleaner cleaning cooler cooling fan keyboard mouse battery stick tray filter filters toy socks insoles laces trolley station faceplate faceplates portal earbuds earphones earphone headphone wrap wraps toploader briefcase satchel messenger cord repair services support tote".split(" "),
);
/** Paper, moulds and books for a kitchen machine. */
const APPLIANCE = /^(airfryer|fryer|oven|microwave|blender|mixer|kettle|vacuum|dishwasher|toaster|cooker)$/;
const APPLIANCE_EXTRA = new Set("liner liners parchment paper papers mold molds mould moulds recipe recipes accessories accessory silicone glove gloves mitt mitts gasket hose plate plates dish dishes roaster thermometer".split(" "));
const ROBOT = /^(roborock|ecovacs|dreame|roomba|deebot)$/;
const ROBOT_EXTRA = new Set("brush brushes filter filters pad pads roller rollers bag bags parts tank".split(" "));
const GYM = /^(treadmill|elliptical)$/;
const GYM_EXTRA = new Set("lubricant lubricants oil spray mat mats belt cover tracker key keys".split(" "));
const SHOES = /^(shoe|shoes|sneakers|trainers)$/;
const SHOE_EXTRA = new Set("bag bags socks insoles insole laces lace cleaner cleaning rack cabinet box spikes".split(" "));

/** Things sold as "for PS5" or "PS5 ready" that are plainly not the console. */
const CONSOLE_EXTRA = new Set("monitor monitors display ssd nvme capture vr projector triggers headsets wheel pedals racing seat chair support dlc voucher gift".split(" "));
const CONSOLE = /^(ps[1-6]|playstation|xbox|nintendo|switch|console)$/;
const DEVICE = /^(doona|dji|gopro|insta|osmo|iphone|ipad|galaxy|pixel|phone|smartphone|laptop|macbook|ps[1-6]|playstation|xbox|nintendo|switch|tv|camera|drone|smartwatch|watch|tablet)$/;

/**
 * In "bike water bottle", "dress watch" and "luggage scale" the last word is the product.
 * Only words that are products on their own, and never a description, belong here.
 */
const HEAD = new Set(
  "bottle bottles cage brake brakes bell tube tubes pump helmet lock locks lights torch scale scales watch watches glasses table tables desk cereal soup pasta crisps snack snacks bowl container bin rack shelf hook hooks screws tips housing pedal pedals saddle basket trailer computer jersey shorts gloves socks shoes shirt pillow pillows sheet sheets topper frame pads book books puzzle lamp microphone webcam tripod hanger hangers mat dispenser feeder detergent tablets descaler syrup mug mugs cup cups spray shampoo tennis fork forks spoon spoons knives mudguard horn chain multitool flour spaghetti noodles bran candle cloth wheels calculator adaptor remover cartridge toner flask insulated organizer organiser rocker sunshade handlebar cushion pad bit bits wipes cookbook chuck extension sticker stickers clock easel hinge strainer underlay filter filters accessories accessory".split(" "),
);

/** Only the maker's name: the things it makes come first, not cases for them. */
export const MAKER = /^(samsung|apple|huawei|xiaomi|honor|oppo|vivo|oneplus|sony|google|nothing|lg|hp|beats)$/;
const BEFORE_MAKER = /^(new|used|original|genuine|renewed|refurbished|preowned|brand|the|جهاز)$/;
/** "Apple" is also a fruit, "HP" a horsepower and "Medal of Honor" a game. A maker comes first in the name of what it makes. */
function byMaker(maker: string, title: string[]): boolean {
  if (title.find((w) => !BEFORE_MAKER.test(w) && (w !== "apple" || maker !== "beats")) !== maker) return false;
  if (maker === "hp") return !title.some((w) => /^(pump|pumps|dat|tape|motor|compressor|engine|outboard)$/.test(w));
  return maker !== "apple" || title.some((w) => /^(iphone|ipad|macbook|imac|mac|airpods|airtag|watch|tv|pencil|homepod|usb|type|lightning|magsafe|vision|magic|earpods|keyboard|gift|\d+(\.\d+)?inch|\d+(gb|tb|w))$/.test(w));
}
const CLEANING = /^(clean.*|vacuum|vacuums|steam|robot|washer|mop|dyson|bissell)$/;
const TOY = /^(toy|toys|playset|pretend|doll|dolls|dollhouse|collectable)$/;
const HOUSEHOLD = /^(refrigerator|washing|oven|microwave|kitchen|sofa|bed|wardrobe|laptop|phone|car|cars|vacuum|iron|blender|coffee|freezer|dishwasher)$/;

/** Someone who types only "PS5" wants the console. Games and controllers for it come after. */
const CONSOLE_ONLY = new Set("ps5 ps4 ps3 playstation sony xbox series x s one microsoft nintendo switch 2 lite oled pro slim digital disc standard edition version console jailbreak and light neon joy con middle east 7inch game".split(" "));
function isConsole(full: string[]): boolean {
  const title = full.filter((w) => !/^(preowned|pre|owned|preloved|loved|used|refurbished|مجدد)$/.test(w));
  const at = title.findIndex((w) => CONSOLE.test(w) && w !== "console");
  if (at > 4) return false;
  // "Planet Coaster: Console Edition" is a game.
  if (title.some((w, i) => w === "console" && title[i + 1] === "edition" && i < at)) return false;
  if (title.includes("console") || title.slice(Math.max(0, at - 3), at).includes("جهاز")) return true;
  if (title.every((w) => CONSOLE_ONLY.has(w) || COLOURS.has(w) || SIZE.test(w))) return true;
  return at <= 2 && title.slice(at + 1, at + 5).some((w) => /^(slim|digital|disc|standard|oled|lite|bundle|\d+(gb|tb))$/.test(w));
}

const COMPUTER = /^(\d+(gb|tb)|laptop|intel|amd|ryzen|core|celeron|pentium|ultrabook|gaming|windows|macbook|chromebook|hp|dell|lenovo|asus|acer|msi|huawei|samsung|microsoft|ssd|ram|ddr\d?|sodimm)$/;
const SCENT = /^(edp|edt|parfum|cologne|extrait|set|gift)$/;
const NOT_SCENT = /^(cream|lotion|shampoo|conditioner|gel|soap|wash|candle|candles|freshener|diffuser|deodorant|sticker|balm|kit|powder|atomizer|beads)$/;
const FOOD = /^(coffee|tea|milk|honey|chocolate|sugar|rice|dates|vanilla|saffron)$/;
const NOT_FOOD = /^(mask|serum|lotion|shampoo|conditioner|soap|scrub|candle|candles|perfume|edp|edt|cleanser|toner|sunscreen|lipstick|sticker|stickers|skin|face|facial|hand|foot|hair|nail|body|toothpaste|tooth|book|pin|toy|dress|shirt|tshirt)$/;
const BEAUTY = /^(beauty|makeup|sponge|sponges|foundation|brush|brushes|pastel|charcoal|concealer|powder|pencil|puff|eyeshadow|pod|cosmetic)$/;
const NOT_FOR_PETS = /^(beds?|sofa|mattress|chair|blanket|diapers?|nappies|carpet|stroller|pram|tent|shampoo|toys?|brush|bowls?|fountain|carrier)$/;
const PET = /^(cat|cats|dog|dogs|puppy|kitten|kittens|pet|pets|hamster|rabbit|bird)$/;
const NOT_JEWELLERY = /^(hair|swim|key|curtain|napkin|gym|teething|phone|light|binder|sealing|rubber|piston)$/;

/** Words from another part of the shop: coffee face masks for "coffee", paper notebooks for "laptop". */
function otherShelf(query: string[], title: string[]): boolean {
  const wants = (re: RegExp) => query.some((w) => re.test(w));
  const has = (re: RegExp) => title.some((w) => re.test(w));
  if (query.includes("laptop") && title.includes("notebook") && !has(COMPUTER)) return true;
  if (query.includes("perfume") && has(NOT_SCENT) && !wants(NOT_SCENT) && !has(SCENT)) return true;
  if (query.includes("iphone") && !query.includes("airpods") && title.includes("airpods")) return true;
  if (wants(DEVICE) && !query.includes("repair") && title.includes("repair")) return true;
  if (query.includes("laptop") && !query.includes("ram") && title.includes("ram") && title.indexOf("ram") < title.indexOf("laptop") && !has(/^(intel|core|ryzen|amd|celeron|inch|\d+(\.\d+)?inch|i[3579])$/)) return true;
  if (query.includes("printer") && has(/^(toner|cartridge|cartridges|ribbon)$/) && !wants(/^(toner|cartridge|cartridges|ribbon)$/) && !has(/^(wireless|wifi|duplex|scan|scanner|copy)$/)) return true;
  if (query.every((w) => FOOD.test(w)) && has(NOT_FOOD)) return true;
  if (query.includes("blender") && !wants(BEAUTY) && has(BEAUTY)) return true;
  if (isNamesake(query, title)) return true;
  if (wants(NOT_FOR_PETS) && !wants(PET) && has(PET)) return true;
  // "Xbox Series X console magnetic wraps"
  if (wants(CONSOLE) && title.some((w, i) => w === "console" && title.slice(i + 1, i + 5).some((x) => /^(wrap|wraps|skin|skins|cover|covers|case|stand|sticker|stickers|bag|faceplate)$/.test(x)))) return true;
  return wants(/^rings?$/) && !wants(NOT_JEWELLERY) && has(NOT_JEWELLERY);
}

const WATCHMAKER = /^(casio|seiko|tissot|rolex|citizen|omega|swatch|longines|hublot|breitling|tudor|cartier|garmin|fitbit)$/;
const CARD = /^(rtx|gtx|geforce|radeon)$/;
const CPU = /^(ryzen|threadripper|core|ultra)$/;
const CHIP = /^(ryzen|rtx|gtx|radeon|rx|geforce|threadripper)$/;
const PC = /^(pc|laptop|desktop|notebook|prebuilt|workstation|macbook)$/;

/** "256GB/512GB, 256GB" is the page of both sizes with the first one chosen. */
function otherSize(query: string[], title: string[]): boolean {
  const memory = /^(64|128|256|512|1024)gb$|^[1248]tb$/;
  const size = query.find((w) => memory.test(w));
  if (!size || !title.includes(size)) return false;
  const times = (w: string) => title.filter((x) => x === w).length;
  return title.some((w) => w !== size && memory.test(w) && times(w) > times(size));
}

/** Words that turn a model into a different model. */
const VARIANT = new Set("pro max plus ultra mini air fe lite se slim edge fold flip ti super xl e".split(" "));

/** Some of those words are harmless next to certain products: every current PS5 is "slim", and "Edge" can be a graphics card line. */
export function changesModel(word: string, title: string[]): boolean {
  if (!VARIANT.has(word)) return false;
  if (word === "slim") return !title.some((w) => /^ps\d$/.test(w));
  if (word === "edge") return title.includes("galaxy") || title.includes("motorola");
  return true;
}

const MODEL = /\d/;
const SIZE = /^\d+(\.\d+)?(gb|tb|mb|mah|hz|ml|kg|cm|mm|mp|inch|btu|oz|w|g|l|k)$/;

export interface Verdict {
  tier: Tier;
  reason?: "accessory" | "other-model" | "other-brand" | "department";
}

export function judge(query: string[], title: string[]): Verdict {
  const wanted = new Set(query);
  // "Phone with charger" and "console, 2 controllers" include the extra. They are not the extra.
  const joined = title.findIndex((w, i) => w === "with" || (w === "plus" && /^\d$/.test(title[i + 1] ?? "") && !/\d/.test(title[i - 1] ?? "0")) || w === "includes" || w === "console" || w === "disc" || w === "digital");
  const own = joined > 0 ? title.slice(0, joined) : title;
  // "Casio leather strap watch, black dial" is a watch. A strap on its own has no dial.
  const wholeWatch = query.includes("watch") && title.some((w) => /^(dial|analog|analogue|digital|quartz|chronograph|automatic|smartwatch)$/.test(w));
  const extra = (w: string) => (ACCESSORY.has(w) && !(wholeWatch && /^(strap|straps|case)$/.test(w))) || (forDevice && DEVICE_EXTRA.has(w) && !(wholeWatch && /^bands?$/.test(w))) || (forConsole && CONSOLE_EXTRA.has(w)) || (forWatch && w === "box") || (forShoes && SHOE_EXTRA.has(w)) || (forAppliance && APPLIANCE_EXTRA.has(w)) || (forGym && GYM_EXTRA.has(w)) || (forRobot && ROBOT_EXTRA.has(w));
  const forRobot = query.some((w) => ROBOT.test(w));
  const forGym = query.some((w) => GYM.test(w));
  const forAppliance = query.some((w) => APPLIANCE.test(w));
  const forDevice = query.some((w) => DEVICE.test(w));
  const forConsole = query.some((w) => CONSOLE.test(w));
  const forShoes = query.some((w) => SHOES.test(w));
  const forWatch = query.includes("watch") || query.some((w) => WATCHMAKER.test(w));
  // "Laptop, 16GB, backlit keyboard" lists parts of the laptop.
  const computer = own.some((w) => w === "laptop" || w === "macbook") && own.some((w) => /^\d+(gb|tb)$/.test(w)) && !own.slice(0, 5).some(extra) && !own.includes("compatible");
  // "Refrigerator 190L, silver, with bottle holder" is a refrigerator. "Refrigerator cover" is not. So for
  // ordinary things an extra only counts near the name.
  const near = forDevice || forShoes || (query.length === 1 && MAKER.test(query[0])) || !query.some((w) => own.includes(w)) ? own.length : Math.max(...query.map((w) => own.indexOf(w))) + 3;
  const wantsExtra = query.some((w) => ACCESSORY.has(w) || (forDevice && DEVICE_EXTRA.has(w)) || (forConsole && CONSOLE_EXTRA.has(w)) || (forShoes && SHOE_EXTRA.has(w)) || (forAppliance && APPLIANCE_EXTRA.has(w)) || (forGym && GYM_EXTRA.has(w)) || (forRobot && ROBOT_EXTRA.has(w)));
  // "Remote player for PlayStation 5" names the console only after "for".
  const goesWith = title.indexOf("for");
  if (!wantsExtra && goesWith > 0) {
    // A cable for iPhone names the brand first, so for devices only the device word counts.
    const device = query.filter((w) => DEVICE.test(w) || w === "airpods");
    // Without the word Galaxy, "for Samsung Z Fold" is still for a Galaxy.
    const at = (w: string) => title.indexOf(w === "galaxy" && !title.includes(w) ? "samsung" : w);
    if ((device.length ? device : query).every((w) => at(w) > goesWith)) return { tier: "related", reason: "accessory" };
  }
  // "شاشة ايباد" is a spare screen for an iPad.
  if (forDevice && !wantsExtra && !wanted.has("tv") && !wanted.has("screen") && /^(screen|battery|protector)$/.test(title[0])) return { tier: "related", reason: "accessory" };
  // Many shops call any small earbuds "AirPods". Apple's say Apple, or start with the model name.
  if (!wantsExtra && wanted.has("airpods") && !title.includes("apple") && !(title[0] === "airpods" && /^(pro|max|\d.*)$/.test(title[1] ?? ""))) return { tier: "related", reason: "other-brand" };
  if (wanted.has("controller") && own.some((w) => !wanted.has(w) && /^(charging|charger|dock|station|grip|grips|skin|cover|case|battery|batteries|pack|replacement|thumbstick|thumbsticks|joystick|stick|sticks|stand)$/.test(w))) return { tier: "related", reason: "accessory" };
  if (!computer && !wantsExtra && (own.slice(0, near).some((w, i) => extra(w) && !wanted.has(w) && !(w === "mount" && /^(top|bottom)$/.test(own[i - 1]))) || title.some((w) => !wholeWatch && /^(case|cases|cover|covers|protector|protectors)$/.test(w) && title.indexOf(w) < joined + 3))) return { tier: "related", reason: "accessory" };

  // The next two words after the search words, for searches like "bike" or "dress".
  const last = Math.max(...query.map((w) => title.indexOf(w)));
  if (!forDevice && last >= 0) {
    const next = title.slice(last + 1, last + 3);
    const stop = next.findIndex((w) => /^(with|and|for|in|set|by|plus|\d.*)$/.test(w));
    if ((stop < 0 ? next : next.slice(0, stop)).some((w) => HEAD.has(w) && !wanted.has(w))) return { tier: "related", reason: "accessory" };
  }

  // Arabic names start with the thing itself: "paper for the air fryer", "wipes for the abaya".
  if (!wanted.has(title[0]) && /^(paper|wipes|sticker|book)$/.test(title[0]) && title.some((w) => /[\u0600-\u06ff]/.test(w))) return { tier: "related", reason: "accessory" };
  if (query.length === 1 && MAKER.test(query[0]) && !byMaker(query[0], title)) return { tier: "related", reason: "department" };
  // "Inspired by Sauvage" is not Sauvage.
  if (title.some((w, i) => (w === "inspired" && title[i + 1] === "by") || (w === "impression" && title[i + 1] === "of")) && !wanted.has("inspired") && !wanted.has("impression")) return { tier: "related", reason: "other-brand" };
  if (otherShelf(query, title)) return { tier: "related", reason: "department" };
  if (forConsole && query.every((w) => CONSOLE_ONLY.has(w) || COLOURS.has(w) || SIZE.test(w)) && !isConsole(title)) return { tier: "related", reason: "accessory" };

  // Cleaning products and toy versions of household things.
  if (!query.some((w) => CLEANING.test(w)) && title.some((w) => w === "cleaner" || w === "refresher") && !title.some((w) => CLEANING.test(w) && w !== "cleaner")) return { tier: "related", reason: "accessory" };
  if (query.some((w) => HOUSEHOLD.test(w)) && !query.some((w) => TOY.test(w)) && title.some((w) => TOY.test(w))) return { tier: "related", reason: "department" };

  // Monitors that can run TV apps mention "TV" too.
  if (wanted.has("tv") && !wanted.has("monitor") && title.includes("monitor")) return { tier: "related", reason: "department" };
  // In Arabic one word means a TV, a monitor and a phone's glass. Phone parts are not TVs.
  if (wanted.has("screen") && !wantsExtra && !forDevice && !title.some((w) => w === "tv" || w === "monitor") && title.includes("screen")) return { tier: "related", reason: "accessory" };

  // "Watch strap" says what it is.
  if (forWatch && !wantsExtra && title.some((w, i) => /^(strap|straps|band|bands)$/.test(w) && title[i - 1] === "watch")) return { tier: "related", reason: "accessory" };
  // A whole computer is not the graphics card or the processor inside it. Naming both of them means a computer too.
  if (!query.some((w) => PC.test(w)) && [CARD, CPU].some((re) => query.some((w) => re.test(w))) && [CARD, CPU].every((re) => title.some((w) => re.test(w))) && ![CARD, CPU].every((re) => query.some((w) => re.test(w)))) return { tier: "related", reason: "department" };
  if (query.some((w) => CHIP.test(w)) && !query.some((w) => PC.test(w)) && title.some((w, i) => PC.test(w) && title[i - 1] !== "for" && title[i - 2] !== "for")) return { tier: "related", reason: "department" };
  // The Galaxy Ring is Samsung's. A "galaxy" ring is jewellery.
  if (wanted.has("galaxy") && !title.includes("samsung")) for (const w of ["ring", "buds", "watch"]) if (wanted.has(w) && title[title.indexOf("galaxy") + 1] !== w) return { tier: "related", reason: "department" };
  if (!wanted.has("magnet") && title.some((w, i) => w === "magnet" && /^(refrigerator|fridge)$/.test(title[i - 1] ?? ""))) return { tier: "related", reason: "department" };
  // Windows is bought as a key. A laptop only comes with it.
  if (wanted.has("windows") && MODEL.test(query.join("")) && !query.some((w) => PC.test(w)) && title.some((w) => PC.test(w) || /^(motherboard|processor|intel|amd|core|ram|ssd|mouse|keyboard|tablet|webcam|adapter|scanner|printer|usb)$/.test(w))) return { tier: "related", reason: "department" };
  // "Pampers size 3, 5 to 9 kg" is not size 5.
  const size = query[query.indexOf("size") + 1];
  if (wanted.has("size") && /^\d+$/.test(size ?? "")) {
    const says = title.filter((w, i) => /^\d+$/.test(w) && title[i - 1] === "size");
    if (says.length && !says.includes(size)) return { tier: "related", reason: "other-model" };
  }
  if (otherSize(query, title)) return { tier: "related", reason: "other-model" };

  // "iphone 17" should not be answered with an iPhone 17 Pro Max: look just after the model number.
  const model = query.filter((w) => MODEL.test(w) && !SIZE.test(w));
  for (const m of model) {
    const at = title.indexOf(m);
    if (at === -1) continue;
    for (let i = at + 1; i <= at + 3 && i < title.length; i++) {
      if (changesModel(title[i], title) && !wanted.has(title[i])) return { tier: "related", reason: "other-model" };
      if (SIZE.test(title[i])) break;
    }
  }
  // "iPhone 16 with iOS 18" is not an iPhone 18. "Case for iPhone 16 / 17 / 18" is for all three.
  for (const m of model) {
    const before = query[query.indexOf(m) - 1];
    if (!before || !/^(iphone|pixel|galaxy|ipad|hero|switch|oneplus|note)$/.test(before)) continue;
    const runs = title.flatMap((w, i) => {
      if (w !== before) return [];
      const rest = title.slice(i + 1);
      const stop = rest.findIndex((x) => !/^[a-z]?\d{1,3}[a-z]?$/.test(x) && !VARIANT.has(x) && x !== "and");
      return [stop < 0 ? rest : rest.slice(0, stop)];
    });
    if (runs.length && runs.every((r) => r.some((x) => /\d/.test(x)) && !r.includes(m))) return { tier: "related", reason: "other-model" };
  }
  // "MacBook Neo, A18 Pro": the word belongs to the chip, not to the computer.
  if (wanted.has("macbook") || wanted.has("ipad") || wanted.has("iphone")) {
    for (const v of ["pro", "max"]) {
      if (wanted.has(v) && title.includes(v) && !title.some((w, i) => w === v && !/^[am]\d+$/.test(title[i - 1] ?? "") && !(v === "max" && title[i - 1] === "pro" && /^[am]\d+$/.test(title[i - 2] ?? "")))) return { tier: "related", reason: "other-model" };
    }
  }
  return { tier: "match" };
}

const FAMOUS = /^(chanel|dior|creed|ford|gucci|armani|versace|ysl|laurent|hermes|prada|burberry|cartier|rolex|omega|tissot|givenchy|lancome|valentino|montblanc|kurkdjian|baccarat|sauvage|aventus|amouage|jordan|ray|ban|oakley)$/;

/**
 * The price below which an exact match looks wrong. A phone at a tenth of the usual price is
 * nearly always a case, a deposit or a typing mistake. Needs a model or a brand that is never cheap, and enough prices to compare.
 */
export function tooLow(query: string[], prices: number[], used = false): number {
  const model = query.some((w) => MODEL.test(w) && !SIZE.test(w));
  const known = model || query.some((w) => /^(iphone|ipad|macbook|airpods|dyson)$/.test(w)) || (query.includes("apple") && query.includes("watch"));
  if (prices.length < 4) return 0;
  const sorted = [...prices].sort((a, b) => a - b);
  const at = (part: number) => sorted[Math.floor(sorted.length * part)];
  // When shops agree on the price of a famous name, one at a tenth of it is not the same thing. A desk can cost anything.
  if (!known) return !used && prices.length >= 8 && query.length > 1 && query.some((w) => FAMOUS.test(w)) && at(0.75) < at(0.25) * 2.5 ? at(0.5) * 0.1 : 0;
  // "Used iPhone" is anything from a ten-year-old one to this year's.
  return sorted[Math.floor(sorted.length / 2)] * (used && !model ? 0.1 : 0.25);
}

/** A 2016 car at a fifth of what the same cars cost is a deposit, a down payment or a joke. Old cars really can be that cheap. */
export const tooLowForCar = (title: string[], price: number, usual: number) => price < usual * 0.22 && title.some((w) => /^20[12]\d$/.test(w));

/** The middle price, or 0 when there are too few to tell what is usual. */
export function usualPrice(prices: number[]): number {
  return prices.length < 6 ? 0 : [...prices].sort((a, b) => a - b)[Math.floor(prices.length / 2)];
}

/** Something a product can come in: a size, or a colour */
export const isChoice = (w: string) => SIZE.test(w) || COLOURS.has(w) || TYRE.test(w);

/** "205x55r16", the way normalize() writes a tyre size */
export const TYRE = /^(\d{3})x(\d{2})(r\d{2})$/;

const COLOURS = new Set(
  "black white silver gold blue green red pink purple orange yellow grey gray graphite titanium natural desert midnight starlight cosmic deep sage lavender mist brown beige navy violet burgundy cream ivory teal turquoise jet icy silverblue bronze copper rose light dark sky space whitesilver".split(" "),
);

/** The same product in another colour gives the same key, so colours at one price can share a line. */
export function sameProductKey(title: string[]): string {
  return title.filter((w) => !COLOURS.has(w)).join(" ");
}

/** Shoe makers leave out the word: "Nike Dunk Low", "adidas Samba OG". */
export const SHOE_MODELS: Record<string, string[]> = {
  nike: "air force dunk jordan vomero pegasus mercurial vapor phantom tiempo superfly shox cortez blazer zoom rift revolution downshifter slides 270 fg tf".split(" "),
  adidas: "samba gazelle superstar spezial handball campus ultraboost adizero predator copa f50 jane adilette hyperboost sl stan forum ozweego duramo runfalcon galaxy fg tf".split(" "),
  puma: "speedcat suede nitro palermo ballet velocity deviate softride carina fg tf".split(" "),
  asics: "gel kayano nimbus cumulus gt novablast".split(" "),
  newbalance: "990 574 530 9060 327 550 2002r 1906r 1080 740 fresh".split(" "),
  jordan: "retro low mid high".split(" "),
  crocs: "clog clogs sandal sandals slide flip slipper".split(" "),
};

/** Other words shops use for the same thing. */
export const SYNONYMS: Record<string, string[]> = {
  vitamin: ["vit", "vitamins"],
  laptop: ["macbook", "notebook", "vivobook", "ideapad", "thinkpad", "zenbook", "chromebook"],
  sofa: ["couch"],
  couch: ["sofa"],
  perfume: ["edp", "edt", "parfum", "cologne"],
  headphones: ["headset", "headphone"],
  earbuds: ["airpods", "earphones", "tws"],
  drone: ["quadcopter", "dji"],
  swimsuit: ["swimwear", "swimsuits"],
  swimwear: ["swimsuit", "swimsuits"],
  bike: ["bicycle"],
  bicycle: ["bike"],
  phone: ["smartphone", "iphone", "galaxy"],
  mobile: ["smartphone", "iphone", "phone", "galaxy"],
  smartphone: ["iphone", "phone", "galaxy"],
  sneakers: ["sneaker", "trainers"],
  shoes: ["shoe", "sneakers", "sneaker", "trainers"],
  conditioner: ["ac"],
  tyres: ["tyre", "tires", "tire"],
  tyre: ["tyres", "tires", "tire"],
  tires: ["tyres", "tyre"],
  tire: ["tyres", "tyre"],
  diapers: ["nappies", "nappy", "diaper"],
  nappies: ["diapers", "diaper", "nappy"],
  carpet: ["rug", "rugs"],
  rug: ["carpet", "carpets"],
  stroller: ["pram", "pushchair", "buggy"],
  pram: ["stroller", "pushchair"],
  cot: ["crib", "cribs"],
  crib: ["cot", "cots"],
  wardrobe: ["closet"],
  closet: ["wardrobe", "wardrobes"],
  trousers: ["pants"],
  sandals: ["slippers", "slides"],
  hoover: ["vacuum"],
  screen: ["tv", "monitor"],
  playstation: ["ps5", "ps4"],
  protector: ["guard", "tempered"],
  hijab: ["shayla", "sheila", "shaila"],
  shayla: ["sheila", "shaila", "hijab"],
  suitcase: ["luggage"],
  luggage: ["suitcase", "suitcases"],
  toothbrush: ["oralb"],
  jumper: ["sweater", "pullover"],
  sweater: ["jumper", "pullover", "cardigan"],
  trainers: ["sneakers", "sneaker"],
  thermos: ["flask", "tumbler"],
  couches: ["sofa", "sofas"],
  purse: ["handbag", "wallet"],
  handbag: ["purse"],
  soap: ["handwash"],
  bin: ["dustbin"],
  tap: ["faucet"],
  faucet: ["tap", "mixer"],
  bookshelf: ["bookcase"],
  bookcase: ["bookshelf"],
  torch: ["flashlight"],
  flashlight: ["torch"],
  moisturizer: ["moisturiser", "moisturizing", "moisturising"],
  moisturiser: ["moisturizer", "moisturizing", "moisturising"],
  jewelry: ["jewellery"],
  jewellery: ["jewelry"],
  colour: ["color"],
  grill: ["bbq", "barbecue"],
  bbq: ["barbecue", "grill"],
  barbecue: ["bbq", "grill"],
  stove: ["hob", "cooktop"],
  hob: ["cooktop", "stove"],
  duvet: ["comforter", "quilt"],
  comforter: ["duvet", "quilt"],
  thobe: ["thawb", "thob"],
  ssd: ["nvme"],
};

// "Can be used daily" and "for renewed skin" are about new things.
const USED = /\b(pre-?\s?owned|pre-?\s?loved|refurbished|second[- ]hand|open box)\b|[([]\s*renewed\b|\brenewed\s*[)\]]?$|(?<!\b(?:be|is|are|when|if|commonly|widely) )\bused\b(?! (?:on|for|in|with|by|to|as|and|at|during|daily|water|oil|cooking)\b)|(?:مجد+د|مُجدد)(?! (?:ال)?(?:بلاستيك|جلد|لون|دهان|بشرة))|(?<!زمن )مستعمل/i;

/** Refurbished, pre-loved and second-hand items all belong with used items. */
export const isUsed = (title: string) => USED.test(title);

/** A title that only looks like it: "used for cars", "renewed skin", a plastic restorer. An older read of the shop may have marked it as used. */
export const onlyLooksUsed = (title: string) => !USED.test(title) && /\bused\b|\brenewed\b|مجد+د|مُجدد|مستعمل/i.test(title);
