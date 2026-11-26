import type { DayGroup } from "@/server/home/group-items-by-day";
import { HomeItemRow } from "./HomeItemRow";

export interface HomeDayGroupsProps {
  groups: DayGroup[];
  connected: boolean;
}

// Due-this-week rows under a heading per day, earliest day first.
export function HomeDayGroups({ groups, connected }: HomeDayGroupsProps) {
  return (
    <>
      {groups.map((group) => (
        <div key={group.dayKey} className="home-day">
          <p className="home-day-label">{group.label}</p>
          {group.items.map((item) => (
            <HomeItemRow key={item.id} item={item} connected={connected} actionLabel="Open" />
          ))}
        </div>
      ))}
    </>
  );
}
