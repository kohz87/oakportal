import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { createTask } from "@/server/tasks/create-task";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("NEXT_REDIRECT " + url);
  },
  unstable_rethrow: () => {},
}));

import { createTaskAction } from "@/app/(staff)/tasks/actions/create-task-action";

const GRANTS = [
  ["tasks", "READ"], ["tasks", "CREATE"], ["pipelines", "READ"], ["pipelines", "CREATE"], ["pipelines", "UPDATE"],
  ["companies", "READ"], ["companies", "CREATE"],
] as [string, "READ" | "CREATE" | "UPDATE"][];

let workspaceId: string;
let companyId: string;
let versionId: string;

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

// Submits the create-task form and returns the stored task row.
async function create(fields: Record<string, string>) {
  const result = await createTaskAction(null, form(fields));
  expect(result.ok).toBe(true);
  return db.task.findFirstOrThrow({ where: { workspaceId, id: (result as { taskId: string }).taskId } });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  const ws = await makeWorkspace("task-default-title");
  workspaceId = ws.id;
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx: Ctx = personCtx(user.id, ws.id, role.id);
  mocks.requireCtx.mockResolvedValue(ctx);
  companyId = (await createCompany(ctx, { uen: "202699311K", name: "Kopi Lane Holdings" })).id;
  const made = (await createPipeline(ctx, { name: "Annual Return" })) as { draftVersionId: string };
  await addPipelineStage(ctx, { versionId: made.draftVersionId, stage: { name: "Review", actionType: "MANUAL" } });
  await publishPipelineVersion(ctx, { versionId: made.draftVersionId });
  versionId = made.draftVersionId;
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("Create task without a title", () => {
  it("names it Pipeline - Company, and records that title", async () => {
    const row = await create({ title: "", companyId, pipelineVersionId: versionId });
    expect(row.title).toBe("Annual Return - Kopi Lane Holdings");
    expect(row.companyId).toBe(companyId);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId, action: "TASK_CREATED", resourceId: row.id } });
    expect(audit.summary).toBe("Created task Annual Return - Kopi Lane Holdings");
  });

  it("treats a title of spaces, or no title field, as blank", async () => {
    const spaces = await create({ title: "   ", companyId, pipelineVersionId: versionId });
    expect(spaces.title).toBe("Annual Return - Kopi Lane Holdings");
    const missing = await create({ companyId, pipelineVersionId: versionId });
    expect(missing.title).toBe("Annual Return - Kopi Lane Holdings");
  });

  it("uses the pipeline name alone for an internal task", async () => {
    const row = await create({ title: "", companyId: "", noCompany: "on", pipelineVersionId: versionId });
    expect(row.title).toBe("Annual Return");
    expect(row.companyId).toBeNull();
  });

  it("names an ad hoc task after the company, or leaves it as Ad hoc task", async () => {
    const withCompany = await create({ title: "", companyId, pipelineVersionId: "" });
    expect(withCompany.title).toBe("Ad hoc task - Kopi Lane Holdings");
    const internal = await create({ title: "", noCompany: "on" });
    expect(internal.title).toBe("Ad hoc task");
  });

  it("keeps a typed title", async () => {
    const row = await create({ title: "File the annual return", companyId, pipelineVersionId: versionId });
    expect(row.title).toBe("File the annual return");
  });
});

describe("an agent's task without a title", () => {
  it("is proposed under the server's title", async () => {
    const member = await db.membership.findFirstOrThrow({ where: { workspaceId } });
    const agent: Ctx = { ...personCtx(member.userId, workspaceId, member.roleId), actor: "agent", channel: "mcp", actorName: "Score" };
    const result = (await createTask(agent, { companyId })) as { proposalId: string };
    const proposal = await db.proposal.findFirstOrThrow({ where: { workspaceId, id: result.proposalId } });
    expect(proposal.changes).toMatchObject({ title: "Ad hoc task - Kopi Lane Holdings" });
  });
});
