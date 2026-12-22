import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The distinct, non-blank values that signers typed under one label on an envelope (text, name, company and title fields). Empty when no
// field has that label or none was filled in. Two different values come back as two entries; the caller decides what that means.
export async function readEnvelopeFieldValues(ctx: Ctx, envelopeId: string, label: string): Promise<string[]> {
  const scoped = getScopedDb(ctx);
  const definitions = await scoped.esigningDocumentFieldDefinition.findMany({
    where: { envelopeId, label, type: { in: ["TEXT", "NAME", "COMPANY", "TITLE"] } },
    select: { id: true },
  });
  if (definitions.length === 0) return [];
  const values = await scoped.esigningDocumentFieldValue.findMany({
    where: { fieldDefinitionId: { in: definitions.map((row) => row.id) }, value: { not: null } },
    select: { value: true },
  });
  return [...new Set(values.map((row) => (row.value ?? "").trim()).filter((text) => text !== ""))];
}
