import JSZip from "jszip";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readStoredFile } from "@/lib/storage/read-file";
import { loadSignerFinish } from "./load-signer-finish";

// Every file the signer is listed for, in one zip, under the names the screen shows. Null when there is nothing to give.
export async function buildSignerZip(
  ctx: Ctx,
  input: { envelopeId: string; recipientId: string; accessVerified: boolean; now: Date },
): Promise<{ name: string; bytes: Uint8Array } | null> {
  const finish = await loadSignerFinish(ctx, input);
  if (!finish || finish.files.length === 0) return null;
  const scoped = getScopedDb(ctx);
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: input.envelopeId }, select: { certificateId: true } });
  const artifacts = await scoped.esigningIssuedArtifact.findMany({
    where: { envelopeId: input.envelopeId, id: { in: finish.files.map((file) => file.artifactId) } },
    select: { id: true, storedFileId: true },
  });
  const storedOf = new Map(artifacts.map((artifact) => [artifact.id, artifact.storedFileId]));
  const zip = new JSZip();
  for (const file of finish.files) {
    const storedId = storedOf.get(file.artifactId);
    if (!storedId) return null;
    const { bytes } = await readStoredFile(ctx, storedId);
    zip.file(file.name, bytes);
  }
  const bytes = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return { name: "Signed documents " + (envelope?.certificateId ?? "") + ".zip", bytes };
}
