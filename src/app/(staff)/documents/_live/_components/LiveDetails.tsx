import { useState, type ReactNode } from "react";

export interface LiveDetailsProps {
  /** How many details have no value. */
  blanks: number;
  children: ReactNode;
}

// The values Oakportal read from its records, folded away because most are right. It starts open while one of them is missing.
export function LiveDetails({ blanks, children }: LiveDetailsProps) {
  const [start] = useState(blanks > 0);
  return (
    <section className="card">
      <details className="live-details" open={start}>
        <summary>
          <span className="stack">
            <h2>Record details</h2>
            <span className={blanks > 0 ? "foot-note live-open" : "foot-note"}>{blanks > 0 ? blanks + " without a value" : "Filled in for you"}</span>
          </span>
        </summary>
        <div className="live-questions">{children}</div>
      </details>
    </section>
  );
}
