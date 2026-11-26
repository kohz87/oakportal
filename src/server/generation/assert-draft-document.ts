import { ConflictError } from "@/lib/errors";

// Only drafts can be rendered or edited. A finalised document must be unlocked first.
export function assertDraftDocument(document: { status: string }): void {
  if (document.status !== "DRAFT") {
    throw new ConflictError("This document is finalised. Unlock it before regenerating it.");
  }
}

