import type { Prisma } from "@/generated/prisma/client";
import { MIGRATED_FILING_NOTE_START } from "@/lib/sharepoint/migrated-filing-note";

/** How many filings the status list shows. */
export const FILING_LIST_LIMIT = 50;

// The filings the status list is about: still on their way or stuck, not closed by a person, and not the unfinished ones brought over from Oakcloud.
export function openFilingWhere(): Prisma.EsigningSharePointFilingWhereInput {
  return {
    status: { in: ["PENDING", "PROCESSING", "FAILED_RETRYABLE", "FAILED_PERMANENT", "REVIEW_REQUIRED"] },
    resolvedAt: null,
    OR: [{ lastError: null }, { NOT: { lastError: { startsWith: MIGRATED_FILING_NOTE_START } } }],
  };
}
