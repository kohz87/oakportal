import type { AiMessage } from "@/lib/ai/types";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import type { ReviewAnswer } from "./answers-for-review";

export interface AiReviewPromptInput {
  formTitle: string;
  formDescription: string | null;
  submissionId: string;
  submittedAt: string;
  respondentName: string | null;
  respondentEmail: string | null;
  answers: readonly ReviewAnswer[];
  customContext: string;
  unsupportedAttachmentNames: readonly string[];
}

const SYSTEM_PROMPT = "You are a careful compliance and operations reviewer for submitted business forms. Respond with valid JSON only.";
const DEFAULT_INSTRUCTIONS = [
  "Review the submission for internal staff.",
  "Compare form answers with attached evidence when available.",
  "Identify concrete mismatches, missing or unclear supporting evidence, suspicious inconsistencies, and any operational or compliance issues stated in the submission.",
  "Do not invent facts. If something cannot be verified from the evidence provided, say so clearly.",
].join(" ");

// The two messages for one review, in Oakcloud's shape (form-ai.service.ts). The whole user message is scanned for ID numbers once more,
// so nothing the masking missed in a free-text answer or a file name gets out. Attachments are not sent in this version: their names are listed.
export function buildAiReviewMessages(input: AiReviewPromptInput): AiMessage[] {
  const attachmentLine = input.unsupportedAttachmentNames.length > 0 ? input.unsupportedAttachmentNames.join(", ") : "none";
  const user = [
    "Analyze this submitted form and return only JSON.",
    "",
    "Custom review instructions:",
    input.customContext.trim() === "" ? DEFAULT_INSTRUCTIONS : input.customContext.trim(),
    "",
    "Output JSON schema:",
    JSON.stringify(
      {
        reviewRequired: true,
        severity: "medium",
        summary: "Short overall assessment for staff.",
        tags: ["short-label"],
        sections: [{ title: "Issues found", type: "bullet_list", items: ["Concrete issue or risk to review"] }],
      },
      null,
      2,
    ),
    "",
    "Submission context:",
    JSON.stringify(
      {
        submissionId: input.submissionId,
        submittedAt: input.submittedAt,
        respondentName: input.respondentName,
        respondentEmail: input.respondentEmail,
        answers: input.answers,
        attachmentsNotChecked: attachmentLine,
      },
      null,
      2,
    ),
    "",
    "Form: " + input.formTitle + (input.formDescription ? " (" + input.formDescription + ")" : ""),
    "",
    "Rules:",
    "- Set reviewRequired to true only when staff follow-up is justified.",
    "- severity should be low, medium, high, or null if severity is not meaningful for this form.",
    "- Keep summary concise and operational.",
    "- tags should be short labels, not full sentences.",
    "- sections should contain only useful form-specific output. Use only these section types: text, bullet_list, key_value.",
    "- In issue descriptions, do not mention internal field keys or uploaded file names.",
    "- Write issue bullets in plain language.",
    "- If there are no meaningful issues, return reviewRequired=false and keep sections focused and minimal.",
    "- Attachments were not checked. Say so only if it matters for the review.",
  ].join("\n");
  return [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: maskIdText(user) },
  ];
}
