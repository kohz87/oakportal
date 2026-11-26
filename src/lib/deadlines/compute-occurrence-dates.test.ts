import { describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { computeOccurrenceDates } from "./compute-occurrence-dates";
import { MissingDeadlineInputError } from "./missing-deadline-input-error";
import { DEADLINE_RULE_PRESETS } from "./presets/deadline-rule-presets";
import type { ComputeOccurrenceInput, DeadlineMilestoneInput } from "./types";

// Singapore midnight for a calendar date. Date.UTC normalises overflow, so day + 1 works at month end.
function sg(y: number, m: number, d: number): Date {
  return new Date(Date.UTC(y, m - 1, d) - 8 * 3600 * 1000);
}

// The Singapore calendar date a Date falls on.
function sgText(value: Date): string {
  return new Date(value.getTime() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

// A financial year ending on y-m-d: the period runs from the day after the same date a year earlier.
function periodEndingOn(fye: string) {
  const [y, m, d] = fye.split("-").map(Number);
  return { periodStart: sg(y - 1, m, d + 1), periodEnd: sg(y, m, d) };
}

function inputWith(
  milestones: DeadlineMilestoneInput[],
  overrides: Partial<ComputeOccurrenceInput> = {},
  recurrence: unknown = { schemaVersion: 1, kind: "ANNUALLY" },
): ComputeOccurrenceInput {
  return {
    ruleVersion: {
      recurrence,
      applicability: { schemaVersion: 1, kind: "ALL", conditions: [] },
      businessDayAdjustment: null,
      milestoneTemplates: milestones,
    },
    parameterValues: {},
    periodStart: sg(2025, 4, 1),
    periodEnd: sg(2026, 3, 31),
    financialYearEnd: null,
    incorporationDate: null,
    holidays: [],
    ...overrides,
  };
}

// The engine input for a stored preset definition.
function presetMilestones(code: keyof typeof DEADLINE_RULE_PRESETS): DeadlineMilestoneInput[] {
  return DEADLINE_RULE_PRESETS[code].definition.milestones.map((m) => ({
    key: m.key,
    label: m.name,
    dateExpression: m.expression,
    generationMode: m.generationMode,
    businessDayAdjustment: m.businessDayAdjustment,
    type: m.type,
    isActive: m.isActive,
  }));
}

describe("computeOccurrenceDates: Singapore statutory presets", () => {
  it("matches every ECI example, including month-end FYEs (30 Sep -> 31 Dec)", () => {
    for (const example of DEADLINE_RULE_PRESETS.SG_ECI.examples) {
      const [occurrence] = computeOccurrenceDates(inputWith(presetMilestones("SG_ECI"), periodEndingOn(example.financialYearEnd)));
      expect(sgText(occurrence.dueDate), example.financialYearEnd).toBe(example.dueDate);
      expect(sgText(occurrence.statutoryDueDate)).toBe(example.dueDate);
    }
  });

  it("matches every AGM example (six months, month-end rule)", () => {
    for (const example of DEADLINE_RULE_PRESETS.SG_AGM_DUE.examples) {
      const [occurrence] = computeOccurrenceDates(inputWith(presetMilestones("SG_AGM_DUE"), periodEndingOn(example.financialYearEnd)));
      expect(sgText(occurrence.dueDate), example.financialYearEnd).toBe(example.dueDate);
    }
  });

  it("matches every annual return example (seven months, month-end rule)", () => {
    for (const example of DEADLINE_RULE_PRESETS.SG_ANNUAL_RETURN.examples) {
      const [occurrence] = computeOccurrenceDates(inputWith(presetMilestones("SG_ANNUAL_RETURN"), periodEndingOn(example.financialYearEnd)));
      expect(sgText(occurrence.dueDate), example.financialYearEnd).toBe(example.dueDate);
    }
  });

  it("puts Form C due on 30 November of the Year of Assessment (FYE year + 1)", () => {
    for (const example of DEADLINE_RULE_PRESETS.SG_FORM_C.examples) {
      const [occurrence] = computeOccurrenceDates(inputWith(presetMilestones("SG_FORM_C"), periodEndingOn(example.financialYearEnd)));
      expect(sgText(occurrence.dueDate), example.financialYearEnd).toBe(example.dueDate);
      expect(Number(example.dueDate.slice(0, 4))).toBe(example.yearOfAssessment);
    }
  });
});

describe("computeOccurrenceDates: other shapes", () => {
  const gstMilestone: DeadlineMilestoneInput = {
    key: "gst-due",
    label: "GST return due",
    dateExpression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "CYCLE_END" }, amount: 1 },
    generationMode: "ONCE_PER_CYCLE",
    type: "STATUTORY",
  };

  it("gives GST quarterly returns one month after each quarter end, one occurrence per quarter", () => {
    const occurrences = computeOccurrenceDates(inputWith(
      [gstMilestone],
      { periodStart: sg(2026, 1, 1), periodEnd: sg(2026, 12, 31) },
      { schemaVersion: 1, kind: "QUARTERLY" },
    ));
    expect(occurrences.map((o) => sgText(o.dueDate))).toEqual(["2026-04-30", "2026-07-31", "2026-10-31", "2027-01-31"]);
    expect(occurrences[0].key).toBe("2026-01-01/2026-03-31");
  });

  it("yields one occurrence per year across a two-year range", () => {
    const occurrences = computeOccurrenceDates(inputWith(
      presetMilestones("SG_AGM_DUE"),
      { periodStart: sg(2025, 4, 1), periodEnd: sg(2027, 3, 31) },
    ));
    expect(occurrences.map((o) => sgText(o.dueDate))).toEqual(["2026-09-30", "2027-09-30"]);
  });

  it("a ONE_TIME rule is one occurrence over the whole range", () => {
    const occurrences = computeOccurrenceDates(inputWith(
      [gstMilestone],
      { periodStart: sg(2026, 1, 1), periodEnd: sg(2026, 12, 31) },
      { schemaVersion: 1, kind: "ONE_TIME" },
    ));
    expect(occurrences).toHaveLength(1);
    expect(sgText(occurrences[0].dueDate)).toBe("2027-01-31");
  });

  it("resolves an INTEGER parameter operand for the month count", () => {
    const occurrences = computeOccurrenceDates(inputWith(
      [{ key: "filing", label: "Filing", dateExpression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "CYCLE_END" }, amount: { kind: "INTEGER_PARAMETER", key: "monthsAfterFye" } }, generationMode: "ONCE_PER_CYCLE" }],
      { parameterValues: { monthsAfterFye: 5 }, periodStart: sg(2025, 4, 1), periodEnd: sg(2026, 3, 31) },
    ));
    expect(sgText(occurrences[0].dueDate)).toBe("2026-08-31");
  });

  it("resolves a milestone that references another milestone", () => {
    const occurrences = computeOccurrenceDates(inputWith([
      { key: "eci", label: "ECI", dateExpression: { kind: "ADD_MONTHS_MONTH_END", source: { kind: "CYCLE_END" }, amount: 3 }, generationMode: "ONCE_PER_CYCLE", type: "STATUTORY" },
      { key: "reminder", label: "Reminder", dateExpression: { kind: "ADD", source: { kind: "MILESTONE", key: "eci" }, offset: -14, unit: "CALENDAR_DAY" }, generationMode: "ONCE_PER_CYCLE", type: "INTERNAL" },
    ]));
    expect(occurrences[0].milestones.map((m) => [m.key, sgText(m.date)])).toEqual([["eci", "2026-06-30"], ["reminder", "2026-06-16"]]);
    expect(sgText(occurrences[0].dueDate)).toBe("2026-06-16");
    expect(sgText(occurrences[0].statutoryDueDate)).toBe("2026-06-30");
  });

  it("falls through a COALESCE candidate whose input is missing", () => {
    const occurrences = computeOccurrenceDates(inputWith([{
      key: "due",
      label: "Due",
      dateExpression: {
        kind: "COALESCE",
        candidates: [
          { kind: "SOURCE", source: { kind: "PARAMETER", key: "agreedDate" } },
          { kind: "SOURCE", source: { kind: "CYCLE_END" } },
        ],
      },
      generationMode: "ONCE_PER_CYCLE",
    }]));
    expect(sgText(occurrences[0].dueDate)).toBe("2026-03-31");
  });

  it("applies the business-day adjustment on the milestone (NEXT moves a Saturday to Monday)", () => {
    const occurrences = computeOccurrenceDates(inputWith([{
      key: "due",
      label: "Due",
      dateExpression: { kind: "SOURCE", source: { kind: "CYCLE_END" } },
      generationMode: "ONCE_PER_CYCLE",
      businessDayAdjustment: "NEXT",
    }], { periodStart: sg(2025, 12, 1), periodEnd: sg(2026, 3, 28) }));
    // 28 March 2026 is a Saturday, so the next business day is Monday 30 March.
    expect(sgText(occurrences[0].dueDate)).toBe("2026-03-30");
  });

  it("finds the business day from the start and from the end of the period", () => {
    const fromStart = computeOccurrenceDates(inputWith([{ key: "a", label: "A", dateExpression: { kind: "BUSINESS_DAY_FROM_START", ordinal: 1 }, generationMode: "ONCE_PER_CYCLE" }],
      { periodStart: sg(2026, 3, 28), periodEnd: sg(2026, 4, 30) }));
    expect(sgText(fromStart[0].dueDate)).toBe("2026-03-30");
    const fromEnd = computeOccurrenceDates(inputWith([{ key: "a", label: "A", dateExpression: { kind: "BUSINESS_DAY_FROM_END", ordinal: 1 }, generationMode: "ONCE_PER_CYCLE" }],
      { periodStart: sg(2026, 3, 1), periodEnd: sg(2026, 3, 29) }));
    expect(sgText(fromEnd[0].dueDate)).toBe("2026-03-27");
  });

  it("uses the Singapore calendar date of the boundary instants", () => {
    const instant = new Date("2026-03-31T16:00:00Z"); // 1 April 00:00 in Singapore
    const occurrences = computeOccurrenceDates(inputWith([{ key: "a", label: "A", dateExpression: { kind: "SOURCE", source: { kind: "CYCLE_END" } }, generationMode: "ONCE_PER_CYCLE" }],
      { periodStart: new Date("2025-03-31T16:00:00Z"), periodEnd: instant }));
    // Two annual cycles: 1 Apr 2025 to 31 Mar 2026, then 1 Apr 2026 alone.
    expect(occurrences.map((o) => sgText(o.dueDate))).toEqual(["2026-03-31", "2026-04-01"]);
  });

  it("rejects a milestone that refers to itself", () => {
    expect(() => computeOccurrenceDates(inputWith([{
      key: "loop",
      label: "Loop",
      dateExpression: { kind: "ADD", source: { kind: "MILESTONE", key: "loop" }, offset: 1, unit: "CALENDAR_DAY" },
      generationMode: "ONCE_PER_CYCLE",
    }]))).toThrow(ValidationError);
  });
});

