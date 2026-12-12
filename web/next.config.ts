import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Content JSON lives in ../data (shared with the prototype); allow importing it.
  experimental: {
    externalDir: true,
    serverActions: { bodySizeLimit: "9mb" }, // admin photo uploads (8 MB max)
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
