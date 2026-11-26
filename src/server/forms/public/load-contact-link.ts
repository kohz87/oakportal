import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

export interface ContactLinkRow {
  id: string;
  submissionId: string | null;
  expiresAt: Date | null;
  unlinkedAt: Date | null;
}

// A personal contact link of this form, or null.
export async function loadContactLink(ctx: Ctx, linkId: string, formId: string): Promise<ContactLinkRow | null> {
  return getScopedDb(ctx).contactFormLink.findFirst({
    where: { id: linkId, formId },
    select: { id: true, submissionId: true, expiresAt: true, unlinkedAt: true },
  });
}
