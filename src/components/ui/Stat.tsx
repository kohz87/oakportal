import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { cx } from "./cx";

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  on?: boolean;
  /** "red" colours the number, for counts that need attention. */
  tone?: "red";
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export function Stat({ label, value, sub, on = false, tone, href, onClick }: StatProps) {
  const className = cx("stat", on && "on");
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
