import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// A field of this form, or NotFound. A field from another form is not found.
export async function loadFieldOrThrow(ctx: Ctx, formId: string, fieldId: string) {
  const field = await getScopedDb(ctx).formField.findFirst({ where: { id: fieldId, formId } });
  if (!field) throw new NotFoundError("Question not found");
  return field;
}
