import type { FormField } from "@/generated/prisma/client";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { readInputType } from "@/lib/forms/input-type";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { sanitizeFormHtml } from "@/server/forms/public/sanitize-form-html";
import { viewHiddenKeys } from "@/server/forms/rules/view-hidden-keys";
import { buildRepeatEntries } from "@/server/forms/repeat/build-repeat-entries";
import { readRepeatSections } from "@/server/forms/repeat/read-repeat-sections";
import { answerCellText } from "@/server/forms/responses/answer-cell-text";
import type { PdfField, PdfInfoBlock, PdfRepeat, ResponsePdfItem } from "./pdf-types";

// The items of a response PDF, in form order. Skipped: hidden questions, HTML and page breaks (a repeat start and its end make one repeat item),
// questions their rules hide, and paragraph blocks that are not marked to show in the PDF. An unanswered question stays, as a dash. Files that
// belong to no shown question are listed last under Attachments.
export function buildPdfItems(input: {
  fields: readonly FormField[];
  answers: Record<string, unknown>;
  uploadNames: ReadonlyMap<string, string>;
  /** Every file of the response, by download name, with the question it was uploaded to (null when none). */
  files: readonly { fieldKey: string | null; name: string }[];
}): ResponsePdfItem[] {
  const { fields, answers } = input;
  const filesByField = new Map<string, string[]>();
  for (const file of input.files) {
    if (file.fieldKey === null) continue;
    filesByField.set(file.fieldKey, [...(filesByField.get(file.fieldKey) ?? []), file.name]);
  }
  const shown = new Set<string>();
  const hidden = viewHiddenKeys(fields, answers);
  const items: ResponsePdfItem[] = [];
  const sectionAt = new Map(readRepeatSections(fields).map((section) => [section.startIndex, section]));
  const widthOf = (field: FormField): number => field.layoutWidth;
  const breakOf = (field: FormField): boolean => readFieldValidation(field.validation).layoutBreakBefore;
  for (let index = 0; index < fields.length; index++) {
    const field = fields[index]!;
    if (field.type === "HIDDEN" || field.type === "HTML") continue;
    const section = sectionAt.get(index);
    if (section) {
      // The entries come from the same reader as the staff page, so a dropdown fed from the section shows the person's name and a
      // signature is drawn. Uploads are listed under Attachments (their ids are one flat list that cannot say which entry owns a file).
      const entries = buildRepeatEntries(section, fields, answers).entries;
      const typeOf = new Map(section.fields.map((member) => [member.key, member]));
      const repeat: PdfRepeat = {
        title: (field.label ?? "").trim() || "Repeating section",
        hint: field.subtext?.trim() ? field.subtext.trim() : null,
        entries: entries.map((entry) => ({
          title: entry.title,
          fields: entry.rows
            .filter((row) => typeOf.get(row.key)?.type !== "FILE_UPLOAD")
            .map((row) => ({
              label: row.label,
              text: row.signatureSrc ? "" : row.value,
              width: typeOf.get(row.key) ? widthOf(typeOf.get(row.key)!) : 100,
              breakBefore: false,
              signatureSrc: row.signatureSrc,
              files: [],
            })),
        })).filter((entry) => entry.fields.length > 0),
      };
      items.push({ kind: "repeat", repeat });
      index = section.endIndex - 1;
      continue;
    }
    if (field.type === "PAGE_BREAK") continue;
    if (hidden.has(field.key)) continue;
    if (field.type === "PARAGRAPH") {
      if (!readFieldValidation(field.validation).infoShowInPdf) continue;
      const inputType = readInputType(field.inputType);
      const title = (field.label ?? "").trim();
      const level = inputType === "info_heading_1" ? 1 : inputType === "info_heading_2" ? 2 : 3;
      const block: PdfInfoBlock =
        inputType === "info_faq"
          ? {
              kind: "faq",
              level: 2,
              title: title || "Commonly asked questions",
              html: "",
              faq: readFieldOptions(field.options).map((choice) => ({
                question: choice.label,
                answerHtml: sanitizeFormHtml(choice.bodyHtml ?? ""),
              })),
              width: widthOf(field),
              breakBefore: breakOf(field),
            }
          : {
              kind: inputType === "info_heading_1" || inputType === "info_heading_2" || inputType === "info_heading_3" ? "heading" : "text",
              level,
              title,
              html: sanitizeFormHtml(field.subtext ?? ""),
              faq: [],
              width: widthOf(field),
              breakBefore: breakOf(field),
            };
      items.push({ kind: "info", block });
      continue;
    }
    const value = answers[field.key];
    const signature = field.type === "SIGNATURE" ? readSignatureImage(value) : null;
    const pdfField: PdfField = {
      label: (field.label ?? "").trim() || field.key,
      text: signature ? "" : answerCellText(field, value, fields, input.uploadNames, Number.MAX_SAFE_INTEGER, answers),
      width: widthOf(field),
      breakBefore: breakOf(field),
      signatureSrc: signature?.dataUrl ?? null,
      files: filesByField.get(field.key) ?? [],
    };
    if (field.type === "FILE_UPLOAD") shown.add(field.key);
    items.push({ kind: "field", field: pdfField });
  }
  // Every file not listed under a question of its own (no question, a question inside a repeating section, or one a rule hides) goes under one
  // Attachments heading, so no file of the response is missing from the PDF.
  const others = input.files.filter((file) => file.fieldKey === null || !shown.has(file.fieldKey)).map((file) => file.name);
  if (others.length > 0) {
    items.push({ kind: "field", field: { label: "Attachments", text: "", width: 100, breakBefore: false, signatureSrc: null, files: others } });
  }
  return items;
}
