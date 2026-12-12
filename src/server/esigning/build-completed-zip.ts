import JSZip from "jszip";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCompletedFiles } from "./load-completed-files";
import { loadEnvelope } from "./load-envelope";
import { envelopeOnlySchema } from "./schemas";

// One zip of every finished file of a completed envelope: the combined or signed copy of each document (numbered when names
// repeat), then the certificate, always. Needs e-signing read; an envelope that is not completed has no files to download.
export async function buildCompletedZip(ctx: Ctx, input: unknown): Promise<{ bytes: Uint8Array; name: string }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  if (envelope.status !== "COMPLETED") throw new ConflictError("Only a completed envelope has files to download.");
  const files = await loadCompletedFiles(ctx, envelope);
  const entries = [...files.documents, ...(files.certificate ? [files.certificate] : []), ...files.others];
  if (entries.length === 0) throw new ConflictError("The files are not ready yet.");
  const zip = new JSZip();
  const scoped = getScopedDb(ctx);
  for (const entry of entries) {
    const artifact = await scoped.esigningIssuedArtifact.findFirst({
      where: { id: entry.artifactId, envelopeId: envelope.id },
      select: { id: true, envelopeId: true, storedFileId: true },
    });
    if (!artifact) throw new ConflictError("The files are not ready yet.");
    const { bytes } = await readStoredFile(ctx, artifact.storedFileId);
    zip.file(entry.name, bytes);
  }
  const bytes = await zip.generateAsync({ type: "uint8array" });
  return { bytes, name: "Signed documents " + envelope.certificateId + ".zip" };
}
