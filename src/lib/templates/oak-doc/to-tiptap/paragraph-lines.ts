import type { ParagraphLine, ParagraphLook } from "@/lib/templates/block-look/block-look-types";
import { addNote } from "./add-note";
import type { Converter, WordFormat } from "./convert-types";
import { drawnLine } from "./drawn-line";
import type { WordEdge } from "./read-word-edge";

// The lines over and under one paragraph, given those before and after it. Word draws neighbours with the same lines and the same place as one block: only its first line above and
// its last one under, unless the file asks for one between them too.
export function paragraphLines(cx: Converter, { spacing, place }: WordFormat, last: WordFormat | undefined, next: WordFormat | undefined): Pick<ParagraphLook, "over" | "under"> {
  cx.place = place;
  const key = (one: WordFormat | undefined) => one && JSON.stringify([one.spacing.over, one.spacing.under, one.spacing.between, one.spacing.beside, one.spacing.left, one.spacing.right]);
  const own = key({ spacing, place } as WordFormat);
  const drawn = (edge: WordEdge | null): ParagraphLine | undefined => {
    const line = drawnLine(cx, edge);
    return line && edge ? { ...line, gap: Math.min(31, Math.max(0, Math.round(edge.gap))) } : undefined;
  };
  const over = key(last) === own ? undefined : drawn(spacing.over);
  const under = key(next) === own ? drawn(spacing.between) : drawn(spacing.under);
  if (spacing.beside) addNote(cx, "changed", "line-look", "The line at the side of this text is gone.");
  return { ...(over ? { over } : {}), ...(under ? { under } : {}) };
}
