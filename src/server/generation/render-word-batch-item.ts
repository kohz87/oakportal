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
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { StepClaim } from "@/server/automations/run/hold-step-claim";
import type { ResolvedAnswers } from "./sources/resolve-company-answers";
import { discardReplacedDocx } from "./discard-replaced-docx";
import { findIdTargets } from "./id-numbers/find-id-targets";
import { idKeysInFill } from "./id-numbers/id-keys-in-fill";
import { loadFullIdNumbers } from "./id-numbers/load-full-id-numbers";
import { mayPrintFullIds } from "./id-numbers/may-print-full-ids";
import { withFullIdNumbers } from "./id-numbers/with-full-id-numbers";
import { readItemPeople } from "./person-answers/read-item-people";
import { loadOakDocFill } from "./load-oak-doc-fill";
import { readItemPersonAnswers } from "./person-answers/read-item-person-answers";
import { DOCX_MIME_TYPE } from "./read-generated-docx";
import { writeRenderedWordItem } from "./write-rendered-word-item";

// Generates one draft from an Oakcloud Word template: the Word file is read from storage (checked against its checksum), filled with
// the company's data, kept as the document's Word file, and turned into a PDF when LibreOffice is installed. Without it the document is
// Word-only. If the document cannot be saved (it changed meanwhile), the files just stored are removed again. Returns the field tags
// that had no value (missing), and those about people of a list that Oakportal has no record of and so printed blank.
// Full ID numbers go into the files only (for a person allowed to generate); what is stored beside them stays masked. Each number read
// is added to secrets, so the caller can scrub a failure of it.
export async function renderWordBatchItem(
  ctx: Ctx,
  input: {
    batchId: string;
    itemId: string;
    /** The values typed for this document. */
    master: Readonly<Record<string, string>>;
    template: { name: string; contentJson: unknown; category: string; placeholders: unknown };
    document: { id: string; title: string; companyId: string };
    /** The types of the typed values, merged over the batch's templates. */
    specs: FieldSpec[];
    /** This company's person and fee answers. */
    answers?: ResolvedAnswers;
    claim?: StepClaim;
  },
  secrets: Set<string>,
): Promise<{ missing: string[]; blank: string[] }> {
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
    master: input.master,
    askedTags: readOakDocAskedTags(input.template.contentJson, input.template.category),
    tags: scan.controlTags,
    personFields: personFieldsBySection(scan.personFields, readPersonFieldDefinitions(input.template.placeholders)),
    personAnswers: scan.personFields.length > 0 ? await readItemPersonAnswers(ctx, input.itemId) : undefined,
    specs: input.specs,
    answers: input.answers,
    picks: await readItemPeople(ctx, input.itemId),
  });
  // An ID number typed for Someone else is masked in the fill, which is stored; the printed copy gets it in full.
  const typedIds = Object.fromEntries(Object.entries(input.answers?.typedIds ?? {}).filter(([field]) => fill.values[field] === input.answers?.values[field]));
  for (const number of Object.values(typedIds)) secrets.add(number);
  let printed = fill;
  let idAudit: { fields: string[]; count: number } | null = null;
  const wanted = idKeysInFill(fill, scan.controlTags);
  if (wanted.keys.length > 0 && (await mayPrintFullIds(ctx))) {
    const targets = await findIdTargets(ctx, wanted.keys);
    const numbers = loadFullIdNumbers(targets);
    for (const number of numbers.values()) secrets.add(number);
    printed = withFullIdNumbers(fill, numbers);
    if (targets.length > 0) idAudit = { fields: wanted.fields, count: new Set(targets.map((target) => target.person)).size };
  }
  const filled = await fillOakDoc(file.bytes, { ...printed, values: { ...printed.values, ...typedIds } });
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
      templateName: input.template.name,
      values: fill.values,
      docxFileId: docx.id,
      pdfFileId,
      missing: filled.unresolvedTags,
      blank: filled.blankedTags,
      contentJson: input.template.contentJson,
      idAudit,
      claim: input.claim,
    });
  } catch (err) {
    await discardReplacedDocx(ctx, docx.id);
    await discardReplacedDocx(ctx, pdfFileId);
    throw err;
  }
  return { missing: filled.unresolvedTags, blank: filled.blankedTags };
}
