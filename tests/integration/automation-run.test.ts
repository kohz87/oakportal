import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { checkSignatureAnswer } from "@/server/forms/check-signature-answer";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// One whole pass of the runner against the database: an event is matched, its step runs as the owner, and the outcome is recorded.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("automation runner", () => {
  it("matches a response event and runs its AI review, and skips an event written by an automation", async () => {
    const fx = await makeResponseFixture("au-runner");
    const { workspaceId } = fx;
    workspaces.push(workspaceId);
    const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
    await db.formField.create({ data: { workspaceId, formId: fx.formId, type: "SIGNATURE", key: "sign", label: "Signature", position: 4 } });
    await db.formField.create({ data: { workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "passport_no", label: "Passport number", position: 5 } });
    // A drawn signature as the form stores it: large, and nothing but an image.
    const rgba = new Uint8Array(200 * 100 * 4);
    for (let i = 0; i < rgba.length; i += 1) rgba[i] = i % 4 === 3 ? 255 : (i * 7919) % 251;
    const drawn = checkSignatureAnswer("data:image/png;base64," + Buffer.from(encodeRgbaPng(200, 100, rgba)).toString("base64"), true).value;
    const response = await fx.addResponse({ answers: { sign: drawn, passport_no: "K12345678" } });
    const file = await db.storedFile.create({
      data: { workspaceId, storageKey: "ZZ/" + response.id, name: "ZZ UX TEST scan.pdf", mimeType: "application/pdf", sizeBytes: 1, sha256: "0".repeat(64) },
    });
    await db.formUpload.create({ data: { workspaceId, formId: fx.formId, submissionId: response.id, fieldKey: "passport", fileId: file.id } });
    const event = (key: string, originRunId: string | null) =>
      db.automationEvent.create({
        data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: key, subjectId: response.id, formId: fx.formId, originRunId, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
      });
    await event("form:" + response.id, null);
    ai.complete.mockResolvedValue({ text: JSON.stringify({ reviewRequired: false, severity: null, summary: "Nothing to follow up", tags: [], sections: [] }), model: "zz/model" });
    const ctx = makeSystemCtx(workspaceId, "Automations", []);

    expect(await runWorkspaceAutomations(ctx, new Date(Date.now() + 1000))).toEqual({ matched: 1, ran: 1, failed: 0, needsAttention: 0 });
    const run = await db.automationRun.findFirstOrThrow({ where: { workspaceId } });
    expect(run.status).toBe("SUCCEEDED");
    const sent = ai.complete.mock.calls[0]![1].messages[1].content as string;
    expect(sent).toContain("Provided");
    expect(sent).not.toContain("data:image");
    expect(sent).not.toContain("K12345678");
    expect(sent.length).toBeLessThan(5000);
    expect(run.facts).toMatchObject({ "answer.sign": "Provided" });
    expect(JSON.stringify(run.facts)).not.toContain("K12345678");
    const stored = await db.formSubmission.findFirstOrThrow({ where: { id: response.id } });
    expect(stored.aiReviewStatus).toBe("completed");
    expect(JSON.stringify(stored.metadata)).toContain("ZZ UX TEST scan.pdf");

    const caused = await event("rerun:ZZ:1", run.id);
    await runWorkspaceAutomations(ctx, new Date(Date.now() + 1000));
    const skipped = await db.automationEvent.findFirstOrThrow({ where: { id: caused.id } });
    expect(skipped.status).toBe("SKIPPED");
    expect(skipped.lastError).toContain(automation.name);
    expect(await db.automationRun.count({ where: { workspaceId } })).toBe(1);
  });

  it("pauses the automation and asks for a person when its owner lacks a permission the step needs", async () => {
    const fx = await makeResponseFixture("au-runner-denied", [["forms", "READ"]]);
    const { workspaceId } = fx;
    workspaces.push(workspaceId);
    const automation = await makeAutomation({ workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId, automationId: automation.id, position: 1, actionType: "AI_REVIEW", config: {} } });
    const response = await fx.addResponse();
    await db.automationEvent.create({
      data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + response.id, subjectId: response.id, formId: fx.formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    ai.complete.mockClear();

    const counts = await runWorkspaceAutomations(makeSystemCtx(workspaceId, "Automations", []), new Date(Date.now() + 1000));
    expect(counts).toEqual({ matched: 1, ran: 0, failed: 1, needsAttention: 1 });
    const paused = await db.automation.findFirstOrThrow({ where: { id: automation.id } });
    expect(paused.status).toBe("PAUSED");
    expect(paused.pausedReason).toBeTruthy();
    expect((await db.automationStepRun.findFirstOrThrow({ where: { workspaceId } })).status).toBe("NEEDS_ATTENTION");
    expect((await db.automationRun.findFirstOrThrow({ where: { workspaceId } })).status).toBe("NEEDS_ATTENTION");
    expect(await db.auditLog.count({ where: { workspaceId, action: "AUTOMATION_STEP_FAILED" } })).toBe(1);
    expect(ai.complete).not.toHaveBeenCalled();
  });
});
