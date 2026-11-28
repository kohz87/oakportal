import type { VaultDb } from "./vault-db";

// Keeps the "latest" flag right when a newer version goes to the bin or comes back. Binning the newest copy makes the version it
// replaced the latest again (unless another live copy also replaces it); restoring it makes the older one a past version again.
export async function syncVersionLatest(
  db: VaultDb,
  document: { id: string; previousVersionId: string | null; isLatest: boolean },
  deleted: boolean,
): Promise<void> {
  if (!document.previousVersionId) return;
  const previous = await db.document.findFirst({ where: { id: document.previousVersionId }, select: { id: true, deletedAt: true } });
  if (!previous) return;
  if (deleted) {
    if (previous.deletedAt) return;
    const otherLive = await db.document.count({ where: { previousVersionId: previous.id, id: { not: document.id }, deletedAt: null } });
    if (otherLive === 0) await db.document.update({ where: { id: previous.id }, data: { isLatest: true } });
    return;
  }
  if (document.isLatest) await db.document.update({ where: { id: previous.id }, data: { isLatest: false } });
}
