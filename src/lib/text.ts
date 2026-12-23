// Turns product titles and searches into the same simple word list, in English and Arabic.

import { NAMES_AR } from "./names-ar";
import { PHRASES_AR } from "./popular";

const ARABIC: [RegExp, string][] = [
  [/كور [اإأ]ي ?(?=[3579](?!\d))/g, "core i"],
  // Letters are written by their names: "اس 25" is S25, "ام 4" is M4 and "اكس 5" is X5.
  [/(?<![\u0600-\u06ff])[اإأ]س ?(?=\d)/g, " s"], [/(?<![\u0600-\u06ff])[اإأ]يه ?(?=\d)/g, " a"], [/(?<![\u0600-\u06ff])[اإأ]م ?(?=\d)/g, " m"], [/(?<![\u0600-\u06ff])[اإأ]كس ?(?=\d)/g, " x"], [/(?<![\u0600-\u06ff])كيو ?(?=\d)/g, " q"],
  // "للبلايستيشن" is "for the PlayStation", so it is something else that goes with one.
  [/(^|[^\u0600-\u06ff])لل(?=[\u0600-\u06ff]{4})/g, "$1 for "],
  [/(?:جهاز |مشغل )?تحكم عن بعد|ريموت/g, " remote "],
  [/غسال[هة] (?:ال)?ملابس/g, " washing machine "],
  [/(?:ماكين[هة]|مكين[هة]|[آا]ل[هة]|صانع[هة]) (?:ال)?قهو[هة]/g, " coffee machine "],
  // Nuts and coffee are "محمصة" too: roasted.
  [/محمص[هة] (?:ال)?(?:خبز|توست)|^محمص[هة]$/g, " toaster "],
  // Two words that mean one thing come before the single words in them.
  [/غسال[هة] (?:ال)?(?:صحون|اطباق|أطباق)|جلاي[هة] صحون/g, " dishwasher "],
  [/(?:طقم |مفرش |غطاء )(?:سرير|سراير)|شرشف|شراشف|مفرش|مفارش/g, " bedding "],
  [/(?:حوض|أحواض|احواض) (?:ال)?[أا]?سما?ك/g, " aquarium "],
  [/(?:شنط[هة]?|حقيب[هة]|حقائب|شنطه) (?:ال)?سفر/g, " suitcase "],
  [/كرس[يى] (?:ال)?سيار[هة](?: ل?ل?[أا]طفال)?/g, " car seat "],
  [/كرس[يى] (?:ال)?(?:مكتب(?:ي)?)(?![\u0600-\u06ff])/g, " office chair "],
  [/كرس[يى] (?:ال)?(?:جيمنج|قيمنق|جيمنق|ألعاب|العاب)/g, " gaming chair "],
  [/عرب(?:ة|ه|ية|يه|انة|انه) (?:ال)?[أا]طفال/g, " stroller "],
  [/مجفف (?:ال)?شعر|سشوار|[أا]ستشوار/g, " hair dryer "],
  [/سخان (?:ال)?(?:ماء|مي|مياه)/g, " water heater "],
  [/منقي (?:ال)?هواء|جهاز تنقي[هة] (?:ال)?هواء/g, " air purifier "],
  [/جهاز (?:ال)?(?:مشي|جري)|سير كهربا[ئي]ي/g, " treadmill "],
  [/واقي (?:ال)?شمس/g, " sunscreen "],
  [/شاشه كمبيوتر|شاشة كمبيوتر/g, " monitor "],
  [/سجاد[هة] (?:ال)?صلا[هة]/g, " prayer mat "],
  [/سبل[يى]ت/g, " split "],
  [/كرت (?:ال)?شاش[هة]/g, " graphics card "],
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
  [/باور ?بانك/g, " power bank "],
  [/شاشات|شاشه|شاشة/g, " screen "],
  [/كاميرا/g, " camera "],
  [/طابعه|طابعة/g, " printer "],
  [/(?<![\u0600-\u06ff])(?:و|لل|ل|ب|بال)?جوال|هاتف|تلفون|موبايل/g, " phone "],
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
  // Whole words only: "بروش" is a brooch, "التراث" is heritage and "بلسم" is balm.
  [/(?<![\u0600-\u06ff])برو(?=ماكس|[^\u0600-\u06ff]|$)/g, " pro "],
  [/(?<![\u0600-\u06ff])ماكس(?![\u0600-\u06ff])/g, " max "],
  [/(?<![\u0600-\u06ff])(?:الترا|ألترا)(?![\u0600-\u06ff])/g, " ultra "],
  [/(?<![\u0600-\u06ff])بلس(?![\u0600-\u06ff])/g, " plus "],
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
  [/(?<![\u0600-\u06ff])(?:و|ب|ال|بال)?عود(?![\u0600-\u06ff])/g, " oud "],
  [/(?<![\u0600-\u06ff])(?:عطورات|عطور|عطر)(?![\u0600-\u06ff])/g, " perfume "],
  [/ستاند|(?<![\u0600-\u06ff])حامل(?![\u0600-\u06ff])/g, " stand "],
  [/مناديل/g, " wipes "],
  [/(?<![\u0600-\u06ff])ورق(?![\u0600-\u06ff])/g, " paper "],
  [/ملصقات|ملصق|ستيكرات|ستيكر/g, " sticker "],
  [/كتاب|روايه|رواية/g, " book "],
  [/ساعات|ساعه|ساعة/g, " watch "],
  [/كنبه|كنبة|صوفا/g, " sofa "],
  // With this first letter it is a mirror. Without it, "امرأة" is a woman.
  [/مرآ[هة]/g, " mirror "],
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
  [/(?<![\u0600-\u06ff])فورد(?![\u0600-\u06ff])/g, " ford "],
  [/هيونداي|هيونداى/g, " hyundai "],
  // "أكياس" are bags.
  [/(?<![\u0600-\u06ff])كيا(?![\u0600-\u06ff])/g, " kia "],
  [/مستعمله|مستعملة|مستعمل/g, " used "],
  [/جيجابايت|جيجا بايت|جيجابت|جيجا(?![\u0600-\u06ff])|قيقا/g, "gb "],
  [/تيرابايت|(?<![\u0600-\u06ff])تيرا(?![\u0600-\u06ff])/g, "tb "],
];

