"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui/cx";
import { normalizePath, pageForPath, pagesInSection } from "@/lib/nav/routes";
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
  const strip = useRef<HTMLDivElement>(null);
  // On a narrow screen the strip scrolls sideways: bring the active tab into view without moving the page.
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>(".sn.on");
    if (!el || !on || el.scrollWidth <= el.clientWidth) return;
    el.scrollLeft = on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2;
  }, [pathname]);
  if (normalizePath(pathname) === "/") return null;
  const current = currentTabPage(pathname);
  // The client-link preview sits in Clients (its tabs show) but, as in the mockup, none of them is the active one.
  const noneOn = pageForPath(pathname)?.id === "clientlink";
  if (!current || current.section === "home" || current.section === "profile") return null;
  if (current.section === "setup") return <SetupTabs current={current} badges={badges} />;

  return (
    <nav className="subnav" aria-label="Section pages">
      <div className="sn-tabs" ref={strip}>
        {pagesInSection(current.section).map((page) => {
          const on = !noneOn && page.id === current.id;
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
