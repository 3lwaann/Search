// The catalogue is unpacked before the site starts, so "reading the file" just hands the text over.
let text = "";
export const setCatalogText = (t: string) => void (text = t);
export const existsSync = (path: string) => path.endsWith("catalog.jsonl.gz") && text !== "";
export const readFileSync = () => text;
export const gunzipSync = (t: string) => ({ toString: () => t });
export const join = (...parts: string[]) => parts.join("/");

// The index on disk is not used here.
const none = () => {
  throw new Error("There is no disk here.");
};
export { none as deflateRawSync, none as inflateRawSync, none as mkdirSync, none as openSync, none as readSync, none as writeFileSync };
