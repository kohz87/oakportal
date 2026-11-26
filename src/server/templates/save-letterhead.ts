import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { WriteResult } from "@/lib/proposals/write-result";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { requirePersonWriter } from "./require-person-writer";
import { letterheadInputSchema } from "./schemas";
import { storeLetterheadImage, type LetterheadImageUpload } from "./store-letterhead-image";

export type SaveLetterheadInput = {
  headerHtml?: unknown;
  footerHtml?: unknown;
  pageMargins?: unknown;
  isEnabled?: unknown;
  headerImage?: LetterheadImageUpload | null;
  footerImage?: LetterheadImageUpload | null;
};

// Saves the workspace letterhead. HTML is sanitized before it is stored; new images are stored as files.
// Images not given keep their current file.
export async function saveLetterhead(ctx: Ctx, input: SaveLetterheadInput) {
  const data = parseOrThrow(letterheadInputSchema, input);
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "update");
  const headerFile = input.headerImage ? await storeLetterheadImage(ctx, input.headerImage) : null;
  const footerFile = input.footerImage ? await storeLetterheadImage(ctx, input.footerImage) : null;
  const headerHtml = data.headerHtml === null ? null : sanitizeTemplateHtml(data.headerHtml);
  const footerHtml = data.footerHtml === null ? null : sanitizeTemplateHtml(data.footerHtml);
  const row = await getScopedDb(ctx).$transaction(async (tx) => {
    const saved = await tx.workspaceLetterhead.upsert({
      where: { workspaceId: ctx.workspaceId },
      create: {
        workspaceId: ctx.workspaceId,
        headerHtml,
        footerHtml,
        pageMargins: data.pageMargins,
        isEnabled: data.isEnabled,
        headerImageFileId: headerFile?.id ?? null,
        footerImageFileId: footerFile?.id ?? null,
      },
      update: {
        headerHtml,
        footerHtml,
        pageMargins: data.pageMargins,
        isEnabled: data.isEnabled,
        ...(headerFile ? { headerImageFileId: headerFile.id } : {}),
        ...(footerFile ? { footerImageFileId: footerFile.id } : {}),
      },
    });
    await writeAudit(tx, ctx, {
      action: "LETTERHEAD_SAVED",
      resource: "templates",
      summary: "Saved the letterhead",
      after: { isEnabled: saved.isEnabled, pageMargins: data.pageMargins },
    });
    return saved;
  });
  return { kind: "done", value: row } satisfies WriteResult<typeof row>;
}
