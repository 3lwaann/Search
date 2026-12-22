// Turns product titles and searches into the same simple word list, in English and Arabic.

const ARABIC: [RegExp, string][] = [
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
  [/عطور|عطر/g, " perfume "],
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

export function normalize(input: string): string {
  let s = input.toLowerCase();
  s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660));
  s = s.replace(/[\u064b-\u0652\u0640]/g, "");
  if (/[\u0600-\u06ff]/.test(s)) for (const [re, to] of ARABIC) s = s.replace(re, to);
  s = s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  s = s.replace(/(\d)(?:\s*(?:["”″]|''|inches\b|-inch\b)|in\b)/g, "$1inch ");
  s = s.replace(/(\d)[.,](\d)/g, "$1_$2");
  s = s.replace(/&/g, " and ").replace(/[^a-z0-9_\u0600-\u06ff]+/g, " ");
  s = s.replace(/\b([a-z]{3,})(\d+)(?=\b|[a-z])/g, "$1 $2");
  s = s.replace(new RegExp(`(\\d)\\s+(${UNITS})\\b`, "g"), "$1$2");
  s = s.replace(/_/g, ".").replace(/\s+/g, " ").trim();
  for (const [re, to] of PHRASES) s = s.replace(re, to);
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
  return kept.length ? kept : all;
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
