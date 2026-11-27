import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { cx } from "./cx";

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  on?: boolean;
  /** Colours the number: "red" for counts that need attention, "amber" for waiting, "violet" for Score or agents, "blue" for to be confirmed. */
  tone?: "red" | "amber" | "violet" | "blue";
  /** The ringed tile the mockup uses for the one figure to look at first (.stat.hero). */
  hero?: boolean;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export function Stat({ label, value, sub, on = false, tone, hero = false, href, onClick }: StatProps) {
  const className = cx("stat", on && "on", hero && "hero");
  const body = (
    <>
      <span className="l">{label}</span>
      <span className={cx("v", tone)}>{value}</span>
      <span className="s">{sub}</span>
    </>
  );
  if (href) {
    return (
      <Link href={href} className={className}>
        {body}
      </Link>
    );
  }
  return (
    <button type="button" className={className} onClick={onClick}>
      {body}
    </button>
  );
}
