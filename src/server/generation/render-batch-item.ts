import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { personIdFields } from "@/lib/templates/company-answers/person-id-fields";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import type { StepClaim } from "@/server/automations/run/hold-step-claim";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftDocument } from "./assert-draft-document";
import { claimBatchItem } from "./claim-batch-item";
import { findMissingPlaceholders } from "./find-missing-placeholders";
import { loadPrintData } from "./load-print-data";
import { idFieldsInTemplate } from "./id-numbers/id-fields-in-template";
import { mayPrintFullIds } from "./id-numbers/may-print-full-ids";
import { scrubIdNumbers } from "./id-numbers/scrub-id-numbers";
import { documentYearEnd } from "@/lib/templates/fields/document-year-end";
import { formatFieldValues } from "@/lib/templates/fields/format-field-values";
import { loadBatchItemContext } from "./load-batch-item-context";
import { loadLetterhead } from "./load-letterhead";
import { loadPartials } from "./load-partials";
import { markItemFailed } from "./mark-item-failed";
import { failureMessage } from "./failure-message";
import { readPageMargins, DEFAULT_PAGE_MARGINS } from "./read-page-margins";
import { readPlaceholderKeys } from "./read-placeholder-keys";
import { renderWordBatchItem } from "./render-word-batch-item";
import { batchItemRefSchema } from "./schemas";
import { loadItemAnswers } from "./sources/load-item-answers";
import { withMasterValues } from "./with-master-values";
import { writeRenderedItem } from "./write-rendered-item";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

export interface RenderItemResult {
  status: "GENERATED" | "FAILED";
  missing: string[];
  message: string;
}

// Renders one draft to PDF and keeps the file. An Oakcloud Word template is filled as a Word file instead (render-word-batch-item.ts). Rendering runs outside any transaction; failures are recorded on the item.
export async function renderBatchItem(ctx: Ctx, input: unknown, options: { claim?: StepClaim } = {}): Promise<RenderItemResult> {
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  const { batch, item, template, templateIds, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  if (!(await claimBatchItem(ctx, batchId, itemId))) {
    throw new ConflictError("This document is already being generated. Wait for it to finish.");
  }
  // The full ID numbers read during this render, so a failure that is logged or shown can be scrubbed of them.
  const secrets = new Set<string>();
  try {
    const master = (batch.masterFieldValues ?? {}) as Record<string, string>;
    // The types of every template in the batch, so one typed value prints the same in each document, and this company's own answers.
    const { specs, questions, answers } = await loadItemAnswers(ctx, { configuration: item.configuration, companyId: document.companyId, templateIds });
    if (isOakDocTemplate(template.contentJson)) {
      const missing = await renderWordBatchItem(ctx, { batchId, itemId, batch, template, document, specs, answers, claim: options.claim }, secrets);
      return { status: "GENERATED", missing, message: "" };
    }
    const [partials, letterhead] = await Promise.all([loadPartials(ctx), loadLetterhead(ctx)]);
    const activeLetterhead = document.useLetterhead ? letterhead : null;
    const chrome = activeLetterhead ? await loadLetterheadChrome(ctx, activeLetterhead) : null;
    const typed = { ...formatFieldValues(master, specs).values, ...answers.values };
    const used = isTiptapNode(template.contentJson) ? templatePartialKeys(template.contentJson) : [];
    const included = partials.filter((partial) => used.includes(partial.name)).map((partial) => JSON.stringify(partial.contentJson));
    const supplied = personIdFields(questions);
    const printed = idFieldsInTemplate({ content: template.content, partials: included, controlTags: null, supplied });
    const keys = readPlaceholderKeys(template.placeholders);
    const loaded = await loadPrintData(ctx, document.companyId, {
      idFields: printed.filter((field) => !supplied.includes(field)),
      idKeys: Object.fromEntries(Object.entries(answers.idKeys).filter(([field]) => printed.includes(field))),
      documentYearEnd: documentYearEnd(specs.filter((spec) => keys.includes(spec.key)), master),
      mayPrint: await mayPrintFullIds(ctx),
      secrets,
    });
    const data = withMasterValues(typed, loaded.data);
    const html = renderTemplateHtml({ contentJson: template.contentJson, contentHtml: template.content, data: withMasterValues({ ...typed, ...loaded.idValues }, loaded.printData), partials });
    if (isBlankHtml(html)) {
      throw new ValidationError("This template has no text yet, so the document would be blank. Add text to the template in Setup, then generate again.");
    }
    const bytes = await htmlToPdf({
      html,
      pageSize: template.pageSize,
      margins: activeLetterhead ? readPageMargins(activeLetterhead.pageMargins) : DEFAULT_PAGE_MARGINS,
      header: chrome?.header,
      footer: chrome?.footer,
    });
    const file = await storeFile(ctx, {
      name: sanitizeFileName(document.title) + ".pdf",
      mimeType: "application/pdf",
      bytes,
    });
    const missing = findMissingPlaceholders(keys, data);
    await writeRenderedItem(ctx, {
      batchId,
      itemId,
      documentId: document.id,
      title: document.title,
      template,
      html,
      data,
      pdfFileId: file.id,
      missing,
      contentJson: template.contentJson,
      idAudit: loaded.idAudit,
      claim: options.claim,
    });
    return { status: "GENERATED", missing, message: "" };
  } catch (err) {
    const safe = secrets.size > 0 ? scrubIdNumbers(err, secrets) : err;
    await markItemFailed(ctx, batchId, itemId, safe, options.claim);
    return { status: "FAILED", missing: [], message: failureMessage(safe) };
  }
}

