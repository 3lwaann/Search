import { formatBhd } from "@/lib/money";

/** "479.990 BHD" with the fils set smaller, the way dinar price tags are written. */
export function Price({ value, className = "" }: { value: number; className?: string }) {
  const [whole, fils] = formatBhd(value).split(".");
  return (
    <span className={`price ${className}`} dir="ltr">
      <b>{whole}</b>
      <small>.{fils}</small>
      <i>BHD</i>
    </span>
  );
}
