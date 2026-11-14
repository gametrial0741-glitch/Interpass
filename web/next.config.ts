import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Content JSON lives in ../data (shared with the prototype); allow importing it.
  experimental: { externalDir: true },
  async redirects() {
    return [{ source: "/", destination: "/th", permanent: false }];
  },
};

export default nextConfig;
