import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { buildAgreementListWhere, type AgreementListInput } from "./build-agreement-list-where";

// How many agreements the Agreements list matches for a search and filters (every page together), for the pager.
export async function countAgreements(ctx: Ctx, input: AgreementListInput = {}): Promise<number> {
  await requirePermission(ctx, "billing", "read");
  return getScopedDb(ctx).serviceAgreement.count({ where: await buildAgreementListWhere(ctx, input) });
}
