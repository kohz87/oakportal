import type { ReactNode } from "react";
import { cx } from "./cx";

export type PillTone = "green" | "blue" | "amber" | "orange" | "red" | "grey" | "violet";

export interface PillProps {
  tone: PillTone;
  children: ReactNode;
  className?: string;
  /** Full text for a pill that may be clipped; plain text children are used when it is left out. */
  title?: string;
}

export function Pill({ tone, children, className, title }: PillProps) {
  const full = title ?? (typeof children === "string" ? children : undefined);
  return (
    <span className={cx("pill", `t-${tone}`, className)} title={full}>
      <span className="pill-t">{children}</span>
    </span>
  );
}
