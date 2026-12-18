import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { importSsicCodesSchema } from "./schemas";

export type SsicImportCounts = { added: number; updated: number; restored: number; unchanged: number };

// Loads a list of codes (for example the official list as a CSV). A repeated code in the rows keeps its last description.
// New codes are added, a changed description is updated, an archived code is restored, the rest are left alone. One audit
// entry covers the whole import, and none is written when nothing changed.
export async function importSsicCodes(ctx: Ctx, input: unknown): Promise<SsicImportCounts> {
  const { rows } = parseOrThrow(importSsicCodesSchema, input);
  if (ctx.actor === "agent") throw new PermissionError("Agents cannot change the SSIC list.");
  await requirePermission(ctx, "catalog", "create");
  await requirePermission(ctx, "catalog", "update");
  const latest = new Map<string, string>();
  for (const row of rows) latest.set(row.code, row.description);
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      const held = await tx.ssicCode.findMany({ where: { code: { in: [...latest.keys()] } } });
      const heldByCode = new Map(held.map((row) => [row.code, row]));
      const counts: SsicImportCounts = { added: 0, updated: 0, restored: 0, unchanged: 0 };
      const toAdd: { workspaceId: string; code: string; description: string }[] = [];
      for (const [code, description] of latest) {
        const row = heldByCode.get(code);
        if (!row) {
          toAdd.push({ workspaceId: ctx.workspaceId, code, description });
          counts.added++;
        } else if (row.archivedAt) {
          await tx.ssicCode.update({ where: { id: row.id }, data: { archivedAt: null, description } });
          counts.restored++;
        } else if (row.description !== description) {
          await tx.ssicCode.update({ where: { id: row.id }, data: { description } });
          counts.updated++;
        } else {
          counts.unchanged++;
        }
      }
      if (toAdd.length > 0) await tx.ssicCode.createMany({ data: toAdd });
      if (counts.added + counts.updated + counts.restored > 0) {
        await writeAudit(tx, ctx, {
          action: "SSIC_LIST_IMPORTED",
          resource: "catalog",
          summary:
            "Imported SSIC codes: " +
            counts.added.toLocaleString("en-US") +
            " added, " +
            counts.updated.toLocaleString("en-US") +
            " updated, " +
            counts.restored.toLocaleString("en-US") +
            " restored, " +
            counts.unchanged.toLocaleString("en-US") +
            " unchanged",
          after: { ...counts },
        });
      }
      return counts;
    },
    { timeout: 30_000 },
  );
}
