import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The catalogue is read from disk at run time, so the server bundle has to carry it.
  outputFileTracingIncludes: { "/**": ["./data/catalog.jsonl.gz"] },
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
};

export default nextConfig;
