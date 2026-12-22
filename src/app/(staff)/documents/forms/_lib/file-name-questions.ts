import type { FormFieldType } from "@/generated/prisma/enums";
import { isAnswerable } from "@/server/forms/answerable-types";

// The questions the "Insert" list offers for a file name, in form order, under their labels in plain text (the key when the label is
// empty). Left out, as they would name nothing or a code: questions that take no answer, files, signatures, and the questions inside
// a repeating section (their answers are kept per entry, not under the key), and a key that is not only letters, digits and
// underscores, as an imported one may be: applyFileNameTemplate would leave it in the name as it is.
export function fileNameQuestions(
  fields: readonly { key: string; label: string | null; type: FormFieldType }[],
  inSection: ReadonlySet<string>,
): { key: string; label: string }[] {
  // Decoded here, not with plainLabel: that one is server code (sanitize-html), and this file is used by the client builder.
  const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
  const plain = (label: string | null) =>
    (label ?? "")
      .replace(/<[^>]*>/g, "")
      .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (entity) => ENTITIES[entity] ?? entity)
      .replace(/\s+/g, " ")
      .trim();
  return fields
    .filter((field) => isAnswerable(field.type) && field.type !== "FILE_UPLOAD" && field.type !== "SIGNATURE" && !inSection.has(field.key) && /^[a-zA-Z0-9_]+$/.test(field.key))
    .map((field) => ({ key: field.key, label: plain(field.label) || field.key }));
}
