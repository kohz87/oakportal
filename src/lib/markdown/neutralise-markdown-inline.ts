import { findMarkdownCodeEnd } from "./find-markdown-code-end";
import { matchMarkdownLink } from "./match-markdown-link";
import { safeMarkdownUrl } from "./safe-markdown-url";

const REFERENCE_IMAGE = /^!\[([^\]]*)\]\[[^\]]*\]/;

// One line outside a code fence: code spans stay as written, images become their alt text, links keep their text and lose
// an address that is not http, https or mailto, and "<" and ">" become entities so no tag can reach a viewer.
export function neutraliseMarkdownInline(line: string): string {
  let out = "";
  const failedFrom: Record<number, number> = {};
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!;
    if (c === "`") {
      let ticks = 0;
      while (line[i + ticks] === "`") ticks++;
      const close = findMarkdownCodeEnd(line, i + ticks, ticks, failedFrom);
      const end = close < 0 ? i + ticks : close + ticks;
      out += line.slice(i, end);
      i = end - 1;
    } else if (c === "!" && line[i + 1] === "[") {
      const link = matchMarkdownLink(line, i + 1);
      const reference = link ? null : REFERENCE_IMAGE.exec(line.slice(i));
      if (link) {
        out += neutraliseMarkdownInline(link.label);
        i = link.end - 1;
      } else if (reference) {
        out += neutraliseMarkdownInline(reference[1]!);
        i += reference[0].length - 1;
      } else out += c;
    } else if (c === "[") {
      const link = matchMarkdownLink(line, i);
      const href = link ? safeMarkdownUrl(link.url) : null;
      if (link) {
        out += href ? "[" + neutraliseMarkdownInline(link.label) + "](" + href + ")" : neutraliseMarkdownInline(link.label);
        i = link.end - 1;
      } else out += c;
    } else if (c === "<") out += "&lt;";
    else if (c === ">") out += "&gt;";
    else out += c;
  }
  return out;
}
