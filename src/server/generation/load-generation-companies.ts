import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import type { PlanCompany } from "./plan-batch-items";

// The chosen companies in the order given. Any that are deleted or missing stop the batch.
export async function loadGenerationCompanies(ctx: Ctx, ids: readonly string[]): Promise<PlanCompany[]> {
  const rows = await getScopedDb(ctx).company.findMany({
    where: { id: { in: [...ids] }, deletedAt: null },
    select: { id: true, name: true },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));
  if (ids.some((id) => !byId.has(id))) {
    throw new ValidationError("Some companies are no longer available. Refresh the page and choose again.", {
      companyIds: ["Not available."],
    });
  }
  return ids.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
}

