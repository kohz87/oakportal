"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { setupGroups, type NavPage } from "@/lib/nav/routes";
import { SubPagePills } from "./SubPagePills";
import type { BadgeMap } from "./types";
import { useScrollActiveIntoView } from "./use-scroll-active-into-view";

export interface SetupTabsProps {
  current: NavPage;
  badges: BadgeMap;
}

/** Setup tabs: one per settings group, plus the pill switcher for the pages in the current group. */
export function SetupTabs({ current, badges }: SetupTabsProps) {
  const groups = setupGroups();
  const activeGroup = current.setupGroup;
  const groupInfo = groups.find((info) => info.group === activeGroup);
  const strip = useScrollActiveIntoView<HTMLDivElement>(".sn.on", String(activeGroup));
  return (
    <>
      <nav className="subnav" aria-label="Setup">
        <div className="sn-tabs" ref={strip}>
          {groups.map((info) => (
            <Link
              key={info.group}
              href={info.pages[0]?.path ?? "/setup/users"}
              className={cx("sn", info.group === activeGroup && "on")}
            >
              {info.group}
            </Link>
          ))}
        </div>
      </nav>
      {groupInfo && groupInfo.pages.length > 1 ? (
        <SubPagePills group={groupInfo.group} pages={groupInfo.pages} currentId={current.id} badges={badges} />
      ) : null}
    </>
  );
}
