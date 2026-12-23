import type { ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { roundPoints } from "@/lib/templates/block-look/round-points";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

const LIMITS = { before: [0, 400, "The space above it"], after: [0, 400, "The space under it"], left: [-100, 500, "How far it is moved in from the left"], right: [-100, 500, "How far it is moved in from the right"], first: [-300, 300, "The place of its first line"] } as const;

// A look within what Oakportal can store. What does not fit becomes the nearest and is reported, at place.
export function fitParagraphLook(cx: Converter, look: ParagraphLook, place: string): ParagraphLook {
  cx.place = place;
  const fitted = { ...look };
  const fit = (value: number, least: number, highest: number, what: string) => {
    const kept = Math.min(highest, Math.max(least, value));
    if (kept !== value) addNote(cx, "changed", "spacing-limit", what + " was " + value + " in Word. It is " + kept + " now, the nearest Oakportal has.");
    return kept;
  };
  for (const [name, [least, highest, what]] of Object.entries(LIMITS)) {
    const value = fitted[name as keyof typeof LIMITS];
    if (value !== undefined) fitted[name as keyof typeof LIMITS] = roundPoints(fit(value, least, highest, what + ", in points,"));
  }
  if (fitted.line) {
    const { kind, value } = fitted.line;
    fitted.line = { kind, value: fit(value, 0.5, kind === "times" ? 8 : 200, kind === "times" ? "The height of a line, in times the size of the text," : "The height of a line, in points,") };
  }
  return fitted;
}
