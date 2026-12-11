import type { DayGroup } from "@/server/home/group-items-by-day";
import { deadlineRowText } from "./deadline-row-text";
import { HomeItemRow } from "./HomeItemRow";

export interface HomeDayGroupsProps {
  groups: DayGroup[];
  connected: boolean;
}

// The mockup shows a flat list of at most three rows, earliest day first; the card count still covers the whole week.
export function HomeDayGroups({ groups, connected }: HomeDayGroupsProps) {
  const items = groups.flatMap((group) => group.items).slice(0, 3);
  return (
    <>
      {items.map((item) => (
        <HomeItemRow key={item.id} item={item} connected={connected} actionLabel="Open" {...deadlineRowText(item)} />
      ))}
    </>
  );
}
