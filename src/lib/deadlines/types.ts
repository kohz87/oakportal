// Shared contract for the deadline date engine (see docs/CONTRACTS.md and the P2 brief).
// All dates are Singapore calendar dates in YYYY-MM-DD form inside the engine, and Date
// objects at Singapore midnight (Asia/Singapore, +08:00) at the boundary.
import type { MilestoneExpression } from "./date-expression-schema";

export type DateOnly = string;

export type DateOnlyParts = { year: number; month: number; day: number };

export type BusinessDayAdjustmentMode = "NONE" | "PREVIOUS" | "NEXT";

export type DeadlineMilestoneInput = {
  key: string;
  label: string;
  dateExpression: unknown;
  generationMode: string;
  // Optional extensions. The stored milestone carries these; when absent the engine falls back to
  // the version-level businessDayAdjustment, treats the milestone as active, and as not statutory.
  businessDayAdjustment?: string | null;
  type?: string;
  isActive?: boolean;
};

export type ComputeOccurrenceInput = {
  ruleVersion: {
    recurrence: unknown;
    applicability: unknown;
    businessDayAdjustment: string | null;
    milestoneTemplates: DeadlineMilestoneInput[];
  };
  parameterValues: Record<string, unknown>;
  periodStart: Date;
  periodEnd: Date;
  financialYearEnd: { day: number; month: number } | null;
  incorporationDate: Date | null;
  holidays: Date[];
};

export type ComputedOccurrence = {
  key: string;
  label: string;
  dueDate: Date;
  statutoryDueDate: Date;
  milestones: { key: string; label: string; date: Date }[];
};

export type CycleWindow = { start: DateOnly; end: DateOnly };

export type NormalizedMilestone = {
  key: string;
  label: string;
  type: string | null;
  expression: MilestoneExpression;
  adjustment: BusinessDayAdjustmentMode;
  isActive: boolean;
};

// Everything one cycle evaluation needs. Built once per cycle by computeOccurrenceDates.
export type EngineContext = {
  cycle: CycleWindow;
  yearOfAssessment: number;
  parameters: Record<string, unknown>;
  financialYearEnd: { day: number; month: number } | null;
  incorporationDate: DateOnly | null;
  holidays: ReadonlySet<DateOnly>;
  holidayDates: Date[];
  milestones: Map<string, NormalizedMilestone>;
  resolved: Map<string, DateOnly>;
  inProgress: Set<string>;
};
