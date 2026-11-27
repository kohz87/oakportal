"use client";

import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { setupGroups, type NavPage } from "@/lib/nav/routes";
import { SubPagePills } from "./SubPagePills";
import type { BadgeMap } from "./types";
import { PriorityNav } from "./PriorityNav";

export interface SetupTabsProps {
  current: NavPage;
  badges: BadgeMap;
}

/** Setup tabs: one per settings group, plus the pill switcher for the pages in the current group. */
export function SetupTabs({ current, badges }: SetupTabsProps) {
  const groups = setupGroups();
  const activeGroup = current.setupGroup;
  const groupInfo = groups.find((info) => info.group === activeGroup);
  return (
    <>
      <nav className="subnav" aria-label="Setup">
        <PriorityNav
          className="sn-tabs"
          moreClass="sn"
          items={groups.map((info) => ({
            key: info.group,
            active: info.group === activeGroup,
            render: (inMenu: boolean) => (
              <Link
                href={info.pages[0]?.path ?? "/setup/users"}
                className={inMenu ? undefined : cx("sn", info.group === activeGroup && "on")}
                role={inMenu ? "menuitem" : undefined}
                aria-current={info.group === activeGroup ? "page" : undefined}
              >
                {inMenu ? info.group : <span className="sn-l" data-text={info.group}>{info.group}</span>}
              </Link>
            ),
          }))}
        />
      </nav>
      {groupInfo && groupInfo.pages.length > 1 ? (
        <SubPagePills group={groupInfo.group} pages={groupInfo.pages} currentId={current.id} badges={badges} />
      ) : null}
    </>
  );
}
