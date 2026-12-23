import { printComparisonSchema } from "./print-comparison-schema";
import { z } from "zod";

// What the converter found that is not simply the same in the new template. changed: it is there, but prints differently or needs a
// setting. missing: it did not carry over. code names the kind of thing (for counting without any wording), tag the Word control,
// detail a format code (never wording).
export const conversionNoteSchema = z.object({
  part: z.enum(["changed", "missing"]),
  code: z.string().max(60),
  what: z.string().max(600),
  place: z.string().max(300),
  tag: z.string().max(300).optional(),
  detail: z.string().max(60).optional(),
});

// A field of the Word file and the key it has now. list: the repeating section it is in.
export const convertedFieldSchema = z.object({ tag: z.string(), key: z.string(), list: z.string().nullable(), count: z.int() });

// The words of the two filled documents. ran is false when the Word file itself could not be filled (problem says why).
export const wordComparisonSchema = z.object({
  ran: z.boolean(),
  problem: z.string().nullable(),
  cases: z.int(),
  // Conditions not tried every way, because there were too many. A report from before this was counted has none.
  untested: z.int().default(0),
  same: z.boolean(),
  differences: z.array(z.object({ when: z.string(), word: z.string(), oakportal: z.string() })).max(50),
});

export const conversionReportSchema = z.object({
  fields: z.array(convertedFieldSchema),
  sections: z.int(),
  notes: z.array(conversionNoteSchema),
  words: wordComparisonSchema,
});

// What a converted template's first version keeps in its details.
export const conversionDetailsSchema = z.object({
  sourceTemplateId: z.string(),
  sourceName: z.string(),
  sourceVersion: z.int(),
  sourceSha256: z.string(),
  report: conversionReportSchema,
  // The converter that made it (converter-version.ts). A version from before this was kept has 1.
  converter: z.int().default(1),
  // How its print compared with the Word file's, when the script that made it was asked to (scripts/migration/convert-word). On screen nobody prints both.
  print: printComparisonSchema.optional(),
});

export type ConversionNote = z.infer<typeof conversionNoteSchema>;
export type ConvertedField = z.infer<typeof convertedFieldSchema>;
export type WordComparison = z.infer<typeof wordComparisonSchema>;
export type ConversionReport = z.infer<typeof conversionReportSchema>;
export type ConversionDetails = z.infer<typeof conversionDetailsSchema>;
