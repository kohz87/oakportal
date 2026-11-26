import type { NextConfig } from "next";

const isPublic = process.env.APP_SURFACE === "public";

// The public process builds into its own folder so dev and dev:public never share one.
const nextConfig: NextConfig = {
  distDir: isPublic ? ".next-public" : ".next",
  experimental: {
    // Uploads (BizFile, proof files, vault files up to 25 MB) arrive through server actions; the default limit is 1 MB.
    // 30 MB leaves room for the form fields around a 25 MB file.
    serverActions: { bodySizeLimit: "30mb" },
    // Middleware buffers a copy of every request body up to this size, and truncates anything larger (default 10 MB).
    // The staff process needs 30 MB so a 25 MB upload reaches its server action whole. The public process keeps the
    // default: its one upload route is excluded from the middleware matcher and caps its own body.
    ...(isPublic ? {} : { middlewareClientMaxBodySize: "30mb" }),
  },
};

export default nextConfig;
