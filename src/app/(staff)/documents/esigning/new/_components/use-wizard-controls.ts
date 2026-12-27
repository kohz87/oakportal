"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { renameDraftAction } from "../actions/rename-draft-action";
import { addSigner, type SignerInput } from "../_lib/add-signer";
import { canOpenStep } from "../_lib/can-open-step";
import { currentProblems } from "../_lib/current-problems";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";
import { guardAction } from "../_lib/guard-action";
import type { DocumentPickers, PrefillSource } from "../_lib/picker-types";
import { sourceLabel } from "../_lib/source-label";
import { titleSaver } from "../_lib/title-saver";
import { unsavedParts } from "../_lib/unsaved-parts";
import { wizardResumeHref } from "../_lib/wizard-resume-href";
import { withDefaultWording } from "../_lib/with-default-wording";
import type { WizardSigner, WizardState, WizardStepNumber } from "../_lib/wizard-types";
import { saveDraftParts } from "./save-draft-parts";
import { useAlwaysCc } from "./use-always-cc";
import { useSaveAndExit } from "./use-save-and-exit";
import { useStepDelivery } from "./use-step-delivery";
import { useStepDocuments } from "./use-step-documents";
import { useStepFields } from "./use-step-fields";
import type { WizardControls } from "./wizard-controls";
import type { WizardStore } from "./wizard-store";

export interface WizardControlsInput {
  initial: WizardState;
  pickers: DocumentPickers;
  prefill: PrefillSource | null;
  notice?: string | null;
  backHref?: string;
}

