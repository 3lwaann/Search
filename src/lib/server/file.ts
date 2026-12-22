// Reads and writes the catalogue file: one product on each line, packed with gzip.
// With millions of lines the text is longer than one string can be, so it goes line by line and in pieces.

import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";

export function* readLines(file: string): Generator<string> {
  if (!existsSync(file)) return;
  const all = gunzipSync(readFileSync(file));
  for (let from = 0; from < all.length; ) {
    let to = all.indexOf(10, from);
    if (to < 0) to = all.length;
    if (to > from) yield all.toString("utf8", from, to);
    from = to + 1;
  }
}

const PER_PIECE = 50_000;

/** Several gzip pieces after each other are one valid gzip file. */
export function writeLines(file: string, lines: string[]): void {
  const pieces: Buffer[] = [];
  for (let i = 0; i < lines.length; i += PER_PIECE) pieces.push(gzipSync(`${lines.slice(i, i + PER_PIECE).join("\n")}\n`, { level: 9 }));
  // The old file stays whole until the new one is ready.
  writeFileSync(`${file}.tmp`, Buffer.concat(pieces));
  renameSync(`${file}.tmp`, file);
}
