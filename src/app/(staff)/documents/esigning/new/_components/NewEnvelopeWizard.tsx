"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { PageHead, Stepper, type StepperStep } from "@/components/ui";
import { envelopeReference } from "@/lib/labels/envelope-reference";
import { pageForPath } from "@/lib/nav/page-for-path";
import { exchangePendingUpload } from "../../_lib/pending-upload";
import { canOpenStep } from "../_lib/can-open-step";
import { ESIGNING_LIST_HREF } from "../_lib/esigning-list-href";
import type { DocumentPickers, PrefillSource } from "../_lib/picker-types";
import type { WizardState, WizardStepNumber } from "../_lib/wizard-types";
import { CancelWizardButton } from "./CancelWizardButton";
import { DraftSavedNote } from "./DraftSavedNote";
import { StepDelivery } from "./StepDelivery";
import { StepDocuments } from "./StepDocuments";
import { StepFields } from "./StepFields";
import { StepReview } from "./StepReview";
import { StepSigners } from "./StepSigners";
import { useWizardControls } from "./use-wizard-controls";

const LABELS = ["Documents", "Signers and CC", "Place fields", "Delivery and rules", "Review and send"];

export interface NewEnvelopeWizardProps {
  initial: WizardState;
  pickers: DocumentPickers;
  prefill: PrefillSource | null;
  /** A message to show on opening, for example why the document named in the link could not be added. */
  notice?: string | null;
  /** Where the breadcrumb and Cancel go: the page the person came from. */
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
        breadcrumb={
          <>
            <Link href={backHref}>{backLabel}</Link> / New envelope
          </>
        }
        title="New envelope"
        subtitle={(state.companyName ?? "Ad hoc signing, no company") + (state.envelopeId ? " · Ref " + envelopeReference(state.envelopeId) : "") + " · step " + state.step + " of 5"}
        actions={
          <>
            <DraftSavedNote
              envelopeId={state.envelopeId}
              busy={ctl.busy ?? (ctl.savingTitle ? "title" : null)}
              error={ctl.error}
              snapshot={JSON.stringify([state.title, state.order, state.signers, state.copyTo, state.delivery])}
            />
            <CancelWizardButton envelopeId={state.envelopeId} backHref={backHref} />
          </>
        }
      />
      {ctl.error ? (
        <p role="alert" className="form-error full">
          {ctl.error}
        </p>
      ) : null}
      <Stepper steps={steps} current={state.step} onStep={(n) => void ctl.stepTo(n as WizardStepNumber)} />
      {body}
    </>
  );
}
