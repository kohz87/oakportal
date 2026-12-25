import type { ActionFailure } from "@/app/(staff)/_shared/action-result";

// What a forms action returns to its form: a success (with the id it made, when there is one) or a failure.
export type FormActionState = { ok: true; formId?: string; submissionId?: string; maybeSent?: boolean; /** Something worth saying about the save, shown beside it. */ note?: string } | ActionFailure | null;
