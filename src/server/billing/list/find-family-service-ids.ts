import type { ScopedTx } from "@/lib/db/scoped-types";

// Ids of the client services whose service family has this name, or null when no family is chosen.
export async function findFamilyServiceIds(tx: ScopedTx, family: string | undefined): Promise<string[] | null> {
  if (!family) return null;
  const rows = await tx.clientService.findMany({ where: { familyName: family }, select: { id: true } });
  return rows.map((row) => row.id);
}
