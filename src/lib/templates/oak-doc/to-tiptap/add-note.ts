import type { ConversionNote } from "./conversion-report-schema";
import type { Converter } from "./convert-types";
import { cutText } from "./cut-text";

// Writes one line of the report, at the place being read. The same thing at the same place is written once.
export function addNote(cx: Converter, part: ConversionNote["part"], code: string, what: string, tag?: string, detail?: string): void {
  if (cx.notes.some((one) => one.code === code && one.what === what && one.place === cx.place && one.tag === tag && one.detail === detail)) return;
  cx.notes.push({ part, code, what: cutText(what, 600), place: cutText(cx.place, 300), ...(tag ? { tag: cutText(tag, 300) } : {}), ...(detail ? { detail } : {}) });
}
