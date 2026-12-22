import type { ComponentProps } from "react";
import { go } from "./navigation";

export default function Form({ action, ...rest }: Omit<ComponentProps<"form">, "action"> & { action: string }) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        go(`${action}?${new URLSearchParams([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)]))}`);
      }}
      {...rest}
    />
  );
}
