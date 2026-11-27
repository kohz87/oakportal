import type { FinancialLineValues } from "./build-financial-values";
import type { VaultDb } from "../vault-db";

// Replaces the lines of one reading with the given lines. A line that carries the id of a line this reading already had keeps
// that id, so a form that stays open after a save can send the same ids again (a save matches lines to stored lines by id).
// Any other id is ignored and the line gets a new one.
export async function writeFinancialLines(db: VaultDb, workspaceId: string, extractionId: string, lines: readonly FinancialLineValues[]): Promise<void> {
  const had = new Set((await db.vaultExtractionLine.findMany({ where: { extractionId }, select: { id: true } })).map((row) => row.id));
  await db.vaultExtractionLine.deleteMany({ where: { extractionId } });
  if (lines.length === 0) return;
  const used = new Set<string>();
  await db.vaultExtractionLine.createMany({
    data: lines.map((line) => {
      const keep = line.id !== undefined && had.has(line.id) && !used.has(line.id);
      if (keep) used.add(line.id!);
      return {
        ...(keep ? { id: line.id } : {}),
        workspaceId,
        extractionId,
        position: line.position,
        description: line.description,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        amountCents: line.amountCents,
      };
    }),
  });
}
