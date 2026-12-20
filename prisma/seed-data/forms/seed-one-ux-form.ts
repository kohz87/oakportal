// Creates one made-up form. A live (not deleted) form with the same title is left alone when it is whole, and emptied and
// built again when it is not (or when a rebuild is asked for). Titles match the way assertFormTitleFree compares them.
import type { PrismaClient } from "../../../src/generated/prisma/client";
import type { Ctx } from "../../../src/lib/ctx/types";
import { createForm } from "../../../src/server/forms/create-form";
import { buildUxFormBody } from "./build-ux-form-body";
import { clearUxForm } from "./clear-ux-form";
import { isUxFormComplete } from "./is-ux-form-complete";
import type { UxForm } from "./ux/ux-form-types";

export async function seedOneUxForm(db: PrismaClient, ctx: Ctx, def: UxForm, rebuild = false): Promise<"created" | "skipped" | "repaired"> {
  const title = def.title.trim();
  const existing = await db.form.findFirst({
    where: { workspaceId: ctx.workspaceId, deletedAt: null, title: { equals: title, mode: "insensitive" } },
    select: { id: true },
  });
  if (existing) {
    if (!rebuild && (await isUxFormComplete(db, existing.id, def))) return "skipped";
    await clearUxForm(db, existing.id);
    await buildUxFormBody(db, ctx, existing.id, def);
    return "repaired";
  }
  const form = await createForm(ctx, { title, description: def.description, tags: def.tags });
  await buildUxFormBody(db, ctx, form.id, def);
  return "created";
}
