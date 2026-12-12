import type { ScopedTx } from "@/lib/db/scoped-types";
import { DRAFT_VALUE_WHERE } from "./draft-value-where";

export interface DraftFile {
  id: string;
  sha256: string;
}

// The draft picture files of one signer, one per kind, read through the given client (outside or inside a transaction).
// Relations are not selected (the scoped client refuses them): the field types and file checksums are read apart.
export async function loadDraftPictureFiles(client: ScopedTx, recipientId: string): Promise<Record<"SIGNATURE" | "INITIALS", DraftFile | null>> {
  const rows = await client.esigningDocumentFieldValue.findMany({
    where: { recipientId, signatureFileId: { not: null }, ...DRAFT_VALUE_WHERE },
    select: { fieldDefinitionId: true, signatureFileId: true },
  });
  const definitions = await client.esigningDocumentFieldDefinition.findMany({ where: { recipientId }, select: { id: true, type: true } });
  const typeOf = new Map(definitions.map((d) => [d.id, d.type]));
  const ids = rows.flatMap((row) => (row.signatureFileId ? [row.signatureFileId] : []));
  const files = ids.length ? await client.storedFile.findMany({ where: { id: { in: ids } }, select: { id: true, sha256: true } }) : [];
  const shaOf = new Map(files.map((file) => [file.id, file.sha256]));
  const pick = (kind: "SIGNATURE" | "INITIALS"): DraftFile | null => {
    const row = rows.find((r) => typeOf.get(r.fieldDefinitionId) === kind && r.signatureFileId !== null && shaOf.has(r.signatureFileId));
    return row?.signatureFileId ? { id: row.signatureFileId, sha256: shaOf.get(row.signatureFileId) ?? "" } : null;
  };
  return { SIGNATURE: pick("SIGNATURE"), INITIALS: pick("INITIALS") };
}
