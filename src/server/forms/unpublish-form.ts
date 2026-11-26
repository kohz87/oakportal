import type { Ctx } from "@/lib/ctx/types";
import { setFormStatus } from "./set-form-status";

// Takes the form back to draft: the public link stops taking answers.
export function unpublishForm(ctx: Ctx, formId: string) {
  return setFormStatus(ctx, formId, "DRAFT");
}
