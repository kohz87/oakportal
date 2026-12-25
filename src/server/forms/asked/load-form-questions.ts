import type { FormField } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { resolvePresetOptions } from "@/server/forms/resolve-preset-options";

// The questions of a form as they are now, in order, with the choices of the lists they are linked to: what responseQuestions compares with.
export async function loadFormQuestions(ctx: Ctx, formId: string): Promise<FormField[]> {
  return resolvePresetOptions(ctx, await getScopedDb(ctx).formField.findMany({ where: { formId }, orderBy: { position: "asc" } }));
}
