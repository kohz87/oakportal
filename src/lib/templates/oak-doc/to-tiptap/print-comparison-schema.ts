import { z } from "zod";

// The kinds of thing a printed line can be in, and in which way it can differ from the Word print.
export const LINE_PLACES = ["heading", "resolution", "list", "table row", "signature block", "tabbed", "plain"] as const;
export const LINE_CHANGES = ["other page", "broke elsewhere", "moved down", "moved sideways", "looks different"] as const;
// The kinds of drawn line, and in which way one can differ from the Word print. beside words: in a line of words but under none of them, such as the line of a tab.
export const STROKE_KINDS = ["table edge", "under words", "beside words", "line of a paragraph"] as const;
export const STROKE_CHANGES = ["missing", "extra", "longer", "shorter", "thicker", "thinner", "moved"] as const;

// The two prints of one set of made-up answers. shiftMm: the furthest any letter that is on the same page of both has moved. differ: how many lines of text do not stand or look as in Word.
// drawn: how many drawn lines are in one print only, or stand elsewhere, and strokes which kinds of them differ in which way. where: how many lines of each kind differ in which way. starts: at which kinds of line the text began to stand higher or
// lower than before, how often, and by how much at most.
const printCaseSchema = z.object({
  answers: z.enum(["everything filled", "nothing optional filled", "details left out", "one person", "three people", "conditional text"]),
  wordPages: z.int(),
  madePages: z.int(),
  lines: z.int(),
  shiftMm: z.number(),
  differ: z.int(),
  drawn: z.int(),
  strokes: z.array(z.object({ kind: z.enum(STROKE_KINDS), how: z.enum(STROKE_CHANGES), count: z.int() })).optional(),
  where: z.array(z.object({ kind: z.enum(LINE_PLACES), how: z.enum(LINE_CHANGES), count: z.int() })),
  starts: z.array(z.object({ kind: z.enum(LINE_PLACES), count: z.int(), mm: z.number() })),
});

// How the print of a converted template compares with that of its Word template, or why nobody knows. Counts, lengths and fixed words only. unprinted: how many sections that depend on a condition printed in none of the cases.
// oneRefused: whether a detail nobody knows of a person makes only one of the two refuse the document, for a condition that asks for it, or for another one.
// comparison: which version of the comparison found it (comparison-version.ts); a result from before that was kept has none.
export const printComparisonSchema = z.union([
  z.object({ cases: z.array(printCaseSchema).min(1), unprinted: z.int().optional(), oneRefused: z.boolean().optional(), comparison: z.int().optional() }),
  z.object({ problem: z.enum(["NO_LIBREOFFICE", "NO_CHROME", "NOT_PRINTED", "NOT_READ"]) }),
]);

export type LinePlace = (typeof LINE_PLACES)[number];
export type LineChange = (typeof LINE_CHANGES)[number];
export type StrokeKind = (typeof STROKE_KINDS)[number];
export type StrokeChange = (typeof STROKE_CHANGES)[number];
export type PrintCase = z.infer<typeof printCaseSchema>;
export type PrintResult = z.infer<typeof printComparisonSchema>;
