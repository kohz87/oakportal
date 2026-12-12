"use client";

import { useRef, useState } from "react";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { autoPlaceAction } from "../actions/auto-place-action";
import { saveFieldsAction } from "../actions/save-fields-action";
import type { SendProblem } from "../actions/send-problem";
import { validateEnvelopeAction } from "../actions/validate-envelope-action";
import { changedField } from "../_lib/changed-field";
import { defaultWording } from "../_lib/default-wording";
import { fieldInputs } from "../_lib/field-inputs";
import { keepFieldKeys } from "../_lib/keep-field-keys";
import { restoreDeletedField } from "../_lib/restore-deleted-field";
import type { WizardField, WizardState, WizardStepNumber } from "../_lib/wizard-types";
import { useFieldHistory } from "./use-field-history";
import type { WizardStore } from "./wizard-store";

export interface StepFieldsDeps {
  goTo(step: WizardStepNumber): void;
}

// Step 3: the fields placed on each document, their checks, auto-placing, and the save before step 4.
export function useStepFields(store: WizardStore, deps: StepFieldsDeps) {
  const [problems, setProblems] = useState<SendProblem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const history = useFieldHistory();
  // Auto-place answers with the whole list, which replaces the one on screen, so no edit is taken while it runs.
  const placing = useRef(false);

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

  // Puts a new list on screen. latest is set at once, so a key press before the next render reads this list.
  function showFields(fields: WizardField[], patch: Partial<WizardState> = {}) {
    store.latest.current = { ...store.latest.current, ...patch, fields };
    store.setState((previous) => ({ ...previous, ...patch, fields }));
  }

  // An edit that is not saved yet (a drag, typing a name) is remembered; the save that ends it is one undo step.
  function setFields(fields: WizardField[], save: boolean) {
    if (placing.current) return;
    const before = store.latest.current.fields;
    if (save) history.commit(before, fields);
    else history.touch(before);
    showFields(fields);
    if (save && store.state.envelopeId) void persistFields(store.state.envelopeId, fields);
  }

  // Undo after Delete: restores from the newest state, and only while the field still makes sense (see restoreDeletedField).
  function restoreDeleted(field: WizardField, index: number): boolean {
    if (placing.current) return false;
    const patch = restoreDeletedField(store.latest.current, field, index);
    if (!patch) return false;
    history.commit(store.latest.current.fields, patch.fields);
    showFields(patch.fields, patch);
    if (store.latest.current.envelopeId) void persistFields(store.latest.current.envelopeId, patch.fields);
    return true;
  }

  // Undo or redo: the view goes to the field that changed, and the list is saved like any edit.
  function stepHistory(direction: "undo" | "redo") {
    if (placing.current) return;
    const before = store.latest.current.fields;
    const fields = history[direction](before);
    if (!fields) return;
    const changed = changedField(before, fields);
    const documentIndex = store.latest.current.documents.findIndex((item) => item.envelopeDocumentId === changed?.documentId);
    showFields(fields, changed && documentIndex >= 0 ? { documentIndex, page: changed.page, selectedFieldKey: changed.key } : {});
    if (store.latest.current.envelopeId) void persistFields(store.latest.current.envelopeId, fields);
  }

  async function autoPlace(): Promise<void> {
    const envelopeId = store.state.envelopeId;
    if (!envelopeId || placing.current) return;
    placing.current = true;
    store.setBusy("auto");
    const result = await autoPlaceAction({ envelopeId }).catch(() => null);
    placing.current = false;
    store.setBusy(null);
    if (!result) return store.setError("The signature blocks could not be placed. Check your connection and try again.");
    if (!result.ok) return store.setError(result.error);
    // Fields that were already there keep their keys, so a run that adds nothing leaves nothing to undo.
    const fields = keepFieldKeys(store.latest.current.fields, result.fields);
    history.commit(store.latest.current.fields, fields);
    showFields(fields);
    store.markSaved({ fields });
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
    undo: () => stepHistory("undo"),
    redo: () => stepHistory("redo"),
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    resetHistory: history.reset,
    persistFields,
    autoPlace,
    nextFromFields,
  };
}
