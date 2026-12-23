import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

const WHY = {
  stop: "goes to a stop that centres, right-aligns or fills the way to it with dots",
  struck: "is struck through",
  align: "stands in a line that is centred or set right",
  place: "is placed from the edge of the page",
} as const;

// Says that a tab of the Word file does not bring the words after it where Word does, and which kind of tab it is. detail: that kind in one or two fixed words, for the report that quotes nothing.
export function noteTab(cx: Converter, why: keyof typeof WHY, detail: string = why): void {
  addNote(cx, "changed", "tab", "A tab here " + WHY[why] + ", which Oakportal has not, so what follows it does not line up as in Word.", undefined, detail);
}
