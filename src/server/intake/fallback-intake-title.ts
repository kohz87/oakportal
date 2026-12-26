import { shownCode } from "@/lib/labels/shown-code";

// Title for proposals written before the intake inbox had titles (agent writes).
export function fallbackIntakeTitle(resource: string): string {
  const area = shownCode(resource);
  return area.charAt(0).toUpperCase() + area.slice(1) + " change";
}
