import type { getScopedDb } from "@/lib/db/scoped";
import { completedFiles } from "./completed-files";
import { finishedDocumentList } from "./finished-document-list";
import type { ListedDocument } from "./load-envelope-document-list";

interface Listed {
  id: string;
  /** The effective status. */
  status: string;
  certificateId: string;
  currentArtifactVersion: number | null;
  pdfGenerationStatus: string | null;
}

// The documents the list offers per envelope: the originals, except that a completed envelope offers its finished files. One
// query for all the artifacts of the page and one for their file names. The caller has already checked e-signing read, which is
// all a finished file needs.
export async function loadFinishedDocumentLists(
  scoped: ReturnType<typeof getScopedDb>,
  envelopes: readonly Listed[],
  originals: ReadonlyMap<string, { fileNames: string[]; items: ListedDocument[] }>,
): Promise<Map<string, ListedDocument[]>> {
  const result = new Map([...originals].map(([id, entry]) => [id, entry.items]));
  const done = envelopes.filter((envelope) => envelope.status === "COMPLETED");
  if (done.length === 0) return result;
  const artifacts = await scoped.esigningIssuedArtifact.findMany({
    where: { envelopeId: { in: done.map((envelope) => envelope.id) } },
    select: { id: true, envelopeId: true, kind: true, documentId: true, version: true, byteSize: true, storedFileId: true },
  });
  if (artifacts.length === 0) return result;
  const storedFiles = await scoped.storedFile.findMany({
    where: { id: { in: [...new Set(artifacts.map((artifact) => artifact.storedFileId))] } },
    select: { id: true, name: true },
  });
  const names = new Map(storedFiles.map((file) => [file.id, file.name]));
  for (const envelope of done) {
    const entry = originals.get(envelope.id);
    const items = entry?.items ?? [];
    const files = completedFiles({
      documents: items.map((item, index) => ({ id: item.id, fileName: entry!.fileNames[index]! })),
      certificateId: envelope.certificateId,
      artifacts: artifacts
        .filter((artifact) => artifact.envelopeId === envelope.id)
        .map((artifact) => ({ ...artifact, fileName: names.get(artifact.storedFileId) ?? null })),
      currentArtifactVersion: envelope.currentArtifactVersion,
      pdfGenerationStatus: envelope.pdfGenerationStatus,
    });
    result.set(envelope.id, finishedDocumentList(items, files));
  }
  return result;
}
