import type { SelectOption } from "@/components/ui";

// The choices of a day-count select: "Off" first, then each day count, with the current value added (in order) when it is not one
// of the choices, so an envelope set up elsewhere still shows what it has. Pure.
export function scheduleDayOptions(choices: readonly number[], current: number | null): SelectOption[] {
  const days = current !== null && !choices.includes(current) ? [...choices, current].sort((a, b) => a - b) : [...choices];
  return [
    { value: "off", label: "Off" },
    ...days.map((days) => ({ value: String(days), label: days + (days === 1 ? " day" : " days") })),
  ];
}
