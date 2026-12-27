import type { Ctx } from "@/lib/ctx/types";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { SAMPLE_AGREEMENT } from "@/lib/templates/agreement/sample-agreement";
import { buildSnapshotData } from "@/lib/templates/build-snapshot-data";
import { DEFAULT_MARGINS, type PageMargins } from "@/lib/templates/template-page-css";
import { nameMissingFields } from "@/lib/templates/name-missing-fields";
import { letterheadChrome } from "@/lib/templates/letterhead-chrome";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { previewPeople } from "@/lib/templates/repeats/preview-people";
import { fieldNames } from "@/lib/templates/own-fields/field-names";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import { requirePermission } from "@/lib/permissions/require-permission";
import { ValidationError } from "@/lib/errors";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { WORD_TEMPLATE_PREVIEW_REFUSAL } from "@/lib/templates/word-template-notes";
import { getLetterhead } from "./get-letterhead";
import { getTemplate } from "./get-template";
import { letterheadPrint } from "./letterhead-print";
import { loadReadablePartials } from "./library/load-readable-partials";
import { loadPreviewSnapshot } from "./load-preview-snapshot";
import { marginsOf } from "./margins-of";
import { templateInputSchema } from "./schemas";
import { templateAsSections } from "./template-as-sections";

export type RenderedTemplatePdf = { bytes: Uint8Array; fileName: string };

// Fills a live template with the sample company and renders it to PDF, with the letterhead when enabled. A section follows the
// tick given for it, else its rule and default; a repeated one prints for the sample company's people, and an engagement letter for a made-up agreement. Refuses a Word template.
// onScreen: the text and page size of the template's page, printed instead of what was last published. It is read as strictly as one that is saved, and not stored; a section of the library that may not be read is named as missing.
export async function renderTemplatePdf(ctx: Ctx, templateId: string, ticks: SectionTicks = {}, onScreen?: { contentJson: unknown; pageSize: unknown }): Promise<RenderedTemplatePdf> {
  await requirePermission(ctx, "templates", "read");
  const template = await getTemplate(ctx, templateId);
  // A Word template is filled from its Word file, not rendered from editor content, so it has no PDF preview here (the page hides the button too).
  if (isOakDocTemplate(template.contentJson)) throw new ValidationError(WORD_TEMPLATE_PREVIEW_REFUSAL);
  const shown = onScreen && parseOrThrow(templateInputSchema.pick({ contentJson: true, pageSize: true }).required(), onScreen);
  const doc = shown?.contentJson ?? (await templateAsSections(ctx, template)).doc;
  const [partials, snapshot, letterhead] = await Promise.all([
    loadReadablePartials(ctx, template, templatePartialKeys(doc)),
    loadPreviewSnapshot(ctx),
    getLetterhead(ctx),
  ]);
  const data = { ...buildSnapshotData({ ...snapshot, today: new Date() }), ...previewPeople(listSections(doc).map(({ attrs }) => attrs), snapshot) };
  const useLetterhead = letterhead !== null && letterhead.isEnabled;
  const margins: PageMargins = useLetterhead ? marginsOf(letterhead.pageMargins) : DEFAULT_MARGINS;
  const chrome = useLetterhead ? letterheadChrome(await letterheadPrint(ctx, letterhead)) : undefined;
  const html = renderTemplateHtml({
    contentJson: doc,
    contentHtml: shown ? "" : template.content,
    data,
    partials: [...partials].map(([name, contentJson]) => ({ name, contentJson })),
    ticks: { person: ticks },
    agreement: SAMPLE_AGREEMENT,
    namesBlanks: true,
  });
  const bytes = await htmlToPdf({ html: nameMissingFields(html, null, fieldNames(doc, partials)), pageSize: shown?.pageSize ?? template.pageSize, margins, header: chrome?.header, footer: chrome?.footer });
  return { bytes, fileName: sanitizeFileName(template.name) + ".pdf" };
}
