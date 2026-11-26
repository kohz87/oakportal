import type { SimpleExpressionDraft } from "./simple-expression-draft";

export type MilestoneType = "STATUTORY" | "CLIENT" | "INTERNAL";
export type BusinessDayMode = "NONE" | "PREVIOUS" | "NEXT";
export type ExpressionMode = "simple" | "json";

export type MilestoneDraft = {
  key: string;
  name: string;
  description: string;
  type: MilestoneType;
  businessDayAdjustment: BusinessDayMode;
  isActive: boolean;
  mode: ExpressionMode;
  simple: SimpleExpressionDraft;
  json: string;
};
