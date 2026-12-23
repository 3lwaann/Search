// The product index, in two forms behind one interface.
// "Packed" lives on disk and only the needed pieces are read, so millions of products open at once and use little memory.
// "In memory" is built from a list of rows, for tests and for the one-file version of the site.

import { existsSync, mkdirSync, openSync, readFileSync, readSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { label } from "../label";
import { toBhd } from "../money";
import { isOld } from "../posted";
import { normalize } from "../text";
import type { Row } from "../types";

export interface Index {
  size: number;
  /** Changes when the prices do */
  version: string;
  /** Every word in the catalogue, in order */
  vocab: string[];
  /** How many products have this word */
  count(word: string): number;
  /** The same for the word at place k of vocab */
  countAt(k: number): number;
  /** The products that have this word, in order */
  post(word: string): ArrayLike<number>;
  /** The words of a title */
  words(i: number): string[];
  row(i: number): Row;
  store(i: number): string;
  /** In dinars, or null when it has not been read */
  price(i: number): number | null;
  used(i: number): boolean;
  inStock(i: number): boolean;
  car(i: number): boolean;
  /** A car ad that is most likely sold */
  old(i: number): boolean;
  /** First and last+1 product of a store */
  range(store: string): [number, number];
  byCode(code: string): number | undefined;
  byUrl(url: string): number | undefined;
  /** Call after changing a row, so its new price is used */
  changed(i: number, row: Row): void;
  /** Things worked out once, when the index was made */
  facts: Record<string, unknown>;
}

const USED = 1;
const OUT = 2;
const CAR = 4;
const OLD = 8;
const flags = (r: Row) => (r.x === 1 ? USED : 0) | (r.k === 0 ? OUT : 0) | (r.c === "car" ? CAR : 0) | (isOld(r) ? OLD : 0);
const bhd = (r: Row) => (r.p === null ? null : toBhd(r.p, r.cur));
const wordsOf = (r: Row) => {
  const title = normalize(label(r)).split(" ");
  return { title, all: new Set(r.c ? [...title, ...normalize(r.c).split(" ")] : title) };
};

/** Small and quick, to find a web address again. */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Position of the first item that is not smaller than x. */
function lower<T>(list: ArrayLike<T>, x: T): number {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Rows of one store stand together, in the store's own order. */
export function byStore(rows: Row[]): Row[] {
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const g = groups.get(r.s);
    if (g) g.push(r);
    else groups.set(r.s, [r]);
  }
  return [...groups.keys()].sort().flatMap((s) => groups.get(s)!);
}

function ranges(rows: Row[]): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>();
  rows.forEach((r, i) => {
    const range = out.get(r.s);
    if (range) range[1] = i + 1;
    else out.set(r.s, [i, i + 1]);
  });
  return out;
}

const NONE: number[] = [];

export function inMemory(list: Row[], version = "memory", facts: Index["facts"] = {}): Index {
  const rows = byStore(list);
  const posts = new Map<string, number[]>();
  const codes = new Map<string, number>();
  let urls: Map<string, number> | null = null;
  const titles = rows.map((r, i) => {
    if (r.g) codes.set(r.g, i);
    const { title, all } = wordsOf(r);
    for (const w of all) {
      if (!w) continue;
      const post = posts.get(w);
      if (post) post.push(i);
      else posts.set(w, [i]);
    }
    return title;
  });
  const range = ranges(rows);
  const vocab = [...posts.keys()].sort();
  return {
    size: rows.length,
    version,
    facts,
    vocab,
    count: (w) => posts.get(w)?.length ?? 0,
    countAt: (k) => posts.get(vocab[k])!.length,
    post: (w) => posts.get(w) ?? NONE,
    words: (i) => titles[i],
    row: (i) => rows[i],
    store: (i) => rows[i].s,
    price: (i) => bhd(rows[i]),
    used: (i) => rows[i].x === 1,
    inStock: (i) => rows[i].k !== 0,
    car: (i) => rows[i].c === "car",
    old: (i) => isOld(rows[i]),
    range: (s) => range.get(s) ?? [0, 0],
    byCode: (g) => codes.get(g),
    byUrl: (u) => (urls ??= new Map(rows.map((r, i) => [r.u, i]))).get(u),
    changed: () => {},
  };
}

// ---------- on disk ----------

const PER_BLOCK = 64;
const FILES = ["meta.json", "words.txt", "posts.bin", "titles.bin", "rows.bin", "numbers.bin"] as const;

