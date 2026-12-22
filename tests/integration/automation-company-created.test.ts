import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { createAutomation } from "@/server/automations/create-automation";
import { enableAutomation } from "@/server/automations/enable-automation";
import { getAutomationRun } from "@/server/automations/get-automation-run";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { updateAutomation } from "@/server/automations/update-automation";
import { createCompany } from "@/server/companies/create-company";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { setScoreTrigger } from "./helpers/set-score-trigger";
import { uniqueSuffix } from "./helpers/unique-suffix";

// "A company is created" from start to finish: build it in the services, turn it on, create a company, run the pass, read the run. The Score
// HTTP call is mocked (sendTrigger). Score calls use node:http, so
// the sendTrigger mock is what keeps them off the network. Made-up data only.
const score = vi.hoisted(() => ({ calls: 0 }));
vi.mock("@/lib/score/send-trigger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/score/send-trigger")>()),
  sendTrigger: async () => {
    score.calls += 1;
    return { ok: true, status: 200, bodyText: JSON.stringify({ ok: true, jobId: "job_zz" }) };
  },
}));

const workspaces: string[] = [];
beforeAll(() => {
  vi.stubGlobal("fetch", () => {
    throw new Error("ZZ UX TEST: no network in tests");
  });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

describe("a company is created", () => {
  it("hands a matching company to Score once, and skips one that does not match, saying why", async () => {
    const fx = await makeBuilderFixture("au-new-co", [...AUTOMATION_GRANTS, ["companies", "READ"], ["companies", "CREATE"]]);
    workspaces.push(fx.workspaceId);
    await setScoreTrigger(fx.workspaceId, "HAND_COMPANY", true);
    const { id, name } = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST new company " + uniqueSuffix(), trigger: "COMPANY_CREATED" });
    await updateAutomation(fx.staff.ctx, {
      automationId: id,
      name,
      trigger: "COMPANY_CREATED",
      formId: null,
      conditions: { groups: [{ logic: "and", rules: [{ fieldKey: "company.riskRating", operator: "equals", value: "HIGH" }] }] },
      steps: [{ actionType: "HAND_TO_SCORE", config: { what: "company", instruction: "ZZ UX TEST look at this company" } }],
    });
    await enableAutomation(fx.staff.ctx, { automationId: id });

    const high = await createCompany(fx.staff.ctx, { uen: "ZZH" + uniqueSuffix().slice(0, 6), name: "ZZ UX TEST High Pte Ltd", riskRating: "HIGH" });
    const low = await createCompany(fx.staff.ctx, { uen: "ZZL" + uniqueSuffix().slice(0, 6), name: "ZZ UX TEST Low Pte Ltd", riskRating: "LOW" });
    const system = makeSystemCtx(fx.workspaceId, "Automations", []);
    await runWorkspaceAutomations(system);
    await runWorkspaceAutomations(system);

    expect(score.calls).toBe(1);
    const events = await db.automationEvent.findMany({ where: { workspaceId: fx.workspaceId, trigger: "COMPANY_CREATED" } });
    const runFor = async (companyId: string) => {
      const event = events.find((row) => row.subjectId === companyId)!;
      const run = await db.automationRun.findFirstOrThrow({ where: { eventId: event.id } });
      return getAutomationRun(fx.staff.ctx, { runId: run.id });
    };
    const done = await runFor(high.id);
    expect(done.status).toBe("SUCCEEDED");
    expect(done.companyHref).toBe("/companies/" + high.id);
    expect(done.rules).toEqual([{ label: "Risk rating is High", met: true }]);
    expect(done.facts).toContainEqual({ label: "Risk rating", value: "High" });
    expect(done.steps[0]).toMatchObject({ status: "SUCCEEDED", outputKind: "scoreJobLink", scoreJob: { resource: "companies", resourceId: high.id, queued: false } });
    const skipped = await runFor(low.id);
    expect(skipped.status).toBe("SKIPPED");
    expect(skipped.skipReason).toBe("Conditions not met: Risk rating did not match.");
  });
});
