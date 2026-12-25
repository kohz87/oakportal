import type { FormField } from "@/generated/prisma/client";
import { questionChangedError } from "./question-changed-error";
import { questionVersion } from "./question-version";

// Refuses a save when the question is no longer the one the panel opened with. A caller with no page (a test, a script) sends no version and
// skips the check; every server action must send one.
export function requireQuestionUnchanged(seenVersion: string | undefined, field: FormField): void {
  if (seenVersion !== undefined && seenVersion !== questionVersion(field)) throw questionChangedError();
}
