// The upload comes from this site's own page. Browsers send Sec-Fetch-Site only to secure contexts (HTTPS or
// localhost), so on a plain-HTTP local-network address it is missing. Then the Origin header, which browsers send on
// every POST, must name this same host. Any Sec-Fetch-Site other than same-origin is refused.
export function isSameOriginRequest(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site !== null) return site === "same-origin";
  const origin = headers.get("origin");
  const host = headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
