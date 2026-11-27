"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui/cx";
import { normalizePath, pagesInSection } from "@/lib/nav/routes";
import { currentTabPage } from "./resolve-tab-page";
import { pageBadge } from "./page-badge";
import { SetupTabs } from "./SetupTabs";
import type { BadgeMap } from "./types";

export interface SectionTabsProps {
  badges?: BadgeMap;
}

/** Underline tabs for the current section's visible pages. Renders nothing on Home and the profile pages. */
export function SectionTabs({ badges = {} }: SectionTabsProps) {
  const pathname = usePathname();
  if (normalizePath(pathname) === "/") return null;
  const current = currentTabPage(pathname);
  if (!current || current.section === "home" || current.section === "profile") return null;
  if (current.section === "setup") return <SetupTabs current={current} badges={badges} />;

  return (
    <nav className="subnav" aria-label="Section pages">
      <div className="sn-tabs">
        {pagesInSection(current.section).map((page) => {
          const on = page.id === current.id;
          const badge = pageBadge(page, badges);
          return (
            <Link key={page.id} href={page.path} className={cx("sn", on && "on")} aria-current={on ? "page" : undefined}>
              {page.label}
              {badge ? <span className={cx("n", badge.tone === "red" && "red")}>{badge.count}</span> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