/** The same phrase with any spelling of the letters, and with or without "the" in front of each word. */
const loosely = (ar: string) =>
  ar.split(" ").map((w) => `(?:ال)?${w.replace(/^ال(?=.{3})(?!عاب$)/, "").replace(/[اأإآ]/g, "[اأإآ]").replace(/[هة]$/, "[هة]").replace(/[يى]$/, "[يى]")}`).join(" +");
const PHRASES_ALL = [...PHRASES_AR, ...NAMES_AR];
const KNOWN_PHRASES = new Map(PHRASES_ALL.map(([ar, en]) => [bare(ar), ` ${en.toLowerCase()} `]));
/** Longest first: "ماكينة حلاقة كهربائية" before "ماكينة حلاقة". */
const PHRASE_AR = new RegExp(`(?<![\\u0600-\\u06ff])(?:${[...new Set(PHRASES_ALL.map(([ar]) => ar))].sort((a, b) => b.length - a.length).map(loosely).join("|")})(?![\\u0600-\\u06ff])`, "g");
function bare(ar: string): string {
  return ar.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").split(/ +/).map((w) => (w.length > 4 && w.startsWith("ال") ? w.slice(2) : w)).join(" ");
}

/** Whole words, in the plain spelling that comes out of the steps before. */
const ARABIC_WORDS = new Map(
  (
    [
      ["sofa", "كنب كنبات كنبايه كنبه اريكه ارائك"],
      ["table", "طاولات ميز"],
      ["chair", "كراسي"],
      ["desk", "مكتب مكاتب"],
      ["refrigerator", "ثلاجات براد"],
      ["freezer", "فريزر مجمد فريزرات"],
      ["washing machine", "غسالات"],
      ["wardrobe", "خزانه خزائن كبت كبتات دولاب دواليب"],
      ["carpet", "سجاد سجاده سجادات زوليه زوالي موكيت"],
      ["curtain", "ستاره ستائر ستاير"],
      ["mirror", "مرايا مرايه"],
      ["cooler", "مبرد مبردات"],
      ["lamp", "مصباح مصابيح لمبه لمبات ابجوره ثريا"],
      ["pillow", "مخده مخدات وساده وسائد"],
      ["blanket", "بطانيه بطانيات لحاف"],
      ["towel", "منشفه مناشف فوطه فوط"],
      ["shelf", "رف رفوف ارفف"],
      ["mattress", "مراتب فرشه دواشق"],
      ["bed", "اسره"],
      ["tent", "خيمه خيام خيم"],
      ["stroller", "عربيه عربانه"],
      ["diapers", "حفاضات حفاض حفايظ بامبرز"],
      ["fan", "مروحه مراوح"],
      ["heater", "دفايه دفايات مدفاه صوبه"],
      ["kettle", "غلايه غلايات"],
      ["toaster", "توستر"],
      ["juicer", "عصاره عصارات"],
      ["grill", "شوايه شوايات"],
      ["pot", "قدر قدور طنجره"],
      ["pan", "مقلاه مقلايه مقالي"],
      ["knife", "سكين سكاكين"],
      ["plate", "صحن صحون اطباق"],
      ["cup", "كوب اكواب"],
      ["bottle", "قنينه مطاره"],
      ["ring", "خاتم خواتم"],
      ["gold", "ذهب ذهبي"],
      ["silver", "فضه فضي"],
      ["necklace", "قلاده قلائد سلسال سلسله"],
      ["bracelet", "سوار اساور اسواره"],
      ["earrings", "اقراط حلق تراجي"],
      ["shirt", "قميص قمصان"],
      ["tshirt", "تيشيرت تيشرت"],
      ["trousers", "بنطلون بناطيل بنطال"],
      ["jeans", "جينز"],
      ["jacket", "جاكيت جاكيتات"],
      ["dress", "فساتين"],
      ["abaya", "عبايات عبي"],
      ["sandals", "نعال صندل صنادل شبشب"],
      ["bag", "شنط حقائب شناط"],
      ["wallet", "محفظه بوك محافظ"],
      ["belt", "حزام احزمه"],
      ["toy", "لعبه العاب عاب"],
      ["kids", "اطفال طفل"],
      ["baby", "رضيع رضع"],
      ["men", "رجالي"],
      ["women", "نسائي"],
      ["cat", "قطط قطه"],
      ["dog", "كلاب كلب"],
      ["bike", "دراجات"],
      ["scooter", "سكوتر سكوترات"],
      ["keyboard", "كيبورد"],
      ["mouse", "ماوس"],
      ["router", "راوتر"],
      ["projector", "بروجكتر بروجيكتر"],
      ["drone", "درون"],
      ["speaker", "سبيكر مكبر"],
      ["microphone", "ميكروفون ميكروفونات مايك مايكروفون مايكروفونات"],
      ["tablet", "تابلت تابليت"],
      ["computer", "كمبيوتر حاسوب"],
      ["bluetooth", "بلوتوث"],
      ["wireless", "لاسلكي لاسلكيه"],
      ["charging", "شحن"],
      ["replacement", "بديل بديله"],
      ["electric", "كهربائي كهربائيه"],
      ["generator", "مولد"],
      ["drill", "دريل"],
      ["saw", "منشار"],
      ["ladder", "سلم"],
      ["shampoo", "شامبو"],
      ["soap", "صابون"],
      ["cream", "كريم"],
      ["serum", "سيروم"],
      ["moisturizer", "مرطب"],
      ["lipstick", "روج"],
      ["honey", "عسل"],
      ["dates", "تمر تمور"],
      ["tea", "شاي"],
      ["chocolate", "شوكولاته شوكولا شوكولاه"],
      ["rice", "ارز رز"],
      ["oil", "زيت"],
      ["milk", "حليب"],
      ["ink", "حبر"],
      ["black", "اسود سوداء"],
      ["white", "ابيض بيضاء"],
      ["red", "احمر حمراء"],
      ["blue", "ازرق زرقاء"],
      ["green", "اخضر"],
      ["pink", "وردي"],
      ["yellow", "اصفر صفراء"],
      ["purple", "بنفسجي بنفسجيه"],
      ["grey", "رصاصي رمادي رماديه"],
      ["brown", "بني بنيه"],
      ["orange", "برتقالي"],
      ["navy", "كحلي"],
      ["beige", "بيج"],
      ["girls", "بنات بناتي"],
      ["boys", "اولاد ولادي"],
      ["skirt", "تنوره تنانير"],
      ["shorts", "شورت شورتات"],
      ["coat", "كوت معطف"],
      ["hat", "قبعه قبعات"],
      ["cotton", "قطن قطني قطنيه"],
      ["leather", "جلد جلدي جلديه"],
      ["wooden", "خشبي خشبيه"],
      ["pen", "قلم"],
      ["pacifier", "لهايه لهايات"],
      ["keychain", "ميداليه"],
      ["spices", "بهارات"],
      ["wool", "صوف"],
      ["sweater", "كنزه كنزات بلوفر بلوفرات سويتر"],
      ["plant", "نبات نبته نباتات"],
      ["candle", "شمعه شموع"],
      ["blazer", "بليزر بليزرات"],
      ["leggings", "ليقنز ليغنز ليجنز ليقنق"],
      ["gloves", "قفازات قفاز"],
      ["scarf", "وشاح اوشحه سكارف"],
      ["mascara", "ماسكارا مسكارا ماسكره"],
      ["brush", "فرشاه فرش"],
      ["hair", "شعر"],
      ["polo", "بولو"],
      ["bowl", "وعاء اوعيه زبديه"],
      ["spoon", "ملعقه ملاعق"],
      ["fork", "شوكه شوك"],
      ["jug", "ابريق اباريق"],
      ["incense burner", "مبخره مباخر"],
      ["helmet", "خوذه خوذ"],
      ["golf", "قولف جولف غولف"],
      ["racket", "مضرب مضارب"],
      ["screwdriver", "مفك مفكات"],
      ["hammer", "مطرقه مطارق شاكوش"],
      ["hose", "خرطوم خراطيم هوز"],
      ["water", "ماء مياه"],
      ["drum", "طبل طبله طبول"],
      ["flowers", "ورد ورده ورود زهور ازهار"],
      ["cushion", "خداديه خداديات"],
      ["nightstand", "كومودينو كوميدينو كومدينه"],
      ["basket", "سله سلال"],
      ["storage", "تخزين"],
      ["swimsuit", "مايوه مايوهات"],
      ["lens", "عدسه"],
      ["lenses", "عدسات"],
      ["flashlight", "كشاف كشافات"],
      ["car", "موتر مواتر"],
      ["inch", "بوصه انش"],
      ["kg", "كيلو كغ كجم"],
    ] as const
  ).flatMap(([en, ar]) => ar.split(" ").map((w) => [w, en] as const)),
);

