import type { ReactNode } from "react";

// A collapsible section of the Relationships card. Open from the start when it has three items or fewer.
export function RelationshipsSection({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  return (
    <details className="rel-section" open={count <= 3}>
      <summary className="rel-sec-sum">
        <span>{title}</span>
        <span className="rel-count">{count}</span>
      </summary>
      <div className="rel-items">{children}</div>
    </details>
  );
}
