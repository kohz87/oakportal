import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { archivePipeline } from "@/server/pipelines/archive-pipeline";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { duplicatePipeline } from "@/server/pipelines/duplicate-pipeline";
import { listPipelines } from "@/server/pipelines/list-pipelines";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { unarchivePipeline } from "@/server/pipelines/unarchive-pipeline";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GRANTS: [string, PermissionAction][] = [
  ["pipelines", "READ"],
  ["pipelines", "CREATE"],
  ["pipelines", "UPDATE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

// A published "Client Onboarding" pipeline with two stages.
async function publishedOnboarding(ctx: ReturnType<typeof personCtx>) {
  const created = (await createPipeline(ctx, { name: "Client Onboarding", description: "Made-up sample pipeline" })) as {
    id: string;
    draftVersionId: string;
  };
  await addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "Company profile", actionType: "MANUAL" } });
  await addPipelineStage(ctx, { versionId: created.draftVersionId, stage: { name: "E-signing", actionType: "ESIGNING" } });
  await publishPipelineVersion(ctx, { versionId: created.draftVersionId });
  return created;
}

describe("pipeline duplicate, archive and unarchive", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("duplicates a pipeline as a draft copy with the same stages", async () => {
    const { ws, ctx } = await tenant("pipe-dup");
    const source = await publishedOnboarding(ctx);
    const copy = (await duplicatePipeline(ctx, { pipelineId: source.id })) as { id: string; name: string; draftVersionId: string };
    expect(copy.name).toBe("Client Onboarding (copy)");
    const stages = await db.taskPipelineStage.findMany({
      where: { workspaceId: ws.id, versionId: copy.draftVersionId },
      orderBy: { position: "asc" },
      select: { name: true },
    });
    expect(stages.map((stage) => stage.name)).toEqual(["Company profile", "E-signing"]);
    const version = await db.taskPipelineVersion.findFirst({ where: { workspaceId: ws.id, id: copy.draftVersionId } });
    expect(version?.publishedAt).toBeNull();
    const audit = await db.auditLog.count({ where: { workspaceId: ws.id, action: "PIPELINE_DUPLICATED", resourceId: copy.id } });
    expect(audit).toBe(1);
  });

  it("refuses to duplicate without create permission, or a pipeline that does not exist", async () => {
    const { ctx } = await tenant("pipe-dup-denied", [["pipelines", "READ"], ["pipelines", "UPDATE"]]);
    await expect(duplicatePipeline(ctx, { pipelineId: "clxxxxxxxxxxxxxxxxxxxxxxx" })).rejects.toBeInstanceOf(PermissionError);
    const full = await tenant("pipe-dup-missing");
    await expect(duplicatePipeline(full.ctx, { pipelineId: "clxxxxxxxxxxxxxxxxxxxxxxx" })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("archives a pipeline out of the list and brings it back", async () => {
    const { ws, ctx } = await tenant("pipe-archive");
    const source = await publishedOnboarding(ctx);
    await archivePipeline(ctx, { pipelineId: source.id });
    expect((await listPipelines(ctx)).map((row) => row.id)).not.toContain(source.id);
    expect((await listPipelines(ctx, { archived: true })).map((row) => row.id)).toContain(source.id);
    const row = await db.taskPipeline.findFirst({ where: { workspaceId: ws.id, id: source.id } });
    expect(row?.deletedReason).toBe("ARCHIVED");
    await unarchivePipeline(ctx, { pipelineId: source.id });
    expect((await listPipelines(ctx)).map((entry) => entry.id)).toContain(source.id);
    expect((await listPipelines(ctx, { archived: true })).map((entry) => entry.id)).not.toContain(source.id);
    const after = await db.taskPipeline.findFirst({ where: { workspaceId: ws.id, id: source.id } });
    expect(after?.deletedAt).toBeNull();
    expect(after?.deletedReason).toBeNull();
    const actions = await db.auditLog.findMany({ where: { workspaceId: ws.id, resourceId: source.id }, select: { action: true } });
    expect(actions.map((entry) => entry.action)).toEqual(expect.arrayContaining(["PIPELINE_ARCHIVED", "PIPELINE_UNARCHIVED"]));
  });

  it("refuses to archive twice, to unarchive a live pipeline, and to duplicate an archived one", async () => {
    const { ctx } = await tenant("pipe-archive-twice");
    const source = await publishedOnboarding(ctx);
    await expect(unarchivePipeline(ctx, { pipelineId: source.id })).rejects.toBeInstanceOf(ConflictError);
    await archivePipeline(ctx, { pipelineId: source.id });
    await expect(archivePipeline(ctx, { pipelineId: source.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(duplicatePipeline(ctx, { pipelineId: source.id })).rejects.toBeInstanceOf(NotFoundError);
  });

  it("refuses to archive or duplicate the built-in Ad hoc tasks pipeline", async () => {
    const { ws, ctx } = await tenant("pipe-ad-hoc");
    const adHoc = await db.taskPipeline.create({ data: { workspaceId: ws.id, name: "Ad hoc tasks" } });
    await expect(archivePipeline(ctx, { pipelineId: adHoc.id })).rejects.toBeInstanceOf(ConflictError);
    await expect(duplicatePipeline(ctx, { pipelineId: adHoc.id })).rejects.toBeInstanceOf(ConflictError);
    expect((await db.taskPipeline.findFirstOrThrow({ where: { id: adHoc.id } })).deletedAt).toBeNull();
    expect(await db.taskPipeline.count({ where: { workspaceId: ws.id } })).toBe(1);
  });

  it("denies archiving without the update permission and keeps other workspaces apart", async () => {
    const { ws, ctx } = await tenant("pipe-archive-denied");
    const source = await publishedOnboarding(ctx);
    const readRole = await makeRole(ws.id, [["pipelines", "READ"]]);
    const reader = await makeUser({ name: "Arjun Nair" });
    await makeMembership(reader.id, ws.id, readRole.id);
    const readerCtx = personCtx(reader.id, ws.id, readRole.id);
    await expect(archivePipeline(readerCtx, { pipelineId: source.id })).rejects.toBeInstanceOf(PermissionError);
    const other = await tenant("pipe-archive-other");
    await expect(archivePipeline(other.ctx, { pipelineId: source.id })).rejects.toBeInstanceOf(NotFoundError);
  });
});
