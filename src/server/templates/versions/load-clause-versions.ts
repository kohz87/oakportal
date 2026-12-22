import type { ScopedTx } from "@/lib/db/scoped-types";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { ClauseVersions } from "@/lib/templates/sections/clause-versions-schema";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";

// The standard clauses a template (or clause) prints with right now, and the version of each: the ones its text names, and the ones those
// name. A name with no live clause is left out. A Word template has none: the clauses it was made with are inside its own record.
export async function loadClauseVersions(tx: ScopedTx, contentJson: unknown): Promise<ClauseVersions> {
  const found = new Map<string, ClauseVersions[number]>();
  let pending = isTiptapNode(contentJson) ? templatePartialKeys(contentJson) : [];
  while (pending.length > 0) {
    const rows = await tx.templatePartial.findMany({ where: { deletedAt: null, name: { in: pending } }, select: { id: true, name: true, version: true, contentJson: true } });
    for (const row of rows) found.set(row.name, { partialId: row.id, name: row.name, version: row.version });
    const named = new Set(rows.flatMap((row) => (isTiptapNode(row.contentJson) ? templatePartialKeys(row.contentJson) : [])));
    pending = [...named].filter((name) => !found.has(name) && !pending.includes(name));
  }
  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}
