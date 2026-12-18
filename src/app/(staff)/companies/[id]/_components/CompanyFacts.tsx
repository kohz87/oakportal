import type { ReactNode } from "react";

// The row of client facts under the header: a group of labelled facts, separated by thin rules on a wide screen.
export function CompanyFacts({ children }: { children: ReactNode }) {
  return (
    <div className="co-facts" role="group" aria-label="Client facts">
      {children}
    </div>
  );
}
