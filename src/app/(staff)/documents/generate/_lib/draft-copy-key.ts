import { WIZARD_SESSION_PREFIX } from "./wizard-session-key";

// Where this browser tab keeps what could not be saved, for one person and one draft (null: it was never saved). Under the prefix that sign-out and a switch of workspace throw away.
export function draftCopyKey(userId: string | null, draftId: string | null): string {
  return WIZARD_SESSION_PREFIX + "unsaved." + (userId ?? "") + "." + (draftId ?? "new");
}
