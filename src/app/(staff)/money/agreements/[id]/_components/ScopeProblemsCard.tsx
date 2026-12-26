import Link from "next/link";
import { Card, ListRow } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { ReturnedScope } from "@/server/agreements/list-returned-scopes";
import type { ScopeProblem } from "@/server/agreements/list-scope-problems";
import { ReturnToAgreedScopeButton } from "./ReturnToAgreedScopeButton";
import { TakeCurrentScopeButton } from "./TakeCurrentScopeButton";

export interface ScopeProblemsCardProps {
  agreementId: string;
  problems: readonly ScopeProblem[];
  /** Services with wording from Setup whose agreed wording can be printed again. */
  returned: readonly ReturnedScope[];
  /** Whether the person may change the wording on an agreement. */
  canChange: boolean;
  status: "DRAFT" | "EFFECTIVE" | "CANCELLED";
  /** Whether the person may open the section in Setup. */
  canOpen: boolean;
}

// The services whose scope of work cannot be printed, each with the reason and what to do, and those whose agreed wording is here again. Not shown when there are none.
export function ScopeProblemsCard({ agreementId, problems, returned, canChange, status, canOpen }: ScopeProblemsCardProps) {
  if (problems.length === 0 && returned.length === 0) return null;
  const next = ({ tryAgain, mayTake, inBin, offer }: ScopeProblem) => {
    if (tryAgain) return "";
    if (!mayTake) return status === "CANCELLED" ? "The agreement is cancelled, so its wording stays as it is." : "The agreement is in effect and its wording is still kept here, so it stays as it was agreed.";
    if (inBin) return "Its section in Setup is in the recycle bin. Restore it there to use its wording.";
    return offer ? offer.age : "Setup has no wording to use instead. Write it there, then come back.";
  };
  return (
    <Card title="Scope of work" subtitle={problems.length > 0 ? "A document can't be made while a service it prints has no wording that can be printed" : undefined}>
      <div className="list">
        {problems.map((one) => (
          <ListRow
            key={one.itemId}
            className="wide-text"
            title={one.service}
            subtitle={
              <>
                {(one.problem + " " + next(one)).trimEnd()}
                {canOpen && !one.inBin && !one.tryAgain ? <> <Link href={"/setup/sections/" + one.sectionId}>Open it in Setup</Link></> : null}
                {canOpen && one.inBin && one.mayTake ? <> <Link href="/setup/bin">Open the recycle bin</Link></> : null}
              </>
            }
            right={one.offer && one.mayTake && canChange ? <span className="acts"><TakeCurrentScopeButton agreementId={agreementId} itemId={one.itemId} service={one.service} offer={one.offer} isEffective={status === "EFFECTIVE"} /></span> : null}
          />
        ))}
        {returned.map(({ itemId, service, takenVersion, takenAt }) => (
          <ListRow
            key={itemId}
            className="wide-text"
            title={service}
            subtitle={"The agreed wording is here again. New documents still print version " + takenVersion + " from Setup, used since " + formatDate(takenAt) + "." + (status === "DRAFT" ? " If you go back, a letter that was final becomes a draft again." : "")}
            right={canChange ? <span className="acts"><ReturnToAgreedScopeButton agreementId={agreementId} itemId={itemId} service={service} /></span> : null}
          />
        ))}
      </div>
    </Card>
  );
}
