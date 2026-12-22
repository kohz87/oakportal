import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { runHandToScoreStep } from "@/server/automations/actions/score/run-hand-to-score-step";
import { resumeStepWithCompany } from "@/server/automations/resume-step-with-company";
import { effectKeyFor } from "@/server/automations/run/effect-key";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { setScoreTrigger } from "./helpers/set-score-trigger";

// "Choose company" for a company hand-over: the step waits, the choice is carried to a later hand-over, and a chosen company that was deleted
// waits again. sendTrigger is mocked (Score calls use node:http, so this mock is what keeps them off the network). Made-up data only.
const score = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@/lib/score/send-trigger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/score/send-trigger")>()),
  sendTrigger: async () => {
    score.calls += 1;
    return { ok: true, status: 200, bodyText: JSON.stringify({ ok: true, jobId: "job_zz_company" }) };
  },
}));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const CONFIG = { what: "company", instruction: "ZZ UX TEST check the company" };

describe("Hand a company to Score when there is no company", () => {
  it("waits for Choose company, carries the choice to a later step, and waits again once that company is deleted", async () => {
    const fx = await makeBuilderFixture("score-choose", [...AUTOMATION_GRANTS, ["companies", "READ"]]);
    workspaces.push(fx.workspaceId);
    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", true);
    const response = await fx.addResponse({ answers: {} });
    const first = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "HAND_TO_SCORE", config: CONFIG,
    });
    const planned = [0, 1].map((position) => ({ position, actionType: "HAND_TO_SCORE", config: CONFIG }));
    await db.automationRun.update({ where: { id: first.runId }, data: { definition: { revision: 1, conditions: {}, steps: planned, skipReason: null } } });
    const later = await db.automationStepRun.create({
      data: { workspaceId: fx.workspaceId, runId: first.runId, position: 1, actionType: "HAND_TO_SCORE", effectKey: effectKeyFor(fx.workspaceId, first.runId, 1) },
    });
    const stepRow = (id: string) => db.automationStepRun.findFirstOrThrow({ where: { id } });
    // What the runner does with a refused step.
    const close = (id: string) => db.automationStepRun.update({ where: { id }, data: { status: "NEEDS_ATTENTION", claimToken: null, leaseExpiresAt: null } });

    await expect(runHandToScoreStep(first.adapterInput)).rejects.toBeInstanceOf(ValidationError);
    expect((await stepRow(first.stepId)).needsInput).toBe("company");
    expect(score.calls).toBe(0);

    await close(first.stepId);
    await resumeStepWithCompany(fx.staff.ctx, { stepRunId: first.stepId, companyId: fx.staff.company.id });
    const stored = (await db.automationRun.findFirstOrThrow({ where: { id: first.runId } })).definition as { steps: { config: { chosenCompanyId?: string } }[] };
    expect(stored.steps[1]!.config.chosenCompanyId).toBe(fx.staff.company.id);

    const claimToken = randomUUID();
    await db.automationStepRun.update({ where: { id: later.id }, data: { status: "PROCESSING", claimToken, leaseExpiresAt: new Date(Date.now() + 60_000) } });
    const laterInput = { ...first.adapterInput, position: 1, config: stored.steps[1]!.config, effectKey: later.effectKey, claim: { stepRunId: later.id, claimToken } };
    const made = await runHandToScoreStep(laterInput);
    expect(score.calls).toBe(1);
    expect((await db.scoreJobLink.findFirstOrThrow({ where: { id: made.outputRef } })).resourceId).toBe(fx.staff.company.id);

    // A fresh copy of that step, with no link yet, after the chosen company is deleted.
    await db.scoreJobLink.deleteMany({ where: { id: idForEffect(later.effectKey, "scoreJobLink") } });
    await db.company.update({ where: { id: fx.staff.company.id }, data: { deletedAt: new Date() } });
    await expect(runHandToScoreStep(laterInput)).rejects.toBeInstanceOf(ValidationError);
    expect((await stepRow(later.id)).needsInput).toBe("company");
    expect(score.calls).toBe(1);
  });
});
