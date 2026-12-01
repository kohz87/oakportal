import type { AccountDto } from "@/server/coa/to-account-dto";

// An account as the mapping picker lists it: "1120 · Bank accounts · system account". Two accounts with the same code differ by what comes last:
// system account, all companies, or the one company the account is limited to.
export function accountPickerLabel(account: AccountDto, companyNames: ReadonlyMap<string, string>): string {
  const scope = account.isSystem ? "system account" : account.companyId ? "only " + (companyNames.get(account.companyId) ?? "one company") : "all companies";
  return account.code + " · " + account.name + " · " + scope;
}
