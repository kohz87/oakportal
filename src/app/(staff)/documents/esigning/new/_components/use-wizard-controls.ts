"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { renameDraftAction } from "../actions/rename-draft-action";
import { addSigner, type SignerInput } from "../_lib/add-signer";
import { currentProblems } from "../_lib/current-problems";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";
import { guardAction } from "../_lib/guard-action";
import type { DocumentPickers, PrefillSource } from "../_lib/picker-types";
import { titleSaver } from "../_lib/title-saver";
import { unsavedParts } from "../_lib/unsaved-parts";
import { wizardResumeHref } from "../_lib/wizard-resume-href";
import type { WizardSigner, WizardState, WizardStepNumber } from "../_lib/wizard-types";
import { useSaveAndExit } from "./use-save-and-exit";
import { useStepDelivery } from "./use-step-delivery";
import { useStepDocuments } from "./use-step-documents";
import { useStepFields } from "./use-step-fields";
import { useStepSigners } from "./use-step-signers";
import type { WizardControls } from "./wizard-controls";
import type { WizardStore } from "./wizard-store";

export interface WizardControlsInput {
  initial: WizardState;
  pickers: DocumentPickers;
  prefill: PrefillSource | null;
  notice?: string | null;
  backHref?: string;
}

// Holds the wizard state and puts the step hooks together. Every forward step saves through a server action first.
export function useWizardControls({ initial, pickers, prefill, notice = null, backHref = ESIGNING_LIST_HREF }: WizardControlsInput): WizardControls {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(initial);
  // The last state the server is known to hold; what differs from it has not been saved yet.
  const [saved, setSaved] = useState<WizardState>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  // Kept apart from busy: a title saves as its field is left, and must not disable the control being clicked at that moment.
  const [savingTitle, setSavingTitle] = useState(false);
  const [error, setError] = useState<string | null>(notice);
  // Things typed in a form but not added yet (a CC address, a signer by hand, an open edit), by form.
  const [pendingKeys, setPendingKeys] = useState<string[]>([]);

  // The newest state, for callbacks that outlive a render (the Undo toast).
  const latest = useRef(state);
  useEffect(() => {
    latest.current = state;
  });

  const update = (patch: Partial<WizardState>) => setState((previous) => ({ ...previous, ...patch }));
  // The same for the saved state, which is read after awaits.
  const savedLatest = useRef(saved);
  useEffect(() => {
    savedLatest.current = saved;
  });
  const markSaved: WizardStore["markSaved"] = (patch) => {
    const apply = (previous: WizardState) => ({ ...previous, ...(typeof patch === "function" ? patch(previous) : patch) });
    savedLatest.current = apply(savedLatest.current);
    setSaved(apply);
  };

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
      // Only the record of what is stored: the box may hold more typing by now.
      saved: (title) => {
        savedLatest.current = { ...savedLatest.current, title };
        setSaved((previous) => ({ ...previous, title }));
      },
    }),
  );

  const storeTitle = (envelopeId: string, title: string) => saveTitle(envelopeId, title, savedLatest.current.title);
  async function renameTitle(title: string): Promise<void> {
    if (state.envelopeId) await storeTitle(state.envelopeId, title);
  }

  // Nothing moves forward or is sent while the title on screen is not the stored one; a refusal stays on screen.
  async function titleStored(): Promise<boolean> {
    const { envelopeId, title } = latest.current;
    if (!envelopeId) return true;
    setBusy("save");
    const stored = await storeTitle(envelopeId, title);
    setBusy(null);
    return stored;
  }
  const afterTitle = (action: () => Promise<void>) => async () => {
    if (await titleStored()) await action();
  };

  // Resume through the URL once a draft exists, so a refresh reopens it. Written once per draft: several uploads share one.
  const resumed = useRef(initial.envelopeId);
  function resumeWith(envelopeId: string) {
    if (left.current || resumed.current === envelopeId) return;
    resumed.current = envelopeId;
    router.replace(wizardResumeHref(envelopeId, backHref), { scroll: false });
  }

  const store: WizardStore = { state, setState, update, latest, left, busy, setBusy, setError, markSaved, saveTitle: storeTitle };
  const fields = useStepFields(store, { goTo });
  const signers = useStepSigners(store, { goTo });
  const delivery = useStepDelivery(store, { goTo, validateNow: fields.validateNow, setProblems: fields.setProblems, setChecked: fields.setChecked });
  const documents = useStepDocuments(store, { resumeWith });
  const exit = useSaveAndExit(store, { backHref, companyPicked: state.companyId !== initial.companyId, saved, persistFields: fields.persistFields, push: (href) => router.push(href) });

  function goTo(step: WizardStepNumber) {
    setError(null);
    documents.setUploadFailures([]);
    fields.resetHistory();
    update({ step });
    window.scrollTo(0, 0);
    if (step === 3 && state.envelopeId) void fields.validateNow(state.envelopeId);
  }

  // The stepper. Moving back is free; moving forward runs the save of the step being left.
  async function stepTo(target: WizardStepNumber): Promise<void> {
    // Not while files are being added or a step is saving: the person would leave work that is not finished.
    if (busy !== null || target === state.step) return;
    if (target < state.step) return goTo(target);
    if (target !== state.step + 1 || !(await titleStored())) return;
    if (state.step === 1) return goTo(2);
    if (state.step === 2) return signers.nextFromSigners();
    if (state.step === 3) return fields.nextFromFields();
    if (state.step === 4) return delivery.nextFromDelivery();
  }

  // Adds to whatever the list is by then, so several adds (or an add after a slow save) never drop one another.
  function addSigners(inputs: SignerInput[]): void {
    setState((previous) => ({ ...previous, signers: inputs.reduce((list, input) => addSigner(list, input), previous.signers) }));
  }

  function editSigner(signerId: string, patch: Partial<WizardSigner>): void {
    setState((previous) => ({ ...previous, signers: previous.signers.map((signer) => (signer.id === signerId ? { ...signer, ...patch } : signer)) }));
  }

  const setPending = (key: string, on: boolean) =>
    setPendingKeys((previous) => (previous.includes(key) === on ? previous : on ? [...previous, key] : previous.filter((item) => item !== key)));
  const hasPending = pendingKeys.length > 0;
  // An action that throws (the connection dropped) leaves the wizard usable, with a plain message.
  const guarded = <A extends unknown[], R>(action: (...args: A) => Promise<R>, fallback: R) =>
    guardAction(action, () => {
      setBusy(null);
      setError("That did not go through. Check your connection and try again.");
    }, fallback);
  const dirty =
    hasPending || (!state.envelopeId && (state.title.trim() !== "" || state.companyId !== initial.companyId)) || (state.envelopeId !== null && Object.values(unsavedParts(saved, state)).some(Boolean));

  return {
    state,
    pickers,
    busy,
    savingTitle,
    titleUnsaved: state.envelopeId !== null && saved.title.trim() !== state.title.trim(),
    error,
    // The email rules follow the settings on screen, not the last save.
    problems: currentProblems(fields.problems, state),
    warnings: fields.warnings,
    checked: fields.checked,
    prefill,
    update,
    setError,
    dirty,
    hasPending,
    setPending,
    addSigners,
    editSigner,
    saveAndExit: guarded(exit.saveAndExit, undefined),
    addPicked: guarded(documents.addPicked, false),
    uploadFiles: guarded(documents.uploadFiles, undefined),
    uploadFailures: documents.uploadFailures,
    uploadProgress: documents.uploadProgress,
    addFromSharePoint: guarded(documents.addFromSharePoint, undefined),
    removeDocument: guarded(documents.removeDocument, undefined),
    moveDocument: guarded(documents.moveDocument, undefined),
    changeCompany: guarded(documents.changeCompany, undefined),
    companyChoice: documents.companyChoice,
    confirmCompany: guarded(documents.confirmCompany, undefined),
    cancelCompany: documents.cancelCompany,
    note: documents.note,
    renameTitle,
    setVisibility: guarded(delivery.setVisibility, undefined),
    goTo,
    stepTo: guarded(stepTo, undefined),
    nextFromSigners: guarded(afterTitle(signers.nextFromSigners), undefined),
    setFields: fields.setFields,
    restoreDeleted: fields.restoreDeleted,
    latestFields: () => latest.current.fields,
    undo: fields.undo,
    redo: fields.redo,
    canUndo: fields.canUndo,
    canRedo: fields.canRedo,
    autoPlace: guarded(fields.autoPlace, undefined),
    nextFromFields: guarded(afterTitle(fields.nextFromFields), undefined),
    nextFromDelivery: guarded(afterTitle(delivery.nextFromDelivery), undefined),
    send: guarded(afterTitle(delivery.send), undefined),
  };
}
