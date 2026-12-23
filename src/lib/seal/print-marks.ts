import { z } from "zod";

// What a stored PDF was printed with that its document does not hold: a mark of the letterhead (letterheadMark), and one of each full ID number, by whose it is (idNumberMarks). Keyed
// marks, never the number.
export const printMarksSchema = z.strictObject({ letterhead: z.string().max(64), ids: z.record(z.string().max(100), z.string().max(64)) });

export type PrintMarks = z.infer<typeof printMarksSchema>;
