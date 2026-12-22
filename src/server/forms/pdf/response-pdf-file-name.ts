import { responseReference } from "@/server/forms/responses/response-reference";
import { applyFileNameTemplate } from "./apply-file-name-template";
import { responseNameVariables } from "./response-name-variables";
import { safeFileName } from "./safe-file-name";
import { maskSplitIdText } from "./mask-split-id-text";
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
  const titleSlug = maskSplitIdText(input.formTitle)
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
  // Each answer is masked before cleaning, which drops characters and can join the halves of a split ID number to each other and to what
  // stands beside them; the whole name is masked again after it.
  const masked = Object.fromEntries(Object.entries(variables).map(([key, value]) => [key, maskSplitIdText(value)]));
  return maskSplitIdText(safeFileName(stripTrailingExtension(maskSplitIdText(applyFileNameTemplate(input.template, masked)).trim(), ".pdf"), ".pdf", fallback));
}
