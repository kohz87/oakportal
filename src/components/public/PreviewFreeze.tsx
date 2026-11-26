import type { ReactNode } from "react";

// Wraps a public page in a preview so none of its buttons or fields can be used.
export function PreviewFreeze({ children }: { children: ReactNode }) {
  return (
    <fieldset disabled className="pv-frozen">
      {children}
    </fieldset>
  );
}
