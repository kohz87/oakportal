import type { ReactNode } from "react";
import { cx } from "./cx";

export interface BadgeProps {
  tone?: "default" | "red";
  children: ReactNode;
}

export function Badge({ tone = "default", children }: BadgeProps) {
  return <span className={cx("badge", tone === "red" && "red")}>{children}</span>;
}
