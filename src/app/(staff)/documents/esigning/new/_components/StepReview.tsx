"use client";

import { Card } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { SendProblem } from "../actions/send-problem";
import { focusWhenShown } from "../_lib/focus-when-shown";
import { overlapNotes } from "../_lib/overlap-notes";
import { problemTarget, type ProblemTarget } from "../_lib/problem-target";
import { signerFieldSummary } from "../_lib/signer-field-summary";
import { OutboundCard } from "./OutboundCard";
import { ProblemsList } from "./ProblemsList";
import { ReviewPreviews } from "./ReviewPreviews";
import { ReviewSignersCard } from "./ReviewSignersCard";
import { ReviewSummaryCard } from "./ReviewSummaryCard";
import type { WizardControls } from "./wizard-controls";

// Step 5: page previews with the placed fields, the signers and the problems list. Sending is the wizard bar's primary button.
export function StepReview({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  // Goes to the step and place that fixes something.
  const go = (target: ProblemTarget | null) => {
    if (!target) return;
    ctl.goTo(target.step);
    ctl.update(target.patch);
    focusWhenShown(target.focusId);
  };
  const fix = (problem: SendProblem) => go(problemTarget(problem, state));
  const showPage = (documentIndex: number, page: number) =>
    go({ step: 3, patch: { documentIndex, page, selectedFieldKey: null }, focusId: "wizard-page" });
  const fixSigner = (signerId: string) => {
    if (!signerFieldSummary(state.fields, signerId).hasSignature) return fix({ code: "SIGNATURE_MISSING", message: "", recipientId: signerId });
    const own = ctl.problems.find((problem) => problem.recipientId === signerId && problemTarget(problem, state));
    if (own) fix(own);
  };
  return (
    <div className="row">
      <div className="grow esg-col">
        <Card title="Documents" subtitle={countNoun(state.documents.length, "document") + " · with the placed fields"}>
          <ReviewPreviews state={state} onEdit={(index) => showPage(index, 1)} />
        </Card>
        <ReviewSignersCard state={state} problems={ctl.problems} onFix={fixSigner} />
        {state.envelopeId ? <OutboundCard envelopeId={state.envelopeId} /> : null}
      </div>
      <aside className="side-col wiz-side">
        <ReviewSummaryCard state={state} sharePointOn={ctl.pickers.sharePointOn} mailOff={ctl.pickers.mailOff} />
        <ProblemsList
          problems={ctl.problems}
          checked={ctl.checked}
          mailOff={ctl.pickers.mailOff}
          warnings={ctl.warnings}
          overlaps={overlapNotes(state.documents, state.fields)}
          onFix={fix}
          onFixOverlap={(overlap) => showPage(overlap.documentIndex, overlap.page)}
        />
      </aside>
    </div>
  );
}
