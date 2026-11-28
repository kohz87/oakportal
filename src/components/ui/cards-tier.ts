import { isFixedWidth, type ColumnWidthMap } from "./column-width-kind";

// A table stacks as cards on screens narrower than its tier (cards-1440 stacks up to 1439px, a table at 1440px and above). The
// tiers (screen widths in px, smallest first) are the steps the CSS in styles/cards.css has rules for; 900 is the base stacking width and needs no class.
export const CARD_TIERS = [960, 1020, 1080, 1140, 1220, 1280, 1340, 1400, 1440, 1500, 1560, 1620, 1720] as const;
export type CardsTier = (typeof CARD_TIERS)[number] | "all";

const REM = 16;
// Smallest width a text column is given before it is too clipped to read (about eight letters and an ellipsis).
const TEXT_MIN = 88;
const SELECT_PX = 56;
const ACTIONS_PX = 104;
// The page's content is its screen width less the side dock and margins, and stops growing at this width.
const CHROME = 194;
const CONTENT_MAX = 1526;

/**
 * The width a table needs: its fixed columns (pills, dates, amounts, which never clip), the select and actions columns, and a
 * minimum for each text column. Returns the smallest tier at or above the screen width where that fits (the table stacks only
 * below that width), "all" when it never fits, or undefined when it fits at every width the table layout is used (above 900px).
 * reservePx is what sits beside the table (a side card).
 */
export function cardsTier(
  columnKeys: readonly string[],
  widths: ColumnWidthMap,
  hasActions: boolean,
  reservePx = 0,
): CardsTier | undefined {
  let need = hasActions ? ACTIONS_PX : 0;
  for (const key of columnKeys) {
    if (key === "select") need += SELECT_PX;
    else if (isFixedWidth(key, widths)) need += Number.parseFloat(String(widths[key])) * REM;
    else need += TEXT_MIN;
  }
  const fits = (screen: number) => Math.min(screen - CHROME, CONTENT_MAX) - reservePx >= need;
  if (fits(901)) return undefined;
  return CARD_TIERS.find((tier) => fits(tier)) ?? "all";
}
