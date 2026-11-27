import type { PrismaClient } from "../../../src/generated/prisma/client";
import { SYSTEM_ACCOUNT_SEEDS } from "./system-account-seeds";

// Writes the standard chart as system accounts for one workspace. Create-only: matches on code among workspace-wide accounts
// (companyId null) and creates only what is missing. An account the firm renamed, moved or deleted is left exactly as it is
// (a deleted one is not brought back); it still serves as the parent for the accounts below it.
export async function seedSystemAccounts(db: PrismaClient, workspaceId: string): Promise<void> {
  const idByCode = new Map<string, string>();
  for (const seed of SYSTEM_ACCOUNT_SEEDS) {
    const existing = await db.chartOfAccount.findFirst({ where: { workspaceId, companyId: null, code: seed.code }, select: { id: true } });
    if (existing) {
      idByCode.set(seed.code, existing.id);
      continue;
    }
    const parentId = seed.parentCode ? (idByCode.get(seed.parentCode) ?? null) : null;
    if (seed.parentCode && parentId === null) throw new Error("Seed bug: parent " + seed.parentCode + " is missing for " + seed.code);
    const created = await db.chartOfAccount.create({
      data: {
        workspaceId,
        code: seed.code,
        name: seed.name,
        accountType: seed.accountType,
        parentId,
        isHeader: seed.isHeader,
        isTaxApplicable: seed.isTaxApplicable,
        sortOrder: seed.sortOrder,
        isSystem: true,
        status: "ACTIVE",
      },
      select: { id: true },
    });
    idByCode.set(seed.code, created.id);
  }
}
