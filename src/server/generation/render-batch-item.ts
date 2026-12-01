import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { htmlToPdf } from "@/lib/pdf/html-to-pdf";
import { requirePermission } from "@/lib/permissions/require-permission";
import { storeFile } from "@/lib/storage/store-file";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { loadLetterheadChrome } from "./load-letterhead-chrome";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftDocument } from "./assert-draft-document";
import { claimBatchItem } from "./claim-batch-item";
import { findMissingPlaceholders } from "./find-missing-placeholders";
import { loadTemplateData } from "./load-template-data";
import { loadBatchItemContext } from "./load-batch-item-context";
import { loadLetterhead } from "./load-letterhead";
import { loadPartials } from "./load-partials";
import { markItemFailed } from "./mark-item-failed";
import { failureMessage } from "./failure-message";
import { readPageMargins, DEFAULT_PAGE_MARGINS } from "./read-page-margins";
import { readPlaceholderKeys } from "./read-placeholder-keys";
import { renderWordBatchItem } from "./render-word-batch-item";
import { batchItemRefSchema } from "./schemas";
import { withMasterValues } from "./with-master-values";
import { writeRenderedItem } from "./write-rendered-item";
import { assertPersonOrAgentAct } from "@/lib/permissions/assert-person-or-agent-act";

export interface RenderItemResult {
  status: "GENERATED" | "FAILED";
  missing: string[];
  message: string;
}

// Renders one draft to PDF and keeps the file. An Oakcloud Word template is filled as a Word file instead (render-word-batch-item.ts). Rendering runs outside any transaction; failures are recorded on the item.
export async function renderBatchItem(ctx: Ctx, input: unknown): Promise<RenderItemResult> {
  const { batchId, itemId } = parseOrThrow(batchItemRefSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonOrAgentAct(ctx, "generate_document", "Agents cannot change vault documents directly.");
  const { batch, template, document } = await loadBatchItemContext(ctx, batchId, itemId);
  assertDraftDocument(document);
  if (!(await claimBatchItem(ctx, batchId, itemId))) {
    throw new ConflictError("This document is already being generated. Wait for it to finish.");
  }
  try {
    if (isOakDocTemplate(template.contentJson)) {
      const missing = await renderWordBatchItem(ctx, { batchId, itemId, batch, template, document });
      return { status: "GENERATED", missing, message: "" };
    }
    const [partials, letterhead] = await Promise.all([loadPartials(ctx), loadLetterhead(ctx)]);
    const activeLetterhead = document.useLetterhead ? letterhead : null;
    const chrome = activeLetterhead ? await loadLetterheadChrome(ctx, activeLetterhead) : null;
    const data = withMasterValues(batch.masterFieldValues, await loadTemplateData(ctx, document.companyId));
    const html = renderTemplateHtml({ contentJson: template.contentJson, contentHtml: template.content, data, partials });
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
    const missing = findMissingPlaceholders(readPlaceholderKeys(template.placeholders), data);
    await writeRenderedItem(ctx, {
      batchId,
      itemId,
      documentId: document.id,
      title: document.title,
      html,
      data,
      pdfFileId: file.id,
      missing,
      contentJson: template.contentJson,
    });
    return { status: "GENERATED", missing, message: "" };
  } catch (err) {
    await markItemFailed(ctx, batchId, itemId, err);
    return { status: "FAILED", missing: [], message: failureMessage(err) };
  }
}

