// The words of the privacy, cookies and terms pages. Every line says what the site really does.
// When the site starts to keep, send or show something new, change these pages in the same commit, and the date.

export type Policy = "privacy" | "cookies" | "terms";

/** Who runs the site. The law asks for the full name and the address of that person (Law 30 of 2018, article 17).
 *  What is empty is not shown. This file is public, so fill it in only when the owner says so. */
export const OWNER = { name: "", address: "", email: "" };

/** The last change to any of these pages */
export const UPDATED = "2026-12-23";

export interface Doc {
  title: string;
  /** What matters most, in three short lines */
  short: [string, string, string];
  parts: { id: string; title: string; text: string[] }[];
}

/** What the browser keeps, and for how long. The names are the real ones. */
export const KEPT: { name: string; cookie?: true; en: [string, string]; ar: [string, string] }[] = [
  { name: "lang", cookie: true, en: ["The language you chose", "One year"], ar: ["اللغة التي اخترتها", "سنة واحدة"] },
  { name: "sadaf.recent", en: ["Your last six searches", "Until you clear it"], ar: ["آخر ست عمليات بحث", "حتى تمسحها"] },
  { name: "sadaf.saved", en: ["What you saved with the heart", "Until you clear it"], ar: ["ما حفظته بزر القلب", "حتى تمسحها"] },
  { name: "sadaf.list", en: ["Your shopping list", "Until you clear it"], ar: ["قائمة مشترياتك", "حتى تمسحها"] },
  { name: "sadaf.mine", en: ["Prices you typed in yourself", "Until you clear it"], ar: ["الأسعار التي كتبتها بنفسك", "حتى تمسحها"] },
  { name: "keyval-store", en: ["The files that read text in photos", "Until you clear it"], ar: ["ملفات قراءة النص في الصور", "حتى تمسحها"] },
];

