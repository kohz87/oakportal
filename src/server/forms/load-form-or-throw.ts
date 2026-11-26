import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// A live (not deleted) form in the workspace, or NotFound.
export async function loadFormOrThrow(ctx: Ctx, formId: string) {
  const form = await getScopedDb(ctx).form.findFirst({ where: { id: formId, deletedAt: null } });
  if (!form) throw new NotFoundError("Form not found");
  return form;
}
