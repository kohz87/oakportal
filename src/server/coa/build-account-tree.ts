import type { AccountDto } from "./to-account-dto";

export type AccountNode = AccountDto & { depth: number; children: AccountNode[] };

// Nests accounts under their parents. Siblings sort by sortOrder, then code. An account whose parent is not in
// the list (for example a parent of another type) is shown at the top.
export function buildAccountTree(rows: readonly AccountDto[]): AccountNode[] {
  const nodes = new Map<string, AccountNode>();
  for (const row of rows) nodes.set(row.id, { ...row, depth: 0, children: [] });
  const roots: AccountNode[] = [];
  for (const node of nodes.values()) {
    const parent = node.parentId ? nodes.get(node.parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }
  const place = (siblings: AccountNode[], depth: number): void => {
    siblings.sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
    for (const node of siblings) {
      node.depth = depth;
      place(node.children, depth + 1);
    }
  };
  place(roots, 0);
  return roots;
}
