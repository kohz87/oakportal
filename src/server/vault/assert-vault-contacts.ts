import { NotFoundError } from "@/lib/errors";
import type { VaultDb } from "./vault-db";

// Every contact id must exist in the workspace.
export async function assertVaultContacts(db: VaultDb, contactIds: string[]): Promise<void> {
  if (contactIds.length === 0) return;
  const found = await db.contact.findMany({ where: { id: { in: contactIds } }, select: { id: true } });
  if (found.length !== contactIds.length) throw new NotFoundError("A contact was not found.");
}
