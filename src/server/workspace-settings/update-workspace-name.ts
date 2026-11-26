import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { writeWorkspaceName } from "@/lib/workspace/write-workspace-name";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePersonActor } from "./require-person-actor";
import { workspaceNameSchema } from "./schemas";

// Renames the workspace. Documents take the firm name from here.
export async function updateWorkspaceName(ctx: Ctx, input: unknown): Promise<{ name: string }> {
  const { name } = parseOrThrow(workspaceNameSchema, input);
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  const result = await writeWorkspaceName(ctx, name);
  return { name: result.after };
}
