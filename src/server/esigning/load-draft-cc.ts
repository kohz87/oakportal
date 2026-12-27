import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";

export type DraftCc = {
  name: string;
  email: string | null;
  role: string;
  type: "CC";
  documentIds: string[];
  address: null;
  contactId: null;
  officerId: null;
  group: null;
  order: null;
  requiresAccessCode: false;
};

// The live CC rows of a draft, shaped like the recipients input so a caller can pass them on to setEnvelopeRecipients unchanged. In a transaction it reads through that one.
export async function loadDraftCc(ctx: Ctx, envelopeId: string, client?: ScopedTx): Promise<DraftCc[]> {
  const rows = await (client ?? getScopedDb(ctx)).esigningEnvelopeRecipient.findMany({
    where: { envelopeId, type: "CC", removedAt: null },
    select: { name: true, email: true, role: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return rows.map((row) => ({
    name: row.name,
    email: row.email,
    role: row.role ?? "CC",
    type: "CC",
    // A CC copy signs nothing.
    documentIds: [],
    address: null,
    contactId: null,
    officerId: null,
    group: null,
    order: null,
    requiresAccessCode: false,
  }));
}
