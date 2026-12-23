// The shell of the logo: a small fan of ribs.

const point = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return `${(Math.cos(a) * r).toFixed(1)} ${(-Math.sin(a) * r).toFixed(1)}`;
};

/** Ribs fanning out from 0,0 between two angles, longer in the middle, with a rounded tip on each. */
function ribs(n: number, from: number, to: number, r: number, drop: number) {
  const step = (to - from) / n;
  return Array.from({ length: n }, (_, i) => {
    const a = from + step * i;
    const b = a + step;
    const len = (deg: number) => r * (1 - drop * Math.abs((deg - 90) / 90) ** 2.2);
    return `M0 0L${point(a, len(a))}Q${point((a + b) / 2, len((a + b) / 2) * 1.09)} ${point(b, len(b))}Z`;
  });
}

export function Mark() {
  return (
    <svg className="mark" viewBox="-18 -20 36 22" aria-hidden="true">
      {ribs(5, 14, 166, 17.5, 0.16).map((d, i) => (<path key={i} d={d} fill="currentColor" opacity={i % 2 ? 0.55 : 1} style={{ "--fold": `${(i - 2) * 30.4}deg` } as React.CSSProperties} />))}
    </svg>
  );
}
