import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone bundle automatically on Linux/macOS/Docker CI (Windows non-admin blocks pnpm symlinks)
  output:
    process.env.NEXT_OUTPUT_STANDALONE === "1" || process.platform !== "win32"
      ? "standalone"
      : undefined,
  serverExternalPackages: ["pg"],
  images: {
    unoptimized: true,
  },
  transpilePackages: [
    "@anchorpass/playbooks",
    "@anchorpass/domain",
    "@anchorpass/db",
    "@anchorpass/server",
    "@anchorpass/ui",
  ],
};

export default nextConfig;
