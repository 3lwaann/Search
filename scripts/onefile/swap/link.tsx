import type { ComponentProps } from "react";
import { go } from "./navigation";

export default function Link({ href, ...rest }: ComponentProps<"a"> & { href: string }) {
  return (
    <a
      href={`#${href}`}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
        e.preventDefault();
        go(href);
      }}
      {...rest}
    />
  );
}
