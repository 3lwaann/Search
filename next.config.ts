import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The index is read from disk at run time, so the server bundle has to carry it.
  outputFileTracingIncludes: { "/**": ["./data/index/*"] },
  // The catalogue itself is only needed to make the index.
  outputFileTracingExcludes: { "/**": ["./data/catalog.jsonl.gz"] },
};

export default nextConfig;
