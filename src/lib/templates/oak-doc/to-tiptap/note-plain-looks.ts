import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import type { PlainLook } from "./plain-looks";

// The note of each: its code and what it says.
export const PLAIN_LOOK_NOTES: Readonly<Record<PlainLook, readonly [string, string]>> = {
  colour: ["text-colour", "Coloured text prints in black."],
  shade: ["shading", "The colour behind this text is gone."],
  marked: ["shading", "The colour behind this text is gone."],
  "underline-kind": ["underline-look", "A double, dotted, thick or other special underline prints as one thin line."],
  "letter-room": ["letter-room", "Letters set closer, further apart, wider, narrower or higher than usual print as usual."],
  "double-strike": ["text-effect", "Text struck through twice prints without the lines."],
  raised: ["raised-text", "Raised or lowered text prints on the line."],
  effect: ["text-effect", "Outlined, shadowed, raised or sunken letters print plainly."],
};
// These are seen on a space too.
const SEEN_ON_SPACE: readonly PlainLook[] = ["shade", "marked", "underline-kind"];

// Says in the report which looks of these words, or of a field, Oakportal does not have, wherever in the file they come from. marks: those of the run (run-marks.ts).
export function notePlainLooks(cx: Converter, marks: ReadonlySet<string>, text: string): void {
  for (const [look, [code, what]] of Object.entries(PLAIN_LOOK_NOTES) as [PlainLook, readonly [string, string]][]) {
    if (!marks.has(look) || (look === "underline-kind" && !marks.has("underline"))) continue;
    if (text.trim() !== "" || (text !== "" && SEEN_ON_SPACE.includes(look))) addNote(cx, "changed", code, what);
  }
}
