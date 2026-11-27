import { Pill } from "@/components/ui";

export interface RosterWarningsCellProps {
  warnings: readonly string[];
}

// The Warnings cell: one amber pill per warning, stacked so no pill is squeezed; "None" when the client is clear.
export function RosterWarningsCell({ warnings }: RosterWarningsCellProps) {
  if (warnings.length === 0) return <span className="mut">None</span>;
  return (
    <span className="stack">
      {warnings.map((warning) => (
        <span key={warning}>
          <Pill tone="amber" className="pill-wrap">
            {warning}
          </Pill>
        </span>
      ))}
    </span>
  );
}
