import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { detectLogoType } from "./detect-logo-type";
import { requirePersonActor } from "./require-person-actor";

// Stores a new logo file and points the workspace letterhead at it. A letterhead created here starts disabled, so
// documents keep their current letterhead setting.
export async function saveWorkspaceLogo(ctx: Ctx, input: { name: string; bytes: Uint8Array }): Promise<{ fileId: string }> {
  requirePersonActor(ctx);
  await requirePermission(ctx, "workspace", "update");
  const mimeType = await detectLogoType(input.bytes);
  const file = await storeFile(ctx, { name: input.name, mimeType, bytes: input.bytes });
  return getScopedDb(ctx).$transaction(async (tx) => {
    const before = await tx.workspaceLetterhead.findFirst({ select: { logoFileId: true } });
    await tx.workspaceLetterhead.upsert({
      where: { workspaceId: ctx.workspaceId },
      create: { workspaceId: ctx.workspaceId, logoFileId: file.id, isEnabled: false },
      update: { logoFileId: file.id },
    });
    await writeAudit(tx, ctx, {
      action: "WORKSPACE_LOGO_SAVED",
      resource: "workspace",
      summary: "Changed the workspace logo",
      before: { logoFileId: before?.logoFileId ?? null },
      after: { logoFileId: file.id },
    });
    return { fileId: file.id };
  });
}
