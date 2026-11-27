import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assignCompanyOwner } from "./assign-company-owner";
import { runBulkCompanies } from "./run-bulk-companies";
import { bulkAssignCompanyOwnerSchema } from "./schemas";

// Sets (or clears, with null) the owner of several companies. Each company goes through assignCompanyOwner, so it is
// permission-checked, member-checked and audited on its own.
export async function bulkAssignCompanyOwner(ctx: Ctx, input: unknown) {
  const { companyIds, ownerUserId } = parseOrThrow(bulkAssignCompanyOwnerSchema, input);
  await requirePermission(ctx, "companies", "update");
  return runBulkCompanies(companyIds, (companyId) => assignCompanyOwner(ctx, { companyId, ownerUserId }));
}