// Holds the wizard state and puts the step hooks together. Every move between steps saves what changed through a server action first.
export function useWizardControls({ initial, pickers, prefill, notice = null, backHref = ESIGNING_LIST_HREF }: WizardControlsInput): WizardControls {
  const router = useRouter();
  const [state, setState] = useState<WizardState>(initial);
  // The last state the server is known to hold; what differs from it has not been saved yet.
  const [saved, setSaved] = useState<WizardState>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  // Kept apart from busy: a title saves as its field is left, and must not disable the control being clicked at that moment.
  const [savingTitle, setSavingTitle] = useState(false);
  const [error, setError] = useState<string | null>(notice);
  // Things typed in a form but not added yet (a signer by hand, an open edit), by form.
  const [pendingKeys, setPendingKeys] = useState<string[]>([]);
  // When something of this draft was last stored, for "Draft saved 14:05"; null until the first save since the wizard opened.
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  // The last save was refused or could not be sent; an error about anything else does not set it.
  const [saveFailed, setSaveFailed] = useState(false);
  const alwaysCc = useAlwaysCc(pickers.alwaysCc);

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
    setSavedAt(new Date());
    setSaveFailed(false);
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
      // A null message clears the last refusal, at the start of a new save.
      fail: (message) => {
        setError(message);
        setSaveFailed(message !== null);
      },
      // Only the record of what is stored: the box may hold more typing by now.
      saved: (title) => {
        savedLatest.current = { ...savedLatest.current, title };
        setSaved((previous) => ({ ...previous, title }));
        setSavedAt(new Date());
        setSaveFailed(false);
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

  const store: WizardStore = { state, setState, update, latest, left, busy, setBusy, setError, markSaved, saveTitle: storeTitle, failSave: () => setSaveFailed(true) };
  const fields = useStepFields(store);
  const delivery = useStepDelivery(store, { setProblems: fields.setProblems, setChecked: fields.setChecked });
  const documents = useStepDocuments(store, { resumeWith });
  const exit = useSaveAndExit(store, { backHref, companyPicked: state.companyId !== initial.companyId, saved, persistFields: fields.persistFields, push: (href) => router.push(href) });

  // The steps that show what is checked. Step 2 names signature blocks nobody signs, which only a document made here has.
  const shows = (step: WizardStepNumber) => step === 3 || step === 5 || (step === 2 && latest.current.documents.some((one) => one.sourceLabel === sourceLabel("GENERATED")));
  // A draft that opens at one has it checked at once; goTo does so for every later one.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current) return;
    opened.current = true;
    if (shows(initial.step) && initial.envelopeId) void fields.validateNow(initial.envelopeId);
  });

  // Shows a step without saving. keepError leaves the message of a save that just failed on screen.
  function goTo(step: WizardStepNumber, keepError = false) {
    if (!keepError) setError(null);
    documents.setUploadFailures([]);
    fields.resetHistory();
    update({ step });
    window.scrollTo(0, 0);
    const envelopeId = latest.current.envelopeId;
    if (shows(step) && envelopeId) void fields.validateNow(envelopeId);
  }

  // The one way to move between steps (stepper, Next and Back): the draft is saved first. Forward goes to any step whose earlier
  // steps are complete. When a save is refused, a move back still goes where it was asked, and a move forward goes to the step
  // that holds the refused part (or stays); the message is shown either way.
  async function stepTo(target: WizardStepNumber): Promise<void> {
    // Not while files are being added or a step is saving: the person would leave work that is not finished.
    if (busy !== null || target === state.step) return;
    const forward = target > state.step;
    if (forward && !canOpenStep(latest.current, target)) return;
    const envelopeId = latest.current.envelopeId;
    if (!envelopeId) return goTo(target);
    // Only on the way in to step 4, and only while the saved draft has no wording yet: a box the person cleared stays cleared.
    const stored = savedLatest.current.delivery;
    if (forward && state.step < 4 && target >= 4 && stored.subject.trim() === "" && stored.message.trim() === "") {
      latest.current = withDefaultWording(latest.current);
      setState((previous) => withDefaultWording(previous));
    }
    setBusy("save");
    setError(null);
    const leavingDelivery = forward && (state.step === 4 || target === 5);
    const outcome = await saveDraftParts(store, { saved: savedLatest.current, persistFields: fields.persistFields }, envelopeId, {
      recipients: forward && state.step === 2,
      fields: forward && state.step === 3,
      delivery: leavingDelivery,
    }).catch((error: unknown) => {
      // A save that could not be sent does not hold a move back either; the message is added by the caller's guard.
      if (!forward) goTo(target, true);
      throw error;
    });
    setBusy(null);
    if (outcome.ok) {
      const placesNow = forward && state.step === 2 && state.placesWaiting === true && state.signers.length > 0;
      if (placesNow) update({ placesWaiting: false });
      goTo(target);
      if (placesNow) await fields.placeWaiting();
      return;
    }
    store.failSave();
    if (outcome.message !== null) setError(outcome.message);
    if (!forward) return goTo(target, true);
    // A refused part is put right on the step that holds it, so the move ends there; otherwise no earlier Next could get past it.
    const home = outcome.part === "title" ? null : ({ recipients: 2, fields: 3, delivery: 4 } as const)[outcome.part];
    if (home !== null && home !== state.step && canOpenStep(latest.current, home)) goTo(home, true);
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
  // The same for an action that saves the draft: a throw also means it is not saved.
  const guardedSave = <A extends unknown[]>(action: (...args: A) => Promise<void>) =>
    guarded(async (...args: A) => {
      try {
        await action(...args);
      } catch (error) {
        setSaveFailed(true);
        throw error;
      }
    }, undefined);
  const dirty =
    hasPending || (!state.envelopeId && (state.title.trim() !== "" || state.companyId !== initial.companyId)) || (state.envelopeId !== null && Object.values(unsavedParts(saved, state)).some(Boolean));

  return {
    state,
    pickers,
    busy,
    savingTitle,
    savedAt,
    unsaved: state.envelopeId !== null && Object.values(unsavedParts(saved, state)).some(Boolean),
    alwaysCc,
    saveFailed,
    error,
    // The email rules follow the settings on screen, not the last save.
    problems: currentProblems(fields.problems, state, pickers.mailOff),
    warnings: fields.warnings,
    blocks: fields.blocks,
    assignBlock: fields.assignBlock,
    checked: fields.checked,
    prefill,
    update,
    setError,
    dirty,
    hasPending,
    setPending,
    addSigners,
    editSigner,
    saveAndExit: guardedSave(exit.saveAndExit),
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
    stepTo: guardedSave(stepTo),
    setFields: fields.setFields,
    restoreDeleted: fields.restoreDeleted,
    latestFields: () => latest.current.fields,
    undo: fields.undo,
    redo: fields.redo,
    canUndo: fields.canUndo,
    canRedo: fields.canRedo,
    autoPlace: guarded(fields.autoPlace, null),
    placesNote: fields.placesNote,
    send: guarded(afterTitle(delivery.send), undefined),
  };
}
