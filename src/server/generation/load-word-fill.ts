import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { DocumentSeal } from "@/lib/seal/document-seal";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { describeUnsupportedOakDocTags } from "@/lib/templates/oak-doc/describe-unsupported-oak-doc-tags";
import type { OakDocFill } from "@/lib/templates/oak-doc/oak-doc-types";
import { personFieldsBySection } from "@/lib/templates/oak-doc/person-fields-by-section";
import { readOakDocAskedTags } from "@/lib/templates/oak-doc/read-oak-doc-asked-tags";
import { readPersonFieldDefinitions } from "@/lib/templates/oak-doc/read-person-field-definitions";
import { scanOakDocFile, type OakDocFileScan } from "@/lib/templates/oak-doc/scan-oak-doc-file";
import { WORD_TEMPLATE_MISMATCH, WORD_TEMPLATE_REFUSAL } from "@/lib/templates/word-template-notes";
import { readWordTemplateFileState } from "@/server/templates/read-word-template-file-state";
import { loadOakDocFill } from "./load-oak-doc-fill";
import { findIdTargets } from "./id-numbers/find-id-targets";
import { idKeysInFill } from "./id-numbers/id-keys-in-fill";
import { mayPrintFullIds } from "./id-numbers/may-print-full-ids";
import { itemPeople } from "./person-answers/item-people";
import { itemPersonAnswers } from "./person-answers/item-person-answers";
import { idNumberMarks } from "./signing/seal/id-number-marks";
import { sealWordText } from "./signing/seal/seal-word-text";
import type { ResolvedAnswers } from "./sources/resolve-company-answers";

export interface WordFillInput {
  companyId: string;
  documentId: string;
  /** The values typed for this document. */
  master: Readonly<Record<string, string>>;
  template: { contentJson: unknown; category: string; placeholders: unknown };
  /** The types of the typed values, merged over the batch's templates. */
  specs: FieldSpec[];
  /** This company's person and fee answers. */
  answers?: ResolvedAnswers;
  /** The batch item's: who was picked, and the answers about each of them. */
  configuration: unknown;
}

// The Word file of a template, read from storage (checked against its checksum), what it is filled with for one company, and the seal of the two. The page reads it before the
// document is made and the draft is made from it, so that both have one seal when nothing changed in between. typedIds: the ID numbers that were typed; the fill has them masked.
// idTargets: the numbers of records to print in full (idFields), the very ones that are sealed.
export async function loadWordFill(ctx: Ctx, { companyId, documentId, master, template, specs, answers, configuration }: WordFillInput): Promise<{ bytes: Uint8Array; scan: OakDocFileScan; fill: OakDocFill; typedIds: Record<string, string>; idFields: string[]; idTargets: Awaited<ReturnType<typeof findIdTargets>>; seal: DocumentSeal }> {
  const file = await readWordTemplateFileState(template.contentJson);
  if (file.state === "missing") throw new ValidationError(WORD_TEMPLATE_REFUSAL);
  if (file.state === "mismatch") throw new ValidationError(WORD_TEMPLATE_MISMATCH);
  const scan = await scanOakDocFile(file.bytes);
  const unsupported = describeUnsupportedOakDocTags(scan.unsupportedTags);
  if (unsupported.length > 0) throw new ValidationError("This Word template uses " + unsupported.join(" and ") + ", which Oakportal can't fill in yet.");
  const fill = await loadOakDocFill(ctx, {
    companyId,
    documentId,
    master,
    askedTags: readOakDocAskedTags(template.contentJson, template.category),
    tags: scan.controlTags,
    personFields: personFieldsBySection(scan.personFields, readPersonFieldDefinitions(template.placeholders)),
    personAnswers: scan.personFields.length > 0 ? itemPersonAnswers(configuration) : undefined,
    specs,
    answers,
    picks: itemPeople(configuration),
  });
  const typedIds = Object.fromEntries(Object.entries(answers?.typedIds ?? {}).filter(([field]) => fill.values[field] === answers?.values[field]));
  // The records' numbers the file prints in full, for a person who may have them printed.
  const wanted = idKeysInFill(fill, scan.controlTags);
  const idTargets = wanted.keys.length > 0 && (await mayPrintFullIds(ctx)) ? await findIdTargets(ctx, wanted.keys) : [];
  const seal = sealWordText({ sha256: createHash("sha256").update(file.bytes).digest("hex"), tags: [...scan.controlTags, ...scan.fieldTags], fill, typedIds, ids: idNumberMarks(idTargets) });
  return { bytes: file.bytes, scan, fill, typedIds, idFields: wanted.fields, idTargets, seal };
}
