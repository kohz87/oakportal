import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { runBulkCompanies } from "./run-bulk-companies";
import { bulkSetCompanyStageSchema } from "./schemas";
import { setCompanyStage } from "./set-company-stage";

// Moves several companies to one stage. Each company goes through setCompanyStage, so it is permission-checked and
// audited on its own.
export async function bulkSetCompanyStage(ctx: Ctx, input: unknown) {
  const { companyIds, stage } = parseOrThrow(bulkSetCompanyStageSchema, input);
  await requirePermission(ctx, "companies", "update");
  return runBulkCompanies(companyIds, (companyId) => setCompanyStage(ctx, { companyId, stage }));
}
