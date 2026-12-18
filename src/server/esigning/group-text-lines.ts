import { maskIdNumbers } from "@/server/intake/extraction/mask-id-numbers";
import type { TextLine } from "./placement-types";

const ROW_TOLERANCE = 3; // points: items this close in y are one row
const TOUCHING_GAP = 1; // points: letters or digits this close are one word split in two, so no space goes between them
const COLUMN_GAP = 24; // points: a wider horizontal gap starts a new segment, so two columns stay apart

// Joins text items into lines for the model: one row per shared y, split into segments at wide gaps, top to bottom then left to right.
export function groupTextLines(items: { x: number; y: number; width: number; text: string }[]): TextLine[] {
  // A whole ID number is masked before joining, so a word touching it cannot hide it from the mask.
  const present = items.filter((item) => item.text.trim().length > 0).map((item) => ({ ...item, text: maskIdNumbers(item.text) }));
  const byY = [...present].sort((a, b) => a.y - b.y);
  const rows: (typeof present)[] = [];
  for (const item of byY) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0]!.y - item.y) <= ROW_TOLERANCE) row.push(item);
    else rows.push([item]);
  }
  const lines: TextLine[] = [];
  for (const row of rows) {
    const ordered = [...row].sort((a, b) => a.x - b.x);
    let segment: typeof present = [];
    const flush = () => {
      if (segment.length === 0) return;
      const text = segment
        .map((item, index) => {
          const before = segment[index - 1];
          if (!before) return item.text;
          const gap = item.x - (before.x + before.width);
          const splitWord = gap >= 0 && gap < TOUCHING_GAP && /[A-Za-z0-9]$/.test(before.text) && /^[A-Za-z0-9]/.test(item.text);
          return (splitWord ? "" : " ") + item.text;
        })
        .join("")
        .replace(/\s+/g, " ")
        .trim();
      lines.push({ x: segment[0]!.x, y: segment[0]!.y, text });
      segment = [];
    };
    for (const item of ordered) {
      const previous = segment[segment.length - 1];
      if (previous && item.x - (previous.x + previous.width) > COLUMN_GAP) flush();
      segment.push(item);
    }
    flush();
  }
  return lines.sort((a, b) => a.y - b.y || a.x - b.x);
}
