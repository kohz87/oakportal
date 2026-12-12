// Splits text into runs in visual order. Right-to-left segments have their runs reversed; Helvetica runs in them are reversed
// and mirrored, while Noto runs keep logical text (the shaper reorders them).
import type { NotoKey } from "./font-files";
import { splitRuns } from "./split-runs";
import type { RunFont } from "./types";
import { visualSegments } from "./visual-segments";

export interface VisualRun {
  font: RunFont;
  text: string;
  rtl: boolean;
}

const MIRROR: Record<string, string> = { "(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<", "«": "»", "»": "«" };

// Font runs for one line, left to right as they should be drawn.
export function layoutRuns(
  text: string,
  base: "auto" | "ltr",
  helvetica: Set<number>,
  prepared: Set<NotoKey>,
  missing?: Set<string>,
): VisualRun[] {
  const out: VisualRun[] = [];
  for (const segment of visualSegments(text.normalize("NFC"), base)) {
    const rtl = segment.level % 2 === 1;
    const runs = splitRuns(segment.text, helvetica, prepared, missing);
    if (rtl) runs.reverse();
    for (const run of runs) {
      const drawn = rtl && run.font === "helv" ? Array.from(run.text).reverse().map((ch) => MIRROR[ch] ?? ch).join("") : run.text;
      out.push({ font: run.font, text: drawn, rtl });
    }
  }
  return out;
}
