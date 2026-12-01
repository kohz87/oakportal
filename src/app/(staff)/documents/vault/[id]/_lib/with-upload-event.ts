import type { VaultHistoryView } from "@/server/vault/load-vault-history";

export interface UploadedFact {
  createdAt: Date;
  uploadedByName: string | null;
  /** Null for a file that came in through a client link, with no staff account. */
  uploadedById: string | null;
}

// The history list, with the upload added when the list has no upload line of its own (files that came in before the
// history was kept have none), so the History tab never says "No history yet" about a file that is plainly there.
export function withUploadEvent(history: VaultHistoryView[], doc: UploadedFact): VaultHistoryView[] {
  if (history.some((event) => event.eventType === "UPLOADED")) return history;
  return [
    ...history,
    {
      id: "upload",
      eventType: "UPLOADED",
      fromState: null,
      toState: null,
      reason: null,
      // "Client" only for a client's upload; a staff upload whose name is not kept reads "Someone".
      actorName: doc.uploadedByName ?? (doc.uploadedById === null ? "Client" : "Someone"),
      createdAt: doc.createdAt,
    },
  ];
}