const PHRASES: [RegExp, string | ((all: string, ...parts: string[]) => string)][] = [
  [/\bfish ?tanks?\b/g, " aquarium "],
  [/\b(?:trash|garbage|waste|rubbish|dust) ?(?:can|bin)s?\b/g, "trash bin"],
  [/\bhigh ?chairs?\b/g, "highchair"],
  [/\btea ?pots?\b/g, "teapot"],
  [/\btoilet (?:rolls?|tissues?)\b/g, "toilet paper"],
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
  [/\bnew balance\b/g, "newbalance"],
  [/\bgraphic cards?\b/g, "graphics card"],
  [/\b(galaxy|samsung) ([asm]) (\d\d)\b/g, "$1 $2$3"],
  [/\bgrand theft auto\b/g, "gta"],
  [/\bgta (iv|vi|v)\b/g, (_, n: string) => `gta ${{ iv: 4, v: 5, vi: 6 }[n]}`],
  // "Split AC 1.5 ton" is an air conditioner.
  [/\b(split|window|inverter|portable|tropical|(?:\d+(?:\.\d+)?)?ton) ac\b/g, "$1 air conditioner"],
  [/\bac (?=\d+(?:\.\d+)? ?ton\b)/g, "air conditioner "],
];

const UNITS = "gb|tb|mb|mah|hz|ml|kg|cm|mm|mp|inch|btu|oz";

