import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { loadSignerFinish } from "./load-signer-finish";

// The bytes of one file the signer is listed for. Null unless the finish screen lists that artifact for this signer
// right now, so a file the signer may not see (or a file of another envelope) gives nothing.
export async function readSignerFile(
  ctx: Ctx,
  input: { envelopeId: string; recipientId: string; accessVerified: boolean; now: Date; artifactId: string },
): Promise<{ name: string; bytes: Uint8Array } | null> {
  const finish = await loadSignerFinish(ctx, input);
  const listed = finish?.files.find((file) => file.artifactId === input.artifactId);
  if (!listed) return null;
  const artifact = await getScopedDb(ctx).esigningIssuedArtifact.findFirst({
    where: { id: input.artifactId, envelopeId: input.envelopeId },
    select: { storedFileId: true },
  });
  if (!artifact) return null;
  const { bytes } = await readStoredFile(ctx, artifact.storedFileId);
  return { name: listed.name, bytes };
}
