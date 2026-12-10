import type { NextConfig } from "next";

import { apiInternalUrl } from "./src/lib/api-url";

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/shared"],
  async rewrites() {
    return [
      { source: "/health", destination: `${apiInternalUrl}/health` },
      { source: "/api/:path*", destination: `${apiInternalUrl}/api/:path*` },
    ];
  },
};

export default nextConfig;
