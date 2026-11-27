import { shortCompanyName } from "@/lib/labels/short-company-name";
import type { CalendarItem } from "@/server/deadlines/group-deadline-calendar";
import { calendarChipTone } from "../_lib/calendar-chip-tone";
import { shortFilingLabel } from "../_lib/short-filing-label";

export interface CalendarChipProps {
  item: CalendarItem;
  day: string;
  todayKey: string;
}

// One filing on a calendar day: its short name and the client, toned by status.
export function CalendarChip({ item, day, todayKey }: CalendarChipProps) {
  const label = shortFilingLabel(item.ruleCode, item.ruleName) + " " + (item.companyName ? shortCompanyName(item.companyName) : "");
  return <span className={"cal-chip " + calendarChipTone(item, day, todayKey)} title={label}>{label}</span>;
}
