import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["fluent-ffmpeg", "ffmpeg-static", "archiver"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.pinimg.com" },
      { protocol: "https", hostname: "i.pinimg.com" },
      { protocol: "https", hostname: "v1.pinimg.com" },
    ],
  },
};

export default nextConfig;
