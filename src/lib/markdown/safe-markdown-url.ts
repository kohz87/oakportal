// The only link targets an answer may open: http, https and mailto. Everything else (javascript:, data:, vbscript:,
// relative, protocol-relative and slashless "https:foo" addresses) is refused, so the caller shows it as text. The scheme
// is checked on the raw text and again by the URL parser, because browsers drop tabs and newlines inside a scheme
// ("java<TAB>script:"). "https:" must be followed by "//": without it the browser reads the rest as a path on the current
// site, so a "link" to another host would open a page of this app with the person's session.
export function safeMarkdownUrl(raw: string): string | null {
  const url = raw.trim();
  if (!/^(https?:\/\/|mailto:)/i.test(url)) return null;
  for (let i = 0; i < url.length; i++) {
    if (url.charCodeAt(i) <= 32 || url.charCodeAt(i) === 127) return null;
  }
  try {
    const parsed = new URL(url);
    // The parsed form is what is returned, never the typed text, so what the browser opens is what was checked.
    return parsed.protocol === "http:" || parsed.protocol === "https:" || parsed.protocol === "mailto:" ? parsed.href : null;
  } catch {
    return null;
  }
}
