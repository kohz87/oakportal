import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { RenderedTemplatePdf } from "../render-template-pdf";
import { keptPreviews } from "./kept-previews";

// The PDF kept under this id (keep-preview.ts), for the person who made it alone.
export async function findPreview(ctx: Ctx, templateId: string, id: string): Promise<RenderedTemplatePdf> {
  await requirePermission(ctx, "templates", "read");
  const kept = keptPreviews.get(id);
  if (!kept || kept.userId !== ctx.userId || kept.workspaceId !== ctx.workspaceId || kept.templateId !== templateId) {
    throw new NotFoundError("This PDF is no longer kept. Go back to the page of the template and open it again.");
  }
  return kept.pdf;
}
