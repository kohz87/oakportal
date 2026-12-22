import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AutomationStepRun } from "@/generated/prisma/client";
import { releaseStep } from "./release-step";
import { stepBackoffMs } from "./step-backoff-ms";

const scoped = vi.hoisted(() => ({ updateMany: vi.fn() }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ automationStepRun: { updateMany: scoped.updateMany } }) }));

const STEP = { id: "step-1" } as AutomationStepRun;

describe("releaseStep", () => {
  beforeEach(() => {
    scoped.updateMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it("waits from the present, not from a clock read long before", async () => {
    const old = new Date(Date.now() - 10 * 60_000);
    expect(await releaseStep({} as never, STEP, "claim-1", old)).toBe("waiting");
    const { data } = scoped.updateMany.mock.calls[0]![0];
    expect(data.availableAt.getTime()).toBeGreaterThanOrEqual(Date.now() + stepBackoffMs(1) - 50);
  });

  it("says lost when the claim is no longer held", async () => {
    scoped.updateMany.mockResolvedValue({ count: 0 });
    expect(await releaseStep({} as never, STEP, "claim-1", new Date())).toBe("lost");
  });
});
