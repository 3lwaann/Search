// The catalogue is unpacked before the site starts, so "reading the file" just hands the text over.
let text = "";
export const setCatalogText = (t: string) => void (text = t);
export const existsSync = () => text !== "";
export const readFileSync = () => text;
export const gunzipSync = (t: string) => ({ toString: () => t });
export const join = (...parts: string[]) => parts.join("/");