function plain(s: string): string {
  s = s.replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x660));
  s = s.replace(/[\u064b-\u0652\u0640]/g, "");
  if (/[\u0600-\u06ff]/.test(s)) {
    // Drop "the" from the front of words, so "الثلاجة" and "ثلاجة" match. "العاب" (toys) starts with these letters itself.
    s = s.replace(/(^|[^\u0600-\u06ff])ال(?!ترا|عاب(?![\u0600-\u06ff]))(?=[\u0600-\u06ff]{3})/g, "$1");
    // "شمسية" alone is an umbrella. With glasses it is sunglasses, also with the maker in between, and with power it is solar.
    if (s.includes("شمسي")) {
      s = s.replace(/نظار(?:[ةه]|ات) ((?:[\u0600-\u06ff]+ ){1,3}?)شمسي(?:[ةه]|ات)(?![\u0600-\u06ff])/g, "نظارات شمسية $1");
      s = s.replace(/(?:[أا]?لواح|لوح|لوحات)? ?(?:بال|لل|ب|ل)?طاق[ةه] شمسي[ةه](?![\u0600-\u06ff])/g, (m) => (/لو/.test(m) ? " solar panel " : " solar "));
      s = s.replace(/(?:[أا]?لواح|لوحات) شمسي[ةه]|لوح شمسي(?![\u0600-\u06ff])/g, " solar panel ").replace(/(?<![\u0600-\u06ff])(?:بال)?شمسي(?![\u0600-\u06ff])/g, " solar ");
    }
    s = s.replace(PHRASE_AR, (m) => KNOWN_PHRASES.get(bare(m)) ?? m);
    for (const [re, to] of ARABIC) s = s.replace(re, to);
  }
  s = s.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  if (/[\u0600-\u06ff]/.test(s)) {
    // What is left of a plural after its first part became English.
    s = s.replace(/(?<=[a-z] )(?:ات|ت|يه|ه)(?![\u0600-\u06ff])/g, " ");
    s = s.replace(/[\u0600-\u06ff]+/g, (w) => ARABIC_WORDS.get(w) ?? (w.length > 4 && w.startsWith("ال") ? ARABIC_WORDS.get(w.slice(2)) : undefined) ?? w);
  }
  s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  return s;
}

