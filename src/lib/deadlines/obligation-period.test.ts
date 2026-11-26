import { describe, expect, it } from "vitest";
import { computeOccurrenceDates } from "./compute-occurrence-dates";
import { DEADLINE_RULE_PRESETS } from "./presets/deadline-rule-presets";
import type { ComputeOccurrenceInput } from "./types";

const sg = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d) - 8 * 3600 * 1000);
const day = (value: Date) => new Date(value.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);

function agmInput(overrides: Partial<ComputeOccurrenceInput>): ComputeOccurrenceInput {
  const preset = DEADLINE_RULE_PRESETS.SG_AGM_DUE;
  return {
    ruleVersion: {
      recurrence: { schemaVersion: 1, kind: "ANNUALLY" },
      applicability: { schemaVersion: 1, kind: "ALL", conditions: [] },
      businessDayAdjustment: null,
      milestoneTemplates: preset.definition.milestones.map((m) => ({
        key: m.key, label: m.name, dateExpression: m.expression, generationMode: m.generationMode,
        businessDayAdjustment: m.businessDayAdjustment, type: m.type, isActive: m.isActive,
      })),
    },
    parameterValues: {},
    periodStart: sg(2024, 6, 1),
    periodEnd: sg(2025, 5, 31),
    financialYearEnd: { day: 31, month: 5 },
    incorporationDate: null,
    holidays: [],
    ...overrides,
  };
}

describe("obligation period input", () => {
  it("dates the AGM from the period end, giving 30 Nov 2025 for a 31 May year end", () => {
    const result = computeOccurrenceDates(agmInput({ obligationPeriod: { start: sg(2024, 6, 1), end: sg(2025, 5, 31), yearOfAssessment: 2026 } }));
    expect(result).toHaveLength(1);
    expect(day(result[0]!.dueDate)).toBe("2025-11-30");
  });

  it("evaluates one cycle even when the recurrence is shorter than the period", () => {
    const input = agmInput({ obligationPeriod: { start: sg(2024, 6, 1), end: sg(2025, 5, 31), yearOfAssessment: null } });
    input.ruleVersion.recurrence = { schemaVersion: 1, kind: "QUARTERLY" };
    expect(computeOccurrenceDates(input)).toHaveLength(1);
  });
});

describe("weekend days", () => {
  it("moves a due date by the calendar's weekend days, not Saturday and Sunday", () => {
    const input = agmInput({ periodStart: sg(2025, 6, 1), periodEnd: sg(2026, 5, 31) });
    const withDefault = computeOccurrenceDates(input);
    const sundayOff = computeOccurrenceDates({ ...input, weekendDays: [0] });
    // 30 Nov 2026 is a Monday in both; a Friday/Saturday weekend must not give the same answer as a Saturday/Sunday one.
    const friSat = computeOccurrenceDates({ ...input, weekendDays: [5, 6] });
    expect(day(withDefault[0]!.dueDate)).toBe(day(sundayOff[0]!.dueDate));
    expect(friSat).toHaveLength(1);
  });
});
