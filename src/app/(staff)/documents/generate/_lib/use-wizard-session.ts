"use client";

import { useEffect, useState } from "react";
import { readWizardSession } from "./wizard-session";
import { sessionCompanyAnswers } from "./session-company-answers";
import { wizardSessionKey } from "./wizard-session-key";
import { wizardSessionValues } from "./wizard-session-values";
import { INITIAL_WIZARD_STATE, type WizardCompany, type WizardState, type WizardTemplate } from "./wizard-types";

export interface WizardSessionOptions {
  /** "userId:workspaceId": the batch is kept under this, so it is never shown to anyone else. */
  scope: string;
  /** False when the page was opened with a template or a saved draft: those start the batch themselves. */
  restore: boolean;
  /** True once generation has begun or ended: the kept batch is dropped, so a reload cannot run it again. */
  started: boolean;
  state: WizardState;
  draftId: string | null;
  templates: readonly WizardTemplate[];
  companies: readonly WizardCompany[];
  onRestore: (state: WizardState, draftId: string | null) => void;
}

// Keeps a batch with no saved draft in this browser tab (not on the server) so a refresh or a trip to another page brings it back. ID numbers
// are never kept, and neither are the answers about people or anything typed for one company (they may hold ID numbers); those stay in saved drafts only. It is read after the page has loaded, so the first paint matches the server's. A browser with no storage keeps nothing.
export function useWizardSession({ scope, restore, started, state, draftId, templates, companies, onRestore }: WizardSessionOptions) {
  const [ready, setReady] = useState(false);
  const key = wizardSessionKey(scope);
  useEffect(() => {
    try {
      if (restore) {
        const kept = readWizardSession(window.sessionStorage.getItem(key), templates, companies);
        // Once a draft is saved on the server it is the only copy: this tab's copy has no ID numbers or answers, and saving it would erase them.
        if (kept?.draftId) window.sessionStorage.removeItem(key);
        else if (kept) onRestore(kept.state, kept.draftId);
      }
    } catch {
      // Storage is not available: start fresh.
    }
    setReady(true);
    // Runs once, when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!ready) return;
    try {
      const empty = JSON.stringify(state) === JSON.stringify(INITIAL_WIZARD_STATE);
      if (started || empty || draftId) window.sessionStorage.removeItem(key);
      else window.sessionStorage.setItem(key, JSON.stringify({ state: { ...state, masterValues: wizardSessionValues(state.masterValues), personAnswers: {}, companyAnswers: sessionCompanyAnswers(state.companyAnswers) }, draftId }));
    } catch {
      // Storage is full or blocked: the batch is simply not kept.
    }
  }, [ready, started, state, draftId, key]);
}
