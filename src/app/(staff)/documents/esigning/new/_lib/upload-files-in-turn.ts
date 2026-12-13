import { sortPickedFiles } from "../../_lib/sort-picked-files";
import type { UploadOutcome } from "../actions/upload-document-action";

type Added = Extract<UploadOutcome, { ok: true }>;

export interface UploadFilesInTurnInput {
  files: readonly File[];
  envelopeId: string | null;
  companyId: string | null;
  /** The title typed before the first document; empty means name the envelope from the first file. */
  title?: string;
  /** Called before each file is sent, with how many there are. */
  onProgress?: (done: number, total: number, name: string) => void;
  upload: (form: FormData) => Promise<UploadOutcome>;
  onAdded: (added: Added) => void;
  onDraft: (envelopeId: string) => void;
  /** True once the rest of the files should not be sent (the person left the wizard). */
  stopped?: () => boolean;
}

// Adds the PDFs one after the other, so each one joins the same draft. Returns one line per file that was not added.
// A file that fails does not stop the others, and a known draft id is never dropped.
export async function uploadFilesInTurn(input: UploadFilesInTurnInput): Promise<string[]> {
  const { pdfs, failures } = sortPickedFiles(input.files);
  const lines = [...failures];
  let current = input.envelopeId;
  for (const [index, file] of pdfs.entries()) {
    if (input.stopped?.()) break;
    input.onProgress?.(index, pdfs.length, file.name);
    const form = new FormData();
    form.set("file", file);
    form.set("envelopeId", current ?? "");
    form.set("companyId", input.companyId ?? "");
    form.set("title", input.title ?? "");
    let result: UploadOutcome;
    try {
      result = await input.upload(form);
    } catch {
      lines.push(`${file.name}: could not be uploaded. Check that it is a PDF under 25 MB and try again.`);
      continue;
    }
    if (result.ok) {
      current = result.envelopeId;
      input.onAdded(result);
    } else {
      current = current ?? result.envelopeId;
      lines.push(`${file.name}: ${result.error}`);
      if (result.envelopeId) input.onDraft(result.envelopeId);
    }
  }
  return lines;
}
