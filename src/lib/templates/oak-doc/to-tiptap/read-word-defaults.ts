import type { Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { FONT_LOOK, SIZE_LOOK } from "./letter-look";
import { runMarks } from "./run-marks";
import { WORD_SPACING, wordSpacing, type WordSpacing } from "./word-spacing";

// What text has before any style of its own: the file's defaults (Times New Roman 10 when it names none, as in Word). plain is the style of a paragraph that names none.
// theme holds the names of the file's two theme fonts. kernsFrom: the size in points from which letters are drawn together, null for never.
export type WordDefaults = { look: ReadonlySet<string>; spacing: WordSpacing; plain: string; theme: { major: string; minor: string }; kernsFrom: number | null };

// Reads them from the styles and the theme of a Word file. Null without styles: nothing is known then, and the text takes the house's look.
export function readWordDefaults(styles: string | undefined, theme: string | undefined): WordDefaults | null {
  if (!styles) return null;
  const doc = parseWordXml(styles).doc;
  const defaults = findDescendants(doc, "w:docDefaults")[0];
  const inside = (holder: string, name: string): Element | undefined => childNamed(childNamed(defaults, holder), name);
  const themed = theme ? parseWordXml(theme).doc : null;
  const latin = (kind: string) => {
    const font = themed && findDescendants(themed, kind)[0];
    return (font && childNamed(font, "a:latin")?.attribs.typeface) || "Times New Roman";
  };
  const ordinary = findDescendants(doc, "w:style").find((style) => style.attribs["w:type"] === "paragraph" && ["1", "true", "on"].includes(style.attribs["w:default"] ?? ""));
  const kerns = Number((childNamed(childNamed(ordinary, "w:rPr"), "w:kern") ?? childNamed(inside("w:rPrDefault", "w:rPr"), "w:kern"))?.attribs["w:val"] ?? 0);
  return {
    look: runMarks(inside("w:rPrDefault", "w:rPr"), new Set([FONT_LOOK + "Times New Roman", SIZE_LOOK + "10"])),
    spacing: wordSpacing(inside("w:pPrDefault", "w:pPr"), WORD_SPACING),
    plain: ordinary?.attribs["w:styleId"] ?? "",
    theme: { major: latin("a:majorFont"), minor: latin("a:minorFont") },
    kernsFrom: kerns > 0 ? kerns / 2 : null,
  };
}
