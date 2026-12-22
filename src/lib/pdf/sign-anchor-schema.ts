import { z } from "zod";
import { signMarkSchema } from "@/lib/templates/signatures/sign-mark";

const share = z.number().min(0).max(1);

// Where a line of a signature block stands in a PDF: its page, from 1, and its box as shares of that page, from the top left corner, as
// signature boxes are stored.
export const signAnchorSchema = signMarkSchema.extend({ page: z.int().min(1), x: share, y: share, width: share, height: share });

// What a document keeps about its signature blocks. pdfFileId is the file the boxes were read from: they say nothing about any other file.
export const signAnchorsSchema = z.strictObject({ pdfFileId: z.string().min(1), anchors: z.array(signAnchorSchema) });

export type SignAnchor = z.infer<typeof signAnchorSchema>;
export type SignAnchors = z.infer<typeof signAnchorsSchema>;
