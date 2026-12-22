import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { recordStepFailure } from "./record-step-failure";

// The text a person reads when a step has used every try.
const marked = vi.hoisted(() => vi.fn<(...args: unknown[]) => Promise<"done">>(async () => "done"));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: vi.fn() }));
vi.mock("./mark-step-needs-attention", () => ({ markStepNeedsAttention: marked }));

const STEP = { id: "ZZ_step", runId: "ZZ_run", claimToken: "ZZ", attempts: 5 };

describe("recordStepFailure", () => {
  it("does not promise another try once the tries are used up", async () => {
    const info = { permanent: false, code: "Error", message: "Something went wrong. It will be tried again." };
    expect(await recordStepFailure({} as Ctx, STEP, "ZZ", info, new Date())).toBe("attention");
    expect(marked.mock.calls[0]![2]).toBe("Tried 5 times without success. Check the run, then retry it.");
  });

  it("counts the wait from the present when the job's clock is old", async () => {
    const updateMany = vi.fn<(args: { data: { availableAt: Date } }) => Promise<{ count: number }>>(async () => ({ count: 1 }));
    vi.mocked(getScopedDb).mockReturnValue({ automationStepRun: { updateMany } } as never);
    const started = Date.now();
    const info = { permanent: false, code: "Error", message: "ZZ" };
    expect(await recordStepFailure({} as Ctx, { ...STEP, attempts: 1 }, "ZZ", info, new Date(started - 10 * 60 * 1000))).toBe("retry");
    expect(updateMany.mock.calls[0]![0].data.availableAt.getTime()).toBeGreaterThanOrEqual(started + 60 * 1000);
  });

  it("keeps the message of a permanent error", async () => {
    marked.mockClear();
    await recordStepFailure({} as Ctx, STEP, "ZZ", { permanent: true, code: "VALIDATION", message: "ZZ plain reason" }, new Date());
    expect(marked.mock.calls[0]![2]).toBe("ZZ plain reason");
  });
});
