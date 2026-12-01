import type { ReactNode } from "react";

export interface HomeSummaryCardProps {
  count: number;
  /** "red" colours the big number (the mockup's red count on the fix card). */
  tone?: "red";
  title: string;
  /** What the count stands for, as the number's tooltip and a line under the list when given. */
  hint?: string;
  hasRows: boolean;
  empty: string;
  footer: ReactNode;
  children: ReactNode;
}

// One of the three cards under the hero. Equal height comes from the .big3 grid; the list uses the page scroll.
export function HomeSummaryCard({ count, tone, title, hint, hasRows, empty, footer, children }: HomeSummaryCardProps) {
  return (
    <section className="card home-summary" aria-label={title}>
      <div className="bign" title={hint}>
        <b className={tone}>{count}</b>
        <span>{title}</span>
      </div>
      {hasRows ? children : <p className="home-empty">{empty}</p>}
      {hint ? <p className="foot-note">{hint}</p> : null}
      <div className="home-footer">{footer}</div>
    </section>
  );
}
