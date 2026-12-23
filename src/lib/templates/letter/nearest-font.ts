import type { FontKey } from "./document-fonts";
import { fontKeyOf } from "./font-key-of";

// Fonts that Word files often name and we have not, by what they look like. Everything else is taken for a plain one, as Arial is.
const LIKE: readonly [RegExp, FontKey][] = [
  [/cambria/, "cambria"],
  [/calibri|aptos|candara|corbel|open sans|lato/, "calibri"],
  [/georgia|constantia|charter/, "georgia"],
  [/times|garamond|palatino|book antiqua|bookman|century|baskerville|serif|roman|song|simsun|mincho|batang/, "times"],
];

// The font of the list for any font name: the font itself, or the one most like it.
export function nearestFont(name: string): FontKey {
  const plain = name.toLowerCase().replace(/sans[ -]?serif/, "sans");
  return fontKeyOf(name) ?? LIKE.find(([like]) => like.test(plain))?.[1] ?? "arial";
}
