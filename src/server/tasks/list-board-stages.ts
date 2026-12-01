import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { idInput } from "@/server/deadlines/schemas";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { z } from "zod";

export type BoardStage = { position: number; name: string };

const schema = z.object({ pipelineId: idInput });

// The stages of a pipeline's live (latest published) version, in order, for the task board's columns. Needs only tasks:read,
// so a person who can see the board but not the pipelines screen still gets every column.
export async function listBoardStages(ctx: Ctx, input: unknown): Promise<BoardStage[]> {
  const { pipelineId } = parseOrThrow(schema, input);
  await requirePermission(ctx, "tasks", "read");
  const scoped = getScopedDb(ctx);
  const live = await scoped.taskPipelineVersion.findFirst({
    where: { pipelineId, publishedAt: { not: null } },
    orderBy: { version: "desc" },
    select: { id: true },
  });
  if (!live) return [];
  return scoped.taskPipelineStage.findMany({ where: { versionId: live.id }, orderBy: { position: "asc" }, select: { position: true, name: true } });
}
