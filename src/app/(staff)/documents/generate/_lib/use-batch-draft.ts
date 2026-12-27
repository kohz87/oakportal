"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { useToast } from "@/components/ui";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { saveWizardDraftAction } from "../actions/save-wizard-draft-action";
import { batchDraftKey } from "./batch-draft-key";
import { batchDraftNote } from "./batch-draft-note";
import { batchDraftPayload } from "./batch-draft-payload";
import { batchWordsKey } from "./batch-words-key";
import type { DraftClash } from "./draft-clash-result";
import { keepDraftCopy } from "./keep-draft-copy";
import { leavingSave } from "./leaving-save";
import { useSaveAgain } from "./use-save-again";
import type { WizardState } from "./wizard-types";

// How long the typing has to rest before the batch is saved by itself.
const REST_MS = 1500;

export interface UseBatchDraftOptions {
  state: WizardState;
  latest: () => WizardState;
  /** The batch as the server has it, or as an empty page opens: that much is nobody's change yet, and makes no draft. */
  opened: WizardState;
  /** The draft the page was opened with, if any. */
  resumed: { id: string; savedAt: string } | null;
  /** The page opened with words kept in the tab, and its draft moved on or went meanwhile. */
  clashed?: DraftClash | null;
  userId?: string | null;
  /** The batch with the last words typed, for when the page is left. */
  newest: RefObject<() => WizardState>;
  /** The batch saves itself: from its second step on, or once it has a draft, until its documents are made. */
  auto: boolean;
  /** After the last save of a page that was left: whatever is shown by then may have been read before it. */
  onLeft?: () => void;
  /** Another window changed the draft, and here nothing was typed since the last save: the newer one can be loaded without asking. */
  onBehind?: () => void;
}

// Keeps a batch as a draft on the server, by itself, and reports what the last save did. The first save makes the draft; later ones replace it, one after another, and only while no other window saved it since
// (clash: one did, and nothing is saved before the person says what goes on). A save without an answer is tried again by itself, and what it had stays in the browser tab until it is saved. The note is worked out
// from the state on the screen, so it says "Changes not saved yet" as soon as something differs.
export function useBatchDraft({ state, latest, opened, resumed, clashed = null, userId = null, newest, auto, onLeft, onBehind }: UseBatchDraftOptions) {
  const { toast } = useToast();
  const [draftId, setDraftId] = useState<string | null>(resumed?.id ?? null);
  // The same as the page shows it, but at once, for a save that follows on another. savedAt: when this window last read or wrote it.
  const known = useRef<{ id: string; savedAt: string } | null>(resumed);
  const [savedKey, setSavedKey] = useState(() => batchDraftKey(opened));
  const [savedStep, setSavedStep] = useState(opened.step);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [lost, setLost] = useState(0);
  const [clash, setClash] = useState<DraftClash | null>(clashed);
  const stuck = useRef(clashed !== null);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));

  // This window goes on with a draft of its own, or with none.
  function forget() {
    keepDraftCopy(userId, known.current, null);
    known.current = null;
    stuck.current = false;
    setDraftId(null);
    setSavedKey("");
    setClash(null);
    setFailed(false);
    setLost(0);
  }
  // Another window was first: nothing of this one is written over it.
  function stop(next: DraftClash) {
    stuck.current = true;
    setClash(next);
    setLost(0);
  }

  // quiet: nobody asked for it, so a failure is a note and no message.
  async function write(next: WizardState, quiet: boolean): Promise<boolean> {
    if (stuck.current) return false;
    setSaving(true);
    setFailed(false);
    const tell = (text: string) => (quiet ? undefined : toast(text));
    try {
      const result = await saveWizardDraftAction({ ...(known.current ? { id: known.current.id, seenAt: known.current.savedAt } : {}), state: batchDraftPayload(next) });
      setLost(0);
      if (result.ok) {
        keepDraftCopy(userId, known.current, null);
        known.current = { id: result.id, savedAt: result.savedAt };
        setDraftId(result.id);
        setSavedKey(batchDraftKey(next));
        setSavedStep(next.step);
        setSavedAt(new Date());
        return true;
      }
      setFailed(true);
      if ("clash" in result) stop(result.clash);
      tell(actionFailureText(result) ?? result.error);
      return false;
    } catch {
      setFailed(true);
      setLost((times) => times + 1);
      keepDraftCopy(userId, known.current, next);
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
  const hide = useRef(() => {});
  useEffect(() => {
    own.current = save;
    leave.current = () => {
      if (!auto || clash !== null) return;
      const last = newest.current();
      const done = batchDraftKey(last) !== savedKey ? save(last, true) : saving ? queue.current : null;
      if (!done) return;
      leavingSave.running = done;
      void done.then((kept) => {
        if (leavingSave.running === done) leavingSave.running = null;
        if (kept) onLeft?.();
      });
    };
    // A page that is loaded again cannot wait for a save: what is not saved stays in the tab.
    hide.current = () => {
      if (!auto) return;
      const last = newest.current();
      if (batchDraftKey(last) !== savedKey) keepDraftCopy(userId, known.current, last);
    };
  });
  // A page that is left keeps what was typed last.
  useEffect(() => {
    const onHide = () => hide.current();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      leave.current();
    };
  }, []);
  const behind = useRef(() => {});
  useEffect(() => {
    behind.current = () => (batchWordsKey(batchDraftKey(newest.current())) === batchWordsKey(savedKey) ? onBehind?.() : undefined);
  });
  useEffect(() => {
    if (clash?.kind === "changed") behind.current();
  }, [clash]);
  useSaveAgain(auto && clash === null ? lost : 0, () => void own.current(undefined, true));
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

  // The draft at the version its documents are made from: what is on the screen, saved first. Null when the batch was never saved.
  async function toStart(): Promise<{ id: string; seenAt: string } | null> {
    await queue.current;
    if (auto && batchDraftKey(latest()) !== savedKey) await save(undefined, true);
    return known.current && { id: known.current.id, seenAt: known.current.savedAt };
  }

  const note = clash ? "Not saved" : batchDraftNote({ draftId, savedKey, key, saving, failed, retrying: lost > 0, savedAt });
  return { draftId, idNow: () => known.current?.id ?? null, clash, stop, note, failed: failed || clash !== null, saving, save, absorb, forget, toStart, dropCopy: () => keepDraftCopy(userId, known.current, null), isUnsaved: savedKey !== key, isUnsavedNow: () => batchDraftKey(newest.current()) !== savedKey };
}
