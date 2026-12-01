import type { Ctx } from "@/lib/ctx/types";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { DEFAULT_MARGINS, type PageMargins } from "@/lib/templates/template-page-css";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { letterheadChrome } from "@/lib/templates/letterhead-chrome";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { getLetterhead } from "./get-letterhead";
import { getTemplate } from "./get-template";
import { letterheadPrint } from "./letterhead-print";
import { loadPartialMap } from "./load-partial-map";
import { loadPreviewSnapshot } from "./load-preview-snapshot";
import { marginsOf } from "./margins-of";

export type RenderedTemplatePdf = { bytes: Uint8Array; fileName: string };

// Fills a live template with the sample company and renders it to PDF, with the letterhead when enabled.
export async function renderTemplatePdf(ctx: Ctx, templateId: string): Promise<RenderedTemplatePdf> {
  await requirePermission(ctx, "templates", "read");
  const template = await getTemplate(ctx, templateId);
  const doc: TiptapNode = isTiptapNode(template.contentJson) ? template.contentJson : EMPTY_TEMPLATE_DOC;
  const partialKeys = templatePartialKeys(doc);
  const [partials, snapshot, letterhead] = await Promise.all([
    loadPartialMap(ctx, partialKeys),
    loadPreviewSnapshot(ctx),
    getLetterhead(ctx),
  ]);
  const data = buildSnapshotData({ ...snapshot, today: new Date() });
  const useLetterhead = letterhead !== null && letterhead.isEnabled;
  const margins: PageMargins = useLetterhead ? marginsOf(letterhead.pageMargins) : DEFAULT_MARGINS;
  const chrome = useLetterhead ? letterheadChrome(await letterheadPrint(ctx, letterhead)) : undefined;
  const html = renderTemplateHtml({
    contentJson: doc,
    contentHtml: template.content,
    data,
    partials: [...partials].map(([name, contentJson]) => ({ name, contentJson })),
  });
  const bytes = await htmlToPdf({ html, pageSize: template.pageSize, margins, header: chrome?.header, footer: chrome?.footer });
  return { bytes, fileName: sanitizeFileName(template.name) + ".pdf" };
}
