// eslint.config.mjs allows the raw client in this one file: the only lookup of a saved draft by its token hash.
// A resume link carries no workspace, so the hash is the only key. Returns ids only.
import { db } from "@/lib/db/client";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { formTokenSchema } from "./schemas";

export interface ResolvedDraft {
  workspaceId: string;
  formId: string;
  draftId: string;
}

export async function resolveDraftToken(token: string): Promise<ResolvedDraft | null> {
  const parsed = formTokenSchema.safeParse(token);
  if (!parsed.success) return null;
  const row = await db.formDraft.findUnique({
    where: { draftTokenHash: hashFormToken(parsed.data) },
    select: { id: true, workspaceId: true, formId: true },
  });
  return row ? { workspaceId: row.workspaceId, formId: row.formId, draftId: row.id } : null;
}
