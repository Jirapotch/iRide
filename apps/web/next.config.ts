import type { NextConfig } from "next";

const config: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  images: { unoptimized: true, localPatterns: [] },
  async redirects() {
    return [
      { source: "/learning", destination: "/knowledge", permanent: true },
      {
        source: "/learning/:path*",
        destination: "/knowledge/:path*",
        permanent: true,
      },
    ];
  },
};

export default config;
