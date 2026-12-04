import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Content JSON lives in ../data (shared with the prototype); allow importing it.
  experimental: {
    externalDir: true,
    serverActions: { bodySizeLimit: "9mb" }, // admin photo uploads (8 MB max)
  },
};

export default nextConfig;
