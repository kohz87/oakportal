import { dropDoubledStop } from "@/lib/templates/drop-doubled-stop";
import { isoFromText } from "@/lib/templates/oak-doc/iso-from-text";
import { printControlValue } from "@/lib/templates/oak-doc/print-control-value";
import type { FieldLook } from "./field-look-types";

// A value as its field prints it: in the date pattern and the letters the field asks for, by the code that fills a Word template. A pattern does nothing to a value that is no
// date. following is the text after the field: a value ending in "." gives it up to a sentence's own full stop.
export function printFieldLook(value: string, look: FieldLook | null, following = ""): string {
  const iso = look?.date ? isoFromText(value) : null;
  return printControlValue(iso ? value : dropDoubledStop(value, following), { textCase: look?.letterCase ?? null, dateFormat: look?.date ?? null }, iso ?? undefined);
}
