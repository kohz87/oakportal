"use client";

import { useEffect, useRef, useState } from "react";
import { tabCopy } from "./tab-copy";
import { readWizardSession } from "./wizard-session";
import { wizardSessionKey } from "./wizard-session-key";
import { INITIAL_WIZARD_STATE, type WizardCompany, type WizardState, type WizardTemplate } from "./wizard-types";

export interface WizardSessionOptions {
  /** "userId:workspaceId": the batch is kept under this, so it is never shown to anyone else. */
  scope: string;
  /** False when the page was opened with a template or a saved draft: those start the batch themselves. */
  restore: boolean;
  /** The saved draft the page was opened with: what this tab kept of it that was not saved yet comes back. */
  resumeId?: string;
  /** Whether a batch with a saved draft has something the draft has not. */
  isUnsaved: (batch: WizardState) => boolean;
  /** True once the documents are being made or were made: the kept batch is dropped, so a reload cannot run it again. */
  started: boolean;
  state: WizardState;
  /** The batch as the page opened, before anybody chose something: it is not worth keeping. */
  blank?: WizardState;
  /** The batch with the last words typed, asked when the page is left. */
  newest?: () => WizardState;
  draftId: string | null;
  templates: readonly WizardTemplate[];
  companies: readonly WizardCompany[];
  onRestore: (state: WizardState, draftId: string | null) => void;
}

// Keeps a batch that is not saved in this browser tab (not on the server) so a refresh or a trip to another page brings it back. What it leaves out for
// privacy is said by tabCopy; that stays in saved drafts only. It is read after the page has loaded, so the first paint matches the server's. A
// browser with no storage keeps nothing. True when a refresh now would lose something.
export function useWizardSession({ scope, restore, resumeId, isUnsaved, started, state, blank = INITIAL_WIZARD_STATE, newest, draftId, templates, companies, onRestore }: WizardSessionOptions): boolean {
  const [ready, setReady] = useState(false);
  const [lost, setLost] = useState(false);
  const key = wizardSessionKey(scope);
  useEffect(() => {
    try {
      const kept = readWizardSession(window.sessionStorage.getItem(key), templates, companies);
      if (kept && (restore || (resumeId !== undefined && kept.draftId === resumeId))) onRestore(kept.state, kept.draftId);
    } catch {
      // Storage is not available: start fresh.
    }
    setReady(true);
    // Runs once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const write = useRef<(batch: WizardState) => void>(() => {});
  const last = useRef(newest);
  const unsaved = useRef(isUnsaved);
  const shown = useRef(state);
  useEffect(() => {
    last.current = newest;
    unsaved.current = isUnsaved;
    shown.current = state;
    write.current = (batch) => {
      try {
        const empty = JSON.stringify(batch) === JSON.stringify(blank);
        const copy = tabCopy(batch);
        const kept = !started && !empty && (draftId === null || unsaved.current(batch));
        // A copy of a saved draft with something left out is not kept: saving it later would erase that from the draft.
        if (!kept || (draftId !== null && !copy.whole)) {
          window.sessionStorage.removeItem(key);
          setLost(kept);
          return;
        }
        setLost(!copy.whole);
        window.sessionStorage.setItem(key, JSON.stringify({ state: { ...copy.state, steps: 3 }, draftId }));
      } catch {
        // Storage is full or blocked: the batch is not kept, so leaving asks first.
        setLost(Object.keys(batch.wording).length > 0);
      }
    };
    if (!ready) return;
    // The copy may hold whole documents, so it is not written at each letter; leaving the page writes it at once.
    const timer = setTimeout(() => write.current(state), 250);
    return () => clearTimeout(timer);
  }, [ready, started, state, blank, newest, isUnsaved, draftId, key]);
  useEffect(() => {
    if (!ready) return;
    const now = () => write.current(last.current?.() ?? shown.current);
    window.addEventListener("pagehide", now);
    return () => {
      window.removeEventListener("pagehide", now);
      now();
    };
  }, [ready]);
  return lost;
}
