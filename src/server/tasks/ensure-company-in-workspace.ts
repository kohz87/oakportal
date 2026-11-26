import type { ScopedTx } from "@/server/pipelines/scoped-tx";
import { NotFoundError } from "@/lib/errors";

// A linked company must be live in the caller's workspace.
export async function ensureCompanyInWorkspace(tx: ScopedTx, companyId: string): Promise<void> {
  const company = await tx.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
}
