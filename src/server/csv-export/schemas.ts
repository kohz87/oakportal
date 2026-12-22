import { z } from "zod";
import { AUDIT_KINDS } from "../audit-history/audit-kind-rules";

export const AUDIT_EXPORT_CAP = 5000;
export const ACRA_EXPORT_CAP = 5000;

export const historyExportSchema = z.object({
  id: z.string().min(1).max(64),
  kind: z.enum(AUDIT_KINDS).optional(),
});

// The same rule as the ACRA page: a search of one character is too short and exports the unfiltered list.
export const acraExportSchema = z.object({
  query: z
    .string()
    .trim()
    .max(100)
    .default("")
    .transform((q) => (q.length >= 2 ? q : "")),
  sort: z.object({ key: z.string().max(60), dir: z.enum(["asc", "desc"]) }).optional(),
});
