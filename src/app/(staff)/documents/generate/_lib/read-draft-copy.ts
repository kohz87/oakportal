import { wizardStateSchema, type WizardDraftState } from "@/server/generation/drafts/schemas";
import { draftCopyKey } from "./draft-copy-key";

// The copy this tab kept of a batch that could not be saved (keep-draft-copy.ts); null when there is none, or none that can be read.
export function readDraftCopy(userId: string | null, draftId: string | null): { seenAt: string | null; state: WizardDraftState } | null {
  try {
    const kept = JSON.parse(window.sessionStorage.getItem(draftCopyKey(userId, draftId)) ?? "null") as { seenAt: string | null; state: unknown } | null;
    const state = wizardStateSchema.safeParse(kept?.state);
    return kept && state.success ? { seenAt: kept.seenAt, state: state.data } : null;
  } catch {
    return null;
  }
}
