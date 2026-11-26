import { accountTypeLabel } from "@/server/coa/account-type-label";
import { ACCOUNT_TYPE_ORDER } from "@/server/coa/account-type-order";
import { buildAccountTree, type AccountNode } from "@/server/coa/build-account-tree";
import type { AccountDto } from "@/server/coa/to-account-dto";
import type { AccountType } from "@/generated/prisma/client";

export type AccountTypeGroup = { type: AccountType; label: string; count: number; roots: AccountNode[] };

// One group per account type, in chart order, each holding its accounts as a tree.
export function groupAccountsByType(accounts: readonly AccountDto[]): AccountTypeGroup[] {
  return ACCOUNT_TYPE_ORDER.map((type) => {
    const rows = accounts.filter((account) => account.accountType === type);
    return { type, label: accountTypeLabel(type), count: rows.length, roots: buildAccountTree(rows) };
  });
}
