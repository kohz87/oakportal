import type { FormNeedingAttention } from "@/server/forms/list-forms-needing-attention";

// The plain reasons a form needs a look, in one line.
export function attentionReason(form: FormNeedingAttention): string {
  const parts: string[] = [];
  if (form.flaggedResponses > 0) parts.push(form.flaggedResponses + (form.flaggedResponses === 1 ? " response has an AI warning" : " responses have an AI warning"));
  if (form.noQuestions) parts.push("Published with no questions");
  return parts.join(" · ");
}
