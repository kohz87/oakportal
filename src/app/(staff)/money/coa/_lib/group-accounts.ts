import type { AccountNode } from "@/server/coa/build-account-tree";
import { buildAccountTree } from "@/server/coa/build-account-tree";
import type { AccountDto } from "@/server/coa/to-account-dto";
import { flattenAccountTree } from "./flatten-account-tree";

export type AccountHeadingGroup = { root: AccountNode; count: number; children: AccountNode[] };

// One group per top-level (heading) account, in chart order. count and children are the accounts nested under it, in
// depth-first order with each node's depth (1 = directly under the heading).
export function groupAccountsByHeading(accounts: readonly AccountDto[]): AccountHeadingGroup[] {
  const roots = buildAccountTree(accounts).sort((a, b) => a.code.localeCompare(b.code));
  return roots.map((root) => {
    const children = flattenAccountTree(root.children);
    return { root, count: children.length, children };
  });
}
