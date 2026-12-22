// Why no version of a document can be put back while it has this status, or null for a draft.
export function restoreBlockedReason(status: string): string | null {
  if (status === "DRAFT") return null;
  return "Only a draft can be restored. " + (status === "ARCHIVED" ? "Unarchive" : "Unlock") + " the document first.";
}
