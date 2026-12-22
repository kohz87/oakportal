import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { makeAutomationCtx } from "@/lib/ctx/make-automation-ctx";
import { db } from "@/lib/db/client";
import { PermissionError, ValidationError } from "@/lib/errors";
import { SCORE_BODY_KINDS } from "@/lib/score/trigger-body-kinds";
import { runHandToScoreStep } from "@/server/automations/actions/score/run-hand-to-score-step";
import type { AutomationActionInput } from "@/server/automations/actions/action-adapter";
import { problemsForHandToScore } from "@/server/automations/problems-for-hand-to-score";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { buildAutomationPayload } from "@/server/score/payloads/build-automation-payload";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { setScoreTrigger } from "./helpers/set-score-trigger";

// Hand to Score, end to end on the test database. The Score HTTP call is mocked (sendTrigger). Score calls use node:http, so
// the sendTrigger mock is what keeps them off the network. Made-up data only ("ZZ UX TEST").
const score = vi.hoisted(() => ({ calls: [] as { webhookId: string | undefined; triggerUrl: string; body: string }[] }));
vi.mock("@/lib/score/send-trigger", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/score/send-trigger")>();
  return {
    ...real,
    sendTrigger: async (input: { webhookId?: string; triggerUrl: string; body: string }) => {
      score.calls.push({ webhookId: input.webhookId, triggerUrl: input.triggerUrl, body: input.body });
      return { ok: true, status: 200, bodyText: JSON.stringify({ ok: true, jobId: "job_zz_" + String(score.calls.length) }) };
    },
  };
});

const workspaces: string[] = [];
const READ_GRANTS = ["companies:read", "intake:read", "tasks:read", "vault:read"];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  vi.stubGlobal("fetch", () => {
    throw new Error("ZZ UX TEST: no network in tests");
  });
});

