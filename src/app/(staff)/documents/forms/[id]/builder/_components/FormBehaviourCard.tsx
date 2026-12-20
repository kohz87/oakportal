import Link from "next/link";
import { Card, Pill } from "@/components/ui";
import { SaveLaterToggle } from "./SaveLaterToggle";

export interface FormBehaviourCardProps {
  formId: string;
  saveAndContinue: boolean;
  /** How many days saved answers are kept (the form's own setting). */
  draftDays: number;
  /** Whether the person may change it (forms update). */
  canEdit: boolean;
  /** Whether an AI connector is set up in Setup. */
  hasAiConnector: boolean;
  aiNeedsDefault?: boolean;
}

// "How this form behaves". Saving and coming back is a real switch. Prefilling from the client record and the AI check of
// answers are not switches: the form does not do either yet, so they say so instead of showing a switch that does nothing.
export function FormBehaviourCard({ formId, saveAndContinue, draftDays, canEdit, hasAiConnector, aiNeedsDefault = false }: FormBehaviourCardProps) {
  return (
    <Card title="How this form behaves">
      <div className="list">
        <div className="li">
          <span className="a">
            <b>Clients can save and come back</b>
            <span>{"Answers are kept for " + draftDays + (draftDays === 1 ? " day" : " days")}</span>
          </span>
          <SaveLaterToggle formId={formId} initial={saveAndContinue} disabled={!canEdit} />
        </div>
        <div className="li">
          <span className="a">
            <b>Prefill from the client record</b>
            <span>Not available yet</span>
          </span>
          <Pill tone="grey">Off</Pill>
        </div>
        <div className="li">
          <span className="a">
            <b>AI check of answers</b>
            <span>
              {hasAiConnector ? (
                "Not available for forms yet"
              ) : (
                <>
                  {aiNeedsDefault ? "Needs a default AI connector. " : "Needs an AI connector. "}
                  <Link href="/setup/connectors">{aiNeedsDefault ? "Choose the default" : "Set one up"}</Link>
                </>
              )}
            </span>
          </span>
          <Pill tone="grey">Off</Pill>
        </div>
      </div>
    </Card>
  );
}
