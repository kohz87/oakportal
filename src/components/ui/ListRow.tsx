import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "./cx";

export interface ListRowProps {
  title: ReactNode;
  subtitle?: ReactNode;
  right?: ReactNode;
  href?: string;
  /** Set false when href points at a route handler (a file download or export). */
  prefetch?: boolean;
  className?: string;
}

export function ListRow({ title, subtitle, right, href, prefetch, className }: ListRowProps) {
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
      <Link href={href} prefetch={prefetch} className={cx("li", "li-link", className)}>
        {body}
      </Link>
    );
  }
  return <div className={cx("li", className)}>{body}</div>;
}
