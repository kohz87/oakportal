import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadCompletedFiles } from "./load-completed-files";
import { loadEnvelope } from "./load-envelope";
import { issuedArtifactRefSchema } from "./schemas";

// The bytes of an issued artifact (signed PDF, certificate, package) for download, under the name the envelope page lists it by.
export async function getIssuedArtifactFile(
  ctx: Ctx,
  input: unknown,
): Promise<{ bytes: Uint8Array; mimeType: string; name: string }> {
  const data = parseOrThrow(issuedArtifactRefSchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  const artifact = await getScopedDb(ctx).esigningIssuedArtifact.findFirst({
    where: { id: data.artifactId, envelopeId: envelope.id },
    select: { storedFileId: true },
  });
  if (!artifact) throw new NotFoundError("Artifact not found.");
  const { file, bytes } = await readStoredFile(ctx, artifact.storedFileId);
  const listed = await loadCompletedFiles(ctx, envelope);
  const match = [...listed.documents, ...(listed.certificate ? [listed.certificate] : []), ...listed.others].find((entry) => entry.artifactId === data.artifactId);
  return { bytes, mimeType: file.mimeType, name: match?.name ?? file.name };
}
