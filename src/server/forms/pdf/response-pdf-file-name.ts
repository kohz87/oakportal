import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { responseReference } from "@/server/forms/responses/response-reference";
import { applyFileNameTemplate } from "./apply-file-name-template";
import { responseNameVariables } from "./response-name-variables";
import { safeFileName } from "./safe-file-name";
import { stripTrailingExtension } from "./strip-trailing-extension";

// The download name of a response's PDF. With the form's template (fileNaming.pdfTemplate) the placeholders are filled in; without one the name
// is <form title slug>-<reference in lower case>.pdf.
export function responsePdfFileName(input: {
  template: string | null;
  formTitle: string;
  formSlug: string;
  submissionId: string;
  submittedAt: Date;
  answers: Record<string, unknown>;
}): string {
  const reference = responseReference(input.submissionId).toLowerCase();
  const titleSlug = input.formTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const fallback = (titleSlug || "response") + "-" + reference;
  if (input.template === null || input.template.trim() === "") return safeFileName(fallback, ".pdf", "response");
  const variables = responseNameVariables({
    formTitle: input.formTitle,
    formSlug: input.formSlug,
    submissionId: input.submissionId,
    submittedAt: input.submittedAt,
    answers: input.answers,
  });
  // Masked after cleaning: dropping a character can join the two halves of an ID number that the answer's mask did not see.
  return maskIdText(safeFileName(stripTrailingExtension(applyFileNameTemplate(input.template, variables).trim(), ".pdf"), ".pdf", fallback));
}
