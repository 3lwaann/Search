/** The names of makers as people write them in Arabic. Two spellings of one name are split by a comma. */
const NAMES = `
canon|كانون
nikon|نيكون
fujifilm|فوجي فيلم, فوجيفيلم
gopro|جوبرو, جو برو
dji|دي جي اي
godox|جودكس
marshall|مارشال
jbl|جي بي ال, جيه بي ال
bose|بوز
sennheiser|سنهايزر, سينهايزر
beats|بيتس
anker|انكر
lenovo|لينوفو, لنوفو
asus|اسوس, ايسوس
acer|ايسر
msi|ام اس اي
dell|ديل
hp|اتش بي
epson|ابسون, إبسون
brother|براذر
logitech|لوجيتك, لوجيتيك
razer|ريزر
braun|براون
tefal|تيفال
kenwood|كينوود
delonghi|ديلونجي
nespresso|نسبريسو
moulinex|مولينكس
ninja|نينجا
shark|شارك
bosch|بوش
siemens|سيمنز
lg|ال جي
hisense|هايسنس
tcl|تي سي ال
midea|ميديا
gree|جري
panasonic|باناسونيك
hitachi|هيتاشي
toshiba|توشيبا
sharp|شارب
haier|هاير
beko|بيكو
whirlpool|ويرلبول
electrolux|الكترولوكس
geepas|جيباس
black decker|بلاك اند ديكر
makita|ماكيتا
dewalt|ديوالت
reebok|ريبوك
puma|بوما
vans|فانز
asics|اسيكس
tissot|تيسو
omega|اوميغا, اوميجا
fossil|فوسيل
tommy hilfiger|تومي هيلفيغر, تومي هيلفيجر
calvin klein|كالفن كلاين
prada|برادا
hermes|هيرمس, هرميس
versace|فيرساتشي, فرزاتشي
armani|ارماني
burberry|بربري
balenciaga|بالنسياغا, بالنسياجا
valentino|فالنتينو
michael kors|مايكل كورس
huggies|هجيز
chicco|شيكو
aptamil|ابتاميل
similac|سيميلاك
la roche posay|لاروش بوزيه, لا روش بوزيه
bioderma|بيوديرما
vichy|فيشي
nivea|نيفيا
loreal|لوريال
maybelline|ميبيلين, مايبيلين
garnier|غارنييه, غارنيه
clinique|كلينيك
redmi|ريدمي
oppo|اوبو
realme|ريلمي
pixel|بيكسل
oneplus|ون بلس
switch|سويتش
gt|جي تي
watch|واتش
gmc|جمس, جي ام سي
chevrolet|شفروليه, شيفروليه
mazda|مازدا
mitsubishi|ميتسوبيشي
audi|اودي
porsche|بورش
jeep|جيب
land rover|لاند روفر
range rover|رنج روفر
litre|لتر, ليتر
lb|رطل, باوند
ton|طن
car tyre|كفرات سيارة, كفر سيارة, كفرات السيارات, تواير سيارة
tyres|تواير
gram|جرام, غرام
accord|اكورد
civic|سيفيك
city|هوندا سيتي
crv|سي ار في
altima|التيما
maxima|مكسيما, ماكسيما
sunny|نيسان صني
xterra|اكستيرا
pathfinder|باثفايندر
prado|برادو
hilux|هايلكس, هايلوكس
yaris|يارس, ياريس
rav4|راف فور, راف 4
highlander|هايلاندر, هايلندر
fortuner|فورتشنر
avalon|افالون
sonata|سوناتا
elantra|النترا
accent|اكسنت
tucson|توسان
santa fe|سنتافي, سانتافي
sportage|سبورتاج, سبورتج
sorento|سورينتو, سورنتو
cerato|سيراتو
mustang|موستنج, موستانج
explorer|اكسبلورر
expedition|اكسبديشن, اكسبيديشن
camaro|كامارو
corvette|كورفيت
caprice|كابرس, كابريس
malibu|ماليبو
captiva|كابتيفا
tahoe|تاهو
suburban|سوبربان
silverado|سلفرادو, سيلفرادو
yukon|يوكن
sierra|سييرا
escalade|اسكاليد
challenger|تشالنجر
dodge charger|تشارجر
wrangler|رانجلر, رانقلر
cherokee|شيروكي
pajero|باجيرو
lancer|لانسر
cayenne|كايين
macan|ماكان
tesla|تيسلا
haval|هافال
jetour|جيتور
chery|شيري
mg|ام جي
byd|بي واي دي
genesis|جينيسيس
trash bags|اكياس قمامة, اكياس زبالة, اكياس نفايات
hair conditioner|بلسم شعر, بلسم للشعر
daraa|دراعة, دراعات
infiniti|انفينيتي, انفنتي
cadillac|كاديلاك
suzuki|سوزوكي
dodge|دودج
porsche|بورشه
cutlery|ملاعق وشوك, شوك وملاعق, طقم ملاعق
cutting board|لوح تقطيع, الواح تقطيع
lunch box|حافظة طعام, علبة غداء, صندوق غداء
drinking glass|كاسات زجاج, كاسات ماء
water bottle|مطارة ماء, مطاره ماي, زجاجة ماء, غرشة ماء
teapot|ابريق شاي
armchair|كرسي مريح
recliner|كرسي استرخاء
dining chair|كرسي طعام, كراسي طعام, كرسي سفرة, كراسي سفرة
bar stool|كرسي بار, كراسي بار
camping chair|كرسي رحلات, كراسي رحلات, كرسي تخييم, كرسي بر
bookshelf|رف كتب, ارفف كتب, رفوف كتب
wall art|لوحة جدارية, لوحات جدارية, لوحات حائط, لوحة حائط
plant pot|اصيص زرع, احواض زرع, حوض زرع
storage basket|سلة تخزين, سلال تخزين
basketball|كرة سلة, كرة السلة
high heels|كعب عالي
necktie|ربطة عنق, ربطات عنق, كرفتة, كرافتة
lipstick|احمر شفاه, حمرة شفاه, احمر الشفايف
foundation|كريم اساس, فاونديشن
eyeshadow|ظلال عيون, ظل عيون, ايشادو, اي شادو
face cream|كريم وجه, كريم للوجه
kids clothes|ملابس اطفال, ملابس الاطفال
baby bottle|رضاعة اطفال, رضاعات اطفال, رضاعة بيبي, رضاعات
teddy bear|دبدوب, دباديب
board game|لعبة لوحية, العاب لوحية
exercise bike|دراجة تمارين, دراجة رياضية, سيكل رياضي
pet bed|سرير حيوانات, سرير قطط, سرير كلاب
cat tree|برج قطط, شجرة قطط
swimming pool|مسبح, مسبح اطفال
camera lens|عدسة كاميرا, عدسات كاميرا
game console|جهاز العاب, اجهزة العاب
desktop computer|كمبيوتر مكتبي
stand mixer|عجانة, عجانات
cooking pot|قدر طبخ, قدور طبخ
headphones|سماعة راس, سماعات راس
car tyre|اطار سيارة, اطارات سيارات, تاير سيارة
wheel rim|رنج سيارة, رنجات, جنوط, جنط
motorcycle|دراجة نارية, دراجات نارية, موتوسيكل, موتوسيكلات
skateboard|سكيت بورد, سكيتبورد, لوح تزلج
violin|كمان, كمنجة
flower bouquet|باقة ورد, بوكيه ورد, باقات ورد
golf club|مضرب قولف, مضرب جولف, مضارب قولف
garden hose|خرطوم ماء, خرطوم حديقة, هوز ماي
gaming chair|كرسي العاب, كراسي العاب
ps5 games|العاب ps5, العاب بلايستيشن 5, العاب سوني 5
ps4 games|العاب ps4, العاب بلايستيشن 4
playstation games|العاب بلايستيشن, العاب سوني
nintendo switch games|العاب نينتندو, العاب سويتش, العاب نينتندو سويتش
xbox games|العاب اكس بوكس
video games|العاب فيديو
`;

export const NAMES_AR: [ar: string, en: string][] = NAMES.trim().split("\n").flatMap((line) => {
  const [en, ar] = line.split("|");
  return ar.split(",").map((name): [string, string] => [name.trim(), en]);
});
