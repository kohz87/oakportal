import type { Contact } from "@/generated/prisma/client";
import { ConflictError } from "@/lib/errors";

// For a merge an agent proposed: no ID number may move. A source's ID number that the master does not already hold
// (the master has none, or a different one) makes the merge refuse, so a person does it from Contacts and sees the
// number. A source holding the same ID number as the master is a plain duplicate and merges as usual.
export function assertNoIdNumberMoves(master: Contact, sources: readonly Contact[]): void {
  for (const source of sources) {
    if (source.idNumberHash === null) continue;
    if (master.idNumberHash === null || master.idNumberHash !== source.idNumberHash) {
      throw new ConflictError(
        "An ID number would move or be dropped in this merge, so it cannot be approved from the inbox. Merge these contacts from Contacts.",
      );
    }
  }
}
