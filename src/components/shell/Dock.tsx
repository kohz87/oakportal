"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { SECTIONS } from "@/lib/nav/routes";
import { dockSection } from "./dock-section";
import { toIconName } from "./toIconName";
import { badgeText } from "./badge-text";
import type { BadgeMap } from "./types";

export interface DockProps {
  badges?: BadgeMap;
}

/** Left-hand section dock; becomes the bottom bar on phones (see nav.css). Always shows icon and label, as in the mockup. */
export function Dock({ badges = {} }: DockProps) {
  const pathname = usePathname();
  const active = dockSection(pathname);

  return (
    <nav className={"side"} aria-label="Main">
      {SECTIONS.map((section) => {
        const on = section.id === active;
        const badge = badges[section.id];
        return (
          <Link
            key={section.id}
            href={section.firstPath}
            className={cx("dk", on && "on")}
            aria-current={on ? "page" : undefined}
          >
            <Icon name={toIconName(section.icon)} size={20} />
            <span>{section.label}</span>
            {badge && badge.count > 0 ? (
              <span className={cx("bd", badge.tone === "ink" && "ink")} aria-label={badgeText(badge) ?? badge.count + " need attention"} title={badgeText(badge)}>
                {badge.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
