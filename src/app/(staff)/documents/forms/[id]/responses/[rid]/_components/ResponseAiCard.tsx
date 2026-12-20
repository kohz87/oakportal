import Link from "next/link";
import { AI_NEEDS_DEFAULT_TEXT } from "@/lib/ai/ai-needs-default-text";
import { Card, ListRow, Pill } from "@/components/ui";

export interface ResponseAiCardProps {
  flags: string[];
  /** Whether an AI connector is set up in Setup. Without one, "No issues found" would claim a check that never ran. */
  hasAiConnector?: boolean;
  /** The person may change connectors (Setup): only then is "Set one up" offered. */
  canSetUpConnector?: boolean;
  /** Several AI connectors are switched on and none is the default. */
  aiNeedsDefault?: boolean;
}

// Checks found on this response (intake flags). Nothing is changed by these; a person decides in intake.
export function ResponseAiCard({ flags, hasAiConnector = true, canSetUpConnector = false, aiNeedsDefault = false }: ResponseAiCardProps) {
  return (
    <Card title="Intake checks">
      {flags.length === 0 ? (
        hasAiConnector ? (
          <p className="foot-note">No issues found.</p>
        ) : (
          <p className="foot-note">
            {aiNeedsDefault ? "AI review is off. " + AI_NEEDS_DEFAULT_TEXT : "AI review is off because no AI connector is set up."}{" "}
            {canSetUpConnector ? (
              <Link href="/setup/connectors">{aiNeedsDefault ? "Choose the default" : "Set one up"}</Link>
            ) : (
              "Ask an administrator to " + (aiNeedsDefault ? "choose the default." : "set one up.")
            )}
          </p>
        )
      ) : (
        <div className="list">
          {flags.map((flag) => (
            <ListRow key={flag} title={flag} subtitle="Check before it goes into the record" right={<Pill tone="amber">Check</Pill>} />
          ))}
        </div>
      )}
    </Card>
  );
}
