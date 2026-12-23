import { formatBhd } from "@/lib/money";

/** "473.990 BHD", and "319 BHD" when there are no fils. */
export const short = (value: number) => formatBhd(value).replace(/\.000$/, "");

export function Price({ value, className = "" }: { value: number; className?: string }) {
  return <span className={`price ${className}`} dir="ltr">{short(value)} <i>BHD</i></span>;
}

const DIGITS = Array.from({ length: 10 }, (_, i) => <i key={i}>{i}</i>);

/** The big price. Its digits roll into place when it appears, and roll again when the price changes. */
export function RollingPrice({ value }: { value: number }) {
  const text = short(value);
  return (
    <span className="price roll" dir="ltr">
      <span className="sr">{text}</span>
      <span aria-hidden="true" className="reels">
        {[...text].map((c, i) =>
          /\d/.test(c) ? (
            // Counted from the end, so a digit keeps its place when the number gets longer.
            <span key={text.length - i} className="reel" data-digit={c}><span style={{ "--d": Number(c), "--n": i } as React.CSSProperties}>{DIGITS}</span></span>
          ) : (
            <span key={text.length - i}>{c}</span>
          ),
        )}
      </span>{" "}
      <i>BHD</i>
    </span>
  );
}