/** "5 lbs", "1 litre", "500 gm" and "2 Ton" are written one way each. */
const MEASURES: [RegExp, string][] = [
  [/(\d) ?(?:lbs?|pounds?)\b/g, "$1lb"],
  [/(\d) ?(?:lit(?:re|er)s?|ltrs?|l)\b/g, "$1l"],
  [/(\d) ?(?:gms?|grams?|g)\b/g, "$1g"],
  [/(\d) ?(?:kgs|kilos?|kilograms?)\b/g, "$1kg"],
  [/(\d) ?tons?\b/g, "$1ton"],
];
const MEASURED = /\d ?(?:lb|pound|l|g|kgs|kilo|ton)/;
const UNIT = new RegExp(`(\\d)\\s+(${UNITS})\\b`, "g");
/** One quick look that rules out most titles before the list of phrases is tried. */
const PHRASE_HINT = /\bhigh ?chair|\btea ?pot|(?:galaxy|samsung) [asm] \d|grand theft|\btoilet [rt]|\bgta |\bac\b|play|\bfish ?tank|\b(?:trash|garbage|waste|rubbish|dust) ?(?:can|bin)|\bps |\bi phone|mac book|\bair ?pod|\bwi fi|\bt shirt|\bhead ?phone|\bear ?(?:phone|bud)|\btele ?vision|\bfridge|smart ?watch|\bland ?cruiser|benz|\bnote ?book|\bgraphic card|\bnew balance/;

