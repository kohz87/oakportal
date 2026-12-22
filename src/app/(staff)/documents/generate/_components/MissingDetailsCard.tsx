import { Card } from "@/components/ui/Card";
import type { MissingDetails } from "../_lib/missing-details";

export interface MissingDetailsCardProps {
  missing: readonly MissingDetails[];
  /** Why the records could not be checked. */
  error: string | null;
}

// What the companies' records lack for these documents, said before they are made. Nothing shows when they lack nothing.
export function MissingDetailsCard({ missing, error }: MissingDetailsCardProps) {
  if (missing.length === 0 && !error) return null;
  return (
    <Card title="Not on record" subtitle="These will be marked blanks. Add them to the record first, or fill them in on the document.">
      {error ? <p className="sub">{error}</p> : null}
      <div className="list">
        {missing.map(({ company, labels }) => (
          <div key={company} className="li">
            <span className="a">
              <b>{company}</b>
              <span>{labels.join(", ")}</span>
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
