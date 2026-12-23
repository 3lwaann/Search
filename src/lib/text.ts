// Turns product titles and searches into the same simple word list, in English and Arabic.

const ARABIC: [RegExp, string][] = [
  // "للبلايستيشن" is "for the PlayStation", so it is something else that goes with one.
  [/(^|[^\u0600-\u06ff])لل(?=[\u0600-\u06ff]{4})/g, "$1 for "],
  [/(?:جهاز |مشغل )?تحكم عن بعد|ريموت/g, " remote "],
  [/بروتين/g, " protein "],
  [/يد تحكم|يد التحكم|وحده تحكم|وحدة تحكم|عصا التحكم|عصا تحكم|[أا]يادي/g, " controller "],
  [/عجله قياده|عجلة قيادة/g, " wheel "],
  [/واقي شاشه|واقي شاشة|حمايه شاشه|حماية شاشة|لصقه|لصقة/g, " protector "],
  [/حمايه|حماية/g, " protector "],
  [/بطاريه|بطارية/g, " battery "],
  [/جراب|[أا]غطي[ةه]|غطاء|كفر(?!ات)/g, " cover "],
  [/كفرات|اطارات|إطارات|تواير/g, " tyres "],
  [/شاحن/g, " charger "],
  [/كيبل|كابل/g, " cable "],
  [/باور ?بانك/g, " powerbank "],
  [/شاشات|شاشه|شاشة/g, " screen "],
  [/كاميرا/g, " camera "],
  [/طابعه|طابعة/g, " printer "],
  [/جوال|هاتف|تلفون|موبايل/g, " phone "],
  [/قلايه هوائيه|قلاية هوائية|قلايه|قلاية/g, " air fryer "],
  [/مايكرويف|ميكروويف/g, " microwave "],
  [/خلاط/g, " blender "],
  [/قهوه|قهوة/g, " coffee "],
  [/ماكينه|ماكينة|مكينه|مكينة/g, " machine "],
  // Only as a whole word: "فرنسي" means French.
  [/(?<![\u0600-\u06ff])(?:ال)?(?:فرن|افران|أفران)(?![\u0600-\u06ff])/g, " oven "],
  [/مكواه|مكواة/g, " iron "],
  [/مرتبه|مرتبة|دوشق/g, " mattress "],
  [/فيتامين/g, " vitamin "],
  [/مكياج|ميكب/g, " makeup "],
  [/نظاره|نظارة|نظارات/g, " glasses "],
  [/احذيه|أحذية|جزمه|جزمة/g, " shoes "],
  [/فستان/g, " dress "],
  [/عبايه|عباية/g, " abaya "],
  [/سيارات|سياره|سيارة/g, " car "],
  [/مجدده|مجددة|مجدد/g, " refurbished "],
  [/ايفون|آيفون|أيفون/g, " iphone "],
  [/جالكسي|جالاكسي|غالاكسي|قالاكسي/g, " galaxy "],
  [/سامسونج|سامسونغ/g, " samsung "],
  [/بلايستيشن|بلاي ستيشن|بليستيشن|سوني 5/g, " playstation "],
  [/برو/g, " pro "],
  [/ماكس/g, " max "],
  [/الترا|ألترا/g, " ultra "],
  [/بلس/g, " plus "],
  [/ايباد|آيباد/g, " ipad "],
  [/ماك ?بوك/g, " macbook "],
  [/ايربودز|إيربودز/g, " airpods "],
  [/شاومي/g, " xiaomi "],
  [/هواوي/g, " huawei "],
  [/لابتوب|لاب توب|كمبيوتر محمول/g, " laptop "],
  [/تلفزيون|تلفاز/g, " tv "],
  [/ثلاجه|ثلاجة/g, " refrigerator "],
  [/غساله|غسالة/g, " washing machine "],
  [/مكيف/g, " air conditioner "],
  [/مكنسه|مكنسة/g, " vacuum "],
  [/سماعات|سماعه|سماعة/g, " headphones "],
  [/عود(?![\u0600-\u06ff])/g, " oud "],
  [/(?<![\u0600-\u06ff])(?:عطورات|عطور|عطر)(?![\u0600-\u06ff])/g, " perfume "],
  [/ستاند|(?<![\u0600-\u06ff])حامل(?![\u0600-\u06ff])/g, " stand "],
  [/مناديل/g, " wipes "],
  [/(?<![\u0600-\u06ff])ورق(?![\u0600-\u06ff])/g, " paper "],
  [/ملصقات|ملصق|ستيكرات|ستيكر/g, " sticker "],
  [/كتاب|روايه|رواية/g, " book "],
  [/ساعات|ساعه|ساعة/g, " watch "],
  [/كنبه|كنبة|صوفا/g, " sofa "],
  [/سرير/g, " bed "],
  [/طاوله|طاولة/g, " table "],
  [/كرسي/g, " chair "],
  [/حذاء|جوتي/g, " shoes "],
  [/شنطه|شنطة|حقيبه|حقيبة/g, " bag "],
  [/دراجه|دراجة|سيكل/g, " bike "],
  [/تويوتا/g, " toyota "],
  [/لاندكروزر|لاند كروزر/g, " land cruiser "],
  [/كامري/g, " camry "],
  [/كورولا/g, " corolla "],
  [/نيسان/g, " nissan "],
  [/باترول|بترول/g, " patrol "],
  [/هوندا/g, " honda "],
  [/مرسيدس/g, " mercedes "],
  [/بي ?ام ?دبليو/g, " bmw "],
  [/لكزس/g, " lexus "],
  [/فورد/g, " ford "],
  [/هيونداي|هيونداى/g, " hyundai "],
  [/كيا/g, " kia "],
  [/مستعمله|مستعملة|مستعمل/g, " used "],
  [/جيجابايت|جيجا بايت|جيجا|قيقا/g, "gb "],
  [/تيرابايت|تيرا/g, "tb "],
];

