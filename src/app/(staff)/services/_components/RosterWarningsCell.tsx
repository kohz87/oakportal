import Link from "next/link";
import { Pill } from "@/components/ui";

export interface RosterWarningsCellProps {
  warnings: readonly string[];
  /** Where a person who may set the owner goes to do it (the service drawer, Edit service); without it "No owner" is only a warning. */
  ownerHref?: string;
}

// The Warnings cell (mockup: one short amber pill, a dash when clear). The pill names the first warning without its service or its bracketed detail
// ("2 overdue deadlines"), adds "+n" when there are more, and the full wording sits in the tooltip. "No owner" may be hidden behind
// the first warning, so when the person can set the owner it also has its own "Assign owner" link (the owner belongs to the client).
export function RosterWarningsCell({ warnings, ownerHref }: RosterWarningsCellProps) {
  const first = warnings[0];
  if (first === undefined) return <span className="mut">—</span>;
  const short = first.split(/:| \(/)[0] ?? first;
  const more = warnings.length > 1 ? " +" + (warnings.length - 1) : "";
  const noOwner = warnings.some((warning) => warning.startsWith("No owner"));
  return (
    <span title={warnings.join("; ")}>
      <Pill tone="amber">{short + more}</Pill>
      {noOwner && ownerHref ? (
        <>
          {" "}
          <Link href={ownerHref} scroll={false} title="Opens the service; Edit service sets the client's owner, for all of its services">
            Assign owner
          </Link>
        </>
      ) : null}
    </span>
  );
}
