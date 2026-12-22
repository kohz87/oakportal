import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui";

export interface ResponseRunsCardProps {
  runs: { id: string; automationName: string; outcomeLabel: string; atText: string }[];
  /** The Re-run AI review button slot. */
  children?: ReactNode;
}

// "Runs for this response": what each automation did with this response, with a link to the run.
export function ResponseRunsCard({ runs, children }: ResponseRunsCardProps): ReactNode {
  return (
    <Card title="Runs for this response">
      {runs.length === 0 ? (
        <p className="foot-note">No automation has run for this response yet.</p>
      ) : (
        <ul className="list">
          {runs.map((run) => (
            <li key={run.id}>
              <Link href={"/automations/runs/" + run.id}>{run.automationName}</Link> · {run.outcomeLabel} · {run.atText}
            </li>
          ))}
        </ul>
      )}
      {children}
    </Card>
  );
}
