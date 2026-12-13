import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { completedFiles, type CompletedFiles } from "./completed-files";

// The downloadable files of an envelope, named as the screens and the zip show them. The caller has already checked permission.
// A stored file row that is missing gives a null name, which completedFiles replaces with the fallback name.
export async function loadCompletedFiles(
  ctx: Ctx,
  envelope: { id: string; certificateId: string; currentArtifactVersion: number | null; pdfGenerationStatus: string | null },
): Promise<CompletedFiles> {
  const scoped = getScopedDb(ctx);
  const [documents, artifacts] = await Promise.all([
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, fileName: true },
      orderBy: { sortOrder: "asc" },
    }),
    scoped.esigningIssuedArtifact.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, kind: true, documentId: true, version: true, byteSize: true, storedFileId: true },
    }),
  ]);
  const storedIds = [...new Set(artifacts.map((artifact) => artifact.storedFileId))];
  const storedFiles = storedIds.length
    ? await scoped.storedFile.findMany({ where: { id: { in: storedIds } }, select: { id: true, name: true } })
    : [];
  const names = new Map(storedFiles.map((file) => [file.id, file.name]));
  return completedFiles({
    documents,
    certificateId: envelope.certificateId,
    artifacts: artifacts.map((artifact) => ({
      id: artifact.id,
      kind: artifact.kind,
      documentId: artifact.documentId,
      version: artifact.version,
      byteSize: artifact.byteSize,
      fileName: names.get(artifact.storedFileId) ?? null,
    })),
    currentArtifactVersion: envelope.currentArtifactVersion,
    pdfGenerationStatus: envelope.pdfGenerationStatus,
  });
}
