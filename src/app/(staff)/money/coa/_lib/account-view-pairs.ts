import type { KeyValuePair } from "@/components/ui";
import { accountTypeLabel } from "@/server/coa/account-type-label";
import type { AccountDto } from "@/server/coa/to-account-dto";

// The read-only facts of one account, as label and value pairs for the account's view dialog.
export function accountViewPairs(account: AccountDto, accounts: readonly AccountDto[]): KeyValuePair[] {
  const parent = account.parentId ? accounts.find((row) => row.id === account.parentId) : undefined;
  return [
    ["Code", account.code],
    ["Name", account.name],
    ["Type", accountTypeLabel(account.accountType)],
    ["Parent", parent ? parent.code + " " + parent.name : "No parent (top level)"],
    ["Kind", account.isHeader ? "Heading only (no postings)" : "Posting account"],
    ["Tax applicable", account.isTaxApplicable ? "Yes" : "No"],
    ["Status", account.status === "ACTIVE" ? "Active" : "Inactive"],
    ["Sort order", String(account.sortOrder)],
    ["Description", account.description ?? "None"],
    ["Account kind", account.isSystem ? "System account" : "Your own account"],
  ];
}
