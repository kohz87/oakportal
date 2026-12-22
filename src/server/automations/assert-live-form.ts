import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";

// The form exists and is not in the recycle bin. Automations can only be for a live form.
export async function assertLiveForm(ctx: Ctx, formId: string): Promise<{ id: string; title: string }> {
  const form = await getScopedDb(ctx).form.findFirst({ where: { id: formId, deletedAt: null }, select: { id: true, title: true } });
  if (!form) throw new NotFoundError("That form no longer exists. Choose another form.");
  return form;
}
