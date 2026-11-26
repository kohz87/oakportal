import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./cx";

export interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  href?: string;
  className?: string;
}

export function ListRow({ title, subtitle, right, href, className }: ListRowProps) {
  const body = (
    <>
      <span className="a">
        <b>{title}</b>
        <span>{subtitle}</span>
      </span>
      {right}
    </>
  );
  if (href) {
    return (
      <Link href={href} className={cx("li", className)} style={{ color: "inherit" }}>
        {body}
      </Link>
    );
  }
  return <div className={cx("li", className)}>{body}</div>;
}
