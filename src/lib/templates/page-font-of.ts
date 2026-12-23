import { fontKeyOf } from "./letter/font-key-of";
import { ownPageLetter } from "./letter/own-page-letter";
import { pageLetterSchema } from "./letter/page-letter";
import { KERNING_OFF, type PageFont } from "./template-page-css";

// The font and spacing a printable page was made with, read from its own styles. Text that only talks about a font changes nothing.
export function pageFontOf(html: string): PageFont {
  const beforeStylesEnd = html.slice(0, html.indexOf("</style>") + 1);
  const css = /<style>([^<]*)/.exec(beforeStylesEnd)?.[1] ?? "";
  const body = /body\{margin:0;font:([\d.]+)pt\/([\d.]+) ([^;}]+)/.exec(css);
  const after = /[}]p\{margin:0 0 ([\d.]+)pt\}/.exec(css);
  // The pages of before name Georgia itself; every page made since starts with the bundled font of its own.
  const letter = body && !body[3]!.startsWith("Georgia") ? pageLetterSchema.safeParse({ font: fontKeyOf(body[3]!), sizePt: Number(body[1]), lineHeight: Number(body[2]), afterPt: Number(after?.[1]), ...(css.slice(0, css.indexOf("}")).includes(KERNING_OFF) ? { kerning: false } : {}) }).data : undefined;
  if (letter) return ownPageLetter(letter) ?? "gelasio";
  return /\bGelasio\b/.test(css) ? "gelasio" : "georgia";
}
