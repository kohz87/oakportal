import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { DRAFT_VALUE_WHERE } from "./draft-value-where";
import { loadSigningSession } from "./load-signing-session";

export interface DraftAnswers {
  revision: number;
  fields: Record<string, string>;
  signature: string;
  initials: string;
}

const EMPTY: DraftAnswers = { revision: 0, fields: {}, signature: "", initials: "" };
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
const PICTURE_TYPES = ["SIGNATURE", "INITIALS"];

// The signer's saved draft, for the signing page to restore. Empty unless the code has been passed and the session is open
// for signing. Reads only this recipient's rows. A picture that cannot be read, or is not a PNG, comes back as "".
export async function loadDraftAnswers(ctx: Ctx, input: { recipientId: string; accessVerified: boolean; now: Date }): Promise<DraftAnswers> {
  if (!input.accessVerified) return EMPTY;
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: input.accessVerified, now: input.now });
  if (session.state !== "sign") return EMPTY;
  const scoped = getScopedDb(ctx);
  // Relations are not selected (the scoped client refuses them): the field types are read apart from the values.
  const rows = await scoped.esigningDocumentFieldValue.findMany({
    where: { recipientId: input.recipientId, ...DRAFT_VALUE_WHERE },
    select: { fieldDefinitionId: true, value: true, revision: true, signatureFileId: true },
  });
  const definitions = await scoped.esigningDocumentFieldDefinition.findMany({ where: { recipientId: input.recipientId }, select: { id: true, type: true } });
  const typeOf = new Map(definitions.map((d) => [d.id, d.type]));
  const revision = rows.reduce((max, row) => Math.max(max, row.revision), 0);
  const fields: Record<string, string> = {};
  for (const row of rows) {
    const type = typeOf.get(row.fieldDefinitionId) ?? "";
    // A signature or initials box is applied when its row holds the picture and is not marked "" (older drafts stored null).
    if (PICTURE_TYPES.includes(type)) fields[row.fieldDefinitionId] = row.signatureFileId && row.value !== "" ? "on" : "";
    else if (row.value !== null && type !== "DATE_SIGNED") fields[row.fieldDefinitionId] = row.value;
  }
  const pictureOf = async (type: "SIGNATURE" | "INITIALS"): Promise<string> => {
    const row = rows.find((r) => typeOf.get(r.fieldDefinitionId) === type && r.signatureFileId !== null);
    if (!row?.signatureFileId) return "";
    try {
      const { bytes } = await readStoredFile(ctx, row.signatureFileId);
      const isPng = PNG_SIGNATURE.every((byte, i) => bytes[i] === byte);
      return isPng ? "data:image/png;base64," + Buffer.from(bytes).toString("base64") : "";
    } catch {
      return "";
    }
  };
  return { revision, fields, signature: await pictureOf("SIGNATURE"), initials: await pictureOf("INITIALS") };
}
