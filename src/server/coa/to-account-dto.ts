import type { AccountStatus, AccountType, ChartOfAccount } from "@/generated/prisma/client";

// Plain values only, safe to pass to client components.
export type AccountDto = {
  id: string;
  companyId: string | null;
  code: string;
  name: string;
  description: string | null;
  accountType: AccountType;
  status: AccountStatus;
  parentId: string | null;
  sortOrder: number;
  isSystem: boolean;
  isHeader: boolean;
  isTaxApplicable: boolean;
};

export function toAccountDto(row: ChartOfAccount): AccountDto {
  return {
    id: row.id,
    companyId: row.companyId,
    code: row.code,
    name: row.name,
    description: row.description,
    accountType: row.accountType,
    status: row.status,
    parentId: row.parentId,
    sortOrder: row.sortOrder,
    isSystem: row.isSystem,
    isHeader: row.isHeader,
    isTaxApplicable: row.isTaxApplicable,
  };
}
