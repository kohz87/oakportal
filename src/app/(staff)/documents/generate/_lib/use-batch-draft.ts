"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useToast } from "@/components/ui";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { saveWizardDraftAction } from "../actions/save-wizard-draft-action";
import { batchDraftKey } from "./batch-draft-key";
import { batchDraftNote } from "./batch-draft-note";
import { batchDraftPayload } from "./batch-draft-payload";
import { isDraftChanged } from "./is-draft-changed";
import { isDraftGone } from "./is-draft-gone";
import type { WizardState } from "./wizard-types";

// How long the typing has to rest before the batch is saved by itself.
const REST_MS = 1500;

export interface UseBatchDraftOptions {
  state: WizardState;
  latest: () => WizardState;
  /** The batch as the page opened: that much is nobody's change yet, and makes no draft. */
  opened: WizardState;
  /** The draft the page was opened with, if any. */
  resumed: { id: string; savedAt: string } | null;
  /** The batch with the last words typed, for when the page is left. */
  newest: RefObject<() => WizardState>;
  /** The batch saves itself: from its second step on, or once it has a draft, until its documents are made. */
  auto: boolean;
  /** After the last save of a page that was left: whatever is shown by then may have been read before it. */
  onLeft?: () => void;
}

// Keeps a batch as a draft on the server, by itself, and reports what the last save did. The first save makes the draft; later ones replace it, one after another, and only while no
// other window saved it since. The note is worked out from the state on the screen, so it says "Changes not saved yet" as soon as something differs.
export function useBatchDraft({ state, latest, opened, resumed, newest, auto, onLeft }: UseBatchDraftOptions) {
  const { toast } = useToast();
  const [draftId, setDraftId] = useState<string | null>(resumed?.id ?? null);
  // The same as the page shows it, but at once, for a save that follows on another. savedAt: when this window last read or wrote it.
  const known = useRef<{ id: string; savedAt: string } | null>(resumed);
  const [savedKey, setSavedKey] = useState(() => batchDraftKey(opened));
  const [savedStep, setSavedStep] = useState(opened.step);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [clash, setClash] = useState<string | null>(null);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));

  function forget() {
    known.current = null;
    setDraftId(null);
    setSavedKey("");
  }

  // quiet: nobody asked for it, so a failure is a note and no message.
  async function write(next: WizardState, quiet: boolean): Promise<boolean> {
    setSaving(true);
    setFailed(false);
    const tell = (text: string) => (quiet ? undefined : toast(text));
    try {
      const result = await saveWizardDraftAction({ ...(known.current ? { id: known.current.id, seenAt: known.current.savedAt } : {}), state: batchDraftPayload(next) });
      if (result.ok) {
        known.current = { id: result.id, savedAt: result.savedAt };
        setDraftId(result.id);
        setSavedKey(batchDraftKey(next));
        setSavedStep(next.step);
        setSavedAt(new Date());
        return true;
      }
      setFailed(true);
      if (isDraftGone(result)) {
        forget();
        tell("That saved draft is no longer there. Save & Exit makes a new one.");
      } else {
        if (isDraftChanged(result)) setClash(result.error);
        tell(actionFailureText(result) ?? result.error);
      }
      return false;
    } catch {
      setFailed(true);
      tell("The draft could not be saved. Try again.");
      return false;
    } finally {
      setSaving(false);
    }
  }
  const save = (next: WizardState = latest(), quiet = false): Promise<boolean> => (queue.current = queue.current.then(() => write(next, quiet)));

  const key = batchDraftKey(state);
  const own = useRef(save);
  const leave = useRef(() => {});
  useEffect(() => {
    own.current = save;
    leave.current = () => {
      if (!auto || clash !== null) return;
      const last = newest.current();
      const done = batchDraftKey(last) !== savedKey ? save(last, true) : saving ? queue.current : null;
      void done?.then((kept) => (kept ? onLeft?.() : undefined));
    };
  });
  // A page that is left keeps what was typed last.
  useEffect(() => () => leave.current(), []);
  const wanted = auto && clash === null && savedKey !== key;
  // A step taken is saved at once.
  const moved = savedStep !== state.step;
  useEffect(() => {
    if (!wanted) return;
    const timer = setTimeout(() => void own.current(undefined, true), moved ? 0 : REST_MS);
    return () => clearTimeout(timer);
  }, [wanted, moved, key]);

  // Values the page filled in itself (the default people) are not the person's changes: a batch that is saved, or was only opened, stays so.
  function absorb(before: WizardState, after: WizardState) {
    setSavedKey((saved) => (saved === batchDraftKey(before) ? batchDraftKey(after) : saved));
  }

  const note = batchDraftNote({ draftId, savedKey, key, saving, failed, savedAt });
  return { draftId, clash, note, failed: failed || clash !== null, saving, save, absorb, forget, idNow: () => known.current?.id ?? null, settled: () => queue.current, isUnsaved: savedKey !== key };
}
