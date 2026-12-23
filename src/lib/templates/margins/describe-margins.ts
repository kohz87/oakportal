import type { PageMargins } from "@/lib/templates/template-page-css";

// Page margins in words, for the history and the settings: "25.4 mm top, 20 mm right, 25.4 mm bottom, 20 mm left".
export function describeMargins(margins: PageMargins | null): string {
  if (!margins) return "The workspace's";
  const { top, right, bottom, left } = margins;
  return top === right && top === bottom && top === left ? top + " mm all round" : top + " mm top, " + right + " mm right, " + bottom + " mm bottom, " + left + " mm left";
}
