import { TAB_STEP_PT } from "@/lib/templates/tabs/tab-step";

// As far in as these buttons and keys move text: there is always room left for words, on A4 and Letter.
const FURTHEST_PT = 8 * TAB_STEP_PT;

// Where a paragraph stands after one step further in or out, in points: at the next half inch, as in Word. Further in than the last step, or out in the margin, it stays unless it is moved back.
export function nextIndent(now: number, way: "more" | "less"): number {
  if (way === "more") return now >= FURTHEST_PT ? now : (Math.floor(now / TAB_STEP_PT) + 1) * TAB_STEP_PT;
  return now <= 0 ? now : (Math.ceil(now / TAB_STEP_PT) - 1) * TAB_STEP_PT;
}
