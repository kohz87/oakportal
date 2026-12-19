import type { ReactNode } from "react";

// A wizard step's two independent columns. The main column's cards stack, and the side column's cards stack directly under each
// other, whatever the main column's height: a short side card never leaves a gap beside a tall main card. Never pair a wide card with
// a narrow one in a row. On a phone the row wraps: main first, then side.
export function WizardColumns({ main, side }: { main: ReactNode; side: ReactNode }) {
  return (
    <div className="row">
      <div className="grow esg-col">{main}</div>
      <div className="side-col wiz-side esg-col-still">{side}</div>
    </div>
  );
}
