import { isLoopbackBind } from "./is-loopback-bind";
import type { Env } from "./redirect-env";

const WILDCARD_BINDS = new Set(["", "0.0.0.0", "::"]);

// The hosts a redirect may keep, each with the scheme to use for it: the APP_URL host (with APP_URL's scheme) and the address
// the server itself binds to (plain http, because this process speaks http), e.g. the LAN IP 10.1.1.199 with PORT. A wildcard
// bind (0.0.0.0, ::) names no single address, so it adds nothing. A loopback bind (127.0.0.1, localhost, ::1) is what a reverse
// proxy talks to, not an address a visitor can use: once APP_URL is set it adds nothing, so a proxy that passes the upstream
// Host never sends a visitor to 127.0.0.1. Without APP_URL (local development) it still counts.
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
  const skipLoopback = isLoopbackBind(bind) && allowed.size > 0;
  if (!WILDCARD_BINDS.has(bind) && !skipLoopback) {
    const host = (bind.includes(":") && !bind.startsWith("[") ? "[" + bind + "]" : bind) + ":" + (env.PORT || "3100");
    if (!allowed.has(host.toLowerCase())) allowed.set(host.toLowerCase(), "http:");
  }
  return allowed;
}
