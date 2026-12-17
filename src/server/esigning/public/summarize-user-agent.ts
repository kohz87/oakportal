// A browser string in words for the certificate's Device column: "Google Chrome on Windows (Desktop)". Ported from Oakcloud's
// summarizeEsigningUserAgent; the order of the checks matters (Edge and Opera also say "chrome/", Chrome also says "safari/").
export function summarizeUserAgent(userAgent: string | null | undefined): string | null {
  if (!userAgent) return null;
  const s = userAgent.toLowerCase();
  const has = (...parts: string[]) => parts.some((part) => s.includes(part));
  const browser = has("edg/", "edgios/", "edga/")
    ? "Microsoft Edge"
    : has("opr/", "opera/")
      ? "Opera"
      : has("crios/", "chrome/")
        ? "Google Chrome"
        : has("fxios/", "firefox/")
          ? "Mozilla Firefox"
          : has("safari/")
            ? "Safari"
            : "Unknown browser";
  const system = has("iphone", "ipad")
    ? "iOS"
    : has("android")
      ? "Android"
      : has("windows")
        ? "Windows"
        : has("mac os x", "macintosh")
          ? "macOS"
          : has("linux")
            ? "Linux"
            : "Unknown OS";
  const kind = has("ipad", "tablet") ? "Tablet" : has("mobile", "iphone", "android") ? "Mobile" : "Desktop";
  return browser + " on " + system + " (" + kind + ")";
}