export function normalize(input: string): string {
  let s = input.toLowerCase();
  // Most titles are plain English, so the slower steps only run when a letter outside ASCII is there.
  if (/[^\x00-\x7f]/.test(s)) s = plain(s);
  s = s.replace(/(\d)(?:\s*(?:["”″]|''|inches\b|-inch\b)|in\b)/g, "$1inch ");
  // A tyre size is one word however it is written: "205/55 R16", "205 55R16", "P205/55ZR16".
  if (/\d\d5[ /-]+[2-8][05]/.test(s)) s = s.replace(/\b(?:p|lt)?(\d\d5)(?:\s*\/\s*([2-8][05])\s*-?\s*(?:z?r)?|[ -]([2-8][05])\s*z?r)\s*[-/]?\s*(1[2-9]|2[0-4])(?!\d)/g, (_, w: string, a: string, b: string, d: string) => ` ${w}x${a ?? b}r${d} `);
  s = s.replace(/(\d)[.,](\d)/g, "$1_$2");
  // "S24+" and "Pro+" are the Plus. "8GB+128GB" is a sum.
  if (s.includes("+")) s = s.replace(/\b([a-z]\d{1,2}|pro|fe)\+(?![\da-z])/g, "$1 plus ");
  s = s.replace(/&/g, " and ").replace(/[^a-z0-9_\u0600-\u06ff]+/g, " ");
  s = s.replace(/\b([a-z]{3,})(\d+)(?=\b|[a-z])/g, "$1 $2");
  s = s.replace(UNIT, "$1$2");
  if (MEASURED.test(s)) for (const [re, to] of MEASURES) s = s.replace(re, to);
  s = s.replace(/_/g, ".").replace(/\s+/g, " ").trim();
  if (PHRASE_HINT.test(s)) for (const [re, to] of PHRASES) s = s.replace(re, to as string);
  return s;
}

const STOP = new Set(["the", "a", "an", "for", "of", "and", "in", "with", "to", "price", "bahrain", "buy", "cheap", "cheapest", "best", "new"]);

export function words(input: string): string[] {
  const n = normalize(input);
  return n ? n.split(" ") : [];
}

/** Samsung's phones */
const GALAXY = /^(s[12]\d|a[0-7]\d|m\d\d|note\d*|fold\d?|flip\d?)$/;
/** Things sold by how much they can store */
const HAS_MEMORY = /^(iphone|ipad|macbook|galaxy|samsung|pixel|phone|smartphone|mobile|laptop|tablet|xiaomi|redmi|poco|honor|huawei|oppo|vivo|realme|oneplus|infinix|tecno|nothing|motorola|ssd|usb|memory|microsd|surface|ps\d|xbox|switch)$/;

/** Words that matter in a search. Falls back to every word if all of them are filler. */
export function queryWords(q: string): string[] {
  const all = [...new Set(words(q))].slice(0, 12);
  const kept = all.filter((w) => !STOP.has(w));
  const list = kept.length ? kept : all;
  // Shops say cot.
  if (list.includes("baby") && list.includes("bed")) list.splice(0, list.length, ...list.filter((w) => w !== "baby" && w !== "bed"), "cot");
  if (list.length === 2 && list.includes("baby") && (list.includes("milk") || list.includes("formula"))) return ["infant", "formula"];
  // Shops write "whey protein" on the tub.
  if (list.includes("protein") && list.includes("powder")) list.splice(list.indexOf("powder"), 1, ...(list.length === 2 ? ["whey"] : []));
  // "Split AC 1.5 ton" is an air conditioner. An "AC adapter" is not.
  const ac = list.indexOf("ac");
  if (ac >= 0 && !list.some((w) => /^(adapters?|adaptors?|chargers?|dc|power|motor|car|cable|plug|dryer|wifi|router)$/.test(w))) list.splice(ac, 1, ...["air", "conditioner"].filter((w) => !list.includes(w)));
  // "Samsung S24" and "S24 Ultra" are Galaxy phones, and "17 Pro Max" is an iPhone.
  if (list.some((w) => GALAXY.test(w)) && !list.includes("tv")) {
    const maker = list.indexOf("samsung");
    if (list.includes("galaxy")) list.splice(maker, maker < 0 ? 0 : 1);
    else if (maker >= 0) list[maker] = "galaxy";
    else if (/^s2\d$/.test(list[0]) && list.some((w) => /^(ultra|plus|fe|\d+gb)$/.test(w))) list.unshift("galaxy");
  }
  if (/^1[1-9]$/.test(list[0]) && list[1] === "pro" && (list.length === 2 || list[2] === "max" || /^\d+(gb|tb)?$/.test(list[2]))) list.unshift("iphone");
  // The iPhone Air came with the 17s, and its name has no number.
  if (list.includes("iphone") && list.includes("air") && list.includes("17")) list.splice(list.indexOf("17"), 1);
  // Someone who types only a tyre size wants tyres.
  if (list.length === 1 && /^\d{3}x\d{2}r\d{2}$/.test(list[0])) return ["tyre", list[0]];
  // A Rubik's cube is a "magic cube" on most boxes, and paper for a printer is A4.
  if (/^(rubiks?|speed)$/.test(list[0]) && list.some((w) => /^cubes?$/.test(w))) list.splice(0, list.length, "magic", "cube");
  if (list.length === 2 && /^(printer|printing|copy|copier|photocopy)$/.test(list[0]) && list[1] === "paper") list[0] = "a4";
  // Shops write "King bed".
  if (list.includes("size") && list.some((w) => /^(king|queen|single|double|twin)$/.test(w))) list.splice(list.indexOf("size"), 1);
  if (list.includes("dining") && list.some((w) => /^\d+$/.test(w)) && list.some((w) => /^(chairs?|people|persons?)$/.test(w))) list.splice(list.findIndex((w) => /^(chairs?|people|persons?)$/.test(w)), 1, "seater");
  if (list[0] === "lv" && list.length > 1) list.splice(0, 1, "louis", "vuitton");
  // "iPhone 17 256" means 256GB. A size that is written out stays as it is.
  if (list.some((w) => HAS_MEMORY.test(w)) && !list.some((w) => /^\d+(gb|tb)$/.test(w))) list.splice(0, list.length, ...list.map((w) => (/^(64|128|256|512)$/.test(w) ? `${w}gb` : w)));
  // "Samsung TV 55" means 55 inches.
  const sized = list.some((w) => /^(tv|screen|monitor|oled|qled|qned|nanocell)$/.test(w)) && !list.some((w) => w.endsWith("inch"));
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

/** How a word sounds. "Headfones" and "headphones", "dison" and "dyson" sound the same. */
export const sound = (w: string) => w.replace(/(.)\1+/g, "$1").replace(/ph/g, "f").replace(/oa/g, "o").replace(/ck|q/g, "k").replace(/c(?=[eiy])/g, "s").replace(/c/g, "k").replace(/z/g, "s").replace(/y/g, "i").replace(/(.)\1+/g, "$1");

const KEYS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
/** How likely one typing mistake turned `meant` into `typed`: a missed or doubled letter, two swapped, or the key next to it. 0 when they differ by more. */
export function slip(typed: string, meant: string): number {
  if (!oneTypo(typed, meant)) return 0;
  // People rarely miss the first letter.
  if (typed.length !== meant.length) return typed[0] === meant[0] ? 1 : 0.4;
  const at = [...typed].findIndex((c, i) => c !== meant[i]);
  if (typed[at] === meant[at + 1]) return 1;
  // "Moniter", "sofe": vowels are easy to mix up, but not at the end, where they make another word.
  if (at > 0 && at < typed.length - 1 && /[aeiou]/.test(typed[at]) && /[aeiou]/.test(meant[at])) return 1;
  const beside = KEYS.some((row) => row.includes(typed[at]) && row.includes(meant[at]) && Math.abs(row.indexOf(typed[at]) - row.indexOf(meant[at])) === 1);
  return beside ? 0.9 : at === 0 ? 0.1 : 0.6;
}

/** Up to two letters wrong, missing, extra or swapped. Only for long words, where that still leaves one likely word. */
export function twoTypos(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 2) return false;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
    }
    if (Math.min(...row) > 2) return false;
    [before, last] = [last, row];
  }
  return last[b.length] <= 2;
}

/** Arabic words this file turns into English, one spelling each. */
const KNOWN_ARABIC = new Map<string, string>([
  ...ARABIC.flatMap(([re, to]) => re.source.split("|").filter((w) => /^[\u0600-\u06ff]{4,}$/.test(w)).map((w): [string, string] => [w.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي"), to.trim()])),
  ...[...ARABIC_WORDS].filter(([w]) => w.length >= 4),
]);

/** "سامسنج" is سامسونج with a letter missing, so it means Samsung. */
export function arabicTypo(w: string): string | undefined {
  if (w.length < 4 || !/^[\u0600-\u06ff]+$/.test(w)) return undefined;
  let best: string | undefined;
  for (const [known, english] of KNOWN_ARABIC) {
    if (!oneTypo(w, known)) continue;
    // A letter is left out more often than one is added.
    if (known.length > w.length) return english;
    best ??= english;
  }
  return best;
}

const CASED: Record<string, string> = { ikea: "IKEA", iphone: "iPhone", ipad: "iPad", imac: "iMac", airpods: "AirPods", macbook: "MacBook", playstation: "PlayStation", ps5: "PS5", ps4: "PS4", tv: "TV", rtx: "RTX", gtx: "GTX", lg: "LG", hp: "HP", jbl: "JBL", ssd: "SSD", usb: "USB", bmw: "BMW", gmc: "GMC", samsung: "Samsung", sony: "Sony", apple: "Apple", xbox: "Xbox", nike: "Nike", toyota: "Toyota", nissan: "Nissan", dyson: "Dyson", google: "Google", huawei: "Huawei", xiaomi: "Xiaomi", galaxy: "Galaxy", lego: "LEGO", dji: "DJI", asus: "ASUS", msi: "MSI", tcl: "TCL", gopro: "GoPro", pixel: "Pixel", ac: "AC", led: "LED", oled: "OLED", hdmi: "HDMI" };

/** A search the way a person would write it: "iphone 17 pro 256gb" becomes "iPhone 17 Pro 256GB". */
export function pretty(q: string): string {
  const s = q.replace(/[a-z][a-z0-9]*/gi, (w) => CASED[w.toLowerCase()] ?? w).replace(/(\d)(gb|tb|mah|l)\b/gi, (_, d, u) => d + (u.toLowerCase() === "mah" ? "mAh" : u.toUpperCase()));
  // "iPhone 17 256" is about 256GB, and models are written "S8" and "V15".
  const sized = /\b(iphone|ipad|macbook|galaxy|pixel|samsung)\b/i.test(s) && !/\d(GB|TB)\b/.test(s) ? s.replace(/\b(64|128|256|512)$/, "$1GB") : s;
  const car = sized.replace(/\b(toyota|nissan|honda|bmw|mercedes|kia|hyundai|ford|gmc|chevrolet|lexus|mazda|mitsubishi|jeep|dodge|infiniti|porsche|audi) ([a-z])(?=[a-z]{3})/i, (_, m: string, c: string) => `${m} ${c.toUpperCase()}`);
  return car.replace(/(?<![\w-])([a-z])(?=\d{1,3}\b)/g, (c) => c.toUpperCase()).replace(/(\d)inch\b/g, "$1 inch").replace(/\b(pro|max|plus|ultra|air|mini)\b/g, (w) => w[0].toUpperCase() + w.slice(1)).replace(/^[a-z](?!Phone|Pad|Mac)/, (c) => c.toUpperCase());
}

/** The name a photo keeps while it flies from the front page to the answer. */
export const itemName = (q: string) => `item-${normalize(q).replace(/[^a-z0-9]+/g, "-") || "x"}`;
