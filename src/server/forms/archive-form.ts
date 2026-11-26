import type { Ctx } from "@/lib/ctx/types";
import { setFormStatus } from "./set-form-status";

// Archives the form: it stops taking answers and leaves the active list. Responses are kept.
export function archiveForm(ctx: Ctx, formId: string) {
  return setFormStatus(ctx, formId, "ARCHIVED");
}
