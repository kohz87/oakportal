import Link from "next/link";
import { ButtonLink, Card, Pill, type PillTone } from "@/components/ui";
import type { AutomationActionName } from "@/server/automations/automation-kinds";
import { TurnOnAiReviewButton } from "./TurnOnAiReviewButton";

export interface FormAutomationsCardProps {
  formId: string;
  automations: { id: string; name: string; statusLabel: string; status: string; needsAttention: number; stepTypes: AutomationActionName[] }[];
  /** Setting up an automation needs automations:update. Without it the card lists them but offers no new one. */
  canCreate: boolean;
  /** One-click AI review needs automations:update and automations:approve. */
  canTurnOnAiReview: boolean;
}

const TONE: Record<string, PillTone> = { DRAFT: "grey", ENABLED: "green", PAUSED: "amber", ARCHIVED: "grey" };

// "Automations for this form" on the form page: each automation for the form with its status, and a link to make one for this form.
export function FormAutomationsCard({ formId, automations, canCreate, canTurnOnAiReview }: FormAutomationsCardProps) {
  const reviews = automations.filter((automation) => automation.stepTypes.includes("AI_REVIEW"));
  // When AI review exists but is not running, point at it instead of offering a second one.
  const idle = reviews.some((automation) => automation.status === "ENABLED") ? undefined : reviews[0];
  return (
    <Card
      title="Automations for this form"
      subtitle={automations.length === 0 ? "None yet" : automations.length === 1 ? "1 automation" : automations.length + " automations"}
      actions={canCreate ? <ButtonLink href={"/automations?new=1&form=" + formId} size="sm">New automation</ButtonLink> : undefined}
    >
      {automations.length === 0 ? (
        <p className="foot-note">An automation runs when a response is submitted. It can review the response with AI.</p>
      ) : (
        <div className="list">
          {automations.map((automation) => (
            <div key={automation.id} className="li">
              <span className="a">
                <b>
                  <Link href={"/automations/" + automation.id}>{automation.name}</Link>
                </b>
                <span className="row-center">
                  <Pill tone={TONE[automation.status] ?? "grey"}>{automation.statusLabel}</Pill>
                  {automation.needsAttention > 0 ? <Pill tone="red">Needs attention</Pill> : null}
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
      {canTurnOnAiReview && reviews.length === 0 ? <TurnOnAiReviewButton formId={formId} /> : null}
      {canTurnOnAiReview && idle ? (
        <p className="foot-note">
          {idle.status === "PAUSED" ? "AI review is paused. " : "AI review is a draft. "}
          <Link href={"/automations/" + idle.id}>Open it</Link> to turn it on.
        </p>
      ) : null}
    </Card>
  );
}
