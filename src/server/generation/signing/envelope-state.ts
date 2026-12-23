import { createHash } from "node:crypto";
import type { ScopedTx } from "@/lib/db/scoped-types";

// Names everything staff can set on a draft envelope (its settings, documents, people and boxes), to see later whether somebody changed it. Its status and the times of writing are left out.
export async function envelopeState(tx: Pick<ScopedTx, "esigningEnvelope" | "esigningEnvelopeDocument" | "esigningEnvelopeRecipient" | "esigningDocumentFieldDefinition">, envelopeId: string): Promise<string> {
  const where = { envelopeId };
  const orderBy = { id: "asc" } as const;
  const rows = [
    await tx.esigningEnvelope.findFirst({ where: { id: envelopeId }, omit: { status: true, metadata: true, updatedAt: true } }),
    await tx.esigningEnvelopeDocument.findMany({ where, orderBy, omit: { updatedAt: true } }),
    await tx.esigningEnvelopeRecipient.findMany({ where, orderBy, omit: { updatedAt: true } }),
    await tx.esigningDocumentFieldDefinition.findMany({ where, orderBy, omit: { updatedAt: true } }),
  ];
  return createHash("sha256").update(JSON.stringify(rows)).digest("hex");
}
