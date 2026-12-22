import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { htmlToSignablePdf } from "@/lib/pdf/html-to-signable-pdf";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { personIdFields } from "@/lib/templates/company-answers/person-id-fields";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { printedTemplateText } from "@/lib/templates/sections/printed-template-text";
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
import { loadBatchItemContext } from "./load-batch-item-context";
import { loadLetterhead } from "./load-letterhead";
import { markItemFailed } from "./mark-item-failed";
import { failureMessage } from "./failure-message";
import { readPageMargins, DEFAULT_PAGE_MARGINS } from "./read-page-margins";
import { renderWordBatchItem } from "./render-word-batch-item";
import { missingPersonFields } from "./repeats/missing-person-fields";
import { peopleToPrint } from "./repeats/people-to-print";
import { printedPersonIds } from "./repeats/printed-person-ids";
import { batchItemRefSchema } from "./schemas";
import { loadItemParts } from "./sections/load-item-parts";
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
  const { batch, master, item, template, templates, partials, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  if (!(await claimBatchItem(ctx, batchId, itemId))) {
    throw new ConflictError("This document is already being generated. Wait for it to finish.");
  }
  // The full ID numbers read during this render, so a failure that is logged or shown can be scrubbed of them.
  const secrets = new Set<string>();
  try {
    const { specs, questions, answers, typed, decisions, printed, people, yearEnd } = await loadItemParts(ctx, { configuration: item.configuration, companyId: document.companyId, master, template, templates, partials });
    if (isOakDocTemplate(template.contentJson)) {
      const missing = await renderWordBatchItem(ctx, { batchId, itemId, batch, template, document, specs, answers, claim: options.claim }, secrets);
      return { status: "GENERATED", missing, message: "" };
    }
    const letterhead = await loadLetterhead(ctx);
    const activeLetterhead = document.useLetterhead ? letterhead : null;
    const chrome = activeLetterhead ? await loadLetterheadChrome(ctx, activeLetterhead) : null;
    const supplied = personIdFields(questions);
    // Only what this document prints: an ID number that only a section left out would print is never read.
    const idFields = idFieldsInTemplate({ content: printedTemplateText(template, decisions, partials), controlTags: null, supplied });
    const loaded = await loadPrintData(ctx, document.companyId, {
      idFields: idFields.filter((field) => !supplied.includes(field)),
      idKeys: Object.fromEntries(Object.entries(answers.idKeys).filter(([field]) => idFields.includes(field))),
      people: printedPersonIds(template.contentJson, decisions, { ...typed, ...people }, partials),
      documentYearEnd: yearEnd,
      mayPrint: await mayPrintFullIds(ctx),
      secrets,
    });
    const data = withMasterValues(typed, { ...loaded.data, ...people });
    const html = renderTemplateHtml({
      contentJson: template.contentJson,
      contentHtml: template.content,
      data: withMasterValues({ ...typed, ...loaded.idValues }, { ...loaded.printData, ...peopleToPrint(people, loaded.numbers) }),
      partials: [...partials].map(([name, contentJson]) => ({ name, contentJson })),
      // The sections as decided, so the printed copy cannot decide again on full ID numbers.
      ticks: { person: Object.fromEntries(decisions.map((one) => [one.id, one.on])) },
    });
    if (isBlankHtml(html)) {
      throw new ValidationError("This template has no text yet, so the document would be blank. Add text to the template in Setup, then generate again.");
    }
    const { bytes, anchors } = await htmlToSignablePdf({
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
    const missing = [...findMissingPlaceholders(printed, data), ...missingPersonFields(template.contentJson, decisions, data, partials)];
    await writeRenderedItem(ctx, {
      batchId,
      itemId,
      documentId: document.id,
      title: document.title,
      template,
      html,
      data,
      pdfFileId: file.id,
      signAnchors: anchors,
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

