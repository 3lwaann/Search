// What a shop sells, in a few words, and a guess of it from the names of its products.

export const GOODS = {
  abayas: ["Abayas, kaftans, jalabiyas", "عبايات وقفاطين وجلابيات"],
  appliances: ["Appliances, TVs, kitchen machines", "أجهزة منزلية وتلفزيونات وأجهزة مطبخ"],
  art: ["Art, crafts, prints", "فنون وأعمال يدوية ولوحات"],
  baby: ["Baby and kids", "أطفال ومواليد"],
  bags: ["Bags, wallets", "حقائب ومحافظ"],
  beauty: ["Makeup, skin care, hair care", "مكياج وعناية بالبشرة والشعر"],
  boats: ["Boat and engine parts", "قطع قوارب ومحركات"],
  books: ["Books, learning", "كتب وتعليم"],
  cameras: ["Cameras, lenses, lighting", "كاميرات وعدسات وإضاءة"],
  cards: ["Collectibles, trading cards", "مقتنيات وبطاقات تداول"],
  cars: ["Car parts, car accessories", "قطع وإكسسوارات سيارات"],
  cleaning: ["Cleaning supplies", "مواد تنظيف"],
  clothes: ["Clothes", "ملابس"],
  coffee: ["Coffee, tea, brewing tools", "قهوة وشاي وأدوات تحضير"],
  computers: ["Computers, PC parts, printers", "كمبيوتر وقطع وطابعات"],
  electronics: ["Electronics, phone accessories", "إلكترونيات وملحقات هواتف"],
  flowers: ["Flowers, bouquets", "زهور وباقات"],
  furniture: ["Furniture", "أثاث"],
  games: ["Video games, gaming gear", "ألعاب فيديو ومعدات ألعاب"],
  garden: ["Plants, garden", "نباتات وحدائق"],
  general: ["Mixed goods", "منتجات متنوعة"],
  gifts: ["Gifts", "هدايا"],
  glasses: ["Glasses, contact lenses", "نظارات وعدسات لاصقة"],
  grocery: ["Food, drinks", "أغذية ومشروبات"],
  health: ["Pharmacy, vitamins", "صيدلية وفيتامينات"],
  home: ["Home, kitchen, decor", "منزل ومطبخ وديكور"],
  jewellery: ["Jewellery", "مجوهرات"],
  kitchens: ["Restaurant and hotel equipment", "معدات مطاعم وفنادق"],
  medical: ["Medical supplies", "مستلزمات طبية"],
  nutrition: ["Sports nutrition", "مكملات رياضية"],
  packaging: ["Packaging, disposables", "تغليف ومنتجات للاستعمال مرة واحدة"],
  perfume: ["Perfume, oud", "عطور وعود"],
  pets: ["Pets", "حيوانات أليفة"],
  printing: ["3D printers, filament", "طابعات ثلاثية الأبعاد وخيوطها"],
  shoes: ["Shoes", "أحذية"],
  sports: ["Sports equipment", "معدات رياضية"],
  stationery: ["Stationery, stickers", "قرطاسية وملصقات"],
  sweets: ["Sweets, cakes, baking", "حلويات وكيك ومستلزمات خبز"],
  tools: ["Tools, building materials", "عدد وأدوات ومواد بناء"],
  toys: ["Toys, games", "ألعاب"],
  usedcars: ["Used cars", "سيارات مستعملة"],
  watches: ["Watches", "ساعات"],
} as const;

export type Goods = keyof typeof GOODS;

