import type { VaultDb } from "./vault-db";

// Makes the document's contact links match contactIds: adds the new ones and removes the rest.
export async function syncVaultContactLinks(
  db: VaultDb,
  input: { workspaceId: string; documentId: string; contactIds: string[]; createdById: string },
): Promise<void> {
  const existing = await db.documentContactLink.findMany({
    where: { documentId: input.documentId },
    select: { contactId: true },
  });
  const have = new Set(existing.map((row) => row.contactId));
  const want = new Set(input.contactIds);
  const removed = [...have].filter((id) => !want.has(id));
  const added = input.contactIds.filter((id) => !have.has(id));
  if (removed.length > 0) {
    await db.documentContactLink.deleteMany({ where: { documentId: input.documentId, contactId: { in: removed } } });
  }
  if (added.length > 0) {
    await db.documentContactLink.createMany({
      data: added.map((contactId) => ({
        workspaceId: input.workspaceId,
        documentId: input.documentId,
        contactId,
        createdById: input.createdById,
      })),
    });
  }
}
