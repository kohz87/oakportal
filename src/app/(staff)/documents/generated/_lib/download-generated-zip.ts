// Asks the server for the zip of the ticked documents' PDFs and saves it through a temporary link. Returns what the zip left out, and why: the
// server lists only as many as fit a header, and `more` counts the rest.
import { ZIP_SKIP_TEXT, type ZipSkipCode } from "@/server/generation/zip-skip-text";

export type ZipDownload = { ok: true; skipped: { id: string; reason: string }[]; more: number } | { ok: false; error: string };

const FALLBACK_NAME = "Generated documents.zip";

export async function downloadGeneratedZip(ids: readonly string[]): Promise<ZipDownload> {
  try {
    const response = await fetch("/documents/generated/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ documentIds: ids }),
    });
    if (!response.ok) return { ok: false, error: (await response.text()) || "The zip could not be made." };
    const listed = JSON.parse(decodeURIComponent(response.headers.get("X-Skipped") ?? "%5B%5D")) as [string, ZipSkipCode, string?][];
    const skipped = listed.map(([id, code, reason]) => ({ id, reason: reason ?? ZIP_SKIP_TEXT[code] ?? ZIP_SKIP_TEXT.refused }));
    const more = Math.max(0, Number(response.headers.get("X-Skipped-Count") ?? 0) - skipped.length);
    const blob = await response.blob();
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    // The server's name from Content-Disposition, decoded when it is percent-encoded.
    const named = response.headers.get("Content-Disposition")?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i)?.[1];
    let download = FALLBACK_NAME;
    if (named) {
      try {
        download = decodeURIComponent(named);
      } catch {
        download = named;
      }
    }
    link.download = download;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
    return { ok: true, skipped, more };
  } catch {
    return { ok: false, error: "The zip could not be made. Check the connection and try again." };
  }
}