const PHRASES: [RegExp, string][] = [
  [/\bplay ?station\b/g, "playstation"],
  [/\bplaystation ([1-6])\b/g, "ps$1"],
  [/\bps ([1-6])\b/g, "ps$1"],
  [/\bi phone\b/g, "iphone"],
  [/\bmac book\b/g, "macbook"],
  [/\bair ?pod\b/g, "airpods"],
  [/\bair pods\b/g, "airpods"],
  [/\bwi fi\b/g, "wifi"],
  [/\bt shirts?\b/g, "tshirt"],
  [/\bhead ?phones?\b/g, "headphones"],
  [/\bear ?phones?\b/g, "earphones"],
  [/\bear ?buds?\b/g, "earbuds"],
  [/\btele ?visions?\b/g, "tv"],
  [/\bfridges?\b/g, "refrigerator"],
  [/\bsmart ?watch(es)?\b/g, "smartwatch"],
  [/\bland ?cruiser\b/g, "land cruiser"],
  [/\bmercedes benz\b/g, "mercedes"],
  [/\bnote ?books?\b/g, "notebook"],
];

const UNITS = "gb|tb|mb|mah|hz|ml|kg|cm|mm|mp|inch|btu|oz";

function plain(s: string): string {
  s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660));
  s = s.replace(/[\u064b-\u0652\u0640]/g, "");
  if (/[\u0600-\u06ff]/.test(s)) {
    // Drop "the" from the front of words, so "الثلاجة" and "ثلاجة" match.
    s = s.replace(/(^|[^\u0600-\u06ff])ال(?!ترا)(?=[\u0600-\u06ff]{3})/g, "$1");
    for (const [re, to] of ARABIC) s = s.replace(re, to);
  }
  s = s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  return s;
}

const UNIT = new RegExp(`(\\d)\\s+(${UNITS})\\b`, "g");
/** One quick look that rules out most titles before the list of phrases is tried. */
const PHRASE_HINT = /play|\bps |\bi phone|mac book|\bair ?pod|\bwi fi|\bt shirt|\bhead ?phone|\bear ?(?:phone|bud)|\btele ?vision|\bfridge|smart ?watch|\bland ?cruiser|benz|\bnote ?book/;

