import type { AccountDto } from "@/server/coa/to-account-dto";

// The accounts whose code or name contains the text (ignoring case), with the parents above a match (so it still sits in its place in the tree)
// and everything under a match (so a matching heading keeps its accounts).
export function filterAccountsBySearch(accounts: readonly AccountDto[], text: string): AccountDto[] {
  const needle = text.trim().toLowerCase();
  if (!needle) return [...accounts];
  const byId = new Map(accounts.map((account) => [account.id, account]));
  const keep = new Set<string>();
  const matches = accounts.filter((account) => account.code.toLowerCase().includes(needle) || account.name.toLowerCase().includes(needle));
  for (const account of matches) {
    for (let at: AccountDto | undefined = account; at && !keep.has(at.id); at = at.parentId ? byId.get(at.parentId) : undefined) keep.add(at.id);
  }
  // Descendants: walk each account up; if a match sits above it, it stays.
  const matched = new Set(matches.map((account) => account.id));
  for (const account of accounts) {
    for (let at: AccountDto | undefined = account, hops = 0; at && hops < 50; at = at.parentId ? byId.get(at.parentId) : undefined, hops++) {
      if (matched.has(at.id)) {
        keep.add(account.id);
        break;
      }
    }
  }
  return accounts.filter((account) => keep.has(account.id));
}
