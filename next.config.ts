import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This folder is the project root, even if a stray lockfile sits in a parent folder.
  turbopack: {
    root: __dirname,
  },
  typescript: {
    // Don't fail build on TypeScript errors during development
    ignoreBuildErrors: false,
  },
  // Remove eslint config as it's deprecated in next.config
};

export default nextConfig;
