import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep everything self-contained inside the app
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["msedge-tts", "ws"],
};

export default nextConfig;
