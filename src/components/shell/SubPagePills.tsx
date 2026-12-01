"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import type { NavPage } from "@/lib/nav/routes";
import { badgeText } from "./badge-text";
import { pageBadge } from "./page-badge";
import type { BadgeMap } from "./types";
import { PriorityNav } from "./PriorityNav";

export interface SubPagePillsProps {
  group: string;
  pages: readonly NavPage[];
  currentId: string;
  badges: BadgeMap;
}

/** The pill switcher listing the pages inside the current Setup group. */
export function SubPagePills({ group, pages, currentId, badges }: SubPagePillsProps) {
  return (
    <PriorityNav
      as="nav"
      className="ssn"
      aria-label={group + " settings"}
      items={pages.map((page) => {
        const on = page.id === currentId;
        const badge = pageBadge(page, badges);
        return {
          key: page.id,
          active: on,
          render: (inMenu: boolean) => (
            <Link href={page.path} className={cx(!inMenu && on && "on")} role={inMenu ? "menuitem" : undefined} aria-current={on ? "page" : undefined}>
              {page.label}
              {badge ? <span className="n" title={badgeText(badge)}>{badge.count}{badge.label ? <span className="sr-only"> {badge.label}</span> : null}</span> : null}
            </Link>
          ),
        };
      })}
    />
  );
}
