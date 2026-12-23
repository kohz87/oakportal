import type { LineHeight } from "@/lib/templates/block-look/block-look-types";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import { DOCUMENT_FONTS, type FontKey } from "@/lib/templates/letter/document-fonts";
import type { WordSpacing } from "./word-spacing";

// The height of a line of Word as ours. Word counts a line from the font's own height, or in points; a page counts it from the size of the text. "At least" does something only
// where it is more than the text needs.
export function wordLineHeight({ line, rule }: Pick<WordSpacing, "line" | "rule">, font: FontKey, pt: number): LineHeight {
  const single = DOCUMENT_FONTS[font].line;
  const points = roundPoints(line / 20);
  if (rule === "exact" && points > 0) return { kind: "exact", value: points };
  if (rule === "atLeast") return points > single * pt ? { kind: "least", value: points } : { kind: "times", value: single };
  return { kind: "times", value: Math.round((line / 240) * single * 100) / 100 };
}
