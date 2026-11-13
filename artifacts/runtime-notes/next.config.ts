import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  env: {
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.VITE_CLERK_PUBLISHABLE_KEY ?? "",
    NEXT_PUBLIC_CLERK_PROXY_URL: process.env.VITE_CLERK_PROXY_URL ?? "",
  },
  transpilePackages: ["@workspace/api-zod"],
  allowedDevOrigins: [
    "127.0.0.1",
    "localhost",
    "*.replit.dev",
    "*.replit.app",
    process.env.REPLIT_DEV_DOMAIN,
  ].filter((origin): origin is string => Boolean(origin)),
  images: { unoptimized: true },
  webpack(config, { isServer }) {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        path: false,
        fs: false,
        child_process: false,
        crypto: false,
        url: false,
        module: false,
      };
    }
    return config;
  },
};

export default nextConfig;
