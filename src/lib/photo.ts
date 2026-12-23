/** Photos are measured on a small copy of this many pixels a side. */
export const GRID = 48;

export interface Look {
  /** "" on white, a colour when the background is one plain colour, "full" when the picture runs to the edge, like a model or a room */
  edge: string;
  /** Where the product is inside the photo: left, top, width and height, from 0 to 1. Missing when it touches the edge or cannot be told apart. */
  box?: number[];
}

/** Looks at the pixels of a small copy of a photo (GRID by GRID, on white). */
export function measure(data: Uint8ClampedArray): Look {
  const n = GRID;
  const at = (x: number, y: number) => (y * n + x) * 4;
  const edge: number[][] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      if (x > 0 && y > 0 && x < n - 1 && y < n - 1) continue;
      const p = at(x, y);
      edge.push([data[p], data[p + 1], data[p + 2]]);
    }
  const middle = [0, 1, 2].map((i) => edge.map((e) => e[i]).sort((a, b) => a - b)[edge.length >> 1]);
  const same = edge.filter((e) => e.every((v, i) => Math.abs(v - middle[i]) < 9)).length / edge.length;
  // A tall door on white touches the top and the bottom, but its corners are white.
  const white = [at(0, 0), at(n - 1, 0), at(0, n - 1), at(n - 1, n - 1)].every((p) => Math.min(data[p], data[p + 1], data[p + 2]) > 246);
  if (same < 0.72 && !white) return { edge: "full" };
  const plain = same < 0.72 ? [255, 255, 255] : middle;
  const onWhite = Math.min(...plain) > 249;

  // A coloured wall gets lighter and darker across the photo. White does not.
  const far = onWhite ? 7 : 26;
  const across = new Array<number>(n).fill(0);
  const down = new Array<number>(n).fill(0);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const p = at(x, y);
      if (Math.max(Math.abs(data[p] - plain[0]), Math.abs(data[p + 1] - plain[1]), Math.abs(data[p + 2] - plain[2])) < far) continue;
      across[x]++;
      down[y]++;
    }
  const [left, top] = [across.findIndex(Boolean), down.findIndex(Boolean)];
  const [right, bottom] = [across.findLastIndex(Boolean), down.findLastIndex(Boolean)];
  // A pale grey studio wall is lifted to white by the page (--lift), so it blends in as white does.
  const pale = Math.min(...plain) >= 236 && Math.max(...plain) - Math.min(...plain) < 12;
  const found = { edge: pale ? "" : `rgb(${middle.join(" ")})` };
  if (left < 1 || top < 1 || right > n - 2 || bottom > n - 2) return found;
  return { ...found, box: [left / n, top / n, (right - left + 1) / n, (bottom - top + 1) / n] };
}

/** The same box when the photo, `ratio` times as wide as it is tall, stands in the middle of a square. */
export function inSquare([x, y, w, h]: number[], ratio: number): number[] {
  const [sx, sy] = [Math.min(1, ratio), Math.min(1, 1 / ratio)];
  return [(1 - sx) / 2 + x * sx, (1 - sy) / 2 + y * sy, w * sx, h * sy];
}
