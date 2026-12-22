// The text reader and its language files come from inside this page instead of from a server.
import { createWorker as create } from "tesseract.js";
import { packed, unpacked } from "../packed";

export async function createWorker(langs: string[], mode: number) {
  const [core, worker] = await Promise.all([unpacked("ocr-core"), unpacked("ocr-worker")]);
  const data = langs.map((l) => `${JSON.stringify(l)}:${JSON.stringify(packed(`ocr-${l}`))}`).join();
  const lend = `const own={${data}};self.fetch=async(u)=>new Response(Uint8Array.from(atob(own[/(\\w+)\\.traineddata/.exec(u)[1]]),(c)=>c.charCodeAt(0)));`;
  const url = URL.createObjectURL(new Blob([lend, "\n", core, "\n", worker], { type: "text/javascript" }));
  return create(langs, mode, { workerPath: url, workerBlobURL: false, langPath: "https://in.this.page", cacheMethod: "none" });
}
