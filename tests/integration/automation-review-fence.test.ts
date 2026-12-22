import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { pauseAutomationsAfterRestore } from "@/lib/backup/restore/pause-automations-after-restore";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// A step closed while its AI call is in flight must not write its review afterwards. The AI call is mocked. Made-up data only.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const COMPLETED = JSON.stringify({ reviewRequired: true, severity: "high", summary: "ZZ follow up", tags: [], sections: [] });

describe("AI review write fenced by the step's claim", () => {
  it.each([
    ["a completed review", "au-fence-ok", COMPLETED],
    ["an unreadable reply", "au-fence-bad", "not an answer"],
  ])("writes nothing for %s once a restore has closed the step", async (_name, label, text) => {
    const fx = await makeResponseFixture(label);
    const { workspaceId } = fx;
    workspaces.push(workspaceId);
    const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
    const response = await fx.addResponse();
    await db.automationEvent.create({
      data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id, subjectId: response.id, formId: fx.formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    ai.complete.mockReset().mockImplementation(async () => {
      await db.$transaction((tx) => pauseAutomationsAfterRestore(tx, workspaceId));
      return { text, model: "zz/model" };
    });

    await runWorkspaceAutomations(makeSystemCtx(workspaceId, "Automations", []), new Date(Date.now() + 1000));

    expect(ai.complete).toHaveBeenCalledTimes(1);
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect((stored.metadata as Record<string, unknown> | null)?.aiReview).toBeUndefined();
    expect([stored.aiReviewStatus, stored.hasUnresolvedAiWarning]).toEqual([null, false]);
    expect(await db.auditLog.count({ where: { workspaceId, action: "FORM_AI_REVIEW" } })).toBe(0);
    expect((await db.automationStepRun.findFirstOrThrow({ where: { workspaceId } })).status).toBe("NEEDS_ATTENTION");
  });
});
