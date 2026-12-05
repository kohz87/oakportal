import type { BuildInfo } from "./build-info";

export interface BuildEnv {
  OAK_BUILD_VERSION?: string;
  OAK_BUILD_COMMIT?: string;
  OAK_BUILD_TIME?: string;
}

// The literal process.env.NAME reads below are replaced with their values when the app is built (next.config.ts `env`),
// so this reports what was BUILT, not the checkout's current HEAD. Without those values (a test, a bare script) the
// commit and build time are null and the version is "unknown".
export function getBuildInfo(
  env: BuildEnv = {
    OAK_BUILD_VERSION: process.env.OAK_BUILD_VERSION,
    OAK_BUILD_COMMIT: process.env.OAK_BUILD_COMMIT,
    OAK_BUILD_TIME: process.env.OAK_BUILD_TIME,
  },
): BuildInfo {
  const commit = /^[0-9a-f]{40}$/.test(env.OAK_BUILD_COMMIT ?? "") ? (env.OAK_BUILD_COMMIT as string) : null;
  const builtAt = env.OAK_BUILD_TIME && !Number.isNaN(Date.parse(env.OAK_BUILD_TIME)) ? env.OAK_BUILD_TIME : null;
  return { version: env.OAK_BUILD_VERSION || "unknown", commit, commitShort: commit ? commit.slice(0, 7) : null, builtAt };
}
