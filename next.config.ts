import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep everything self-contained inside the app
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
