// One zip of the PDFs of several generated documents. A document with no PDF, a missing stored file or a refusal is left out and listed in
// "Not included.txt", so nothing is lost silently. Documents that would be printed on the spot are capped, because printing is slow.
import JSZip from "jszip";
import { z } from "zod";
import type { Ctx } from "@/lib/ctx/types";
import { AppError, ConflictError, NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isMissingFileError } from "@/lib/storage/is-missing-file-error";
import { sanitizeFileName } from "@/lib/storage/sanitize-file-name";
import { formatDate } from "@/lib/time/format";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { uniqueFileNames } from "@/server/esigning/unique-file-names";
import { findPdfFileId } from "./find-pdf-file-id";
import { findSignedEnvelope } from "./find-signed-envelope";
import { readDraftLive } from "./live/read-draft-live";
import { loadLiveDocument } from "./load-live-document";
import { readGeneratedPdf } from "./read-generated-pdf";
import { ZIP_SKIP_TEXT, type ZipSkipCode } from "./zip-skip-text";

export const MAX_ZIP_PRINTED = 20;

const zipSchema = z.object({ documentIds: z.array(z.string().trim().min(1).max(64)).min(1).max(200) });

export interface ZipSkipped {
  id: string;
  title: string;
  /** A short code the browser turns into words (ZIP_SKIP_TEXT). */
  code: ZipSkipCode;
  reason: string;
}

export async function buildGeneratedZip(
  ctx: Ctx,
  input: unknown,
): Promise<{ bytes: Uint8Array; name: string; skipped: ZipSkipped[] }> {
  const { documentIds } = parseOrThrow(zipSchema, input);
  await requirePermission(ctx, "generation", "read");
  const included: { name: string; bytes: Uint8Array }[] = [];
  const skipped: ZipSkipped[] = [];
  let printed = 0;
  for (const id of [...new Set(documentIds)]) {
    const doc = await loadLiveDocument(ctx, id).catch((err: unknown) => {
      if (err instanceof NotFoundError) return null;
      throw err;
    });
    if (!doc) {
      skipped.push({ id, title: "Unknown document", code: "not-found", reason: ZIP_SKIP_TEXT["not-found"] });
      continue;
    }
    const stored = await findPdfFileId(ctx, doc, await findSignedEnvelope(ctx, doc));
    // A draft that opens otherwise than it was saved has a PDF, but not of what it shows now: opening it does not help, saving it does.
    const isChanged = (await readDraftLive(ctx, doc)).repaired;
    if (!stored || isChanged) {
      // Printing happens on the spot and is not saved: only a few per zip, so the page does not hang.
      if (printed >= MAX_ZIP_PRINTED) {
        const code = isChanged ? "changed-draft" : "print-limit";
        skipped.push({ id, title: doc.title, code, reason: ZIP_SKIP_TEXT[code] });
        continue;
      }
      printed++;
    }
    try {
      const pdf = await readGeneratedPdf(ctx, { documentId: id });
      included.push({ name: sanitizeFileName(doc.title) + ".pdf", bytes: pdf.bytes });
    } catch (err) {
      if (err instanceof NotFoundError) skipped.push({ id, title: doc.title, code: "no-pdf", reason: ZIP_SKIP_TEXT["no-pdf"] });
      else if (err instanceof AppError) skipped.push({ id, title: doc.title, code: "refused", reason: err.message });
      else if (isMissingFileError(err)) skipped.push({ id, title: doc.title, code: "missing-file", reason: ZIP_SKIP_TEXT["missing-file"] });
      else throw err;
    }
  }
  if (included.length === 0) throw new ConflictError("None of these documents has a PDF to download.");
  const names = uniqueFileNames(included.map((entry) => entry.name));
  const zip = new JSZip();
  included.forEach((entry, index) => zip.file(names[index], entry.bytes));
  if (skipped.length > 0) {
    zip.file("Not included.txt", skipped.map((row) => row.title + ": " + row.reason).join("\n") + "\n");
  }
  const bytes = await zip.generateAsync({ type: "uint8array" });
  return { bytes, name: "Generated documents " + formatDate(new Date()) + ".zip", skipped };
}
