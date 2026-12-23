import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { isWordOn } from "./is-word-on";
import { noteShading } from "./note-shading";

const DARK = /^(?:auto|0[0-9a-f]0[0-9a-f]0[0-9a-f]|1a1a1a)$/i;

// Says in the report that words in colour, or on a marked or shaded ground, print plainly.
export function noteRunColour(cx: Converter, properties: Element | undefined): void {
  if (!DARK.test(childNamed(properties, "w:color")?.attribs["w:val"] ?? "auto")) addNote(cx, "changed", "text-colour", "Coloured text prints in black.");
  if (isWordOn(childNamed(properties, "w:highlight"))) addNote(cx, "changed", "shading", "The colour behind this text is gone.");
  noteShading(cx, childNamed(properties, "w:shd"));
}
