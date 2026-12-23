import type { Element } from "domhandler";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

// Says in the report that the colour behind some text or a cell (w:shd) is gone. White is no colour.
export function noteShading(cx: Converter, shading: Element | undefined): void {
  if (shading && !["auto", "ffffff", ""].includes((shading.attribs["w:fill"] ?? "").toLowerCase())) addNote(cx, "changed", "shading", "The colour behind this text is gone.");
}
