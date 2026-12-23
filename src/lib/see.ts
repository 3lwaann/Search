// Recognises everyday things in a photo. It runs on the phone itself, so the photo never leaves it.
// The model is EfficientNet-Lite0 (Apache 2.0) with a last layer of our own, see docs/SCANNER.md.

import type { Tensor1D, Tensor2D, Tensor4D } from "@tensorflow/tfjs-core";
import { THINGS } from "./things";

/** How often each step repeats, its kernel, its stride, how far it widens, and its channels before and after. */
const STEPS = [[1, 3, 1, 1, 32, 16], [2, 3, 2, 6, 16, 24], [2, 5, 2, 6, 24, 40], [3, 3, 2, 6, 40, 80], [3, 5, 1, 6, 80, 112], [4, 5, 2, 6, 112, 192], [1, 3, 1, 6, 192, 320]];
export const SIDE = 224;
const DEEP = 1280;
/** Below this it is wrong too often to say anything, see docs/SCANNER.md. */
export const SURE = 0.45;

interface Layer {
  shape: [number, number, number, number];
  stride: 1 | 2;
  each: boolean;
  clip: boolean;
  /** The input of the block is added after this layer */
  add: boolean;
  /** A block starts with this layer */
  first: boolean;
}

export function layers(): Layer[] {
  const out: Layer[] = [{ shape: [3, 3, 3, 32], stride: 2, each: false, clip: true, add: false, first: false }];
  for (const [times, size, step, wider, from, to] of STEPS)
    for (let n = 0; n < times; n++) {
      const before = n ? to : from;
      const wide = before * wider;
      const stride = n ? 1 : (step as 1 | 2);
      if (wider > 1) out.push({ shape: [1, 1, before, wide], stride: 1, each: false, clip: true, add: false, first: true });
      out.push({ shape: [size, size, wide, 1], stride, each: true, clip: true, add: false, first: wider === 1 });
      out.push({ shape: [1, 1, wide, to], stride: 1, each: false, clip: false, add: stride === 1 && before === to, first: false });
    }
  out.push({ shape: [1, 1, 320, DEEP], stride: 1, each: false, clip: true, add: false, first: false });
  return out;
}

export interface Seen {
  /** Place in THINGS */
  k: number;
  /** How sure, from 0 to 1 */
  sure: number;
}

/** Takes several views of one picture, each SIDE by SIDE with four numbers a pixel, and gives the likely things, the likeliest first. */
export type Eye = (views: Uint8ClampedArray[]) => Promise<Seen[]>;

/** At most three things, and none when nothing stands out. The place after the last thing means "something else". */
export function likely(all: Seen[]): Seen[] {
  const best = all.filter((s) => s.k < THINGS.length).sort((a, b) => b.sure - a.sure).slice(0, 3);
  return best[0]?.sure >= SURE ? best.filter((s) => s.sure >= 0.12) : [];
}

/** Makes the model ready. `file` holds all scales, all offsets, then the weights as whole numbers from -127 to 127. */
export async function openEye(file: ArrayBuffer, wasm: string): Promise<Eye> {
  const [tf, { setWasmPaths }] = await Promise.all([import("@tensorflow/tfjs-core"), import("@tensorflow/tfjs-backend-wasm")]);
  setWasmPaths(wasm);
  if (!(await tf.setBackend("wasm"))) throw new Error("no wasm");
  await tf.ready();

  const list = layers();
  const kinds = THINGS.length + 1;
  const channels = [...list.map((l) => (l.each ? l.shape[2] : l.shape[3])), kinds];
  const numbers = channels.reduce((a, b) => a + b, 0);
  const scales = new Float32Array(file, 0, numbers);
  const offsets = new Float32Array(file, numbers * 4, numbers);
  const small = new Int8Array(file, numbers * 8);
  let at = 0;
  let row = 0;
  /** Weights stand channel by channel in the last place, so every value takes the scale of its own channel. */
  const read = (shape: number[], n: number) => {
    const size = shape.reduce((a, b) => a * b, 1);
    const w = new Float32Array(size);
    for (let i = 0; i < size; i++) w[i] = small[at + i] * scales[row + (i % n)];
    const b = offsets.slice(row, row + n);
    at += size;
    row += n;
    return [tf.tensor(w, shape), tf.tensor1d(b)] as const;
  };
  const net = list.map((l, i) => ({ ...l, w: read(l.shape, channels[i]) }));
  const [last, lastOffset] = read([DEEP, kinds], kinds);
  if (at !== small.length) throw new Error("model does not fit");

  return async (views) => {
    const pixels = new Float32Array(views.length * SIDE * SIDE * 3);
    let n = 0;
    for (const v of views) for (let i = 0; i < v.length; i++) if (i % 4 < 3) pixels[n++] = (v[i] - 127) / 128;
    const answer = tf.tidy(() => {
      let x = tf.tensor4d(pixels, [views.length, SIDE, SIDE, 3]);
      let kept: Tensor4D = x;
      for (const l of net) {
        if (l.first) kept = x;
        const [w, b] = l.w;
        const act = l.clip ? ("relu6" as const) : ("linear" as const);
        x = l.each
          ? tf.fused.depthwiseConv2d({ x, filter: w as Tensor4D, strides: l.stride, pad: "same", bias: b as Tensor1D, activation: act })
          : tf.fused.conv2d({ x, filter: w as Tensor4D, strides: l.stride, pad: "same", bias: b as Tensor1D, activation: act });
        if (l.add) x = tf.add(x, kept);
      }
      const deep = tf.reshape(tf.mean(x, [1, 2]), [views.length, DEEP]) as Tensor2D;
      return tf.mean(tf.softmax(tf.add(tf.matMul(deep, last as Tensor2D), lastOffset)), 0);
    });
    const sure = await answer.data();
    answer.dispose();
    return likely(Array.from(sure, (s, k) => ({ k, sure: s })));
  };
}
