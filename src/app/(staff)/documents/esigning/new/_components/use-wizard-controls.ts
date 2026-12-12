"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { addSharePointDocumentsAction } from "../actions/add-sharepoint-documents-action";
import { addDocumentAction } from "../actions/add-document-action";
import { autoPlaceAction } from "../actions/auto-place-action";
import { removeDocumentAction } from "../actions/remove-document-action";
import { renameDraftAction } from "../actions/rename-draft-action";
import { saveDeliveryAction } from "../actions/save-delivery-action";
import { setDocumentVisibilityAction } from "../actions/set-document-visibility-action";
import { updateDraftCompanyAction } from "../actions/update-draft-company-action";
import { saveFieldsAction } from "../actions/save-fields-action";
import { sendEnvelopeAction } from "../actions/send-envelope-action";
import type { SendProblem } from "../actions/send-problem";
import { uploadDocumentAction } from "../actions/upload-document-action";
import { validateEnvelopeAction } from "../actions/validate-envelope-action";
import { currentProblems } from "../_lib/current-problems";
import { applySavedRecipientIds } from "../_lib/apply-saved-recipient-ids";
import { defaultEnvelopeTitle } from "../_lib/default-title";
import { defaultWording } from "../_lib/default-wording";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";
import { fieldInputs } from "../_lib/field-inputs";
import { recipientInputs } from "../_lib/payload-inputs";
import { restoreDeletedField } from "../_lib/restore-deleted-field";
import type { DocumentPickers, PickerCompany, PrefillSource } from "../_lib/picker-types";
import type { PickedDocument } from "../_lib/picked-document";
import { stripExtension } from "../_lib/strip-extension";
import { uploadFilesInTurn } from "../_lib/upload-files-in-turn";
import { titleSaver } from "../_lib/title-saver";
import { wizardResumeHref } from "../_lib/wizard-resume-href";
import type { CopyVisibility, WizardDocument, WizardField, WizardState, WizardStepNumber } from "../_lib/wizard-types";
import { saveSignersStep } from "./save-signers-step";
import type { WizardControls } from "./wizard-controls";

export interface WizardControlsInput {
  initial: WizardState;
  pickers: DocumentPickers;
  prefill: PrefillSource | null;
  notice?: string | null;
  backHref?: string;
}

