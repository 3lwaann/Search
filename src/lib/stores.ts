import { OWN_SHOPS, sells, SHOPS } from "./shops";
import type { Region } from "./types";

export type Access = "feed" | "pages" | "link";

export interface Store {
  id: string;
  name: string;
  home: string;
  region: Region;
  /** Two letters, for stores outside Bahrain when it is known */
  country?: string;
  /** "used" stores only sell second-hand items. "both" can hold either. */
  kind: "new" | "used" | "both";
  /** feed: full product list with prices. pages: product list, prices read page by page. link: not readable, we link to its search. */
  access: Access;
  sells: string;
  sellsAr: string;
  /** Opens the store's own search. */
  search?: (q: string) => string;
  /** Item groups a link-only store is useful for. Empty means everything. */
  topics?: Topic[];
}

export type Topic = "phones" | "computers" | "home" | "furniture" | "fashion" | "beauty" | "cars" | "sports" | "grocery" | "health" | "toys" | "porsche";

const enc = encodeURIComponent;
const plus = (q: string) => enc(q).replace(/%20/g, "+");
const slug = (q: string) => enc(q.trim().replace(/\s+/g, "-"));
/** A Google search limited to one store. Shows the store's prices when its own search address is not known for certain. */
const onSite = (host: string) => (q: string) => `https://www.google.com/search?q=${plus(`${q} site:${host}`)}`;

const regionOf = (country: string): Region => (country === "BH" ? "bahrain" : ["AE", "SA", "KW", "QA", "OM"].includes(country) ? "gulf" : "world");

