import Link from "next/link";
import type { MouseEventHandler, ReactNode } from "react";
import { cx } from "./cx";

export interface StatProps {
  label: ReactNode;
  value: ReactNode;
  sub?: ReactNode;
  hero?: boolean;
  on?: boolean;
  color?: string;
  href?: string;
  onClick?: MouseEventHandler<HTMLButtonElement>;
}

export function Stat({ label, value, sub, hero = false, on = false, color, href, onClick }: StatProps) {
  const className = cx("stat", hero && "hero", on && "on");
  const body = (
    <>
      <span className="l">{label}</span>
      <span className="v" style={color ? { color } : undefined}>
        {value}
      </span>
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
