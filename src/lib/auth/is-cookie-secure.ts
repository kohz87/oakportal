export function isCookieSecure(): boolean {
  const flag = process.env.COOKIE_SECURE;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return (process.env.APP_URL ?? "").startsWith("https://");
}
