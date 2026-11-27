import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { runBulkCompanies } from "./run-bulk-companies";
import { bulkArchiveCompaniesSchema } from "./schemas";
import { softDeleteCompany } from "./soft-delete-company";

// Archives (soft-deletes) several companies; restoreCompany brings one back. Each company goes through
// softDeleteCompany, so it needs the delete permission and is audited on its own. Already archived ones are skipped.
export async function bulkArchiveCompanies(ctx: Ctx, input: unknown) {
  const { companyIds } = parseOrThrow(bulkArchiveCompaniesSchema, input);
  await requirePermission(ctx, "companies", "delete");
  return runBulkCompanies(companyIds, (companyId) => softDeleteCompany(ctx, { companyId, reason: "Archived from the companies list" }));
}
