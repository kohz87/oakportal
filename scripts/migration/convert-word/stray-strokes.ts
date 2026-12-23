import type { PrintCase, StrokeChange } from "../../../src/lib/templates/oak-doc/to-tiptap/print-comparison-schema";
import { joinStrokes, type Stroke } from "./join-strokes";
import type { PdfLines } from "./read-pdf-lines";
import { strokeKind } from "./stroke-kind";

// How far, in points, a drawn line may stand from its place in the Word print, as a line of text may (compare-lines.ts), and how much thicker it may be.
const NEAR = (2 / 25.4) * 72;
// Half a point, and a hair for what two programs round.
const THICKER = 0.51;

// The lines and boxes drawn in one of two prints that have no like in the other. drawn: how many, page by page. strokes: which kinds of them differ in which way; one that is in both but not the same is told once.
export function strayStrokes(word: PdfLines, made: PdfLines): Required<Pick<PrintCase, "drawn" | "strokes">> {
  let drawn = 0;
  const strokes = new Map<string, Required<PrintCase>["strokes"][number]>();
  const near = (a: number, b: number) => Math.abs(a - b) <= NEAR;
  const isLike = (a: Stroke, b: Stroke) => a.lies === b.lies && near(a.at, b.at) && near(a.from, b.from) && near(a.to, b.to) && Math.abs(a.thick - b.thick) <= THICKER;
  for (let page = 0; page < Math.max(word.drawn.length, made.drawn.length); page++) {
    const [one, other] = [joinStrokes(word.drawn[page] ?? []), joinStrokes(made.drawn[page] ?? [])];
    const alone = (some: readonly Stroke[], others: readonly Stroke[]) => some.filter((each) => !others.some((like) => isLike(each, like)));
    const [gone, extra] = [alone(one, other), alone(other, one)];
    drawn += Math.max(gone.length, extra.length);
    const linesOf = (print: PdfLines) => print.lines.filter((line) => line.page === page + 1);
    const tell = (stroke: Stroke, isMade: boolean, how: StrokeChange) => {
      const kind = strokeKind(stroke, isMade ? other : one, linesOf(isMade ? made : word));
      const key = kind + "|" + how;
      strokes.set(key, { kind, how, count: (strokes.get(key)?.count ?? 0) + 1 });
    };
    for (const stroke of gone) {
      const at = extra.findIndex((like) => like.lies === stroke.lies && (near(like.at, stroke.at) ? like.from < stroke.to && like.to > stroke.from : near(like.from, stroke.from) && near(like.to, stroke.to)));
      const [like] = at < 0 ? [] : extra.splice(at, 1);
      if (!like) tell(stroke, false, "missing");
      else if (!near(like.at, stroke.at)) tell(stroke, false, "moved");
      else if (near(like.from, stroke.from) && near(like.to, stroke.to)) tell(stroke, false, like.thick > stroke.thick ? "thicker" : "thinner");
      else tell(stroke, false, like.to - like.from > stroke.to - stroke.from ? "longer" : "shorter");
    }
    for (const stroke of extra) tell(stroke, true, "extra");
  }
  return { drawn, strokes: [...strokes.values()] };
}
