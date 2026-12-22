// The unique key of one event occurrence. One occurrence writes one row, so a retry, a double tap or a second completion adds nothing.
// Trigger keys: "form:<submissionId>", "envelope:<envelopeId>", "doc:<id>:r<revision>", "company:<id>". A staff re-run: "rerun:<submissionId>:<n>".
export type AutomationEventKeyInput =
  | { trigger: "FORM_SUBMITTED" | "ENVELOPE_COMPLETED" | "COMPANY_CREATED"; subjectId: string }
  | { trigger: "DOCUMENT_FINALISED"; subjectId: string; revision: number }
  | { rerunOf: string; n: number };

const MAX_KEY_LENGTH = 200;

export function automationEventKey(input: AutomationEventKeyInput): string {
  let key: string;
  if ("rerunOf" in input) {
    key = "rerun:" + input.rerunOf + ":" + input.n;
  } else {
    switch (input.trigger) {
      case "FORM_SUBMITTED":
        key = "form:" + input.subjectId;
        break;
      case "ENVELOPE_COMPLETED":
        key = "envelope:" + input.subjectId;
        break;
      case "COMPANY_CREATED":
        key = "company:" + input.subjectId;
        break;
      case "DOCUMENT_FINALISED":
        key = "doc:" + input.subjectId + ":r" + input.revision;
        break;
    }
  }
  if (key.length > MAX_KEY_LENGTH || key.endsWith(":")) throw new Error("Automation event key is not valid.");
  return key;
}
