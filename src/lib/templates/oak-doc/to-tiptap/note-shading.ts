import type { Element } from "domhandler";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { isShaded } from "./is-shaded";

// Says in the report that the colour behind some text or a cell (w:shd) is gone.
export function noteShading(cx: Converter, shading: Element | undefined): void {
  if (shading && isShaded(shading)) addNote(cx, "changed", "shading", "The colour behind this text is gone.");
}
