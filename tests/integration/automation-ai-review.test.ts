import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { runAiReviewStep } from "@/server/automations/actions/ai-review/run-ai-review-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeClaimedStep } from "./helpers/make-claimed-step";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// A retry of an AI review step: a stored failed review is asked again, a completed one is not. The AI call is mocked.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

let workspaceId = "";
afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("AI review step retry", () => {
  it("calls the AI again after a failed review and not after a completed one", async () => {
    const fx = await makeResponseFixture("au-ai-retry");
    workspaceId = fx.workspaceId;
    const response = await fx.addResponse();
    const ctx = makeSystemCtx(workspaceId, "ZZ UX TEST automation", []);
    const input = {
      ctx,
      runId: "ZZ_run",
      automationId: "ZZ_automation",
      ownerUserId: null,
      position: 0,
      config: {},
      subject: { id: response.id, trigger: "FORM_SUBMITTED" as const, formId: fx.formId },
      effectKey: "ZZ_effect_key",
      claim: await makeClaimedStep({ workspaceId, ownerId: fx.staff.userId, formId: fx.formId, subjectId: response.id }),
    };
    const stored = async () => (await db.formSubmission.findFirstOrThrow({ where: { id: response.id } })).aiReviewStatus;

    ai.complete.mockResolvedValueOnce({ text: "not an answer", model: "zz/model" });
    await expect(runAiReviewStep(input)).rejects.toThrow("could not be read");
    expect(await stored()).toBe("failed");

    ai.complete.mockResolvedValueOnce({ text: JSON.stringify({ reviewRequired: false, severity: null, summary: "Nothing to follow up", tags: [], sections: [] }), model: "zz/model" });
    await runAiReviewStep(input);
    expect(await stored()).toBe("completed");
    expect(ai.complete).toHaveBeenCalledTimes(2);

    await runAiReviewStep(input);
    expect(ai.complete).toHaveBeenCalledTimes(2);
  });
});
