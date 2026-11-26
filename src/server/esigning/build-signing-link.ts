export function buildSigningLink(base: string, token: string): string {
  return base.replace(/\/+$/, "") + "/s/" + encodeURIComponent(token);
}
