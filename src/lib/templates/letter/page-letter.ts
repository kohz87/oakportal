import { z } from "zod";
import { FONT_KEYS } from "./document-fonts";
import { isLetterSize } from "./is-letter-size";

// How the text of a whole template is set, kept on the top node of its editor JSON (attrs.page) and copied to the documents made from it.
// lineHeight is a multiple of the size, afterPt the space under each paragraph.
export const pageLetterSchema = z.strictObject({
  font: z.enum(FONT_KEYS),
  sizePt: z.number().refine(isLetterSize),
  lineHeight: z.number().min(0.8).max(3),
  afterPt: z.number().min(0).max(36),
  // false: letters are set side by side as they are, as Word does, and not drawn together ("To", "AV"). Only a template made from a Word file has it, so that its lines break at
  // the same words.
  kerning: z.literal(false).optional(),
  // Justified text is laid out as Word does it (lay-out-justified.ts): word for a file from before Word 2013, word2013 for one since. Only a template made from a Word file with such text has it.
  justify: z.enum(["word", "word2013"]).optional(),
  // Every space prints, also several in a row and those a line begins with, as in Word; a browser prints one. Only a template made from a Word file has it.
  spaces: z.literal("kept").optional(),
  // A word goes to the next line as early as in Word, to a twentieth of a point (html-to-pdf.ts). Only a template made from a Word file from before Word 2013 has it, and not one from before this was known.
  lines: z.literal("word").optional(),
});

export type PageLetter = z.infer<typeof pageLetterSchema>;

// What a template without one has.
export const DEFAULT_LETTER: PageLetter = { font: "georgia", sizePt: 11, lineHeight: 1.5, afterPt: 8 };
