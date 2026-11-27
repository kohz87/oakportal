import { allowedRedirectHosts } from "./allowed-redirect-hosts";
import type { Env } from "./redirect-env";

const HOST_PATTERN = /^[a-z0-9.-]+(:\d{1,5})?$|^\[[0-9a-f:]+\](:\d{1,5})?$/;

// The origin a redirect is built on: the request's host only when it is one of the allowed hosts (the APP_URL host, or the address
// the server binds to), otherwise APP_URL's origin. Null when neither exists (APP_URL unset and an unknown host).
export function trustedRedirectBase(requestHost: string | null, env: Env): string | null {
  const host = requestHost?.trim().toLowerCase() ?? "";
  const scheme = HOST_PATTERN.test(host) ? allowedRedirectHosts(env).get(host) : undefined;
  if (scheme) return scheme + "//" + host;
  try {
    return env.APP_URL ? new URL(env.APP_URL).origin : null;
  } catch {
    return null;
  }
}
