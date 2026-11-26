import { BUSINESS_DAY_OPTIONS, MILESTONE_TYPE_OPTIONS } from "./milestone-options";
import type { MilestoneDraft } from "./milestone-draft";
import { pickOption } from "./pick-option";
import { DEFAULT_SIMPLE_EXPRESSION } from "./simple-expression-draft";
import { simpleExpressionFrom } from "./simple-expression-from";

export type StoredMilestone = {
  milestoneKey: string;
  name: string;
  description: string | null;
  type: string;
  businessDayAdjustment: string;
  isActive: boolean;
  dateExpression: unknown;
};

// The editor draft for a stored milestone. Rules the simple fields cannot show stay as JSON.
export function milestoneDraftFromStored(row: StoredMilestone): MilestoneDraft {
  const simple = simpleExpressionFrom(row.dateExpression);
  return {
    key: row.milestoneKey,
    name: row.name,
    description: row.description ?? "",
    type: pickOption(MILESTONE_TYPE_OPTIONS, row.type, "STATUTORY"),
    businessDayAdjustment: pickOption(BUSINESS_DAY_OPTIONS, row.businessDayAdjustment, "NONE"),
    isActive: row.isActive,
    mode: simple === null ? "json" : "simple",
    simple: simple ?? { ...DEFAULT_SIMPLE_EXPRESSION },
    json: JSON.stringify(row.dateExpression, null, 2),
  };
}