export const STORES: Store[] = [
  // Read by the engine
  { id: "extra", name: "eXtra", home: "https://www.extra.com/en-bh", region: "bahrain", kind: "new", access: "pages", sells: "Phones, computers, TVs, appliances", sellsAr: "هواتف وكمبيوتر وتلفزيونات وأجهزة منزلية", search: (q) => `https://www.extra.com/en-bh/search?text=${enc(q)}` },
  { id: "ishop", name: "iShop Bahrain", home: "https://ishopbahrain.com", region: "bahrain", kind: "new", access: "feed", sells: "Phones, tablets, laptops", sellsAr: "هواتف وأجهزة لوحية ولابتوب" },
  { id: "myg", name: "MyG International", home: "https://myginternational.com", region: "bahrain", kind: "new", access: "feed", sells: "Phones, tablets, accessories", sellsAr: "هواتف وأجهزة لوحية وملحقات" },
  { id: "kewalram", name: "Kewalram", home: "https://kewalrams.com", region: "bahrain", kind: "new", access: "feed", sells: "Watches, appliances, luggage, perfume", sellsAr: "ساعات وأجهزة وحقائب سفر وعطور" },
  { id: "decathlon", name: "Decathlon", home: "https://decathlon.bh", region: "bahrain", kind: "new", access: "feed", sells: "Sports clothes, shoes, equipment", sellsAr: "ملابس وأحذية ومعدات رياضية" },
  { id: "computia", name: "Computia", home: "https://computia.me", region: "bahrain", kind: "new", access: "feed", sells: "PC parts, gaming, laptops", sellsAr: "قطع كمبيوتر وألعاب ولابتوب" },
  { id: "gravity", name: "Games Gravity", home: "https://gamesgravity.net", region: "bahrain", kind: "new", access: "pages", sells: "PC parts, gaming gear", sellsAr: "قطع كمبيوتر ومعدات ألعاب" },
  { id: "ourshopee", name: "OurShopee", home: "https://ourshopee.com/bahrain-en/", region: "bahrain", kind: "both", access: "pages", sells: "Phones, perfume, watches, home, pre-owned phones", sellsAr: "هواتف وعطور وساعات ومنزل وهواتف مستعملة" },
  { id: "danube", name: "Danube Home", home: "https://www.danubehome.com/bh/en", region: "bahrain", kind: "new", access: "pages", sells: "Furniture, kitchen, garden", sellsAr: "أثاث ومطبخ وحديقة" },
  { id: "ikea", name: "IKEA", home: "https://www.ikea.com/bh/en/", region: "bahrain", kind: "new", access: "pages", sells: "Furniture, kitchen, home", sellsAr: "أثاث ومطبخ ومنزل" },
  { id: "jalila", name: "Jalila Perfumes", home: "https://www.jalilaperfumes.com", region: "bahrain", kind: "new", access: "pages", sells: "Perfume", sellsAr: "عطور" },
  { id: "asgharali", name: "Asgharali", home: "https://bh.asgharali.com", region: "bahrain", kind: "new", access: "feed", sells: "Perfume, oud", sellsAr: "عطور وعود" },
  { id: "ajmal", name: "Ajmal", home: "https://en-bh.ajmal.com", region: "bahrain", kind: "new", access: "feed", sells: "Perfume, oud", sellsAr: "عطور وعود" },
  { id: "shopkees", name: "Shopkees", home: "https://shopkees.com", region: "bahrain", kind: "new", access: "feed", sells: "Printers, computers, phones", sellsAr: "طابعات وكمبيوتر وهواتف" },
  { id: "mumzworld", name: "Mumzworld", home: "https://www.mumzworld.com/bh-en", region: "bahrain", kind: "new", access: "pages", sells: "Baby, toys", sellsAr: "أطفال وألعاب" },
  { id: "matalan", name: "Matalan", home: "https://www.matalanme.com/bh_en", region: "bahrain", kind: "new", access: "pages", sells: "Clothes, home", sellsAr: "ملابس ومنزل" },
  { id: "asas", name: "Asas", home: "https://asasonline.net/en-bh", region: "gulf", country: "SA", kind: "new", access: "pages", sells: "Phones, electronics, beauty tools", sellsAr: "هواتف وإلكترونيات وأجهزة تجميل" },
  { id: "iherb", name: "iHerb", home: "https://www.iherb.com", region: "world", kind: "new", access: "pages", sells: "Vitamins, food, beauty", sellsAr: "فيتامينات وأغذية وتجميل" },
  { id: "ebay", name: "eBay", home: "https://www.ebay.com", region: "world", kind: "both", access: "link", sells: "Everything, new and used", sellsAr: "كل شيء، جديد ومستعمل", search: (q) => `https://www.ebay.com/sch/i.html?_nkw=${plus(q)}&_sop=15` },
  { id: "bahcar", name: "Bahrain Cars", home: "https://www.bahcar.com", region: "bahrain", kind: "used", access: "pages", sells: "Cars", sellsAr: "سيارات" },
  { id: "icartea", name: "iCarTea", home: "https://bahrain.icartea.com/en/used-cars", region: "bahrain", kind: "used", access: "pages", sells: "Cars", sellsAr: "سيارات" },
  { id: "gccauto", name: "GCC Auto Trader", home: "https://gccautotrader.com", region: "bahrain", kind: "used", access: "pages", sells: "Cars", sellsAr: "سيارات" },
  { id: "sahara", name: "Sahara Motors", home: "https://www.saharamotorsbh.com", region: "bahrain", kind: "used", access: "pages", sells: "Cars", sellsAr: "سيارات" },
  { id: "aldana", name: "Al Dana Cars", home: "https://aldanacars.com", region: "bahrain", kind: "used", access: "pages", sells: "Cars", sellsAr: "سيارات" },
  ...OWN_SHOPS.map(([id, name, host, goods]): Store => ({ id, name, home: `https://${host}`, region: "bahrain", country: "BH", kind: "new", access: "pages", ...sells(goods) })),
  ...SHOPS.map((x): Store => ({ id: x.id, name: x.name, home: x.home, region: regionOf(x.country), country: x.country, kind: x.used ? "used" : "new", access: "feed", sells: x.sells, sellsAr: x.sellsAr })),

  // Not readable: these stores block or refuse bots, so we link to their search
  { id: "sharaf", name: "Sharaf DG", home: "https://bahrain.sharafdg.com", region: "bahrain", kind: "new", access: "link", sells: "Phones, computers, appliances", sellsAr: "هواتف وكمبيوتر وأجهزة", topics: ["phones", "computers", "home"], search: (q) => `https://bahrain.sharafdg.com/?q=${enc(q)}&post_type=product` },
  { id: "noon", name: "noon", home: "https://www.noon.com/bahrain-en/", region: "bahrain", kind: "new", access: "link", sells: "Everything", sellsAr: "كل شيء", search: (q) => `https://www.noon.com/bahrain-en/search/?q=${enc(q)}` },
  { id: "lulu", name: "LuLu Hypermarket", home: "https://gcc.luluhypermarket.com/en-bh", region: "bahrain", kind: "new", access: "link", sells: "Groceries, phones, home", sellsAr: "بقالة وهواتف ومنزل", topics: ["phones", "home", "grocery", "computers"], search: onSite("gcc.luluhypermarket.com/en-bh") },
  { id: "virgin", name: "Virgin Megastore", home: "https://www.virginmegastore.bh", region: "bahrain", kind: "new", access: "link", sells: "Phones, games, books, music", sellsAr: "هواتف وألعاب وكتب وموسيقى", topics: ["phones", "computers"], search: (q) => `https://www.virginmegastore.bh/en/search/?text=${enc(q)}` },
  { id: "microless", name: "Microless", home: "https://bahrain.microless.com", region: "bahrain", kind: "new", access: "link", sells: "Computers, gaming, phones", sellsAr: "كمبيوتر وألعاب وهواتف", topics: ["computers", "phones"], search: onSite("bahrain.microless.com") },
  { id: "imachines", name: "iMachines", home: "https://imachines.bh", region: "bahrain", kind: "new", access: "link", sells: "Apple products", sellsAr: "منتجات أبل", topics: ["phones", "computers"], search: onSite("imachines.bh") },
  { id: "arafa", name: "Arafa Phones", home: "https://arafaphones.com", region: "bahrain", kind: "new", access: "link", sells: "Phones", sellsAr: "هواتف", topics: ["phones"], search: onSite("arafaphones.com") },
  { id: "carrefour", name: "Carrefour", home: "https://www.carrefourbahrain.com", region: "bahrain", kind: "new", access: "link", sells: "Groceries, home, phones", sellsAr: "بقالة ومنزل وهواتف", topics: ["grocery", "home", "phones"], search: onSite("carrefourbahrain.com") },
  { id: "ashrafs", name: "Ashrafs", home: "https://www.ashrafsbahrain.com", region: "bahrain", kind: "new", access: "link", sells: "Electronics, watches, homeware", sellsAr: "إلكترونيات وساعات وأدوات منزلية", topics: ["home", "phones", "fashion"], search: onSite("ashrafsbahrain.com") },
  { id: "homecentre", name: "Home Centre", home: "https://www.homecentre.com/bh/en", region: "bahrain", kind: "new", access: "link", sells: "Furniture, home", sellsAr: "أثاث ومنزل", topics: ["furniture", "home"], search: onSite("homecentre.com/bh/en") },
  { id: "homebox", name: "Homebox", home: "https://www.homeboxstores.com/bh/en", region: "bahrain", kind: "new", access: "link", sells: "Furniture, home", sellsAr: "أثاث ومنزل", topics: ["furniture", "home"], search: onSite("homeboxstores.com/bh/en") },
  { id: "centrepoint", name: "Centrepoint", home: "https://www.centrepointstores.com/bh/en", region: "bahrain", kind: "new", access: "link", sells: "Clothes, shoes, beauty", sellsAr: "ملابس وأحذية وتجميل", topics: ["fashion", "beauty", "sports"], search: onSite("centrepointstores.com/bh/en") },
  { id: "namshi", name: "Namshi", home: "https://en-bahrain.namshi.com", region: "bahrain", kind: "new", access: "link", sells: "Fashion, beauty", sellsAr: "أزياء وتجميل", topics: ["fashion", "beauty", "sports"], search: onSite("namshi.com/bahrain-en") },
  { id: "footlocker", name: "Foot Locker", home: "https://www.footlocker.com.bh/en/", region: "bahrain", kind: "new", access: "link", sells: "Sneakers, sportswear", sellsAr: "أحذية وملابس رياضية", topics: ["fashion", "sports"], search: onSite("footlocker.com.bh") },
  { id: "adidas", name: "adidas", home: "https://www.adidas.com/bh/en", region: "bahrain", kind: "new", access: "link", sells: "Shoes, sportswear", sellsAr: "أحذية وملابس رياضية", topics: ["fashion", "sports"], search: onSite("adidas.com/bh/en") },
  { id: "talabat", name: "Talabat", home: "https://www.talabat.com/bahrain", region: "bahrain", kind: "new", access: "link", sells: "Groceries, pharmacies, pet shops", sellsAr: "بقالة وصيدليات ومحلات الحيوانات", topics: ["grocery", "beauty"], search: onSite("talabat.com/bahrain") },
  { id: "petzone", name: "Petzone", home: "https://petzone.com/bh/en/", region: "bahrain", kind: "new", access: "link", sells: "Pet food and supplies", sellsAr: "مستلزمات الحيوانات", topics: ["grocery"], search: onSite("petzone.com/bh") },
  { id: "geekay", name: "Geekay", home: "https://www.geekay.com/bahrain_en", region: "bahrain", kind: "new", access: "link", sells: "Video games, consoles", sellsAr: "ألعاب فيديو وأجهزة", topics: ["computers", "phones"], search: onSite("geekay.com/bahrain_en") },
  { id: "farq", name: "Farq", home: "https://www.farqbh.com", region: "bahrain", kind: "new", access: "link", sells: "Compares Bahrain phone prices", sellsAr: "مقارنة أسعار الهواتف", topics: ["phones", "computers"], search: onSite("farqbh.com") },
  { id: "labeb", name: "Labeb", home: "https://bh.labeb.com", region: "bahrain", kind: "both", access: "link", sells: "Compares Bahrain prices and offers", sellsAr: "مقارنة أسعار وعروض", topics: ["phones", "computers", "home"], search: onSite("bh.labeb.com") },
  { id: "boutiqaat", name: "Boutiqaat", home: "https://www.boutiqaat.com/en-bh/women/", region: "bahrain", kind: "new", access: "pages", sells: "Makeup, perfume, skin care", sellsAr: "مكياج وعطور وعناية بالبشرة" },
  { id: "ansar", name: "Ansar Gallery", home: "https://www.ansargallery.bh", region: "bahrain", kind: "new", access: "link", sells: "Groceries, furniture, electronics", sellsAr: "بقالة وأثاث وإلكترونيات", search: onSite("ansargallery.bh") },
  { id: "bhelectronics", name: "Bahrain Electronics", home: "https://bahrainelectronics.store", region: "bahrain", kind: "new", access: "link", sells: "Computers, drones, cameras", sellsAr: "كمبيوتر ودرون وكاميرات", topics: ["computers", "phones"], search: onSite("bahrainelectronics.store") },
  { id: "toyx", name: "TOYX", home: "https://toyxstore.com/en", region: "bahrain", kind: "new", access: "link", sells: "Toys", sellsAr: "ألعاب", topics: ["toys"], search: (q) => `https://toyxstore.com/en/search?q=${enc(q)}` },
  { id: "bolo", name: "BOLO", home: "https://www.bolo.bh", region: "bahrain", kind: "new", access: "link", sells: "Everything, imported", sellsAr: "كل شيء، مستورد", search: onSite("bolo.bh") },
  { id: "tyres", name: "Bahrain Tyres", home: "https://www.bahraintyres.com", region: "bahrain", kind: "new", access: "link", sells: "Tyres", sellsAr: "إطارات", topics: ["cars"], search: onSite("bahraintyres.com") },
  { id: "muji", name: "Muji", home: "https://www.muji.bh/en/", region: "bahrain", kind: "new", access: "link", sells: "Clothes, home, stationery", sellsAr: "ملابس ومنزل وقرطاسية", topics: ["fashion", "furniture", "home"], search: onSite("muji.bh") },
  { id: "redtag", name: "REDTAG", home: "https://bh.redtagfashion.com/en", region: "bahrain", kind: "new", access: "link", sells: "Clothes, home", sellsAr: "ملابس ومنزل", topics: ["fashion"], search: onSite("bh.redtagfashion.com") },
  { id: "maxfashion", name: "Max Fashion", home: "https://www.maxfashion.com/bh/en", region: "bahrain", kind: "new", access: "link", sells: "Clothes, shoes", sellsAr: "ملابس وأحذية", topics: ["fashion"], search: onSite("maxfashion.com/bh") },
  { id: "bfab", name: "bfab", home: "https://bfab.com/bh_en", region: "bahrain", kind: "new", access: "link", sells: "Clothes, shoes", sellsAr: "ملابس وأحذية", topics: ["fashion"], search: onSite("bfab.com/bh_en") },
  { id: "amazonae", name: "Amazon.ae", home: "https://www.amazon.ae", region: "gulf", country: "AE", kind: "new", access: "link", sells: "Everything", sellsAr: "كل شيء", search: (q) => `https://www.amazon.ae/s?k=${plus(q)}&s=price-asc-rank` },
  { id: "amazon", name: "Amazon.com", home: "https://www.amazon.com", region: "world", kind: "new", access: "link", sells: "Everything", sellsAr: "كل شيء", search: (q) => `https://www.amazon.com/s?k=${plus(q)}&s=price-asc-rank` },
  { id: "desertcart", name: "Desertcart", home: "https://bahrain.desertcart.com", region: "world", kind: "new", access: "link", sells: "Imports from the US, UK and India", sellsAr: "استيراد من أمريكا وبريطانيا والهند", search: onSite("bahrain.desertcart.com") },
  { id: "ubuy", name: "Ubuy", home: "https://www.ubuy.com.bh/en/", region: "world", kind: "new", access: "link", sells: "Imports from the US, UK and Japan", sellsAr: "استيراد من أمريكا وبريطانيا واليابان", search: onSite("ubuy.com.bh") },
  { id: "aliexpress", name: "AliExpress", home: "https://www.aliexpress.com", region: "world", kind: "new", access: "link", sells: "Everything", sellsAr: "كل شيء", search: (q) => `https://www.aliexpress.com/w/wholesale-${slug(q)}.html?SortType=price_asc` },
  { id: "newegg", name: "Newegg", home: "https://www.newegg.com/global/bh-en/", region: "world", kind: "new", access: "link", sells: "PC parts, computers", sellsAr: "قطع كمبيوتر", topics: ["computers"], search: onSite("newegg.com/global/bh-en") },

  // Used, link only
  { id: "opensooq", name: "OpenSooq", home: "https://bh.opensooq.com/en", region: "bahrain", kind: "used", access: "link", sells: "Everything", sellsAr: "كل شيء", search: onSite("bh.opensooq.com") },
  { id: "dubizzle", name: "dubizzle", home: "https://www.dubizzle.com.bh", region: "bahrain", kind: "used", access: "link", sells: "Everything", sellsAr: "كل شيء", search: (q) => `https://www.dubizzle.com.bh/en/ads/q-${slug(q)}/` },
  { id: "facebook", name: "Facebook Marketplace", home: "https://www.facebook.com/marketplace/", region: "bahrain", kind: "used", access: "link", sells: "Everything", sellsAr: "كل شيء", search: (q) => `https://www.facebook.com/marketplace/search/?query=${enc(q)}` },
  { id: "friday", name: "FridayMarket", home: "https://bh.fridaymarket.com", region: "bahrain", kind: "used", access: "link", sells: "Furniture, phones, cars", sellsAr: "أثاث وهواتف وسيارات", search: onSite("bh.fridaymarket.com") },
  { id: "expatriates", name: "Expatriates", home: "https://www.expatriates.com/classifieds/bahrain/", region: "bahrain", kind: "used", access: "link", sells: "Cars, furniture, phones", sellsAr: "سيارات وأثاث وهواتف", search: onSite("expatriates.com/cls") },
  { id: "porsche", name: "Porsche Approved", home: "https://finder.porsche.com/bh/en-BH/search", region: "bahrain", kind: "used", access: "link", sells: "Used Porsche cars", sellsAr: "سيارات بورشه مستعملة", topics: ["porsche"], search: () => "https://finder.porsche.com/bh/en-BH/search" },
  { id: "yallamotor", name: "YallaMotor", home: "https://bahrain.yallamotor.com/used-cars", region: "bahrain", kind: "used", access: "link", sells: "Cars", sellsAr: "سيارات", topics: ["cars"], search: onSite("bahrain.yallamotor.com") },
  { id: "arabiawheel", name: "ArabiaWheel", home: "https://bahrain.arabiawheel.com/used-car", region: "bahrain", kind: "used", access: "link", sells: "Cars", sellsAr: "سيارات", topics: ["cars"], search: onSite("bahrain.arabiawheel.com") },
  { id: "mstaml", name: "Mstaml", home: "https://www.mstaml.com/bh/", region: "bahrain", kind: "used", access: "link", sells: "Cars, phones, home", sellsAr: "سيارات وهواتف ومنزل", search: onSite("mstaml.com/bh") },
];

