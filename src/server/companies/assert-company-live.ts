import { NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Throws when the company is missing or soft-deleted, so child rows of a deleted company cannot be changed.
export async function assertCompanyLive(tx: ScopedTx, companyId: string): Promise<void> {
  const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
}
