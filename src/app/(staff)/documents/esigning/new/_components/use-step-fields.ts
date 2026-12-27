"use client";

import { useRef, useState } from "react";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { autoPlaceAction } from "../actions/auto-place-action";
import { placeWaitingFieldsAction } from "../actions/place-waiting-fields-action";
import { saveFieldsAction } from "../actions/save-fields-action";
import type { SendProblem } from "../actions/send-problem";
import { validateEnvelopeAction } from "../actions/validate-envelope-action";
import { changedField } from "../_lib/changed-field";
import { documentHashes } from "../_lib/document-hashes";
import { fieldInputs } from "../_lib/field-inputs";
import { keepFieldKeys } from "../_lib/keep-field-keys";
import { restoreDeletedField } from "../_lib/restore-deleted-field";
import { signatureBlockFields, type WizardSignatureBlock } from "../_lib/signature-block-fields";
import type { WizardField, WizardState } from "../_lib/wizard-types";
import { withoutBlockFields } from "../_lib/without-block-fields";
import { useFieldHistory } from "./use-field-history";
import type { WizardStore } from "./wizard-store";

// Step 3: the fields placed on each document, their checks, auto-placing and saving.
export function useStepFields(store: WizardStore) {
  const [problems, setProblems] = useState<SendProblem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  // Signature blocks of the documents that have no signature box yet, as of the last save or check.
  const [blocks, setBlocks] = useState<WizardSignatureBlock[]>([]);
  const [checked, setChecked] = useState(false);
  // Said when the step opens: that the fields were placed by guess, or how they were just now.
  const [placesNote, setPlacesNote] = useState<string | null>(store.state.placesSuggested ? "These places are suggested. Check each one before you send." : null);
  const history = useFieldHistory();
  // Auto-place answers with the whole list, which replaces the one on screen, so no edit is taken while it runs.
  const placing = useRef(false);

  async function validateNow(envelopeId: string) {
    const result = await validateEnvelopeAction({ envelopeId });
    if (result.ok) {
      setProblems(result.problems);
      setWarnings(result.warnings);
      setBlocks(result.blocks ?? []);
      setChecked(true);
    }
  }

  // Saves the fields as they are now. A save that fails keeps the page and sets the message.
  async function persistFields(envelopeId: string, fields: WizardField[]): Promise<boolean> {
    // Some saves are not waited for (placing a field), so a thrown one is caught here.
    const result = await saveFieldsAction({ envelopeId, seen: documentHashes(store.latest.current.documents), fields: fieldInputs(fields) }).catch(() => null);
    if (!result) {
      store.failSave();
      store.setError("The fields could not be saved. Check your connection and try again.");
      return false;
    }
    if (!result.ok) {
      store.failSave();
      store.setError(formSummaryText(result, []) || result.error);
      return false;
    }
    setProblems(result.problems);
    setWarnings(result.warnings);
    setBlocks(result.blocks ?? []);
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

  // A person says who signs a block: its fields are placed on its lines, in place of any that are there, as one undo step.
  function assignBlock(block: WizardSignatureBlock, signerId: string) {
    setBlocks((previous) => previous.filter((one) => one !== block));
    setFields([...withoutBlockFields(store.latest.current.fields, block), ...signatureBlockFields(block, signerId)], true);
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

  // Returns the line that says what was placed, or null when nothing ran (the error is shown instead). waiting: the once for an envelope that had no signers when it was made ready
  // elsewhere, right after step 2 was saved, so there is nothing on screen to save first.
  async function autoPlace(waiting = false): Promise<string | null> {
    const envelopeId = store.state.envelopeId;
    if (!envelopeId || placing.current) return null;
    placing.current = true;
    store.setBusy("auto");
    // The answer replaces the list, so what is on screen is saved first (a field still being saved would otherwise be lost).
    const saved = waiting || (await persistFields(envelopeId, store.latest.current.fields));
    const result = saved ? await (waiting ? placeWaitingFieldsAction({ envelopeId }) : autoPlaceAction({ envelopeId })).catch(() => null) : null;
    placing.current = false;
    store.setBusy(null);
    if (!saved) return null;
    if (!result || !result.ok) {
      store.setError(result ? result.error : "The signature blocks could not be placed. Check your connection and try again.");
      return null;
    }
    // Fields that were already there keep their keys, so a run that adds nothing leaves nothing to undo.
    const fields = keepFieldKeys(store.latest.current.fields, result.fields);
    history.commit(store.latest.current.fields, fields);
    showFields(fields);
    store.markSaved({ fields });
    void validateNow(envelopeId);
    if (waiting) setPlacesNote(result.notice);
    return result.notice;
  }

  return {
    problems,
    warnings,
    checked,
    blocks,
    assignBlock,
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
    autoPlace: () => autoPlace(),
    placeWaiting: () => autoPlace(true),
    placesNote,
  };
}
