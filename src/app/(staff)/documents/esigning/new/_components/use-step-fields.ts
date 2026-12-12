"use client";

import { useState } from "react";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { autoPlaceAction } from "../actions/auto-place-action";
import { saveFieldsAction } from "../actions/save-fields-action";
import type { SendProblem } from "../actions/send-problem";
import { validateEnvelopeAction } from "../actions/validate-envelope-action";
import { defaultWording } from "../_lib/default-wording";
import { fieldInputs } from "../_lib/field-inputs";
import { restoreDeletedField } from "../_lib/restore-deleted-field";
import type { WizardField, WizardStepNumber } from "../_lib/wizard-types";
import type { WizardStore } from "./wizard-store";

export interface StepFieldsDeps {
  goTo(step: WizardStepNumber): void;
}

// Step 3: the fields placed on each document, their checks, auto-placing, and the save before step 4.
export function useStepFields(store: WizardStore, deps: StepFieldsDeps) {
  const [problems, setProblems] = useState<SendProblem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  async function validateNow(envelopeId: string) {
    const result = await validateEnvelopeAction({ envelopeId });
    if (result.ok) {
      setProblems(result.problems);
      setWarnings(result.warnings);
      setChecked(true);
    }
  }

  // Saves the fields as they are now. A save that fails keeps the page and sets the message.
  async function persistFields(envelopeId: string, fields: WizardField[]): Promise<boolean> {
    // Some saves are not waited for (placing a field), so a thrown one is caught here.
    const result = await saveFieldsAction({ envelopeId, fields: fieldInputs(fields) }).catch(() => null);
    if (!result) {
      store.setError("The fields could not be saved. Check your connection and try again.");
      return false;
    }
    if (!result.ok) {
      store.setError(formSummaryText(result, []) || result.error);
      return false;
    }
    setProblems(result.problems);
    setWarnings(result.warnings);
    setChecked(true);
    store.markSaved({ fields });
    return true;
  }

  function setFields(fields: WizardField[], save: boolean) {
    store.setState((previous) => ({ ...previous, fields }));
    if (save && store.state.envelopeId) void persistFields(store.state.envelopeId, fields);
  }

  // Undo after Delete: restores from the newest state, and only while the field still makes sense (see restoreDeletedField).
  function restoreDeleted(field: WizardField, index: number): boolean {
    const patch = restoreDeletedField(store.latest.current, field, index);
    if (!patch) return false;
    store.latest.current = { ...store.latest.current, ...patch };
    store.setState((previous) => ({ ...previous, ...patch }));
    if (store.latest.current.envelopeId) void persistFields(store.latest.current.envelopeId, patch.fields);
    return true;
  }

  async function autoPlace(): Promise<void> {
    const envelopeId = store.state.envelopeId;
    if (!envelopeId) return;
    store.setBusy("auto");
    const result = await autoPlaceAction({ envelopeId });
    store.setBusy(null);
    if (!result.ok) return store.setError(result.error);
    store.setState((previous) => ({ ...previous, fields: result.fields }));
    store.markSaved({ fields: result.fields });
    void validateNow(envelopeId);
  }

  async function nextFromFields(): Promise<void> {
    const { state } = store;
    if (!state.envelopeId) return;
    store.setBusy("save");
    const ok = await persistFields(state.envelopeId, state.fields);
    store.setBusy(null);
    if (!ok) return;
    store.setState((previous) => {
      const wording = defaultWording(previous);
      return {
        ...previous,
        delivery: {
          ...previous.delivery,
          subject: previous.delivery.subject || wording.subject,
          message: previous.delivery.message || wording.message,
        },
      };
    });
    deps.goTo(4);
  }

  return {
    problems,
    warnings,
    checked,
    setProblems,
    setChecked,
    validateNow,
    setFields,
    restoreDeleted,
    persistFields,
    autoPlace,
    nextFromFields,
  };
}
