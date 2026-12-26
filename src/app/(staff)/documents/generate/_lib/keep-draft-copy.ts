import { batchDraftPayload } from "./batch-draft-payload";
import { draftCopyKey } from "./draft-copy-key";
import type { WizardState } from "./wizard-types";

/** What a tab keeps of a batch that could not be saved. seenAt: the version of its draft the page had; null when it was never saved. */
export type DraftCopy = { seenAt: string | null; state: ReturnType<typeof batchDraftPayload> };

// Keeps a batch the server does not have yet in this tab, so that its words are there after a reload (read-draft-copy.ts); null throws the copy away. A browser that keeps nothing, or has no room, changes nothing.
export function keepDraftCopy(userId: string | null, draft: { id: string; savedAt: string } | null, state: WizardState | null): void {
  try {
    const key = draftCopyKey(userId, draft?.id ?? null);
    if (state === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify({ seenAt: draft?.savedAt ?? null, state: batchDraftPayload(state) } satisfies DraftCopy));
  } catch {
    // The page still warns before it is left.
  }
}
