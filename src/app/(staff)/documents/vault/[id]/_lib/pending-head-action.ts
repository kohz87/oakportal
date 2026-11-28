export interface PendingHeadActionInput {
  documentId: string;
  /** The document is in the "Pending review" state. */
  pending: boolean;
  deleted: boolean;
  financialMode: "none" | "button" | "form";
  hasReading: boolean;
  approved: boolean;
}

// The primary action in the page head of a document that waits for review. With a reading it is "Review and approve"; with none it
// is "Enter details", which opens the financial form, so a pending document always shows what to do next.
export function pendingHeadAction(input: PendingHeadActionInput): { label: string; href: string } | null {
  if (input.deleted || input.financialMode === "none") return null;
  if (input.hasReading) return input.approved ? null : { label: "Review and approve", href: "#financial" };
  if (!input.pending) return null;
  return {
    label: "Enter details",
    href: input.financialMode === "form" ? "#financial" : "/documents/vault/" + input.documentId + "?financial=1#financial",
  };
}
