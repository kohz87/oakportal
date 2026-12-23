import type { LineChange, LinePlace, PrintCase } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { countStrayStrokes } from "./count-stray-strokes";
import { pairLines } from "./pair-lines";
import { BULLET_LETTER } from "./pdf-letters";
import type { PdfLine, PdfLines } from "./read-pdf-lines";

// How far, in millimetres, a letter may stand from its place in the Word print and still count as the same: about half a line of 10 pt. LibreOffice and Chrome share the
// space of a tall line out in ways of their own, which alone moves a line by up to 1.5 mm.
export const SHIFT_TOLERANCE_MM = 2;
// From here on a line that stands higher or lower than the one before it did is told as the start of a shift.
const START_MM = 0.25;

// Compares two prints: pairs the lines with the same words, in order, and measures how far each letter has moved, how it looks, and what is drawn. kindOf says what kind of thing a line is in.
export function compareLines(word: PdfLines, made: PdfLines, kindOf: (line: PdfLine) => LinePlace = () => "plain"): Omit<PrintCase, "answers"> {
  const round = (mm: number) => Math.round(mm * 10) / 10;
  // The same words are the same line, whichever sign the two programs draw for a bullet.
  const lettersOf = (line: PdfLine) => (line.letters[0]?.char === BULLET_LETTER ? line.letters.slice(1) : line.letters);
  const wordsOf = (line: PdfLine) => lettersOf(line).map((letter) => letter.char).join("");
  const where = new Map<string, PrintCase["where"][number]>();
  const starts = new Map<LinePlace, PrintCase["starts"][number]>();
  const pairs = pairLines(word.lines.map(wordsOf), made.lines.map(wordsOf));
  const differing = new Set<number>();
  let [paired, shiftMm, before, page] = [0, 0, 0, 0];
  pairs.forEach(([i, j], index) => {
    const line = i === null ? made.lines[j!]! : word.lines[i]!;
    const tell = (how: LineChange) => {
      const key = kindOf(line) + "|" + how;
      where.set(key, { kind: kindOf(line), how, count: (where.get(key)?.count ?? 0) + 1 });
      differing.add(index);
    };
    if (i === null || j === null) return tell("broke elsewhere");
    paired++;
    const other = made.lines[j]!;
    if (line.page !== other.page) return tell("other page");
    const [one, two] = [lettersOf(line), lettersOf(other)];
    // The bullet too, when both have one; a line with one that is without it in the other looks different.
    const bullets = [line, other].filter((each) => lettersOf(each) !== each.letters);
    const at = bullets.length === 2 ? [[line.letters[0]!, other.letters[0]!] as const] : [];
    const letters = [...at, ...one.map((letter, k) => [letter, two[k]!] as const)];
    const down = letters.map(([a, b]) => b.y - a.y);
    const across = Math.max(0, ...letters.map(([a, b]) => Math.abs(b.x - a.x)));
    const furthest = Math.max(0, ...down.map(Math.abs));
    shiftMm = Math.max(shiftMm, across, furthest);
    if (furthest > SHIFT_TOLERANCE_MM) tell("moved down");
    if (across > SHIFT_TOLERANCE_MM) tell("moved sideways");
    if (bullets.length === 1 || letters.some(([a, b]) => a.look !== b.look)) tell("looks different");
    const now = down.find((each) => Math.abs(each) === furthest) ?? 0;
    const step = Math.abs(now - (page === line.page ? before : 0));
    if (step >= START_MM) starts.set(kindOf(line), { kind: kindOf(line), count: (starts.get(kindOf(line))?.count ?? 0) + 1, mm: Math.max(starts.get(kindOf(line))?.mm ?? 0, round(step)) });
    [before, page] = [now, line.page];
  });
  // Lines that broke at another word are counted once: as many as the longer of the two prints has.
  const alone = (side: 0 | 1) => pairs.filter((pair) => pair[side === 0 ? 1 : 0] === null).length;
  const moved = [...differing].filter((index) => pairs[index]!.every((each) => each !== null)).length;
  return {
    wordPages: word.pages,
    madePages: made.pages,
    lines: paired + Math.max(alone(0), alone(1)),
    shiftMm: round(shiftMm),
    differ: moved + Math.max(alone(0), alone(1)),
    drawn: countStrayStrokes(word.drawn, made.drawn),
    where: [...where.values()],
    starts: [...starts.values()],
  };
}
