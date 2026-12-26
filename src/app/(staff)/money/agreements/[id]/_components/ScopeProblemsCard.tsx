import Link from "next/link";
import { Card, ListRow } from "@/components/ui";
import type { ScopeProblem } from "@/server/agreements/list-scope-problems";
import { TakeCurrentScopeButton } from "./TakeCurrentScopeButton";

export interface ScopeProblemsCardProps {
  agreementId: string;
  problems: readonly ScopeProblem[];
  /** Whether the person may put other wording on this agreement. */
  canTake: boolean;
  /** Whether the agreement can still be changed: the wording of any other stays as it was agreed. */
  isDraft: boolean;
  /** Whether the person may open the section in Setup. */
  canOpen: boolean;
}

// The services whose scope of work cannot be printed, each with the reason and what to do. Not shown when every scope prints.
export function ScopeProblemsCard({ agreementId, problems, canTake, isDraft, canOpen }: ScopeProblemsCardProps) {
  if (problems.length === 0) return null;
  return (
    <Card title="Scope of work" subtitle="A document that prints these services can't be made until each has wording that can be printed">
      <div className="list">
        {problems.map(({ itemId, service, problem, sectionId, offer }) => (
          <ListRow
            key={itemId}
            className="wide-text"
            title={service}
            subtitle={
              <>
                {problem + " " + (!isDraft ? "The agreement is no longer a draft, so its wording stays as it was agreed." : offer ? offer.age : "Setup has no wording to use instead. Write it there, then come back.")}
                {canOpen ? <> <Link href={"/setup/partials/" + sectionId}>Open it in Setup</Link></> : null}
              </>
            }
            right={offer && canTake ? <span className="acts"><TakeCurrentScopeButton agreementId={agreementId} itemId={itemId} service={service} offer={offer} /></span> : null}
          />
        ))}
      </div>
    </Card>
  );
}
