import type { AccountingProvider, ChartOfAccountsMapping } from "@/generated/prisma/client";

export type MappingDto = {
  id: string;
  accountId: string;
  companyId: string;
  provider: AccountingProvider;
  externalCode: string | null;
  externalName: string | null;
  syncStatus: string | null;
  lastSyncedAt: string | null;
};

export function toMappingDto(row: ChartOfAccountsMapping): MappingDto {
  return {
    id: row.id,
    accountId: row.accountId,
    companyId: row.companyId,
    provider: row.provider,
    externalCode: row.externalCode,
    externalName: row.externalName,
    syncStatus: row.syncStatus,
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
  };
}
