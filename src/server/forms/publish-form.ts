import type { Ctx } from "@/lib/ctx/types";
import { setFormStatus } from "./set-form-status";

// Publishes the form: its public link serves the current questions.
export function publishForm(ctx: Ctx, formId: string) {
  return setFormStatus(ctx, formId, "PUBLISHED");
}
