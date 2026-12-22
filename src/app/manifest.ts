import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sadaf, Bahrain price search",
    short_name: "Sadaf",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f4f5",
    theme_color: "#360c28",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    shortcuts: [
      { name: "Scan", url: "/scan" },
      { name: "Used", url: "/used" },
    ],
  };
}
