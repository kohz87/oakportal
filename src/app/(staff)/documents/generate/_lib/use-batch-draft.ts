"use client";

import { useState } from "react";
import { useToast } from "@/components/ui";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { saveWizardDraftAction } from "../actions/save-wizard-draft-action";
import { batchDraftKey } from "./batch-draft-key";
import { batchDraftNote } from "./batch-draft-note";
import { batchDraftPayload } from "./batch-draft-payload";
import { isDraftGone } from "./is-draft-gone";
import type { WizardState } from "./wizard-types";

export interface UseBatchDraftOptions {
  state: WizardState;
  /** The saved draft this batch is kept in, or null when it has never been saved. */
  draftId: string | null;
  /** The state the page opened with from a saved draft, if any: it counts as saved as it stood. */
  resumed: WizardState | null;
  onSaved: (id: string) => void;
  /** The draft is no longer on the server: forget its id, so a later save makes a new one. */
  onGone: () => void;
}

// Saves a batch as a draft and reports what the last save did. A save of a new batch makes the draft; later saves replace it.
// The status note is worked out from the state on screen, so it says "Changes not saved yet" as soon as something differs.
export function useBatchDraft({ state, draftId, resumed, onSaved, onGone }: UseBatchDraftOptions) {
  const { toast } = useToast();
  const [savedKey, setSavedKey] = useState<string | null>(() => (resumed ? batchDraftKey(resumed) : null));
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function save(next: WizardState = state): Promise<boolean> {
    setSaving(true);
    setFailed(false);
    try {
      const result = await saveWizardDraftAction({ id: draftId ?? undefined, state: batchDraftPayload(next) });
      if (result.ok) {
        onSaved(result.id);
        setSavedKey(batchDraftKey(next));
        setSavedAt(new Date());
        return true;
      }
      setFailed(true);
      if (isDraftGone(result)) {
        onGone();
        toast("That saved draft is no longer there. Save & Exit makes a new one.");
      } else toast(actionFailureText(result) ?? result.error);
      return false;
    } catch {
      setFailed(true);
      toast("The draft could not be saved. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  // Values the page filled in itself (the default people) are not the person's changes: a saved batch stays saved.
  function absorb(before: WizardState, after: WizardState) {
    setSavedKey((key) => (key !== null && key === batchDraftKey(before) ? batchDraftKey(after) : key));
  }

  const note = batchDraftNote({ draftId, savedKey, key: batchDraftKey(state), saving, failed, savedAt });
  return { note, failed, saving, save, absorb, isUnsaved: (batch: WizardState) => savedKey !== batchDraftKey(batch) };
}
