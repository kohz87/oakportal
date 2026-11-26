import type { MilestoneType } from "./milestone-draft";
import type { RecurrenceDraft } from "./recurrence-draft";
import type { SimpleExpressionDraft } from "./simple-expression-draft";

// What the New rule form sends for a rule built from scratch.
export type NewRuleValues = {
  code: string;
  name: string;
  description: string;
  recurrence: RecurrenceDraft;
  milestoneKey: string;
  milestoneName: string;
  milestoneType: MilestoneType;
  simple: SimpleExpressionDraft;
};
