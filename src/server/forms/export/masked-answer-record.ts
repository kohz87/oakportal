import type { FormFieldType } from "@/generated/prisma/enums";
import { maskIdJson } from "@/lib/crypto/id-number/mask-id-json";

// Stored answers as a plain record with every ID number masked, as the screen shows them. Anything that is not an object gives an empty record.
// The values of file questions are file ids, not text a person typed: they are kept as stored (a long id can look like an ID number to the
// mask), since they are only used to look up file names and never shown.
export function maskedAnswerRecord(answers: unknown, fields: readonly { key: string; type: FormFieldType }[] = []): Record<string, unknown> {
  const masked = maskIdJson(answers);
  const record: Record<string, unknown> = masked !== null && typeof masked === "object" && !Array.isArray(masked) ? (masked as Record<string, unknown>) : {};
  if (answers !== null && typeof answers === "object" && !Array.isArray(answers)) {
    const raw = answers as Record<string, unknown>;
    for (const field of fields) if (field.type === "FILE_UPLOAD" && field.key in raw) record[field.key] = raw[field.key];
  }
  return record;
}
