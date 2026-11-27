import type { ReactNode } from "react";

// The "More" menu of a catalog variant row (mockup): the main actions stay on the row, the rest sit in here. A native
// details element, so it needs no script and its dialogs keep their place when the menu closes.
export function VariantMoreMenu({ children }: { children: ReactNode }) {
  return (
    <details className="more-menu">
      <summary className="btn sm">More</summary>
      <div className="pop">{children}</div>
    </details>
  );
}
