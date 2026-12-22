import { z } from "zod";
import { signAnchorSchema } from "@/lib/pdf/sign-anchor-schema";

// GeneratedDocumentVersion.summary: what a restore must put back that has no column of its own. Holds the values printed in the document, as
// placeholderData does (ID numbers in it are masked), and the name printed under each signature block.
export const documentVersionSummarySchema = z.object({
  // The document's own page size then; null for an older document, which follows its template.
  pageSize: z.enum(["A4", "LETTER"]).nullable().default(null),
  // The generation record's notes then: which fields were still missing (they block finalising) or printed blank. Null when the document
  // has no such record.
  diagnostics: z.record(z.string(), z.json()).nullable().default(null),
  // The values the document was filled with then (GeneratedDocument.placeholderData), which automations read. Null: none, or a version from
  // before 23 December 2026, which did not keep them.
  placeholderData: z.record(z.string(), z.json()).nullable().default(null),
  // Where the signature blocks stand in this version's PDF, with who signs each. Absent when none were read from it.
  signAnchors: z.array(signAnchorSchema).optional(),
});

export type DocumentVersionSummary = z.infer<typeof documentVersionSummarySchema>;
