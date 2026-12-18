import { z } from "zod";
import { internalId } from "@/lib/validation/internal-id";

const id = z.string().trim().min(1).max(100);

export const companyFolderRefSchema = z.object({ companyId: id });
export const linkCompanyFolderSchema = z.object({ companyId: id, folderItemId: internalId(512) });
// With an envelopeId the envelope's own company decides the root (the browser's companyId is ignored); without one (the draft is not made yet)
// the wizard's company is used. No company at all is an ad hoc envelope: the picker then starts at the clients folder.
export const pickerFolderSchema = z.object({
  envelopeId: id.nullable(),
  companyId: id.nullable(),
  folderItemId: internalId(512).optional(),
  page: z.number().int().min(1).max(1000).default(1),
});
// A page change asks without the path, which the browser already has: reading it walks the folders above and reads the library's name.
export const pickerListSchema = pickerFolderSchema.extend({ withTrail: z.boolean().default(true) });
export const pickerSearchSchema = pickerFolderSchema.omit({ page: true }).extend({
  query: z.string().trim().min(2, "Type at least two letters.").max(100, "Use 100 characters or fewer."),
});
export const filingRefSchema = z.object({ filingId: id });
export const resolveFilingSchema = z.object({ filingId: id, note: z.string().trim().min(3, "Say what was done (3 to 500 characters).").max(500) });
