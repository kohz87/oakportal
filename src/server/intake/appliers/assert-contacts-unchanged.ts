import { AppError } from "@/lib/errors";

export interface ContactSnapshot {
  ids: string[];
  version: string;
}

// The merge proposal's snapshot must name exactly the master and the sources and carry its version hash (proposals made
// before the hash existed do not, and are refused). Returns the hash; mergeContacts compares it inside its transaction.
export function assertContactsUnchanged(snapshot: unknown, masterId: string, sourceIds: readonly string[]): string {
  const value = snapshot as Partial<ContactSnapshot> | null;
  const want = [masterId, ...sourceIds].sort();
  const have = Array.isArray(value?.ids) ? [...value.ids].sort() : [];
  if (typeof value?.version !== "string" || have.length !== want.length || have.some((id, index) => id !== want[index])) {
    throw new AppError("This merge proposal is out of date or incomplete. Reject it and ask again.", "CHANGES_INVALID", 422);
  }
  return value.version;
}
