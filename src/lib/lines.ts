/** "2 milk" is milk, but "2 door wardrobe" and "5 kg rice" are not a door and a kilo. */
const HOW_MANY = /^\d\s+(?!(?:kgs?|g|gm|l|ml|lit(?:re|er)s?|inch|in|ft|m|cm|mm|tons?|burners?|doors?|seaters?|persons?|gang|way|in1|pcs?|pack|pro|star|كيلو|لتر|طن|باب|بوصة)\b)(?=\D)/i;

/** The things on a shopping list, one a line or split by commas, without "1." and "-" in front. At most 25. */
export function lines(text: string): string[] {
  const all = text.split(/\n|;|،|,(?!\d)/).map((l) => l.trim().replace(/^(?:[-*•–]\s*|\d{1,2}[.)]\s+|\d{1,2}\s?x\s+)+/i, "").replace(HOW_MANY, "").trim());
  return [...new Set(all.filter(Boolean))].slice(0, 25);
}
