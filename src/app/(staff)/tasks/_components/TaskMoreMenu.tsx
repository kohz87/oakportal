import type { ReactNode } from "react";

// The "More" menu of the task drawer (mockup): one primary action stays visible and the rest sit in here. A native
// details element, so it needs no script.
export function TaskMoreMenu({ children }: { children: ReactNode }) {
  return (
    <details className="more-menu">
      <summary className="btn">More</summary>
      <div className="pop stack">{children}</div>
    </details>
  );
}
