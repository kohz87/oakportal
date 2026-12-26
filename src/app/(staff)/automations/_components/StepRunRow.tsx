import Link from "next/link";
import { Pill } from "@/components/ui";
import type { CompanyPickerChoice } from "../../_shared/CompanyPicker";
import { stepStateText } from "../_lib/step-state-text";
import { ChooseCompanyForStep } from "./ChooseCompanyForStep";
import { ChooseTemplateForStep } from "./ChooseTemplateForStep";
import { DismissStepButton } from "./DismissStepButton";
import { RetryStepButton } from "./RetryStepButton";

export interface StepRunRowProps {
  step: {
    id: string;
    position: number;
    actionLabel: string;
    status: string;
    attempts: number;
    lastError: string | null;
    resolutionNote: string | null;
    finishedAtText: string | null;
    needsInput?: string | null;
    // The companies to choose from, when the step waits for one and the viewer may choose.
    companies?: readonly CompanyPickerChoice[] | null;
    // The templates to choose from, when the template of the step is gone and the viewer may choose.
    templates?: readonly { id: string; name: string }[] | null;
    // What a finished step made, with a link to it when the viewer may see it.
    output?: { text: string; href: string | null } | null;
  };
  canApprove: boolean;
  /** False when the automation is archived: its steps can be dismissed but not run again. */
  canRetry?: boolean;
  /** True when the automation is paused: a waiting step stays waiting until it is turned on again. */
  paused?: boolean;
}

// One step on the run timeline: its number, what it does, its state in words, the tries so far, the last error in plain words, and (for a step
// that needs attention, with permission) Retry and Dismiss, "Choose company" when it waits for one, and "Choose template" when its own is gone.
export function StepRunRow({ step, canApprove, canRetry = true, paused = false }: StepRunRowProps) {
  const state = stepStateText(step.status);
  const needsAttention = step.status === "NEEDS_ATTENTION";
  const waits = paused && (step.status === "PENDING" || step.status === "FAILED_RETRYABLE" || (needsAttention && canApprove && canRetry));
  return (
    <li className="stack">
      <div className="row-center">
        <b>
          {step.position + 1}. {step.actionLabel}
        </b>
        <Pill tone={state.tone}>{state.label}</Pill>
        {step.attempts > 0 ? <span className="foot-note">Tried {step.attempts} {step.attempts === 1 ? "time" : "times"}</span> : null}
        {step.finishedAtText ? <span className="foot-note">{step.finishedAtText}</span> : null}
      </div>
      {step.lastError ? <p className="form-error">{step.lastError}</p> : null}
      {step.resolutionNote ? <p className="foot-note">Dismissed with this note: {step.resolutionNote}</p> : null}
      {step.output ? <p className="foot-note">{step.output.href ? <Link href={step.output.href}>{step.output.text}</Link> : step.output.text}</p> : null}
      {waits ? <p className="foot-note">{needsAttention ? "This automation is paused. If you retry this step, it waits. It runs when the automation is turned on again." : "It runs when the automation is turned on again."}</p> : null}
      {needsAttention && canApprove && canRetry && step.needsInput === "company" && step.companies ? <ChooseCompanyForStep stepRunId={step.id} companies={step.companies} /> : null}
      {needsAttention && canApprove && canRetry && step.needsInput === "company" && step.companies === null ? (
        <p className="foot-note">You need permission to read companies to pick the company for this step.</p>
      ) : null}
      {needsAttention && canApprove && canRetry && step.needsInput === "template" && step.templates ? <ChooseTemplateForStep stepRunId={step.id} templates={step.templates} /> : null}
      {needsAttention && canApprove && canRetry && step.needsInput === "template" && step.templates === null ? (
        <p className="foot-note">You need permission to read templates to pick another for this step.</p>
      ) : null}
      {needsAttention && canApprove ? (
        <div className="row-center">
          {canRetry ? <RetryStepButton stepRunId={step.id} /> : null}
          <DismissStepButton stepRunId={step.id} />
        </div>
      ) : null}
    </li>
  );
}
