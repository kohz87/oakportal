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
  /** A boxed row (mockup: a .li with its own background or border): padded and rounded, with a gap between rows. */
  boxed?: boolean;
}

export function ListRow({ title, subtitle, right, href, prefetch, className, boxed }: ListRowProps) {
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
      <Link href={href} prefetch={prefetch} className={cx("li", "li-link", boxed && "boxed", className)}>
        {body}
      </Link>
    );
  }
  return <div className={cx("li", boxed && "boxed", className)}>{body}</div>;
}
