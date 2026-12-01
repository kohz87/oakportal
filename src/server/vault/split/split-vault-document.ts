import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { readStoredFile } from "@/lib/storage/read-file";
import { storeFile } from "@/lib/storage/store-file";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonWrite } from "../assert-person-write";
import { discardStoredFile } from "../discard-stored-file";
import { loadVaultDocumentRow } from "../load-vault-document-row";
import { loadVaultPages } from "../load-vault-pages";
import { sha256Hex } from "../sha256-hex";
import { vaultFileKind } from "../vault-file-kind";
import { assertValidRanges } from "./assert-valid-ranges";
import { buildPartPdf } from "./build-part-pdf";
import { buildSplitPartName } from "./build-split-part-name";
import { loadSplitSource } from "./load-split-source";
import { splitVaultSchema } from "./split-schema";
import type { SplitVaultDocumentResult } from "./split-types";
import { writeSplitRows, type SplitPartRows } from "./write-split-rows";

const MAX_SPLIT_PAGES = 500;

// Splits a PDF in the vault into separate vault documents, one per page range. Each part gets its own PDF (made with
// pdf-lib), the original's company, category and contacts, its pages and text, and reaches the state an upload of the same pages does (the text is copied, so extraction is done). The original
// stays, marked as split, and links to every part. Order: permission, checks, store every part's file, then one
// transaction for the rows; if the rows fail, the stored files are removed again.
export async function splitVaultDocument(ctx: Ctx, input: unknown): Promise<SplitVaultDocumentResult> {
  assertPersonWrite(ctx);
  const valid = parseOrThrow(splitVaultSchema, input);
  await requirePermission(ctx, "vault", "update");
  await requirePermission(ctx, "vault", "create");
  if (!ctx.userId) throw new PermissionError("Sign in to split documents.");
  const db = getScopedDb(ctx);
  const original = await loadVaultDocumentRow(db, valid.documentId);
  const sourceFile = await db.storedFile.findFirst({ where: { id: original.document.fileId }, select: { mimeType: true } });
  if (vaultFileKind(original.document.documentType, sourceFile?.mimeType) !== "PDF") {
    throw new ValidationError("Only PDF documents can be split.");
  }
  if (original.processing.pipelineStatus === "SPLIT_DONE") throw new ConflictError("This document was already split.");
  const { bytes } = await readStoredFile(ctx, original.document.fileId);
  const source: PDFDocument = await loadSplitSource(bytes);
  if (source.getPageCount() > MAX_SPLIT_PAGES) throw new ValidationError("This PDF has too many pages to split here (the limit is " + MAX_SPLIT_PAGES + ").");
  assertValidRanges(valid.ranges, source.getPageCount());
  const ranges = [...valid.ranges].sort((a, b) => a.from - b.from);
  const pageRows = await loadVaultPages(db, original.processing.id);
  const contacts = await db.documentContactLink.findMany({ where: { documentId: original.document.id }, select: { contactId: true } });
  const stored: { id: string; storageKey: string }[] = [];
  try {
    const parts: SplitPartRows[] = [];
    for (const range of ranges) {
      const partBytes = await buildPartPdf(source, range);
      const fileName = buildSplitPartName(original.document.fileName, range);
      const file = await storeFile(ctx, { name: fileName, mimeType: "application/pdf", bytes: partBytes });
      stored.push(file);
      parts.push({
        range,
        fileId: file.id,
        fileName,
        fileHash: sha256Hex(partBytes),
        pages: pageRows
          .filter((page) => page.pageNumber >= range.from && page.pageNumber <= range.to)
          .map((page, index) => ({
            pageNumber: index + 1,
            widthPx: page.widthPx,
            heightPx: page.heightPx,
            rotationDeg: page.rotationDeg,
            text: page.text,
          })),
      });
    }
    const partIds = await writeSplitRows(ctx, original, contacts.map((c) => c.contactId), parts);
    return { originalId: original.document.id, partIds };
  } catch (err) {
    for (const file of stored) await discardStoredFile(ctx, file);
    throw err;
  }
}