const en: Record<Policy, Doc> = {
  privacy: {
    title: "Privacy",
    short: ["No account and no name", "No ads and no tracking", "Photos stay on your phone"],
    parts: [
      { id: "who", title: "Who we are", text: [
        "Sadaf is a free price search for Bahrain. It is independent. It does not belong to any store on it, and it sells nothing.",
      ] },
      { id: "what", title: "What we use", text: [
        "What you search for. Your words go to our server, which sends back prices. We do not keep a list of who searched for what.",
        "Your internet (IP) address. Our server needs it to send you the page. It also counts requests from one address for a minute, so nobody can overload the site. We do not save it.",
        "What you save, your shopping list and your last searches. These stay in your own browser. When you open your saved items, their web addresses are sent to look up today's prices.",
        "We do not ask for your name, email, phone number, payment details or location. You do not have to give us anything to use the site, and nothing is used for marketing.",
        "The law lets us use your IP address and your search words without asking first, because a website cannot answer you or stay safe without them (article 4 of the law below).",
      ] },
      { id: "camera", title: "Camera and voice", text: [
        "The camera starts only when you press the button. The photo is read on your own device and is never sent to us. Only the words, the barcode number or the name of the thing that was found are sent, to find its price.",
        "If we do not know a barcode, our server asks UPCitemdb and Open Food Facts for its name. They get the number and nothing about you.",
        "Search by voice uses the speech service of your browser. Google or Apple, for example, may receive your voice then, under their own rules. We only get the words.",
      ] },
      { id: "others", title: "Who else is involved", text: [
        "Vercel runs the servers this site is on. It handles your IP address, the page you ask for and your browser type for us, and may keep them for a short time in technical logs. The words of a search can be part of that page address.",
        "Our server is in the United States. Bahrain's Personal Data Protection Authority lists it among the countries that protect personal data well enough (Decision No. 42 of 2022). Vercel also passes pages through servers closer to you.",
        "Product photos come straight from the stores, so the server that holds a photo sees your IP address, as with any website. We tell your browser not to say which page you are on.",
        "When you open a store, you leave Sadaf and the store's own privacy rules apply.",
        "We do not sell or rent data, and we give it to nobody else unless the law requires it.",
      ] },
      { id: "rights", title: "Your rights", text: [
        "The Personal Data Protection Law of Bahrain (Law No. 30 of 2018) gives you rights over your data. You can ask what we have about you, and ask us to correct it, delete it or stop using it. It is free. We have to answer within 15 working days, and correct or delete within 10.",
        "We keep no account or profile, so there is usually nothing on our side to look up. What is in your browser you can delete yourself on the Cookies page.",
        "You can also complain to the Personal Data Protection Authority of Bahrain.",
      ] },
      { id: "safe", title: "Safety and children", text: [
        "The site is only sent over an encrypted connection (HTTPS). The best protection is that we store so little.",
        "Sadaf is made for everyone and does not knowingly collect anything about children.",
      ] },
      { id: "changes", title: "Changes", text: ["If the site starts to use data in a new way, this page changes first. The date at the top shows the last change."] },
    ],
  },
  cookies: {
    title: "Cookies",
    short: ["One cookie, for your language", "No ad or tracking cookies", "Delete everything here"],
    parts: [
      { id: "why", title: "Why there is no cookie banner", text: [
        "The one cookie is set only when you change the language, and it only remembers that. Everything else is kept by your own browser so the site works for you, like a saved item or your last searches. We do not measure or follow you, so there is nothing to agree to.",
      ] },
      { id: "stores", title: "Cookies of stores", text: [
        "Product photos come from the stores' servers, and some of them may try to set a cookie of their own. We have no part in that and cannot read it. You can block such third-party cookies in your browser and Sadaf still works.",
      ] },
    ],
  },
  terms: {
    title: "Terms",
    short: ["Free to use", "The store's price counts", "You buy from the store, not from us"],
    parts: [
      { id: "what", title: "What Sadaf does", text: [
        "Sadaf helps you compare. It reads public prices from stores and shows them side by side. By using the site you accept these terms.",
        "We are not a store, a seller, an agent or a delivery company. Stores do not pay to be on Sadaf or to be higher in the list.",
      ] },
      { id: "prices", title: "Prices can be wrong", text: [
        "Prices, stock and photos are read automatically, most of them once a night or less often. They can be old, incomplete or wrong. Prices in other currencies are worked out with the euro rates of the European Central Bank and are not exact.",
        "Delivery, customs and VAT may be extra. Always check the price and the details at the store before you pay. The store's own page is what counts.",
        "\"Lowest price\" means the lowest price Sadaf found in the stores it can read, not in every shop there is.",
      ] },
      { id: "used", title: "Used cars and other ads", text: [
        "Ads are written by their sellers. We do not check the seller, the car or whether it is still for sale.",
        "The month an ad was posted is worked out from the car site's page list or the date of its photo, so it can be a little off. Ads over a year old are marked, because the car may be sold.",
        "See the car and its papers before you pay anything.",
      ] },
      { id: "buying", title: "When you buy", text: [
        "You buy from the store and under its terms. Questions about an order, a return, a guarantee or a refund go to the store.",
      ] },
      { id: "scanner", title: "The scanner", text: ["The scanner guesses, and it can be wrong. Do not use it for medicine, food allergies or anything where a mistake could hurt someone."] },
      { id: "fair", title: "Fair use", text: ["Please do not overload the site, copy it in bulk with a program, try to break into it or use it for anything against the law. We can block who does."] },
      { id: "names", title: "Names and photos", text: [
        "Product names, logos and photos belong to their owners. They are shown only so you can tell which product and store a price belongs to. It does not mean that a brand or store works with Sadaf or supports it.",
      ] },
      { id: "stores", title: "If you own a store", text: [
        "Our reader calls itself SadafBot. It follows your robots.txt, reads slowly and links every product to your own page.",
        "To stop it, add these two lines to your robots.txt: \"User-agent: SadafBot\" and \"Disallow: /\". It then stops reading your store.",
      ] },
      { id: "promise", title: "What we cannot promise", text: [
        "Sadaf is free and comes as it is. We cannot promise that it is always online, complete or free of mistakes.",
        "As far as the law allows, we are not responsible for losses that come from using the site, from a wrong price, or from what a store or seller does. Nothing here takes away rights that the law gives you and that cannot be given up.",
      ] },
      { id: "law", title: "Law and changes", text: [
        "The laws of the Kingdom of Bahrain apply, and its courts decide.",
        "These terms can change. The date at the top shows the last change.",
      ] },
    ],
  },
};

