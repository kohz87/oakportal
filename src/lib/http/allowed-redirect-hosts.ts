import type { Env } from "./redirect-env";

const WILDCARD_BINDS = new Set(["", "0.0.0.0", "::"]);

// The hosts a redirect may keep, each with the scheme to use for it: the APP_URL host (with APP_URL's scheme) and the address
// the server itself binds to (plain http, because this process speaks http), e.g. the LAN IP 10.1.1.199 with PORT. A wildcard
// bind (0.0.0.0, ::) names no single address, so it adds nothing.
export function allowedRedirectHosts(env: Env): Map<string, string> {
  const allowed = new Map<string, string>();
  try {
    if (env.APP_URL) {
      const app = new URL(env.APP_URL);
      allowed.set(app.host.toLowerCase(), app.protocol);
    }
  } catch {
    // An unusable APP_URL trusts nothing (validateEnv reports it at start-up).
  }
  const bind = (env.BIND_HOST ?? "").trim();
  if (!WILDCARD_BINDS.has(bind)) {
    const host = (bind.includes(":") && !bind.startsWith("[") ? "[" + bind + "]" : bind) + ":" + (env.PORT || "3100");
    if (!allowed.has(host.toLowerCase())) allowed.set(host.toLowerCase(), "http:");
  }
  return allowed;
}
