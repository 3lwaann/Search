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
`;

export const NAMES_AR: [ar: string, en: string][] = NAMES.trim().split("\n").flatMap((line) => {
  const [en, ar] = line.split("|");
  return ar.split(",").map((name): [string, string] => [name.trim(), en]);
});
