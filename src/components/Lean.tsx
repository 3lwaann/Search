"use client";

/** The product in a tile leans a little toward the mouse. Only the tile under the mouse moves, and a finger never moves it. */
export function Lean({ className, label, children }: { className: string; label: string; children: React.ReactNode }) {
  const put = (tile: HTMLElement | null | undefined, x: number, y: number) => {
    tile?.style.setProperty("--lx", `${x.toFixed(1)}px`);
    tile?.style.setProperty("--ly", `${y.toFixed(1)}px`);
  };
  const tileOf = (e: React.PointerEvent) => (e.target as HTMLElement).closest<HTMLElement>(".big-tile");
  return (
    <section
      className={className}
      aria-label={label}
      onPointerMove={(e) => {
        const tile = tileOf(e);
        if (!tile || e.pointerType !== "mouse") return;
        const box = tile.getBoundingClientRect();
        put(tile, ((e.clientX - box.left) / box.width - 0.5) * 16, ((e.clientY - box.top) / box.height - 0.5) * 12);
      }}
      onPointerOut={(e) => {
        const tile = tileOf(e);
        if (tile && !tile.contains(e.relatedTarget as Node | null)) put(tile, 0, 0);
      }}
    >
      {children}
    </section>
  );
}
