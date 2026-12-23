import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { Converter, WordFormat } from "./convert-types";

// The space, in points, above and under a Word paragraph between the paragraphs last and next: none beside one of its own style when it asks for that.
export function spaceBeside(cx: Pick<Converter, "addsSpaces">, format: WordFormat, last: WordFormat | undefined, next: WordFormat | undefined): { above: number; below: number } {
  const apart = (own: WordFormat, other: WordFormat | undefined) => !(own.spacing.contextual && other && other.style === own.style);
  const own = apart(format, last) ? format.spacing.before : 0;
  // A page puts the larger of two spaces between two paragraphs, as newer files do. For an older one, which adds them, the second has both.
  const more = cx.addsSpaces && last && own > 0 && apart(last, format) ? last.spacing.after : 0;
  return { above: roundPoints((own + more) / 20), below: roundPoints((apart(format, next) ? format.spacing.after : 0) / 20) };
}
