import sanitizeHtml from "sanitize-html";

// A question label as plain text: every tag goes (and the text inside script or style), entities are decoded once, runs of
// spaces collapse, and an empty result gives the fallback. For lines of text only, never for HTML.
export function plainLabel(label: string | null, fallback = "Untitled question"): string {
  const stripped = sanitizeHtml(label ?? "", { allowedTags: [], allowedAttributes: {} });
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  const decoded = stripped.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match: string, name: string) => {
    if (name.startsWith("#")) {
      const code = name[1]?.toLowerCase() === "x" ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10);
      return Number.isFinite(code) && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return named[name.toLowerCase()] ?? match;
  });
  const text = decoded.replace(/\s+/g, " ").trim();
  return text === "" ? fallback : text;
}
