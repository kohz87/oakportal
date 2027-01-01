import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { LivePeopleList } from "./live-people-lists";

// The quiet line of a section with its people under it: "1 of 2 sign", then what the line said of it besides whom it prints for (about), which the people themselves show.
export function peopleCountText({ repeat, rows, signs }: Pick<LivePeopleList, "repeat" | "rows" | "signs">, about: string): string {
  if (rows.length === 0) return about;
  const count = rows.filter(({ on }) => on).length + " of " + rows.length + (signs ? " sign" : repeat === "resolutions" ? " print" : " named");
  const each = Object.entries(REPEAT_LABELS).find(([key]) => key === repeat)?.[1];
  return about === "" || about === "for " + each ? count : count + ". " + about[0]!.toUpperCase() + about.slice(1);
}
