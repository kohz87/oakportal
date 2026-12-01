"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui/cx";
import { normalizePath, pageForPath, pagesInSection } from "@/lib/nav/routes";
import { currentTabPage } from "./resolve-tab-page";
import { badgeText } from "./badge-text";
import { pageBadge } from "./page-badge";
import { SetupTabs } from "./SetupTabs";
import type { BadgeMap } from "./types";
import { PriorityNav } from "./PriorityNav";

export interface SectionTabsProps {
  badges?: BadgeMap;
}

/** Underline tabs for the current section's visible pages. Renders nothing on Home and the profile pages. */
export function SectionTabs({ badges = {} }: SectionTabsProps) {
  const pathname = usePathname();
  if (normalizePath(pathname) === "/") return null;
  const current = currentTabPage(pathname);
  // The client-link preview sits in Clients (its tabs show) but, as in the mockup, none of them is the active one.
  const noneOn = pageForPath(pathname)?.id === "clientlink";
  if (!current || current.section === "home" || current.section === "profile") return null;
  if (current.section === "setup") return <SetupTabs current={current} badges={badges} />;

  return (
    <nav className="subnav" aria-label="Section pages">
      <PriorityNav
        className="sn-tabs"
        moreClass="sn"
        items={pagesInSection(current.section).map((page) => {
          const on = !noneOn && page.id === current.id;
          const badge = pageBadge(page, badges);
          return {
            key: page.id,
            active: on,
            render: (inMenu: boolean) => (
              <Link href={page.path} className={inMenu ? undefined : cx("sn", on && "on")} role={inMenu ? "menuitem" : undefined} aria-current={on ? "page" : undefined}>
                {inMenu ? page.label : <span className="sn-l" data-text={page.label}>{page.label}</span>}
                {badge ? <span className={cx("n", badge.tone === "red" && "red")} title={badgeText(badge)}>{badge.count}{badge.label ? <span className="sr-only"> {badge.label}</span> : null}</span> : null}
              </Link>
            ),
          };
        })}
      />
    </nav>
  );
}