const ar: Record<Policy, Doc> = {
  privacy: {
    title: "الخصوصية",
    short: ["بلا حساب وبلا اسم", "بلا إعلانات وبلا تتبع", "الصور تبقى في هاتفك"],
    parts: [
      { id: "who", title: "من نحن", text: [
        "صدف بحث مجاني عن الأسعار في البحرين. وهو مستقل، لا يتبع أي متجر من المتاجر المعروضة فيه، ولا يبيع شيئاً.",
      ] },
      { id: "what", title: "ما الذي نستخدمه", text: [
        "ما تبحث عنه. تصل كلماتك إلى خادمنا فيرسل إليك الأسعار. لا نحتفظ بسجل يبين من بحث عن ماذا.",
        "عنوانك على الإنترنت (IP). يحتاجه خادمنا ليرسل إليك الصفحة، ويعدّ به الطلبات من العنوان الواحد لمدة دقيقة حتى لا يُثقل أحد على الموقع. ولا نحفظه.",
        "ما تحفظه وقائمة مشترياتك وآخر عمليات بحثك. تبقى كلها في متصفحك. وعندما تفتح المحفوظات تُرسل روابطها لمعرفة أسعار اليوم.",
        "لا نطلب اسمك ولا بريدك ولا رقم هاتفك ولا بيانات الدفع ولا موقعك. لا يلزمك أن تعطينا أي شيء لتستخدم الموقع، ولا نستخدم شيئاً للتسويق.",
        "يسمح لنا القانون باستخدام عنوان IP وكلمات بحثك دون سؤالك أولاً، لأن الموقع لا يستطيع أن يجيبك أو يبقى آمناً بدونها (المادة 4 من القانون المذكور أدناه).",
      ] },
      { id: "camera", title: "الكاميرا والصوت", text: [
        "لا تعمل الكاميرا إلا عندما تضغط الزر. تُقرأ الصورة على جهازك ولا تُرسل إلينا أبداً. يُرسل فقط النص أو رقم الباركود أو اسم الشيء الذي عُرف، للبحث عن سعره.",
        "إذا لم نعرف الباركود، يسأل خادمنا UPCitemdb و Open Food Facts عن اسمه. يصلهما الرقم ولا يصلهما شيء عنك.",
        "يستخدم البحث الصوتي خدمة الكلام في متصفحك، وقد يصل صوتك عندها إلى Google أو Apple مثلاً وفق قواعدهما. أما نحن فتصلنا الكلمات فقط.",
      ] },
      { id: "others", title: "من يشارك أيضاً", text: [
        "تشغّل شركة Vercel الخوادم التي يعمل عليها الموقع. وهي تعالج نيابة عنا عنوان IP والصفحة التي تطلبها ونوع متصفحك، وقد تحتفظ بها مدة قصيرة في سجلات تقنية. وقد تكون كلمات البحث جزءاً من عنوان الصفحة.",
        "يقع خادمنا في الولايات المتحدة، وهي ضمن كشف البلدان التي ترى هيئة حماية البيانات الشخصية في البحرين أنها توفر حماية كافية (القرار رقم 42 لسنة 2022). وتمر الصفحات أيضاً عبر خوادم لشركة Vercel أقرب إليك.",
        "تأتي صور المنتجات مباشرة من المتاجر، لذلك يرى الخادم الذي يحمل الصورة عنوان IP الخاص بك كما في أي موقع. ونطلب من متصفحك ألا يذكر الصفحة التي أنت فيها.",
        "عندما تفتح متجراً فإنك تغادر صدف، وتنطبق قواعد الخصوصية الخاصة بالمتجر.",
        "لا نبيع البيانات ولا نؤجرها، ولا نعطيها لأحد غير من ذُكر إلا إذا ألزمنا القانون.",
      ] },
      { id: "rights", title: "حقوقك", text: [
        "يمنحك قانون حماية البيانات الشخصية في البحرين (القانون رقم 30 لسنة 2018) حقوقاً على بياناتك. يمكنك أن تسأل عما لدينا عنك، وأن تطلب تصحيحه أو حذفه أو التوقف عن استخدامه. وذلك مجاني، وعلينا أن نرد خلال 15 يوم عمل، وأن نصحح أو نحذف خلال 10 أيام عمل.",
        "ليس لدينا حسابات ولا ملفات عن الزوار، لذلك لا يوجد عادة ما نبحث عنه لدينا. أما ما في متصفحك فيمكنك حذفه بنفسك من صفحة الكوكيز.",
        "ويمكنك أيضاً تقديم شكوى إلى هيئة حماية البيانات الشخصية في البحرين.",
      ] },
      { id: "safe", title: "الأمان والأطفال", text: [
        "لا يُرسل الموقع إلا عبر اتصال مشفر (HTTPS). وأفضل حماية هي أننا نحفظ القليل جداً.",
        "صدف للجميع، ولا يجمع عن علم أي شيء عن الأطفال.",
      ] },
      { id: "changes", title: "التغييرات", text: ["إذا بدأ الموقع يستخدم البيانات بطريقة جديدة، تتغير هذه الصفحة أولاً. ويبين التاريخ في الأعلى آخر تغيير."] },
    ],
  },
  cookies: {
    title: "الكوكيز",
    short: ["ملف واحد، للغتك فقط", "بلا كوكيز إعلانات أو تتبع", "احذفها كلها من هنا"],
    parts: [
      { id: "why", title: "لماذا لا تظهر نافذة موافقة", text: [
        "لا يُحفظ ملف الكوكيز الوحيد إلا عندما تغيّر اللغة، ولا يتذكر غيرها. وكل ما عداه يحفظه متصفحك أنت ليعمل الموقع لك، مثل منتج حفظته أو آخر عمليات بحثك. نحن لا نقيس زيارتك ولا نتتبعك، فلا يوجد ما توافق عليه.",
      ] },
      { id: "stores", title: "كوكيز المتاجر", text: [
        "تأتي صور المنتجات من خوادم المتاجر، وقد يحاول بعضها حفظ ملف كوكيز خاص به. لا علاقة لنا بذلك ولا نستطيع قراءته. يمكنك منع كوكيز الأطراف الأخرى في متصفحك ويبقى صدف يعمل.",
      ] },
    ],
  },
  terms: {
    title: "الشروط",
    short: ["الاستخدام مجاني", "السعر المعتمد هو سعر المتجر", "تشتري من المتجر لا منا"],
    parts: [
      { id: "what", title: "ما الذي يفعله صدف", text: [
        "يساعدك صدف على المقارنة. يقرأ الأسعار المنشورة في المتاجر ويعرضها جنباً إلى جنب. وباستخدامك الموقع فإنك تقبل هذه الشروط.",
        "لسنا متجراً ولا بائعاً ولا وكيلاً ولا شركة توصيل. ولا تدفع المتاجر لتظهر في صدف أو لترتفع في القائمة.",
      ] },
      { id: "prices", title: "قد تكون الأسعار خاطئة", text: [
        "تُقرأ الأسعار والتوفر والصور آلياً، ومعظمها مرة كل ليلة أو أقل. وقد تكون قديمة أو ناقصة أو خاطئة. وتُحسب أسعار العملات الأخرى من أسعار اليورو لدى البنك المركزي الأوروبي، وهي تقريبية.",
        "قد يُضاف التوصيل والجمارك وضريبة القيمة المضافة. تأكد دائماً من السعر والتفاصيل في المتجر قبل أن تدفع. فالمعتمد هو صفحة المتجر.",
        "\"أقل سعر\" يعني أقل سعر وجده صدف في المتاجر التي يستطيع قراءتها، لا في كل المتاجر.",
      ] },
      { id: "used", title: "السيارات المستعملة والإعلانات", text: [
        "يكتب البائعون إعلاناتهم بأنفسهم. نحن لا نتحقق من البائع ولا من السيارة ولا من أنها ما زالت معروضة.",
        "نعرف شهر نشر الإعلان من قائمة صفحات موقع السيارات أو من تاريخ الصورة، وقد يختلف قليلاً. ونضع علامة على الإعلانات التي مضى عليها أكثر من سنة لأن السيارة ربما بيعت.",
        "عاين السيارة وأوراقها قبل أن تدفع أي مبلغ.",
      ] },
      { id: "buying", title: "عندما تشتري", text: [
        "أنت تشتري من المتجر ووفق شروطه. وتوجَّه إلى المتجر أي أسئلة عن الطلب أو الإرجاع أو الضمان أو استرداد المبلغ.",
      ] },
      { id: "scanner", title: "الماسح", text: ["الماسح يخمّن وقد يخطئ. لا تعتمد عليه في الأدوية أو حساسية الطعام أو أي أمر قد يؤذي فيه الخطأ أحداً."] },
      { id: "fair", title: "الاستخدام العادل", text: ["نرجو ألا تُثقل على الموقع، وألا تنسخه بالجملة ببرنامج، وألا تحاول اختراقه أو تستخدمه فيما يخالف القانون. ويمكننا حظر من يفعل ذلك."] },
      { id: "names", title: "الأسماء والصور", text: [
        "أسماء المنتجات والشعارات والصور ملك لأصحابها. وتُعرض فقط لتعرف لأي منتج ومتجر يعود السعر. ولا يعني ذلك أن العلامة أو المتجر يعمل مع صدف أو يدعمه.",
      ] },
      { id: "stores", title: "إذا كنت صاحب متجر", text: [
        "اسم قارئنا SadafBot. وهو يلتزم بملف robots.txt لديك، ويقرأ ببطء، ويربط كل منتج بصفحتك.",
        "لإيقافه أضف هذين السطرين إلى ملف robots.txt: \"User-agent: SadafBot\" و \"Disallow: /\". وعندها يتوقف عن قراءة متجرك.",
      ] },
      { id: "promise", title: "ما لا نستطيع أن نعد به", text: [
        "صدف مجاني ويُقدَّم كما هو. لا نستطيع أن نعد بأنه يعمل دائماً أو أنه كامل أو خالٍ من الأخطاء.",
        "في حدود ما يسمح به القانون، لسنا مسؤولين عن خسارة تنتج من استخدام الموقع أو من سعر خاطئ أو مما يفعله متجر أو بائع. ولا ينتقص شيء هنا من الحقوق التي يمنحك إياها القانون ولا يجوز التنازل عنها.",
      ] },
      { id: "law", title: "القانون والتغييرات", text: [
        "تنطبق قوانين مملكة البحرين، وتفصل محاكمها في أي خلاف.",
        "قد تتغير هذه الشروط. ويبين التاريخ في الأعلى آخر تغيير.",
      ] },
    ],
  },
};

export const LEGAL = { en, ar };
