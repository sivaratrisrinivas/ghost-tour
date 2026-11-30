import type { NextConfig } from "next";

// Cache Components is off on purpose: the tour page is fully dynamic (per-building
// query string) and we cache upstream calls with fetch `next.revalidate` instead.
const nextConfig: NextConfig = {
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
