import { plainLooks } from "./plain-looks";
import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { isWordOn } from "./is-word-on";
import { joinLooks } from "./join-looks";
import { FONT_LOOK, INK_LOOK, SIZE_LOOK } from "./letter-look";

const MARKS = { "w:b": "bold", "w:i": "italic", "w:u": "underline", "w:strike": "strike", "w:caps": "caps", "w:smallCaps": "smallcaps", "w:vanish": "vanish" };

// The marks a run has: those of its style, then what its own properties switch on or off, with its font, size and colour (letter-look.ts). "caps", "smallcaps" and
// "vanish" (hidden text) are not marks of the editor; the caller deals with them, and so it does with the looks nobody can keep (plain-looks.ts).
export function runMarks(properties: Element | undefined, inherited: ReadonlySet<string>): Set<string> {
  const marks = new Set(inherited);
  for (const [name, mark] of Object.entries(MARKS)) {
    const property = childNamed(properties, name);
    if (!property) continue;
    if (isWordOn(property)) marks.add(mark);
    else marks.delete(mark);
  }
  for (const [look, said] of Object.entries(plainLooks(properties))) {
    if (said === true) marks.add(look);
    else if (said === false) marks.delete(look);
  }
  const fonts = childNamed(properties, "w:rFonts")?.attribs ?? {};
  const theme = fonts["w:asciiTheme"] ?? fonts["w:hAnsiTheme"];
  // A theme font wins over a name beside it, as in Word.
  const font = theme ? (theme.startsWith("major") ? "+major" : "+minor") : (fonts["w:ascii"] ?? fonts["w:hAnsi"]);
  const halves = Number(childNamed(properties, "w:sz")?.attribs["w:val"]);
  const ink = childNamed(properties, "w:color")?.attribs["w:val"];
  return joinLooks(marks, new Set([...(font ? [FONT_LOOK + font] : []), ...(halves > 0 ? [SIZE_LOOK + halves / 2] : []), ...(ink ? [INK_LOOK + "#" + ink.toUpperCase()] : [])]));
}
