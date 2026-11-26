import type { ChipOption } from "@/components/ui";

// Weekday chips, Monday first. Values are weekday numbers as the calendar stores them (0 = Sunday).
export const WEEKEND_DAY_OPTIONS: readonly ChipOption[] = [
  { value: "1", label: "Mon" },
  { value: "2", label: "Tue" },
  { value: "3", label: "Wed" },
  { value: "4", label: "Thu" },
  { value: "5", label: "Fri" },
  { value: "6", label: "Sat" },
  { value: "0", label: "Sun" },
];
