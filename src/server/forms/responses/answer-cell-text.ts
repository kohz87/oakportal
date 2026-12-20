import type { FormField } from "@/generated/prisma/client";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { answerChoicesFor } from "@/server/forms/answer-choices-for";
import { nameRepeatChoice } from "@/server/forms/repeat/name-repeat-choice";
import { responseAnswerText } from "@/server/forms/response-answer-text";

// One answer as the text of a list or export cell. A drawn signature reads "Signed" (only when it is a stored image); files read as their
// names. The value must already be masked by the caller. The text is cut at maxLength characters.
export function answerCellText(
  field: Pick<FormField, "key" | "type" | "options"> & { validation?: unknown },
  value: unknown,
  fields: readonly Pick<FormField, "key" | "options">[],
  uploadNames: ReadonlyMap<string, string>,
  maxLength = 2000,
  // Every answer of the response: a dropdown fed from a repeating section shows the person's name, not the id it stored.
  answers?: Record<string, unknown>,
): string {
  let text: string;
  if (field.type === "SIGNATURE" && readSignatureImage(value) !== null) {
    text = "Signed";
  } else if (field.type === "FILE_UPLOAD") {
    // Oakcloud now saves a list of ids but still reads a single id stored as plain text.
    const ids = Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : typeof value === "string" && value !== "" ? [value] : [];
    const names = ids.map((id) => uploadNames.get(id));
    if (ids.length === 0) text = "";
    else if (names.every((name) => name !== undefined)) text = names.join(", ");
    else text = ids.length + (ids.length === 1 ? " file" : " files");
  } else {
    const named = field.type === "DROPDOWN" && answers ? nameRepeatChoice(field.validation, value, answers) : value;
    text = responseAnswerText(named, field.type, answerChoicesFor(field, fields));
  }
  return text.length > maxLength ? text.slice(0, maxLength) : text;
}
