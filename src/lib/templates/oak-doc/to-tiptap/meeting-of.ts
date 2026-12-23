import type { Meeting } from "@/lib/templates/block-look/block-look-types";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import type { Converter, WordFormat } from "./convert-types";
import { neighbourKey } from "./neighbour-key";
import { paragraphLines } from "./paragraph-lines";
import { textNumber } from "./text-number";

// What a Word paragraph does where it meets another, for one whose neighbours only the printing tells (settle-meetings.ts).
export function meetingOf(cx: Converter, format: WordFormat): Meeting {
  const { spacing, known, style } = format;
  // A neighbour like itself leaves it only the line between the two.
  const { under: between } = paragraphLines(cx, format, undefined, format);
  const points = (twips: number) => Math.min(400, Math.max(0, roundPoints(twips / 20)));
  return {
    style: textNumber(style),
    ...(known && spacing.contextual ? { alike: true as const } : {}),
    lines: spacing.over || spacing.under || spacing.between ? textNumber(neighbourKey(format)) : 0,
    ...(between ? { between } : {}),
    ...(known && cx.addsSpaces ? { adds: { before: points(spacing.before), after: points(spacing.after) } } : {}),
  };
}
