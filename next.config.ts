import type { NextConfig } from "next";

// The public process builds into its own folder so dev and dev:public never share one.
const nextConfig: NextConfig = {
  distDir: process.env.APP_SURFACE === "public" ? ".next-public" : ".next",
  // Uploads (BizFile, proof files, vault files up to 25 MB) arrive through server actions; the default limit is 1 MB.
  // 30 MB leaves room for the form fields around a 25 MB file.
  experimental: { serverActions: { bodySizeLimit: "30mb" } },
};

export default nextConfig;
