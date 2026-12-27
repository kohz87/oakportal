"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button, ButtonLink, ConfirmDialog, PageHead, Stepper, UnsavedChangesGuard, type StepperStep } from "@/components/ui";
import { useFocusHeadingAfterBack } from "@/components/ui/use-focus-heading-after-back";
import { DOCUMENTS_CHANGED_MESSAGE } from "@/lib/esigning/documents-changed-message";
import { pageForPath } from "@/lib/nav/page-for-path";
import { exchangePendingUpload } from "../../_lib/pending-upload";
import { canOpenStep } from "../_lib/can-open-step";
import { draftSaveStatus } from "../_lib/draft-save-status";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";
import type { DocumentPickers, PrefillSource } from "../_lib/picker-types";
import { wizardNavFor } from "../_lib/wizard-nav-for";
import type { WizardState, WizardStepNumber } from "../_lib/wizard-types";
import { DiscardDraftButton } from "./DiscardDraftButton";
import { DraftSavedNote } from "./DraftSavedNote";
import { StepDelivery } from "./StepDelivery";
import { StepDocuments } from "./StepDocuments";
import { StepFields } from "./StepFields";
import { StepReview } from "./StepReview";
import { StepSigners } from "./StepSigners";
import { useWizardControls } from "./use-wizard-controls";
import { WizardNav } from "./WizardNav";

const LABELS = ["Documents", "Signers", "Place fields", "Delivery and rules", "Review and send"];

export interface NewEnvelopeWizardProps {
  initial: WizardState;
  pickers: DocumentPickers;
  prefill: PrefillSource | null;
  /** A message to show on opening, for example why the document named in the link could not be added. */
  notice?: string | null;
  /** Where the breadcrumb, Cancel and (with no Back trail) Back go: the page the person came from. */
  backHref?: string;
}

// The five-step New envelope wizard. Each step saves as it goes, so a refresh resumes through ?envelope=.
export function NewEnvelopeWizard({ initial, pickers, prefill, notice = null, backHref = ESIGNING_LIST_HREF }: NewEnvelopeWizardProps) {
  const ctl = useWizardControls({ initial, pickers, prefill, notice, backHref });
  const backLabel = pageForPath(backHref.split("?")[0])?.label ?? "Back";
  const started = useRef(false);
  useEffect(() => {
    // Always take (and so clear) a held drop on mount, even when it will not be used: files must never wait for a later wizard.
    const dropped = exchangePendingUpload(null);
    if (started.current || initial.envelopeId) return;
    started.current = true;
    if (!prefill) {
      // PDFs dropped on the e-signing list, a moment ago, start the envelope with those files.
      if (dropped) void ctl.uploadFiles(dropped);
      return;
    }
    void ctl.addPicked(
      { source: prefill.source, id: prefill.documentId, name: prefill.name, companyId: prefill.companyId, companyName: prefill.companyName },
      true,
    );
    // Runs once, when the wizard opens from a document; the controls are re-created on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { state } = ctl;
  // What is on screen can't be saved over the newer documents, so nothing is asked when the page is loaded again.
  const outdated = ctl.error?.includes(DOCUMENTS_CHANGED_MESSAGE) ?? false;
  const { areaRef, wentBack, wentNext } = useFocusHeadingAfterBack<HTMLDivElement>(state.step, ctl.busy !== null, "#wizard-documents h2");
  // The buttons are at the foot of the page and the message at its head, so bring a new message into view.
  const errorRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    errorRef.current?.scrollIntoView({ block: "nearest" });
  }, [ctl.error]);
  // What to do once the person says to leave something they typed but did not add.
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const unlessTyped = (action: () => void) => {
    if (ctl.hasPending) setLeaving(() => action);
    else action();
  };
  const mailOff = pickers.mailOff === true;
  const makesLinks = mailOff || state.delivery.method === "link";
  const nav = wizardNavFor(state, ctl.busy !== null, mailOff);
  const forward = () => {
    if (state.step === 5) return void ctl.send();
    wentNext();
    void ctl.stepTo((state.step + 1) as WizardStepNumber);
  };
  const status = draftSaveStatus({
    envelopeId: state.envelopeId,
    // Sending is said on the button, not as a save.
    saving: ctl.savingTitle || (ctl.busy !== null && ctl.busy !== "send"),
    unsaved: ctl.unsaved,
    failed: ctl.saveFailed,
  });
  const steps: StepperStep[] = LABELS.map((label, index) => {
    const n = (index + 1) as WizardStepNumber;
    const open = canOpenStep(state, n);
    // While files are being added or a step is saving, only the current step stays open.
    const waiting = open && ctl.busy !== null && n !== state.step;
    return { n, label, disabled: !open || waiting, disabledReason: waiting ? "Wait until this has finished" : undefined };
  });
  const body =
    state.step === 1 ? <StepDocuments ctl={ctl} /> :
    state.step === 2 ? <StepSigners ctl={ctl} /> :
    state.step === 3 ? <StepFields ctl={ctl} /> :
    state.step === 4 ? <StepDelivery ctl={ctl} /> :
    <StepReview ctl={ctl} />;
  return (
    <>
      <PageHead
        // From step 2 on the bar at the foot has its own Back: one Back only. The breadcrumb still leads out.
        back={state.step === 1 ? backHref : undefined}
        breadcrumb={
          <>
            <Link href={backHref}>{backLabel}</Link> / New envelope
          </>
        }
        title={state.title.trim() || "New envelope"}
        actions={state.envelopeId ? undefined : <ButtonLink href={backHref}>Cancel</ButtonLink>}
      />
      {ctl.error ? (
        <p role="alert" className="form-error full" ref={errorRef}>
          {ctl.error}
          {outdated ? (
            <>
              {" "}
              <Button size="sm" onClick={() => window.location.assign("/documents/esigning/new?envelope=" + state.envelopeId)}>
                Reload the page
              </Button>
            </>
          ) : null}
        </p>
      ) : null}
      <div className="steps-line esg-steps">
        <Stepper steps={steps} current={state.step} onStep={(n) => unlessTyped(() => void ctl.stepTo(n as WizardStepNumber))} />
      </div>
      <div className="contents" ref={areaRef}>
        {body}
      </div>
      <WizardNav
        back={nav.back}
        primaryLabel={nav.primaryLabel}
        shortLabel={nav.shortLabel}
        primaryIcon={state.step === 5 ? (makesLinks ? "link" : "send") : undefined}
        reason={nav.reason}
        busy={ctl.busy !== null}
        working={ctl.busy === "send" ? (makesLinks ? "Creating links…" : "Sending…") : undefined}
        onBack={() =>
          unlessTyped(() => {
            if (!nav.back) return;
            wentBack();
            void ctl.stepTo(nav.back);
          })
        }
        onSaveExit={() => unlessTyped(() => void ctl.saveAndExit())}
        onPrimary={() => unlessTyped(forward)}
        status={status === "none" ? undefined : <DraftSavedNote status={status} savedAt={ctl.savedAt} />}
        discard={state.envelopeId ? <DiscardDraftButton envelopeId={state.envelopeId} backHref={backHref} /> : undefined}
      />
      <UnsavedChangesGuard dirty={ctl.dirty && !outdated} />
      <ConfirmDialog
        open={leaving !== null}
        title="Leave what you typed?"
        confirmLabel="Leave it"
        cancelLabel="Keep editing"
        onCancel={() => setLeaving(null)}
        onConfirm={() => {
          leaving?.();
          setLeaving(null);
        }}
      >
        <p>You typed something that is not added yet. Leave it?</p>
      </ConfirmDialog>
    </>
  );
}
