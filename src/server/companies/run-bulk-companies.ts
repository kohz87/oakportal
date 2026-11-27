import { NotFoundError } from "@/lib/errors";

export interface BulkCompanyResult {
  done: number;
  skipped: number;
}

// Applies one single-company service to each distinct id, one after the other, so each company has its own
// transaction, permission check and audit entry. A company that is gone or already archived is skipped; any other
// error (a refused permission, for example) stops the run and is thrown.
export async function runBulkCompanies(
  companyIds: readonly string[],
  apply: (companyId: string) => Promise<unknown>,
): Promise<BulkCompanyResult> {
  const result: BulkCompanyResult = { done: 0, skipped: 0 };
  for (const companyId of new Set(companyIds)) {
    try {
      await apply(companyId);
      result.done += 1;
    } catch (err) {
      if (!(err instanceof NotFoundError)) throw err;
      result.skipped += 1;
    }
  }
  return result;
}
