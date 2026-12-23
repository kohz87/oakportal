import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { TEXT_COLOURS } from "@/lib/templates/letter/text-colours";
import { nearestFont } from "@/lib/templates/letter/nearest-font";
import { nearestLetterSize } from "@/lib/templates/letter/nearest-letter-size";
import type { TiptapMark } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import { lastLook } from "./last-look";
import { FONT_LOOK, INK_LOOK, SIZE_LOOK } from "./letter-look";

// The mark that gives words the font, size and colour they have in Word, or nothing when the file says none. A colour we have not is black (plain-looks.ts). A font or size we have not becomes
// the nearest one and is reported, once for the file.
export function letterMarks(cx: Converter, marks: ReadonlySet<string>): TiptapMark[] {
  const named = lastLook(marks, FONT_LOOK);
  const size = lastLook(marks, SIZE_LOOK);
  const ink = lastLook(marks, INK_LOOK);
  const color = ink !== null && TEXT_COLOURS.has(ink) ? { color: ink } : {};
  if (named === null && size === null && !("color" in color)) return [];
  const font = named === "+major" ? cx.defaults?.theme.major : named === "+minor" ? cx.defaults?.theme.minor : named;
  const key = font ? nearestFont(font) : null;
  const pt = size === null ? null : nearestLetterSize(Number(size));
  const note = (code: string, what: string) => {
    const { place } = cx;
    cx.place = "The font of the text";
    addNote(cx, "changed", code, what);
    cx.place = place;
  };
  // Fonts that differ from ours in name only are not worth a line.
  if (font && key && font.toLowerCase() !== DOCUMENT_FONTS[key].label.toLowerCase()) note("font", "Text in " + font.slice(0, 80) + " prints in " + DOCUMENT_FONTS[key].label + ", the nearest font Oakportal has.");
  if (pt !== null && pt !== Number(size)) note("font-size", "Text of " + size + " pt prints at " + pt + " pt.");
  return [{ type: "textStyle", attrs: { fontFamily: key, fontSize: pt === null ? null : pt + "pt", ...color } }];
}