interface Meta {
  format: 1;
  version: string;
  size: number;
  words: number;
  postings: number;
  titles: number;
  stores: [string, number, number][];
  codes: number;
  facts: Index["facts"];
}

/** Numbers of any size in as few bytes as possible. */
class Bytes {
  buf = Buffer.allocUnsafe(1 << 20);
  at = 0;
  number(n: number) {
    if (this.at + 5 > this.buf.length) this.buf = Buffer.concat([this.buf], this.buf.length * 2);
    while (n > 127) {
      this.buf[this.at++] = (n & 127) | 128;
      n >>>= 7;
    }
    this.buf[this.at++] = n;
  }
  done = () => this.buf.subarray(0, this.at);
}

export function pack(dir: string, list: Row[], version: string, facts: Index["facts"]): void {
  const rows = byStore(list);
  const n = rows.length;
  const seen = new Map<string, { n: number; last: number; out: number[] }>();
  const titleWords: string[][] = [];
  const price = new Float32Array(n);
  const flag = new Uint8Array(n);
  const urls: [number, number][] = [];
  const codes: [string, number][] = [];
  rows.forEach((r, i) => {
    const { title, all } = wordsOf(r);
    titleWords.push(title);
    for (const w of all) {
      if (!w) continue;
      let post = seen.get(w);
      if (!post) seen.set(w, (post = { n: 0, last: 0, out: [] }));
      post.out.push(i - post.last);
      post.last = i;
      post.n++;
    }
    price[i] = bhd(r) ?? NaN;
    flag[i] = flags(r);
    urls.push([hash(r.u), i]);
    if (r.g) codes.push([r.g, i]);
  });

  const vocab = [...seen.keys()].sort();
  const number = new Map(vocab.map((w, k) => [w, k]));
  const posts = new Bytes();
  const postAt = new Uint32Array(vocab.length + 1);
  const counts = new Uint32Array(vocab.length);
  vocab.forEach((w, k) => {
    const post = seen.get(w)!;
    counts[k] = post.n;
    for (const step of post.out) posts.number(step);
    postAt[k + 1] = posts.at;
  });
  const titles = new Bytes();
  const titleAt = new Uint32Array(n + 1);
  titleWords.forEach((t, i) => {
    for (const w of t) if (w) titles.number(number.get(w)!);
    titleAt[i + 1] = titles.at;
  });
  const blocks: Buffer[] = [];
  const blockAt = new Uint32Array(Math.ceil(n / PER_BLOCK) + 1);
  for (let b = 0; b * PER_BLOCK < n; b++) {
    const text = rows.slice(b * PER_BLOCK, (b + 1) * PER_BLOCK).map((r) => JSON.stringify(r)).join("\n");
    blocks.push(deflateRawSync(text, { level: 9 }));
    blockAt[b + 1] = blockAt[b] + blocks[b].length;
  }
  urls.sort((a, b) => a[0] - b[0]);
  codes.sort((a, b) => (a[0] < b[0] ? -1 : 1));

  const meta: Meta = {
    format: 1, version, size: n, words: vocab.length, postings: posts.at, titles: titles.at,
    stores: [...ranges(rows)].map(([s, [a, b]]) => [s, a, b]), codes: codes.length, facts,
  };
  const raw = (a: Float32Array | Uint32Array | Uint8Array) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "words.txt"), vocab.join("\n"));
  writeFileSync(join(dir, "posts.bin"), posts.done());
  writeFileSync(join(dir, "titles.bin"), titles.done());
  writeFileSync(join(dir, "rows.bin"), Buffer.concat(blocks));
  writeFileSync(join(dir, "numbers.bin"), Buffer.concat([
    raw(price), raw(postAt), raw(counts), raw(titleAt), raw(blockAt),
    raw(Uint32Array.from(urls, (u) => u[0])), raw(Uint32Array.from(urls, (u) => u[1])), raw(Uint32Array.from(codes, (c) => c[1])),
    raw(flag), Buffer.from(codes.map((c) => c[0]).join("\n")),
  ]));
  // Written last: without it the folder does not count as an index.
  writeFileSync(join(dir, "meta.json"), JSON.stringify(meta));
}

/** Adds what can only be worked out with the finished index. */
export function addFacts(dir: string, facts: Index["facts"]): void {
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta;
  writeFileSync(join(dir, "meta.json"), JSON.stringify({ ...meta, facts: { ...meta.facts, ...facts } }));
}

export const isPacked = (dir: string) => FILES.every((f) => existsSync(join(dir, f)));

