import { insideOpenCalendar } from "@/components/ui/inside-open-calendar";

// Whether a press landed outside a popover, for closing it. A date calendar opened from a date box in the popover is drawn under
// <body>, so it is not inside the popover's element but is not outside either.
export function pressedOutside(area: { contains: (node: Node) => boolean } | null, target: Node | null): boolean {
  if (area === null || target === null) return false;
  return !area.contains(target) && !insideOpenCalendar(target as unknown as Element);
}
