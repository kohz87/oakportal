// One SCORE_TRIGGER_ORIGINS entry as a normalised https origin (default port dropped, host lower-cased), or null when it is
// anything else: another scheme, a path, a query, a fragment or a user name. Strictness matters because a listed origin
// unlocks LAN addresses and an extra CA, so an entry that is only nearly an origin must not match.
export function parseScoreOrigin(text: string): string | null {
  const entry = text.trim();
  if (!entry || /[\s?#@]/.test(entry)) return null;
  try {
    const url = new URL(entry);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) return null;
    if (url.pathname !== "/" && url.pathname !== "") return null;
    // A name, an IPv4 address or a bracketed IPv6 address. No node:net here: validateEnv is also bundled for the edge.
    if (!/^([a-z0-9]([a-z0-9.-]*[a-z0-9])?|\[[0-9a-f:.]+\])$/i.test(url.hostname)) return null;
    return url.origin;
  } catch {
    return null;
  }
}