export function normalize(input: string): string {
  let s = input.toLowerCase();
  // Most titles are plain English, so the slower steps only run when a letter outside ASCII is there.
  if (/[^\x00-\x7f]/.test(s)) s = plain(s);
  s = s.replace(/(\d)(?:\s*(?:["”″]|''|inches\b|-inch\b)|in\b)/g, "$1inch ");
  s = s.replace(/(\d)[.,](\d)/g, "$1_$2");
  s = s.replace(/&/g, " and ").replace(/[^a-z0-9_\u0600-\u06ff]+/g, " ");
  s = s.replace(/\b([a-z]{3,})(\d+)(?=\b|[a-z])/g, "$1 $2");
  s = s.replace(UNIT, "$1$2");
  s = s.replace(/_/g, ".").replace(/\s+/g, " ").trim();
  if (PHRASE_HINT.test(s)) for (const [re, to] of PHRASES) s = s.replace(re, to);
  return s;
}

const STOP = new Set(["the", "a", "an", "for", "of", "and", "in", "with", "to", "price", "bahrain", "buy", "cheap", "cheapest", "best", "new"]);

export function words(input: string): string[] {
  const n = normalize(input);
  return n ? n.split(" ") : [];
}

/** Words that matter in a search. Falls back to every word if all of them are filler. */
export function queryWords(q: string): string[] {
  const all = [...new Set(words(q))].slice(0, 12);
  const kept = all.filter((w) => !STOP.has(w));
  const list = kept.length ? kept : all;
  // "Samsung TV 55" means 55 inches.
  const sized = list.some((w) => w === "tv" || w === "screen" || w === "monitor") && !list.some((w) => w.endsWith("inch"));
  return sized ? list.map((w) => (/^(2\d|[3-9]\d|1[01]\d)$/.test(w) ? `${w}inch` : w)) : list;
}

/** True when a and b differ by one typing mistake: a wrong, missing, extra or swapped letter. */
export function oneTypo(a: string, b: string): boolean {
  if (a === b) return false;
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  let i = 0;
  while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

const CASED: Record<string, string> = { ikea: "IKEA", iphone: "iPhone", ipad: "iPad", imac: "iMac", airpods: "AirPods", macbook: "MacBook", playstation: "PlayStation", ps5: "PS5", ps4: "PS4", tv: "TV", rtx: "RTX", gtx: "GTX", lg: "LG", hp: "HP", jbl: "JBL", ssd: "SSD", usb: "USB", bmw: "BMW", gmc: "GMC", samsung: "Samsung", sony: "Sony", apple: "Apple", xbox: "Xbox", nike: "Nike", toyota: "Toyota", nissan: "Nissan", dyson: "Dyson", google: "Google", huawei: "Huawei", xiaomi: "Xiaomi", galaxy: "Galaxy" };

/** A search the way a person would write it: "iphone 17 pro 256gb" becomes "iPhone 17 Pro 256GB". */
export function pretty(q: string): string {
  const s = q.replace(/[a-z][a-z0-9]*/gi, (w) => CASED[w.toLowerCase()] ?? w).replace(/(\d)(gb|tb|mah|l)\b/gi, (_, d, u) => d + (u.toLowerCase() === "mah" ? "mAh" : u.toUpperCase()));
  return s.replace(/(\d)inch\b/g, "$1 inch").replace(/\b(pro|max|plus|ultra|air|mini)\b/g, (w) => w[0].toUpperCase() + w.slice(1)).replace(/^[a-z](?!Phone|Pad|Mac)/, (c) => c.toUpperCase());
}

/** The name a photo keeps while it flies from the front page to the answer. */
export const itemName = (q: string) => `item-${normalize(q).replace(/[^a-z0-9]+/g, "-") || "x"}`;
