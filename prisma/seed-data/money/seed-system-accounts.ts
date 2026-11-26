import type { PrismaClient } from "../../../src/generated/prisma/client";
import { SYSTEM_ACCOUNT_SEEDS } from "./system-account-seeds";

// Writes the standard chart as system accounts for one workspace. Idempotent: matches on code among
// workspace-wide accounts (companyId null), then updates the row to the seed values.
export async function seedSystemAccounts(db: PrismaClient, workspaceId: string): Promise<void> {
  const idByCode = new Map<string, string>();
  for (const seed of SYSTEM_ACCOUNT_SEEDS) {
    const parentId = seed.parentCode ? (idByCode.get(seed.parentCode) ?? null) : null;
    if (seed.parentCode && parentId === null) throw new Error("Seed bug: parent " + seed.parentCode + " is missing for " + seed.code);
    const values = {
      name: seed.name,
      accountType: seed.accountType,
      parentId,
      isHeader: seed.isHeader,
      isTaxApplicable: seed.isTaxApplicable,
      sortOrder: seed.sortOrder,
      isSystem: true,
      status: "ACTIVE" as const,
      deletedAt: null,
    };
    const existing = await db.chartOfAccount.findFirst({ where: { workspaceId, companyId: null, code: seed.code } });
    const row = existing
      ? await db.chartOfAccount.update({ where: { id: existing.id }, data: values })
      : await db.chartOfAccount.create({ data: { workspaceId, code: seed.code, ...values } });
    idByCode.set(seed.code, row.id);
  }
}
