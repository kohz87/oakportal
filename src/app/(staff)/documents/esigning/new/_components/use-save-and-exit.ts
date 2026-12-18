"use client";

import { saveTitleDraftAction } from "../actions/save-title-draft-action";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";
import type { WizardField, WizardState } from "../_lib/wizard-types";
import { saveDraftParts } from "./save-draft-parts";
import type { WizardStore } from "./wizard-store";

export interface SaveAndExitDeps {
  backHref: string;
  /** The person picked a company other than the one the wizard opened with. */
  companyPicked: boolean;
  /** The last state the server had, from the controls. */
  saved: WizardState;
  persistFields(envelopeId: string, fields: WizardField[]): Promise<boolean>;
  push(href: string): void;
}

// Save & Exit: saves every part that differs from the server (title, signers, fields, delivery, in that order), then leaves.
// Any failure stays on the page with its message.
export function useSaveAndExit(store: WizardStore, deps: SaveAndExitDeps): { saveAndExit: () => Promise<void> } {
  // A failure is a message, or null when the title or field save already showed its own error.
  type Outcome = { ok: true; envelopeId: string | null } | { ok: false; message: string | null };

  // Without a draft, a typed title or a picked company makes one (under the placeholder title until a document names it);
  // with neither there is nothing to save.
  async function saveNewTitle(): Promise<Outcome> {
    const state = store.latest.current;
    const title = state.title.trim() || (deps.companyPicked ? defaultEnvelopeTitle([]) : "");
    if (title === "") return { ok: true, envelopeId: null };
    const created = await saveTitleDraftAction({ title, companyId: state.companyId });
    if (!created.ok) return { ok: false, message: created.error };
    return { ok: true, envelopeId: created.envelopeId };
  }

  async function saveAndExit(): Promise<void> {
    const envelopeId = store.latest.current.envelopeId;
    store.setBusy("exit");
    store.setError(null);
    const outcome = envelopeId ? await saveDraftParts(store, deps, envelopeId) : await saveNewTitle();
    if (!outcome.ok) {
      store.setBusy(null);
      store.failSave();
      if (outcome.message !== null) store.setError(outcome.message);
      return;
    }
    // The draft's own page (with or without a query) would open the wizard again, so that goes to the list; any other
    // return address is where the person came from.
    const path = deps.backHref.split(/[?#]/)[0].replace(/\/$/, "");
    const target = outcome.envelopeId !== null && path === "/documents/esigning/" + outcome.envelopeId ? ESIGNING_LIST_HREF : deps.backHref;
    deps.push(target);
  }

  return { saveAndExit };
}
