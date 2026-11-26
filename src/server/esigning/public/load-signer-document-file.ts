import { createHash } from "node:crypto";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { loadSigningSession } from "./load-signing-session";
import { readSourceDocument } from "./read-source-document";

export interface SignerDocumentFileInput {
  recipientId: string;
  documentId: string;
  accessVerified: boolean;
  now: Date;
}

export interface SignerDocumentFile {
  name: string;
  bytes: Uint8Array;
}

// The signer may see documents while it is their turn to sign, or after they have signed.
const VIEWABLE_STATES = new Set(["sign", "signed"]);

// The original PDF of one document for one signer on a signing link. Null when the signer may not see it, or when the
// stored file no longer matches the hash taken at send.
export async function loadSignerDocumentFile(ctx: Ctx, input: SignerDocumentFileInput): Promise<SignerDocumentFile | null> {
  if (!input.accessVerified) return null;
  const session = await loadSigningSession(ctx, { recipientId: input.recipientId, accessVerified: true, now: input.now }).catch(
    (err: unknown) => {
      if (err instanceof NotFoundError) return null;
      throw err;
    },
  );
  if (!session || !VIEWABLE_STATES.has(session.state)) return null;
  const scoped = getScopedDb(ctx);
  const assigned = await scoped.esigningRecipientDocument.findFirst({
    where: { recipientId: input.recipientId, documentId: input.documentId },
    select: { id: true },
  });
  if (!assigned) return null;
  const doc = await scoped.esigningEnvelopeDocument.findFirst({
    where: { id: input.documentId, envelopeId: session.envelope.id },
  });
  if (!doc) return null;
  const bytes = await readSourceDocument(ctx, doc);
  if (createHash("sha256").update(bytes).digest("hex") !== doc.originalHash) return null;
  return { name: doc.fileName, bytes };
}
