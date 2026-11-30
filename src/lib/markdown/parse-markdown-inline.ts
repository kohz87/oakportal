import { findMarkdownCodeEnd } from "./find-markdown-code-end";
import { findMarkdownEmphasisEnd } from "./find-markdown-emphasis-end";
import { matchMarkdownLink } from "./match-markdown-link";
import { safeMarkdownUrl } from "./safe-markdown-url";
import type { MdInline } from "./markdown-types";

const ESCAPABLE = "\\`*_[]()#+-.!|~>{}<";
// Formatting nested deeper than this is shown as typed, so the work per character stays bounded.
const MAX_DEPTH = 4;

// Turns one run of text into inline nodes: **bold**, __bold__, *italic*, _italic_, `code`, [text](url) and line breaks.
// Raw HTML and every other character stay text (React escapes them). Written as one left-to-right pass; the helpers
// remember failed searches, so a pathological string such as 4000 "*" or "[" cannot make it quadratic.
export function parseMarkdownInline(s: string, depth = 0, inLink = false): MdInline[] {
  const out: MdInline[] = [];
  const emphasisMiss: Record<string, number> = {};
  const codeMiss: Record<number, number> = {};
  // No "](" at or after an opener means no link can start there, so a run of "[" is not scanned once per bracket.
  const lastLinkMark = s.lastIndexOf("](");
  let buf = "";
  const flush = () => {
    if (buf) out.push({ type: "text", text: buf });
    buf = "";
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\" && i + 1 < s.length && ESCAPABLE.includes(s[i + 1])) {
      buf += s[i + 1];
      i += 2;
    } else if (c === "\n") {
      let end = buf.length;
      while (end > 0 && buf[end - 1] === " ") end--;
      buf = buf.slice(0, end);
      flush();
      out.push({ type: "br" });
      i++;
    } else if (c === "`") {
      let ticks = 0;
      while (s[i + ticks] === "`") ticks++;
      const close = findMarkdownCodeEnd(s, i + ticks, ticks, codeMiss);
      if (close < 0) {
        buf += s.slice(i, i + ticks);
        i += ticks;
      } else {
        flush();
        out.push({ type: "code", text: s.slice(i + ticks, close).trim() });
        i = close + ticks;
      }
    } else if ((c === "*" || c === "_") && depth < MAX_DEPTH) {
      const delim = s[i + 1] === c ? c + c : c;
      const next = s[i + delim.length];
      // "_" opens only at a word edge, so snake_case and 2 * 3 * 4 stay as typed.
      const opens = next !== undefined && !/\s/.test(next) && (c === "*" || !/[A-Za-z0-9]/.test(s[i - 1] ?? ""));
      const close = opens ? findMarkdownEmphasisEnd(s, i + delim.length, delim, emphasisMiss) : -1;
      if (close < 0) {
        buf += delim;
        i += delim.length;
      } else {
        flush();
        out.push({ type: delim.length === 2 ? "strong" : "em", children: parseMarkdownInline(s.slice(i + delim.length, close), depth + 1, inLink) });
        i = close + delim.length;
      }
    } else if (c === "[" && !inLink && depth < MAX_DEPTH) {
      const link = i < lastLinkMark ? matchMarkdownLink(s, i) : null;
      const href = link ? safeMarkdownUrl(link.url) : null;
      if (!link) {
        buf += c;
        i++;
      } else if (!href) {
        // A refused address (javascript:, data:, a relative path) is shown as typed, never as a link.
        buf += s.slice(i, link.end);
        i = link.end;
      } else {
        flush();
        out.push({ type: "link", href, children: parseMarkdownInline(link.label, depth + 1, true) });
        i = link.end;
      }
    } else {
      buf += c;
      i++;
    }
  }
  flush();
  return out;
}
