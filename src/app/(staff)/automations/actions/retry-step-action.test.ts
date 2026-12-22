import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError } from "@/lib/errors";
import { RetryNeedsConfirmError } from "@/server/automations/retry-needs-confirm-error";
import { retryStepAction } from "./retry-step-action";

const retryStepRun = vi.fn();
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ userId: "ZZ UX TEST" }) }));
vi.mock("@/server/automations/retry-step-run", () => ({ retryStepRun: (...args: unknown[]) => retryStepRun(...args) }));
vi.mock("../_lib/revalidate-automations", () => ({ revalidateAutomations: () => {} }));

function form(extra: Record<string, string> = {}) {
  const data = new FormData();
  for (const [key, value] of Object.entries({ stepRunId: "step-1", ...extra })) data.set(key, value);
  return data;
}

describe("retryStepAction", () => {
  beforeEach(() => {
    retryStepRun.mockReset();
    retryStepRun.mockResolvedValue({ id: "step-1" });
  });

  it("asks the screen for a confirmation, with the server's sentence", async () => {
    retryStepRun.mockRejectedValue(new RetryNeedsConfirmError("ZZ UX TEST check Score first."));
    expect(await retryStepAction(null, form())).toMatchObject({ ok: false, error: "ZZ UX TEST check Score first.", needsConfirm: true });
  });

  it("does not ask for a confirmation after another refusal", async () => {
    retryStepRun.mockRejectedValue(new ConflictError("ZZ UX TEST changed."));
    const result = await retryStepAction(null, form());
    expect(result).toMatchObject({ ok: false, error: "ZZ UX TEST changed." });
    expect(result).not.toHaveProperty("needsConfirm");
  });

  it.each([
    [{ confirmed: "yes" }, true],
    [{}, false],
  ])("passes the confirmation on: %o", async (extra, confirmed) => {
    expect(await retryStepAction(null, form(extra))).toEqual({ ok: true });
    expect(retryStepRun).toHaveBeenCalledWith({ userId: "ZZ UX TEST" }, { stepRunId: "step-1", confirmed });
  });
});
