/** A short tap that is felt in the hand, on phones that have it. */
export const tick = () => void navigator.vibrate?.(8);

/** Sends a small copy of the photo along a curve into "Saved" in the menu, so it is clear where the item went. */
export function flyToSaved(button: HTMLElement) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const photo = button.closest(".card, .best")?.querySelector<HTMLElement>(".photo");
  // The menu is at the top on computers and at the bottom on phones. Only one of the two is drawn.
  const goal = [...document.querySelectorAll<HTMLElement>("[data-saved]")].find((a) => a.getClientRects().length > 0);
  if (!photo || !goal) return;
  const a = photo.getBoundingClientRect();
  const b = goal.getBoundingClientRect();
  const size = Math.min(a.width, a.height, 220);
  const across = document.createElement("div");
  const down = document.createElement("div");
  const copy = photo.cloneNode(true) as HTMLElement;
  copy.removeAttribute("style");
  copy.style.cssText = `width:${size}px;height:${size}px;margin:0;aspect-ratio:1`;
  across.className = "flying";
  across.setAttribute("aria-hidden", "true");
  across.style.cssText = `left:${a.left + (a.width - size) / 2}px;top:${a.top + (a.height - size) / 2}px`;
  down.append(copy);
  across.append(down);
  document.body.append(across);
  const x = b.left + b.width / 2 - (a.left + a.width / 2);
  const y = b.top + b.height / 2 - (a.top + a.height / 2);
  const time = { duration: 720, fill: "forwards" as const };
  // Sideways and down run at different speeds, which bends the path.
  across.animate({ translate: ["0 0", `${x}px 0`] }, { ...time, easing: "cubic-bezier(0.3, 0, 0.3, 1)" });
  down.animate({ translate: ["0 0", `0 ${y}px`] }, { ...time, easing: y > 0 ? "cubic-bezier(0.5, 0, 0.8, 0.6)" : "cubic-bezier(0.2, 0.4, 0.5, 1)" });
  copy
    .animate([{ scale: 1, opacity: 0.95 }, { scale: 24 / size, opacity: 1, offset: 0.85 }, { scale: 14 / size, opacity: 0 }], { ...time, easing: "cubic-bezier(0.4, 0, 0.4, 1)" })
    .finished.catch(() => {})
    .then(() => {
      across.remove();
      goal.animate({ scale: [1, 1.14, 1] }, { duration: 340, easing: "cubic-bezier(0.32, 0.72, 0, 1)" });
    });
}
