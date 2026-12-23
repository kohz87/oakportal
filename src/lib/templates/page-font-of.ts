import { fontKeyOf } from "./letter/font-key-of";
import { ownPageLetter } from "./letter/own-page-letter";
import { pageLetterSchema } from "./letter/page-letter";
import { JUSTIFY, KERNING_OFF, SPACES_KEPT, WORD_LINES, type PageFont } from "./template-page-css";

// The font and spacing a printable page was made with, read from its own styles. Text that only talks about a font changes nothing.
export function pageFontOf(html: string): PageFont {
  const beforeStylesEnd = html.slice(0, html.indexOf("</style>") + 1);
  const css = /<style>([^<]*)/.exec(beforeStylesEnd)?.[1] ?? "";
  const body = /body\{margin:0;font:([\d.]+)pt\/([\d.]+) ([^;}]+)/.exec(css);
  const after = /[}]p\{margin:0 0 ([\d.]+)pt\}/.exec(css);
  // The pages of before name Georgia itself; every page made since starts with the bundled font of its own.
  const first = css.slice(0, css.indexOf("}"));
  const justify = first.split(JUSTIFY)[1]?.split(";")[0];
  const letter = body && !body[3]!.startsWith("Georgia") ? pageLetterSchema.safeParse({ font: fontKeyOf(body[3]!), sizePt: Number(body[1]), lineHeight: Number(body[2]), afterPt: Number(after?.[1]), ...(first.includes(KERNING_OFF) ? { kerning: false } : {}), ...(justify ? { justify } : {}), ...(css.includes(SPACES_KEPT) ? { spaces: "kept" } : {}), ...(first.includes(WORD_LINES) ? { lines: "word" } : {}) }).data : undefined;
  if (letter) return ownPageLetter(letter) ?? "gelasio";
  return /\bGelasio\b/.test(css) ? "gelasio" : "georgia";
}