afterAll(async () => {
  vi.unstubAllGlobals();
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeBuilderFixture(label, AUTOMATION_GRANTS);
  workspaces.push(fx.workspaceId);
  return fx;
}

// The automation's ctx for one step, with the read grants a Score payload needs.
function withReadGrants(input: AutomationActionInput, workspaceId: string, name: string): AutomationActionInput {
  const ctx = makeAutomationCtx(workspaceId, { id: input.automationId, name, ownerUserId: input.ownerUserId }, input.runId, READ_GRANTS);
  return { ...input, ctx };
}

describe("hand to Score, through the automation ctx", () => {
  it("hands a company once: a retry sends nothing and writes no second link", async () => {
    const fx = await setup("score-company");
    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", true);
    const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      subjectId: response.id,
      actionType: "HAND_TO_SCORE",
      config: { what: "company", instruction: "ZZ UX TEST check the filings" },
    });
    const input = withReadGrants(step.adapterInput, fx.workspaceId, "ZZ UX TEST Score");
    score.calls.length = 0;

    const first = await runHandToScoreStep(input);
    // The runner crashed before it recorded the step, so it runs the step again.
    const second = await runHandToScoreStep(input);

    expect(first.outputKind).toBe("scoreJobLink");
    expect(second).toEqual(first);
    expect(first.outputRef).toBe(idForEffect(step.effectKey, "scoreJobLink"));
    expect(score.calls).toHaveLength(1);
    const body = JSON.parse(score.calls[0]!.body) as { kind: string; details: string[]; recordId: string };
    expect(body.kind).toBe(SCORE_BODY_KINDS.HAND_COMPANY);
    expect(body.recordId).toBe(fx.staff.company.id);
    expect(body.details[0]).toBe("What Score should do: ZZ UX TEST check the filings");
    expect(score.calls[0]!.triggerUrl).toBe("https://score.example.test/hooks/zz-ux-test");
    expect(await db.scoreJobLink.count({ where: { id: first.outputRef } })).toBe(1);
    const link = await db.scoreJobLink.findFirstOrThrow({ where: { id: first.outputRef } });
    expect(link.createdById).toBe(fx.staff.userId);
    expect(link.jobId).toBe("job_zz_1");
  });

  it("a crash after Score answered sends the same webhook id again and still writes one link", async () => {
    const fx = await setup("score-crash");
    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", true);
    const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      subjectId: response.id,
      actionType: "HAND_TO_SCORE",
      config: { what: "company", instruction: "ZZ UX TEST look again" },
    });
    const input = withReadGrants(step.adapterInput, fx.workspaceId, "ZZ UX TEST Score crash");
    score.calls.length = 0;

    await runHandToScoreStep(input);
    // The link row was lost (a crash between the call and the write): the step runs again and calls Score with the same id.
    await db.scoreJobLink.deleteMany({ where: { id: idForEffect(step.effectKey, "scoreJobLink") } });
    await runHandToScoreStep(input);

    expect(score.calls).toHaveLength(2);
    expect(score.calls[1]!.webhookId).toBe(score.calls[0]!.webhookId);
    expect(await db.scoreJobLink.count({ where: { id: idForEffect(step.effectKey, "scoreJobLink") } })).toBe(1);
  });

  it("refuses at run time when the trigger is switched off: nothing is sent and no link is written", async () => {
    const fx = await setup("score-off-run");
    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", false);
    const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId,
      ownerId: fx.staff.userId,
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      subjectId: response.id,
      actionType: "HAND_TO_SCORE",
      config: { what: "company", instruction: "ZZ UX TEST off" },
    });
    score.calls.length = 0;

    await expect(runHandToScoreStep(withReadGrants(step.adapterInput, fx.workspaceId, "ZZ UX TEST off"))).rejects.toBeInstanceOf(ValidationError);
    expect(score.calls).toHaveLength(0);
    expect(await db.scoreJobLink.count({ where: { id: idForEffect(step.effectKey, "scoreJobLink") } })).toBe(0);
  });

  it("refuses at enable time when the trigger is switched off, and clears once it is on", async () => {
    const fx = await setup("score-off-enable");
    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", false);
    const ctx = { ...fx.staff.ctx, workspaceId: fx.workspaceId };
    const config = { what: "company", instruction: "ZZ UX TEST enable" };
    const steps = [{ actionType: "HAND_TO_SCORE" as const, config }];
    const off = await problemsForHandToScore(ctx, { trigger: "FORM_SUBMITTED", config, position: 0, steps });
    expect(off.some((text) => text.includes("is not switched on for Score"))).toBe(true);

    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", true);
    expect(await problemsForHandToScore(ctx, { trigger: "FORM_SUBMITTED", config, position: 0, steps })).toEqual([]);
  });

  it("refuses a choice that does not fit the trigger, and a task step that is not earlier", async () => {
    const fx = await setup("score-fit");
    await setScoreTrigger(fx.workspaceId, "VAULT_DOCUMENT", true);
    const ctx = { ...fx.staff.ctx, workspaceId: fx.workspaceId };
    const vault = { what: "finalised_vault_copy", instruction: "ZZ UX TEST vault" };
    const vaultProblems = await problemsForHandToScore(ctx, { trigger: "FORM_SUBMITTED", config: vault, position: 0, steps: [{ actionType: "HAND_TO_SCORE", config: vault }] });
    expect(vaultProblems.some((text) => text.includes("finalised document"))).toBe(true);

    const task = { what: "task_from_step:2", instruction: "ZZ UX TEST task" };
    const taskProblems = await problemsForHandToScore(ctx, { trigger: "FORM_SUBMITTED", config: task, position: 1, steps: [{ actionType: "START_TASK", config: {} }, { actionType: "HAND_TO_SCORE", config: task }] });
    expect(taskProblems.some((text) => text.includes("earlier Start a task step"))).toBe(true);
  });

  it("builds each record's payload only with the read it needs, under the automation ctx", async () => {
    const fx = await setup("score-reads");
    const withGrant = makeAutomationCtx(fx.workspaceId, { id: "ZZ-AUTO", name: "ZZ UX TEST reads", ownerUserId: fx.staff.userId }, "ZZ-RUN", ["companies:read"]);
    const payload = await buildAutomationPayload(withGrant, "HAND_COMPANY", fx.staff.company.id);
    expect(payload.recordId).toBe(fx.staff.company.id);
    expect(payload.title).toBe("Company summary");

    const withoutGrant = makeAutomationCtx(fx.workspaceId, { id: "ZZ-AUTO", name: "ZZ UX TEST reads", ownerUserId: fx.staff.userId }, "ZZ-RUN", []);
    await expect(buildAutomationPayload(withoutGrant, "HAND_COMPANY", fx.staff.company.id)).rejects.toBeInstanceOf(PermissionError);
    // The intake item read needs its own grant before it reads anything.
    await expect(buildAutomationPayload(withoutGrant, "INTAKE_ITEM", "ZZ-NO-SUCH-ITEM")).rejects.toBeInstanceOf(PermissionError);
  });
});
