import { describe, expect, it } from "vitest";
import { runInAutomationScope } from "@/lib/automations/run-in-automation-scope";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { emitAutomationEvent } from "./emit-automation-event";

interface Row {
  workspaceId: string;
  trigger: string;
  eventKey: string;
  originRunId: string | null;
  actorType: string;
  actorName: string;
  formId: string | null;
}

// A transaction double: counts the listening automations and keeps the rows, enforcing the unique eventKey the way the database does.
function fakeTx(listeners: number) {
  const rows: Row[] = [];
  const keys = new Set<string>();
  const tx = {
    automation: { count: async () => listeners },
    automationEvent: {
      createMany: async ({ data, skipDuplicates }: { data: Row[]; skipDuplicates?: boolean }) => {
        let count = 0;
        for (const row of data) {
          if (keys.has(row.eventKey)) {
            if (skipDuplicates) continue;
            throw new Error("Unique constraint failed on eventKey");
          }
          keys.add(row.eventKey);
          rows.push(row);
          count += 1;
        }
        return { count };
      },
    },
  };
  return { rows, tx: tx as unknown as ScopedTx };
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 1));

describe("emitAutomationEvent", () => {
  it("writes no row when no enabled automation listens", async () => {
    const { rows, tx } = fakeTx(0);
    const ctx = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST job", []);
    const written = await emitAutomationEvent(tx, ctx, { trigger: "FORM_SUBMITTED", eventKey: "form:ZZ1", subjectId: "ZZ1", formId: "form_ZZ" });
    expect(written).toBe("none");
    expect(rows).toHaveLength(0);
  });

  it("writes one row when a listener is enabled, with the actor from the ctx", async () => {
    const { rows, tx } = fakeTx(1);
    const ctx = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST job", []);
    const written = await emitAutomationEvent(tx, ctx, { trigger: "FORM_SUBMITTED", eventKey: "form:ZZ2", subjectId: "ZZ2", formId: "form_ZZ" });
    expect(written).toBe("written");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ workspaceId: "ws_ZZ_UX_TEST", trigger: "FORM_SUBMITTED", eventKey: "form:ZZ2", actorType: "SYSTEM", formId: "form_ZZ" });
    expect(rows[0]!.actorName.length).toBeLessThanOrEqual(200);
  });

  it("adds nothing for a repeated key (a retry, a double tap or a second completion)", async () => {
    const { rows, tx } = fakeTx(1);
    const ctx = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST job", []);
    const input = { trigger: "ENVELOPE_COMPLETED" as const, eventKey: "envelope:ZZ3", subjectId: "ZZ3" };
    expect(await emitAutomationEvent(tx, ctx, input)).toBe("written");
    expect(await emitAutomationEvent(tx, ctx, input)).toBe("duplicate");
    expect(rows).toHaveLength(1);
  });

  it("tags the event with the run id when written inside a run scope", async () => {
    const { rows, tx } = fakeTx(1);
    const ctx = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST job", []);
    await runInAutomationScope("run_ZZ_SCOPE", async () => {
      await pause();
      await emitAutomationEvent(tx, ctx, { trigger: "COMPANY_CREATED", eventKey: "company:ZZ4", subjectId: "ZZ4" });
    });
    expect(rows[0]!.originRunId).toBe("run_ZZ_SCOPE");
  });

  it("tags the event from a freshly built system ctx inside a scope (the scope, not the ctx, decides)", async () => {
    const { rows, tx } = fakeTx(1);
    await runInAutomationScope("run_ZZ_FRESH", async () => {
      await pause();
      const fresh = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST inner service", []);
      await emitAutomationEvent(tx, fresh, { trigger: "DOCUMENT_FINALISED", eventKey: "doc:ZZ5:r1", subjectId: "ZZ5" });
    });
    expect(rows[0]!.originRunId).toBe("run_ZZ_FRESH");
  });

  it("leaves originRunId null outside any scope", async () => {
    const { rows, tx } = fakeTx(1);
    const ctx = makeSystemCtx("ws_ZZ_UX_TEST", "ZZ UX TEST job", []);
    await emitAutomationEvent(tx, ctx, { trigger: "COMPANY_CREATED", eventKey: "company:ZZ6", subjectId: "ZZ6" });
    expect(rows[0]!.originRunId).toBeNull();
  });
});
