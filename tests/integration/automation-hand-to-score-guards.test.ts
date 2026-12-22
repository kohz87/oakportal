import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { makeAutomationCtx } from "@/lib/ctx/make-automation-ctx";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { CLIENT_ACT_TOOL_NAMES } from "@/lib/mcp/act-tool-names";
import { runHandToScoreStep } from "@/server/automations/actions/score/run-hand-to-score-step";
import { problemsForHandToScore } from "@/server/automations/problems-for-hand-to-score";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { buildAutomationPayload } from "@/server/score/payloads/build-automation-payload";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { setScoreTrigger } from "./helpers/set-score-trigger";

// What Hand to Score refuses or keeps the same: client-contact act tools, a timed-out call tried again, a long instruction, and a task that has
// its own stage instruction. sendTrigger is mocked (Score calls use node:http, so this mock is what keeps them off the network). Made-up data only.
const score = vi.hoisted(() => ({ calls: [] as { webhookId: string | undefined; body: string }[], timeouts: 0 }));
vi.mock("@/lib/score/send-trigger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/score/send-trigger")>()),
  sendTrigger: async (input: { webhookId?: string; body: string }) => {
    score.calls.push({ webhookId: input.webhookId, body: input.body });
    if (score.timeouts > 0) {
      score.timeouts -= 1;
      return { ok: false, reason: "timeout", message: "Score did not answer in time." };
    }
    return { ok: true, status: 200, bodyText: JSON.stringify({ ok: true, jobId: "job_zz_guard" }) };
  },
}));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function companyStep(label: string, instruction: string) {
  const fx = await makeBuilderFixture(label, AUTOMATION_GRANTS);
  workspaces.push(fx.workspaceId);
  await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", true);
  const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
  const config = { what: "company", instruction };
  const step = await claimedRecordStep({
    workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
    actionType: "HAND_TO_SCORE", config,
  });
  const ctx = makeAutomationCtx(fx.workspaceId, { id: step.automationId, name: step.automationName, ownerUserId: fx.staff.userId }, step.runId, ["companies:read"]);
  const turnOn = () =>
    problemsForHandToScore({ ...fx.staff.ctx, workspaceId: fx.workspaceId }, { trigger: "FORM_SUBMITTED", config, position: 0, steps: [{ actionType: "HAND_TO_SCORE", config }] });
  const links = () => db.scoreJobLink.count({ where: { id: idForEffect(step.effectKey, "scoreJobLink") } });
  return { fx, input: { ...step.adapterInput, ctx }, turnOn, links };
}

async function switchTool(workspaceId: string, toolName: string, enabled: boolean) {
  await db.mcpToolSetting.upsert({
    where: { workspaceId_toolName: { workspaceId, toolName } },
    create: { workspaceId, toolName, enabled },
    update: { enabled },
  });
}

describe("Hand to Score while Score may contact a client without approval", () => {
  it.each(CLIENT_ACT_TOOL_NAMES)("is refused at turn-on while %s is on, and allowed once it is off", async (tool) => {
    const step = await companyStep("score-act-on-" + tool.slice(0, 12), "ZZ UX TEST send the welcome email");
    await switchTool(step.fx.workspaceId, tool, true);
    const problems = await step.turnOn();
    expect(problems.some((text) => text.includes("Acts directly") && text.includes(tool))).toBe(true);

    await switchTool(step.fx.workspaceId, tool, false);
    expect(await step.turnOn()).toEqual([]);
  });

  it("is refused at run time with nothing sent and no link, and runs once the tool is off", async () => {
    const step = await companyStep("score-act-run", "ZZ UX TEST send the welcome email");
    await switchTool(step.fx.workspaceId, "send_client_email", true);
    score.calls.length = 0;

    await expect(runHandToScoreStep(step.input)).rejects.toBeInstanceOf(ValidationError);
    expect(score.calls).toHaveLength(0);
    expect(await step.links()).toBe(0);

    await switchTool(step.fx.workspaceId, "send_client_email", false);
    await runHandToScoreStep(step.input);
    expect(score.calls).toHaveLength(1);
    expect(await step.links()).toBe(1);
  });
});

describe("Hand to Score after a timed-out call", () => {
  it("sends the same webhook id again and writes one link", async () => {
    const step = await companyStep("score-timeout", "ZZ UX TEST slow answer");
    score.calls.length = 0;
    score.timeouts = 1;

    const failed = await runHandToScoreStep(step.input).catch((err: unknown) => err);
    // Not a ValidationError: the runner tries it again.
    expect(failed).toBeInstanceOf(Error);
    expect(failed).not.toBeInstanceOf(ValidationError);
    expect(await step.links()).toBe(0);
    await runHandToScoreStep(step.input);

    expect(score.calls).toHaveLength(2);
    expect(score.calls[1]!.webhookId).toBe(score.calls[0]!.webhookId);
    expect(await step.links()).toBe(1);
  });
});

describe("the Score instruction", () => {
  it("arrives whole at 478 characters, and 479 is refused", async () => {
    const instruction = "x".repeat(470) + " the end";
    const step = await companyStep("score-long", instruction);
    score.calls.length = 0;
    await runHandToScoreStep(step.input);
    const body = JSON.parse(score.calls[0]!.body) as { details: string[] };
    expect(body.details[0]).toBe("What Score should do: " + instruction);

    await expect(runHandToScoreStep({ ...step.input, effectKey: "zz-other", config: { what: "company", instruction: instruction + "y" } })).rejects.toBeInstanceOf(ValidationError);
  });

  it("is the only instruction when the task is on an Agent step with its own", async () => {
    const fx = await makeBuilderFixture("score-two-lines", [...AUTOMATION_GRANTS, ["tasks", "READ"], ["pipelines", "READ"]]);
    workspaces.push(fx.workspaceId);
    const pipeline = await db.taskPipeline.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Agent pipeline" } });
    const version = await db.taskPipelineVersion.create({ data: { workspaceId: fx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
    const task = await db.task.create({ data: { workspaceId: fx.workspaceId, pipelineVersionId: version.id, title: "ZZ UX TEST agent task" } });
    await db.taskStage.create({
      data: { workspaceId: fx.workspaceId, taskId: task.id, position: 0, name: "ZZ UX TEST draft", actionType: "AGENT_STEP", icon: "bot", actionConfig: { instruction: "ZZ UX TEST stage words" }, status: "IN_PROGRESS" },
    });
    const ctx = makeAutomationCtx(fx.workspaceId, { id: "ZZ-AUTO", name: "ZZ UX TEST", ownerUserId: fx.staff.userId }, "ZZ-RUN", ["tasks:read"]);

    const payload = await buildAutomationPayload(ctx, "PIPELINE_STEP", task.id);

    expect((payload.details ?? []).join("\n")).not.toContain("What Score should do");
    expect((payload.details ?? []).join("\n")).toContain("ZZ UX TEST draft");
  });
});
