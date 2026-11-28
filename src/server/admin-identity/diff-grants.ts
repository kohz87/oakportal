// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
export type GrantDiff = { added: string[]; removed: string[] };

// What must be inserted and deleted to turn the current grants into the wanted ones. Both lists are sorted.
export function diffGrants(current: ReadonlySet<string>, wanted: ReadonlySet<string>): GrantDiff {
  const added = [...wanted].filter((key) => !current.has(key)).sort();
  const removed = [...current].filter((key) => !wanted.has(key)).sort();
  return { added, removed };
}
