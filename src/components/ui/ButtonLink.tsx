import Link from "next/link";
import type { ReactNode } from "react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./buttonClasses";
import { Icon } from "./Icon";
import type { IconName } from "./icons";

export interface ButtonLinkProps {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  className?: string;
  target?: string;
  /** Set false for links to route handlers (CSV exports, file downloads, previews) so they are not fetched ahead of a click. */
  prefetch?: boolean;
  /** Set false to keep the scroll position after the move. */
  scroll?: boolean;
  rel?: string;
  /** Set true to load the page anew: a link to the page one is on keeps everything as it is there. */
  reload?: boolean;
  "aria-label"?: string;
  title?: string;
  /** Told when it is followed, beside going there. */
  onClick?: () => void;
  children: ReactNode;
}

export function ButtonLink({
  href,
  variant = "default",
  size = "md",
  icon,
  className,
  children,
  reload = false,
  prefetch,
  scroll,
  ...rest
}: ButtonLinkProps) {
  const all = { href, className: buttonClasses({ variant, size, className }), ...rest };
  const inside = (
    <>
      {icon ? <Icon name={icon} size={16} /> : null}
      {children}
    </>
  );
  return reload ? <a {...all}>{inside}</a> : <Link {...all} prefetch={prefetch} scroll={scroll}>{inside}</Link>;
}
