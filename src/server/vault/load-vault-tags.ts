import type { VaultDb } from "./vault-db";

export interface VaultTagView {
  tagId: string;
  name: string;
  color: string;
  addedAt: Date;
}

// Tags on one document, oldest first.
export async function loadVaultTags(db: VaultDb, processingDocumentId: string): Promise<VaultTagView[]> {
  const links = await db.processingDocumentTag.findMany({
    where: { processingDocumentId },
    orderBy: { addedAt: "asc" },
    select: { tagId: true, addedAt: true },
  });
  if (links.length === 0) return [];
  const tags = await db.documentTag.findMany({
    where: { id: { in: links.map((link) => link.tagId) } },
    select: { id: true, name: true, color: true },
  });
  const byId = new Map(tags.map((tag) => [tag.id, tag]));
  return links.flatMap((link) => {
    const tag = byId.get(link.tagId);
    return tag ? [{ tagId: tag.id, name: tag.name, color: tag.color, addedAt: link.addedAt }] : [];
  });
}
