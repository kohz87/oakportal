import { describe, expect, it } from "vitest";
import fc from "fast-check";
import type { PlanAutomation } from "./plan-event-runs";
import { planEventRuns } from "./plan-event-runs";

const BASE = Date.parse("2026-12-21T00:00:00Z");
const automation = (over: Partial<PlanAutomation> = {}): PlanAutomation => ({
  id: "auto_ZZ_1",
  name: "ZZ UX TEST onboarding",
  status: "ENABLED",
  trigger: "FORM_SUBMITTED",
  formId: "form_ZZ_1",
  enabledAt: new Date(BASE),
  conditions: {},
  ...over,
});
const event = (over: Partial<Parameters<typeof planEventRuns>[0]> = {}) => ({
  trigger: "FORM_SUBMITTED" as const,
  formId: "form_ZZ_1",
  occurredAt: new Date(BASE + 60_000),
  originRunId: null,
  originAutomationName: null,
  ...over,
});

describe("off by default: an event from before an automation was turned on never runs it (property)", () => {
  it("no run for any enabledAt after occurredAt, and a run for any enabledAt at or before it", () => {
    fc.assert(
      fc.property(fc.integer({ min: -100_000, max: 100_000 }), (offsetMs) => {
        const enabledAt = new Date(BASE + offsetMs);
        const plan = planEventRuns(event(), [automation({ enabledAt })], {});
        expect(plan.kind).toBe("matched");
        if (plan.kind !== "matched") return;
        expect(plan.runs.length).toBe(enabledAt.getTime() <= BASE + 60_000 ? 1 : 0);
      }),
    );
  });

  it("an automation that was never enabled (enabledAt null) does not run", () => {
    const plan = planEventRuns(event(), [automation({ enabledAt: null })], {});
    expect(plan.kind === "matched" && plan.runs.length).toBe(0);
  });
});

describe("planEventRuns", () => {
  it("skips a run with the reason when the conditions are not met, and runs when they are", () => {
    const conditions = { groups: [{ logic: "and", rules: [{ fieldKey: "answer.entity_type", operator: "equals", value: "Company", simple: false }] }] };
    const plan = planEventRuns(event(), [automation({ id: "a1", conditions }), automation({ id: "a2", conditions: {} })], { "answer.entity_type": "Sole proprietor" });
    expect(plan).toEqual({
      kind: "matched",
      runs: [
        { automationId: "a1", conditionsMet: false, skipReason: "Conditions not met: entity_type did not match." },
        { automationId: "a2", conditionsMet: true, skipReason: null },
      ],
    });
  });

  it("an event caused by an automation is never matched, and says which one", () => {
    const plan = planEventRuns(event({ originRunId: "run_ZZ_9", originAutomationName: "ZZ UX TEST onboarding" }), [automation()], {});
    expect(plan).toEqual({ kind: "caused-by", reason: "Caused by automation ZZ UX TEST onboarding." });
  });

  it("ignores paused, other-form and other-trigger automations", () => {
    const plan = planEventRuns(
      event(),
      [automation({ status: "PAUSED" }), automation({ formId: "form_ZZ_2" }), automation({ trigger: "ENVELOPE_COMPLETED", formId: null })],
      {},
    );
    expect(plan).toEqual({ kind: "matched", runs: [] });
  });
});
