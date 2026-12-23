/** What people look for most, in English and Arabic, the most common first. The rest of the suggestions come from the shops' own titles. */
const LIST = `
iPhone 18 Pro Max|ايفون 18 برو ماكس
iPhone 18 Pro|ايفون 18 برو
iPhone 18|ايفون 18
iPhone 17 Pro Max|ايفون 17 برو ماكس
iPhone 17|ايفون 17
iPhone 17 Pro|ايفون 17 برو
iPhone Air|ايفون اير
iPhone 16|ايفون 16
iPhone 16 Pro Max|ايفون 16 برو ماكس
iPhone 15|ايفون 15
iPhone 13|ايفون 13
iPhone charger|شاحن ايفون
iPhone case|كفر ايفون
Samsung Galaxy S26 Ultra|سامسونج جالكسي S26 الترا
Samsung Galaxy S26|سامسونج جالكسي S26
Samsung Galaxy S25 Ultra|سامسونج جالكسي S25 الترا
Samsung Galaxy S25|سامسونج جالكسي S25
Samsung Galaxy Z Fold|سامسونج فولد
Samsung Galaxy Z Flip|سامسونج فليب
Samsung TV|تلفزيون سامسونج
Samsung washing machine|غسالة سامسونج
Samsung refrigerator|ثلاجة سامسونج
Samsung tablet|تابلت سامسونج
PlayStation 5|بلايستيشن 5
PlayStation 5 Pro|بلايستيشن 5 برو
PS5 controller|يد تحكم PS5
PS5 games|العاب PS5
Nintendo Switch 2|نينتندو سويتش 2
Nintendo Switch|نينتندو سويتش
Xbox Series X|اكس بوكس
Xbox controller|يد تحكم اكس بوكس
AirPods Pro|ايربودز برو
AirPods 4|ايربودز 4
AirPods Max|ايربودز ماكس
Apple Watch|ساعة ابل
Apple Watch Ultra|ساعة ابل الترا
Apple Pencil|قلم ابل
MacBook Air|ماك بوك اير
MacBook Pro|ماك بوك برو
iPad|ايباد
iPad Air|ايباد اير
iPad Pro|ايباد برو
Laptop|لابتوب
Gaming laptop|لابتوب جيمنج
Gaming PC|كمبيوتر جيمنج
Gaming chair|كرسي جيمنج
Gaming monitor|شاشة جيمنج
Gaming headset|سماعة جيمنج
Gaming mouse|ماوس جيمنج
Gaming keyboard|كيبورد جيمنج
Mechanical keyboard|كيبورد ميكانيكي
Keyboard|كيبورد
Mouse|ماوس
Monitor|شاشة كمبيوتر
Printer|طابعة
Printer ink|حبر طابعة
Projector|بروجكتر
Router|راوتر
Webcam|كاميرا ويب
SSD 1TB|SSD 1TB
Hard drive|هارد ديسك
USB flash drive|فلاش ميموري
Graphics card|كرت شاشة
RTX 5070|RTX 5070
RTX 5080|RTX 5080
RTX 5090|RTX 5090
RTX 5060|RTX 5060
Phone|موبايل
Phone holder for car|حامل هاتف للسيارة
Power bank|باور بنك
Fast charger|شاحن سريع
Wireless charger|شاحن لاسلكي
USB C cable|كيبل USB C
HDMI cable|كيبل HDMI
Headphones|سماعات راس
Earbuds|سماعات اذن
Wireless earbuds|سماعات لاسلكية
Bluetooth speaker|سبيكر بلوتوث
JBL speaker|سماعة JBL
Soundbar|ساوند بار
Smart watch|ساعة ذكية
Tablet|تابلت
TV|تلفزيون
TV 55 inch|تلفزيون 55 بوصة
TV 65 inch|تلفزيون 65 بوصة
TV 75 inch|تلفزيون 75 بوصة
LG TV|تلفزيون LG
TV stand|طاولة تلفزيون
TV wall mount|حامل تلفزيون
Camera|كاميرا
Security camera|كاميرا مراقبة
Dash cam|كاميرا سيارة
Drone|درون
GoPro|جو برو
Tripod|حامل ثلاثي
Ring light|رنق لايت
Air conditioner|مكيف
Portable air conditioner|مكيف متنقل
Air cooler|مبرد هواء
Air purifier|منقي هواء
Fan|مروحة
Heater|دفاية
Refrigerator|ثلاجة
Mini fridge|ثلاجة صغيرة
Freezer|فريزر
Washing machine|غسالة
Washer dryer|غسالة مع نشافة
Dishwasher|غسالة صحون
Dryer|نشافة ملابس
Oven|فرن
Microwave|ميكروويف
Air fryer|قلاية هوائية
Coffee machine|ماكينة قهوة
Espresso machine|ماكينة اسبريسو
Nespresso|نسبريسو
Coffee|قهوة
Coffee beans|حبوب قهوة
Coffee grinder|مطحنة قهوة
Kettle|غلاية
Toaster|توستر
Blender|خلاط
Mixer|عجانة
Juicer|عصارة
Rice cooker|طباخ ارز
Pressure cooker|قدر ضغط
Cookware set|طقم قدور
Frying pan|مقلاة
Knife set|طقم سكاكين
Water dispenser|براد ماء
Water heater|سخان ماء
Water bottle|قنينة ماء
Thermos|ترمس
Lunch box|لنش بوكس
Vacuum cleaner|مكنسة كهربائية
Robot vacuum|مكنسة روبوت
Cordless vacuum|مكنسة لاسلكية
Dyson vacuum|مكنسة دايسون
Dyson Airwrap|دايسون ايرراب
Dyson hair dryer|مجفف شعر دايسون
Hair dryer|مجفف شعر
Hair straightener|مكواة شعر
Hair clipper|ماكينة حلاقة
Shaver|ماكينة حلاقة كهربائية
Electric toothbrush|فرشاة اسنان كهربائية
Steam iron|مكواة بخار
Garment steamer|مكواة بخار عمودية
Sewing machine|ماكينة خياطة
Sofa|كنبة
Sofa bed|كنبة سرير
Bed|سرير
Mattress|مرتبة
Pillow|مخدة
Blanket|بطانية
Duvet|لحاف
Bed sheets|شراشف
Wardrobe|خزانة ملابس
Dining table|طاولة طعام
Coffee table|طاولة قهوة
Desk|مكتب
Standing desk|مكتب واقف
Office chair|كرسي مكتب
Chair|كرسي
Bookcase|مكتبة كتب
Shoe rack|رف احذية
Mirror|مرايا
Carpet|سجاد
Curtains|ستائر
Lamp|اباجورة
Chandelier|ثريا
Wall clock|ساعة حائط
Vase|مزهرية
Candle|شموع
Towels|مناشف
Trash bin|سلة مهملات
Storage box|صندوق تخزين
Christmas tree|شجرة كريسماس
Garden furniture|اثاث حديقة
Plants|نباتات
BBQ grill|شواية
Tent|خيمة
Camping chair|كرسي تخييم
Sleeping bag|كيس نوم
Cooler box|ثلاجة رحلات
Fishing rod|سنارة صيد
Perfume|عطر
Men perfume|عطر رجالي
Women perfume|عطر نسائي
Lattafa|لطافة
Oud|عود
Bukhoor|بخور
Dior Sauvage|ديور سوفاج
Bleu de Chanel|بلو دي شانيل
Creed Aventus|كريد افنتوس
Baccarat Rouge 540|بكارات روج 540
Watch|ساعة
Mens watch|ساعة رجالية
Womens watch|ساعة نسائية
Casio watch|ساعة كاسيو
Casio G-Shock|جي شوك
Rolex|رولكس
Sunglasses|نظارات شمسية
Ray-Ban|راي بان
Contact lenses|عدسات لاصقة
Handbag|حقيبة يد
Backpack|شنطة ظهر
School bag|شنطة مدرسة
Laptop bag|شنطة لابتوب
Suitcase|شنطة سفر
Wallet|محفظة
Shoes|احذية
Sneakers|احذية رياضية
Running shoes|احذية جري
Nike shoes|احذية نايكي
Adidas shoes|احذية اديداس
New Balance|نيو بالانس
Crocs|كروكس
Sandals|صنادل
Heels|كعب عالي
Boots|بوت
Football boots|احذية كرة قدم
Dress|فستان
Evening dress|فستان سهرة
Abaya|عباية
Hijab|حجاب
Thobe|ثوب
Bisht|بشت
Jalabiya|جلابية
T-shirt|تيشيرت
Hoodie|هودي
Jacket|جاكيت
Jeans|جينز
Shirt|قميص
Pyjamas|بيجامة
Socks|جوارب
Swimwear|ملابس سباحة
Football jersey|قميص كرة قدم
Kids clothes|ملابس اطفال
Gold ring|خاتم ذهب
Gold necklace|سلسال ذهب
Gold bracelet|اسوارة ذهب
Diamond ring|خاتم الماس
Earrings|حلق
Necklace|قلادة
Bracelet|اسوارة
Pearl necklace|قلادة لؤلؤ
Makeup|مكياج
Lipstick|روج
Foundation|فاونديشن
Mascara|ماسكرا
Concealer|كونسيلر
Sunscreen|واقي شمس
Moisturizer|مرطب
Face serum|سيروم للوجه
Vitamin C serum|سيروم فيتامين سي
CeraVe|سيرافي
The Ordinary|ذا اورديناري
Shampoo|شامبو
Hair oil|زيت شعر
Hair mask|ماسك شعر
Body lotion|لوشن للجسم
Shower gel|جل استحمام
Soap|صابون
Toothpaste|معجون اسنان
Nail polish|طلاء اظافر
Whey protein|واي بروتين
Creatine|كرياتين
Pre workout|بري ورك اوت
Vitamin D|فيتامين د
Vitamin C|فيتامين سي
Omega 3|اوميغا 3
Collagen|كولاجين
Multivitamin|ملتي فيتامين
Treadmill|جهاز مشي
Dumbbells|دمبل
Exercise bike|دراجة رياضية
Yoga mat|سجادة يوغا
Bicycle|دراجة هوائية
Kids bike|دراجة اطفال
Electric scooter|سكوتر كهربائي
Football|كرة قدم
Basketball|كرة سلة
Padel racket|مضرب بادل
Tennis racket|مضرب تنس
Swimming goggles|نظارة سباحة
Boxing gloves|قفازات ملاكمة
Stroller|عربة اطفال
Car seat|كرسي سيارة اطفال
Baby cot|سرير اطفال
High chair|كرسي طعام اطفال
Diapers|حفاضات
Pampers|بامبرز
Baby formula|حليب اطفال
Baby bottle|رضاعة اطفال
Breast pump|شفاط حليب
Baby monitor|كاميرا مراقبة اطفال
Lego|ليغو
Barbie|باربي
Hot Wheels|هوت ويلز
Pokemon cards|بطاقات بوكيمون
Puzzle|بازل
Board game|لعبة طاولة
Remote control car|سيارة ريموت
Trampoline|ترامبولين
Toys|العاب اطفال
Doll|دمية
Books|كتب
Notebook|دفتر
Pens|اقلام
Calculator|الة حاسبة
Paint|اصباغ
Cat food|اكل قطط
Dog food|اكل كلاب
Cat litter|رمل قطط
Cat tree|شجرة قطط
Bird cage|قفص طيور
Aquarium|حوض سمك
Chocolate|شوكولاتة
Dates|تمر
Honey|عسل
Tea|شاي
Karak tea|شاي كرك
Rice|ارز
Olive oil|زيت زيتون
Milk|حليب
Nuts|مكسرات
Saffron|زعفران
Flowers|زهور
Gift box|صندوق هدايا
Drill|دريل
Tool box|صندوق عدة
Tool set|طقم عدة
Ladder|سلم
Generator|مولد كهرباء
Pressure washer|غسالة ضغط
Chainsaw|منشار كهربائي
Welding machine|ماكينة لحام
Light bulb|لمبة
LED strip|شريط ليد
Extension cord|وصلة كهرباء
Door lock|قفل باب
Smart lock|قفل ذكي
Car vacuum|مكنسة سيارة
Car tyres|تواير سيارة
Car battery|بطارية سيارة
Engine oil|زيت محرك
Jump starter|جهاز تشغيل السيارة
Tyre inflator|منفاخ تواير
Car seat cover|غطاء مقعد سيارة
Used cars|سيارات مستعملة
Toyota Land Cruiser|تويوتا لاندكروزر
Toyota Camry|تويوتا كامري
Toyota Corolla|تويوتا كورولا
Toyota Prado|تويوتا برادو
Nissan Patrol|نيسان باترول
Nissan Sunny|نيسان صني
Lexus|لكزس
Mercedes|مرسيدس
BMW|بي ام دبليو
Honda Civic|هوندا سيفيك
Hyundai|هيونداي
Kia|كيا
Ford Mustang|فورد موستنج
Jeep Wrangler|جيب رانجلر
Range Rover|رنج روفر
Porsche|بورش
Microphone|ميكروفون
Guitar|جيتار
Piano|بيانو
Karaoke|كاريوكي
Turntable|مشغل اسطوانات
Prayer mat|سجادة صلاة
Quran|قران
Umbrella|مظلة
Massage gun|مسدس مساج
Massage chair|كرسي مساج
Blood pressure monitor|جهاز ضغط
Wheelchair|كرسي متحرك
3D printer|طابعة ثلاثية الابعاد
Raspberry Pi|راسبيري باي
Anker|انكر
Sony headphones|سماعات سوني
Bose|بوز
Xiaomi|شاومي
Huawei|هواوي
Honor|هونر
Google Pixel|جوجل بكسل
Kindle|كيندل
Garmin|جارمن
IKEA|ايكيا
`;

