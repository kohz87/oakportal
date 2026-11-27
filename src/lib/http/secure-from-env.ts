// Whether the deployment is served over HTTPS, from the environment. COOKIE_SECURE=true or false decides on its own; when it
// is empty, an APP_URL that starts with https:// means secure. Session cookies and the HSTS header both follow this one rule.
// No imports: next.config.ts loads this file at build time.
export function secureFromEnv(env: Record<string, string | undefined>): boolean {
  const flag = env.COOKIE_SECURE;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return (env.APP_URL ?? "").startsWith("https://");
}