export function openPacked(dir: string): Index {
  const meta = JSON.parse(readFileSync(join(dir, "meta.json"), "utf8")) as Meta;
  const n = meta.size;
  const all = readFileSync(join(dir, "numbers.bin"));
  const data = all.byteOffset % 4 ? Buffer.from(all) : all;
  let at = 0;
  const next = (k: number) => new Uint32Array(data.buffer, data.byteOffset + (at += 4 * k) - 4 * k, k);
  const price = new Float32Array(data.buffer, data.byteOffset, n);
  at = 4 * n;
  const postAt = next(meta.words + 1);
  const counts = next(meta.words);
  const titleAt = next(n + 1);
  const blockAt = next(Math.ceil(n / PER_BLOCK) + 1);
  const urlHash = next(n);
  const urlRow = next(n);
  const codeRow = next(meta.codes);
  const flag = data.subarray(at, at + n);
  const codes = meta.codes ? data.subarray(at + n).toString("utf8").split("\n") : [];
  const vocab = readFileSync(join(dir, "words.txt"), "utf8").split("\n");
  const titles = readFileSync(join(dir, "titles.bin"));
  const posts = openSync(join(dir, "posts.bin"), "r");
  const rowsFile = openSync(join(dir, "rows.bin"), "r");

  const piece = (file: number, from: number, to: number) => {
    const buf = Buffer.allocUnsafe(to - from);
    readSync(file, buf, 0, buf.length, from);
    return buf;
  };
  const wordAt = (w: string) => {
    const k = lower(vocab, w);
    return vocab[k] === w ? k : -1;
  };
  const starts = meta.stores.map((s) => s[1]);
  const range = new Map(meta.stores.map(([s, a, b]) => [s, [a, b] as [number, number]]));

  // Rows that were read live keep their new price. Other blocks are kept only for a while.
  const edited = new Map<number, Row>();
  const blocks = new Map<number, Row[]>();
  const block = (b: number) => {
    let rows = blocks.get(b);
    if (!rows) {
      rows = inflateRawSync(piece(rowsFile, blockAt[b], blockAt[b + 1])).toString("utf8").split("\n").map((l) => JSON.parse(l) as Row);
      if (blocks.size >= 1500) blocks.delete(blocks.keys().next().value!);
      blocks.set(b, rows);
    }
    return rows;
  };
  const row = (i: number) => edited.get(i) ?? block(Math.floor(i / PER_BLOCK))[i % PER_BLOCK];

  return {
    size: n,
    version: meta.version,
    facts: meta.facts,
    vocab,
    count: (w) => counts[wordAt(w)] ?? 0,
    countAt: (k) => counts[k],
    post: (w) => {
      const k = wordAt(w);
      if (k < 0) return NONE;
      const buf = piece(posts, postAt[k], postAt[k + 1]);
      const out = new Uint32Array(counts[k]);
      for (let j = 0, p = 0, last = 0; j < out.length; j++) {
        let step = 0;
        for (let shift = 0; ; shift += 7) {
          const byte = buf[p++];
          step |= (byte & 127) << shift;
          if (byte < 128) break;
        }
        out[j] = last += step;
      }
      return out;
    },
    words: (i) => {
      const out: string[] = [];
      for (let p = titleAt[i]; p < titleAt[i + 1]; ) {
        let k = 0;
        for (let shift = 0; ; shift += 7) {
          const byte = titles[p++];
          k |= (byte & 127) << shift;
          if (byte < 128) break;
        }
        out.push(vocab[k]);
      }
      return out;
    },
    row,
    store: (i) => {
      let k = lower(starts, i);
      if (starts[k] !== i) k--;
      return meta.stores[k][0];
    },
    price: (i) => (Number.isNaN(price[i]) ? null : Math.round(price[i] * 1000) / 1000),
    used: (i) => (flag[i] & USED) > 0,
    inStock: (i) => (flag[i] & OUT) === 0,
    car: (i) => (flag[i] & CAR) > 0,
    old: (i) => (flag[i] & OLD) > 0,
    range: (s) => range.get(s) ?? [0, 0],
    byCode: (g) => {
      const k = lower(codes, g);
      return codes[k] === g ? codeRow[k] : undefined;
    },
    byUrl: (u) => {
      const h = hash(u);
      for (let k = lower(urlHash, h); urlHash[k] === h; k++) if (row(urlRow[k]).u === u) return urlRow[k];
      return undefined;
    },
    changed: (i, r) => {
      edited.set(i, r);
      price[i] = bhd(r) ?? NaN;
      flag[i] = flags(r);
    },
  };
}

