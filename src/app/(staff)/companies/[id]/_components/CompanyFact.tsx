import type { ReactNode } from "react";

export interface CompanyFactProps {
  label: string;
  /** Hover text for the whole fact, such as where a value came from. */
  title?: string;
  children: ReactNode;
}

// One fact in the client header: a small muted label above its value.
export function CompanyFact({ label, title, children }: CompanyFactProps) {
  return (
    <div className="co-fact" title={title}>
      <span className="co-fact-label">{label}</span>
      <div className="co-fact-value">{children}</div>
    </div>
  );
}