/** Other ways to say the same in Arabic. */
const ALSO = `
Baccarat Rouge|بكارات روج
Cat food|طعام قطط
Dog food|طعام كلاب
Backpack|حقيبة ظهر
School bag|حقيبة مدرسية
School bag|حقيبة مدرسة
Laptop bag|حقيبة لابتوب
Handbag|شنطة يد
Suitcase|شنط سفر
iPhone case|كفرات ايفون
iPhone case|غطاء ايفون
Phone case|كفر جوال
Phone case|كفر موبايل
Phone|جوال
Phone|هاتف ذكي
Headphones|سماعات راس
Smart watch|ساعات ذكية
Mens watch|ساعات رجالية
Womens watch|ساعات نسائية
Sunglasses|نظارة شمسية
Coffee machine|الة قهوة
Espresso machine|الة اسبريسو
Sewing machine|الة خياطة
Hair dryer|سشوار
Hair clipper|ماكينة قص الشعر
Vacuum cleaner|مكنسة كهرباء
Projector|بروجيكتر
Washing machine|غسالة اوتوماتيك
Microwave|مايكرويف
Air fryer|قلاية بدون زيت
Air fryer|مقلاة هوائية
Rice cooker|طباخة ارز
Pressure cooker|طنجرة ضغط
Water dispenser|موزع مياه
Water dispenser|كولر ماء
Dining table|سفرة طعام
Wardrobe|خزائن ملابس
Bed sheets|طقم شرشف
Bed sheets|طقم مفرش سرير
Shoe rack|رف احذيه
Shoes|حذاء
Sneakers|حذاء رياضي
Running shoes|حذاء جري
Football boots|حذاء كرة قدم
Nike shoes|حذاء نايك
Nike shoes|حذاء نايكي
Nike shoes|احذية نايك
Adidas shoes|حذاء اديداس
Nike|نايك
Nike|نايكي
Adidas|اديداس
Puma|بوما
Skechers|سكيتشرز
Heels|حذاء كعب عالي
Boots|بوت نسائي
Swimwear|مايوه
Kids clothes|ملابس الاطفال
Gold ring|خواتم ذهب
Gold necklace|قلادة ذهب
Gold bracelet|سوار ذهب
Earrings|اقراط
Moisturizer|كريم مرطب
Body lotion|لوشن الجسم
Shower gel|جل الاستحمام
Toothbrush|فرشاة اسنان
Dumbbells|دمبلز
Dumbbells|دمبلات
Treadmill|سير مشي
Bicycle|دراجه هوائيه
Electric scooter|سكوتر كهرباء
Yoga mat|بساط يوغا
Padel racket|راكيت بادل
Padel|بادل
Tennis|تنس
Doll|دميه
Toys|العاب
Car seat|مقعد سيارة اطفال
High chair|كرسي اكل اطفال
Baby bottle|زجاجة رضاعة
Baby formula|حليب رضع
Baby formula|حليب اطفال رضع
Diapers|حفاضات اطفال
Pokemon|بوكيمون
Extension cord|توصيلة كهرباء
Extension cord|سلك تمديد
LED strip|شريط اضاءة ليد
Car tyres|اطارات سيارة
Tyres|اطارات
Tyres|تواير
Tyre inflator|منفاخ اطارات
Blood pressure monitor|جهاز قياس ضغط الدم
Massage gun|جهاز مساج
Umbrella|شمسية
Prayer mat|سجاده صلاه
Kindle|كندل
Jeep|جيب
Ferrari|فيراري
Tesla|تسلا
Dyson|دايسون
Sony|سوني
Apple|ابل
Philips|فيليبس
Nintendo|نينتندو
Xbox|اكسبوكس
Chanel|شانيل
Dior|ديور
Gucci|قوتشي
Gucci|غوتشي
Louis Vuitton|لويس فيتون
Cartier|كارتير
Tissot|تيسوت
Casio|كاسيو
Seiko|سيكو
`;

const pairs = (list: string) => list.trim().split("\n").map((line) => line.split("|") as [en: string, ar: string]);

/** Every Arabic phrase above with what it is called in English, for reading searches and titles. */
export const PHRASES_AR: [ar: string, en: string][] = [...pairs(LIST), ...pairs(ALSO)].filter(([, ar]) => !/[a-z0-9]/i.test(ar)).map(([en, ar]) => [ar, en]);

export const POPULAR = pairs(LIST);
