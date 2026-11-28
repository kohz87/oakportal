import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { createStageService } from "@/server/tasks/stages/create-stage-service";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { startStageTask } from "./helpers/make-stage-task";
import type { StageWorkspace } from "./helpers/stage-workspace-type";

// The date engine is mocked: each occurrence is due on its period end, so the expected dates are known.
vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    {
      key: "FILE",
      label: "File",
      dueDate: input.periodEnd,
      statutoryDueDate: input.periodEnd,
      milestones: [{ key: "FILE", label: "File", date: input.periodEnd }],
    },
  ]),
}));

let env: StageWorkspace;
beforeAll(async () => {
  env = await makeStageWorkspace("stage-deadlines");
});
afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
});

describe("Create service stage", () => {
  it("gives the new service its deadlines at once", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    await db.serviceVariantDeadlineRule.update({ where: { id: catalog.link.id }, data: { parameterDefaults: { ya: 2026 } } });
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    const result = await createStageService(env.ctx, { stageId });
    expect(result.created).toBe(true);
    expect(await db.deadlineOccurrence.count({ where: { clientServiceId: result.serviceId } })).toBeGreaterThan(0);
  });
});
