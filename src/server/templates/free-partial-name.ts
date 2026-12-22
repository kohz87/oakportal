import { escapeLike } from "@/lib/db/escape-like";
import type { ScopedTx } from "@/lib/db/scoped-types";

// The first reference name that is free from a base name: annual-return, annual-return-2, annual-return-3 and so on. Archived partials keep
// theirs, so they count as taken. Two people can still be given the same one at once; the unique index lets only one of them have it.
export async function freePartialName(db: Pick<ScopedTx, "templatePartial">, base: string): Promise<string> {
  const rows = await db.templatePartial.findMany({ where: { name: { startsWith: escapeLike(base) } }, select: { name: true } });
  const taken = new Set(rows.map((row) => row.name));
  for (let n = 1; ; n++) {
    const name = n === 1 ? base : base + "-" + n;
    if (!taken.has(name)) return name;
  }
}
