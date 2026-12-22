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

// The act tools that reach a client. An automation hands nothing to Score while one of them is switched on.
export const CLIENT_ACT_TOOL_NAMES: readonly ActToolName[] = [
  "send_client_email",
  "send_document_request",
  "send_request_reminder",
  "remind_signers",
  "remind_form_draft",
];

// The act tools that reach no client. A new act tool goes in this list or the one above (act-tool-names.test.ts).
export const INTERNAL_ACT_TOOL_NAMES: readonly ActToolName[] = [
  "mark_occurrences_billed",
  "generate_document",
  "prepare_envelope",
];
