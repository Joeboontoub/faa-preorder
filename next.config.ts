import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build to plain static files in out/ so Firebase Hosting can serve them.
  // cacheComponents / partialPrefetching are not supported with static export.
  output: "export",
  images: {
    // No image server in a static export; images are pre-optimized by
    // scripts/optimize-images.mjs instead.
    unoptimized: true,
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
