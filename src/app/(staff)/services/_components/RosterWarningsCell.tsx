import { Pill } from "@/components/ui";

export interface RosterWarningsCellProps {
  warnings: readonly string[];
}

// The Warnings cell (mockup: one short amber pill, a dash when clear). The pill names the first warning without its service
// ("2 overdue deadlines"), adds "+n" when there are more, and the full wording sits in the tooltip.
export function RosterWarningsCell({ warnings }: RosterWarningsCellProps) {
  const first = warnings[0];
  if (first === undefined) return <span className="mut">—</span>;
  const short = first.split(":")[0] ?? first;
  const more = warnings.length > 1 ? " +" + (warnings.length - 1) : "";
  return (
    <span title={warnings.join("; ")}>
      <Pill tone="amber">{short + more}</Pill>
    </span>
  );
}
