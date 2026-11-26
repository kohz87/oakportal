import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The company must exist and not be deleted in the caller's workspace.
export async function assertLiveCompany(ctx: Ctx, companyId: string): Promise<void> {
  const company = await getScopedDb(ctx).company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
}
