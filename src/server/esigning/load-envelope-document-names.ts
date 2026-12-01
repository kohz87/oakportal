import type { getScopedDb } from "@/lib/db/scoped";

type ScopedDb = ReturnType<typeof getScopedDb>;

// The document names of some envelopes, in their order, by envelope ID. Used to give an envelope titled by a code a readable title.
export async function loadEnvelopeDocumentNames(scoped: ScopedDb, envelopeIds: readonly string[]): Promise<Map<string, string[]>> {
  const names = new Map<string, string[]>();
  if (envelopeIds.length === 0) return names;
  const rows = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: { in: [...envelopeIds] } },
    orderBy: [{ envelopeId: "asc" }, { sortOrder: "asc" }],
    select: { envelopeId: true, fileName: true },
  });
  for (const row of rows) names.set(row.envelopeId, [...(names.get(row.envelopeId) ?? []), row.fileName]);
  return names;
}