/** Words that point to one kind of shop. The first ones win when two kinds have as many. */
const SIGNS: [Goods, RegExp][] = [
  ["abayas", /abaya|kaftan|caftan|jalabiy|hijab|sheila|\bmodest|bisht|thobe|kandura|\bniqab|عباي|قفطان|جلابي|حجاب|شيلة/gi],
  ["perfume", /perfume|parfum|fragrance|\boud\b|bakhoor|bukhoor|incense|\bedp\b|\bedt\b|cologne|\battar\b|\bmusk\b|body mist|عطر|عطور|بخور|عود|مسك/gi],
  ["baby", /\bbab(?:y|ies)\b|toddler|newborn|nursery|stroller|\bkids?\b|children|maternity|\bbibs?\b|onesie|\bgirls?\b|\bboys?\b|swaddle|pacifier|أطفال|اطفال|مواليد/gi],
  ["jewellery", /jewel|necklace|bracelet|earring|\brings?\b|pendant|diamond|\b(?:14|18|21|22)k\b|bangle|anklet|charms?\b|\bpearls?\b|خاتم|سوار|قلاد|مجوهرات/gi],
  ["shoes", /\bshoes?\b|sneaker|sandals?|\bboots?\b|loafers?|\bheels?\b|slippers?|\bmules?\b|footwear|trainers|insoles?|حذاء|أحذية/gi],
  ["bags", /\bbags?\b|handbag|wallet|backpack|\btotes?\b|card ?holder|clutch|luggage|suitcase|\bpurses?\b|duffel|شنط|حقيب|محفظ/gi],
  ["watches", /\bwatch(?:es)?\b|chronograph|timepiece|\bstraps?\b|ساع/gi],
  ["glasses", /sunglasses|eyewear|eyeglasses|\bframes?\b|contact lens|optical|نظار|عدسات/gi],
  ["beauty", /skin ?care|make ?up|cosmetic|lipstick|\blip\b|mascara|foundation|\bserum\b|cleanser|moisturi[sz]er|shampoo|conditioner|hair ?care|\bnails?\b|\bpolish\b|sunscreen|\bspf\b|\btoner\b|beauty|\blash(?:es)?\b|\bbrow\b|body (?:lotion|butter|wash|oil)|face (?:mask|cream|wash)|\bsoap\b|\bwigs?\b|hair extensions?|مكياج|بشرة|كريم|شامبو/gi],
  ["nutrition", /protein|creatine|pre-?workout|\bwhey\b|\bbcaa|electrolyte|mass gainer|amino|sports nutrition/gi],
  ["health", /vitamin|supplement|probiotic|collagen|omega|magnesium|capsules?\b|\bgumm(?:y|ies)\b|pharmacy|wellness|herbal|tablets\b|pain relief|فيتامين/gi],
  ["medical", /medical|\bsurgical|orthop|compression|\bbraces?\b|wheelchair|\bscrubs?\b|stethoscope|\bdental\b|first aid|rollator/gi],
  ["coffee", /coffee|espresso|grinder|\bv60\b|\btea\b|matcha|barista|\bbeans\b|portafilter|قهوة|شاي|بن /gi],
  ["sweets", /chocolate|\bcakes?\b|cookie|\bcand(?:y|ies)\b|\bbaking\b|dessert|sprinkles|brownie|\bdates\b|شوكولا|كيك|حلوي|تمر/gi],
  ["grocery", /\bsauce|\bspices?\b|\bsnacks?\b|\bhoney\b|olive oil|\bfoods?\b|\bjuice|\bgranola|\bnuts\b|\bpasta\b|\brice\b|seasoning|beverage|\bdrinks?\b|caviar|عسل|زيت|بهارات/gi],
  ["computers", /\blaptop|\bpc\b|graphics card|\brtx\b|\bssd\b|motherboard|\bmonitors?\b|keyboard|\bmouse\b|router|server|\bprocessor|\bram\b|macbook|printer|toner|لابتوب|كمبيوتر/gi],
  ["games", /\bps[45]\b|playstation|xbox|nintendo|controller|gaming|\bretro game|video games?/gi],
  ["cameras", /\bcameras?\b|\blens(?:es)?\b|tripod|\bdrones?\b|photograph|lighting kit|gimbal|camcorder|كاميرا/gi],
  ["electronics", /charger|\bcables?\b|power ?bank|earbuds|headphones?|speaker|iphone|\bsamsung\b|phone cases?|\bcases?\b|screen protector|smart ?watch|bluetooth|\busb|\baudio\b|amplifier|electronics|magsafe|شاحن|سماع|جوال/gi],
  ["appliances", /air fryer|vacuum|\bblender|washing machine|refrigerator|microwave|kettle|\bfans?\b|air condition|water filter|purifier|\btoaster|\biron\b/gi],
  ["cars", /\bcars?\b|\bbmw\b|mercedes|toyota|nissan|\baudi\b|porsche|ford\b|wheels?\b|exhaust|brake|suspension|\bbumper|headlight|carplay|motorcycle|\bmotor\b|4x4|off-?road|\btyres?\b|\btires?\b|detailing|سيارات/gi],
  ["boats", /\bboats?\b|marine|yacht|outboard|\banchor|sailing/gi],
  ["cards", /pok[eé]mon|trading card|booster|\bfunko|collectibles?|yu-?gi-?oh|\bmanga\b|\banime\b|figurines?|action figure|\bcomics?\b/gi],
  ["toys", /\btoys?\b|\blego\b|puzzles?|\bplush|board games?|\bdolls?\b|\bgames?\b|jellycat|ألعاب|لعبة/gi],
  ["books", /\bbooks?\b|paperback|hardcover|\bnovel|workbook|flashcards|كتاب|كتب/gi],
  ["stationery", /stationery|notebooks?|\bpens?\b|planner|stickers?|\bjournals?\b|greeting card|\bpencils?\b|washi|قرطاسية/gi],
  ["art", /art prints?|\bprints?\b|canvas|\bpaints?\b|\bposters?\b|\bbrushes\b|craft|\byarn\b|\bbeads?\b|sculpture|embroidery|crochet|fabric|لوحة/gi],
  ["flowers", /flowers?|bouquet|\broses?\b|floral arrangement|ورد|باقة|زهور/gi],
  ["garden", /\bplants?\b|\bgarden|\bseeds?\b|planter|\bpots?\b|fertili[sz]er|hydroponic|\bsoil\b|نبات/gi],
  ["pets", /\bdogs?\b|\bcats?\b|\bpets?\b|\bpuppy|aquarium|\bfish\b|bird food|\bhorse|equestrian|\breptile|قطط|كلاب/gi],
  ["sports", /\bgym\b|fitness|dumbbell|\byoga\b|\bbikes?\b|bicycle|cycling|\bgolf|football|\bsoccer|tennis|padel|\bsurf|\bswim|\bfishing|camping|\btents?\b|\bhiking|boxing|\bski\b|kettlebell|\bracket|basketball|rugby|running/gi],
  ["furniture", /\bsofas?\b|\bchairs?\b|\btables?\b|mattress|furniture|\bdesks?\b|\bbeds?\b|cabinet|wardrobe|\bstools?\b|\bshel(?:f|ves|ving)|أثاث|كرسي|طاولة/gi],
  ["kitchens", /restaurant|commercial kitchen|catering|chafing/gi],
  ["cleaning", /cleaning|detergent|disinfect|laundry|\bmops?\b/gi],
  ["packaging", /packaging|disposable|\bboxes\b|containers\b|paper cups?/gi],
  ["tools", /\btools?\b|\bdrills?\b|\bscrew|\bwrench|hardware|\bvalves?\b|\bsensors?\b|building|\btiles?\b|plumbing|\bpumps?\b|\bled strip|electrical|\bwelding|\bknives?\b/gi],
  ["printing", /3d print|filament|\bpla\b|\bresin\b/gi],
  ["home", /candles?|\bhome\b|\bdecor|kitchen|\bmugs?\b|\bvases?\b|\bcushions?\b|\bpillows?\b|bedding|\bsheets?\b|\btowels?\b|\brugs?\b|\bplates?\b|\bbowls?\b|\blamps?\b|tableware|diffuser|cookware|\bcups?\b|\bbottles?\b|tumbler|منزل|مطبخ|شمع/gi],
  ["gifts", /\bgifts?\b|hampers?|personali[sz]ed|هدايا|هدية/gi],
  ["clothes", /dress|shirt|\btees?\b|hoodie|\bjeans\b|\bpants\b|trousers|\btops?\b|skirt|jacket|sweater|sweatshirt|\bshorts\b|leggings|apparel|clothing|\bcaps?\b|\bhats?\b|\bsocks?\b|swimwear|bikini|lingerie|\bbras?\b|underwear|\bcoats?\b|\bsuits?\b|jumpsuit|\bbelts?\b|scarf|scarves|pajama|saree|blouse|فستان|قميص|بنطلون|ملابس/gi],
];

export function guessGoods(texts: string[]): Goods {
  let best: Goods = "general";
  let most = 1;
  for (const [goods, re] of SIGNS) {
    // Texts that mention it, so one title full of the same word does not decide.
    const n = texts.reduce((sum, t) => sum + (t.match(re) ? 1 : 0), 0);
    if (n > most) [best, most] = [goods, n];
  }
  return best;
}
