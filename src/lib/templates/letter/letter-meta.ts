import type { LetterRule } from "./letter-rule";

// The mark of letter-rule.ts for a printable page, which has no editor JSON: a line in its head. As in stamp-letter.ts, only where it makes a difference.
export function letterMeta(bodyHtml: string, rule: LetterRule): string {
  const styles = [...bodyHtml.matchAll(/<[a-z][^<>]* style="([^"<>]*)"/g)].map(([, style]) => style!);
  const isNeeded = styles.some((style) => (rule === "now" ? /font-(?:family|size):/ : /font-family:|font-size:\d+\.5pt/).test(style));
  return isNeeded ? '<meta name="oak-letter" content="' + rule + '">' : "";
}
