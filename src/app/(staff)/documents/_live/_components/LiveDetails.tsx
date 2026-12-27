import { useState, type ReactNode } from "react";

export interface LiveDetailsProps {
  /** How many details have no value. */
  blanks: number;
  /** What is wrong with one of them, in words. */
  wrong?: readonly string[];
  children: ReactNode;
}

// The values Oakportal read from its records, folded away because most are right. It starts open while one of them is missing or wrong. Folded, its line says what is wrong inside.
export function LiveDetails({ blanks, wrong = [], children }: LiveDetailsProps) {
  const [start] = useState(blanks > 0 || wrong.length > 0);
  const [isOpen, setIsOpen] = useState(start);
  const isWrong = wrong.length > 0 && !isOpen;
  return (
    <section className="card">
      <details className="live-details" open={start} onToggle={(event) => setIsOpen(event.currentTarget.open)}>
        <summary>
          <span className="stack">
            <h2>Record details</h2>
            <span className={isWrong || blanks > 0 ? "foot-note live-open" : "foot-note"}>{isWrong ? wrong[0] : blanks > 0 ? blanks + " without a value" : "Filled in for you"}</span>
          </span>
        </summary>
        <div className="live-questions">{children}</div>
      </details>
    </section>
  );
}
