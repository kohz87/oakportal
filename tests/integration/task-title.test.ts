import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { NotFoundError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { buildTaskTitle } from "@/server/tasks/build-task-title";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"], ["pipelines", "CREATE"], ["pipelines", "UPDATE"], ["tasks", "READ"], ["tasks", "CREATE"], ["companies", "READ"], ["companies", "CREATE"],
];

async function tenant(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return personCtx(user.id, ws.id, role.id);
}

describe("buildTaskTitle", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("builds '<Pipeline> - <Company>' from the checked names, and plain names without a company or a pipeline", async () => {
    const ctx = await tenant("task-title");
    const created = (await createPipeline(ctx, { name: "Client Onboarding" })) as { draftVersionId: string };
    await addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
    await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
    const company = await createCompany(ctx, { uen: "202699102K", name: "Harbourline Logistics Pte. Ltd." });
    expect(await buildTaskTitle(ctx, { pipelineVersionId: created.draftVersionId, companyId: company.id })).toBe("Client Onboarding - Harbourline Logistics Pte. Ltd.");
    expect(await buildTaskTitle(ctx, { pipelineVersionId: created.draftVersionId })).toBe("Client Onboarding");
    expect(await buildTaskTitle(ctx, { companyId: company.id })).toBe("Ad hoc task - Harbourline Logistics Pte. Ltd.");
    expect(await buildTaskTitle(ctx, {})).toBe("Ad hoc task");
  });

  it("refuses a company or pipeline version that is not in the caller's workspace (the title never names it)", async () => {
    const mine = await tenant("task-title-mine");
    const other = await tenant("task-title-other");
    const foreign = await createCompany(other, { uen: "202699103K", name: "Kopi Lane Holdings" });
    await expect(buildTaskTitle(mine, { companyId: foreign.id })).rejects.toBeInstanceOf(NotFoundError);
    await expect(buildTaskTitle(mine, { pipelineVersionId: "clxnotapipelineversion" })).rejects.toBeInstanceOf(NotFoundError);
  });
});
