import type { NextConfig } from "next";

// Cache Components is off on purpose: the tour page is fully dynamic (per-building
// query string) and we cache upstream calls with fetch `next.revalidate` instead.
const nextConfig: NextConfig = {
  // Golden-set fixtures are read from disk at runtime (fallback + demo), so ship them.
  outputFileTracingIncludes: {
    "/tour": ["./fixtures/golden/**/*.json"],
    "/": ["./fixtures/golden/index.json"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
