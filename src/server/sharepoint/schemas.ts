import { z } from "zod";

const id = z.string().trim().min(1).max(100);

export const companyFolderRefSchema = z.object({ companyId: id });
export const linkCompanyFolderSchema = z.object({ companyId: id, folderItemId: id });
// With an envelopeId the envelope's own company decides the root (the browser's companyId is ignored); without one (the draft is not made yet)
// the wizard's company is used. No company at all is an ad hoc envelope: the picker then starts at Clients.
export const pickerFolderSchema = z.object({ envelopeId: id.nullable(), companyId: id.nullable(), folderItemId: id.optional() });
export const filingRefSchema = z.object({ filingId: id });
export const resolveFilingSchema = z.object({ filingId: id, note: z.string().trim().min(3, "Say what was done (3 to 500 characters).").max(500) });
