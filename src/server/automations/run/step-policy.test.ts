import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { AppError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { STEP_MAX_ATTEMPTS } from "./automation-run-constants";
import { classifyStepError } from "./classify-step-error";
import { stepBackoffMs } from "./step-backoff-ms";
import { stepClaimFields } from "./step-claim-fields";
import { stepFailureOutcome } from "./step-failure-outcome";

const MINUTE = 60_000;

describe("step retry policy", () => {
  it("waits one, two, four, eight and sixteen minutes, never more than an hour", () => {
    expect([1, 2, 3, 4, 5].map((n) => stepBackoffMs(n) / MINUTE)).toEqual([1, 2, 4, 8, 16]);
    expect(stepBackoffMs(20)).toBe(60 * MINUTE);
  });

  it("a permanent error goes to Needs attention at once, and so does the last allowed try (property)", () => {
    const now = new Date("2026-12-21T00:00:00Z");
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 9 }), fc.boolean(), (attempts, permanent) => {
        const outcome = stepFailureOutcome({ attempts, permanent, now });
        const shouldGiveUp = permanent || attempts >= STEP_MAX_ATTEMPTS;
        expect(outcome.status === "NEEDS_ATTENTION").toBe(shouldGiveUp);
        if (!shouldGiveUp) expect(outcome.availableAt.getTime()).toBeGreaterThan(now.getTime());
      }),
    );
  });
});

describe("taking a step", () => {
  it("clears a company question left by an earlier try", () => {
    expect(stepClaimFields(new Date("2026-12-21T00:00:00Z"), "t").needsInput).toBeNull();
  });
});

describe("classifyStepError", () => {
  it("treats bad input, missing permission, missing record and an unusable AI connector as permanent", () => {
    expect(classifyStepError(new ValidationError("ZZ bad input")).permanent).toBe(true);
    expect(classifyStepError(new PermissionError("ZZ no")).permanent).toBe(true);
    expect(classifyStepError(new NotFoundError("ZZ gone")).permanent).toBe(true);
    expect(classifyStepError(new AppError("No AI connector is set up yet.", "AI_NOT_SET_UP", 422)).permanent).toBe(true);
  });

  it("treats anything else as retryable, with a generic message", () => {
    const info = classifyStepError(new Error("ZZ secret connection string postgres://user:pass@host"));
    expect(info.permanent).toBe(false);
    expect(info.message).not.toContain("postgres://");
  });
});
