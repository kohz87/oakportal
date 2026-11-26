import type { ReactNode } from "react";
import { cx } from "./cx";

export type PillTone = "green" | "blue" | "amber" | "red" | "grey" | "violet";

export interface PillProps {
  tone: PillTone;
  children: ReactNode;
  className?: string;
}

export function Pill({ tone, children, className }: PillProps) {
  return <span className={cx("pill", `t-${tone}`, className)}>{children}</span>;
}
