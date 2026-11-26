import type { MilestoneDraft } from "./milestone-draft";
import { DEFAULT_SIMPLE_EXPRESSION } from "./simple-expression-draft";

// A blank milestone: statutory, on a day of the month, not adjusted for business days.
export function newMilestoneDraft(): MilestoneDraft {
  return {
    key: "",
    name: "",
    description: "",
    type: "STATUTORY",
    businessDayAdjustment: "NONE",
    isActive: true,
    mode: "simple",
    simple: { ...DEFAULT_SIMPLE_EXPRESSION },
    json: "{}",
  };
}
