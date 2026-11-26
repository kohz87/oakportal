// eslint.config.mjs allows the raw client in this one file: the only lookup of a personal contact link by its token hash.
// Returns ids only; the link's expiry and use are checked through a scoped client.
import { db } from "@/lib/db/client";
import { hashFormToken } from "@/server/forms/hash-form-token";
import { formTokenSchema } from "./schemas";

export interface ResolvedContactLink {
  workspaceId: string;
  formId: string;
  linkId: string;
}

export async function resolveContactLinkToken(token: string): Promise<ResolvedContactLink | null> {
  const parsed = formTokenSchema.safeParse(token);
  if (!parsed.success) return null;
  const row = await db.contactFormLink.findUnique({
    where: { tokenHash: hashFormToken(parsed.data) },
    select: { id: true, workspaceId: true, formId: true },
  });
  return row ? { workspaceId: row.workspaceId, formId: row.formId, linkId: row.id } : null;
}
