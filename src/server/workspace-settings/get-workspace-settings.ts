import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { WORKSPACE_TIMEZONE } from "./timezone";

// The workspace name (the firm name on documents), its address and UEN, the logo file, and the fixed time zone.
export async function getWorkspaceSettings(ctx: Ctx) {
  await requirePermission(ctx, "workspace", "read");
  const [firm, letterhead] = await Promise.all([
    getWorkspaceFirm(ctx.workspaceId),
    getScopedDb(ctx).workspaceLetterhead.findFirst({ select: { logoFileId: true } }),
  ]);
  return {
    name: firm.name,
    firmAddress: firm.address,
    firmUen: firm.uen,
    logoFileId: letterhead?.logoFileId ?? null,
    timezone: WORKSPACE_TIMEZONE,
  };
}
