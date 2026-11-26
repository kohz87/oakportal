import type { NextConfig } from "next";

// The public process builds into its own folder so dev and dev:public never share one.
const nextConfig: NextConfig = {
  distDir: process.env.APP_SURFACE === "public" ? ".next-public" : ".next",
};

export default nextConfig;
