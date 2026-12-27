import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import type { Paper } from "@/lib/templates/margins/paper";
import { DEFAULT_MARGINS } from "@/lib/templates/template-page-css";
import { workspaceMargins } from "@/server/templates/workspace-margins";
import { loadPageSize } from "./load-page-size";
import { loadRunningLetterhead } from "./load-running-letterhead";

// The page a made document prints on (print-document-pdf.ts), for the screen its text is changed on.
export async function loadDocumentPaper(ctx: Ctx, doc: { templateId: string | null; pageSize: DocumentPageSize | null; useLetterhead: boolean }): Promise<Paper> {
  const [pageSize, margins, letterhead] = await Promise.all([loadPageSize(ctx, doc), doc.useLetterhead ? workspaceMargins(ctx) : DEFAULT_MARGINS, doc.useLetterhead ? loadRunningLetterhead(ctx) : null]);
  return { pageSize, margins, letterhead, ...(doc.pageSize === null ? { oldBands: true } : {}) };
}
