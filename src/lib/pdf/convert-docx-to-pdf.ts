import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { limitSofficeRuns } from "./limit-soffice-runs";
import { runSoffice } from "./run-soffice";
import { safeWordCopy } from "./safe-word-copy";

const CONVERT_TIMEOUT_MS = 90_000;

export type DocxPdfResult = { kind: "pdf"; bytes: Uint8Array } | { kind: "unavailable" };

// Turns a Word file into a PDF with LibreOffice (OAK_SOFFICE overrides the "soffice" command). "unavailable" means LibreOffice is not
// installed, which is not an error: the document stays Word-only. A run that starts and fails, times out, or ends without a PDF throws
// a plain-English error. At most two conversions run at once; each has a profile folder of its own, runs headless with
// only the environment values it needs, and converts a safe copy of the file (safeWordCopy, which refuses a file with a page embedded in it), read as Word whatever else it looks like, and on timeout the whole process group is killed.
export async function convertDocxToPdf(docx: Uint8Array, options: { timeoutMs?: number } = {}): Promise<DocxPdfResult> {
  const command = process.env.OAK_SOFFICE?.trim() || "soffice";
  const copy = await safeWordCopy(docx);
  return limitSofficeRuns(async () => {
    const folder = await mkdtemp(join(tmpdir(), "oakportal-docx-"));
    try {
      await writeFile(join(folder, "document.docx"), copy);
      const profile = "-env:UserInstallation=" + pathToFileURL(join(folder, "profile")).href;
      const args = ["--headless", "--norestore", "--nolockcheck", "--nologo", "--nodefault", profile, "--infilter=MS Word 2007 XML", "--convert-to", "pdf", "--outdir", folder, join(folder, "document.docx")];
      const outcome = await runSoffice(command, args, { timeoutMs: options.timeoutMs ?? CONVERT_TIMEOUT_MS, cwd: folder });
      if (outcome === "missing") return { kind: "unavailable" } as const;
      if (outcome === "timeout") throw new Error("LibreOffice took too long to make the PDF, so it was stopped. Try again.");
      const bytes = await readFile(join(folder, "document.pdf")).catch(() => null);
      if (outcome.exitCode !== 0 || !bytes || bytes.length === 0) throw new Error("LibreOffice could not turn the Word file into a PDF.");
      return { kind: "pdf", bytes } as const;
    } finally {
      await rm(folder, { recursive: true, force: true });
    }
  });
}
