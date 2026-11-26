"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import type { NavPage } from "@/lib/nav/routes";
import { pageBadge } from "./page-badge";
import type { BadgeMap } from "./types";

export interface SubPagePillsProps {
  group: string;
  pages: readonly NavPage[];
  currentId: string;
  badges: BadgeMap;
}

/** The pill switcher listing the pages inside the current Setup group. */
export function SubPagePills({ group, pages, currentId, badges }: SubPagePillsProps) {
  return (
    <nav className="ssn" aria-label={group + " settings"}>
      {pages.map((page) => {
        const on = page.id === currentId;
        const badge = pageBadge(page, badges);
        return (
          <Link key={page.id} href={page.path} className={cx(on && "on")} aria-current={on ? "page" : undefined}>
            {page.label}
            {badge ? <span className="n">{badge.count}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
