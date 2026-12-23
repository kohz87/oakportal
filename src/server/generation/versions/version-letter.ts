import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { PageLetter } from "@/lib/templates/letter/page-letter";
import { pageFontOf } from "@/lib/templates/page-font-of";

// The font and spacing of one version of a document, or null for the default: read from its page, or from its text when it is a live one, which
// keeps no page.
export function versionLetter(version: { content: string | null; contentJson: unknown }): PageLetter | null {
  if (version.content === null) return pageLetterOf(version.contentJson);
  const font = pageFontOf(version.content);
  return typeof font === "string" ? null : font;
}
