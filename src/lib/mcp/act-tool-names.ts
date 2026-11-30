// The agent tools that act directly, with no approval. This list is closed on purpose: every guard that lets an agent
// through names one of these, and the catalogue test checks it matches the kind "act" entries exactly.
export const ACT_TOOL_NAMES = [
  "send_client_email",
  "send_document_request",
  "send_request_reminder",
  "remind_signers",
  "remind_form_draft",
  "mark_occurrences_billed",
  "generate_document",
  "prepare_envelope",
] as const;

export type ActToolName = (typeof ACT_TOOL_NAMES)[number];
