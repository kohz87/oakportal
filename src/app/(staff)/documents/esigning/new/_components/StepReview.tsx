"use client";

import { Card } from "@/components/ui";
import { OutboundCard } from "./OutboundCard";
import { ProblemsList } from "./ProblemsList";
import { ReviewPreviews } from "./ReviewPreviews";
import { ReviewSignersCard } from "./ReviewSignersCard";
import { ReviewSummaryCard } from "./ReviewSummaryCard";
import type { WizardControls } from "./wizard-controls";

// Step 5: page previews with the placed fields, the signers and the problems list. Sending is the wizard bar's primary button.
export function StepReview({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  return (
    <div className="row">
      <div className="grow esg-col">
        <Card title="Documents" subtitle={state.documents.length + (state.documents.length === 1 ? " document" : " documents") + " · first page with fields shown"}>
          <ReviewPreviews state={state} onEdit={(index) => ctl.update({ documentIndex: index, page: 1, step: 3, selectedFieldKey: null })} />
        </Card>
        <ReviewSignersCard state={state} />
        {state.envelopeId ? <OutboundCard envelopeId={state.envelopeId} /> : null}
      </div>
      <aside className="side-col wiz-side">
        <ReviewSummaryCard state={state} sharePointOn={ctl.pickers.sharePointOn} />
        <ProblemsList problems={ctl.problems} checked={ctl.checked} warnings={ctl.warnings} />
      </aside>
    </div>
  );
}