export const STORE = new Map(STORES.map((s) => [s.id, s]));

const TOPIC_WORDS: [Topic, RegExp][] = [
  ["porsche", /\b(porsche|cayenne|macan|panamera|taycan|911)\b/],
  ["cars", /\b(car|cars|suv|toyota|nissan|honda|bmw|mercedes|lexus|ford|hyundai|kia|audi|porsche|cayenne|macan|panamera|taycan|gmc|chevrolet|jeep|mazda|mitsubishi|land|patrol|camry|corolla|tahoe|yukon|dodge|cadillac|infiniti|volkswagen|suzuki|geely|chery|haval|changan|tyre|tire)\b/],
  ["phones", /\b(iphone|galaxy|samsung|pixel|xiaomi|redmi|huawei|honor|oppo|vivo|oneplus|nothing|phone|mobile|ipad|tablet|airpods|earbuds|smartwatch|apple|charger|powerbank)\b/],
  ["computers", /\b(laptop|macbook|pc|rtx|gtx|ryzen|intel|monitor|ssd|keyboard|mouse|gaming|ps5|ps4|xbox|nintendo|switch|playstation|printer|router|gpu|cpu|ddr\d|motherboard)\b/],
  ["furniture", /\b(sofa|bed|table|chair|desk|wardrobe|mattress|cabinet|shelf|furniture|dresser|couch|curtain|rug|carpet)\b/],
  ["home", /\b(refrigerator|washing|machine|vacuum|conditioner|oven|microwave|blender|kettle|coffee|airfryer|fryer|tv|iron|dishwasher|cooker|pan|heater|fan|lamp|dyson)\b/],
  ["beauty", /\b(perfume|parfum|edp|edt|oud|makeup|lipstick|serum|cream|shampoo|sunscreen|cologne)\b/],
  ["fashion", /\b(dress|shirt|tshirt|jeans|shoes|sneakers|bag|watch|jacket|abaya|sunglasses|heels|hoodie|nike|adidas)\b/],
  ["sports", /\b(bike|bicycle|treadmill|dumbbell|dumbbells|football|tennis|padel|racket|tent|camping|yoga|gym|swim|swimming|running)\b/],
  ["health", /\b(vitamin|protein|creatine|omega|collagen|supplement|magnesium|zinc|whey)\b/],
  ["toys", /\b(toy|toys|lego|doll|barbie|puzzle|baby|stroller|crib|kids|plush|hotwheels|diapers)\b/],
  ["grocery", /\b(rice|milk|water|food|snack|chocolate|diapers|detergent|cat|dog|pet)\b/],
];

export function topicsOf(normalized: string): Topic[] {
  return TOPIC_WORDS.filter(([, re]) => re.test(normalized)).map(([t]) => t);
}

/** Bahrain first, then the Gulf, then the world. A store that focuses on the topic beats a general one. */
const rank = (s: Store, topics: Topic[]) => ["bahrain", "gulf", "world"].indexOf(s.region) * 2 + (s.topics && topics.length ? 0 : 1);

/** Link-only stores worth opening for this search. Stores that focus on the topic come before general ones. */
export function linkStores(normalized: string, used: boolean): Store[] {
  const topics = topicsOf(normalized);
  return STORES.filter((s) => {
    if (s.access !== "link") return false;
    if (used ? s.kind === "new" : s.kind === "used") return false;
    return !s.topics || !topics.length || s.topics.some((t) => topics.includes(t));
  }).sort((a, b) => rank(a, topics) - rank(b, topics));
}
