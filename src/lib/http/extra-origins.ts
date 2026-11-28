import type { Env } from "./redirect-env";

// The extra addresses listed in APP_EXTRA_ORIGINS (comma separated full origins such as http://portal.example.com:8443), as
// lower-case host and scheme pairs. Entries that are not plain http(s) origins are skipped (validateEnv reports them at start-up).
export function extraOrigins(env: Env): { host: string; protocol: string }[] {
  const out: { host: string; protocol: string }[] = [];
  for (const raw of (env.APP_EXTRA_ORIGINS ?? "").split(",")) {
    const text = raw.trim();
    if (!text) continue;
    try {
      const url = new URL(text);
      if ((url.protocol === "http:" || url.protocol === "https:") && (url.pathname === "/" || url.pathname === "")) out.push({ host: url.host.toLowerCase(), protocol: url.protocol });
    } catch {
      // not a URL: skipped
    }
  }
  return out;
}
