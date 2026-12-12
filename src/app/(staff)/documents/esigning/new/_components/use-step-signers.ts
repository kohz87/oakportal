"use client";

import { applySavedRecipientIds } from "../_lib/apply-saved-recipient-ids";
import type { WizardStepNumber } from "../_lib/wizard-types";
import { saveSignersStep } from "./save-signers-step";
import type { WizardStore } from "./wizard-store";

export interface StepSignersDeps {
  goTo(step: WizardStepNumber): void;
}

// Step 2: saves the signers and CC copies, puts the saved ids into the wizard, then moves on to step 3.
export function useStepSigners(store: WizardStore, deps: StepSignersDeps): { nextFromSigners: () => Promise<void> } {
  async function nextFromSigners(): Promise<void> {
    const { state } = store;
    if (!state.envelopeId) return;
    store.setBusy("save");
    store.setError(null);
    const saved = await saveSignersStep(state.envelopeId, state);
    store.setBusy(null);
    if (!saved.ok) return store.setError(saved.error);
    store.setState((previous) => ({ ...previous, ...applySavedRecipientIds(previous, saved.ids) }));
    // What the server now holds: the state that was sent, with the ids it returned.
    const applied = applySavedRecipientIds(state, saved.ids);
    // The server deleted the fields of signers who are gone, so the record of what is stored drops them too.
    store.markSaved((stored) => ({
      signers: applied.signers,
      copyTo: applied.copyTo,
      order: state.order,
      fields: stored.fields.filter((field) => applied.signers.some((signer) => signer.id === field.signerId)),
    }));
    deps.goTo(3);
  }
  return { nextFromSigners };
}
