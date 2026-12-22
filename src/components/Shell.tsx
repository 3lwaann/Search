// The oyster shell from the logo and the front page. Drawn with a few fans of ribs.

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

const INSIDE = ["#f3d9e4", "#f8e6ea", "#e9e0f1", "#dfe9f1", "#dcefe9", "#eef3e0", "#fbf0e2", "#eef3e0", "#dcefe9", "#dfe9f1", "#e9e0f1", "#f8e6ea", "#f3d9e4"];

export function Shell({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="-330 -330 660 470" aria-hidden="true">
      <defs>
        <radialGradient id="deep" cx="0" cy="0" r="320" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#5a1a43" stopOpacity=".85" />
          <stop offset=".45" stopColor="#5a1a43" stopOpacity=".16" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pearl" cx=".36" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".45" stopColor="#f6e9ee" />
          <stop offset=".78" stopColor="#cfd8dd" />
          <stop offset="1" stopColor="#a98fa3" />
        </radialGradient>
      </defs>
      <g>
        {ribs(13, 8, 172, 318, 0.24).map((d, i) => (<path key={i} d={d} fill="#6d2752" />))}
        {ribs(13, 8, 172, 296, 0.25).map((d, i) => (<path key={i} d={d} fill={INSIDE[i]} />))}
        {ribs(13, 8, 172, 296, 0.25).map((d, i) => (<path key={i} d={d} fill="url(#deep)" stroke="#5a1a43" strokeOpacity=".14" strokeWidth="1.5" />))}
      </g>
      <g transform="translate(0 6) scale(1 -.4)">
        {ribs(13, 4, 176, 300, 0.12).map((d, i) => (<path key={i} d={d} fill={i % 2 ? "#7c2f5f" : "#8b396c"} />))}
      </g>
      <ellipse cx="6" cy="14" rx="74" ry="15" fill="#2a0a1f" opacity=".45" />
      <circle cx="0" cy="-46" r="62" fill="url(#pearl)" />
      <ellipse cx="-22" cy="-70" rx="15" ry="9" fill="#fff" opacity=".9" transform="rotate(-32 -22 -70)" />
    </svg>
  );
}

export function Mark() {
  return (
    <svg className="mark" viewBox="-17 -20 34 30" aria-hidden="true">
      {ribs(5, 14, 166, 17.5, 0.16).map((d, i) => (<path key={i} d={d} fill="currentColor" opacity={i % 2 ? 0.72 : 1} />))}
      <circle cx="0" cy="1.5" r="5.5" fill="var(--lime)" stroke="var(--page)" strokeWidth="2" />
    </svg>
  );
}
