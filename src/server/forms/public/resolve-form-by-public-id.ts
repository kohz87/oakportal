// eslint.config.mjs allows the raw client in this one file. A public form link carries no workspace, so this is the only
// place a form is looked up by its public id. It returns only the workspace and form ids; everything else is read
// through a scoped client with a form-link ctx.
import { db } from "@/lib/db/client";
import { publicIdSchema } from "./schemas";

export interface ResolvedForm {
  // The canonical public id, exactly as stored. Rate-limit keys, cookie names and cookie paths use only this value.
  publicId: string;
  workspaceId: string;
  formId: string;
}

export async function resolveFormByPublicId(publicId: string): Promise<ResolvedForm | null> {
  const parsed = publicIdSchema.safeParse(publicId);
  // An id that differs from its trimmed form (padded with a space, tab, newline...) is refused, so one form never has two
  // spellings in the URL: each spelling would get its own rate-limit bucket and cookie.
  if (!parsed.success || parsed.data !== publicId) return null;
  const row = await db.form.findUnique({
    where: { publicId: parsed.data },
    select: { id: true, workspaceId: true },
  });
  return row ? { publicId: parsed.data, workspaceId: row.workspaceId, formId: row.id } : null;
}
