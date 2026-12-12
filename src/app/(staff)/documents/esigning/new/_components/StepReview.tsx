"use client";

import { Button, Card } from "@/components/ui";
import { OutboundCard } from "./OutboundCard";
import { ProblemsList } from "./ProblemsList";
import { ReviewPreviews } from "./ReviewPreviews";
import { ReviewSignersCard } from "./ReviewSignersCard";
import { ReviewSummaryCard } from "./ReviewSummaryCard";
import { WizardNav } from "./WizardNav";
import type { WizardControls } from "./wizard-controls";

// Step 5: page previews with the placed fields, the signers, the problems list, and the actions.
export function StepReview({ ctl }: { ctl: WizardControls }) {
  const { state } = ctl;
  const linkMode = state.delivery.method === "link";
  const sendLabel = linkMode ? "Create signing links" : "Send to " + state.signers.length + " signer" + (state.signers.length === 1 ? "" : "s");
  const busy = ctl.busy !== null;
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
        <div className="acts esg-between">
          <Button disabled={busy} onClick={() => void ctl.send("draft")}>
            Save as draft
          </Button>
        </div>
        <Button variant="primary" icon={linkMode ? "link" : "send"} disabled={busy} onClick={() => void ctl.send("send")} className="esg-send-big">
          {sendLabel}
        </Button>
        <WizardNav onBack={() => ctl.goTo(4)} busy={busy} />
      </aside>
    </div>
  );
}
