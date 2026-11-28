import { notoCovers } from "./noto-covers";
import { NOTO_ORDER, type NotoKey } from "./font-files";
import type { RunFont, TextRun } from "./types";

const MARK = /[\p{M}\u200C\u200D]/u;

// Splits text into runs by font: plain Latin-1/WinAnsi characters stay in Helvetica (the standard look), everything else
// goes to the first prepared Noto font that has the glyph. A character no font has becomes "?" in Helvetica and is
// added to missing. Combining marks stay with the font of the character before them.
export function splitRuns(text: string, helvetica: Set<number>, prepared: Set<NotoKey>, missing?: Set<string>): TextRun[] {
  const runs: TextRun[] = [];
  let prev: RunFont = "helv";
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    let font: RunFont | null = null;
    let out = ch;
    if (helvetica.has(cp)) font = "helv";
    else {
      if (prev !== "helv" && MARK.test(ch) && prepared.has(prev) && notoCovers(prev, cp)) font = prev;
      for (const key of NOTO_ORDER) {
        if (font) break;
        if (prepared.has(key) && notoCovers(key, cp)) font = key;
      }
    }
    if (!font) {
      font = "helv";
      out = "?";
      missing?.add(ch);
    }
    const last = runs[runs.length - 1];
    if (last && last.font === font) last.text += out;
    else runs.push({ font, text: out });
    prev = font;
  }
  return runs;
}
