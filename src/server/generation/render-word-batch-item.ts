import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { convertDocxToPdf } from "@/lib/pdf/convert-docx-to-pdf";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { storeFile } from "@/lib/storage/store-file";
import { personFieldsBySection } from "@/lib/templates/oak-doc/person-fields-by-section";
import { readPersonFieldDefinitions } from "@/lib/templates/oak-doc/read-person-field-definitions";
import { describeUnsupportedOakDocTags } from "@/lib/templates/oak-doc/describe-unsupported-oak-doc-tags";
import { fillOakDoc } from "@/lib/templates/oak-doc/fill-oak-doc";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { scanOakDocFile } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";
import { discardReplacedDocx } from "./discard-replaced-docx";
import { loadOakDocFill } from "./load-oak-doc-fill";
import { readItemPersonAnswers } from "./person-answers/read-item-person-answers";
import { DOCX_MIME_TYPE } from "./read-generated-docx";
import { writeRenderedWordItem } from "./write-rendered-word-item";

// Generates one draft from an Oakcloud Word template: the Word file is read from storage (checked against its checksum), filled with
// the company's data, kept as the document's Word file, and turned into a PDF when LibreOffice is installed. Without it the document is
// Word-only. If the document cannot be saved (it changed meanwhile), the files just stored are removed again. Returns the field tags
// that had no value.
export async function renderWordBatchItem(
  ctx: Ctx,
  input: {
    batchId: string;
    itemId: string;
    batch: { masterFieldValues: unknown };
    template: { contentJson: unknown; category: string; placeholders: unknown };
    document: { id: string; title: string; companyId: string };
  },
): Promise<string[]> {
  const file = await readWordTemplateFileState(input.template.contentJson);
  if (file.state === "missing") throw new ValidationError(WORD_TEMPLATE_REFUSAL);
  if (file.state === "mismatch") throw new ValidationError(WORD_TEMPLATE_MISMATCH);
  const scan = await scanOakDocFile(file.bytes);
  const unsupported = describeUnsupportedOakDocTags(scan.unsupportedTags);
  if (unsupported.length > 0) {
    throw new ValidationError("This Word template uses " + unsupported.join(" and ") + ", which Oakportal can't fill in yet.");
  }
  const fill = await loadOakDocFill(ctx, {
    companyId: input.document.companyId,
    documentId: input.document.id,
    master: input.batch.masterFieldValues,
    askedTags: readOakDocAskedTags(input.template.contentJson, input.template.category),
    tags: scan.controlTags,
    personFields: personFieldsBySection(scan.personFields, readPersonFieldDefinitions(input.template.placeholders)),
    personAnswers: scan.personFields.length > 0 ? await readItemPersonAnswers(ctx, input.itemId) : undefined,
  });
  const filled = await fillOakDoc(file.bytes, fill);
  const pdf = await convertDocxToPdf(filled.bytes);
  const baseName = sanitizeFileName(input.document.title);
  const docx = await storeFile(ctx, { name: baseName + ".docx", mimeType: DOCX_MIME_TYPE, bytes: filled.bytes });
  let pdfFileId: string | null = null;
  try {
    if (pdf.kind === "pdf") pdfFileId = (await storeFile(ctx, { name: baseName + ".pdf", mimeType: "application/pdf", bytes: pdf.bytes })).id;
    await writeRenderedWordItem(ctx, {
      batchId: input.batchId,
      itemId: input.itemId,
      documentId: input.document.id,
      title: input.document.title,
      values: fill.values,
      docxFileId: docx.id,
      pdfFileId,
      missing: filled.unresolvedTags,
      blank: filled.blankedTags,
      contentJson: input.template.contentJson,
    });
  } catch (err) {
    await discardReplacedDocx(ctx, docx.id);
    await discardReplacedDocx(ctx, pdfFileId);
    throw err;
  }
  return filled.unresolvedTags;
}
