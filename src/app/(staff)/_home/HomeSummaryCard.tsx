import type { ReactNode } from "react";

export interface HomeSummaryCardProps {
  count: number;
  countColour: string;
  title: string;
  hasRows: boolean;
  empty: string;
  footer: ReactNode;
  children: ReactNode;
}

// One of the three cards under the hero. Equal height comes from the .big3 grid; the list uses the page scroll.
export function HomeSummaryCard({ count, countColour, title, hasRows, empty, footer, children }: HomeSummaryCardProps) {
  return (
    <section className="card home-summary" aria-label={title}>
      <div className="bign">
        <b style={{ color: countColour }}>{count}</b>
        <span>{title}</span>
      </div>
      {hasRows ? children : <p className="home-empty">{empty}</p>}
      <div className="home-footer">{footer}</div>
    </section>
  );
}
