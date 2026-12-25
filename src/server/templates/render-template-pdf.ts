import type { Ctx } from "@/lib/ctx/types";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { SAMPLE_AGREEMENT } from "@/lib/templates/agreement/sample-agreement";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { DEFAULT_MARGINS, type PageMargins } from "@/lib/templates/template-page-css";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { nameMissingFields } from "@/lib/templates/name-missing-fields";
import { letterheadChrome } from "@/lib/templates/letterhead-chrome";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { previewPeople } from "@/lib/templates/repeats/preview-people";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ValidationError } from "@/lib/errors";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { WORD_TEMPLATE_PREVIEW_REFUSAL } from "@/lib/templates/word-template-notes";
import { getLetterhead } from "./get-letterhead";
import { getTemplate } from "./get-template";
import { letterheadPrint } from "./letterhead-print";
import { loadPartialMap } from "./load-partial-map";
import { loadPreviewSnapshot } from "./load-preview-snapshot";
import { marginsOf } from "./margins-of";
import { previewResolutions } from "./preview-resolutions";

export type RenderedTemplatePdf = { bytes: Uint8Array; fileName: string };

// Fills a live template with the sample company and renders it to PDF, with the letterhead when enabled. A section follows the
// tick given for it, else its rule and default; a repeated one prints for the sample company's people, and an engagement letter for a made-up agreement. Refuses a Word template.
export async function renderTemplatePdf(ctx: Ctx, templateId: string, ticks: SectionTicks = {}): Promise<RenderedTemplatePdf> {
  await requirePermission(ctx, "templates", "read");
  const template = await getTemplate(ctx, templateId);
  // A Word template is filled from its Word file, not rendered from editor content, so it has no PDF preview here (the page hides the button too).
  if (isOakDocTemplate(template.contentJson)) throw new ValidationError(WORD_TEMPLATE_PREVIEW_REFUSAL);
  const own: TiptapNode = isTiptapNode(template.contentJson) ? template.contentJson : EMPTY_TEMPLATE_DOC;
  const { doc, partials: clauses, ticks: person } = await previewResolutions(ctx, own, template.resolutionPreset, ticks);
  const partialKeys = [doc, ...clauses.values()].flatMap(templatePartialKeys);
  const [partials, snapshot, letterhead] = await Promise.all([
    loadPartialMap(ctx, partialKeys),
    loadPreviewSnapshot(ctx),
    getLetterhead(ctx),
  ]);
  const data = { ...buildSnapshotData({ ...snapshot, today: new Date() }), ...previewPeople(listSections(doc).map(({ attrs }) => attrs), snapshot) };
  const useLetterhead = letterhead !== null && letterhead.isEnabled;
  const margins: PageMargins = useLetterhead ? marginsOf(letterhead.pageMargins) : DEFAULT_MARGINS;
  const chrome = useLetterhead ? letterheadChrome(await letterheadPrint(ctx, letterhead)) : undefined;
  const html = renderTemplateHtml({
    contentJson: doc,
    contentHtml: template.content,
    data,
    partials: [...partials, ...clauses].map(([name, contentJson]) => ({ name, contentJson })),
    ticks: { person },
    agreement: SAMPLE_AGREEMENT,
    namesBlanks: true,
  });
  const bytes = await htmlToPdf({ html: nameMissingFields(html), pageSize: template.pageSize, margins, header: chrome?.header, footer: chrome?.footer });
  return { bytes, fileName: sanitizeFileName(template.name) + ".pdf" };
}
