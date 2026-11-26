// eslint.config.mjs allows the raw client in this one file. A public form link carries no workspace, so this is the only
// place a form is looked up by its public id. It returns only the workspace and form ids; everything else is read
// through a scoped client with a form-link ctx.
import { db } from "@/lib/db/client";
import { publicIdSchema } from "./schemas";

export interface ResolvedForm {
  workspaceId: string;
  formId: string;
}

export async function resolveFormByPublicId(publicId: string): Promise<ResolvedForm | null> {
  const parsed = publicIdSchema.safeParse(publicId);
  if (!parsed.success) return null;
  const row = await db.form.findUnique({
    where: { publicId: parsed.data },
    select: { id: true, workspaceId: true },
  });
  return row ? { workspaceId: row.workspaceId, formId: row.id } : null;
}
