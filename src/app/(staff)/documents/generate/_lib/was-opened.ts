import { ownValue } from "@/lib/own-value";
import type { DocumentAt } from "./document-at";
import type { DocumentView } from "./document-view";
import type { WizardState } from "./wizard-types";

// Whether somebody opened this document: it was on this screen, or its draft has a trace of it (seenInDraft) or words of theirs. An answer it shares with others opens nothing.
export function wasOpened(state: Pick<WizardState, "seen" | "wording">, at: DocumentAt, view: DocumentView["view"]): boolean {
  const kept = (all: Record<string, Record<string, unknown>>) => ownValue(ownValue(all, at.companyId), at.templateId) !== undefined;
  return view !== "new" || kept(state.seen) || kept(state.wording);
}