describe("computeOccurrenceDates: refusals", () => {
  const eci = presetMilestones("SG_ECI");

  it("throws MissingDeadlineInputError for a parameter the caller did not supply", () => {
    const milestones: DeadlineMilestoneInput[] = [{ key: "a", label: "A", dateExpression: { kind: "SOURCE", source: { kind: "PARAMETER", key: "agreedDate" } }, generationMode: "ONCE_PER_CYCLE" }];
    expect(() => computeOccurrenceDates(inputWith(milestones))).toThrow(MissingDeadlineInputError);
  });

  it("throws for a financial-year-end source when no year end was supplied", () => {
    const milestones: DeadlineMilestoneInput[] = [{ key: "a", label: "A", dateExpression: { kind: "SOURCE", source: { kind: "COMPANY_FIELD", field: "financialYearEnd" } }, generationMode: "ONCE_PER_CYCLE" }];
    expect(() => computeOccurrenceDates(inputWith(milestones))).toThrow(MissingDeadlineInputError);
  });

  it("aligns a financial year end landmark to the period", () => {
    const milestones: DeadlineMilestoneInput[] = [{ key: "a", label: "A", dateExpression: { kind: "SOURCE", source: { kind: "COMPANY_FIELD", field: "financialYearEnd" } }, generationMode: "ONCE_PER_CYCLE" }];
    const occurrences = computeOccurrenceDates(inputWith(milestones, { financialYearEnd: { day: 31, month: 3 } }));
    expect(sgText(occurrences[0].dueDate)).toBe("2026-03-31");
  });

  it("refuses applicability conditions the engine cannot evaluate", () => {
    const withConditions = inputWith(eci);
    withConditions.ruleVersion.applicability = { schemaVersion: 1, kind: "ALL", conditions: [{ kind: "FIELD_TRUE", field: "isGstRegistered" }] };
    expect(() => computeOccurrenceDates(withConditions)).toThrow(ValidationError);
  });

  it("refuses ONCE_PER_SCHEDULE_ENTRY milestones", () => {
    const milestones: DeadlineMilestoneInput[] = [{ key: "a", label: "A", dateExpression: { kind: "DAY_OF_MONTH", day: 5 }, generationMode: "ONCE_PER_SCHEDULE_ENTRY" }];
    expect(() => computeOccurrenceDates(inputWith(milestones))).toThrow(ValidationError);
  });

  it("refuses a period that ends before it starts", () => {
    expect(() => computeOccurrenceDates(inputWith(eci, { periodStart: sg(2026, 5, 1), periodEnd: sg(2026, 4, 1) }))).toThrow(ValidationError);
  });

  it("refuses a stored expression that does not match the language", () => {
    const milestones: DeadlineMilestoneInput[] = [{ key: "a", label: "A", dateExpression: { kind: "ADD_MONTHS", amount: 1, extra: true }, generationMode: "ONCE_PER_CYCLE" }];
    expect(() => computeOccurrenceDates(inputWith(milestones))).toThrow(ValidationError);
  });
});
