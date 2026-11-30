import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";

export interface AgentDocumentRef {
  kind: "generated" | "vault";
  id: string;
}

export interface AgentEnvelopeSource {
  source: { kind: "GENERATED"; generatedDocumentId: string } | { kind: "VAULT"; vaultDocumentId: string };
  name: string;
}

// Checks the documents an agent envelope will carry and returns how each one is referenced. The company check and the draft check
// run before any file is read, and the permission for each kind is checked first, so a refusal never reveals a title the caller
// could not see. A missing, deleted or other company's document gets the same message, so ids cannot be probed.
export async function loadAgentEnvelopeSources(
  ctx: Ctx,
  companyId: string,
  documents: readonly AgentDocumentRef[],
): Promise<AgentEnvelopeSource[]> {
  if (documents.length === 0) return [];
  const ids = new Set(documents.map((doc) => doc.id));
  if (ids.size !== documents.length) {
    throw new ValidationError("Each document can be listed only once.", { documents: ["A document is listed more than once."] });
  }
  if (documents.some((doc) => doc.kind === "vault")) await requirePermission(ctx, "vault", "read");
  if (documents.some((doc) => doc.kind === "generated")) await requirePermission(ctx, "generation", "read");

  const scoped = getScopedDb(ctx);
  const generatedIds = documents.filter((doc) => doc.kind === "generated").map((doc) => doc.id);
  const vaultIds = documents.filter((doc) => doc.kind === "vault").map((doc) => doc.id);
  const [generated, vault] = await Promise.all([
    scoped.generatedDocument.findMany({
      where: { id: { in: generatedIds }, companyId, deletedAt: null },
      select: { id: true, title: true, status: true },
    }),
    scoped.document.findMany({
      where: { id: { in: vaultIds }, companyId, deletedAt: null },
      select: { id: true, fileName: true, fileId: true },
    }),
  ]);
  // The file type lives on the stored file, which the document query may not join.
  const files = await scoped.storedFile.findMany({ where: { id: { in: vault.map((row) => row.fileId) } }, select: { id: true, mimeType: true } });
  const mimeOf = new Map(files.map((file) => [file.id, file.mimeType]));

  const out: AgentEnvelopeSource[] = [];
  for (const doc of documents) {
    if (doc.kind === "generated") {
      const row = generated.find((entry) => entry.id === doc.id);
      if (!row) throw new ValidationError("Each document must belong to this company.", { documents: ["Not a document of this company."] });
      // Only a finalised document is locked and filed, so a draft that could still change is never sent for signing.
      if (row.status !== "FINALIZED") {
        throw new ConflictError(row.title + " is a draft. A person must finalise it before it can be sent for signing.");
      }
      out.push({ source: { kind: "GENERATED", generatedDocumentId: row.id }, name: row.title + ".pdf" });
    } else {
      const row = vault.find((entry) => entry.id === doc.id);
      if (!row) throw new ValidationError("Each document must belong to this company.", { documents: ["Not a document of this company."] });
      // Only a PDF can carry signature fields; refusing here keeps a later failure from leaving an orphan draft behind.
      if (mimeOf.get(row.fileId) !== "application/pdf") {
        throw new ValidationError(row.fileName + " is not a PDF. Only PDF files can be sent for signing.", { documents: ["Not a PDF."] });
      }
      out.push({ source: { kind: "VAULT", vaultDocumentId: row.id }, name: row.fileName });
    }
  }
  return out;
}
