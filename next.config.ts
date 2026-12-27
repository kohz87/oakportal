import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { buildSecurityHeaders } from "./src/lib/http/build-security-headers";
import { checkBuildInputs } from "./src/lib/http/check-build-inputs";
import { buildEnvForPhase } from "./src/lib/version/build-env-for-phase";

const isPublic = process.env.APP_SURFACE === "public";
const isDev = process.env.NODE_ENV !== "production";

// The security headers are computed here, once, when the app is built: APP_SURFACE, COOKIE_SECURE and APP_URL must be set
// in the environment of `next build` (docs/DEPLOY.md). A build logs what it saw, and stops on an unusable APP_SURFACE.
const securityHeaders = buildSecurityHeaders(process.env, isDev);

// The public process builds into its own folder so dev and dev:public never share one.
export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    const { lines, errors } = checkBuildInputs(process.env);
    for (const line of lines) console.log(line);
    if (errors.length > 0) throw new Error("[oakportal build] " + errors.join(" "));
  }
  return {
    poweredByHeader: false,
    // What was built: version, commit and time, fixed into the built code (read by src/lib/version/get-build-info.ts).
    env: buildEnvForPhase(phase, process.cwd()),
    async headers() {
      return [{ source: "/:path*", headers: securityHeaders }];
    },
    // The sections were at /setup/partials until 26 Dec 2026. Not permanent: a browser would keep it for good.
    async redirects() {
      return isPublic ? [] : [{ source: "/setup/partials/:path*", destination: "/setup/sections/:path*", permanent: false }];
    },
    distDir: isPublic ? ".next-public" : ".next",
    // The build checks the types of the app alone. With the tests it needs more than the 4 GB Node gives it; npm run check reads them all.
    typescript: { tsconfigPath: "tsconfig.build.json" },
    // The build machine is short of disk; OAK_NO_BUILD_CACHE=1 turns off webpack's on-disk cache for a build.
    ...(process.env.OAK_NO_BUILD_CACHE === "1"
      ? {
          webpack: (webpackConfig: { cache?: unknown }) => {
            webpackConfig.cache = false;
            return webpackConfig;
          },
        }
      : {}),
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
}
