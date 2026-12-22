import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { runInAutomationScope } from "@/lib/automations/run-in-automation-scope";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { emitAutomationEvent } from "./events/emit-automation-event";
import type { AutomationTriggerName } from "./automation-kinds";
import { planEventRuns, type PlanAutomation } from "./run/plan-event-runs";

// Runtime loop guard: events written while a step runs never start a run, and the same events written outside a run always do.
// The emit path and the matcher's planning step are both real; only the transaction is a double.
const TRIGGERS: AutomationTriggerName[] = ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"];
const BASE = Date.parse("2026-12-21T00:00:00Z");
const dateArb = fc.integer({ min: 0, max: 5000 }).map((n) => new Date(BASE + n * 1000));

const automationArb: fc.Arbitrary<PlanAutomation> = fc.record({
  id: fc.uuid(),
  name: fc.constant('ZZ UX TEST automation'),
  status: fc.constantFrom("ENABLED", "PAUSED", "DRAFT"),
  trigger: fc.constantFrom(...TRIGGERS),
  formId: fc.option(fc.constantFrom("form_ZZ_1", "form_ZZ_2"), { nil: null }),
  enabledAt: fc.option(dateArb, { nil: null }),
  conditions: fc.constant({}),
});

const eventArb = fc.record({
  trigger: fc.constantFrom(...TRIGGERS),
  formId: fc.option(fc.constantFrom("form_ZZ_1", "form_ZZ_2"), { nil: null }),
  occurredAt: dateArb,
  inScope: fc.boolean(),
});

// Writes one event through the real emit helper, with the given ctx, optionally inside a run scope. Returns the row it wrote, or null.
async function writeEvent(
  automations: PlanAutomation[],
  event: { trigger: AutomationTriggerName; formId: string | null; inScope: boolean },
  index: number,
) {
  const rows: { originRunId: string | null; trigger: string; formId: string | null }[] = [];
  const tx = {
    automation: {
      count: async ({ where }: { where: { trigger: string; formId?: string } }) =>
        automations.filter((a) => a.status === "ENABLED" && a.trigger === where.trigger && (where.formId ? a.formId === where.formId : true)).length,
    },
    automationEvent: {
      createMany: async ({ data }: { data: { originRunId: string | null; trigger: string; formId: string | null }[] }) => {
        rows.push(...data);
        return { count: data.length };
      },
    },
  } as unknown as ScopedTx;
  const write = async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    // A fresh system ctx on purpose: the scope must cover it, not the ctx.
    const ctx = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST inner service", []);
    await emitAutomationEvent(tx, ctx, {
      trigger: event.trigger,
      eventKey: "ev:" + index,
      subjectId: "ZZ_SUBJECT_" + index,
      ...(event.trigger === "FORM_SUBMITTED" && event.formId ? { formId: event.formId } : {}),
    });
  };
  if (event.inScope) await runInAutomationScope("run_ZZ_" + index, write);
  else await write();
  return rows[0] ?? null;
}

describe("loop guard, runtime (property)", () => {
  it("an event written inside a run scope never produces a run; the same event outside one always matches", async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(automationArb, { maxLength: 5 }), fc.array(eventArb, { maxLength: 6 }), async (automations, events) => {
        for (const [index, event] of events.entries()) {
          const row = await writeEvent(automations, event, index);
          const occurredAt = event.occurredAt;
          if (row === null) {
            // No row is written only when no enabled automation listens for this trigger (and, for a form, this form).
            const listening = automations.some((a) => a.status === "ENABLED" && a.trigger === event.trigger && (event.trigger !== "FORM_SUBMITTED" || !event.formId || a.formId === event.formId));
            expect(listening).toBe(false);
            continue;
          }
          const plan = planEventRuns(
            { trigger: event.trigger, formId: event.formId, occurredAt, originRunId: row.originRunId, originAutomationName: row.originRunId ? "ZZ UX TEST automation" : null },
            automations,
            {},
          );
          if (event.inScope) {
            expect(row.originRunId).not.toBeNull();
            expect(plan.kind).toBe("caused-by");
          } else {
            expect(row.originRunId).toBeNull();
            const expected = automations.filter((a) => a.status === "ENABLED" && a.trigger === event.trigger && (a.formId ?? null) === (event.formId ?? null) && a.enabledAt !== null && a.enabledAt.getTime() <= occurredAt.getTime()).length;
            expect(plan.kind).toBe("matched");
            if (plan.kind === "matched") expect(plan.runs).toHaveLength(expected);
          }
        }
      }),
    );
  });
});
