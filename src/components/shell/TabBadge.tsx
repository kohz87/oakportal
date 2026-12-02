import { cx } from "@/components/ui/cx";
import { badgeText } from "./badge-text";
import type { BadgeInfo } from "./types";

// The count on a section tab or a Setup pill. It says what it counts ("2 new form responses waiting for review") as a tooltip and as
// visually hidden text, so the number is never unexplained and a screen reader hears the full meaning once.
export function TabBadge({ badge }: { badge: BadgeInfo }) {
  const text = badgeText(badge);
  return (
    <span className={cx("n", badge.tone === "red" && "red")} title={text}>
      <span aria-hidden={text ? true : undefined}>{badge.count}</span>
      {text ? <span className="sr-only"> {text}</span> : null}
    </span>
  );
}
