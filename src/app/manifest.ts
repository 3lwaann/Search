import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sadaf, Bahrain price search",
    short_name: "Sadaf",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f0f2",
    theme_color: "#3a0f2c",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
    shortcuts: [
      { name: "Scan", url: "/scan" },
      { name: "Used", url: "/used" },
    ],
  };
}
