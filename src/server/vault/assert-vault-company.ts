import { NotFoundError } from "@/lib/errors";
import type { VaultDb } from "./vault-db";

// The company must exist and be live in the workspace (the caller's scope applies).
export async function assertVaultCompany(db: VaultDb, companyId: string): Promise<void> {
  const company = await db.company.findFirst({ where: { id: companyId, deletedAt: null }, select: { id: true } });
  if (!company) throw new NotFoundError("Company not found.");
}