// Holds the wizard state and runs each step's saves. Every forward step saves through a server action first.
export function useWizardControls({ initial, pickers, prefill, notice = null, backHref = ESIGNING_LIST_HREF }: WizardControlsInput): WizardControls {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  // Kept apart from busy: a title saves as its field is left, and must not disable the control being clicked at that moment.
  const [savingTitle, setSavingTitle] = useState(false);
  const [error, setError] = useState<string | null>(notice);
  const [problems, setProblems] = useState<SendProblem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [uploadFailures, setUploadFailures] = useState<string[]>([]);

  // The newest state, for callbacks that outlive a render (the Undo toast).
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  const update = (patch: Partial<WizardState>) => setState((previous) => ({ ...previous, ...patch }));

  // Set once the person has left the wizard, so work still running does not pull them back.
  const left = useRef(false);
  useEffect(() => {
    left.current = false;
    return () => {
      left.current = true;
    };
  }, []);

  // Made once, so overlapping title edits share one queue. It only touches the state setters, which never change.
  const [saveTitle] = useState(() =>
    titleSaver({
      save: renameDraftAction,
      busy: setSavingTitle,
      fail: setError,
      saved: (title) => setState((previous) => ({ ...previous, title })),
    }),
  );

  async function renameTitle(title: string): Promise<void> {
    if (state.envelopeId) await saveTitle(state.envelopeId, title, state.title);
  }

  // Resume through the URL once a draft exists, so a refresh reopens it. Written once per draft: several uploads share one.
  const resumed = useRef(initial.envelopeId);
  function resumeWith(envelopeId: string) {
    if (left.current || resumed.current === envelopeId) return;
    resumed.current = envelopeId;
    router.replace(wizardResumeHref(envelopeId, backHref), { scroll: false });
  }

  function adopt(envelopeId: string, document: WizardDocument, companyId: string | null, companyName: string | null, name: string) {
    setState((previous) => ({
      ...previous,
      envelopeId,
      companyId,
      companyName,
      title: previous.title || defaultEnvelopeTitle([name]),
      documents: [...previous.documents, document],
      signers: previous.signers.map((signer) => ({
        ...signer,
        documentIds: [...signer.documentIds, document.envelopeDocumentId],
      })),
    }));
    resumeWith(envelopeId);
  }

  async function addPicked(pick: PickedDocument, adoptCompany = false): Promise<boolean> {
    setBusy("add");
    setError(null);
    setUploadFailures([]);
    const companyId = adoptCompany && pick.companyId ? pick.companyId : state.companyId;
    const companyName = adoptCompany && pick.companyId ? pick.companyName : state.companyName;
    const result = await addDocumentAction({
      envelopeId: state.envelopeId,
      companyId,
      source: pick.source,
      documentId: pick.id,
      name: pick.name,
    });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      if (result.envelopeId) resumeWith(result.envelopeId);
      return false;
    }
    adopt(
      result.envelopeId,
      {
        envelopeDocumentId: result.envelopeDocumentId,
        name: stripExtension(pick.name),
        pageCount: result.pageCount,
        sourceLabel: pick.source === "VAULT" ? "Document vault" : "Generated",
        sourceId: pick.id,
        visibility: "EVERYONE",
      },
      companyId,
      companyName,
      pick.name,
    );
    return true;
  }

  async function uploadFiles(files: File[]): Promise<void> {
    setError(null);
    setUploadFailures([]);
    setBusy("upload");
    const failures = await uploadFilesInTurn({
      files,
      envelopeId: state.envelopeId,
      companyId: state.companyId,
      upload: uploadDocumentAction,
      onDraft: resumeWith,
      stopped: () => left.current,
      onAdded: (added) =>
        adopt(
          added.envelopeId,
          {
            envelopeDocumentId: added.envelopeDocumentId,
            name: stripExtension(added.name),
            pageCount: added.pageCount,
            sourceLabel: "Upload",
            sourceId: null,
            visibility: "EVERYONE",
          },
          state.companyId,
          state.companyName,
          added.name,
        ),
    });
    setUploadFailures(failures);
    setBusy(null);
  }

  async function addFromSharePoint(items: { id: string; name: string }[]): Promise<void> {
    setBusy("add");
    setError(null);
    setUploadFailures([]);
    const result = await addSharePointDocumentsAction({ envelopeId: state.envelopeId, companyId: state.companyId, itemIds: items.map((item) => item.id) });
    setBusy(null);
    if (!result.ok) {
      setError(result.error);
      if (result.envelopeId) resumeWith(result.envelopeId);
      return;
    }
    for (const doc of result.added) {
      adopt(result.envelopeId, { envelopeDocumentId: doc.envelopeDocumentId, name: stripExtension(doc.name), pageCount: doc.pageCount, sourceLabel: "SharePoint", sourceId: doc.itemId, visibility: "EVERYONE" }, state.companyId, state.companyName, doc.name);
    }
    if (result.failed.length > 0) setError(result.failed.map((f) => f.name + ": " + f.error).join(" "));
  }

  async function removeDocument(envelopeDocumentId: string): Promise<void> {
    if (!state.envelopeId) return;
    setBusy("remove");
    const result = await removeDocumentAction({ envelopeId: state.envelopeId, envelopeDocumentId });
    setBusy(null);
    if (!result.ok) return setError(result.error);
    setState((previous) => ({
      ...previous,
      documents: previous.documents.filter((document) => document.envelopeDocumentId !== envelopeDocumentId),
      fields: previous.fields.filter((field) => field.documentId !== envelopeDocumentId),
      signers: previous.signers.map((signer) => ({
        ...signer,
        documentIds: signer.documentIds.filter((id) => id !== envelopeDocumentId),
      })),
      documentIndex: 0,
    }));
  }

  // Picks the company. On a saved draft the change is stored first, so a refresh keeps it.
  async function changeCompany(company: PickerCompany | null): Promise<void> {
    const next = { companyId: company?.id ?? null, companyName: company?.name ?? null };
    if (!state.envelopeId) return update(next);
    if (next.companyId === state.companyId) return;
    setBusy("company");
    setError(null);
    const result = await updateDraftCompanyAction({ envelopeId: state.envelopeId, companyId: next.companyId });
    setBusy(null);
    if (!result.ok) return setError(result.error);
    update(next);
  }

  // Saves who gets the signed copy of one document.
  async function setVisibility(envelopeDocumentId: string, visibility: CopyVisibility): Promise<void> {
    if (!state.envelopeId) return;
    setBusy("visibility");
    setError(null);
    const result = await setDocumentVisibilityAction({ envelopeId: state.envelopeId, envelopeDocumentId, visibility });
    setBusy(null);
    if (!result.ok) return setError(result.error);
    setState((previous) => ({
      ...previous,
      documents: previous.documents.map((document) =>
        document.envelopeDocumentId === envelopeDocumentId ? { ...document, visibility } : document,
      ),
    }));
  }

  async function validateNow(envelopeId: string) {
    const result = await validateEnvelopeAction({ envelopeId });
    if (result.ok) {
      setProblems(result.problems);
      setWarnings(result.warnings);
      setChecked(true);
    }
  }

  function goTo(step: WizardStepNumber) {
    setError(null);
    setUploadFailures([]);
    update({ step });
    window.scrollTo(0, 0);
    if (step === 3 && state.envelopeId) void validateNow(state.envelopeId);
  }

  // The stepper. Moving back is free; moving forward runs the save of the step being left.
  async function stepTo(target: WizardStepNumber): Promise<void> {
    // Not while files are being added or a step is saving: the person would leave work that is not finished.
    if (busy !== null || target === state.step) return;
    if (target < state.step) return goTo(target);
    if (target !== state.step + 1) return;
    if (state.step === 1) return goTo(2);
    if (state.step === 2) return nextFromSigners();
    if (state.step === 3) return nextFromFields();
    if (state.step === 4) return nextFromDelivery();
  }

  async function nextFromSigners(): Promise<void> {
    if (!state.envelopeId) return;
    setBusy("save");
    setError(null);
    const saved = await saveSignersStep(state.envelopeId, state);
    setBusy(null);
    if (!saved.ok) return setError(saved.error);
    setState((previous) => ({ ...previous, ...applySavedRecipientIds(previous, saved.ids) }));
    goTo(3);
  }

  function setFields(fields: WizardField[], save: boolean) {
    setState((previous) => ({ ...previous, fields }));
    if (save && state.envelopeId) void persistFields(state.envelopeId, fields);
  }

  // Undo after Delete: restores from the newest state, and only while the field still makes sense (see restoreDeletedField).
  function restoreDeleted(field: WizardField, index: number): boolean {
    const patch = restoreDeletedField(latest.current, field, index);
    if (!patch) return false;
    latest.current = { ...latest.current, ...patch };
    setState((previous) => ({ ...previous, ...patch }));
    if (latest.current.envelopeId) void persistFields(latest.current.envelopeId, patch.fields);
    return true;
  }

  async function persistFields(envelopeId: string, fields: WizardField[]): Promise<boolean> {
    const result = await saveFieldsAction({ envelopeId, fields: fieldInputs(fields) });
    if (!result.ok) {
      setError(formSummaryText(result, []) || result.error);
      return false;
    }
    setProblems(result.problems);
    setWarnings(result.warnings);
    setChecked(true);
    return true;
  }

  async function autoPlace(): Promise<void> {
    if (!state.envelopeId) return;
    setBusy("auto");
    const result = await autoPlaceAction({ envelopeId: state.envelopeId });
    setBusy(null);
    if (!result.ok) return setError(result.error);
    setState((previous) => ({ ...previous, fields: result.fields }));
    void validateNow(state.envelopeId);
  }

  async function nextFromFields(): Promise<void> {
    if (!state.envelopeId) return;
    setBusy("save");
    const ok = await persistFields(state.envelopeId, state.fields);
    setBusy(null);
    if (!ok) return;
    setState((previous) => {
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
    goTo(4);
  }

  async function nextFromDelivery(): Promise<void> {
    if (!state.envelopeId) return;
    setBusy("save");
    setError(null);
    const result = await saveDeliveryAction({
      envelopeId: state.envelopeId,
      signingOrder: state.order,
      recipients: recipientInputs(state.signers, state.copyTo, state.delivery.access),
      delivery: state.delivery,
    });
    setBusy(null);
    if (!result.ok) return setError(formSummaryText(result, []) || result.error);
    goTo(5);
    void validateNow(state.envelopeId);
  }

  async function send(mode: "draft" | "send"): Promise<void> {
    if (!state.envelopeId) return;
    setBusy(mode);
    setError(null);
    const result = await sendEnvelopeAction({
      envelopeId: state.envelopeId,
      mode,
      signingOrder: state.order,
      recipients: recipientInputs(state.signers, state.copyTo, state.delivery.access),
      delivery: state.delivery,
    });
    setBusy(null);
    if (!result.ok) return setError(formSummaryText(result, []) || result.error);
    if (!result.sent && mode === "send") {
      setProblems(result.problems);
      setChecked(true);
      return;
    }
    const query = [
      result.emailFailed.length > 0 ? "emailFailed=" + result.emailFailed.join(",") : "",
      result.emailMaybeSent.length > 0 ? "emailMaybeSent=" + result.emailMaybeSent.join(",") : "",
    ].filter(Boolean);
    router.push("/documents/esigning/" + state.envelopeId + (query.length > 0 ? "?" + query.join("&") : ""));
  }

  return {
    state,
    pickers,
    busy,
    savingTitle,
    error,
    // The email rules follow the settings on screen, not the last save.
    problems: currentProblems(problems, state),
    warnings,
    checked,
    prefill,
    update,
    setError,
    addPicked,
    uploadFiles,
    uploadFailures,
    addFromSharePoint,
    removeDocument,
    changeCompany,
    renameTitle,
    setVisibility,
    goTo,
    stepTo,
    nextFromSigners,
    setFields,
    restoreDeleted,
    autoPlace,
    nextFromFields,
    nextFromDelivery,
    send,
  };
}
