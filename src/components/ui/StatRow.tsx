import type { CSSProperties, ReactNode } from "react";
import { cx } from "./cx";
import { statColumns } from "./stat-columns";

export interface StatRowProps {
  min?: number;
  /** Extra class on the tile grid, for a tighter gap. */
  className?: string;
  children: ReactNode;
}

const GAP = 20;
// Widths (px) of the row at which the column count may grow; layout.css has the matching container queries.
const TIERS = [300, 340, 360, 380, 460, 540, 620, 700, 780, 860, 940, 1020, 1100, 1200, 1320, 1440];

// Children must be cards that render: pass null (not a component that returns null) for a card that is not shown.
export function StatRow({ min = 200, className, children }: StatRowProps) {
  const count = Array.isArray(children) ? children.flat(Infinity).filter(Boolean).length : children ? 1 : 0;
  const style: Record<string, string> = { "--min": `${min}px` };
  TIERS.forEach((width, tier) => {
    const { cols, span } = statColumns(count, Math.floor((width + GAP) / (min + GAP)));
    style[`--c${tier}`] = String(cols);
    style[`--s${tier}`] = String(span);
  });
  return (
    <section className="stat-row">
      <div className={cx("grid", className)} style={style as CSSProperties}>
        {children}
      </div>
    </section>
  );
}
