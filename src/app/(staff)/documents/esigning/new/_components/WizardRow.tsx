import type { ReactNode } from "react";

// One row of a wizard step: a wide card, then a narrow card beside it. Without a narrow card the column keeps its width, so the wide card
// does not jump when a row has one card only. On a phone the two stack.
export function WizardRow({ wide, narrow }: { wide: ReactNode; narrow?: ReactNode }) {
  return (
    <div className="row">
      <div className="grow esg-col">{wide}</div>
      {narrow ? (
        <div className="side-col wiz-side esg-col-still">{narrow}</div>
      ) : (
        <div className="side-col wiz-side esg-col-still wiz-gap" aria-hidden="true" />
      )}
    </div>
  );
}
