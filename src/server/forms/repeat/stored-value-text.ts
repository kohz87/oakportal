import type { FormField } from "@/generated/prisma/client";
import { readSignatureImage } from "@/lib/forms/signature-image";
import { answerChoicesFor } from "@/server/forms/answer-choices-for";
import { responseAnswerText } from "@/server/forms/response-answer-text";

// One stored slot of a section question as text for staff. A file or signature an import stored (the form refuses them now) shows as a count or "Signed".
export function storedValueText(raw: unknown, member: FormField, fields: readonly FormField[]): string {
  if (member.type === "FILE_UPLOAD") return Array.isArray(raw) ? responseAnswerText(raw, member.type) : typeof raw === "string" && raw.trim() !== "" ? "1 file" : "";
  if (member.type === "SIGNATURE") return readSignatureImage(raw) !== null ? "Signed" : responseAnswerText(raw, member.type);
  return responseAnswerText(raw, member.type, answerChoicesFor(member, fields));
}
