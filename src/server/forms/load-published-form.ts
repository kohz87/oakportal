import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { resolvePresetOptions } from "./resolve-preset-options";

// A form that people can answer: published, not deleted, with its fields in position order.
// Relations cannot be included through the scoped client, so the fields are read separately.
export async function loadPublishedForm(ctx: Ctx, formId: string) {
  const scoped = getScopedDb(ctx);
  const form = await scoped.form.findFirst({ where: { id: formId, status: "PUBLISHED", deletedAt: null } });
  if (!form) throw new NotFoundError("This form is not available.");
  const stored = await scoped.formField.findMany({ where: { formId: form.id }, orderBy: { position: "asc" } });
  // A question linked to a list answers against the list's choices; nothing is written.
  return { ...form, fields: await resolvePresetOptions(ctx, stored) };
}
