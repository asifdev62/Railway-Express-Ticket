import type { NextConfig } from "next";

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://localhost:5000";

const nextConfig: NextConfig = {
  // Keep browser requests same-origin by proxying API and health routes to Express.
  async rewrites() {
    return [
      { source: "/health", destination: `${apiInternalUrl}/health` },
      { source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` },
    ];
  },
};

export default nextConfig;
